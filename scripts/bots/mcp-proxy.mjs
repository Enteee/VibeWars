/**
 * A role's way to its MCP servers (#4865, ADR-0066): a host-side HTTP proxy
 * on a unix socket, one per employee, which forwards to the configured
 * server and adds the company's key itself, so the key is never in a jail.
 *
 * Identity is the socket: only this employee's jail has it bound in, and
 * nothing a request says selects the employee or the role. A request goes
 * to `/<server>`; an unknown server, or one the role may not use, is 403.
 * It forwards only to that server's configured URL, never follows a
 * redirect, drops every credential the jail sends, and streams the answer
 * without buffering. A budget of `tools/call` requests per role per rolling
 * hour is the only cap on spend (429 over it); the handshake and the
 * listings cost no credits and are not counted. One line per request goes
 * to the audit log: never a header, a body or the key.
 *
 *     node mcp-proxy.mjs <bot root> <employee> <credentials>
 *
 * claude-bot starts it before the turn of a role that has servers; one that
 * finds a proxy already answering exits.
 */
import fs from "node:fs";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { keyFile, MCP_SERVERS, serversForRole, setUpServers } from "./mcp-servers.mjs";
import { roleOf, parseStaff } from "./staff.mjs";

const HOUR_MS = 3_600_000;

/** Longest request body the proxy buffers; MCP requests are small. */
const MAX_BODY = 1_000_000;

/** How long the upstream may take to start answering. */
const UPSTREAM_MS = 60_000;

/**
 * Headers never forwarded, in either direction: credentials and cookies
 * (the proxy holds the key, and no session comes back to the jail), and the
 * hop-by-hop ones.
 */
const DROPPED = new Set([
  "authorization",
  "x-api-key",
  "proxy-authorization",
  "cookie",
  "set-cookie",
  "host",
  "connection",
  "keep-alive",
  "proxy-connection",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
  "content-length",
]);

/**
 * Whether one more tool call fits in the hour's budget.
 *
 * @param {readonly number[]} admitted epoch ms of the tool calls admitted so far
 * @param {number} now
 * @param {number} perHour
 * @returns {{ admit: boolean, admitted: number[] }}
 */
export function admitRequest(admitted, now, perHour) {
  const recent = admitted.filter((at) => now - at < HOUR_MS);
  return recent.length < perHour
    ? { admit: true, admitted: [...recent, now] }
    : { admit: false, admitted: recent };
}

/**
 * @param {http.IncomingHttpHeaders} incoming
 * @param {Record<string, string | string[]>} [extra]
 * @returns {Record<string, string | string[]>}
 */
function passed(incoming, extra = {}) {
  /** @type {Record<string, string | string[]>} */
  const headers = {};
  for (const [name, value] of Object.entries(incoming)) {
    if (value !== undefined && !DROPPED.has(name.toLowerCase())) {
      headers[name.toLowerCase()] = value;
    }
  }
  return { ...headers, ...extra };
}

/**
 * The headers sent upstream: the jail's, without any credential or
 * hop-by-hop header, with the company's key.
 *
 * @param {http.IncomingHttpHeaders} incoming
 * @param {string} key
 * @param {string} host
 * @returns {Record<string, string | string[]>}
 */
export function upstreamHeaders(incoming, key, host) {
  return passed(incoming, { authorization: `Bearer ${key}`, host });
}

/**
 * What the audit log records of a request body: the JSON-RPC method and,
 * for a tool call, the tool's name. Never arguments.
 *
 * @param {string} body
 * @returns {{ method: string | null, tool: string | null, single: boolean }}
 */
export function describeBody(body) {
  /** @type {unknown} */
  let parsed = null;
  try {
    parsed = JSON.parse(body);
  } catch {
    /* not JSON: nothing to say */
  }
  if (Array.isArray(parsed)) {
    return { method: null, tool: null, single: false };
  }
  const first = parsed;
  if (typeof first !== "object" || first === null) {
    return { method: null, tool: null, single: false };
  }
  const method = "method" in first && typeof first.method === "string" ? first.method : null;
  const params = "params" in first ? first.params : null;
  const tool =
    method === "tools/call" &&
    typeof params === "object" &&
    params !== null &&
    "name" in params &&
    typeof params.name === "string"
      ? params.name
      : null;
  return { method, tool, single: true };
}

/**
 * @typedef {object} ProxyOptions
 * @property {string} employee the one employee whose jail has this socket
 * @property {() => string[] | null} setUp `company.json`'s set-up servers, read anew per request
 * @property {(employee: string) => boolean} hired whether `staff.json` has the employee, read anew
 * @property {(server: string) => string | null} readKey a server's key, read anew per request
 * @property {() => Record<string, number[]>} loadBudget tool calls admitted per role
 * @property {(budget: Record<string, number[]>) => void} saveBudget
 * @property {() => number} now epoch ms
 * @property {(url: URL, options: https.RequestOptions) => http.ClientRequest} upstream
 * @property {(line: string) => void} audit one JSON line per request
 * @property {number} [upstreamMs]
 */

/**
 * The proxy's server; the caller makes it listen.
 *
 * @param {ProxyOptions} options
 * @returns {http.Server}
 */
export function createMcpProxy(options) {
  const { employee, setUp, hired, readKey, loadBudget, saveBudget, now, upstream, audit } = options;
  const upstreamMs = options.upstreamMs ?? UPSTREAM_MS;
  const role = roleOf(employee) ?? "";

  return http.createServer((req, res) => {
    const server = (req.url ?? "").split("?")[0]?.replace(/^\//, "") ?? "";
    /** @type {{ method: string | null, tool: string | null, single: boolean }} */
    let what = { method: null, tool: null, single: false };
    let bytes = 0;
    let done = false;
    /**
     * @param {number} status
     * @param {string} [text]
     */
    const finish = (status, text) => {
      if (done) {
        return;
      }
      done = true;
      audit(
        JSON.stringify({
          ts: new Date(now()).toISOString(),
          employee,
          role,
          server,
          method: what.method,
          tool: what.tool,
          status,
          bytes,
        }),
      );
      if (text !== undefined && !res.headersSent) {
        res.writeHead(status, { "content-type": "text/plain" }).end(`${text}\n`);
      }
    };
    /**
     * @param {number} status
     * @param {string} text
     */
    const refuse = (status, text) => {
      req.resume();
      finish(status, text);
    };

    const spec = Object.hasOwn(MCP_SERVERS, server) ? MCP_SERVERS[server] : undefined;
    if (spec === undefined || !hired(employee) || !spec.roles.includes(role)) {
      refuse(403, "that MCP server is not available to this role");
      return;
    }
    if (!serversForRole(role, setUp() ?? []).includes(server)) {
      refuse(503, `${server} is not set up: no key`);
      return;
    }
    if (req.method !== "POST" && req.method !== "GET" && req.method !== "DELETE") {
      refuse(405, "POST, GET or DELETE only");
      return;
    }
    const key = readKey(server);
    if (key === null || key === "") {
      refuse(503, `${server} is not set up: no key`);
      return;
    }
    /** @type {Buffer[]} */
    const chunks = [];
    let size = 0;
    let tooBig = false;
    req.on("data", (/** @type {Buffer} */ chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        tooBig = true;
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (tooBig) {
        finish(413, "request too large");
        return;
      }
      const body = Buffer.concat(chunks);
      what = describeBody(body.toString("utf8"));
      const encoding = req.headers["content-encoding"];
      if (encoding !== undefined && encoding !== "identity") {
        finish(400, "a content-encoding is refused: the body must be readable to count");
        return;
      }
      if (req.method !== "POST" && body.length > 0) {
        finish(400, "only a POST carries a body");
        return;
      }
      if (req.method === "POST" && !what.single) {
        finish(400, "only one JSON-RPC object per request: one request, one budget unit");
        return;
      }
      // Only a tool call spends the server's credits, so only a tool call
      // spends the budget: Claude's handshake on every start is free.
      if (what.method === "tools/call") {
        const budget = loadBudget();
        const admission = admitRequest(budget[role] ?? [], now(), spec.toolCallsPerHour);
        budget[role] = admission.admitted;
        saveBudget(budget);
        if (!admission.admit) {
          finish(
            429,
            `${server} paused: over ${String(spec.toolCallsPerHour)} tool calls this hour`,
          );
          return;
        }
      }
      const url = new URL(spec.url);
      const out = upstream(url, {
        method: req.method,
        headers: {
          ...upstreamHeaders(req.headers, key, url.host),
          ...(body.length > 0 ? { "content-length": String(body.length) } : {}),
        },
      });
      const timer = setTimeout(() => {
        out.destroy();
      }, upstreamMs);
      out.on("response", (answer) => {
        clearTimeout(timer);
        const status = answer.statusCode ?? 502;
        if (status >= 300 && status < 400) {
          answer.resume();
          finish(502, "upstream redirected; not followed");
          return;
        }
        res.writeHead(status, passed(answer.headers));
        answer.on("data", (/** @type {Buffer} */ chunk) => {
          bytes += chunk.length;
        });
        answer.on("end", () => {
          finish(status);
        });
        answer.on("error", () => {
          finish(502);
          res.destroy();
        });
        answer.pipe(res);
      });
      out.on("error", () => {
        clearTimeout(timer);
        if (res.headersSent) {
          finish(502);
          res.destroy();
        } else {
          finish(502, "upstream unreachable");
        }
      });
      out.end(body);
    });
  });
}

/**
 * @param {string} file
 * @returns {string | null}
 */
function readOrNull(file) {
  try {
    return fs.readFileSync(file, "utf8");
  } catch {
    return null;
  }
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [botRoot, employee, credentials] = process.argv.slice(2);
  if (botRoot === undefined || employee === undefined || credentials === undefined) {
    console.error("usage: mcp-proxy.mjs <bot root> <employee> <credentials>");
    process.exit(2);
  }
  const dir = path.join(botRoot, "mcp-proxy");
  const socket = path.join(dir, employee, "mcp.sock");
  const answering = await new Promise(
    /** @param {(answering: boolean) => void} resolve */ (resolve) => {
      const probe = net.connect(socket);
      probe.on("connect", () => {
        probe.destroy();
        resolve(true);
      });
      probe.on("error", () => {
        resolve(false);
      });
    },
  );
  if (answering) {
    process.exit(0);
  }
  fs.rmSync(socket, { force: true });
  const budgetFile = path.join(dir, "budget.json");
  const server = createMcpProxy({
    employee,
    setUp: () => {
      try {
        return setUpServers(JSON.parse(readOrNull(path.join(botRoot, "company.json")) ?? "null"));
      } catch {
        return null;
      }
    },
    hired: (id) => {
      try {
        return id in parseStaff(readOrNull(path.join(botRoot, "staff.json")) ?? "").employees;
      } catch {
        return false;
      }
    },
    readKey: (name) => readOrNull(keyFile(credentials, name))?.trim() ?? null,
    loadBudget: () => {
      try {
        const parsed = /** @type {unknown} */ (JSON.parse(readOrNull(budgetFile) ?? "{}"));
        return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)
          ? /** @type {Record<string, number[]>} */ (parsed)
          : {};
      } catch {
        return {};
      }
    },
    saveBudget: (budget) => {
      const tmp = `${budgetFile}.${String(process.pid)}`;
      fs.writeFileSync(tmp, JSON.stringify(budget));
      fs.renameSync(tmp, budgetFile);
    },
    now: Date.now,
    upstream: (url, requestOptions) =>
      https.request({
        ...requestOptions,
        host: url.hostname,
        port: url.port || 443,
        path: url.pathname + url.search,
      }),
    audit: (line) => {
      fs.appendFileSync(path.join(dir, "audit.jsonl"), `${line}\n`);
    },
  });
  server.listen(socket, () => {
    fs.chmodSync(socket, 0o600);
  });
}
