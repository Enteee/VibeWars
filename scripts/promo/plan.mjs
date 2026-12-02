/**
 * The pure parts of the promo cut (#3811): which moments of a capture to
 * use, where the music's beat falls, and where a caption sits. No I/O, so
 * `plan.test.mjs` can check them; `assemble.mjs` does the ffmpeg.
 */

/**
 * @typedef {{ t: number, kind: string, skillId: string }} CaptureEvent  `t` in seconds of the video
 * @typedef {{ scene: string, from: number, to: number, speed: number }} Cut  a slice of a scene video, played at `speed`
 */

/** What the fight scene looks for, in the order the storyboard shows it. */
export const FIGHT_KINDS = ["interrupted", "resurrected", "invulnerable"];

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
 * The fight's cuts: a run-up at full speed, the event itself in slow
 * motion, then the aftermath, for each kind found. `interrupted` is the
 * one the music must land on, so the plan names its slow-mo cut `hit`.
 * Returns `undefined` when there is no interrupt, which the caller treats as a failed run.
 *
 * @param {readonly CaptureEvent[]} events
 * @param {number} sceneSeconds length of the scene video
 * @returns {{ cuts: Cut[], hit: number } | undefined} `hit`: index of the interrupt's slow-mo cut
 */
export function fightCuts(events, sceneSeconds) {
  const interrupt = firstOf(events, "interrupted", 2);
  if (interrupt === undefined) {
    return undefined;
  }
  /** @type {Cut[]} */
  const cuts = [
    { scene: "fight", from: Math.max(0, interrupt.t - 2), to: interrupt.t - 0.4, speed: 1 },
    { scene: "fight", from: interrupt.t - 0.4, to: interrupt.t + 0.6, speed: 0.5 },
  ];
  const hit = 1;
  let after = interrupt.t + 0.6;
  for (const kind of FIGHT_KINDS.slice(1)) {
    const found = firstOf(events, kind, after);
    if (found !== undefined && found.t + 1.5 < sceneSeconds) {
      cuts.push({ scene: "fight", from: found.t - 1, to: found.t + 1.5, speed: 1 });
      after = found.t + 1.5;
    }
  }
  return { cuts, hit };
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
