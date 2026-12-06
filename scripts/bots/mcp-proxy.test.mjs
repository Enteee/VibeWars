/**
 * The MCP proxy (#4865): the key and never the jail's, one URL, the role on
 * the list, a budget, and an audit line with no secret in it.
 */
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { admitRequest, createMcpProxy, describeBody, upstreamHeaders } from "./mcp-proxy.mjs";

const NOW = 1_700_000_000_000;

/** One tool call, the one kind of request that spends the budget. */
const TOOL_CALL = '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"x"}}';

/** @type {Array<{ close: () => void }>} */
const closers = [];
/** @type {string[]} */
const dirs = [];
afterEach(() => {
  for (const closer of closers.splice(0)) {
    closer.close();
  }
  for (const dir of dirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe("admitRequest", () => {
  it("admits up to the budget, then refuses until an hour has passed", () => {
    let admitted = /** @type {number[]} */ ([]);
    for (let i = 0; i < 2; i++) {
      const step = admitRequest(admitted, NOW + i, 2);
      expect(step.admit).toBe(true);
      admitted = step.admitted;
    }
    expect(admitRequest(admitted, NOW + 5, 2).admit).toBe(false);
    expect(admitRequest(admitted, NOW + 3_600_001, 2).admit).toBe(true);
  });
});

describe("upstreamHeaders", () => {
  it("drops the jail's credentials and sets the key", () => {
    const headers = upstreamHeaders(
      { authorization: "Bearer jail", cookie: "a=b", "x-api-key": "k", "mcp-session-id": "s" },
      "company-key",
      "api.example",
    );

    expect(headers).toEqual({
      "mcp-session-id": "s",
      authorization: "Bearer company-key",
      host: "api.example",
    });
  });
});

describe("describeBody", () => {
  it("names the method and a tool, never the arguments", () => {
    expect(
      describeBody(
        '{"jsonrpc":"2.0","method":"tools/call","params":{"name":"create_character","arguments":{"x":1}}}',
      ),
    ).toEqual({ method: "tools/call", tool: "create_character", single: true });
  });

  it("says nothing of what is not JSON-RPC", () => {
    expect(describeBody("nope")).toEqual({ method: null, tool: null, single: false });
  });

  it("is not single for a batch", () => {
    expect(describeBody('[{"method":"tools/call"},{"method":"tools/call"}]').single).toBe(false);
  });
});

/**
 * @param {{
 *   employee?: string,
 *   hired?: boolean,
 *   setUp?: string[] | null,
 *   key?: string | null,
 *   answer?: (req: http.IncomingMessage, res: http.ServerResponse) => void,
 * }} [options]
 */
async function setup({
  employee = "asset-designer",
  hired = true,
  setUp = ["pixellab"],
  key = "company-key",
  answer,
} = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mcp-proxy-test-"));
  dirs.push(dir);
  /** @type {Array<{ headers: http.IncomingHttpHeaders, url: string | undefined, body: string }>} */
  const seen = [];
  const stub = http.createServer((req, res) => {
    let body = "";
    req.on("data", (chunk) => {
      body += String(chunk);
    });
    req.on("end", () => {
      seen.push({ headers: req.headers, url: req.url, body });
      (
        answer ??
        ((_req, out) => {
          out.writeHead(200, { "content-type": "application/json", "mcp-session-id": "sess" });
          out.end('{"jsonrpc":"2.0","id":1,"result":{}}');
        })
      )(req, res);
    });
  });
  await new Promise((resolve) =>
    stub.listen(0, "127.0.0.1", () => {
      resolve(undefined);
    }),
  );
  closers.push(stub);
  const port = /** @type {import("node:net").AddressInfo} */ (stub.address()).port;
  /** @type {string[]} */
  const audit = [];
  let budget = /** @type {Record<string, number[]>} */ ({});
  const proxy = createMcpProxy({
    employee,
    setUp: () => setUp,
    hired: () => hired,
    readKey: () => key,
    loadBudget: () => budget,
    saveBudget: (next) => {
      budget = next;
    },
    now: () => NOW,
    upstream: (_url, options) => http.request({ ...options, host: "127.0.0.1", port }),
    audit: (line) => {
      audit.push(line);
    },
    upstreamMs: 500,
  });
  const socket = path.join(dir, "mcp.sock");
  await new Promise((resolve) =>
    proxy.listen(socket, () => {
      resolve(undefined);
    }),
  );
  closers.push(proxy);

  /**
   * @param {string} urlPath
   * @param {{ method?: string, headers?: Record<string, string>, body?: string }} [request]
   * @returns {Promise<{ status: number | undefined, body: string, headers: http.IncomingHttpHeaders }>}
   */
  const call = (urlPath, { method = "POST", headers = {}, body = "{}" } = {}) =>
    new Promise((resolve, reject) => {
      const req = http.request({ socketPath: socket, path: urlPath, method, headers }, (res) => {
        let text = "";
        res.on("data", (chunk) => {
          text += String(chunk);
        });
        res.on("end", () => {
          resolve({ status: res.statusCode, body: text, headers: res.headers });
        });
      });
      req.on("error", reject);
      req.end(body);
    });
  return { call, seen, audit, budget: () => budget };
}

describe("the proxy", () => {
  it("forwards with the company's key and drops the jail's credentials", async () => {
    const { call, seen } = await setup();

    const answer = await call("/pixellab", {
      headers: { authorization: "Bearer jail", cookie: "a=b", "mcp-session-id": "s1" },
      body: '{"jsonrpc":"2.0","id":1,"method":"initialize"}',
    });

    expect(answer.status).toBe(200);
    expect(answer.headers["mcp-session-id"]).toBe("sess");
    expect(seen[0]?.headers.authorization).toBe("Bearer company-key");
    expect(seen[0]?.headers.cookie).toBeUndefined();
    expect(seen[0]?.headers["mcp-session-id"]).toBe("s1");
    expect(seen[0]?.body).toBe('{"jsonrpc":"2.0","id":1,"method":"initialize"}');
  });

  it("streams an event-stream answer through", async () => {
    const { call } = await setup({
      answer: (_req, res) => {
        res.writeHead(200, { "content-type": "text/event-stream" });
        res.end('data: {"id":1}\n\n');
      },
    });

    const answer = await call("/pixellab");

    expect(answer.headers["content-type"]).toBe("text/event-stream");
    expect(answer.body).toBe('data: {"id":1}\n\n');
  });

  it("refuses a server that is not in the registry", async () => {
    const { call, seen } = await setup();

    expect((await call("/elsewhere")).status).toBe(403);
    expect((await call("/")).status).toBe(403);
    expect(seen).toEqual([]);
  });

  it("refuses a role that is not on the server's list", async () => {
    const { call, seen } = await setup({ employee: "developer@2" });

    expect((await call("/pixellab")).status).toBe(403);
    expect(seen).toEqual([]);
  });

  it("refuses an employee who is not hired", async () => {
    expect((await (await setup({ hired: false })).call("/pixellab")).status).toBe(403);
  });

  it("answers 503 for a server that is not set up, or has no key", async () => {
    expect((await (await setup({ setUp: [] })).call("/pixellab")).status).toBe(503);
    expect((await (await setup({ setUp: null })).call("/pixellab")).status).toBe(503);
    expect((await (await setup({ key: null })).call("/pixellab")).status).toBe(503);
  });

  it("answers 429 over the hour's budget of tool calls, counting the role", async () => {
    const { call, budget, seen } = await setup();
    for (let i = 0; i < 120; i++) {
      expect((await call("/pixellab", { body: TOOL_CALL })).status).toBe(200);
    }

    expect((await call("/pixellab", { body: TOOL_CALL })).status).toBe(429);
    expect(budget()["asset-designer"]).toHaveLength(120);
    expect(seen).toHaveLength(120);
  });

  it("does not count the handshake or a listing, which spend no credits (#4865)", async () => {
    const { call, budget, seen } = await setup();
    for (const method of [
      "initialize",
      "notifications/initialized",
      "prompts/list",
      "resources/list",
      "tools/list",
    ]) {
      const answer = await call("/pixellab", {
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method }),
      });
      expect(answer.status).toBe(200);
    }
    expect((await call("/pixellab", { method: "GET", body: "" })).status).toBe(200);

    expect(budget()["asset-designer"]).toBeUndefined();
    expect(seen).toHaveLength(6);
  });

  it("still lets a new session start when the tool calls are used up", async () => {
    const { call, seen } = await setup();
    for (let i = 0; i < 120; i++) {
      await call("/pixellab", { body: TOOL_CALL });
    }

    const answer = await call("/pixellab", {
      body: '{"jsonrpc":"2.0","id":1,"method":"initialize"}',
    });

    expect(answer.status).toBe(200);
    expect(seen).toHaveLength(121);
  });

  it("refuses a JSON-RPC batch, which would be many calls for one budget unit", async () => {
    const { call, seen } = await setup();

    const answer = await call("/pixellab", {
      body: '[{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"x"}},{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"x"}}]',
    });

    expect(answer.status).toBe(400);
    expect(seen).toHaveLength(0);
  });

  it("refuses a body in a content-encoding, which the proxy cannot count", async () => {
    const { call, seen } = await setup();

    const answer = await call("/pixellab", {
      headers: { "content-encoding": "gzip" },
      body: "not really gzip",
    });

    expect(answer.status).toBe(400);
    expect(seen).toHaveLength(0);
  });

  it("refuses a POST body that is not one JSON object", async () => {
    const { call, seen } = await setup();

    expect((await call("/pixellab", { body: "garbage" })).status).toBe(400);
    expect(seen).toHaveLength(0);
  });

  it("refuses a body on a GET or a DELETE", async () => {
    const { call, seen } = await setup();

    const big = "x".repeat(5000);
    const get = await call("/pixellab", {
      method: "GET",
      headers: { "content-length": String(big.length) },
      body: big,
    });
    const del = await call("/pixellab", {
      method: "DELETE",
      headers: { "content-length": "2" },
      body: "[]",
    });

    expect([get.status, del.status]).toEqual([400, 400]);
    expect(seen).toHaveLength(0);
  });

  it("does not follow a redirect", async () => {
    const { call } = await setup({
      answer: (_req, res) => {
        res.writeHead(302, { location: "https://elsewhere.example/" });
        res.end();
      },
    });

    const answer = await call("/pixellab");

    expect(answer.status).toBe(502);
    expect(answer.headers.location).toBeUndefined();
  });

  it("answers 502 when the upstream is silent too long", async () => {
    const { call } = await setup({ answer: () => undefined });

    expect((await call("/pixellab")).status).toBe(502);
  });

  it("audits method and tool, never a header, a body or the key", async () => {
    const { call, audit } = await setup();

    await call("/pixellab", {
      headers: { authorization: "Bearer jail" },
      body: '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"make","arguments":{"prompt":"secret prompt"}}}',
    });

    expect(audit).toHaveLength(1);
    const line = /** @type {unknown} */ (JSON.parse(audit[0] ?? ""));
    expect(line).toMatchObject({
      employee: "asset-designer",
      role: "asset-designer",
      server: "pixellab",
      method: "tools/call",
      tool: "make",
      status: 200,
    });
    expect(audit[0]).not.toMatch(/company-key|jail|secret prompt|authorization/i);
  });
});
