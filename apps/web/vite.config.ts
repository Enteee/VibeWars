import { fileURLToPath } from "node:url";

import { defineConfig, type Plugin } from "vite";

import { arenaAtlasPlugin } from "./plugins/arena-atlas.js";
import { cspPlugin } from "./plugins/csp.js";
import { licencesPlugin } from "./plugins/licences.js";
import { siteMetaPlugin } from "./plugins/site-meta.js";

// The transport the client plays over (#403): see `src/net/transport/index.ts`.
// A typo would otherwise build a client that quietly uses Trystero.
const TRANSPORT = process.env.VITE_VIBEWARS_TRANSPORT;
if (TRANSPORT !== undefined && TRANSPORT !== "trystero" && TRANSPORT !== "broadcast") {
  throw new Error(
    `VITE_VIBEWARS_TRANSPORT must be "trystero" or "broadcast", got ${JSON.stringify(TRANSPORT)}`,
  );
}

// The e2e build's Team Lobby seed (#2213): see `src/net/session.ts`. A
// typo would otherwise build a client whose lobbies throw on hosting.
const LOBBY_SEED = process.env.VITE_VIBEWARS_LOBBY_SEED;
if (LOBBY_SEED !== undefined && !/^\d+$/.test(LOBBY_SEED)) {
  throw new Error(
    `VITE_VIBEWARS_LOBBY_SEED must be a decimal integer, got ${JSON.stringify(LOBBY_SEED)}`,
  );
}

// The e2e build's stamp bits (#3746): see `src/net/transport/ranked-work.ts`.
const WORK_BITS = process.env.VITE_VIBEWARS_WORK_BITS;
if (WORK_BITS !== undefined && !(/^\d+$/.test(WORK_BITS) && Number(WORK_BITS) <= 32)) {
  throw new Error(
    `VITE_VIBEWARS_WORK_BITS must be a count of bits up to 32, got ${JSON.stringify(WORK_BITS)}`,
  );
}

// This build's id (#1268): `pages.yml` passes the commit it builds, e2e its
// own. Without one it is `dev`, which never checks for a newer build.
const BUILD = process.env.VIBEWARS_BUILD ?? "dev";
if (!/^[\w.-]+$/.test(BUILD)) {
  throw new Error(
    `VIBEWARS_BUILD must be letters, digits, ".", "_" or "-", got ${JSON.stringify(BUILD)}`,
  );
}

// The release it ships as (#2798): `pages.yml` passes it for each target.
const RELEASE = process.env.VIBEWARS_RELEASE ?? "dev";
if (!/^[\w.-]+$/.test(RELEASE)) {
  throw new Error(
    `VIBEWARS_RELEASE must be letters, digits, ".", "_" or "-", got ${JSON.stringify(RELEASE)}`,
  );
}

/** `build.json` beside `index.html`: the id a running tab compares its own to. */
function buildFile(): Plugin {
  return {
    name: "vibewars-build-file",
    apply: "build",
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "build.json",
        source: `${JSON.stringify({ build: BUILD })}\n`,
      });
    },
  };
}

/**
 * The client is a plain ESM app — no framework. The HTML/CSS shell owns menus
 * and build editors; Phaser owns only the game viewport (brief §21).
 */
export default defineConfig({
  // The GitHub Pages deploy (#103) serves the client under a sub-path
  // (`/VibeWars/`, `/VibeWars/next/`). Read at config time, so it is not a
  // `VITE_` variable. Dev and the server-served build stay at the root.
  base: process.env.VIBEWARS_BASE ?? "/",
  define: {
    __VIBEWARS_BUILD__: JSON.stringify(BUILD),
    __VIBEWARS_RELEASE__: JSON.stringify(RELEASE),
    // The render bench's build only (#3255): its lobby offers the reference map.
    __VIBEWARS_BENCH_REFERENCE__: JSON.stringify(process.env.VIBEWARS_BENCH_REFERENCE === "1"),
    // And its reference map drawn with no whole-screen pass (#4129).
    __VIBEWARS_BENCH_BARE_REFERENCE__: JSON.stringify(
      process.env.VIBEWARS_BENCH_BARE_REFERENCE === "1",
    ),
  },
  // Every bundled npm package's licence, for Options (#1242, ADR-0039), and
  // the arena's icon sheet (#1671).
  plugins: [licencesPlugin(), arenaAtlasPlugin(), siteMetaPlugin(), cspPlugin(), buildFile()],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    // Phaser is large; a visible budget keeps us honest about what we add.
    chunkSizeWarningLimit: 1600,
    sourcemap: true,
    // The sandboxed music host is a second page (ADR-0028).
    rolldownOptions: {
      input: { main: "index.html", "music-host": "music-host.html" },
    },
  },
  resolve: {
    alias: {
      // Strudel's repl builds a Kabelsalat REPL no track uses (ADR-0028).
      "@kabelsalat/web": fileURLToPath(
        new URL("./src/music/host/shims/kabelsalat-web.ts", import.meta.url),
      ),
    },
  },
  // The music host has an opaque origin, so its own module scripts and
  // samples are cross-origin fetches with `Origin: null` (ADR-0028).
  preview: {
    cors: { origin: "*" },
    // Not `localhost`, which listens on `::1` first: Firefox gathers no
    // ICE candidates on a page loaded over IPv6 loopback, so two Firefox
    // windows there never connect (#707).
    host: "127.0.0.1",
  },
  server: {
    // As `preview.host`: Firefox plays peer to peer only from 127.0.0.1 (#707).
    host: "127.0.0.1",
    // Only the opaque host's `Origin: null` may read cross-origin. Any
    // site's sandboxed frame sends that too, so the dev server serves
    // nothing outside the code the game is built from: never the repo
    // root, where `.bots/` keeps the company's logs (CVE-2025-24010).
    cors: { origin: "null" },
    fs: {
      strict: true,
      allow: [
        fileURLToPath(new URL(".", import.meta.url)),
        fileURLToPath(new URL("../../packages", import.meta.url)),
        fileURLToPath(new URL("../../node_modules", import.meta.url)),
        // The player docs the Help screen renders (#1257), and nothing
        // else of docs/.
        fileURLToPath(new URL("../../docs/player", import.meta.url)),
      ],
    },
    port: 5173,
    strictPort: true,
  },
});
