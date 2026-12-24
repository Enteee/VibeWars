import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import relays from "../src/net/transport/relays.json" with { type: "json" };
import { cspPlugin, cspPolicy } from "./csp.js";

const WEB = path.resolve(import.meta.dirname, "..");

function transform(file: string): { before: string; after: string } {
  const before = readFileSync(path.join(WEB, file), "utf8");
  const hook = cspPlugin().transformIndexHtml;
  const fn = typeof hook === "function" ? hook : hook?.handler;
  const after = (fn as unknown as (html: string, ctx: { path: string }) => string)(before, {
    path: `/${file}`,
  });
  return { before, after };
}

/** The policy's directives, each with its sources. */
function directives(policy: string): Map<string, string[]> {
  return new Map(
    policy.split("; ").map((directive) => {
      const [name = "", ...sources] = directive.split(" ");
      return [name, sources];
    }),
  );
}

describe("the game page's Content-Security-Policy", () => {
  it("opens connections to our origin and every relay, and nothing else", () => {
    expect(relays.length).toBeGreaterThan(0);
    expect(directives(cspPolicy(relays)).get("connect-src")).toEqual(["'self'", ...relays]);
  });

  it("runs scripts from our origin alone, and lets nothing inline or evaluated through", () => {
    const policy = cspPolicy(relays);
    expect(directives(policy).get("default-src")).toEqual(["'none'"]);
    expect(directives(policy).get("script-src")).toEqual(["'self'"]);
    expect(policy).not.toContain("unsafe-");
  });

  it("stands in index.html once, after the charset and before anything it governs", () => {
    const { after } = transform("index.html");
    const meta = `<meta http-equiv="Content-Security-Policy" content="${cspPolicy(relays)}" />`;
    expect(after.split(meta)).toHaveLength(2);
    const at = after.indexOf(meta);
    expect(at).toBeGreaterThan(after.indexOf('<meta charset="utf-8" />'));
    expect(at).toBeLessThan(after.indexOf("<link"));
    expect(at).toBeLessThan(after.indexOf("<script"));
  });

  it("leaves music-host.html its own policy", () => {
    const { before, after } = transform("music-host.html");
    expect(after).toBe(before);
  });

  it("is written by the build only, not the dev server", () => {
    expect(cspPlugin().apply).toBe("build");
  });
});
