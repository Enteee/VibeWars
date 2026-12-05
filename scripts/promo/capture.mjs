#!/usr/bin/env node
/**
 * `pnpm run promo:capture` — shoot the scenes of the promo video (#3811).
 * Not part of CI; run it under `company heavy`. Plays the built client in
 * Chromium at 1920x1080, as a player would, as `scripts/readme-shots.mjs`
 * does, and records each scene's video into `out/promo/capture/`:
 *
 *   <scene>.webm   what the screen showed
 *   <scene>.json   `{ events, marks }`: the combat events (`?capture`, seconds
 *                  of the video) and named moments, for `assemble.mjs`
 *   music-<level>.flac  the trailer's song, `last-stand`, pinned at one intensity
 *                  level 0-3, one continuous real-time take each, tapped inside
 *                  the music host (see `AUDIO_TAP`); `song.json` has where the
 *                  song starts in each take (#4699)
 *
 *   --scene <name>  shoot one scene: fight, song, editor, team, matches, act-<name>
 *   --url <url>     use a client served there, built with
 *                   VITE_VIBEWARS_TRANSPORT=broadcast and VITE_VIBEWARS_SPLASH=off
 *
 * Browser: VIBEWARS_CHROMIUM (as for e2e), else Playwright's own.
 */
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { setTimeout as sleep } from "node:timers/promises";
import { parseArgs } from "node:util";

import { chromium } from "@playwright/test";

import {
  STARTER_BUILDS,
  encodeTemplateCode,
  getSkill,
  pointInPolygon,
} from "../../packages/game-core/dist/index.js";
import {
  advance,
  captureState,
  actInFight,
  castOne,
  clearWay,
  damageSkill,
  describeTry,
  healHurt,
  healTarget,
  hurtSelf,
  readHud,
  scrollSteps,
  waitEvent,
  walkTo,
} from "./actions.mjs";
import { CLIMB_MATCHES, CLIMB_SECRET, climbPubkey, climbRecords } from "./climb.mjs";
import { HEARTBEAT_STEP, heartbeat } from "./heartbeat.mjs";
import {
  LEVELS,
  ALIGN_SECONDS,
  SONG,
  alignTakes,
  fightClash,
  fightDoomed,
  fightOutcome,
  isOwnAction,
  fightPlan,
  songStart,
} from "./plan.mjs";

const PORT = 4322;
const ROOT = path.join(import.meta.dirname, "..", "..");
const OUT = path.join(ROOT, "out", "promo", "capture");
const SIZE = { width: 1920, height: 1080 };
const { values: options } = parseArgs({
  options: { url: { type: "string" }, scene: { type: "string" } },
});

const NAME = "Aria Stormveil";
/** The Team Builder's members (#4627): starter builds of four professions, by name. */
const TEAM = [
  { name: NAME, primary: "elementalist" },
  { name: "Kael Emberhand", primary: "warrior" },
  { name: "Mira Dawnsong", primary: "monk" },
  { name: "Torvin Ashguard", primary: "ranger" },
];
/** The pace of the builders' shots, ms between moves: a viewer sees each one (#4627). */
const HUMAN_MS = 600;
/** A fight is tried this often before the run fails: an interrupt is not certain. */
const FIGHT_TRIES = 5;
/** The longest a fight is watched for its interrupt, ms. */
const FIGHT_MS = 150_000;
/** The longest a fight is watched for its clash, ms: past it the take is given up. */
const CLASH_MS = 40_000;
/**
 * A song take after its match starts, ms: the song starts there, a bar of
 * it fades in, and the cut plays some 55 s of it after that, and a bar more,
 * with time to spare for the menu track's phrase to end.
 */
const SONG_MS = 72_000;
/** The map whose song the takes are of: its fixed track is `last-stand` (`fixed-tracks.ts`). */
const SONG_MAP = "wardens-gallery";
/** How much of each take after its song starts the takes are aligned on, seconds. */
const ALIGN_TAKE_SECONDS = 40;
/** The Matches list's scroll, px a second, and how long it runs, ms. */
const CLIMB_SPEED = 170;
const CLIMB_MS = 6000;
/** A shot is tried this often before the run fails (#3982). */
const SCENE_TRIES = 5;
/**
 * A drawn bar that cannot make an action shot is redrawn without costing
 * one of its tries, this often before the run fails (#4646): drawing a
 * build is cheap next to a try.
 */
const BAR_DRAWS = 12;
/** @typedef {{ id: string, opener: { kind: string, plate?: { x: number, y: number } } }} GateDef */
/** @type {unknown} */
const towerMap = JSON.parse(
  fs.readFileSync(
    path.join(
      import.meta.dirname,
      "..",
      "..",
      "packages",
      "game-maps",
      "maps",
      "broken-tower",
      "map.json",
    ),
    "utf8",
  ),
);
/** Broken Tower's gates, in the order the page's `gatesOpen` reports them (#4079). */
const TOWER_GATES = /** @type {{ gates: GateDef[] }} */ (towerMap).gates;
/** How far past a stair's ends the walk aims, world units. */
const STAIR_REACH = 60;
/**
 * Where to walk for the transition `id` of Broken Tower, uphill north: the
 * middle of its south edge, then of its north edge (found by id, so a map edit moves the shot).
 *
 * @param {string} id
 */
function stairWay(id) {
  const stair =
    /** @type {{ transitions: { id: string, area: { x: number, y: number, width: number, height: number } }[] }} */ (
      towerMap
    ).transitions.find((transition) => transition.id === id);
  if (stair === undefined) {
    throw new Error(`broken-tower has no transition "${id}"`);
  }
  const { x, y, width, height } = stair.area;
  return {
    foot: { x: x + width / 2, y: y + height + STAIR_REACH },
    top: { x: x + width / 2, y: y - STAIR_REACH },
  };
}
/**
 * The seat an action shot takes, by the seats' labels; -1 for none: an
 * Elementalist's, for a cast with something to see (#3982).
 *
 * @param {string[]} labels
 */
const CASTER_SEAT = (labels) => labels.findIndex((label) => /Elementalist|\(E\/|\/E\)/.test(label));
/**
 * The heal shot's seat: the last Monk's (#4373). A starter team lists its
 * protection Monk (Mo/W, Mo/D, Mo/P) first, whose bar holds no heal that
 * lands; the healer after it holds Healing Burst or Dwayna's Kiss.
 *
 * @param {string[]} labels
 */
const HEALER_SEAT = (labels) => labels.findLastIndex((label) => /Monk|\(Mo\/|\/Mo\)/.test(label));
/** A fight take is given up when the player has done nothing of their own for this long, seconds (#4791). */
const IDLE_GIVE_UP_SECONDS = 8;
/**
 * The wall time one try of a scene may take once its match is live: 35 s of
 * match time is about 7 min at 12x on a slow runner. Setup before that (a
 * draw, the lobby, loading) does not count against it (#4646).
 */
const TRY_WALL_MS = 8 * 60_000;
/** The wall time all tries of one scene may take together, setup included. */
const SCENE_WALL_MS = 35 * 60_000;
/**
 * A scene's wall budget: `next(tries)` throws once it is spent, before a try
 * starts; `next.deadline()` is the deadline of a try whose match just went
 * live; `next.end` is the budget's end.
 *
 * @param {string} id
 */
function sceneBudget(id) {
  const end = Date.now() + SCENE_WALL_MS;
  const next = (/** @type {number} */ tries) => {
    if (Date.now() >= end) {
      throw new Error(`${id}: out of time after ${String(tries)} tries`);
    }
  };
  const deadline = () => Math.min(Date.now() + TRY_WALL_MS, end);
  return Object.assign(next, { deadline, end });
}
/** The longest an action shot waits for its event, ms. */
const ACTION_MS = 35_000;
/** @typedef {{ kind: string, skillId: string, own: boolean, layer: number | null }} Combat */
/**
 * A heal skill's target rule (#4373); undefined for a skill that does not
 * heal its target on every use.
 *
 * @param {string} skillId
 */
function healRule(skillId) {
  return healTarget(getSkill(skillId));
}
/**
 * Whether a skill damages its target on every use (#4646).
 *
 * @param {string} skillId
 */
const damages = (skillId) => damageSkill(getSkill(skillId));
/** @param {string} skillId */
const castSeconds = (skillId) => getSkill(skillId)?.activationSeconds ?? 0;
/** @typedef {import("./actions.mjs").Steps} Steps */
/** @type {(page: import("@playwright/test").Page, stepper: Steps) => Promise<string>} */
const castAhead = async (page, stepper) => {
  await advance(page, stepper, 1500);
  return castOne(page, stepper, damages, castSeconds, true);
};
/** @type {unknown} */
const pitsMap = JSON.parse(
  fs.readFileSync(
    path.join(
      import.meta.dirname,
      "..",
      "..",
      "packages",
      "game-maps",
      "maps",
      "ember-pits",
      "map.json",
    ),
    "utf8",
  ),
);
/** Ember Pits' lava (#4646): the heal shot's healer burns in it, so they have themselves to heal. */
const MOLTEN =
  /** @type {{ zones: { kind: string, area: { points?: { x: number, y: number }[] } }[] }} */ (
    pitsMap
  ).zones.flatMap((zone) => (zone.kind === "molten" && zone.area.points ? [zone.area.points] : []));
/** Ember Pits' ground-level walls, as polygons: `walkTo` walks straight, and one on the way stops it. */
const PIT_WALLS =
  /** @type {{ walls: ({ kind: "rect", x: number, y: number, width: number, height: number, layer: number } | { kind: "polygon", points: { x: number, y: number }[], layer: number })[] }} */ (
    pitsMap
  ).walls.flatMap((wall) =>
    wall.layer !== 1
      ? []
      : wall.kind === "polygon"
        ? [wall.points]
        : [
            [
              { x: wall.x, y: wall.y },
              { x: wall.x + wall.width, y: wall.y },
              { x: wall.x + wall.width, y: wall.y + wall.height },
              { x: wall.x, y: wall.y + wall.height },
            ],
          ],
  );
/** Half a body's width and some, world units: how far a walk keeps off a wall. */
const BODY_CLEARANCE = 30;
/** How far inside the lava's edge the healer stands, world units. */
const MOLTEN_DEPTH = 50;
/**
 * Into the lava nearest `from` that a straight walk reaches with no wall in
 * the way, a little past its edge, and back out just past that edge: a
 * walk back to `from` would spend the try's wall time on nothing.
 *
 * @param {{ x: number, y: number }} from
 */
function lavaWay(from) {
  let best = { into: from, back: from, distance: Number.POSITIVE_INFINITY };
  for (const points of MOLTEN) {
    const centre = {
      x: points.reduce((sum, q) => sum + q.x, 0) / points.length,
      y: points.reduce((sum, q) => sum + q.y, 0) / points.length,
    };
    for (const edge of points) {
      const length = Math.hypot(centre.x - edge.x, centre.y - edge.y);
      const into = {
        x: edge.x + ((centre.x - edge.x) * MOLTEN_DEPTH) / length,
        y: edge.y + ((centre.y - edge.y) * MOLTEN_DEPTH) / length,
      };
      const back = {
        x: edge.x - ((centre.x - edge.x) * MOLTEN_DEPTH) / length,
        y: edge.y - ((centre.y - edge.y) * MOLTEN_DEPTH) / length,
      };
      const distance = Math.hypot(into.x - from.x, into.y - from.y);
      if (
        distance < best.distance &&
        pointInPolygon(into, points) &&
        !MOLTEN.some((lava) => pointInPolygon(back, lava)) &&
        clearWay(
          from,
          into,
          (point) => PIT_WALLS.some((wall) => pointInPolygon(point, wall)),
          BODY_CLEARANCE,
        )
      ) {
        best = { into, back, distance };
      }
    }
  }
  return { into: best.into, back: best.back };
}
/**
 * The healer's health in the lava before they step out, percent: any hurt
 * is a heal to show, and a slow runner's try has no wall time to burn more.
 */
const HURT_BELOW = 95;
/**
 * The action shots: the map, the seat taken, what the player does before
 * the waits (`prepare`) and presses between them (each says what it did,
 * for the try's log), the event that starts each, and whether the seat's
 * bar can make it at all.
 * @type {Record<string, { map: string, stair?: string, seat: typeof CASTER_SEAT, prepare?: (page: import("@playwright/test").Page, stepper: Steps, deadline: number) => Promise<string>, play: typeof castAhead, wanted: (event: Combat) => boolean, can: (bar: string[]) => boolean }>}
 */
const ACTIONS = {
  cast: {
    map: "arena-canyon",
    seat: CASTER_SEAT,
    play: castAhead,
    wanted: (e) => e.own && e.kind === "damage" && e.skillId !== "",
    can: (bar) => bar.some(damages),
  },
  heal: {
    map: "ember-pits",
    seat: HEALER_SEAT,
    // Early on nobody is hurt: the healer burns in the lava first, so they
    // have themselves to heal, always in range.
    prepare: async (page, stepper, deadline) => {
      const from = (await captureState(page)).position;
      return from === null
        ? "no position"
        : hurtSelf(page, stepper, lavaWay(from), HURT_BELOW, ACTION_MS, deadline);
    },
    play: (page, stepper) => healHurt(page, stepper, healRule, castSeconds),
    wanted: (e) => e.own && e.kind === "heal" && e.skillId !== "",
    // A drawn bar may hold no heal that lands: no wait would show one.
    can: (bar) => bar.some((skillId) => healRule(skillId) !== undefined),
  },
  ramp: {
    map: "broken-tower",
    seat: CASTER_SEAT,
    // From the terrace only: a far foe is waited for, never walked down to.
    play: (page, stepper) => castOne(page, stepper, damages, castSeconds, false),
    // The point of the shot is the layers: only a hit from layer 2 counts.
    wanted: (e) => e.own && e.kind === "damage" && e.layer === 2,
    can: (bar) => bar.some(damages),
    // Up this stair onto the hill terrace; the human is team 0, who spawns at its west end.
    stair: "hill-south-west-stair",
  },
};

/**
 * Runs in every frame before its scripts, the sandboxed music host's
 * included: when the music bus's limiter is wired to the speakers, the
 * same signal also goes to a recorder. `window.__music` hands the take
 * back. No game code is involved, and a normal session has none of it.
 */
const AUDIO_TAP = `(() => {
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function tap(destination, ...rest) {
    if (
      destination instanceof AudioDestinationNode &&
      this instanceof DynamicsCompressorNode &&
      Reflect.get(window, "__music") === undefined
    ) {
      const sink = this.context.createMediaStreamDestination();
      connect.call(this, sink);
      const chunks = [];
      const recorder = new MediaRecorder(sink.stream, { mimeType: "audio/webm;codecs=opus" });
      recorder.ondataavailable = (event) => chunks.push(event.data);
      recorder.start(1000);
      const take = {
        startedAt: Date.now(),
        stop: () =>
          new Promise((resolve) => {
            recorder.onstop = async () => {
              const bytes = new Uint8Array(await new Blob(chunks).arrayBuffer());
              let binary = "";
              for (let at = 0; at < bytes.length; at += 8192) {
                binary += String.fromCharCode(...bytes.subarray(at, at + 8192));
              }
              resolve({ startedAt: take.startedAt, base64: btoa(binary) });
            };
            recorder.stop();
          }),
      };
      Object.defineProperty(window, "__music", { value: take });
    }
    return connect.call(this, destination, ...rest);
  };
})();`;

/**
 * Runs in the game's page: every track the music host reports playing
 * (#3983), with when its first beat is heard and its tempo: a song take
 * finds where its song starts from the last (#4699).
 */
const SWITCH_TAP = `(() => {
  if (window !== window.top) {
    return;
  }
  const switches = [];
  Object.defineProperty(window, "__musicSwitches", { value: switches });
  addEventListener("message", (event) => {
    const data = event.data;
    if (data && data.type === "playing" && typeof data.heardAtEpochMs === "number") {
      switches.push({ trackId: data.trackId, heardAtEpochMs: data.heardAtEpochMs, cps: data.cps });
    }
  });
})();`;

/**
 * Runs in every frame: the interval between animation frames, ms, into
 * `window.__frames`, so a scene's frame pacing can be told from the recorder's.
 */
const FRAME_LOG = `(() => {
  const frames = [];
  Reflect.set(window, "__frames", frames);
  let last = performance.now();
  const tick = (now) => {
    frames.push(now - last);
    last = now;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();`;

let step = "start";

/** @returns {Promise<{ url: string, stop: () => void }>} */
async function serve() {
  const url = `http://127.0.0.1:${String(PORT)}/`;
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "promo-capture-"));
  const command =
    `pnpm --filter @vibewars/web exec vite build --outDir ${out} --emptyOutDir && ` +
    `pnpm --filter @vibewars/web exec vite preview --outDir ${out} ` +
    `--host 127.0.0.1 --port ${String(PORT)} --strictPort`;
  const child = spawn("sh", ["-c", command], {
    stdio: ["ignore", "ignore", "inherit"],
    env: {
      ...process.env,
      VITE_VIBEWARS_TRANSPORT: "broadcast",
      VITE_VIBEWARS_SPLASH: "off",
    },
    detached: true,
  });
  const stop = () => {
    if (child.exitCode === null && child.pid !== undefined) {
      process.kill(-child.pid);
    }
    fs.rmSync(out, { recursive: true, force: true });
  };
  for (let waited = 0; waited < 300 && child.exitCode === null; waited += 1) {
    try {
      if ((await fetch(url)).ok) {
        return { url, stop };
      }
    } catch {
      // Not up yet.
    }
    await sleep(1000);
  }
  stop();
  throw new Error(`the client did not come up at ${url}; is the port taken?`);
}

/** Frames per second of a stepped scene, as `capture-clock.ts`. */
const FPS = 20;

/**
 * A stepped scene's recorder (#4006): each frame is one `__captureStep(1)`
 * of the page, then a PNG of the viewport piped into ffmpeg, so the video
 * is smooth however slowly the host draws. Before `start`, frames are
 * stepped but not recorded (the match loading).
 *
 * @typedef {{
 *   seconds(): number,
 *   origin(): number,
 *   start(file: string): Promise<void>,
 *   steps(count: number): Promise<void>,
 *   pump(): () => Promise<void>,
 *   stop(): Promise<void>,
 * }} Stepper
 */

/**
 * @param {import("@playwright/test").Page} page
 * @returns {Stepper}
 */
function stepper(page) {
  /** @type {import("node:child_process").ChildProcessWithoutNullStreams | undefined} */
  let ffmpeg;
  /** @type {Promise<void> | undefined} */
  let exited;
  let recorded = 0;
  let origin = 0;
  return {
    seconds: () => recorded / FPS,
    origin: () => origin,
    async start(file) {
      origin = Number(await page.evaluate("globalThis.__captureNow()"));
      fs.mkdirSync(path.dirname(file), { recursive: true });
      ffmpeg = spawn(
        "ffmpeg",
        ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-i", "-"]
          .concat(["-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "32", "-deadline", "realtime"])
          .concat(["-cpu-used", "8", "-pix_fmt", "yuv420p", file]),
        { stdio: ["pipe", "ignore", "inherit"] },
      );
      const child = ffmpeg;
      exited = new Promise((resolve, reject) => {
        child.on("error", reject);
        child.on("close", (code) => {
          if (code === 0) {
            resolve();
          } else {
            reject(new Error(`ffmpeg exited ${String(code)}`));
          }
        });
      });
    },
    async steps(count) {
      for (let i = 0; i < count; i += 1) {
        await page.evaluate("globalThis.__captureStep(1)");
        const child = ffmpeg;
        if (child !== undefined) {
          const png = await page.screenshot({ type: "png" });
          await new Promise((resolve, reject) => {
            child.stdin.write(png, (error) => {
              if (error) {
                reject(error);
              } else {
                resolve(undefined);
              }
            });
          });
          recorded += 1;
        }
      }
    },
    /** Steps unrecorded frames back to back, for the lobby; the returned stop waits for the last. */
    pump() {
      const run = { on: true };
      const loop = (async () => {
        while (run.on) {
          await page.evaluate("globalThis.__captureStep(1)");
        }
      })();
      return async () => {
        run.on = false;
        await loop;
      };
    },
    async stop() {
      ffmpeg?.stdin.end();
      await exited;
    },
  };
}

/** Frames for `ms` of match time. */
const frames = (/** @type {number} */ ms) => Math.round((ms * FPS) / 1000);

/**
 * A scene: a fresh, recorded context with one page on the menu, so no
 * scene inherits another's lobby or character.
 *
 * @param {import("@playwright/test").Browser} browser
 * @param {string} url
 * @param {string} name
 * @param {"video" | "stepped" | "none"} [mode]  recorded by the browser; frame-stepped (#4006); or not recorded
 */
async function openScene(browser, name, url, mode = "video") {
  const stepped = mode === "stepped";
  const dir = path.join(OUT, `${name}-video`);
  fs.rmSync(dir, { recursive: true, force: true });
  const context = await browser.newContext({
    viewport: SIZE,
    deviceScaleFactor: 1,
    ...(process.env.PROMO_NO_VIDEO === undefined && mode === "video"
      ? { recordVideo: { dir, size: SIZE } }
      : {}),
    permissions: ["clipboard-read", "clipboard-write"],
  });
  await context.addInitScript(AUDIO_TAP);
  await context.addInitScript(SWITCH_TAP);
  if (mode === "video") {
    await context.addInitScript(FRAME_LOG);
  }
  const startedAt = Date.now();
  const page = await context.newPage();
  page.setDefaultTimeout(20_000);
  await page.goto(`${url}?capture${stepped ? "=step" : ""}`);
  await page.locator(".mode-rail").waitFor();
  /** @type {Record<string, number>} */
  const marks = {};
  /** @type {Stepper | undefined} */
  let stepper;
  /** Seconds into the video, now: frames recorded when stepped, else the wall clock. */
  const now = () => (stepper === undefined ? (Date.now() - startedAt) / 1000 : stepper.seconds());
  return {
    context,
    page,
    dir,
    marks,
    now,
    startedAt,
    get stepper() {
      return stepper;
    },
    set stepper(value) {
      stepper = value;
    },
  };
}

/**
 * End a scene: close the context so the video is written, move it to
 * `<name>.webm`, and save the events and marks beside it.
 *
 * @param {Awaited<ReturnType<typeof openScene>>} scene
 * @param {string} name
 * @param {readonly { t: number, kind: string, skillId: string }[]} events  `t` as `performance.now()`
 * @param {number} timeOrigin  `performance.timeOrigin` of the page that saw them
 */
async function closeScene(scene, name, events, timeOrigin) {
  const video = scene.page.video();
  const stepped = scene.stepper;
  await stepped?.stop();
  /** @type {number[]} */
  const frames = await scene.page
    .evaluate(() => {
      /** @type {unknown} */
      const log = Reflect.get(globalThis, "__frames");
      return Array.isArray(log) ? log.map(Number) : [];
    })
    .catch(() => []);
  if (frames.length > 0) {
    const sorted = [...frames].sort((a, b) => a - b);
    const at = (/** @type {number} */ q) =>
      (sorted[Math.floor(q * (sorted.length - 1))] ?? 0).toFixed(1);
    console.log(
      `${name} rAF ms: n=${String(frames.length)} p50=${at(0.5)} p95=${at(0.95)} max=${at(1)} over40=${String(frames.filter((f) => f > 40).length)}`,
    );
  }
  await scene.context.close();
  fs.mkdirSync(OUT, { recursive: true });
  await video?.saveAs(path.join(OUT, `${name}.webm`));
  fs.rmSync(scene.dir, { recursive: true, force: true });
  // Stepped: event times are the page's virtual clock; the video starts at its `origin`.
  const seen = events.map((event) => ({
    ...event,
    t:
      stepped === undefined
        ? (timeOrigin + event.t - scene.startedAt) / 1000
        : (event.t - stepped.origin()) / 1000,
  }));
  fs.writeFileSync(
    path.join(OUT, `${name}.json`),
    JSON.stringify({ events: seen, marks: scene.marks }, null, 1),
  );
  console.log(`${name}: ${String(seen.length)} events, marks ${JSON.stringify(scene.marks)}`);
}

/**
 * Paste `text` onto the page, as Ctrl+V would.
 *
 * @param {import("@playwright/test").Page} page
 * @param {string} text
 */
async function paste(page, text) {
  await page.locator("body").evaluate((element, pasted) => {
    const data = new DataTransfer();
    data.setData("text/plain", pasted);
    element.dispatchEvent(
      new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }),
    );
  }, text);
}

/**
 * Open `label`'s screen from the menu's mode rail.
 *
 * @param {import("@playwright/test").Page} page
 * @param {string} label
 */
async function openRail(page, label) {
  const entry = page.locator(".mode-rail").getByRole("button", { name: label, exact: true });
  await entry.click();
  await entry.and(page.locator('[aria-pressed="true"]')).waitFor();
}

/** The proposed build has no seat the scene asked for; the next try draws a new build. */
class NoSeatError extends Error {}

/**
 * A Hosted Game on `mapId`, 8 a side, the host in a seat (as
 * `readme-shots.mjs` does it); resolves when the match canvas is up.
 *
 * A stepped scene's lobby runs in real time with its clock pumped, then
 * recording starts at the match canvas, or later where the scene starts it
 * itself (`unrecorded`).
 *
 * @param {import("@playwright/test").Page} page
 * @param {string} mapId
 * @param {{ stepper: Stepper, name: string, unrecorded?: boolean } | undefined} [stepped]
 * @param {(labels: string[]) => number} [pickSeat]  the seat to take, by the seats' labels; else the first
 */
async function startMatch(page, mapId, stepped, pickSeat) {
  const stopPump = stepped?.stepper.pump();
  step = "hosted game";
  await openRail(page, "Hosted Game");
  await page.getByRole("button", { name: "Larger team" }).click();
  await page.getByRole("button", { name: /^Join/ }).first().click();
  await page.locator(".lobby-map select").selectOption(mapId);
  await page.getByRole("button", { name: "Ready", exact: true }).click();
  await page.getByRole("button", { name: "Start match" }).click();
  await teamLobby(page, { proposeRow: "8 members", pickSeat, stopPump });
  step = "match";
  await page.locator("#viewport canvas:not(.compass)").waitFor({ timeout: 90_000 });
  await stopPump?.();
  if (stepped?.unrecorded !== true) {
    await stepped?.stepper.start(path.join(OUT, `${stepped.name}.webm`));
  }
}

/**
 * The Team Lobby has no clock (#4447): this human votes for a proposal, then takes a seat; a side of one picks a character instead.
 *
 * @param {import("@playwright/test").Page} page
 * @param {object} [options]
 * @param {string} [options.proposeRow]  a Team Builds row to propose first; else the proposals already there (the random preset)
 * @param {(labels: string[]) => number} [options.pickSeat]  the seat to take, by the seats' labels; else the first
 * @param {() => Promise<void>} [options.stopPump]  stops the caller's clock pump before a seatless throw
 */
async function teamLobby(page, { proposeRow, pickSeat, stopPump } = {}) {
  step = "team lobby";
  if (proposeRow !== undefined) {
    await liveClick(page.getByRole("button", { name: /^Your Team Builds/ }));
    // A row's click proposes it (#4383); a vote for the proposal readies.
    await liveClick(page.getByText(proposeRow).first());
  }
  const vote = page.locator(".team-lobby-proposals .play-card-open").first();
  // A side of one has no vote or seat: its player picks a character (#2387) and is in.
  const solo = page.locator(".team-lobby-solo .play-card-open:enabled").first();
  await vote.or(solo).waitFor({ timeout: 60_000 });
  if (await solo.isVisible()) {
    await liveClick(solo);
    return;
  }
  await liveClick(vote);
  step = "seat";
  // A seat is a button labelled with its professions; `pickSeat` picks by them, else the first.
  const seats = page.locator("button:has(.team-lobby-seat-free)");
  const labels = await seats.evaluateAll((all) =>
    all.map((b) => b.getAttribute("aria-label") ?? ""),
  );
  console.log("seats:", JSON.stringify(labels));
  const at = pickSeat === undefined ? 0 : pickSeat(labels);
  if (at < 0) {
    // Stop the pump first: once the caller closes the context its evaluate rejects, unhandled.
    await stopPump?.().catch(() => undefined);
    throw new NoSeatError(`no seat to take among ${JSON.stringify(labels)}`);
  }
  console.log("seat:", labels[at]);
  await liveClick(seats.nth(at));
}

/**
 * Click through the DOM: the lobby redraws under the pointer at 1920x1080 and
 * detaches the element a real click is aiming at.
 * @param {import("@playwright/test").Locator} locator
 */
async function liveClick(locator) {
  await locator.waitFor();
  await locator.evaluate((element) => {
    /** @type {HTMLElement} */ (element).click();
  });
}

/**
 * Hold `key` for `ms`.
 *
 * @param {import("@playwright/test").Page} page
 * @param {string} key
 * @param {number} ms
 * @param {Stepper} [stepper]  frames instead of wall time: held for exactly `ms` x 20 / 1000 of them
 */
async function walk(page, key, ms, stepper) {
  await page.keyboard.down(key);
  await (stepper === undefined ? sleep(ms) : stepper.steps(frames(ms)));
  await page.keyboard.up(key);
}

/** @param {import("@playwright/test").Page} page */
async function pageEvents(page) {
  return page.evaluate(() => ({
    timeOrigin: performance.timeOrigin,
    events:
      /** @type {{ t: number, kind: string, skillId: string, own: boolean, range?: number | null }[]} */ (
        /** @type {unknown} */ (Reflect.get(globalThis, "__capture")) ?? []
      ),
  }));
}

/**
 * The fight (#4627, shots 3-6), on Ember Pits (#4699), where the sides
 * face each other across the floor: after the countdown the player runs
 * alone into the first clash, and acts from then on (#4791): heals, casts
 * and attacks through to an interrupt after it, and a little more (`fightPlan`). Frame-stepped
 * (#4006), so the video is smooth; the music is the `song` scene's.
 * Retried: a take with no clash or no interrupt is no use to the cut.
 *
 * @param {import("@playwright/test").Browser} browser
 * @param {string} url
 */
async function fight(browser, url) {
  const budget = sceneBudget("fight");
  for (let attempt = 1; attempt <= FIGHT_TRIES; attempt += 1) {
    budget(attempt - 1);
    const scene = await openScene(browser, "fight", url, "stepped");
    const frame = stepper(scene.page);
    scene.stepper = frame;
    await startMatch(scene.page, "ember-pits", {
      stepper: frame,
      name: "fight",
      unrecorded: true,
    });
    step = "fight";
    // Heroes are held for the countdown, stepped but not recorded: no shot uses
    // it, and a slow host spends a try's wall time on the fight instead.
    await frame.steps(frames(12_000));
    await frame.start(path.join(OUT, "fight.webm"));
    // Due east, at the foes: no lava on that line from any west spawn.
    // The player then acts all the way (#4791): see the loop below.
    const moved = scene.now();
    scene.marks.fightStart = moved;
    await walk(scene.page, "KeyD", 3000, frame);
    // Event times as `closeScene` writes them: seconds of the video.
    // A take is given up in match time, never wall time: a slow host (half a
    // frame a second) spends a try's wall budget before the clash comes.
    const watch = async () => {
      const { events } = await pageEvents(scene.page);
      const timed = events.map((e) => ({ ...e, t: (e.t - frame.origin()) / 1000 }));
      const lastOwn = timed.filter(isOwnAction).at(-1)?.t ?? moved;
      return {
        clashed: fightClash(timed, moved) !== undefined,
        // Dead or stuck: no action of their own for this long, so the take is no use (#4791).
        stalled:
          fightClash(timed, moved) !== undefined && scene.now() - lastOwn > IDLE_GIVE_UP_SECONDS,
        doomed: fightDoomed(timed, moved, scene.now()),
        found: fightPlan(timed, moved, Number.POSITIVE_INFINITY) !== undefined,
      };
    };
    let watched = 0;
    /** What each beat did and when, seconds of the video, for a failed try's log. */
    const beats = [];
    let state = await watch();
    while (
      watched < FIGHT_MS &&
      (state.clashed || watched < CLASH_MS) &&
      !state.stalled &&
      !state.doomed &&
      Date.now() < budget.end &&
      !state.found
    ) {
      // A heal, a cast or an attack about every second of stepped time (#4791).
      const did = await actInFight(scene.page, frame, healRule, damages, castSeconds);
      beats.push(`${scene.now().toFixed(1)} ${did}`);
      if (did === "dead") {
        // Out for the rest of the match: no more film can make a take.
        break;
      }
      watched = (scene.now() - moved) * 1000;
      state = await watch();
    }
    const { found } = state;
    // The interrupt's aftermath and the battle after it: `friends` ends 7 s past it.
    // The player keeps acting through it: `friends` shows them (#4791).
    const aftermathEnd = scene.now() + 10;
    while (scene.now() < aftermathEnd) {
      const did = await actInFight(scene.page, frame, healRule, damages, castSeconds);
      beats.push(`${scene.now().toFixed(1)} ${did}`);
      if (did === "dead") {
        await frame.steps(frames(Math.max(0, (aftermathEnd - scene.now()) * 1000)));
      }
    }
    const seen = await pageEvents(scene.page);
    await closeScene(scene, "fight", seen.events, seen.timeOrigin);
    if (found) {
      return;
    }
    // Which part failed: no own hit, no interrupt after it, or a shot the player idles in.
    const timed = seen.events.map((e) => ({ ...e, t: (e.t - frame.origin()) / 1000 }));
    const outcome = fightOutcome(timed, moved, Number.POSITIVE_INFINITY);
    console.error(
      `fight try ${String(attempt)}: ${"problem" in outcome ? outcome.problem : "no plan"}` +
        ` (own hits: ${String(timed.filter((e) => e.own && e.kind === "damage").length)},` +
        ` interrupts at ${
          timed
            .filter((e) => e.kind === "interrupted")
            .map((e) => e.t.toFixed(1))
            .join(" ") || "none"
        } s)`,
    );
    console.error(`fight try ${String(attempt)} beats: ${beats.join("; ")}`);
  }
  throw new Error(`no fight with a clash and an interrupt in ${String(FIGHT_TRIES)} tries`);
}

/**
 * The trailer's song (#4699): `last-stand` taken once at each level, each
 * in real time in a match of its own (audio cannot be stepped) on a map
 * that plays it, the level pinned by `window.__musicPin` so no fight moves
 * it. A strudel track plays the same every time from its first cycle, so
 * the takes line up once each is put on its song's first downbeat: the
 * host's report of where the song starts is only near it, so the takes
 * are aligned on the heartbeat they all play (`alignTakes`). When they
 * still disagree the set is shot again. Writes `music-<level>.flac` and
 * `song.json`: the song's cycles a second, and where it starts in each
 * level's take, seconds.
 *
 * @param {import("@playwright/test").Browser} browser
 * @param {string} url
 */
async function song(browser, url) {
  for (let attempt = 1; attempt <= FIGHT_TRIES; attempt += 1) {
    /** @type {{ level: number, origin: number, file: string }[]} */
    const taken = [];
    /** @type {Set<number>} */
    const tempos = new Set();
    for (const level of LEVELS) {
      const take = await songTake(browser, url, level);
      if (take === undefined) {
        break;
      }
      taken.push({ level, origin: take.origin, file: take.file });
      tempos.add(take.cps);
    }
    const [cps] = tempos;
    if (taken.length < LEVELS.length || cps === undefined || tempos.size > 1) {
      console.error(`song try ${String(attempt)}: not every level taken at one tempo`);
      continue;
    }
    const bar = 1 / cps;
    const { shifts, worst } = alignTakes(
      taken.map((take) => heartbeat(take.file, take.origin, ALIGN_TAKE_SECONDS)),
      HEARTBEAT_STEP,
      bar,
    );
    const said = shifts.map((shift) => shift.toFixed(3)).join(" ");
    if (worst > ALIGN_SECONDS) {
      console.error(
        `song try ${String(attempt)}: the takes disagree by ${worst.toFixed(3)} s once aligned (moved ${said} s)`,
      );
      continue;
    }
    /** @type {Record<number, { origin: number }>} */
    const takes = {};
    taken.forEach((take, i) => {
      takes[take.level] = { origin: take.origin + (shifts[i] ?? 0) };
    });
    fs.writeFileSync(path.join(OUT, "song.json"), JSON.stringify({ cps, takes }, null, 1));
    console.log(
      `song: ${String(cps)} cycles/s, takes moved ${said} s, within ${worst.toFixed(3)} s`,
    );
    return;
  }
  throw new Error(`no aligned song takes in ${String(FIGHT_TRIES)} tries`);
}

/**
 * One take of the song at `level`, into `music-<level>.flac`: where the
 * host says the song starts in it, and its tempo; `undefined` when the
 * take has no music or ends on another track.
 *
 * @param {import("@playwright/test").Browser} browser
 * @param {string} url
 * @param {number} level
 * @returns {Promise<{ origin: number, cps: number, file: string } | undefined>}
 */
async function songTake(browser, url, level) {
  const scene = await openScene(browser, `song-${String(level)}`, url, "none");
  step = `song ${String(level)}`;
  await scene.page.waitForFunction("typeof globalThis.__musicPin === 'function'");
  await scene.page.evaluate(`globalThis.__musicPin(${String(level)})`);
  await startMatch(scene.page, SONG_MAP);
  await sleep(SONG_MS);
  const music = await musicTake(scene.page);
  const switches = await musicSwitches(scene.page);
  await scene.context.close();
  if (music === undefined) {
    console.error(`song ${String(level)}: no music`);
    return undefined;
  }
  const start = songStart(switches, music.startedAt, SONG);
  if (start === undefined) {
    console.error(`song ${String(level)}: the take does not end on ${SONG}`);
    return undefined;
  }
  fs.mkdirSync(OUT, { recursive: true });
  const webm = path.join(OUT, `music-${String(level)}.webm`);
  fs.writeFileSync(webm, Buffer.from(music.base64, "base64"));
  // The recorder's timestamps jitter by a tenth of a second and more, and
  // seeking goes by them: decoded once, a take is its samples, in order.
  const file = path.join(OUT, `music-${String(level)}.flac`);
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", webm, "-ar", "48000", file]);
  fs.rmSync(webm);
  console.log(`song ${String(level)}: starts near ${start.origin.toFixed(2)} s`);
  return { ...start, file };
}

/**
 * The switches the music host reported in `page`, from `SWITCH_TAP`.
 *
 * @param {import("@playwright/test").Page} page
 * @returns {Promise<{ trackId: string, heardAtEpochMs: number, cps: number }[]>}
 */
async function musicSwitches(page) {
  return /** @type {{ trackId: string, heardAtEpochMs: number, cps: number }[]} */ (
    await page.evaluate("globalThis.__musicSwitches ?? []")
  );
}

/**
 * The music take of whichever frame has one: the host's.
 *
 * @param {import("@playwright/test").Page} page
 * @returns {Promise<{ startedAt: number, base64: string } | undefined>}
 */
async function musicTake(page) {
  for (const frame of page.frames()) {
    /** @type {unknown} */
    const got = await frame
      .evaluate("globalThis.__music ? globalThis.__music.stop() : undefined")
      .catch(() => undefined);
    if (got !== undefined && got !== null) {
      return /** @type {{ startedAt: number, base64: string }} */ (got);
    }
  }
  return undefined;
}

/**
 * Drag `from` onto `to` with the mouse, in a few visible steps. Not
 * `dragTo`: its stability checks wait for still frames, seconds each on a
 * busy runner, and the shot is only a few seconds long.
 *
 * @param {import("@playwright/test").Page} page
 * @param {import("@playwright/test").Locator} from
 * @param {import("@playwright/test").Locator} to
 */
async function drag(page, from, to) {
  await from.scrollIntoViewIfNeeded();
  await to.scrollIntoViewIfNeeded();
  const [a, b] = [await from.boundingBox(), await to.boundingBox()];
  if (a === null || b === null) throw new Error("drag: an end is not on the page");
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 8 });
  await page.mouse.up();
}

/**
 * The Character Builder in action (#4627, shot 1, `marks.build`): a new
 * Warrior's bar filled by dragging skills in from the library, Strength
 * raised, a Monk secondary chosen, at a human pace so each change shows.
 *
 * @param {import("@playwright/test").Browser} browser
 * @param {string} url
 */
async function editor(browser, url) {
  const scene = await openScene(browser, "editor", url, "stepped");
  const { page } = scene;
  step = "editor";
  await openRail(page, "Character Builder");
  await page.getByRole("button", { name: "new character" }).click();
  await page.locator("input.editor-name").fill(NAME);
  for (const group of ["Strength", "Tactics"]) {
    await page.locator(".skill-library button.skill-group-header", { hasText: group }).click();
  }
  // The library's open groups, by id: a new secondary adds groups of its own.
  const ids = await page
    .locator(".skill-library .skill-box[data-skill-id]")
    .evaluateAll((boxes) => boxes.map((box) => box.getAttribute("data-skill-id") ?? ""));
  const skill = (/** @type {number} */ at) =>
    page.locator(`.skill-library .skill-box[data-skill-id="${ids.at(at) ?? ""}"]`);
  const slots = page.locator(".skill-bar-grid .skill-slot");
  const strength = (/** @type {number} */ pip) =>
    page.locator(
      `.editor-attribute[aria-label="Strength"] .attribute-pip[data-pip="${String(pip)}"]`,
    );
  await settle(page);
  // Stepped from here, so a slow host cannot stretch the moves past the shot.
  const steps = stepper(page);
  scene.stepper = steps;
  await steps.start(path.join(OUT, "editor.webm"));
  /** One move, then the pointer off what it touched, and a beat for the eye. */
  const move = async (/** @type {() => Promise<void>} */ act) => {
    await act();
    await page.mouse.move(SIZE.width / 2, SIZE.height - 2);
    await steps.steps(frames(HUMAN_MS));
  };
  await steps.steps(frames(1000));
  scene.marks.build = scene.now();
  await move(() => drag(page, skill(0), slots.nth(0)));
  await move(() => strength(8).click());
  await move(() => drag(page, skill(1), slots.nth(1)));
  await move(async () => {
    await page.locator('.editor-profession[data-which="secondary"]').click();
    await steps.steps(frames(HUMAN_MS));
    await page
      .locator('.editor-profession-field:has(.editor-profession[data-which="secondary"])')
      .locator('.profession-grid .profession-cell[data-profession="monk"]')
      .click();
  });
  await move(() => strength(11).click());
  await move(() => drag(page, skill(-1), slots.nth(2)));
  await steps.steps(frames(1500));
  const { events, timeOrigin } = await pageEvents(page);
  await closeScene(scene, "editor", events, timeOrigin);
}

/**
 * `waitLive` for a stepped scene: the countdown runs in frames.
 *
 * @param {import("@playwright/test").Page} page
 * @param {Stepper} stepper
 */
async function waitLiveStepped(page, stepper) {
  const hold = page.locator(".hud-pre-match");
  const limit = frames(90_000);
  let last = "";
  for (let i = 0; i < limit; i += 1) {
    await stepper.steps(1);
    // The banner is gone once the match is live, whether or not a frame saw its countdown.
    if (!(await hold.isVisible())) {
      await stepper.steps(frames(2500));
      return;
    }
    last = (await hold.textContent()) ?? "";
  }
  throw new Error(`the pre-match hold never ended; the banner said "${last}"`);
}

/**
 * An action shot (#3982): the match is fast-forwarded past the countdown,
 * the player advances and casts until `wanted` shows among the combat
 * events, and the shot's start (`marks.action`) is that event's time.
 * Retried like `fight`: bots are random, so a run may never produce it.
 *
 * @param {import("@playwright/test").Browser} browser
 * @param {string} url
 * @param {string} name  the scene, `act-<name>`
 * @param {(typeof ACTIONS)[string]} shot
 */
async function actionScene(browser, url, name, shot) {
  const id = `act-${name}`;
  const budget = sceneBudget(id);
  let draws = 0;
  for (let attempt = 1; attempt <= SCENE_TRIES; attempt += 1) {
    budget(attempt - 1);
    // A seat or a bar that cannot make the shot is a redraw, not a try.
    const redraw = async (/** @type {string} */ why) => {
      draws += 1;
      console.error(`${id} draw ${String(draws)}: ${why}`);
      await scene.context.close();
      fs.rmSync(scene.dir, { recursive: true, force: true });
      if (draws >= BAR_DRAWS) {
        throw new Error(`${id}: no seat with a bar for it in ${String(BAR_DRAWS)} draws`);
      }
      attempt -= 1;
    };
    const scene = await openScene(browser, id, url, "stepped");
    const frame = stepper(scene.page);
    scene.stepper = frame;
    try {
      await startMatch(scene.page, shot.map, { stepper: frame, name: id }, shot.seat);
    } catch (error) {
      if (!(error instanceof NoSeatError)) {
        throw error;
      }
      await redraw(error.message);
      continue;
    }
    scene.marks.matchStart = scene.now();
    step = id;
    await waitLiveStepped(scene.page, frame);
    const deadline = budget.deadline();
    await scene.page.mouse.move(960, 540);
    // Closer, so the bodies are more than a smudge.
    await scene.page.mouse.wheel(0, -500);
    const bar = (await readHud(scene.page)).slots;
    const heals = bar.filter((skillId) => healRule(skillId) !== undefined);
    console.log(
      `${id} try ${String(attempt)}: bar ${JSON.stringify(bar)}, heals ${JSON.stringify(heals)}`,
    );
    if (!shot.can(bar)) {
      await redraw("the bar cannot make the shot");
      continue;
    }
    if (shot.stair !== undefined) {
      const { foot, top } = stairWay(shot.stair);
      const at =
        (/** @type {{ x: number, y: number }} */ to) =>
        (/** @type {Awaited<ReturnType<typeof captureState>>} */ state) =>
          state.position !== null &&
          Math.hypot(state.position.x - to.x, state.position.y - to.y) < 80;
      // The foot first, so the way up is the stair and not a cliff edge; then up it.
      const atFoot = await walkTo(scene.page, frame, foot, at(foot), ACTION_MS, deadline);
      const up =
        atFoot &&
        (await walkTo(scene.page, frame, top, (state) => state.layer === 2, ACTION_MS, deadline));
      if (!up) {
        console.error(
          `${id} try ${String(attempt)}: no ramp (${atFoot ? "up the stair" : "to its foot"}); ${await describeTry(scene.page)}`,
        );
        const { events, timeOrigin } = await pageEvents(scene.page);
        await closeScene(scene, id, events, timeOrigin);
        continue;
      }
    }
    if (shot.prepare !== undefined) {
      console.log(
        `${id} try ${String(attempt)}: ${await shot.prepare(scene.page, frame, deadline)}`,
      );
    }
    /** @type {Record<string, number>} */
    const played = {};
    const hit = await waitEvent(
      scene.page,
      frame,
      shot.wanted,
      ACTION_MS,
      async () => {
        const did = await shot.play(scene.page, frame);
        played[did] = (played[did] ?? 0) + 1;
      },
      deadline,
    );
    if (hit !== undefined) {
      const seen = await pageEvents(scene.page);
      // The shot opens where the cast starts: the hit lands when the cast time is up.
      const castSeconds = getSkill(hit.skillId)?.activationSeconds ?? 0;
      scene.marks.action = (hit.t - frame.origin()) / 1000 - castSeconds;
      // The shot's two seconds, played out.
      await frame.steps(frames(2000));
      const after = await pageEvents(scene.page);
      await closeScene(scene, id, after.events, seen.timeOrigin);
      return;
    }
    console.error(
      `${id} try ${String(attempt)}: no event; ${await describeTry(scene.page)}; played ${JSON.stringify(played)}`,
    );
    const { events, timeOrigin } = await pageEvents(scene.page);
    await closeScene(scene, id, events, timeOrigin);
  }
  throw new Error(`${id}: no event in ${String(SCENE_TRIES)} tries`);
}

/**
 * The gate shot (#3982, scene 5): the plate nearest the player's spawn on
 * Broken Tower, found by the map's gate ids, not by position in the list. The player
 * walks onto it and the portcullis beside it opens; the shot starts
 * there (`marks.action`). Retried like `actionScene`.
 *
 * @param {import("@playwright/test").Browser} browser
 * @param {string} url
 */
async function gateScene(browser, url) {
  const id = "act-gate";
  const budget = sceneBudget(id);
  for (let attempt = 1; attempt <= SCENE_TRIES; attempt += 1) {
    budget(attempt - 1);
    const scene = await openScene(browser, id, url, "stepped");
    const frame = stepper(scene.page);
    scene.stepper = frame;
    await startMatch(scene.page, "broken-tower", { stepper: frame, name: id });
    scene.marks.matchStart = scene.now();
    step = id;
    await waitLiveStepped(scene.page, frame);
    const deadline = budget.deadline();
    const start = (await captureState(scene.page)).position;
    const plates = TOWER_GATES.flatMap((gate, index) =>
      gate.opener.kind === "plate" && gate.opener.plate !== undefined
        ? [{ index, plate: gate.opener.plate }]
        : [],
    );
    const own =
      start === null
        ? undefined
        : plates.sort(
            (a, b) =>
              Math.hypot(a.plate.x - start.x, a.plate.y - start.y) -
              Math.hypot(b.plate.x - start.x, b.plate.y - start.y),
          )[0];
    if (own === undefined) {
      const nobody = await pageEvents(scene.page);
      await closeScene(scene, id, nobody.events, nobody.timeOrigin);
      console.error(`${id} try ${String(attempt)}: no player or no plate`);
      continue;
    }
    const opened = await walkTo(
      scene.page,
      frame,
      own.plate,
      (s) => s.gatesOpen[own.index] === true,
      ACTION_MS,
      deadline,
    );
    const seen = await pageEvents(scene.page);
    if (opened) {
      scene.marks.action = scene.now();
      // The shot's two seconds, played out.
      await frame.steps(frames(2000));
      await closeScene(scene, id, seen.events, seen.timeOrigin);
      return;
    }
    console.error(
      `${id} try ${String(attempt)}: the gate stayed shut; ${await describeTry(scene.page)}`,
    );
    await closeScene(scene, id, seen.events, seen.timeOrigin);
  }
  throw new Error(`${id}: no open gate in ${String(SCENE_TRIES)} tries`);
}

/**
 * Save `members` as characters, through the Character Builder as a player
 * would: each a starter build of its profession, its code pasted, named.
 * Ends on the Character Builder's list.
 *
 * @param {import("@playwright/test").Page} page
 * @param {readonly { name: string, primary: string }[]} members
 */
async function saveCharacters(page, members) {
  await openRail(page, "Character Builder");
  for (const { name, primary } of members) {
    const build = STARTER_BUILDS.find(
      (starter) => starter.primaryProfession === primary && starter.secondaryProfession,
    );
    const code = build === undefined ? undefined : encodeTemplateCode(build);
    if (code?.ok !== true) {
      throw new Error(`no starter build with a code for ${primary}`);
    }
    await page.getByRole("button", { name: "new character" }).click();
    await page.locator("input.editor-name").waitFor();
    await paste(page, code.code);
    await page.locator(".toast", { hasText: "Imported" }).waitFor();
    await page.locator("input.editor-name").fill(name);
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await page.locator(".screen-characters").waitFor();
  }
}

/**
 * Park the pointer where it hovers nothing, and wait out any toast: no
 * tooltip or toast in a shot (#4627, Q274).
 *
 * @param {import("@playwright/test").Page} page
 */
async function settle(page) {
  await page.mouse.move(SIZE.width / 2, SIZE.height - 2);
  await page.locator(".toast").waitFor({ state: "hidden" });
  await page.locator(".skill-tip").waitFor({ state: "hidden" });
}

/**
 * The Team Builder in action (#4627, shot 2): four characters saved
 * first, then a new 4v4 Team Build whose slots fill one by one as each is
 * dragged in (`marks.team`).
 *
 * @param {import("@playwright/test").Browser} browser
 * @param {string} url
 */
async function team(browser, url) {
  const scene = await openScene(browser, "team", url, "stepped");
  const { page } = scene;
  step = "team characters";
  await saveCharacters(page, TEAM);
  step = "team builder";
  await openRail(page, "Team Builder");
  const size = page.locator(".mode-rail .mode-rail-size-value");
  while ((await size.textContent())?.trim() !== "4v4") {
    const smaller = Number((await size.textContent())?.trim().split("v")[0]) > 4;
    await page.getByRole("button", { name: smaller ? "Smaller team" : "Larger team" }).click();
  }
  await page.getByRole("button", { name: "New team build", exact: true }).click();
  await page.getByLabel("team name").fill("Stormveil Vanguard");
  await page.getByRole("tab", { name: "My characters", exact: true }).click();
  await settle(page);
  // Stepped from here, so a slow host cannot stretch the four drops past the shot.
  scene.stepper = stepper(page);
  await scene.stepper.start(path.join(OUT, "team.webm"));
  await scene.stepper.steps(frames(1000));
  scene.marks.team = scene.now();
  const rows = page.locator(".team-grid .team-row");
  const names = page.locator(".team-grid .team-row-name");
  for (const [seat, { name }] of TEAM.entries()) {
    const pick = page.locator(".team-pick").filter({
      has: page.locator(".team-pick-name").getByText(name, { exact: true }),
    });
    await scene.stepper.steps(frames(300));
    await drag(page, pick, rows.nth(seat));
    await page.mouse.move(SIZE.width / 2, SIZE.height - 2);
    await names.nth(seat).filter({ hasText: name }).waitFor();
    await scene.stepper.steps(frames(600));
  }
  await scene.stepper.steps(frames(1500));
  const { events, timeOrigin } = await pageEvents(page);
  await closeScene(scene, "team", events, timeOrigin);
}

/**
 * The Matches page scrolling down a long list of the player's matches
 * (#4627, shot 7, `marks.scroll`). The list is seeded: the player key and
 * `CLIMB_MATCHES` kept records of the current type (`climb.mjs`), in this
 * scene's browser profile only. The page deletes a record it cannot
 * parse, so a short list fails the scene.
 *
 * @param {import("@playwright/test").Browser} browser
 * @param {string} url
 */
async function matches(browser, url) {
  const scene = await openScene(browser, "matches", url, "stepped");
  const { page } = scene;
  step = "seed matches";
  // The page has opened its database by now: the store is there to fill.
  await openRail(page, "Matches");
  await page.evaluate(
    async ({ secret, records }) => {
      localStorage.setItem("vibewars.playerKey", secret);
      const db = await /** @type {Promise<IDBDatabase>} */ (
        new Promise((resolve, reject) => {
          const open = globalThis.indexedDB.open("vibewars");
          open.onsuccess = () => {
            resolve(open.result);
          };
          open.onerror = () => {
            reject(new Error(`the page's database: ${String(open.error)}`));
          };
        })
      );
      const tx = db.transaction("match-history", "readwrite");
      for (const record of records) {
        tx.objectStore("match-history").put(record, record.id);
      }
      await new Promise((resolve, reject) => {
        tx.oncomplete = resolve;
        tx.onerror = () => {
          reject(new Error(`seeding the matches: ${String(tx.error)}`));
        };
      });
      db.close();
    },
    { secret: CLIMB_SECRET, records: climbRecords(climbPubkey(), Date.now()) },
  );
  await page.reload();
  await page.locator(".mode-rail").waitFor();
  step = "my matches";
  await openRail(page, "Matches");
  await page.getByRole("button", { name: "My matches" }).click();
  const rows = page.locator("ol.match-list > li.match-row");
  await rows.nth(CLIMB_MATCHES - 1).waitFor({ state: "attached" });
  const shown = await rows.count();
  if (shown !== CLIMB_MATCHES) {
    throw new Error(`My matches shows ${String(shown)} of ${String(CLIMB_MATCHES)} seeded`);
  }
  await settle(page);
  // Stepped from here: one scroll step a frame, however slowly the host draws.
  const steps = stepper(page);
  scene.stepper = steps;
  await steps.start(path.join(OUT, "matches.webm"));
  await steps.steps(frames(1000));
  step = "climb";
  scene.marks.scroll = scene.now();
  const body = page.locator(".rail-body");
  for (const delta of scrollSteps((CLIMB_SPEED * CLIMB_MS) / 1000, CLIMB_MS, 1000 / FPS)) {
    await body.evaluate((element, by) => {
      element.scrollTop += by;
    }, delta);
    await steps.steps(1);
  }
  const { events, timeOrigin } = await pageEvents(page);
  await closeScene(scene, "matches", events, timeOrigin);
}

/** The scenes by name; an `act-<name>` is made from `ACTIONS`. */
/** @type {Record<string, (browser: import("@playwright/test").Browser, url: string) => Promise<void>>} */
const SCENES = {
  fight,
  song,
  editor,
  team,
  matches,
  "act-gate": gateScene,
  ...Object.fromEntries(
    Object.entries(ACTIONS).map(([name, shot]) => [
      `act-${name}`,
      (/** @type {import("@playwright/test").Browser} */ b, /** @type {string} */ u) =>
        actionScene(b, u, name, shot),
    ]),
  ),
};

/** A scene's hard cap: its tries' budget plus a try's slack; a hung try fails here, not at the job's 2 h cancel (#4373). */
const SCENE_TIMEOUT_MS = SCENE_WALL_MS + 5 * 60_000;

/**
 * @param {string} name
 * @param {Promise<void> | undefined} run
 */
async function withSceneTimeout(name, run) {
  /** @type {NodeJS.Timeout | undefined} */
  let timer;
  try {
    await Promise.race([
      run,
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error(`scene ${name} ran past ${String(SCENE_TIMEOUT_MS / 60_000)} min`));
        }, SCENE_TIMEOUT_MS);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

const wanted = options.scene === undefined ? Object.keys(SCENES) : [options.scene];
const unknown = wanted.find((name) => !(name in SCENES));
if (unknown !== undefined) {
  console.error(`no scene "${unknown}"; the scenes are ${Object.keys(SCENES).join(", ")}`);
  process.exit(1);
}
const served = options.url === undefined ? await serve() : undefined;
const url = options.url ?? served?.url ?? "";
const executablePath = process.env.VIBEWARS_CHROMIUM;
/** @type {import("@playwright/test").Browser | undefined} */
let browser;
try {
  browser = await chromium.launch({
    ...(executablePath === undefined ? {} : { executablePath }),
    args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"],
  });
  for (const name of wanted) {
    step = `scene ${name}`;
    await withSceneTimeout(name, SCENES[name]?.(browser, url));
  }
} catch (error) {
  console.error(`promo capture failed at "${step}":`);
  console.error(error);
  const shot = path.join(os.tmpdir(), "promo-capture-failure.png");
  await browser
    ?.contexts()
    .at(-1)
    ?.pages()
    .at(-1)
    ?.screenshot({ path: shot })
    .catch((/** @type {unknown} */ reason) => {
      console.error(reason);
    });
  console.error(`the page at the failure: ${shot}`);
  process.exitCode = 1;
} finally {
  await browser?.close();
  served?.stop();
  // A failed stepped scene leaves its ffmpeg open on a pipe: leaving ends it.
  process.exit(process.exitCode ?? 0);
}
