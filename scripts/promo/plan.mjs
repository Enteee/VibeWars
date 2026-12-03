/**
 * The pure parts of the promo cut (#3811): which moments of a capture to
 * use, where the music's beat falls, and where a caption sits. No I/O, so
 * `plan.test.mjs` can check them; `assemble.mjs` does the ffmpeg.
 */

/**
 * @typedef {{ t: number, kind: string, skillId: string, range?: number | null }} CaptureEvent  `t` in seconds of the video; `range` from the player to the nearer of caster and target
 * @typedef {{ scene: string, from: number, to: number, speed: number }} Cut  a slice of a scene video, played at `speed`
 */

/** How near the player the first clash is, world units (#4627). */
export const CLASH_RANGE = 400;
/** The shortest and longest lone run before the clash, and the clash's own shot, seconds. */
export const RUSH_MIN_SECONDS = 2;
export const RUSH_SECONDS = 4.5;
export const LEGACY_SECONDS = 3;

/**
 * The first event of `kind` at or after `after`, or `undefined`.
 *
 * @param {readonly CaptureEvent[]} events
 * @param {string} kind
 * @param {number} [after]
 */
export function firstOf(events, kind, after = 0) {
  return events.find((event) => event.kind === kind && event.t >= after);
}

/**
 * The fight's clash (#4627): the first `damage` within `CLASH_RANGE` of the
 * player, at least `RUSH_MIN_SECONDS` after their first move.
 *
 * @param {readonly CaptureEvent[]} events
 * @param {number} moved seconds of the video the player first moved
 */
export function fightClash(events, moved) {
  return events.find(
    (event) =>
      event.kind === "damage" &&
      event.t >= moved + RUSH_MIN_SECONDS &&
      typeof event.range === "number" &&
      event.range <= CLASH_RANGE,
  );
}

/**
 * The fight video's shots (#4627), in cut order:
 *
 * - `rush`: the player's lone run, from their first move to the first
 *   `damage` within `CLASH_RANGE` of them, at least `RUSH_MIN_SECONDS` and
 *   at most `RUSH_SECONDS`;
 * - `legacy`: that clash, `LEGACY_SECONDS`, where the music picks up;
 * - `fight`: the first interrupt after it, the run-up at full speed, the
 *   hit in slow motion, then its aftermath (6 s on the timeline);
 * - `friends`: the battle going on after that, 4 s.
 *
 * Returns `undefined` when the take has no clash, no interrupt after it,
 * or too little after the interrupt, which the caller treats as a failed run.
 *
 * @param {readonly CaptureEvent[]} events
 * @param {number} moved seconds of the video the player first moved
 * @param {number} sceneSeconds length of the scene video
 * @returns {{ rush: Cut, legacy: Cut, fight: Cut[], friends: Cut } | undefined}
 */
export function fightPlan(events, moved, sceneSeconds) {
  const clash = fightClash(events, moved);
  if (clash === undefined) {
    return undefined;
  }
  const legacyEnd = clash.t + LEGACY_SECONDS;
  // The interrupt's run-up starts after the clash's shot: no frame twice.
  const hit = firstOf(events, "interrupted", legacyEnd + 2);
  if (hit === undefined || hit.t + 7 > sceneSeconds) {
    return undefined;
  }
  return {
    rush: { scene: "rush", from: Math.max(moved, clash.t - RUSH_SECONDS), to: clash.t, speed: 1 },
    legacy: { scene: "legacy", from: clash.t, to: legacyEnd, speed: 1 },
    fight: [
      { scene: "montage", from: hit.t - 2, to: hit.t - 0.4, speed: 1 },
      { scene: "montage", from: hit.t - 0.4, to: hit.t + 0.6, speed: 0.5 },
      { scene: "montage", from: hit.t + 0.6, to: hit.t + 3, speed: 1 },
    ],
    friends: { scene: "friends", from: hit.t + 3, to: hit.t + 7, speed: 1 },
  };
}

/**
 * Seconds a cut takes on the timeline.
 *
 * @param {Cut} cut
 */
export function cutSeconds(cut) {
  return (cut.to - cut.from) / cut.speed;
}

/**
 * The beat grid of a track from its onsets: the period is the median gap
 * between onsets folded into 0.3-1.0 s, the phase the first onset.
 *
 * @param {readonly number[]} onsets seconds, ascending
 * @returns {{ period: number, phase: number } | undefined}
 */
export function beatGrid(onsets) {
  if (onsets.length < 4) {
    return undefined;
  }
  const gaps = [];
  for (let at = 1; at < onsets.length; at += 1) {
    let gap = (onsets[at] ?? 0) - (onsets[at - 1] ?? 0);
    while (gap > 0 && gap < 0.3) {
      gap *= 2;
    }
    while (gap > 1) {
      gap /= 2;
    }
    if (gap >= 0.3) {
      gaps.push(gap);
    }
  }
  gaps.sort((a, b) => a - b);
  const period = gaps[Math.floor(gaps.length / 2)];
  const phase = onsets[0];
  return period === undefined || phase === undefined ? undefined : { period, phase };
}

/**
 * Where in the music take the last switch has faded in (#3983), seconds:
 * a cycle of its track after it is first heard. The cut's music starts
 * after it, so the trailer has one song and no switch inside it.
 *
 * @param {readonly { heardAtEpochMs: number, cps: number }[]} switches what the host reported playing
 * @param {number} takeStartedAt epoch ms the take started
 */
export function musicSettled(switches, takeStartedAt) {
  let settled = 0;
  for (const { heardAtEpochMs, cps } of switches) {
    settled = Math.max(settled, (heardAtEpochMs - takeStartedAt) / 1000 + 1 / cps);
  }
  return settled;
}

/**
 * Where to start the music so a beat falls at `at` on the timeline: the
 * first offset at or after `earliest` that puts a beat there.
 *
 * @param {{ period: number, phase: number }} grid
 * @param {number} at timeline seconds of the frame the beat must hit
 * @param {number} earliest take seconds the music may start from: after its last switch
 */
export function musicOffset(grid, at, earliest) {
  // A beat sits at phase + k * period in the music; it must sit at `at`.
  const past = (grid.phase - at - earliest) % grid.period;
  return earliest + (past < 0 ? past + grid.period : past);
}

/**
 * ffmpeg's `crop` x for a 9:16 slice of a wider frame centred at `focus`
 * (0-1 across it), kept inside the frame.
 *
 * @param {number} focus
 */
export function portraitX(focus) {
  return `'max(0,min(iw-ow,iw*${String(focus)}-ow/2))'`;
}

/**
 * A caption's box on a frame: a lower third on 16:9, higher and
 * narrower on 9:16, where phones' own controls cover the bottom.
 *
 * @param {number} width
 * @param {number} height
 */
export function captionBox(width, height) {
  const portrait = height > width;
  return {
    fontSize: Math.round((portrait ? width : height) * (portrait ? 0.065 : 0.07)),
    // Centre line of the text, as a fraction of the frame's height.
    y: Math.round(height * (portrait ? 0.74 : 0.86)),
    // A monospace glyph is 0.6 em: 16 of them fill 0.9 of a portrait frame.
    maxChars: portrait ? 16 : 36,
  };
}

/**
 * Break `text` at spaces into lines of at most `maxChars`.
 *
 * @param {string} text
 * @param {number} maxChars
 */
export function wrap(text, maxChars) {
  /** @type {string[]} */
  const lines = [];
  for (const word of text.split(" ")) {
    const last = lines.at(-1);
    if (last !== undefined && last.length + 1 + word.length <= maxChars) {
      lines[lines.length - 1] = `${last} ${word}`;
    } else {
      lines.push(word);
    }
  }
  return lines;
}

/** The cut's shots with a caption (#4627), each keyed in `captions.json`. */
export const CAPTIONED = ["build", "team", "legacy", "friends", "climb"];

/**
 * A take's length, seconds, by decoding it: the last `time=` that
 * `ffmpeg -i <take> -f null -` prints. A MediaRecorder webm has no
 * duration in its header, so this never reads `format=duration` (#4627).
 *
 * @param {string} log ffmpeg's stderr
 */
export function decodedSeconds(log) {
  const last = [...log.matchAll(/time=(\d+):(\d+):(\d+(?:\.\d+)?)/g)].at(-1);
  const seconds =
    last === undefined
      ? Number.NaN
      : Number(last[1]) * 3600 + Number(last[2]) * 60 + Number(last[3]);
  if (!Number.isFinite(seconds) || seconds <= 0) {
    throw new Error("no length decoded from the take");
  }
  return seconds;
}

/**
 * Throws unless a take of `length` seconds holds `needed` seconds from
 * `from`, and one beat more.
 *
 * @param {string} name
 * @param {number} length decoded seconds of the take
 * @param {{ from: number, length: number }} needed the part of the take the cut plays
 * @param {number} beat seconds
 */
export function checkTake(name, length, needed, beat) {
  const wanted = needed.from + needed.length + beat;
  if (!Number.isFinite(length) || !Number.isFinite(wanted)) {
    throw new Error(`the ${name} take's length is not known`);
  }
  if (length < wanted) {
    throw new Error(
      `the ${name} take is ${length.toFixed(1)} s, the cut needs ${wanted.toFixed(1)} s of it; shoot it again, longer`,
    );
  }
}

/** Seconds the calm music crossfades into the battle's, centred on the `legacy` cut. */
export const MUSIC_FADE = 0.3;

/**
 * The music under the cut (#4627): the menu take, calm, until the
 * `legacy` cut, then the fight's, crossfaded over `MUSIC_FADE` centred on
 * that cut, so the music picks up there with a beat on its frame. Each
 * part starts after its take's last switch.
 *
 * @param {{ length: number, legacy: number }} cut timeline seconds: the whole, and the `legacy` cut
 * @param {{ settled: number }} calm the menu take
 * @param {{ settled: number, grid: { period: number, phase: number } }} battle the fight's take
 * @returns {{ calm: { from: number, length: number }, battle: { from: number, length: number } }} parts of each take
 */
export function musicPlan(cut, calm, battle) {
  const half = MUSIC_FADE / 2;
  // The battle part starts at `legacy - half` on the timeline; its take is
  // `offset + t` there, with a beat at `offset + legacy`.
  const offset = musicOffset(battle.grid, cut.legacy, battle.settled - (cut.legacy - half));
  return {
    calm: { from: calm.settled, length: cut.legacy + half },
    battle: { from: offset + cut.legacy - half, length: cut.length - cut.legacy + half },
  };
}
