/**
 * The init's MCP key step (#4865, ADR-0066): for each server in the
 * registry, the company's key in `<credentials>/mcp/<server>.key`, mode 0600,
 * asked without echo and checked once against the server. A key already there
 * is kept and never asked again, unless `--mcp-key <server>` says to replace
 * it; the proxy reads the file on every request, so a new key applies without
 * a reboot. Never in `company.json`, never logged.
 */
import fs from "node:fs";
import path from "node:path";

import { MCP_SERVERS } from "./mcp-servers.mjs";

/**
 * @param {string} credentials
 * @param {string} server
 * @returns {string}
 */
export function keyFile(credentials, server) {
  return path.join(credentials, "mcp", `${server}.key`);
}

/**
 * Whether a server's key is on disk, for the doctor.
 *
 * @param {string} credentials
 * @param {string} server
 * @returns {boolean}
 */
export function hasKey(credentials, server) {
  try {
    return fs.readFileSync(keyFile(credentials, server), "utf8").trim() !== "";
  } catch {
    return false;
  }
}

/**
 * The verdict of one MCP `initialize` POST: a 401 or 403 is a rejected key; any
 * other answer takes it; no answer leaves it unverified.
 *
 * @param {string} url
 * @param {string} key
 * @param {typeof fetch} [request]
 * @returns {Promise<"ok" | "rejected" | "unverified">}
 */
export async function verifyKey(url, key, request = fetch) {
  try {
    const res = await request(url, {
      method: "POST",
      headers: {
        authorization: `Bearer ${key}`,
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2025-03-26",
          capabilities: {},
          clientInfo: { name: "claude-llc-init", version: "0" },
        },
      }),
      signal: AbortSignal.timeout(15_000),
    });
    await res.body?.cancel();
    return res.status === 401 || res.status === 403 ? "rejected" : "ok";
  } catch {
    return "unverified";
  }
}

/**
 * @typedef {object} KeysOptions
 * @property {string} credentials
 * @property {string | null} replace the server whose key to ask for again, from `--mcp-key`
 * @property {(question: string) => Promise<string>} ask without echo
 * @property {(server: string, key: string) => Promise<"ok" | "rejected" | "unverified">} verify
 * @property {(line: string) => void} say
 */

/**
 * Sets up every registry server's key; returns those that have one.
 *
 * @param {KeysOptions} options
 * @returns {Promise<string[]>}
 */
export async function setUpMcpKeys({ credentials, replace, ask, verify, say }) {
  /** @type {string[]} */
  const setUp = [];
  for (const server of Object.keys(MCP_SERVERS)) {
    const present = hasKey(credentials, server);
    if (present && replace !== server) {
      say(`  ${`${server} key`.padEnd(34)} present`);
      setUp.push(server);
      continue;
    }
    let stored = present;
    for (;;) {
      const key = (await ask(`  ${server} API key (empty: skip): `)).trim();
      if (key === "") {
        break;
      }
      const verdict = await verify(server, key);
      if (verdict === "rejected") {
        say(`  ${server} rejected that key. Try again, or leave it empty to skip.`);
        continue;
      }
      const dir = path.join(credentials, "mcp");
      fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
      fs.chmodSync(dir, 0o700);
      const file = keyFile(credentials, server);
      fs.writeFileSync(file, `${key}\n`, { mode: 0o600 });
      fs.chmodSync(file, 0o600);
      say(`  ${`${server} key`.padEnd(34)} stored${verdict === "ok" ? "" : " (unverified)"}`);
      stored = true;
      break;
    }
    if (stored) {
      setUp.push(server);
    } else {
      const roles = MCP_SERVERS[server]?.roles.join(", ") ?? "";
      say(`  ${server.padEnd(34)} not set up: ${roles} has no ${server} tools`);
    }
  }
  return setUp;
}
