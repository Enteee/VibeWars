/**
 * A role's only way to its MCP servers (#4865, ADR-0066): a host-side HTTP
 * proxy on a unix socket, after `support-proxy.mjs` (ADR-0025). The key lives
 * on the host; the jail's `mcp-bridge.mjs` talks to this socket.
 *
 * Identity is the socket: it is bound into one employee's jail only, so
 * nothing the jail sends picks the employee or the role. Per request the
 * proxy maps `/<server>` to the registry's URL (no other host or path),
 * refuses a role the server does not list, drops any credential or cookie
 * the jail sends and sets `Authorization: Bearer <key>` from the key file,
 * read anew each time so rotating it needs no restart. Bodies stream through
 * unbuffered on the way back. A role has a rolling hourly request budget,
 * counted across its employees. One line per request goes to `audit.jsonl`:
 * method, tool name, status, bytes; never a header, a key or a body.
 *
 *     node mcp-proxy.mjs <root> <credentials> <employee>
 *
 * `<root>` is `$VIBEWARS_BOT_ROOT`; the socket is
 * `<root>/mcp-proxy/<employee>/mcp.sock`. A proxy that finds one already
 * answering exits.
 */
import fs from "node:fs";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { MCP_SERVERS, setUpServers } from "./mcp-servers.mjs";
import { admitRequest } from "./support-proxy.mjs";

/** The longest a request body the proxy reads for its audit line, bytes. */
const MAX_BODY = 4_000_000;

/** An upstream that sends nothing for this long is given up on, ms. */
export const UPSTREAM_IDLE_MS = 60_000;

/** Headers never forwarded in either direction. */
const DROPPED = new Set([
  "authorization",
  "x-api-key",
  "proxy-authorization",
  "cookie",
  "set-cookie",
  "host",
  "content-length",
  "connection",
  "keep-alive",
  "proxy-connection",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
]);

/**
 * The server a request names: `/<name>` and nothing else.
 *
 * @param {string | undefined} url
 * @returns {string | null}
 */
export function serverOf(url) {
  const match = /^\/([a-z0-9-]+)$/.exec(String(url));
  return match?.[1] ?? null;
}

/**
 * Why a request is refused, or null: an unknown server or a role it does
 * not list is 403, a server not set up is 503.
 *
 * @param {string | null} server
 * @param {string} role
 * @param {readonly string[]} setUp
 * @returns {{ status: number, text: string } | null}
 */
export function refusal(server, role, setUp) {
  if (server === null || !Object.hasOwn(MCP_SERVERS, server)) {
    return { status: 403, text: "no such MCP server" };
  }
  if (!MCP_SERVERS[server]?.roles.includes(role)) {
    return { status: 403, text: `${server} is not available to ${role}` };
  }
  if (!setUp.includes(server)) {
    return { status: 503, text: `${server} is not set up` };
  }
  return null;
}

/**
 * The method and tool name of a JSON-RPC body, for the audit line; a batch
 * lists each.
 *
 * @param {string} body
 * @returns {{ method: string, tool: string | null }}
 */
export function rpcOf(body) {
  try {
    const parsed = /** @type {unknown} */ (JSON.parse(body));
    const first = Array.isArray(parsed) ? /** @type {unknown} */ (parsed[0]) : parsed;
    if (typeof first !== "object" || first === null) {
      return { method: "?", tool: null };
    }
    const method = "method" in first && typeof first.method === "string" ? first.method : "?";
    const params = "params" in first ? first.params : null;
    const tool =
      typeof params === "object" && params !== null && "name" in params
        ? String(params.name)
        : null;
    return { method, tool };
  } catch {
    return { method: "?", tool: null };
  }
}

/**
 * @param {http.IncomingHttpHeaders} incoming
 * @param {string} key
 * @param {URL} target
 * @param {number} length
 * @returns {Record<string, string | string[]>}
 */
export function upstreamHeaders(incoming, key, target, length) {
  /** @type {Record<string, string | string[]>} */
  const headers = {};
  for (const [name, value] of Object.entries(incoming)) {
    if (value !== undefined && !DROPPED.has(name.toLowerCase())) {
      headers[name.toLowerCase()] = value;
    }
  }
  headers.authorization = `Bearer ${key}`;
  headers.host = target.host;
  headers["content-length"] = String(length);
  return headers;
}

/**
 * @typedef {object} ProxyOptions
 * @property {string} employee
 * @property {string} role the employee's role
 * @property {() => unknown} readCompany `company.json`, parsed, read anew per request
 * @property {() => boolean} employed whether `staff.json` still lists the employee
 * @property {(server: string) => string | null} readKey the key file, read anew per request
 * @property {() => Record<string, number[]>} readBudget the admitted requests per role
 * @property {(budget: Record<string, number[]>) => void} writeBudget
 * @property {() => number} now epoch ms
 * @property {(url: URL, options: http.RequestOptions) => http.ClientRequest} upstream
 * @property {(line: string) => void} audit one JSON line
 * @property {(line: string) => void} log
 */

/**
 * The proxy's server; the caller makes it listen.
 *
 * @param {ProxyOptions} options
 * @returns {http.Server}
 */
export function createMcpProxy(options) {
  const { employee, role, now, audit } = options;
  return http.createServer((req, res) => {
    /** @type {Buffer[]} */
    const chunks = [];
    let size = 0;
    let tooBig = false;
    req.on("data", (/** @type {Buffer} */ chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        tooBig = true;
      } else {
        chunks.push(chunk);
      }
    });
    req.on("end", () => {
      const body = Buffer.concat(chunks);
      const { method, tool } = rpcOf(body.toString("utf8"));
      const server = serverOf(req.url);
      let status = 0;
      let bytes = 0;
      const finish = () => {
        audit(
          JSON.stringify({
            ts: new Date(now()).toISOString(),
            employee,
            role,
            server,
            method,
            tool,
            status,
            bytes,
          }),
        );
      };
      /**
       * @param {number} code
       * @param {string} text
       */
      const refuse = (code, text) => {
        status = code;
        options.log(`mcp-proxy: ${employee}: ${text}`);
        res.writeHead(code, { "content-type": "text/plain" }).end(`${text}\n`);
        finish();
      };
      if (tooBig) {
        refuse(413, "request too large");
        return;
      }
      const setUp = setUpServers(options.readCompany());
      const refused = options.employed()
        ? refusal(server, role, setUp)
        : { status: 403, text: `${employee} is not employed` };
      if (refused !== null || server === null) {
        refuse(refused?.status ?? 403, refused?.text ?? "no such MCP server");
        return;
      }
      const config = MCP_SERVERS[server];
      if (config === undefined) {
        refuse(403, "no such MCP server");
        return;
      }
      const key = options.readKey(server)?.trim() ?? "";
      if (key === "") {
        refuse(503, `${server} has no key`);
        return;
      }
      const budget = options.readBudget();
      const decision = admitRequest(budget[role] ?? [], now(), config.requestsPerHour);
      options.writeBudget({ ...budget, [role]: decision.admitted });
      if (!decision.admit) {
        refuse(429, `over ${String(config.requestsPerHour)} ${server} requests this hour`);
        return;
      }
      const target = new URL(config.url);
      const out = options.upstream(target, {
        method: req.method,
        path: `${target.pathname}${target.search}`,
        headers: upstreamHeaders(req.headers, key, target, body.length),
        timeout: UPSTREAM_IDLE_MS,
      });
      out.on("timeout", () => {
        out.destroy(new Error("upstream idle"));
      });
      out.on("response", (answer) => {
        const code = answer.statusCode ?? 502;
        if (code >= 300 && code < 400) {
          answer.resume();
          refuse(502, "upstream redirected; not followed");
          return;
        }
        status = code;
        /** @type {Record<string, string | string[]>} */
        const headers = {};
        for (const [name, value] of Object.entries(answer.headers)) {
          if (value !== undefined && !DROPPED.has(name.toLowerCase())) {
            headers[name] = value;
          }
        }
        res.writeHead(code, headers);
        answer.on("data", (/** @type {Buffer} */ chunk) => {
          bytes += chunk.length;
        });
        answer.on("end", finish);
        answer.on("error", () => {
          res.destroy();
          finish();
        });
        answer.pipe(res);
      });
      out.on("error", () => {
        if (!res.headersSent) {
          refuse(502, "upstream unreachable");
        } else {
          res.destroy();
          finish();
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

/**
 * @param {string} file
 * @returns {unknown}
 */
function readJson(file) {
  try {
    return /** @type {unknown} */ (JSON.parse(readOrNull(file) ?? "null"));
  } catch {
    return null;
  }
}

/**
 * Whether `staff.json` lists the employee. An employee is its role's bare name
 * (seat 1) or `<role>@<n>`.
 *
 * @param {unknown} staff
 * @param {string} employee
 * @returns {boolean}
 */
export function listed(staff, employee) {
  const employees =
    typeof staff === "object" && staff !== null && "employees" in staff ? staff.employees : null;
  return typeof employees === "object" && employees !== null && Object.hasOwn(employees, employee);
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [root, credentials, employee] = process.argv.slice(2);
  if (root === undefined || credentials === undefined || employee === undefined) {
    console.error("usage: mcp-proxy.mjs <root> <credentials> <employee>");
    process.exit(2);
  }
  const dir = path.join(root, "mcp-proxy");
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
    role: employee.split("@")[0] ?? employee,
    readCompany: () => readJson(path.join(root, "company.json")),
    employed: () => listed(readJson(path.join(root, "staff.json")), employee),
    readKey: (name) => readOrNull(path.join(credentials, "mcp", `${name}.key`)),
    readBudget: () => {
      const stored = readJson(budgetFile);
      return typeof stored === "object" && stored !== null && !Array.isArray(stored)
        ? /** @type {Record<string, number[]>} */ (stored)
        : {};
    },
    writeBudget: (budget) => {
      const tmp = `${budgetFile}.${String(process.pid)}`;
      fs.writeFileSync(tmp, JSON.stringify(budget), { mode: 0o600 });
      fs.renameSync(tmp, budgetFile);
    },
    now: Date.now,
    upstream: (url, requestOptions) =>
      (url.protocol === "https:" ? https : http).request(url, requestOptions),
    audit: (line) => {
      fs.appendFileSync(path.join(dir, "audit.jsonl"), `${line}\n`, { mode: 0o600 });
    },
    log: (line) => {
      console.error(line);
    },
  });
  server.listen(socket, () => {
    fs.chmodSync(socket, 0o600);
  });
}
