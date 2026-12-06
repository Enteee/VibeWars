/**
 * The jail's MCP bridge (#4865): stdio on one side, the proxy's socket on the
 * other.
 */
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { PassThrough } from "node:stream";

import { afterEach, describe, expect, it } from "vitest";

import { eventStream, runBridge } from "./mcp-bridge.mjs";

/** @param {string} line */
const parse = (line) => {
  const value = /** @type {unknown} */ (JSON.parse(line));
  return /** @type {{ id?: unknown, result?: unknown }} */ (value);
};

/** @type {(() => void)[]} */
const cleanups = [];
afterEach(() => {
  for (const cleanup of cleanups.splice(0)) {
    cleanup();
  }
});

describe("eventStream", () => {
  it("emits each event's data, across chunk boundaries", () => {
    /** @type {string[]} */
    const out = [];
    const events = eventStream((json) => out.push(json));
    events.write('event: message\ndata: {"a"');
    events.write(":1}\n\ndata: {");
    events.write('"b":2}\n\n');
    events.end();
    expect(out).toEqual(['{"a":1}', '{"b":2}']);
  });
});

describe("the bridge", () => {
  it("relays initialize, tools/list and a tools/call answered as an event stream", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mcp-bridge-"));
    const socket = path.join(dir, "mcp.sock");
    /** @type {{ url: string | undefined, session: string | undefined, body: string }[]} */
    const seen = [];
    const stub = http.createServer((req, res) => {
      let body = "";
      req.on("data", (chunk) => {
        body += String(chunk);
      });
      req.on("end", () => {
        seen.push({ url: req.url, session: req.headers["mcp-session-id"]?.toString(), body });
        const parsed = /** @type {unknown} */ (JSON.parse(body));
        const message = /** @type {{ id?: number, method: string }} */ (parsed);
        if (message.id === undefined) {
          res.writeHead(202).end();
        } else if (message.method === "tools/call") {
          res.writeHead(200, { "content-type": "text/event-stream" });
          res.write(`data: {"jsonrpc":"2.0","id":${String(message.id)},"result":{"ok":true}}\n\n`);
          res.end();
        } else {
          res.writeHead(200, { "content-type": "application/json", "mcp-session-id": "s-1" });
          res.end(`{"jsonrpc":"2.0","id":${String(message.id)},"result":{}}`);
        }
      });
    });
    await new Promise((resolve) => {
      stub.listen(socket, () => {
        resolve(undefined);
      });
    });
    cleanups.push(() => {
      stub.close();
      fs.rmSync(dir, { recursive: true, force: true });
    });
    const input = new PassThrough();
    /** @type {string[]} */
    const out = [];
    const finished = new Promise((resolve) => {
      runBridge({
        socket,
        server: "pixellab",
        input,
        output: (line) => out.push(line),
        done: () => {
          resolve(undefined);
        },
      });
    });
    const send = async (/** @type {string} */ line, /** @type {number} */ replies) => {
      input.write(`${line}\n`);
      for (let i = 0; i < 100 && out.length < replies; i += 1) {
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
    };
    await send('{"jsonrpc":"2.0","id":1,"method":"initialize"}', 1);
    await send('{"jsonrpc":"2.0","method":"notifications/initialized"}', 1);
    await send('{"jsonrpc":"2.0","id":2,"method":"tools/list"}', 2);
    await send('{"jsonrpc":"2.0","id":3,"method":"tools/call"}', 3);
    input.end();
    await finished;
    expect(out.map((line) => parse(line).id)).toEqual([1, 2, 3]);
    expect(parse(out[2] ?? "{}").result).toEqual({ ok: true });
    expect(seen.every((request) => request.url === "/pixellab")).toBe(true);
    expect(seen.map((request) => request.session)).toEqual([undefined, "s-1", "s-1", "s-1"]);
  });

  it("answers a JSON-RPC error, not silence, when the proxy is unreachable", async () => {
    const input = new PassThrough();
    /** @type {string[]} */
    const out = [];
    const finished = new Promise((resolve) => {
      runBridge({
        socket: path.join(os.tmpdir(), "no-such-mcp.sock"),
        server: "pixellab",
        input,
        output: (line) => out.push(line),
        done: () => {
          resolve(undefined);
        },
      });
    });
    input.end('{"jsonrpc":"2.0","id":7,"method":"tools/list"}\n');
    await finished;
    expect(JSON.parse(out[0] ?? "{}")).toMatchObject({ id: 7, error: { code: -32000 } });
  });
});
