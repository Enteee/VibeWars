#!/usr/bin/env node
/**
 * `pnpm run promo:assemble` — cut the captures of `promo:capture` into the
 * trailer (#3811, #4627): about 54 s, 16:9 only (#4742), in `out/promo/`:
 *
 *   vibewars-trailer-16x9.mp4   1920x1080
 *
 * Not part of CI. Needs ffmpeg and ffprobe (the devenv has them). Captions
 * are `captions.json`, the shots `storyboard.md`. The music is one song,
 * `last-stand`, from the first frame to the last (#4699): each shot plays
 * it at its own level, cut from that level's take at the same point of the
 * song on the first downbeat after the shot starts (`plan.mjs`).
 */
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import {
  CAPTIONED,
  FPS,
  captionBox,
  cutVideoFilter,
  checkTake,
  cutSeconds,
  decodedSeconds,
  fightTry,
  musicParts,
  musicPlan,
  wrap,
} from "./plan.mjs";
import { advances } from "./font-metrics.mjs";

const ROOT = path.join(import.meta.dirname, "..", "..");
const CAPTURE = path.join(ROOT, "out", "promo", "capture");
const OUT = path.join(ROOT, "out", "promo");
/** x264 on one thread and without an encoder tag: the same frames give the same bytes where ffmpeg allows (#4863). */
const BITEXACT = ["-threads", "1", "-fflags", "+bitexact", "-flags", "+bitexact"];
/**
 * The song bed's loudness target, LUFS, and where the finished cut must land (#4829).
 * Operator: back to the loudest the trailer ever was, before the cuts of #4747 and #4789.
 * The cut is the bed, gained linearly and AAC-encoded; it measured 0.2 LU above the bed (#4747).
 * -18.0 is the loudest bed that stays linear under BED_TP on today's mix: the bed measures -27.63 LUFS at -11.19 dBTP,
 * so +9.7 dB is all the headroom there is (-17.94). Louder, loudnorm falls back to dynamic
 * mode and songBed throws.
 */
const BED_LUFS = -18.0;
const CUT_LUFS = -17.8;
/** Peak ceiling of the bed, dBTP: the cut's AAC encode adds ~0.1 over it, and the cut must stay under -1 (#4747). */
const BED_TP = -1.5;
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

const FONTS = path.join(import.meta.dirname, "fonts");
/** The captions' face: Cinzel, the game's identity font (#4830, #4862). */
const CAPTION_FONT = path.join(FONTS, "Cinzel.ttf");
/** The end card's address: Alegreya Sans, the game's font for what is read at a glance. */
const ADDRESS_FONT = path.join(FONTS, "AlegreyaSans-Regular.ttf");
/** The wordmark's face, as the splash's (#4862, variant B). */
const WORDMARK_FONT = path.join(FONTS, "CinzelDecorative-Bold.ttf");
/** The wordmark's letter-spacing, ems, as the splash's. */
const WORDMARK_SPACING = 0.08;

/**
 * Where each letter of the wordmark starts, and how wide it is, in ems:
 * drawtext has no letter-spacing, so it is set a letter at a time.
 */
function wordmarkLayout() {
  const widths = advances(WORDMARK_FONT, "VibeWars");
  const starts = widths.map(
    (_, i) => widths.slice(0, i).reduce((sum, w) => sum + w, 0) + i * WORDMARK_SPACING,
  );
  return { starts, width: (starts.at(-1) ?? 0) + (widths.at(-1) ?? 0) };
}

/**
 * How wide `text` is set in `font`, ems.
 *
 * @param {string} text
 * @param {string} font
 */
function ems(text, font) {
  return text === "VibeWars"
    ? wordmarkLayout().width
    : advances(font, text).reduce((sum, w) => sum + w, 0);
}

/**
 * The drawtext filters for one centred line in `font`. The name, exactly
 * `VibeWars`, is the game's wordmark instead: "Vibe" in the friend's blue,
 * "Wars" in the foe's red, each letter drawn on its own so it can be spaced.
 *
 * @param {{ file: string, text: string, font?: string, size: number, y: number, color: string, border?: number, enable?: string, alpha?: string }} line
 */
function drawLine({ file, text, font = CAPTION_FONT, size, y, color, border = 0, enable, alpha }) {
  const outline = border > 0 ? `:borderw=${String(border)}:bordercolor=0x0b0f14` : "";
  const when =
    (enable === undefined ? "" : `:enable='${enable}'`) +
    (alpha === undefined ? "" : `:alpha='${alpha}'`);
  if (text !== "VibeWars") {
    fs.writeFileSync(file, text);
    const base = `fontfile=${font}:fontsize=${String(size)}:y=${String(y)}`;
    return [`drawtext=${base}:textfile=${file}:fontcolor=${color}${outline}:x=(w-text_w)/2${when}`];
  }
  const { starts, width } = wordmarkLayout();
  // One letter's box is only as tall as the letter: they share a baseline, a cap height (0.7 em) down.
  const baseline = y + Math.round(size * 0.7);
  const base = `fontfile=${WORDMARK_FONT}:fontsize=${String(size)}:y=${String(baseline)}:y_align=baseline`;
  return Array.from("VibeWars", (letter, i) => {
    const one = `${file}.${String(i)}`;
    fs.writeFileSync(one, letter);
    const x = Math.round((starts[i] ?? 0) * size - (width * size) / 2);
    const tone = i < 4 ? FRIEND : FOE;
    return `drawtext=${base}:textfile=${one}:fontcolor=${tone}${outline}:x=w/2+${String(x)}${when}`;
  });
}

/**
 * One piece of the timeline, rendered to its own file at `width`x`height`.
 *
 * @param {{ src: string, from: number, to: number, speed: number, zoom?: number, fadeIn?: number }} cut  `fadeIn`: seconds up from black
 * @param {number} width
 * @param {number} height
 * @param {string} file
 */
function renderCut(cut, width, height, file) {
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
    cutVideoFilter(cut, width, height),
    "-an",
    "-c:v",
    "libx264",
    ...BITEXACT,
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
  const box = captionBox(height);
  const filters = lines.flatMap((line, i) => {
    const textfile = path.join(dir, `card-${path.basename(file)}-${String(i)}.txt`);
    const font = i === 1 ? ADDRESS_FONT : CAPTION_FONT;
    // Shrink a line that would not fit the frame.
    const wanted = Math.round(box.fontSize * (i === 0 ? 2.2 : 1));
    const size = Math.min(wanted, Math.floor((width * 0.9) / ems(line, font)));
    const y = Math.round(height * 0.38 + i * box.fontSize * 2.8);
    const color = i === 0 ? FRIEND : i === 1 ? "white" : FOE;
    return drawLine({ file: textfile, text: line, font, size, y, color });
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
    ...BITEXACT,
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
  const box = captionBox(height);
  const each = length / COLD.length;
  const fade = 0.5;
  const filters = COLD.flatMap((line, i) => {
    const textfile = path.join(dir, `cold-${path.basename(file)}-${String(i)}.txt`);
    const size = Math.min(
      Math.round(box.fontSize * 1.3),
      Math.floor((width * 0.9) / ems(line, CAPTION_FONT)),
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
    ...BITEXACT,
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
 * slice of a scene's video or a card, with where each starts on the
 * timeline, which sets the music's level, and the length the cut runs.
 */
function timeline() {
  /** @type {({ scene: string, src: string, from: number, to: number, speed: number, zoom?: number, fadeIn?: number } | { scene: string, card: string[], length: number })[]} */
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
  });

  // The lone run, the clash, and the interrupt, from one fight.
  const fight = scene("fight");
  const fightFile = path.join(CAPTURE, "fight.webm");
  const { plan, flaw } = fightTry(fight.events, fight.marks.fightStart ?? 0, seconds(fightFile));
  if (plan === undefined) {
    throw new Error(
      `the fight capture has no shot list in which the player acts throughout (${String(flaw)}); shoot it again`,
    );
  }
  pieces.push({ ...plan.rush, src: fightFile });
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
  });
  pieces.push({ scene: "end", card: END, length: 10 });
  let length = 0;
  const shots = pieces.map((piece) => {
    const shot = { scene: piece.scene, at: length };
    length += pieceSeconds(piece);
    return shot;
  });
  return { pieces, shots, length };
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
 * @param {string} bed the music under the whole cut, mixed (`songBed`)
 */
function assemble(plan, width, height, name, bed) {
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
    const box = captionBox(height);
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
      bed,
      "-filter_complex",
      `[0:v]${draws.join(",")}[v]`,
      "-map",
      "[v]",
      "-map",
      "1:a",
      "-t",
      String(at),
      "-c:v",
      "libx264",
      ...BITEXACT,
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

/**
 * The music under the whole cut (#4699), a wav in a temporary directory:
 * `last-stand` from its second bar, each level's part cut from that
 * level's take and crossfaded into the next over a beat, or over the
 * two bars `FADE_BARS` gives the switch into "Build your character" (equal power, #4790),
 * then normalised once over the whole, so level 0 stays quieter than 3,
 * and faded out over the end card's last 2 s.
 *
 * @param {ReturnType<typeof timeline>} plan
 */
function songBed(plan) {
  /** @type {unknown} */
  const raw = JSON.parse(fs.readFileSync(path.join(CAPTURE, "song.json"), "utf8"));
  const song = /** @type {{ cps: number, takes: Record<number, { origin: number }> }} */ (raw);
  const bar = 1 / song.cps;
  const beat = bar / 4;
  const switches = musicPlan(plan.shots, bar, plan.length);
  // The song's first bar is its switch's fade-in (#3983): the cut starts a bar in.
  const parts = musicParts(switches, song.takes, { length: plan.length, beat, lead: bar });
  for (const part of parts) {
    const file = path.join(CAPTURE, `music-${String(part.level)}.flac`);
    checkTake(`level ${String(part.level)}`, seconds(file), part, bar);
  }
  console.log(
    `music: bar ${bar.toFixed(3)} s, level ${switches.map((s) => `${String(s.level)} at ${s.atS.toFixed(1)} s`).join(", ")}; fades ${parts
      .slice(1)
      .map((part) => `${part.fade.toFixed(2)} s`)
      .join(", ")}`,
  );
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "promo-song-"));
  const mixed = path.join(dir, "mixed.wav");
  const graph = parts.map(
    (part, i) =>
      `[${String(i)}:a]atrim=start=${String(part.from)}:duration=${String(part.length)},asetpts=PTS-STARTPTS[p${String(i)}]`,
  );
  let last = "p0";
  for (let i = 1; i < parts.length; i += 1) {
    graph.push(
      `[${last}][p${String(i)}]acrossfade=d=${String(parts[i]?.fade ?? beat)}:c1=qsin:c2=qsin[x${String(i)}]`,
    );
    last = `x${String(i)}`;
  }
  execFileSync("ffmpeg", [
    "-v",
    "error",
    "-y",
    ...parts.flatMap((part) => ["-i", path.join(CAPTURE, `music-${String(part.level)}.flac`)]),
    "-filter_complex",
    graph.join(";"),
    "-map",
    `[${last}]`,
    "-ar",
    "48000",
    mixed,
  ]);
  // Two passes, the second linear: one gain for the whole bed, never per level.
  const measured = spawnSync("ffmpeg", [
    "-hide_banner",
    "-i",
    mixed,
    "-af",
    `loudnorm=I=${String(BED_LUFS)}:TP=${String(BED_TP)}:print_format=json`,
    "-f",
    "null",
    "-",
  ]);
  const json = /\{[^{}]*"input_i"[^{}]*\}/.exec(measured.stderr.toString())?.[0];
  if (json === undefined) {
    throw new Error("loudnorm measured nothing in the song bed");
  }
  /** @type {unknown} */
  const read = JSON.parse(json);
  const m = /** @type {Record<string, string>} */ (read);
  const bed = path.join(dir, "bed.wav");
  const normalised = spawnSync("ffmpeg", [
    "-hide_banner",
    "-y",
    "-i",
    mixed,
    "-af",
    [
      `loudnorm=I=${String(BED_LUFS)}:TP=${String(BED_TP)}:LRA=15:linear=true:measured_I=${String(m.input_i)}:measured_TP=${String(m.input_tp)}:measured_LRA=${String(m.input_lra)}:measured_thresh=${String(m.input_thresh)}:offset=${String(m.target_offset)}:print_format=json`,
      "afade=t=in:d=0.5",
      `afade=t=out:st=${String(plan.length - 2)}:d=2`,
    ].join(","),
    "-ar",
    "48000",
    "-t",
    String(plan.length),
    bed,
  ]);
  if (normalised.status !== 0) {
    throw new Error(`ffmpeg failed on the song bed: ${normalised.stderr.toString().slice(-500)}`);
  }
  // loudnorm falls back to dynamic mode when the target can't be met linearly, and the loudness gate cannot tell (#4829).
  const type = /"normalization_type"\s*:\s*"(\w+)"/.exec(normalised.stderr.toString())?.[1];
  if (type !== "linear") {
    throw new Error(
      `loudnorm could not reach ${String(BED_LUFS)} LUFS linearly under ${String(BED_TP)} dBTP (it ran "${String(type)}"; the bed measured ${String(m.input_i)} LUFS, ${String(m.input_tp)} dBTP, LRA ${String(m.input_lra)}): lower BED_LUFS to at most ${String(Number(m.input_i) + BED_TP - Number(m.input_tp))}`,
    );
  }
  return bed;
}

fs.mkdirSync(OUT, { recursive: true });
const plan = timeline();
for (const id of CAPTIONED) {
  if (!plan.pieces.some((piece) => piece.scene === id)) {
    throw new Error(`the timeline has no "${id}" shot`);
  }
}
const bed = songBed(plan);
try {
  assemble(plan, 1920, 1080, "vibewars-trailer-16x9.mp4", bed);
} finally {
  fs.rmSync(path.dirname(bed), { recursive: true, force: true });
}
console.log(`the cut should measure ${String(CUT_LUFS)} LUFS (the trailer workflow checks it)`);
