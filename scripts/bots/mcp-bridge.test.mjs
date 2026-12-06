/** The jail's end of the MCP proxy (#4865): stdio lines to a socket and back. */
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { createBridge, eventMessages } from "./mcp-bridge.mjs";

/** @type {http.Server[]} */
const servers = [];
/** @type {string[]} */
const dirs = [];
afterEach(() => {
  for (const server of servers.splice(0)) {
    server.close();
  }
  for (const dir of dirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe("eventMessages", () => {
  it("reads each event's data, and drops what is not JSON", () => {
    expect(
      eventMessages('event: message\ndata: {"id":1}\n\ndata: oops\n\ndata: {"id":2}\n\n'),
    ).toEqual([{ id: 1 }, { id: 2 }]);
  });
});

describe("the bridge", () => {
  it("relays initialize, tools/list and a tools/call answered by event stream", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mcp-bridge-test-"));
    dirs.push(dir);
    /** @type {Array<{ path: string | undefined, session: string | string[] | undefined, body: string }>} */
    const seen = [];
    const stub = http.createServer((req, res) => {
      let body = "";
      req.on("data", (chunk) => {
        body += String(chunk);
      });
      req.on("end", () => {
        seen.push({ path: req.url, session: req.headers["mcp-session-id"], body });
        const raw = /** @type {unknown} */ (JSON.parse(body));
        const message = /** @type {{ method: string, id: number }} */ (raw);
        if (message.method === "notifications/initialized") {
          res.writeHead(202).end();
        } else if (message.method === "tools/call") {
          res.writeHead(200, { "content-type": "text/event-stream" });
          res.end(
            `event: message\ndata: ${JSON.stringify({ jsonrpc: "2.0", id: message.id, result: { content: [] } })}\n\n`,
          );
        } else {
          res.writeHead(200, { "content-type": "application/json", "mcp-session-id": "S1" });
          res.end(
            JSON.stringify({ jsonrpc: "2.0", id: message.id, result: { ok: message.method } }),
          );
        }
      });
    });
    const socket = path.join(dir, "mcp.sock");
    await new Promise((resolve) =>
      stub.listen(socket, () => {
        resolve(undefined);
      }),
    );
    servers.push(stub);
    /** @type {unknown[]} */
    const out = [];
    const relay = createBridge({
      socket,
      server: "pixellab",
      write: (line) => {
        out.push(JSON.parse(line));
      },
    });

    await relay('{"jsonrpc":"2.0","id":1,"method":"initialize"}');
    await relay('{"jsonrpc":"2.0","method":"notifications/initialized"}');
    await relay('{"jsonrpc":"2.0","id":2,"method":"tools/list"}');
    await relay('{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"x"}}');

    expect(out).toEqual([
      { jsonrpc: "2.0", id: 1, result: { ok: "initialize" } },
      { jsonrpc: "2.0", id: 2, result: { ok: "tools/list" } },
      { jsonrpc: "2.0", id: 3, result: { content: [] } },
    ]);
    expect(seen.map((s) => s.path)).toEqual(["/pixellab", "/pixellab", "/pixellab", "/pixellab"]);
    expect(seen.map((s) => s.session)).toEqual([undefined, "S1", "S1", "S1"]);
  });

  it("answers a request with a JSON-RPC error when the proxy is unreachable or refuses", async () => {
    /** @type {unknown[]} */
    const out = [];
    const relay = createBridge({
      socket: path.join(os.tmpdir(), "no-such-mcp.sock"),
      server: "pixellab",
      write: (line) => {
        out.push(JSON.parse(line));
      },
    });

    await relay('{"jsonrpc":"2.0","id":7,"method":"tools/list"}');
    await relay('{"jsonrpc":"2.0","method":"notifications/initialized"}');

    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({
      id: 7,
      error: { message: "MCP proxy unreachable" },
    });
  });
});
