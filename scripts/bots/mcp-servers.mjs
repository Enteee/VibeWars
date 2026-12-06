/**
 * The MCP servers a role may use (#4865, ADR-0066): the one registry the host
 * proxy, `claude-bot` and the init read. Adding a server, or a role to one,
 * is a code change and is reviewed. Which servers are *set up* (have a key)
 * is `company.json`'s `mcpServers`, never this file.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

/**
 * @typedef {object} McpServer
 * @property {string} url the only address the proxy forwards to
 * @property {readonly string[]} roles the roles that may use it
 * @property {number} requestsPerHour the budget, per role, over a rolling hour
 */

/** @type {Readonly<Record<string, McpServer>>} */
export const MCP_SERVERS = {
  pixellab: {
    url: "https://api.pixellab.ai/mcp",
    roles: ["asset-designer"],
    requestsPerHour: 120,
  },
};

/**
 * The servers a role may use, among those set up.
 *
 * @param {string} role
 * @param {readonly string[]} setUp `company.json`'s `mcpServers`
 * @returns {string[]}
 */
export function serversForRole(role, setUp) {
  return Object.entries(MCP_SERVERS)
    .filter(([name, server]) => setUp.includes(name) && server.roles.includes(role))
    .map(([name]) => name);
}

/**
 * The set-up servers of a parsed `company.json`; a name the registry does
 * not know is refused, with no default.
 *
 * @param {unknown} company
 * @returns {string[]}
 */
export function setUpServers(company) {
  const names =
    typeof company === "object" && company !== null && "mcpServers" in company
      ? company.mcpServers
      : [];
  if (!Array.isArray(names)) {
    return [];
  }
  /** @type {string[]} */
  const known = [];
  for (const name of /** @type {unknown[]} */ (names)) {
    if (typeof name === "string" && Object.hasOwn(MCP_SERVERS, name)) {
      known.push(name);
    }
  }
  return known;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [root, role] = process.argv.slice(2);
  if (root === undefined || role === undefined) {
    console.error("usage: mcp-servers.mjs <root> <role>");
    process.exit(2);
  }
  /** @type {unknown} */
  let company = null;
  try {
    company = JSON.parse(fs.readFileSync(path.join(root, "company.json"), "utf8"));
  } catch {
    // No company.json, or not JSON: none set up, so none for the role.
  }
  console.log(serversForRole(role, setUpServers(company)).join(","));
}
