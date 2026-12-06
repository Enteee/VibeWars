/**
 * The host MCP proxy (#4865): the registry's servers for the roles they list,
 * the company's key and never the jail's, a budget on the hour, no secret in
 * the audit.
 */
import http from "node:http";

import { afterEach, describe, expect, it } from "vitest";

import { createMcpProxy, listed, rpcOf, serverOf } from "./mcp-proxy.mjs";

const NOW = 1_700_000_000_000;

/** @type {http.Server[]} */
const servers = [];
afterEach(() => {
  for (const server of servers.splice(0)) {
    server.closeAllConnections();
    server.close();
  }
});

/**
 * @param {http.Server} server
 * @returns {Promise<number>}
 */
async function listen(server) {
  servers.push(server);
  await new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      resolve(undefined);
    });
  });
  return /** @type {import("node:net").AddressInfo} */ (server.address()).port;
}

/**
 * A proxy in front of a stub upstream.
 *
 * @param {object} [options]
 * @param {http.RequestListener} [options.upstream]
 * @param {string} [options.role]
 * @param {unknown} [options.company]
 * @param {string | null} [options.key]
 * @param {boolean} [options.employed]
 * @param {Record<string, number[]>} [options.budget]
 */
async function setup({
  upstream = (req, res) => {
    req.resume();
    res.writeHead(200, { "content-type": "application/json" }).end("{}");
  },
  role = "asset-designer",
  company = { mcpServers: ["pixellab"] },
  key = "the-key",
  employed = true,
  budget = {},
} = {}) {
  /** @type {http.IncomingHttpHeaders[]} */
  const seen = [];
  const stub = http.createServer((req, res) => {
    seen.push(req.headers);
    upstream(req, res);
  });
  const stubPort = await listen(stub);
  /** @type {string[]} */
  const audit = [];
  let stored = budget;
  let keyNow = key;
  const proxy = createMcpProxy({
    employee: role,
    role,
    readCompany: () => company,
    employed: () => employed,
    readKey: () => keyNow,
    readBudget: () => stored,
    writeBudget: (next) => {
      stored = next;
    },
    now: () => NOW,
    upstream: (_url, requestOptions) =>
      http.request({ ...requestOptions, host: "127.0.0.1", port: stubPort }),
    audit: (line) => audit.push(line),
    log: () => undefined,
  });
  const port = await listen(proxy);
  /**
   * @param {string} path
   * @param {string} [body]
   * @param {Record<string, string>} [headers]
   */
  const post = async (
    path,
    body = '{"jsonrpc":"2.0","id":1,"method":"tools/list"}',
    headers = {},
  ) =>
    fetch(`http://127.0.0.1:${String(port)}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body,
    });
  return {
    post,
    seen,
    audit,
    budget: () => stored,
    setKey: (/** @type {string | null} */ next) => {
      keyNow = next;
    },
  };
}

describe("serverOf", () => {
  it("takes /<server> and nothing else", () => {
    expect(serverOf("/pixellab")).toBe("pixellab");
    for (const url of [
      "/",
      "/a/b",
      "/pixellab/",
      "//evil.example/x",
      "/../x",
      "/Pixellab",
      undefined,
    ]) {
      expect(serverOf(url), String(url)).toBeNull();
    }
  });
});

describe("rpcOf", () => {
  it("names the method and the tool, and nothing of the arguments", () => {
    expect(
      rpcOf('{"method":"tools/call","params":{"name":"create_character","arguments":{"k":1}}}'),
    ).toEqual({ method: "tools/call", tool: "create_character" });
    expect(rpcOf("nope")).toEqual({ method: "?", tool: null });
  });
});

describe("listed", () => {
  it("is whether staff.json has the employee", () => {
    expect(listed({ employees: { "asset-designer": {} } }, "asset-designer")).toBe(true);
    expect(listed({ employees: {} }, "asset-designer")).toBe(false);
    expect(listed(null, "asset-designer")).toBe(false);
  });
});

describe("the proxy", () => {
  it("forwards an allowed role with the company's key, dropping the jail's credentials", async () => {
    const p = await setup();
    const res = await p.post("/pixellab", undefined, {
      authorization: "Bearer jail-chosen",
      cookie: "a=b",
      "x-api-key": "jail",
      "mcp-session-id": "s1",
    });
    expect(res.status).toBe(200);
    expect(p.seen[0]?.authorization).toBe("Bearer the-key");
    expect(p.seen[0]?.cookie).toBeUndefined();
    expect(p.seen[0]?.["x-api-key"]).toBeUndefined();
    expect(p.seen[0]?.["mcp-session-id"]).toBe("s1");
  });

  it("refuses another role and an unknown server, 403", async () => {
    const other = await setup({ role: "developer" });
    expect((await other.post("/pixellab")).status).toBe(403);
    const p = await setup();
    expect((await p.post("/nope")).status).toBe(403);
    expect((await p.post("/pixellab/x")).status).toBe(403);
    expect(p.seen).toEqual([]);
  });

  it("refuses a fired employee, and a server that is not set up", async () => {
    expect((await (await setup({ employed: false })).post("/pixellab")).status).toBe(403);
    expect((await (await setup({ company: { mcpServers: [] } })).post("/pixellab")).status).toBe(
      503,
    );
  });

  it("answers 503 without a key, and uses a rotated key on the next request", async () => {
    const p = await setup({ key: null });
    expect((await p.post("/pixellab")).status).toBe(503);
    p.setKey("rotated\n");
    expect((await p.post("/pixellab")).status).toBe(200);
    expect(p.seen[0]?.authorization).toBe("Bearer rotated");
  });

  it("streams an event stream and round-trips Mcp-Session-Id", async () => {
    const p = await setup({
      upstream: (req, res) => {
        req.resume();
        res.writeHead(200, { "content-type": "text/event-stream", "mcp-session-id": "sess-9" });
        res.write("data: one\n\n");
        setTimeout(() => res.end("data: two\n\n"), 20);
      },
    });
    const res = await p.post("/pixellab");
    expect(res.headers.get("mcp-session-id")).toBe("sess-9");
    expect(await res.text()).toBe("data: one\n\ndata: two\n\n");
  });

  it("answers 429 over the hour's budget, counted per role", async () => {
    const p = await setup({ budget: { "asset-designer": Array.from({ length: 120 }, () => NOW) } });
    expect((await p.post("/pixellab")).status).toBe(429);
    expect(p.seen).toEqual([]);
  });

  it("does not follow a redirect", async () => {
    let followed = 0;
    const p = await setup({
      upstream: (req, res) => {
        req.resume();
        if (req.url === "/elsewhere") {
          followed += 1;
        }
        res.writeHead(302, { location: "/elsewhere" }).end();
      },
    });
    expect((await p.post("/pixellab")).status).toBe(502);
    expect(followed).toBe(0);
  });

  it("answers 502 when the upstream drops", async () => {
    const p = await setup({
      upstream: (req) => {
        req.socket.destroy();
      },
    });
    expect((await p.post("/pixellab")).status).toBe(502);
  });

  it("audits method, tool, status and size, and never a header, key or body", async () => {
    const p = await setup();
    await p.post(
      "/pixellab",
      '{"method":"tools/call","params":{"name":"make","arguments":{"secret":"BODYTEXT"}}}',
      { authorization: "Bearer JAILHEADER" },
    );
    await new Promise((resolve) => setTimeout(resolve, 20));
    const line = p.audit.join("\n");
    expect(JSON.parse(p.audit[0] ?? "{}")).toMatchObject({
      employee: "asset-designer",
      role: "asset-designer",
      server: "pixellab",
      method: "tools/call",
      tool: "make",
      status: 200,
      bytes: 2,
    });
    for (const secret of ["the-key", "JAILHEADER", "BODYTEXT", "authorization"]) {
      expect(line).not.toContain(secret);
    }
  });
});
