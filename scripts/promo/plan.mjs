/**
 * The pure parts of the promo cut (#3811): which moments of a capture to
 * use, where the music changes level, and where a caption sits. No I/O, so
 * `plan.test.mjs` can check them; `assemble.mjs` does the ffmpeg.
 */

/**
 * @typedef {{ t: number, kind: string, skillId: string, own?: boolean, range?: number | null }} CaptureEvent  `t` in seconds of the video; `own` whether the player caused it; `range` from the player to the nearer of caster and target
 * @typedef {{ scene: string, from: number, to: number, speed: number }} Cut  a slice of a scene video, played at `speed`
 */

/** The trailer's frame rate. */
export const FPS = 30;
/** The capture's distinct images a second: `CAPTURE_FPS` in `apps/web/src/capture-clock.ts`, the sim's tick rate. */
export const CAPTURE_FPS = 20;

/** The longest the filmed player may go without a hit or heal of their own, seconds of film (#4791). */
export const ACTION_GAP_SECONDS = 1.5;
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

/** The events that show the filmed player acting (#4791). */
const ACTION_KINDS = new Set(["damage", "heal", "skill-used", "attack-blocked", "attack-missed"]);

/** A condition ticks its damage every frame; a weapon never hits twice this close, seconds. */
const TICK_SECONDS = 0.3;

/**
 * The filmed player acting (#4791): a hit or a heal of theirs landing, a
 * skill of theirs used, or a weapon swing of theirs that was blocked or
 * missed. A key pressed is not an action, and nor is the damage of a
 * condition on them: own `damage` within `TICK_SECONDS` of the one before it
 * is a tick, and only the first of such a run counts.
 *
 * @param {readonly CaptureEvent[]} events  in time order
 * @returns {CaptureEvent[]}
 */
export function ownActions(events) {
  let lastDamage = -Infinity;
  return events.filter((event) => {
    if (event.own !== true || !ACTION_KINDS.has(event.kind)) {
      return false;
    }
    if (event.kind !== "damage") {
      return true;
    }
    const tick = event.t - lastDamage < TICK_SECONDS;
    lastDamage = event.t;
    return !tick;
  });
}

/**
 * The fight's possible clashes (#4627, #4791), in time order: the player's
 * own `damage`s (a condition's ticks aside), at least `RUSH_MIN_SECONDS`
 * after their first move. The run-in ends at their own hit, not at anyone's
 * damage near them.
 *
 * @param {readonly CaptureEvent[]} events
 * @param {number} moved seconds of the video the player first moved
 */
export function fightClashes(events, moved) {
  return ownActions(events).filter(
    (event) => event.kind === "damage" && event.t >= moved + RUSH_MIN_SECONDS,
  );
}

/**
 * The earliest clash.
 *
 * @param {readonly CaptureEvent[]} events
 * @param {number} moved
 */
export function fightClash(events, moved) {
  return fightClashes(events, moved)[0];
}

/**
 * The longest stretch of one shot with no action of the player's own
 * (#4791), in seconds of film: a slowed cut counts at its slowed length.
 *
 * @param {readonly CaptureEvent[]} events
 * @param {readonly Cut[]} cuts  one shot's cuts, in scene order and touching
 * @returns {{ gap: number, at: number }}  the gap, and the scene second it starts at
 */
export function actionGap(events, cuts) {
  const first = cuts[0];
  const last = cuts[cuts.length - 1];
  if (first === undefined || last === undefined) {
    return { gap: 0, at: 0 };
  }
  /** @param {number} t */
  const film = (t) =>
    cuts.reduce(
      (sum, cut) => sum + (Math.min(Math.max(t, cut.from), cut.to) - cut.from) / cut.speed,
      0,
    );
  const marks = [
    first.from,
    ...ownActions(events)
      .filter((e) => e.t > first.from && e.t < last.to)
      .map((e) => e.t),
    last.to,
  ];
  let worst = { gap: 0, at: first.from };
  for (let i = 1; i < marks.length; i += 1) {
    const from = marks[i - 1] ?? 0;
    const gap = film(marks[i] ?? 0) - film(from);
    if (gap > worst.gap) {
      worst = { gap, at: from };
    }
  }
  return worst;
}

/**
 * The fight video's shots (#4627), in cut order:
 *
 * - `rush`: the player's lone run, from their first move to a clash, their
 *   own `damage`, at least `RUSH_MIN_SECONDS` and at most `RUSH_SECONDS`;
 * - `legacy`: that clash, `LEGACY_SECONDS`, where the music picks up;
 * - `fight`: an interrupt after it, the run-up at full speed, the hit in
 *   slow motion, then its aftermath (6 s on the timeline);
 * - `friends`: the battle going on after that, 4 s.
 *
 * Every shot but the run-in shows the player acting at least every
 * `ACTION_GAP_SECONDS` of film (#4791). The take is searched for the first
 * clash and interrupt for which that holds. Returns `{ problem }` when none
 * does, naming what stopped the earliest clash.
 *
 * @param {readonly CaptureEvent[]} events
 * @param {number} moved seconds of the video the player first moved
 * @param {number} sceneSeconds length of the scene video
 * @returns {{ plan: { rush: Cut, legacy: Cut, fight: Cut[], friends: Cut } } | { problem: string }}
 */
export function fightOutcome(events, moved, sceneSeconds) {
  const clashes = fightClashes(events, moved);
  if (clashes.length === 0) {
    return { problem: "no hit of the player's own after the run-in" };
  }
  /** @type {string | undefined} */
  let first;
  for (const clash of clashes) {
    const legacyEnd = clash.t + LEGACY_SECONDS;
    // The interrupt's run-up starts after the clash's shot: no frame twice.
    const hits = events.filter(
      (event) =>
        event.kind === "interrupted" && event.t >= legacyEnd + 2 && event.t + 7 <= sceneSeconds,
    );
    if (hits.length === 0) {
      first ??= "no interrupt clear of the clash, or too little video after it";
      continue;
    }
    const legacy = { scene: "legacy", from: clash.t, to: legacyEnd, speed: 1 };
    const flaw = actionGap(events, [legacy]);
    if (flaw.gap > ACTION_GAP_SECONDS) {
      first ??= `the player does nothing for ${flaw.gap.toFixed(1)} s of legacy from ${flaw.at.toFixed(1)} s`;
      continue;
    }
    for (const hit of hits) {
      const plan = {
        rush: {
          scene: "rush",
          from: Math.max(moved, clash.t - RUSH_SECONDS),
          to: clash.t,
          speed: 1,
        },
        legacy,
        fight: [
          { scene: "montage", from: hit.t - 2, to: hit.t - 0.4, speed: 1 },
          { scene: "montage", from: hit.t - 0.4, to: hit.t + 0.6, speed: 0.5 },
          { scene: "montage", from: hit.t + 0.6, to: hit.t + 3, speed: 1 },
        ],
        friends: { scene: "friends", from: hit.t + 3, to: hit.t + 7, speed: 1 },
      };
      // A player who dies has no more actions, so a window over the death fails here too.
      const shots = { fight: plan.fight, friends: [plan.friends] };
      let bad = "";
      for (const [name, cuts] of Object.entries(shots)) {
        const { gap, at } = actionGap(events, cuts);
        if (gap > ACTION_GAP_SECONDS) {
          bad = `the player does nothing for ${gap.toFixed(1)} s of ${name} from ${at.toFixed(1)} s`;
          break;
        }
      }
      if (bad === "") {
        return { plan };
      }
      first ??= bad;
    }
  }
  return { problem: first ?? "no plan" };
}

/**
 * `fightOutcome`'s plan, or `undefined` for a failed take.
 *
 * @param {readonly CaptureEvent[]} events
 * @param {number} moved
 * @param {number} sceneSeconds
 */
export function fightPlan(events, moved, sceneSeconds) {
  const outcome = fightOutcome(events, moved, sceneSeconds);
  return "plan" in outcome ? outcome.plan : undefined;
}

/**
 * Whether a cut at `speed` is slowed. The capture has `CAPTURE_FPS` distinct
 * images a second, so a slowed cut has fewer than the trailer's `FPS` and plain
 * frame blending would stutter (#4743); a normal-speed one is left as it was.
 *
 * @param {number} speed
 */
export function needsInterpolation(speed) {
  return speed < 1;
}

/**
 * ffmpeg's `-vf` for one cut: optional centre zoom, scale, re-time, then
 * frames at `FPS`. A slowed cut gets in-between frames by motion
 * interpolation; a normal-speed one is blended, as before.
 *
 * @param {Cut & { zoom?: number, fadeIn?: number }} cut
 * @param {number} width
 * @param {number} height
 */
export function cutVideoFilter(cut, width, height) {
  const zoom = cut.zoom === undefined ? "" : `crop=iw/${String(cut.zoom)}:ih/${String(cut.zoom)},`;
  // minterpolate ends at the last input frame, one capture image short of the
  // cut: hold that frame for the slowed length of one image, and cut to the
  // exact length so the captions and the music stay on their frames.
  const rate = needsInterpolation(cut.speed)
    ? `tpad=stop_mode=clone:stop_duration=${String(1 / CAPTURE_FPS / cut.speed)},minterpolate=fps=${String(FPS)}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,trim=duration=${String(cutSeconds(cut))}`
    : `framerate=fps=${String(FPS)}`;
  const fade = cut.fadeIn === undefined ? "" : `,fade=t=in:d=${String(cut.fadeIn)}`;
  return `${zoom}scale=${String(width)}:${String(height)},setpts=${String(1 / cut.speed)}*PTS,${rate}${fade}`;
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
 * A caption's box on a 16:9 frame `height` tall: a lower third.
 *
 * @param {number} height
 */
export function captionBox(height) {
  return {
    fontSize: Math.round(height * 0.07),
    // Centre line of the text.
    y: Math.round(height * 0.86),
    maxChars: 36,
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
/**
 * How many bars the song fades in over when a shot's level switch comes in (#4790);
 * a shot not listed crossfades over one beat. The cold open to "Build your
 * character" is a jump in level, so it takes two bars.
 */
export const FADE_BARS = /** @type {Readonly<Record<string, number>>} */ ({ build: 2 });
/** The longest the takes' beats may disagree once aligned, seconds; past it they are shot again. */
export const ALIGN_SECONDS = 0.02;
/**
 * Where the song's heartbeat hits in a bar (`last-stand.strudel.js`,
 * `b1 ~ ~ ~ b1 ~ [b1 ~] ~`), as fractions of it. It plays at every level,
 * so it is what the takes are aligned on.
 */
export const HEARTBEAT = [0, 0.5, 0.75];

/**
 * Where the song starts in a take (#4699), seconds, and its tempo: the
 * last switch the host reported, which must be to `trackId`. Its time is
 * an estimate, off by up to a beat in a take (`alignTakes` finds the
 * rest). `undefined` when the take ends on another track.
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
 * The lag within half a bar either way at which `b` best matches `a`,
 * seconds: positive when `b` is late. Normalised cross-correlation of two
 * envelopes sampled every `step` seconds.
 *
 * @param {readonly number[]} a
 * @param {readonly number[]} b
 * @param {number} step seconds
 * @param {number} bar seconds
 */
export function lagOf(a, b, step, bar) {
  const most = Math.floor(bar / 2 / step);
  const span = Math.min(a.length, b.length) - 2 * most;
  if (span <= 0) {
    throw new Error("the envelopes are shorter than a bar");
  }
  const meanA = a.reduce((sum, v) => sum + v, 0) / a.length;
  const meanB = b.reduce((sum, v) => sum + v, 0) / b.length;
  let best = -Infinity;
  let bestLag = 0;
  for (let lag = -most; lag < most; lag += 1) {
    let dot = 0;
    let normA = 0;
    let normB = 0;
    for (let i = most; i < most + span; i += 1) {
      const x = (a[i] ?? 0) - meanA;
      const y = (b[i + lag] ?? 0) - meanB;
      dot += x * y;
      normA += x * x;
      normB += y * y;
    }
    const r = dot / Math.sqrt(normA * normB || 1);
    if (r > best) {
      best = r;
      bestLag = lag;
    }
  }
  return bestLag * step;
}

/**
 * The first bar's downbeat in a heartbeat envelope, seconds, within half
 * a bar either way of its start: where a comb of `HEARTBEAT` hits fits it
 * best.
 *
 * @param {readonly number[]} envelope sampled every `step` seconds
 * @param {number} step seconds
 * @param {number} bar seconds
 */
export function downbeatOf(envelope, step, bar) {
  const hit = 0.1;
  const comb = envelope.map((_, i) => {
    const at = ((i * step) / bar) % 1;
    return HEARTBEAT.some((h) => at >= h && at < h + hit / bar) ? 1 : 0;
  });
  return lagOf(comb, envelope, step, bar);
}

/**
 * How to move each take's reported start onto its song's first downbeat
 * (#4699), seconds, from heartbeat envelopes that each begin at its take's
 * reported start. Every take is put on the first one's lag, and that one
 * on the heartbeat's comb; a whole bar either way is the same song for
 * the cut. `worst` is how far the takes disagree once aligned: how much a
 * take's lag moves between the first and the second half, as a recorder
 * that drops audio or drifts makes it.
 *
 * @param {readonly (readonly number[])[]} envelopes
 * @param {number} step seconds
 * @param {number} bar seconds
 * @returns {{ shifts: number[], worst: number }}
 */
export function alignTakes(envelopes, step, bar) {
  const [first] = envelopes;
  if (first === undefined) {
    throw new Error("no takes to align");
  }
  const half = Math.floor(Math.min(...envelopes.map((e) => e.length)) / 2);
  const downbeat = downbeatOf(first, step, bar);
  let worst = 0;
  const shifts = envelopes.map((envelope) => {
    const early = lagOf(first.slice(0, half), envelope.slice(0, half), step, bar);
    const late = lagOf(first.slice(half), envelope.slice(half), step, bar);
    const apart = Math.abs(early - late) % bar;
    worst = Math.max(worst, Math.min(apart, bar - apart));
    return downbeat + lagOf(first, envelope, step, bar);
  });
  return { shifts, worst };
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
 * @returns {{ atS: number, level: number, scene: string }[]}
 */
export function musicPlan(shots, bar, length) {
  /** @type {{ atS: number, level: number, scene: string }[]} */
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
      switches.push({ atS, level, scene: shot.scene });
    }
  }
  if (switches[0]?.atS !== 0) {
    throw new Error("the cut's first shot does not start on its first bar");
  }
  return switches;
}

/**
 * The part of each level's take the cut plays (#4699), in order. A part
 * comes in `fade` seconds before its switch's downbeat, crossfading over
 * them so it is full on the downbeat (a beat, or `FADE_BARS` bars, #4790; cut
 * short to what fits after the previous switch), and runs to the next switch. The song's
 * position never jumps: timeline `t` is song time `lead + t` in every take.
 *
 * @param {readonly { atS: number, level: number, scene: string }[]} switches from `musicPlan`
 * @param {Readonly<Record<number, { origin: number }>>} takes each level's take, by level
 * @param {{ length: number, beat: number, lead: number }} cut timeline seconds; `lead`, the song time at its start
 * @returns {{ level: number, from: number, length: number, fade: number }[]} `from` in seconds of the level's take; `fade`, the overlap into the previous part (0 for the first)
 */
export function musicParts(switches, takes, cut) {
  return switches.map(({ atS, level, scene }, i) => {
    const take = takes[level];
    if (take === undefined) {
      throw new Error(`no take of the song at level ${String(level)}`);
    }
    const wanted = (FADE_BARS[scene] ?? 0.25) * cut.beat * 4;
    const fade = i === 0 ? 0 : Math.min(wanted, atS - (switches[i - 1]?.atS ?? 0));
    const start = atS - fade;
    const end = switches[i + 1]?.atS ?? cut.length;
    return { level, from: take.origin + cut.lead + start, length: end - start, fade };
  });
}
