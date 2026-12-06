/**
 * The MCP servers a role may use (#4865, ADR-0066): the one registry the host
 * proxy, `claude-bot` and the init read. Adding a server, or a role to one,
 * is a code change and is reviewed. Which servers are *set up* (have a key)
 * is `company.json`'s `mcpServers`, never this file.
 */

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
