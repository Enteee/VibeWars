/**
 * The MCP servers a role may use (#4865, ADR-0066): a registry in code, so
 * adding a server or a role is a reviewed change, never a file drop.
 *
 * The key of a server is on the host only, in `<credentials>/mcp/<server>.key`
 * (see `mcp-key.mjs`); which servers have one is `mcpServers` in
 * `company.json`. As a command it prints the servers set up for a role,
 * comma-separated, for `claude-bot` to read:
 *
 *     node mcp-servers.mjs <role> <company.json>
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

/**
 * @typedef {object} McpServer
 * @property {string} url the one upstream the proxy forwards to
 * @property {readonly string[]} roles the roles that may use it
 * @property {number} toolCallsPerHour the budget of all those roles together:
 *   `tools/call` requests, which spend the server's credits; the handshake
 *   (`initialize`, `tools/list`, …) is free
 */

/** @type {Readonly<Record<string, McpServer>>} */
export const MCP_SERVERS = {
  pixellab: {
    url: "https://api.pixellab.ai/mcp",
    roles: ["asset-designer"],
    toolCallsPerHour: 120,
  },
};

/**
 * @param {string} credentials the company's credential home
 * @param {string} server
 * @returns {string}
 */
export function keyFile(credentials, server) {
  return path.join(credentials, "mcp", `${server}.key`);
}

/**
 * The servers named by `company.json`'s `mcpServers`: a list of strings in
 * the registry, else none.
 *
 * @param {unknown} config the parsed `company.json`
 * @returns {string[]}
 */
export function setUpServers(config) {
  const named =
    typeof config === "object" && config !== null && "mcpServers" in config
      ? config.mcpServers
      : null;
  if (!Array.isArray(named)) {
    return [];
  }
  return /** @type {unknown[]} */ (named).filter(
    (name) => typeof name === "string" && Object.hasOwn(MCP_SERVERS, name),
  );
}

/**
 * @param {string} role
 * @param {readonly string[]} setUp
 * @returns {string[]} the set-up servers the role may use
 */
export function serversForRole(role, setUp) {
  return setUp.filter((name) => MCP_SERVERS[name]?.roles.includes(role) === true);
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [role, company] = process.argv.slice(2);
  if (role === undefined || company === undefined) {
    console.error("usage: mcp-servers.mjs <role> <company.json>");
    process.exit(2);
  }
  /** @type {unknown} */
  let config = null;
  try {
    config = JSON.parse(fs.readFileSync(company, "utf8"));
  } catch {
    /* no company.json yet: no servers */
  }
  console.log(serversForRole(role, setUpServers(config)).join(","));
}
