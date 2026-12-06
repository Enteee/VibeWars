/**
 * The jail's side of a role's MCP server (#4865, ADR-0066): a stdio MCP
 * server that Claude starts. It relays each JSON-RPC message from stdin as a
 * Streamable-HTTP POST over the unix socket the host proxy listens on
 * (`mcp-proxy.mjs`), and writes the JSON or event-stream replies to stdout,
 * one message a line. It keeps `Mcp-Session-Id` between requests. It holds
 * no secret and picks no server but the one it is started for: the host
 * decides what that is allowed to reach.
 *
 *     node mcp-bridge.mjs <socket> <server>
 */
import http from "node:http";
import { createInterface } from "node:readline";
import { pathToFileURL } from "node:url";

/**
 * The JSON of each `data:` event in an event stream, as messages arrive.
 *
 * @param {(json: string) => void} emit
 * @returns {{ write(chunk: string): void, end(): void }}
 */
export function eventStream(emit) {
  let pending = "";
  /** @type {string[]} */
  let data = [];
  /** @param {string} text */
  const line = (text) => {
    if (text === "") {
      if (data.length > 0) {
        emit(data.join("\n"));
      }
      data = [];
    } else if (text.startsWith("data:")) {
      data.push(text.slice(5).replace(/^ /, ""));
    }
  };
  return {
    write(chunk) {
      pending += chunk;
      const lines = pending.split(/\r?\n/);
      pending = lines.pop() ?? "";
      lines.forEach(line);
    },
    end() {
      if (pending !== "") {
        line(pending);
      }
      line("");
    },
  };
}

/**
 * @param {string} message one JSON-RPC message
 * @returns {unknown} its id, or undefined for a notification
 */
function idOf(message) {
  try {
    const parsed = /** @type {unknown} */ (JSON.parse(message));
    return typeof parsed === "object" && parsed !== null && "id" in parsed ? parsed.id : undefined;
  } catch {
    return undefined;
  }
}

/**
 * @typedef {object} BridgeOptions
 * @property {string} socket the proxy's unix socket
 * @property {string} server the registry's name, the request path
 * @property {NodeJS.ReadableStream} input
 * @property {(line: string) => void} output one JSON message
 * @property {() => void} [done] called when stdin ends and every request is answered
 */

/**
 * Starts relaying; each message is its own request, so a slow tool call does
 * not hold up the next.
 *
 * @param {BridgeOptions} options
 */
export function runBridge({ socket, server, input, output, done }) {
  /** @type {string | undefined} */
  let session;
  let inflight = 0;
  let ended = false;
  const settle = () => {
    if (ended && inflight === 0) {
      done?.();
    }
  };
  /**
   * @param {string} message
   * @param {string} reason
   */
  const fail = (message, reason) => {
    const id = idOf(message);
    if (id !== undefined) {
      output(JSON.stringify({ jsonrpc: "2.0", id, error: { code: -32000, message: reason } }));
    }
  };
  /** @param {string} message */
  const send = (message) => {
    inflight += 1;
    const finish = () => {
      inflight -= 1;
      settle();
    };
    const body = Buffer.from(message);
    /** @type {Record<string, string>} */
    const headers = {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      "content-length": String(body.length),
    };
    if (session !== undefined) {
      headers["mcp-session-id"] = session;
    }
    const req = http.request({ socketPath: socket, path: `/${server}`, method: "POST", headers });
    req.on("response", (res) => {
      const sid = res.headers["mcp-session-id"];
      if (typeof sid === "string") {
        session = sid;
      }
      res.setEncoding("utf8");
      const type = res.headers["content-type"] ?? "";
      if ((res.statusCode ?? 0) >= 400) {
        let text = "";
        res.on("data", (/** @type {string} */ chunk) => {
          text += chunk.slice(0, 300);
        });
        res.on("end", () => {
          fail(message, `${server}: HTTP ${String(res.statusCode)} ${text.trim()}`.trim());
          finish();
        });
        return;
      }
      /** @param {string} json */
      const emit = (json) => {
        try {
          const parsed = /** @type {unknown} */ (JSON.parse(json));
          for (const each of Array.isArray(parsed) ? /** @type {unknown[]} */ (parsed) : [parsed]) {
            output(JSON.stringify(each));
          }
        } catch {
          fail(message, `${server}: a reply that is not JSON`);
        }
      };
      if (type.includes("text/event-stream")) {
        const events = eventStream(emit);
        res.on("data", (/** @type {string} */ chunk) => {
          events.write(chunk);
        });
        res.on("end", () => {
          events.end();
          finish();
        });
      } else {
        let text = "";
        res.on("data", (/** @type {string} */ chunk) => {
          text += chunk;
        });
        res.on("end", () => {
          if (text.trim() !== "") {
            emit(text);
          }
          finish();
        });
      }
      res.on("error", () => {
        fail(message, `${server}: the reply broke off`);
        finish();
      });
    });
    req.on("error", (error) => {
      fail(message, `${server} proxy unreachable: ${error.message}`);
      finish();
    });
    req.end(body);
  };
  const lines = createInterface({ input });
  lines.on("line", (line) => {
    if (line.trim() !== "") {
      send(line);
    }
  });
  lines.on("close", () => {
    ended = true;
    settle();
  });
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [socket, server] = process.argv.slice(2);
  if (socket === undefined || server === undefined) {
    console.error("usage: mcp-bridge.mjs <socket> <server>");
    process.exit(2);
  }
  runBridge({
    socket,
    server,
    input: process.stdin,
    output: (line) => {
      process.stdout.write(`${line}\n`);
    },
    done: () => {
      process.exit(0);
    },
  });
}
