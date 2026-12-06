/**
 * `claude-llc-init`'s MCP step (#4865, ADR-0066): for each server in the
 * registry, the key it is called with, kept on the host at
 * `<credentials>/mcp/<server>.key` (0600, in a 0700 directory) and never
 * anywhere else: not in `company.json`, not in a log, not on the terminal.
 */
import fs from "node:fs";
import path from "node:path";
import { Writable } from "node:stream";
import { createInterface } from "node:readline";

import { keyFile, MCP_SERVERS } from "./mcp-servers.mjs";

/**
 * Reads one line without echoing it.
 *
 * @param {string} question
 * @returns {Promise<string>}
 */
export async function askHidden(question) {
  process.stdout.write(question);
  const silent = new Writable({
    write(_chunk, _encoding, done) {
      done();
    },
  });
  const line = createInterface({ input: process.stdin, output: silent, terminal: true });
  try {
    return await new Promise((resolve) => {
      line.once("line", resolve);
    });
  } finally {
    line.close();
    process.stdout.write("\n");
  }
}

/**
 * One MCP `initialize` POST with the key.
 *
 * @param {string} server
 * @param {string} key
 * @returns {Promise<"ok" | "rejected" | "unverified">} rejected: 401 or 403;
 *   unverified: the network failed or the answer says nothing about the key
 */
export async function verifyKey(server, key) {
  const spec = MCP_SERVERS[server];
  if (spec === undefined) {
    return "unverified";
  }
  try {
    const answer = await fetch(spec.url, {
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
          clientInfo: { name: "claude-llc-init", version: "1" },
        },
      }),
      redirect: "manual",
      signal: AbortSignal.timeout(15_000),
    });
    if (answer.status === 401 || answer.status === 403) {
      return "rejected";
    }
    return answer.ok ? "ok" : "unverified";
  } catch {
    return "unverified";
  }
}

/**
 * Asks for the key of every registry server that has none (or every one
 * named in `rotate`), checks it, and stores it.
 *
 * @param {{
 *   credentials: string,
 *   rotate: readonly string[],
 *   ask: (question: string) => Promise<string>,
 *   verify: (server: string, key: string) => Promise<"ok" | "rejected" | "unverified">,
 *   say: (line: string) => void,
 * }} deps `ask` must not echo
 * @returns {Promise<string[]>} the servers that have a key: `company.json`'s `mcpServers`
 */
export async function setUpMcpKeys({ credentials, rotate, ask, verify, say }) {
  /** @type {string[]} */
  const haveKey = [];
  for (const server of Object.keys(MCP_SERVERS)) {
    const file = keyFile(credentials, server);
    if (fs.existsSync(file) && !rotate.includes(server)) {
      say(`  ${server} key: present`);
      haveKey.push(server);
      continue;
    }
    for (;;) {
      const key = (await ask(`  ${server} API key (empty: skip): `)).trim();
      if (key === "") {
        say(`  ${server} key: skipped; its tools stay off`);
        if (fs.existsSync(file)) {
          haveKey.push(server);
        }
        break;
      }
      const verdict = await verify(server, key);
      if (verdict === "rejected") {
        say(`  ${server} refused that key (401/403). Try again.`);
        continue;
      }
      fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
      fs.chmodSync(path.dirname(file), 0o700);
      fs.writeFileSync(file, `${key}\n`, { mode: 0o600 });
      fs.chmodSync(file, 0o600);
      say(
        `  ${server} key: stored${verdict === "ok" ? "" : " (unverified: no answer from the server)"}`,
      );
      haveKey.push(server);
      break;
    }
  }
  return haveKey;
}
