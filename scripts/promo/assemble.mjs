#!/usr/bin/env node
/**
 * `pnpm run promo:assemble` — cut the captures of `promo:capture` into the
 * trailer (#3811, #4627): about 48 s, one file per aspect ratio, in `out/promo/`:
 *
 *   vibewars-trailer-16x9.mp4   1920x1080
 *   vibewars-trailer-9x16.mp4   1080x1920, the middle of each frame
 *
 * Not part of CI. Needs ffmpeg and ffprobe (the devenv has them). Captions
 * are `captions.json`, the shots `storyboard.md`. The music is two takes,
 * each from after its last track switch (#3983): the menu's, calm, until
 * the `legacy` cut, then the fight's, crossfaded there with a beat on that
 * frame (`plan.mjs`), so the music picks up with the battle.
 */
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import {
  CAPTIONED,
  MUSIC_FADE,
  beatGrid,
  captionBox,
  checkTake,
  cutSeconds,
  decodedSeconds,
  fightPlan,
  musicPlan,
  portraitX,
  wrap,
} from "./plan.mjs";

const ROOT = path.join(import.meta.dirname, "..", "..");
const CAPTURE = path.join(ROOT, "out", "promo", "capture");
const OUT = path.join(ROOT, "out", "promo");
const FPS = 30;
/** The action shots in cut order (#3982). */
const ACTIONS = ["cast", "gate", "heal", "ramp"];
/** @type {unknown} */
const raw = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "captions.json"), "utf8"));
const {
  captions: CAPTIONS,
  cold: COLD,
  end: END,
} = /** @type {{ captions: { scene: string, text: string }[], cold: string[], end: string[] }} */ (
  raw
);

/**
 * @param {string} name
 * @returns {{ events: { t: number, kind: string, skillId: string, range?: number | null }[], marks: Record<string, number> }}
 */
function scene(name) {
  /** @type {unknown} */
  const read = JSON.parse(fs.readFileSync(path.join(CAPTURE, `${name}.json`), "utf8"));
  return /** @type {{ events: { t: number, kind: string, skillId: string, range?: number | null }[], marks: Record<string, number> }} */ (
    read
  );
}

/**
 * Seconds of a recording, by decoding it: a MediaRecorder or Playwright
 * webm has no duration in its header (#4627).
 *
 * @param {string} file
 */
function seconds(file) {
  const run = spawnSync("ffmpeg", ["-stats", "-i", file, "-f", "null", "-"], {
    maxBuffer: 1 << 26,
  });
  return decodedSeconds(run.stderr.toString());
}

/**
 * Seconds of each stream of a finished cut, from its header (an mp4 has one).
 *
 * @param {string} file
 * @param {"v" | "a"} stream
 */
function streamSeconds(file, stream) {
  return Number(
    execFileSync("ffprobe", [
      "-v",
      "error",
      "-select_streams",
      `${stream}:0`,
      "-show_entries",
      "stream=duration",
      "-of",
      "csv=p=0",
      file,
    ]).toString(),
  );
}

const FRIEND = "0x59c2ff";
const FOE = "0xff7b72";

/**
 * The bold monospace the system has: the game's own font stack starts with
 * `ui-monospace`, so this is the face its wordmark has on Linux.
 */
function fontFile() {
  // Without fc-match, spawnSync reports an error and leaves stdout null.
  const match = spawnSync("fc-match", ["-f", "%{file}", "monospace:bold"]);
  const found = match.error === undefined ? match.stdout.toString() : "";
  const file = found === "" ? "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf" : found;
  if (!fs.existsSync(file)) {
    throw new Error(`no bold monospace font at ${file}: install the dejavu-fonts package`);
  }
  return file;
}

/**
 * The drawtext filters for one centred line. The name, exactly `VibeWars`,
 * is two-coloured like the game's wordmark: all of it in the foe's red, then
 * "Vibe" in the friend's blue over the same glyphs (monospace, so "Vibe" is
 * half the width and ends at the middle).
 *
 * @param {{ file: string, text: string, size: number, y: number, color: string, border?: number, enable?: string, alpha?: string }} line
 */
function drawLine({ file, text, size, y, color, border = 0, enable, alpha }) {
  fs.writeFileSync(file, text);
  const base = `fontfile=${fontFile()}:fontsize=${String(size)}:y=${String(y)}`;
  const outline = border > 0 ? `:borderw=${String(border)}:bordercolor=0x0b0f14` : "";
  const when =
    (enable === undefined ? "" : `:enable='${enable}'`) +
    (alpha === undefined ? "" : `:alpha='${alpha}'`);
  if (text !== "VibeWars") {
    return [`drawtext=${base}:textfile=${file}:fontcolor=${color}${outline}:x=(w-text_w)/2${when}`];
  }
  const vibe = `${file}.vibe`;
  fs.writeFileSync(vibe, "Vibe");
  return [
    `drawtext=${base}:textfile=${file}:fontcolor=${FOE}${outline}:x=(w-text_w)/2${when}`,
    `drawtext=${base}:textfile=${vibe}:fontcolor=${FRIEND}:x=w/2-text_w${when}`,
  ];
}

/**
 * Onsets of the music, seconds: peaks of the rise in its loudness.
 *
 * @param {string} file
 */
function onsets(file) {
  const rate = 8000;
  const pcm = execFileSync(
    "ffmpeg",
    ["-v", "error", "-i", file, "-ac", "1", "-ar", String(rate), "-f", "s16le", "-"],
    { maxBuffer: 1 << 28 },
  );
  const hop = 160;
  const energy = [];
  for (let at = 0; at + hop <= pcm.length / 2; at += hop) {
    let sum = 0;
    for (let k = 0; k < hop; k += 1) {
      const sample = pcm.readInt16LE((at + k) * 2);
      sum += sample * sample;
    }
    energy.push(Math.sqrt(sum / hop));
  }
  const flux = energy.map((value, i) => Math.max(0, value - (energy[i - 1] ?? value)));
  const mean = flux.reduce((a, b) => a + b, 0) / flux.length;
  const found = [];
  for (let i = 2; i < flux.length - 2; i += 1) {
    const f = flux[i] ?? 0;
    const window = flux.slice(i - 2, i + 3);
    if (f > mean * 3 && f === Math.max(...window)) {
      const t = (i * hop) / rate;
      if (found.length === 0 || t - (found.at(-1) ?? 0) > 0.2) {
        found.push(t);
      }
    }
  }
  return found;
}

/**
 * One piece of the timeline, rendered to its own file at `width`x`height`.
 *
 * @param {{ src: string, from: number, to: number, speed: number, zoom?: number, fadeIn?: number, focus?: number }} cut  `fadeIn`: seconds up from black; `focus`: where across the frame (0-1) a 9:16 crop is centred, the middle if absent
 * @param {number} width
 * @param {number} height
 * @param {string} file
 */
function renderCut(cut, width, height, file) {
  const portrait = height > width;
  // 9:16 takes the middle of the 16:9 frame, where the camera keeps the action,
  // or a menu's moving part off-centre (`focus`).
  const crop = portrait ? `crop=ih*9/16:ih:x=${portraitX(cut.focus ?? 0.5)},` : "";
  // A zoom is a centre crop of the frame (the camera keeps the hero there).
  const zoom = cut.zoom === undefined ? "" : `crop=iw/${String(cut.zoom)}:ih/${String(cut.zoom)},`;
  execFileSync("ffmpeg", [
    "-v",
    "error",
    "-y",
    "-ss",
    String(cut.from),
    "-t",
    String(cut.to - cut.from),
    "-i",
    cut.src,
    "-vf",
    `${crop}${zoom}scale=${String(width)}:${String(height)},setpts=${String(1 / cut.speed)}*PTS,framerate=fps=${String(FPS)}${cut.fadeIn === undefined ? "" : `,fade=t=in:d=${String(cut.fadeIn)}`}`,
    "-an",
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-crf",
    "20",
    "-pix_fmt",
    "yuv420p",
    file,
  ]);
}

/**
 * A still card of `lines`, `length` seconds, over the game's dark blue.
 *
 * @param {string[]} lines
 * @param {number} length
 * @param {number} width
 * @param {number} height
 * @param {string} file
 * @param {string} dir
 */
function renderCard(lines, length, width, height, file, dir) {
  const box = captionBox(width, height);
  const filters = lines.flatMap((line, i) => {
    const textfile = path.join(dir, `card-${path.basename(file)}-${String(i)}.txt`);
    // A glyph is 0.6 em wide: shrink a line that would not fit the frame.
    const wanted = Math.round(box.fontSize * (i === 0 ? 2.2 : 1));
    const size = Math.min(wanted, Math.floor((width * 0.9) / (0.6 * line.length)));
    const y = Math.round(height * 0.38 + i * box.fontSize * 2.2);
    const color = i === 0 ? FRIEND : i === 1 ? "white" : FOE;
    return drawLine({ file: textfile, text: line, size, y, color });
  });
  execFileSync("ffmpeg", [
    "-v",
    "error",
    "-y",
    "-f",
    "lavfi",
    "-i",
    `color=c=0x10182a:s=${String(width)}x${String(height)}:r=${String(FPS)}:d=${String(length)}`,
    "-vf",
    filters.join(","),
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-crf",
    "20",
    "-pix_fmt",
    "yuv420p",
    file,
  ]);
}

/**
 * The black cold open (#4627): each line of `COLD` fades in and out in
 * turn on black, and the cut fades up from black into the first shot.
 *
 * @param {number} length
 * @param {number} width
 * @param {number} height
 * @param {string} file
 * @param {string} dir
 */
function renderCold(length, width, height, file, dir) {
  const box = captionBox(width, height);
  const each = length / COLD.length;
  const fade = 0.5;
  const filters = COLD.flatMap((line, i) => {
    const textfile = path.join(dir, `cold-${path.basename(file)}-${String(i)}.txt`);
    const size = Math.min(
      Math.round(box.fontSize * 1.3),
      Math.floor((width * 0.9) / (0.6 * line.length)),
    );
    // On a quarter second into its turn, off a quarter second before its end.
    const on = i * each + 0.25;
    const off = (i + 1) * each - 0.25;
    return drawLine({
      file: textfile,
      text: line,
      size,
      y: Math.round(height * 0.46),
      color: "white",
      enable: `between(t,${String(on)},${String(off)})`,
      alpha: `min(1,min(t-${String(on)},${String(off)}-t)/${String(fade)})`,
    });
  });
  execFileSync("ffmpeg", [
    "-v",
    "error",
    "-y",
    "-f",
    "lavfi",
    "-i",
    `color=c=black:s=${String(width)}x${String(height)}:r=${String(FPS)}:d=${String(length)}`,
    "-vf",
    filters.join(","),
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-crf",
    "20",
    "-pix_fmt",
    "yuv420p",
    file,
  ]);
}

/**
 * The timeline (#4627, `storyboard.md`): its pieces in order, each a
 * slice of a scene's video or a card, with the length the cut runs and
 * where the `legacy` cut falls, which the music picks up on.
 */
function timeline() {
  /** @type {({ scene: string, src: string, from: number, to: number, speed: number, zoom?: number, fadeIn?: number, focus?: number } | { scene: string, card: string[], length: number })[]} */
  const pieces = [{ scene: "cold", card: COLD, length: 5 }];

  // The builders in action, from their first move; the build fades up from black.
  const build = scene("editor").marks.build ?? 0;
  pieces.push({
    scene: "build",
    src: path.join(CAPTURE, "editor.webm"),
    from: build - 0.3,
    to: build + 4.7,
    speed: 1,
    fadeIn: 0.6,
  });
  const team = scene("team").marks.team ?? 0;
  pieces.push({
    scene: "team",
    src: path.join(CAPTURE, "team.webm"),
    from: team - 0.3,
    to: team + 3.7,
    speed: 1,
    // The slots are on the left of the page, the roster on the right.
    focus: 0.33,
  });

  // The lone run, the clash, and the interrupt, from one fight.
  const fight = scene("fight");
  const fightFile = path.join(CAPTURE, "fight.webm");
  const plan = fightPlan(fight.events, fight.marks.fightStart ?? 0, seconds(fightFile));
  if (plan === undefined) {
    throw new Error(
      "the fight capture has no clash near the player or no interrupt after it; shoot it again",
    );
  }
  pieces.push({ ...plan.rush, src: fightFile });
  const legacy = pieces.reduce((sum, piece) => sum + pieceSeconds(piece), 0);
  pieces.push({ ...plan.legacy, src: fightFile });
  for (const cut of plan.fight) {
    pieces.push({ ...cut, src: fightFile });
  }
  for (const id of ACTIONS) {
    const shot = scene(`act-${id}`);
    const from = Math.max(0, (shot.marks.action ?? 0) - 0.3);
    pieces.push({
      scene: "montage",
      src: path.join(CAPTURE, `act-${id}.webm`),
      from,
      to: from + 2,
      speed: 1,
    });
  }
  pieces.push({ ...plan.friends, src: fightFile });

  // The Matches list, scrolling.
  const climb = scene("matches").marks.scroll ?? 0;
  pieces.push({
    scene: "climb",
    src: path.join(CAPTURE, "matches.webm"),
    from: climb,
    to: climb + 5,
    speed: 1,
    // The list runs down the left of the page, beside the rail.
    focus: 0.18,
  });
  pieces.push({ scene: "end", card: END, length: 4 });
  const length = pieces.reduce((sum, piece) => sum + pieceSeconds(piece), 0);
  return { pieces, legacy, length };
}

/**
 * How long a piece of the timeline runs.
 *
 * @param {{ from: number, to: number, speed: number } | { length: number }} piece
 */
function pieceSeconds(piece) {
  return "length" in piece ? piece.length : cutSeconds(piece);
}

/**
 * Cut one aspect ratio.
 *
 * @param {ReturnType<typeof timeline>} plan
 * @param {number} width
 * @param {number} height
 * @param {string} name
 * @param {ReturnType<typeof musicPlan>} music the part of each take the cut plays
 */
function assemble(plan, width, height, name, music) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "promo-assemble-"));
  try {
    /** @type {string[]} */
    const parts = [];
    /** @type {{ scene: string, at: number, length: number }[]} */
    const spans = [];
    let at = 0;
    plan.pieces.forEach((piece, i) => {
      const file = path.join(dir, `${String(i).padStart(2, "0")}.mp4`);
      const length = pieceSeconds(piece);
      if (!("card" in piece)) {
        renderCut(piece, width, height, file);
      } else if (piece.scene === "cold") {
        renderCold(piece.length, width, height, file, dir);
      } else {
        renderCard(piece.card, piece.length, width, height, file, dir);
      }
      parts.push(file);
      spans.push({ scene: piece.scene, at, length });
      at += length;
    });
    fs.writeFileSync(path.join(dir, "list.txt"), parts.map((f) => `file '${f}'`).join("\n"));
    const box = captionBox(width, height);
    const draws = [];
    for (const caption of CAPTIONS) {
      // Every piece of the scene: its first start to its last end.
      const of = spans.filter((s) => s.scene === caption.scene);
      const first = of[0];
      const last = of.at(-1);
      if (first === undefined || last === undefined) {
        throw new Error(`no shot "${caption.scene}" in the cut for its caption`);
      }
      const span = { at: first.at, length: last.at + last.length - first.at };
      wrap(caption.text, box.maxChars).forEach((line, i) => {
        const textfile = path.join(dir, `cap-${String(draws.length)}.txt`);
        draws.push(
          ...drawLine({
            file: textfile,
            text: line,
            size: box.fontSize,
            y: box.y + i * Math.round(box.fontSize * 1.2),
            color: FRIEND,
            border: Math.round(box.fontSize / 12),
            enable: `between(t,${String(span.at + 0.3)},${String(span.at + span.length - 0.3)})`,
          }),
        );
      });
    }
    // The calm take, then the battle's, crossfaded on the legacy cut.
    const part = (/** @type {{ from: number, length: number }} */ p) =>
      `atrim=start=${String(p.from)}:duration=${String(p.length)},asetpts=PTS-STARTPTS`;
    const audio = [
      `[1:a]${part(music.calm)}[calm]`,
      `[2:a]${part(music.battle)}[battle]`,
      `[calm][battle]acrossfade=d=${String(MUSIC_FADE)}[music]`,
      `[music]loudnorm=I=-14:TP=-1,afade=t=in:d=0.5,afade=t=out:st=${String(at - 1.5)}:d=1.5[a]`,
    ];
    const out = path.join(OUT, name);
    execFileSync("ffmpeg", [
      "-v",
      "error",
      "-y",
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      path.join(dir, "list.txt"),
      "-i",
      path.join(CAPTURE, "menu-music.webm"),
      "-i",
      path.join(CAPTURE, "music.webm"),
      "-filter_complex",
      [`[0:v]${draws.join(",")}[v]`, ...audio].join(";"),
      "-map",
      "[v]",
      "-map",
      "[a]",
      "-t",
      String(at),
      "-c:v",
      "libx264",
      "-preset",
      "medium",
      "-crf",
      "22",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-b:a",
      "160k",
      "-movflags",
      "+faststart",
      out,
    ]);
    // The music must run under the whole cut: v0.14.0's stopped 14.6 s early.
    const video = streamSeconds(out, "v");
    const sound = streamSeconds(out, "a");
    if (!(sound >= video - 0.2)) {
      throw new Error(
        `${name}: the music ends at ${String(sound)} s, the picture at ${String(video)} s`,
      );
    }
    const size = fs.statSync(out).size;
    console.log(`${name}: ${at.toFixed(1)} s, ${(size / 1048576).toFixed(1)} MB`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

fs.mkdirSync(OUT, { recursive: true });
const plan = timeline();
for (const id of CAPTIONED) {
  if (!plan.pieces.some((piece) => piece.scene === id)) {
    throw new Error(`the timeline has no "${id}" shot`);
  }
}
// Each take from after its last switch (#3983): the menu's calm, then the fight's.
const calmSettled = scene("menu-music").marks.musicSettled;
const battleSettled = scene("fight").marks.musicSettled;
if (calmSettled === undefined || battleSettled === undefined) {
  throw new Error("a music take has no musicSettled mark; shoot the fight again");
}
const battleFile = path.join(CAPTURE, "music.webm");
const grid = beatGrid(onsets(battleFile).filter((t) => t >= battleSettled));
if (grid === undefined) {
  throw new Error("no beat found in the fight's music take after its last switch");
}
const music = musicPlan(
  { length: plan.length, legacy: plan.legacy },
  { settled: calmSettled },
  { settled: battleSettled, grid },
);
checkTake("menu music", seconds(path.join(CAPTURE, "menu-music.webm")), music.calm, grid.period);
checkTake("fight music", seconds(battleFile), music.battle, grid.period);
console.log(
  `music: beat ${grid.period.toFixed(3)} s, calm from ${music.calm.from.toFixed(2)} s, battle from ${music.battle.from.toFixed(2)} s, picks up at ${plan.legacy.toFixed(1)} s`,
);
assemble(plan, 1920, 1080, "vibewars-trailer-16x9.mp4", music);
assemble(plan, 1080, 1920, "vibewars-trailer-9x16.mp4", music);
