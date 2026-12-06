# ADR-0066: Role-scoped MCP through a host proxy

## Status

Accepted (2026-12-06). Issue #4865, operator decision. It narrows #753's
"no MCP server in a jail".

## Context

The asset-designer should call pixellab (`https://api.pixellab.ai/mcp`,
Streamable HTTP, a Bearer key). #753 bans every MCP server in a jail: one is
an open channel past hub's checks. And the key must never be inside a jail:
an injected agent can paste what it can read into a public reply.

## Decision

- **A proxy on the host, like support's (ADR-0025).** `mcp-proxy.mjs` runs
  once per employee on a unix socket in a 0700 directory, and only that
  employee's jail has the directory bound in. **The socket is the
  identity**: nothing a request says selects the employee or the role. It
  outlives a turn, not a build: `claude-llc stop` stops it, and claude-bot
  replaces one started from another build before it starts its own.
- **It forwards to one URL per server and nowhere else.** The path is
  `/<server>`; an unknown server or a role not on the server's list is 403,
  a server without a key is 503. It drops any `Authorization` or `Cookie`
  the jail sends, adds `Authorization: Bearer <key>` (read from the key file
  on every request, so rotation needs no reboot), never follows a redirect,
  and streams the answer unbuffered.
- **The registry is code** (`mcp-servers.mjs`): url, roles, requests per
  hour. Adding a server or a role is a reviewed change. `company.json`'s
  `mcpServers` says which have a key; the key is in
  `<credentials>/mcp/<server>.key`, entered without echo by
  `claude-llc-init` (`--mcp-key <server>` replaces it).
- **A stdio bridge in the jail** (`mcp-bridge.mjs`), because jails share the
  host's network: a loopback port in one jail would be every jail's port.
  Claude starts it from an `mcp.json` that holds no secret and no header.
- **Not hubd.** hubd is a request spool; MCP is a streaming HTTP session.
- **The spend cap is tool calls per hour, per role** (pixellab bills credits
  per call, and a login has no per-key limit). Only `tools/call` counts: the
  handshake and the listings Claude sends on every start spend no credits
  and are free, so a restart never eats the budget. Over it: 429, and the
  tool call fails with a plain error; the turn goes on.
- **The audit log** has one line per request: time, employee, role, server,
  JSON-RPC method, tool name, status, bytes. Never a header, a body or the
  key.
- **#753 becomes "only the role's MCP".** `agent-turn` still kills a turn
  that starts with a server the role is not given. It runs on the host as
  claude-bot's parent, so it computes the role's servers itself from the
  registry and `company.json`: nothing set inside the jail reaches it, and
  nothing the jail says is trusted.

## Consequences

A response that echoes the key back is not scanned for it: the key is never
in the jail, so the jail learns only what pixellab itself echoes. Accepted.
