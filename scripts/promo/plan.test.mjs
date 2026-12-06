import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import {
  ALIGN_SECONDS,
  CAPTIONED,
  HEARTBEAT,
  SONG,
  alignTakes,
  CAPTURE_FPS,
  FPS,
  captionBox,
  cutVideoFilter,
  checkTake,
  cutSeconds,
  decodedSeconds,
  downbeatOf,
  LEGACY_SECONDS,
  RUSH_MIN_SECONDS,
  RUSH_SECONDS,
  fightClash,
  fightPlan,
  fightTry,
  lagOf,
  musicParts,
  musicPlan,
  songStart,
  wrap,
} from "./plan.mjs";
import { advances } from "./font-metrics.mjs";

/**
 * @param {number} t
 * @param {string} kind
 */
const event = (t, kind) => ({ t, kind, skillId: "" });

/**
 * The player's own hit at `t`; `range` is how near its foe stood.
 *
 * @param {number} t
 * @param {number | null} [range]
 */
const hit = (t, range = 100) => ({ t, kind: "damage", skillId: "", own: true, range });

/**
 * The player's own actions every `step` seconds from `from` to `to`.
 *
 * @param {number} from
 * @param {number} to
 * @param {number} [step]
 */
const acts = (from, to, step = 1) =>
  Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => hit(from + i * step));

describe("fightPlan (#4627, #4791)", () => {
  // The player acts every 0.7 s from the clash on, so each shot, slowed or not, has one in 1.4 film s; the interrupt lands at 19.
  const events = [...acts(13.5, 30, 0.7), event(19, "interrupted")];

  it("runs from the first move and lands on the player's first own hit", () => {
    const plan = fightPlan(events, 10, 40);
    expect(plan?.rush).toMatchObject({ from: 10, to: 13.5 });
    expect(plan?.legacy).toMatchObject({ from: 13.5, to: 13.5 + LEGACY_SECONDS });
  });

  it("keeps the run at its longest, ending on the clash", () => {
    expect(fightPlan(events, 2, 40)?.rush).toMatchObject({ from: 13.5 - RUSH_SECONDS, to: 13.5 });
  });

  it("runs at least RUSH_MIN_SECONDS: a hit at the first move is no run", () => {
    const plan = fightPlan([hit(10.5), ...events], 10, 40);
    expect(plan?.rush).toMatchObject({ from: 10, to: 13.5 });
    expect(RUSH_MIN_SECONDS).toBeGreaterThan(0.5);
  });

  it("clashes on the player's own first hit, not a foe's or an ally's nearby", () => {
    const foes = [{ t: 11, kind: "damage", skillId: "", own: false, range: 50 }];
    expect(fightClash([...foes, ...events], 10)).toMatchObject({ t: 13.5 });
    expect(fightClash(foes, 10)).toBeUndefined();
  });

  it("clashes on a cast of the player's too", () => {
    const cast = { t: 12.5, kind: "skill-used", skillId: "x", own: true };
    expect(fightClash([cast, ...events], 10)).toMatchObject({ t: 12.5 });
  });

  it("finds the clash before its interrupt has come", () => {
    expect(fightClash(events.slice(0, 2), 10)).toMatchObject({ t: 13.5 });
    expect(fightPlan(acts(13.5, 30, 0.7), 10, 40)).toBeUndefined();
  });

  it("slows the interrupt after the clash, then goes on with the battle", () => {
    const plan = fightPlan(events, 10, 40);
    expect(plan?.fight.map((cut) => cut.speed)).toEqual([1, 0.5, 1]);
    expect(plan?.fight.reduce((sum, cut) => sum + cutSeconds(cut), 0)).toBeCloseTo(6);
    expect(plan?.friends).toMatchObject({ from: 22, to: 26 });
  });

  it("fails with no hit of the player's own, so the take is shot again", () => {
    expect(fightPlan([event(19, "interrupted")], 10, 40)).toBeUndefined();
  });

  it("fails with no interrupt clear of the clash's shot", () => {
    expect(fightPlan([...acts(13.5, 30, 0.7), event(17, "interrupted")], 10, 40)).toBeUndefined();
  });

  it("fails when the video ends too soon after the interrupt", () => {
    expect(fightPlan(events, 10, 25)).toBeUndefined();
  });

  it("rejects a 2 s gap in the player's actions, naming the shot", () => {
    const gappy = [
      ...acts(13.5, 14.5, 0.5),
      hit(18.7),
      ...acts(19.4, 30, 0.7),
      event(19, "interrupted"),
    ];
    const { plan, flaw } = fightTry(gappy, 10, 40);
    expect(plan).toBeUndefined();
    expect(flaw).toMatch(/^legacy has the player idle for 2\.0 s from 14\.5 s/);
  });

  it("accepts the player acting every 1 s in the shots at full speed", () => {
    const slowed = [
      ...acts(13.5, 18, 1),
      hit(18.7),
      ...acts(19.4, 30, 0.7),
      event(19, "interrupted"),
    ];
    expect(fightTry(slowed, 10, 40).flaw).toBeUndefined();
  });

  it("counts the slow motion as film time: 0.8 s of it is 1.6 s on the film", () => {
    // Actions at 18.2 and 19: a 0.8 s gap inside the slowed cut (18.6 to 19.6).
    const slow = [
      ...acts(13.5, 18, 0.5),
      hit(18.7),
      ...acts(19.5, 30, 0.5),
      event(19, "interrupted"),
    ];
    expect(fightTry(slow, 10, 40).flaw).toMatch(
      /^montage has the player idle for 1\.6 s from 18\.7 s/,
    );
  });

  it("takes a later interrupt when the first one's shots have a gap", () => {
    const later = [
      ...acts(13.5, 20, 0.7),
      ...acts(24, 40, 0.7),
      event(19, "interrupted"),
      event(30, "interrupted"),
    ];
    expect(fightTry(later, 10, 50).plan?.legacy).toBeDefined();
    expect(fightTry(later, 10, 50).plan?.friends.from).toBe(33);
  });

  it("rejects a shot that covers the player's death", () => {
    const dies = [...events, { t: 20, kind: "death", skillId: "", onSelf: true }];
    expect(fightTry(dies, 10, 40).flaw).toMatch(/death at 20\.0 s/);
  });

  it("counts a slow cut at its slowed length", () => {
    expect(cutSeconds({ scene: "fight", from: 0, to: 1, speed: 0.5 })).toBe(2);
  });
});

describe("captions (#3811)", () => {
  it("sits in the lower third of the frame", () => {
    expect(captionBox(1080).y / 1080).toBeGreaterThan(0.8);
  });

  it("wraps at the limit and never splits a word", () => {
    expect(wrap("Earn the look. Never the advantage.", 22)).toEqual([
      "Earn the look. Never",
      "the advantage.",
    ]);
  });

  it("fits the longest caption in a 16:9 frame in its font, with a margin (#4830)", () => {
    const cinzel = fileURLToPath(new URL("fonts/Cinzel.ttf", import.meta.url));
    const box = captionBox(1080);
    /** @type {unknown} */
    const raw = JSON.parse(fs.readFileSync(new URL("captions.json", import.meta.url), "utf8"));
    const longest = /** @type {{ captions: { text: string }[] }} */ (raw);
    for (const { text } of longest.captions) {
      for (const line of wrap(text, box.maxChars)) {
        const ems = advances(cinzel, line).reduce((sum, w) => sum + w, 0);
        expect(ems * box.fontSize).toBeLessThanOrEqual(1920 * 0.9);
      }
    }
  });
});

describe("the captions of the cut (#4627)", () => {
  /** @type {unknown} */
  const raw = JSON.parse(fs.readFileSync(new URL("captions.json", import.meta.url), "utf8"));
  const file =
    /** @type {{ cold: string[], end: string[], captions: { scene: string, text: string }[] }} */ (
      raw
    );

  it("are keyed by exactly the shots the cut captions", () => {
    expect(file.captions.map(({ scene }) => scene)).toEqual(CAPTIONED);
  });

  it("open on black with the two lines, and end on the name and the address", () => {
    expect(file.cold).toEqual(["You have been summoned", "Pick up your weapon"]);
    expect(file.end).toEqual(["VibeWars", "enteee.github.io/VibeWars"]);
    expect(file.end).not.toContain("Free. Open. Fun.");
  });

  it("climb on the operator's words (#4830)", () => {
    expect(file.captions.find(({ scene }) => scene === "climb")?.text).toBe(
      "… and raise to the top",
    );
  });
});

describe("the music take's length (#4627)", () => {
  it("is decoded: the last time ffmpeg reached", () => {
    const log = "size=N/A time=00:00:12.50 bitrate=N/A\rsize=N/A time=00:01:04.32 bitrate=N/A\n";
    expect(decodedSeconds(log)).toBeCloseTo(64.32);
  });

  it("throws when nothing was decoded, rather than passing as NaN", () => {
    expect(() => decodedSeconds("Duration: N/A, start: 0.000000, bitrate: N/A")).toThrow();
    expect(() => decodedSeconds("")).toThrow();
  });

  it("must hold the part the cut plays and one bar more", () => {
    const part = { from: 20, length: 30 };
    expect(() => {
      checkTake("level 3", 51.6, part, 1.6);
    }).not.toThrow();
    expect(() => {
      checkTake("level 3", 51.5, part, 1.6);
    }).toThrow(/51\.5 s, the cut needs 51\.6 s/);
  });

  it("throws on a length that is not a number", () => {
    expect(() => {
      checkTake("level 0", Number.NaN, { from: 0, length: 1 }, 1.6);
    }).toThrow();
  });
});

describe("the song's start in a take (#4699)", () => {
  const takeStartedAt = 1_000_000;

  it("is the last switch, when it is to the song", () => {
    const switches = [
      { trackId: "menu", heardAtEpochMs: takeStartedAt + 300, cps: 0.5 },
      { trackId: SONG, heardAtEpochMs: takeStartedAt + 12_500, cps: 0.625 },
    ];
    expect(songStart(switches, takeStartedAt, SONG)).toEqual({ origin: 12.5, cps: 0.625 });
  });

  it("is unknown when the take ends on another track", () => {
    const switches = [
      { trackId: SONG, heardAtEpochMs: takeStartedAt + 12_500, cps: 0.625 },
      { trackId: "victory", heardAtEpochMs: takeStartedAt + 60_000, cps: 0.5 },
    ];
    expect(songStart(switches, takeStartedAt, SONG)).toBeUndefined();
    expect(songStart([], takeStartedAt, SONG)).toBeUndefined();
  });
});

describe("aligning the takes (#4699)", () => {
  const bar = 1.6;
  const step = 0.002;
  /**
   * A heartbeat envelope: a decaying pulse on each `HEARTBEAT` hit, the
   * first bar's downbeat at `downbeat` seconds, and fainter ones on
   * `leaks` (fractions of a bar), as a higher level's drums leak into
   * the band.
   *
   * @param {number} downbeat
   * @param {readonly number[]} leaks
   */
  const pulses = (downbeat, leaks = []) =>
    Array.from({ length: Math.round(20 / step) }, (_, i) => {
      const t = i * step - downbeat;
      /** @param {number} hit */
      const pulse = (hit) => Math.exp(-(((((t / bar - hit) % 1) + 1) % 1) * bar) / 0.08);
      return (
        HEARTBEAT.reduce((sum, hit) => sum + pulse(hit), 0) +
        leaks.reduce((sum, hit) => sum + 0.3 * pulse(hit), 0)
      );
    });

  it("finds how late one envelope is behind another, within half a bar", () => {
    expect(lagOf(pulses(0.3), pulses(0.42), step, bar)).toBeCloseTo(0.12, 3);
    expect(lagOf(pulses(0.3), pulses(0.2), step, bar)).toBeCloseTo(-0.1, 3);
  });

  it("finds the downbeat from the heartbeat's shape, not its nearest hit", () => {
    expect(downbeatOf(pulses(0.25), step, bar)).toBeCloseTo(0.25, 3);
    expect(downbeatOf(pulses(-0.7), step, bar)).toBeCloseTo(-0.7, 3);
  });

  it("puts every take on the first one's downbeat, whatever its levels add", () => {
    const drums = [0.125, 0.375, 0.875];
    const { shifts, worst } = alignTakes(
      [pulses(0.1), pulses(-0.05, drums), pulses(0.3, drums)],
      step,
      bar,
    );
    expect(shifts[0]).toBeCloseTo(0.1, 3);
    expect(shifts[1]).toBeCloseTo(-0.05, 3);
    expect(shifts[2]).toBeCloseTo(0.3, 3);
    expect(worst).toBeLessThanOrEqual(ALIGN_SECONDS);
  });

  it("says how far a take that dropped audio disagrees with itself", () => {
    const whole = pulses(0.2);
    // 60 ms lost halfway: the second half is that much early.
    const dropped = [...whole.slice(0, 5000), ...whole.slice(5030), ...whole.slice(0, 30)];
    expect(alignTakes([pulses(0), whole], step, bar).worst).toBeLessThanOrEqual(ALIGN_SECONDS);
    expect(alignTakes([pulses(0), dropped], step, bar).worst).toBeCloseTo(0.06, 2);
  });
});

describe("musicPlan (#4699)", () => {
  const bar = 1.6;
  const shots = [
    { scene: "cold", at: 0 },
    { scene: "build", at: 5 },
    { scene: "team", at: 10 },
    { scene: "rush", at: 14 },
    { scene: "legacy", at: 18.5 },
    { scene: "montage", at: 21.5 },
    { scene: "friends", at: 36 },
    { scene: "climb", at: 40 },
    { scene: "end", at: 45 },
  ];
  const plan = musicPlan(shots, bar, 55);

  it("follows the shots' levels: quiet, building, full, quiet on the end card", () => {
    expect(plan.map((s) => s.level)).toEqual([0, 1, 2, 3, 0]);
  });

  it("switches on the first bar start at or after each cut", () => {
    expect(plan.map((s) => s.atS)).toEqual([0, 4 * bar, 9 * bar, 12 * bar, 29 * bar]);
    for (const [i, s] of plan.entries()) {
      expect(s.atS).toBeGreaterThanOrEqual([0, 5, 14, 18.5, 45][i] ?? 0);
      expect(s.atS / bar).toBeCloseTo(Math.round(s.atS / bar), 9);
    }
  });

  it("merges equal neighbours", () => {
    expect(plan.filter((s) => s.level === 3)).toHaveLength(1);
    expect(plan.filter((s) => s.level === 1)).toHaveLength(1);
  });

  it("keeps a cut on a downbeat there", () => {
    expect(
      musicPlan(
        [
          { scene: "cold", at: 0 },
          { scene: "build", at: 3.2 },
        ],
        bar,
        10,
      ),
    ).toEqual([
      { atS: 0, level: 0, scene: "cold" },
      { atS: 3.2, level: 1, scene: "build" },
    ]);
  });

  it("lets the later shot win when two switch on one bar", () => {
    const short = [
      { scene: "cold", at: 0 },
      { scene: "team", at: 3.3 },
      { scene: "rush", at: 4.5 },
    ];
    expect(musicPlan(short, bar, 10)).toEqual([
      { atS: 0, level: 0, scene: "cold" },
      { atS: 3 * bar, level: 2, scene: "rush" },
    ]);
  });

  it("drops a switch past the end, and refuses an unknown shot", () => {
    expect(
      musicPlan(
        [
          { scene: "cold", at: 0 },
          { scene: "end", at: 9.9 },
        ],
        bar,
        10,
      ),
    ).toEqual([{ atS: 0, level: 0, scene: "cold" }]);
    expect(() => musicPlan([{ scene: "outro", at: 0 }], bar, 10)).toThrow(/outro/);
  });
});

describe("musicParts (#4699)", () => {
  const switches = [
    { atS: 0, level: 0, scene: "cold" },
    { atS: 6.4, level: 1, scene: "build" },
    { atS: 16, level: 3, scene: "legacy" },
  ];
  const takes = { 0: { origin: 10 }, 1: { origin: 11.2 }, 3: { origin: 9.5 } };
  const cut = { length: 30, beat: 0.4, lead: 1.6 };
  const parts = musicParts(switches, takes, cut);
  const bar = 1.6;

  it("comes in two bars before the build switch and a beat before the others, full on the downbeat", () => {
    expect(parts.map((p) => p.level)).toEqual([0, 1, 3]);
    expect(parts.map((p) => p.fade)).toEqual([0, 2 * bar, 0.4]);
    expect(parts[1]?.from).toBeCloseTo(11.2 + 1.6 + 6.4 - 2 * bar);
    expect(parts[1]?.length).toBeCloseTo(16 - (6.4 - 2 * bar));
    expect(parts[2]?.from).toBeCloseTo(9.5 + 1.6 + 16 - 0.4);
  });

  it("cuts a fade short to what fits after the previous switch", () => {
    const early = [
      { atS: 0, level: 0, scene: "cold" },
      { atS: 2, level: 1, scene: "build" },
    ];
    const [, second] = musicParts(early, takes, cut);
    expect(second?.fade).toBeCloseTo(2);
    expect(second?.from).toBeCloseTo(11.2 + 1.6);
  });

  it("keeps the song's position across the takes", () => {
    // Timeline t is song time lead + t: each part's take time less its origin.
    let at = 0;
    for (const [i, part] of parts.entries()) {
      const origin = [10, 11.2, 9.5][i] ?? 0;
      expect(part.from - origin - cut.lead).toBeCloseTo(at);
      at += part.length - (parts[i + 1]?.fade ?? 0);
    }
  });

  it("fills the cut once each crossfade has overlapped its fade", () => {
    const sum = parts.reduce((total, p) => total + p.length - p.fade, 0);
    expect(sum).toBeCloseTo(cut.length);
  });

  it("refuses a level with no take", () => {
    expect(() => musicParts(switches, { 0: { origin: 0 } }, cut)).toThrow(/level 1/);
  });
});

describe("slow motion is interpolated (#4743)", () => {
  it("interpolates a slowed cut and blends a normal one", () => {
    const slow = cutVideoFilter({ scene: "montage", from: 0, to: 1, speed: 0.5 }, 1920, 1080);
    const normal = cutVideoFilter({ scene: "montage", from: 0, to: 1, speed: 1 }, 1920, 1080);
    expect(slow).toContain("minterpolate=fps=30");
    expect(slow).not.toContain("framerate=");
    // Padded before and cut after, so the slowed cut is exactly its 2 s on the timeline.
    expect(slow).toContain("tpad=stop_mode=clone:stop_duration=0.1,minterpolate");
    expect(slow).toMatch(/,trim=duration=2$/);
    expect(normal).toContain("framerate=fps=30");
    expect(normal).not.toContain("minterpolate");
  });

  it("keeps zoom, scale, re-time and fade in front of the rate", () => {
    expect(
      cutVideoFilter({ scene: "x", from: 0, to: 1, speed: 1, zoom: 2, fadeIn: 0.5 }, 1920, 1080),
    ).toBe("crop=iw/2:ih/2,scale=1920:1080,setpts=1*PTS,framerate=fps=30,fade=t=in:d=0.5");
  });

  it("interpolates exactly the slowed cuts of the fight", () => {
    const plan = fightPlan([...acts(13.5, 30, 0.7), event(19, "interrupted")], 10, 40);
    const cuts = plan === undefined ? [] : [plan.rush, plan.legacy, ...plan.fight, plan.friends];
    expect(cuts.length).toBeGreaterThan(0);
    for (const cut of cuts) {
      const filter = cutVideoFilter(cut, 1920, 1080);
      expect(filter.includes("minterpolate")).toBe(cut.speed < 1);
      // Fewer captured images a second than frames: the case it exists for.
      if (cut.speed < 1) {
        expect(CAPTURE_FPS * cut.speed).toBeLessThan(FPS);
      }
    }
    expect(cuts.some((cut) => cut.speed < 1)).toBe(true);
  });
});
