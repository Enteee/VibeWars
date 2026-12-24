import type { Plugin } from "vite";

import relays from "../src/net/transport/relays.json" with { type: "json" };

/**
 * The game page's Content-Security-Policy (#5805): a script or style that
 * somehow reaches the page's DOM cannot run, load foreign code, or connect
 * anywhere but our origin and the Nostr relays. A `<meta>`, since GitHub
 * Pages sends no headers. Written by the build only: the dev server needs
 * its own socket and inline styles. The music host has its own policy, in
 * `music-host.html`.
 */

/**
 * The one `<style>` the page writes: the beat editor's CodeMirror theme
 * (`src/ui/code-editor.ts`), allowed by its exact text. It changes with
 * the editor's colours and CodeMirror's version: `e2e/music.spec.ts` names
 * the new one.
 */
export const EDITOR_STYLE_HASH = "sha256-aAUnvLurNi/TBvfyX7iPzEXvSYVYWn6Ds8DKypI0ueg=";

/** Every directive but `connect-src`, which `cspPolicy` adds the relays to. */
export const GAME_CSP_DIRECTIVES: Readonly<Record<string, string>> = {
  "default-src": "'none'",
  "script-src": "'self'",
  "style-src": `'self' '${EDITOR_STYLE_HASH}'`,
  "font-src": "'self'",
  // data: for Phaser's built-in textures, signets and the emblem editor;
  // blob: for the SVGs Phaser loads.
  "img-src": "'self' data: blob:",
  "worker-src": "'self'",
  // The music host.
  "frame-src": "'self'",
  // The trailer: a release asset, which GitHub redirects to its own store.
  "media-src": "'self' https://github.com https://*.githubusercontent.com",
  "base-uri": "'none'",
  "form-action": "'none'",
};

/** The policy of a page that may open sockets to `relays`. */
export function cspPolicy(relays: readonly string[]): string {
  const directives = { ...GAME_CSP_DIRECTIVES, "connect-src": ["'self'", ...relays].join(" ") };
  return Object.entries(directives)
    .map(([name, sources]) => `${name} ${sources}`)
    .join("; ");
}

const CHARSET = '<meta charset="utf-8" />\n';

export function cspPlugin(): Plugin {
  return {
    name: "vibewars-csp",
    apply: "build",
    transformIndexHtml: {
      order: "pre",
      handler(html, ctx) {
        if (ctx.path !== "/index.html") {
          return html;
        }
        if (!html.includes(CHARSET)) {
          throw new Error("index.html has no charset to put the Content-Security-Policy after");
        }
        // First in the head: a policy governs only what follows it.
        const meta = `    <meta http-equiv="Content-Security-Policy" content="${cspPolicy(relays)}" />\n`;
        return html.replace(CHARSET, `${CHARSET}${meta}`);
      },
    },
  };
}
