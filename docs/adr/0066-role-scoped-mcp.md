# ADR-0066: Role-scoped MCP servers through a host-side proxy

Status: accepted

## Context

The jail has no MCP server on purpose (#753): an MCP server is a channel to
the outside that `hub` does not check. The asset-designer needs one, pixellab,
to draw sprites. The key for it must never be inside a jail.

## Decision

- `scripts/bots/mcp-servers.mjs` is the registry: each server's one URL, the
  roles that may use it, and an hourly request budget per role. Adding a
  server or a role is a reviewed code change.
- The company's key lives in `<credentials>/mcp/<server>.key`, mode 0600,
  asked for by the init (muted) and never put in `company.json`, which only
  lists the servers that are set up (`mcpServers`).
- `claude-bot` starts `mcp-proxy.mjs` on the host for each employee whose role
  the registry lists. The proxy listens on a unix socket, adds the key,
  forwards only to the registered URL, and counts requests against the
  budget. It refuses an employee that is not on `staff.json`.
- The jail gets that socket and `mcp-bridge.mjs`, a stdio bridge, through
  `--mcp-config`. `--strict-mcp-config` stays, so nothing else loads.
- `agent-turn.mjs` still kills a turn whose init lists an MCP server, except
  those named in `VIBEWARS_MCP_SERVERS`, which `claude-bot` sets from the same
  registry.
- `company doctor` reports which servers have a key.

## Consequences

A compromised jail can spend the role's budget on the registered server and
nothing else; it cannot read the key or reach another URL through the proxy.
