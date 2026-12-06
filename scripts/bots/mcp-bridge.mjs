/**
 * The jail's end of the MCP proxy (#4865, ADR-0066): a stdio MCP server
 * that Claude starts, which relays each JSON-RPC message it reads as a
 * Streamable-HTTP POST over the unix socket of the proxy, and writes the
 * JSON or event-stream replies back, one message per line. It is a bridge
 * and not a loopback port because jails share the host's network: a port in
 * one jail would be every jail's port.
 *
 *     node mcp-bridge.mjs <socket> <server>
 *
 * It holds no key and sends no credential; it keeps `Mcp-Session-Id`.
 */
import http from "node:http";
import { createInterface } from "node:readline";
import { pathToFileURL } from "node:url";

/**
 * The messages in a `text/event-stream` body: each event's `data` lines
 * joined, parsed as JSON; an event that is not JSON is dropped.
 *
 * @param {string} text
 * @returns {unknown[]}
 */
export function eventMessages(text) {
  /** @type {unknown[]} */
  const messages = [];
  for (const event of text.split(/\r?\n\r?\n/)) {
    const data = event
      .split(/\r?\n/)
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).replace(/^ /, ""))
      .join("\n");
    if (data === "") {
      continue;
    }
    try {
      messages.push(JSON.parse(data));
    } catch {
      /* not a message */
    }
  }
  return messages;
}

/**
 * The id of a JSON-RPC request, so a failure can be answered; null for a
 * notification or anything else.
 *
 * @param {unknown} message
 * @returns {string | number | null}
 */
function requestId(message) {
  if (typeof message !== "object" || message === null || !("method" in message)) {
    return null;
  }
  const id = "id" in message ? message.id : null;
  return typeof id === "string" || typeof id === "number" ? id : null;
}

/**
 * @typedef {object} BridgeOptions
 * @property {string} socket
 * @property {string} server
 * @property {(line: string) => void} write one message to Claude
 */

/**
 * @param {BridgeOptions} options
 * @returns {(line: string) => Promise<void>} relays one line from Claude
 */
export function createBridge({ socket, server, write }) {
  /** @type {string | null} */
  let session = null;

  return (line) =>
    new Promise((resolve) => {
      /** @type {unknown} */
      let message;
      try {
        message = JSON.parse(line);
      } catch {
        resolve();
        return;
      }
      const id = requestId(message);
      /** @param {string} text */
      const fail = (text) => {
        if (id !== null) {
          write(JSON.stringify({ jsonrpc: "2.0", id, error: { code: -32000, message: text } }));
        }
        resolve();
      };
      const req = http.request(
        {
          socketPath: socket,
          path: `/${server}`,
          method: "POST",
          headers: {
            "content-type": "application/json",
            accept: "application/json, text/event-stream",
            ...(session === null ? {} : { "mcp-session-id": session }),
          },
        },
        (res) => {
          const next = res.headers["mcp-session-id"];
          if (typeof next === "string") {
            session = next;
          }
          /** @type {Buffer[]} */
          const chunks = [];
          res.on("data", (/** @type {Buffer} */ chunk) => chunks.push(chunk));
          res.on("error", () => {
            fail("MCP proxy connection lost");
          });
          res.on("end", () => {
            const text = Buffer.concat(chunks).toString("utf8");
            const status = res.statusCode ?? 0;
            if (status === 202 || (status === 200 && text === "")) {
              resolve();
              return;
            }
            if (status < 200 || status >= 300) {
              fail(`MCP proxy answered ${String(status)}: ${text.trim().slice(0, 200)}`);
              return;
            }
            const type = res.headers["content-type"] ?? "";
            if (type.startsWith("text/event-stream")) {
              for (const reply of eventMessages(text)) {
                write(JSON.stringify(reply));
              }
            } else {
              try {
                write(JSON.stringify(JSON.parse(text)));
              } catch {
                fail("MCP server answered something that is not JSON");
                return;
              }
            }
            resolve();
          });
        },
      );
      req.setTimeout(10 * 60_000, () => {
        req.destroy();
      });
      req.on("error", () => {
        fail("MCP proxy unreachable");
      });
      req.end(line);
    });
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [socket, server] = process.argv.slice(2);
  if (socket === undefined || server === undefined) {
    console.error("usage: mcp-bridge.mjs <socket> <server>");
    process.exit(2);
  }
  const relay = createBridge({
    socket,
    server,
    write: (line) => {
      process.stdout.write(`${line}\n`);
    },
  });
  /** @type {Promise<void>[]} */
  const pending = [];
  const lines = createInterface({ input: process.stdin });
  lines.on("line", (line) => {
    if (line.trim() !== "") {
      pending.push(relay(line));
    }
  });
  lines.on("close", () => {
    void Promise.all(pending).then(() => {
      process.exit(0);
    });
  });
}
