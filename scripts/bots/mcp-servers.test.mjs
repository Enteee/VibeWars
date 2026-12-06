/** The MCP registry (#4865): who may use what, and what is set up. */
import { describe, expect, it } from "vitest";

import { MCP_SERVERS, keyFile, serversForRole, setUpServers } from "./mcp-servers.mjs";

describe("the registry", () => {
  it("gives pixellab to the asset-designer only, over https", () => {
    expect(MCP_SERVERS.pixellab?.roles).toEqual(["asset-designer"]);
    expect(MCP_SERVERS.pixellab?.url.startsWith("https://")).toBe(true);
  });
});

describe("setUpServers", () => {
  it("keeps the names in the registry", () => {
    expect(setUpServers({ mcpServers: ["pixellab", "elsewhere"] })).toEqual(["pixellab"]);
  });

  it("is empty for anything else", () => {
    expect(setUpServers(null)).toEqual([]);
    expect(setUpServers({})).toEqual([]);
    expect(setUpServers({ mcpServers: "pixellab" })).toEqual([]);
  });
});

describe("serversForRole", () => {
  it("lists a set-up server for a role on its list", () => {
    expect(serversForRole("asset-designer", ["pixellab"])).toEqual(["pixellab"]);
  });

  it("lists none for another role, or for a server not set up", () => {
    expect(serversForRole("developer", ["pixellab"])).toEqual([]);
    expect(serversForRole("asset-designer", [])).toEqual([]);
  });
});

describe("keyFile", () => {
  it("is under the credential home's mcp directory", () => {
    expect(keyFile("/c", "pixellab")).toBe("/c/mcp/pixellab.key");
  });
});
