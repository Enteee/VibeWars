/**
 * The pure parts of the promo cut (#3811): which moments of a capture to
 * use, where the music changes level, and where a caption sits. No I/O, so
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
 * `from`, and one bar more.
 *
 * @param {string} name
 * @param {number} length decoded seconds of the take
 * @param {{ from: number, length: number }} needed the part of the take the cut plays
 * @param {number} bar seconds
 */
export function checkTake(name, length, needed, bar) {
  const wanted = needed.from + needed.length + bar;
  if (!Number.isFinite(length) || !Number.isFinite(wanted)) {
    throw new Error(`the ${name} take's length is not known`);
  }
  if (length < wanted) {
    throw new Error(
      `the ${name} take is ${length.toFixed(1)} s, the cut needs ${wanted.toFixed(1)} s of it; shoot it again, longer`,
    );
  }
}

/** The one song under the whole trailer (Q279), a take of it per level. */
export const SONG = "last-stand";
/** The levels a take is pinned at, quietest first. */
export const LEVELS = [0, 1, 2, 3];
/** The level each shot plays the song at (Q279, Q282). */
export const SHOT_LEVELS = /** @type {Readonly<Record<string, number>>} */ ({
  cold: 0,
  build: 1,
  team: 1,
  rush: 2,
  legacy: 3,
  montage: 3,
  friends: 3,
  climb: 3,
  end: 0,
});
/** The longest the takes' beats may disagree once aligned, seconds; past it they are shot again. */
export const ALIGN_SECONDS = 0.02;

/**
 * Where the song starts in a take (#4699), seconds, and its tempo: the
 * last switch the host reported, which must be to `trackId`. The song's
 * cycle 0, so its first bar's downbeat, is heard there. `undefined` when
 * the take ends on another track.
 *
 * @param {readonly { trackId: string, heardAtEpochMs: number, cps: number }[]} switches what the host reported playing
 * @param {number} takeStartedAt epoch ms the take started
 * @param {string} trackId
 * @returns {{ origin: number, cps: number } | undefined}
 */
export function songStart(switches, takeStartedAt, trackId) {
  const last = switches.at(-1);
  if (last?.trackId !== trackId) {
    return undefined;
  }
  return { origin: (last.heardAtEpochMs - takeStartedAt) / 1000, cps: last.cps };
}

/**
 * How far a take's onsets sit off its sixteenth-note grid from `origin`,
 * seconds, between minus and plus half a sixteenth: their circular mean,
 * so onsets quantised to the analysis hop still give a finer answer.
 * `undefined` with too few onsets to tell.
 *
 * @param {readonly number[]} onsets seconds of the take, ascending
 * @param {number} origin seconds of the take the song starts
 * @param {number} beat seconds
 */
export function beatOffset(onsets, origin, beat) {
  const sixteenth = beat / 4;
  const after = onsets.filter((t) => t >= origin);
  if (after.length < 4) {
    return undefined;
  }
  let cos = 0;
  let sin = 0;
  for (const t of after) {
    const angle = (2 * Math.PI * (t - origin)) / sixteenth;
    cos += Math.cos(angle);
    sin += Math.sin(angle);
  }
  return (Math.atan2(sin, cos) / (2 * Math.PI)) * sixteenth;
}

/**
 * Whether the takes' beat offsets (`beatOffset`) agree within
 * `ALIGN_SECONDS`, on the sixteenth-note circle.
 *
 * @param {readonly number[]} offsets seconds
 * @param {number} beat seconds
 */
export function takesAligned(offsets, beat) {
  const sixteenth = beat / 4;
  return offsets.every((a) =>
    offsets.every((b) => {
      const apart = Math.abs(a - b) % sixteenth;
      return Math.min(apart, sixteenth - apart) <= ALIGN_SECONDS;
    }),
  );
}

/**
 * The song's level over the cut (#4699): each shot's level from the first
 * bar's downbeat at or after its cut. Bars run from the timeline's start,
 * which is a downbeat. When two shots' switches land on one bar the later
 * shot's wins, equal neighbours merge, and none falls at or after `length`.
 *
 * @param {readonly { scene: string, at: number }[]} shots in cut order, `at` timeline seconds
 * @param {number} bar seconds
 * @param {number} length timeline seconds
 * @returns {{ atS: number, level: number }[]}
 */
export function musicPlan(shots, bar, length) {
  /** @type {{ atS: number, level: number }[]} */
  const switches = [];
  for (const shot of shots) {
    const level = SHOT_LEVELS[shot.scene];
    if (level === undefined) {
      throw new Error(`no music level for the shot "${shot.scene}"`);
    }
    // A cut a hair past a downbeat is still on it.
    const atS = Math.max(0, Math.ceil(shot.at / bar - 1e-6)) * bar;
    if (atS >= length) {
      continue;
    }
    if (switches.at(-1)?.atS === atS) {
      switches.pop();
    }
    if (switches.at(-1)?.level !== level) {
      switches.push({ atS, level });
    }
  }
  if (switches[0]?.atS !== 0) {
    throw new Error("the cut's first shot does not start on its first bar");
  }
  return switches;
}

/**
 * The part of each level's take the cut plays (#4699), in order. A part
 * comes in a beat before its switch's downbeat, crossfading over that beat
 * so it is full on the downbeat, and runs to the next switch. The song's
 * position never jumps: timeline `t` is song time `lead + t` in every take.
 *
 * @param {readonly { atS: number, level: number }[]} switches from `musicPlan`
 * @param {Readonly<Record<number, { origin: number }>>} takes each level's take, by level
 * @param {{ length: number, beat: number, lead: number }} cut timeline seconds; `lead`, the song time at its start
 * @returns {{ level: number, from: number, length: number }[]} `from` in seconds of the level's take
 */
export function musicParts(switches, takes, cut) {
  return switches.map(({ atS, level }, i) => {
    const take = takes[level];
    if (take === undefined) {
      throw new Error(`no take of the song at level ${String(level)}`);
    }
    const start = i === 0 ? 0 : atS - cut.beat;
    const end = switches[i + 1]?.atS ?? cut.length;
    return { level, from: take.origin + cut.lead + start, length: end - start };
  });
}
