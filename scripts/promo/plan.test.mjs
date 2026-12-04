import fs from "node:fs";
import { describe, expect, it } from "vitest";

import {
  ALIGN_SECONDS,
  CAPTIONED,
  SONG,
  beatOffset,
  captionBox,
  checkTake,
  cutSeconds,
  decodedSeconds,
  LEGACY_SECONDS,
  RUSH_MIN_SECONDS,
  RUSH_SECONDS,
  fightClash,
  fightPlan,
  musicParts,
  musicPlan,
  portraitX,
  songStart,
  takesAligned,
  wrap,
} from "./plan.mjs";

/**
 * @param {number} t
 * @param {string} kind
 */
const event = (t, kind) => ({ t, kind, skillId: "" });

/**
 * @param {number} t
 * @param {number | null} range
 */
const hit = (t, range) => ({ t, kind: "damage", skillId: "", range });

describe("fightPlan (#4627)", () => {
  const events = [hit(12, 900), hit(13.5, 380), event(19, "interrupted")];

  it("runs from the first move and lands on the first clash near the player", () => {
    const plan = fightPlan(events, 10, 40);
    expect(plan?.rush).toMatchObject({ from: 10, to: 13.5 });
    expect(plan?.legacy).toMatchObject({ from: 13.5, to: 13.5 + LEGACY_SECONDS });
  });

  it("keeps the run at its longest, ending on the clash", () => {
    expect(fightPlan(events, 2, 40)?.rush).toMatchObject({ from: 13.5 - RUSH_SECONDS, to: 13.5 });
  });

  it("runs at least RUSH_MIN_SECONDS: a clash at the first move is no run", () => {
    const plan = fightPlan([hit(10.5, 100), ...events], 10, 40);
    expect(plan?.rush).toMatchObject({ from: 10, to: 13.5 });
    expect(RUSH_MIN_SECONDS).toBeGreaterThan(0.5);
  });

  it("finds the clash before its interrupt has come", () => {
    expect(fightClash(events.slice(0, 2), 10)).toMatchObject({ t: 13.5 });
    expect(fightPlan(events.slice(0, 2), 10, 40)).toBeUndefined();
  });

  it("slows the interrupt after the clash, then goes on with the battle", () => {
    const plan = fightPlan(events, 10, 40);
    expect(plan?.fight.map((cut) => cut.speed)).toEqual([1, 0.5, 1]);
    expect(plan?.fight.reduce((sum, cut) => sum + cutSeconds(cut), 0)).toBeCloseTo(6);
    expect(plan?.friends).toMatchObject({ from: 22, to: 26 });
  });

  it("fails with no damage near the player, so the take is shot again", () => {
    expect(
      fightPlan([hit(12, 900), hit(13, null), event(19, "interrupted")], 10, 40),
    ).toBeUndefined();
  });

  it("fails with no interrupt clear of the clash's shot", () => {
    expect(fightPlan([hit(13.5, 300), event(17, "interrupted")], 10, 40)).toBeUndefined();
  });

  it("fails when the video ends too soon after the interrupt", () => {
    expect(fightPlan(events, 10, 25)).toBeUndefined();
  });

  it("counts a slow cut at its slowed length", () => {
    expect(cutSeconds({ scene: "fight", from: 0, to: 1, speed: 0.5 })).toBe(2);
  });
});

describe("portrait crop (#4627)", () => {
  it("centres on the focus and clamps to the frame", () => {
    expect(portraitX(0.33)).toBe("'max(0,min(iw-ow,iw*0.33-ow/2))'");
  });
});

describe("captions (#3811)", () => {
  it("sits lower and wider on 16:9 than on 9:16", () => {
    const wide = captionBox(1920, 1080);
    const tall = captionBox(1080, 1920);
    expect(wide.y / 1080).toBeGreaterThan(tall.y / 1920);
    expect(wide.maxChars).toBeGreaterThan(tall.maxChars);
  });

  it("wraps at the limit and never splits a word", () => {
    expect(wrap("Earn the look. Never the advantage.", 22)).toEqual([
      "Earn the look. Never",
      "the advantage.",
    ]);
  });

  it("fits the longest caption in a 9:16 frame at 0.6 em a glyph", () => {
    const box = captionBox(1080, 1920);
    /** @type {unknown} */
    const raw = JSON.parse(fs.readFileSync(new URL("captions.json", import.meta.url), "utf8"));
    const longest = /** @type {{ captions: { text: string }[] }} */ (raw);
    for (const { text } of longest.captions) {
      for (const line of wrap(text, box.maxChars)) {
        expect(line.length * 0.6 * box.fontSize).toBeLessThanOrEqual(1080);
      }
    }
  });
});

describe("the captions of the cut (#4627)", () => {
  /** @type {unknown} */
  const raw = JSON.parse(fs.readFileSync(new URL("captions.json", import.meta.url), "utf8"));
  const file = /** @type {{ cold: string[], end: string[], captions: { scene: string }[] }} */ (
    raw
  );

  it("are keyed by exactly the shots the cut captions", () => {
    expect(file.captions.map(({ scene }) => scene)).toEqual(CAPTIONED);
  });

  it("open on black with the two lines, and end on the name and the address", () => {
    expect(file.cold).toEqual(["You have been summoned", "Pick up your weapons"]);
    expect(file.end).toEqual(["VibeWars", "enteee.github.io/VibeWars"]);
    expect(file.end).not.toContain("Free. Open. Fun.");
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
  const beat = 0.4;
  /** @param {number} origin @param {number} off */
  const onBeats = (origin, off) => Array.from({ length: 40 }, (_, k) => origin + off + k * 0.2);

  it("measures how far the onsets sit off the grid from the song's start", () => {
    expect(beatOffset(onBeats(12.5, 0.012), 12.5, beat)).toBeCloseTo(0.012, 6);
    expect(beatOffset(onBeats(12.5, -0.03), 12.5, beat)).toBeCloseTo(-0.03, 6);
  });

  it("averages onsets quantised to the analysis hop to a finer offset", () => {
    const onsets = [0.0, 0.02, 0.0, 0.02].map((off, k) => 3 + off + k * 0.4);
    expect(beatOffset(onsets, 3, beat)).toBeCloseTo(0.01, 3);
  });

  it("ignores onsets before the song and needs a few after it", () => {
    expect(beatOffset([1.03, 1.47, 3, 3.4, 3.8, 4.2], 3, beat)).toBeCloseTo(0, 6);
    expect(beatOffset([3, 3.4, 3.8], 3, beat)).toBeUndefined();
  });

  it("accepts takes within ALIGN_SECONDS of each other, across the grid's wrap", () => {
    expect(takesAligned([0.01, -0.005, 0.012], beat)).toBe(true);
    expect(takesAligned([0.048, -0.048], beat)).toBe(true);
    expect(takesAligned([0, ALIGN_SECONDS + 0.005], beat)).toBe(false);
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
      { atS: 0, level: 0 },
      { atS: 3.2, level: 1 },
    ]);
  });

  it("lets the later shot win when two switch on one bar", () => {
    const short = [
      { scene: "cold", at: 0 },
      { scene: "team", at: 3.3 },
      { scene: "rush", at: 4.5 },
    ];
    expect(musicPlan(short, bar, 10)).toEqual([
      { atS: 0, level: 0 },
      { atS: 3 * bar, level: 2 },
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
    ).toEqual([{ atS: 0, level: 0 }]);
    expect(() => musicPlan([{ scene: "outro", at: 0 }], bar, 10)).toThrow(/outro/);
  });
});

describe("musicParts (#4699)", () => {
  const switches = [
    { atS: 0, level: 0 },
    { atS: 6.4, level: 1 },
    { atS: 16, level: 3 },
  ];
  const takes = { 0: { origin: 10 }, 1: { origin: 11.2 }, 3: { origin: 9.5 } };
  const cut = { length: 30, beat: 0.4, lead: 1.6 };
  const parts = musicParts(switches, takes, cut);

  it("comes in a beat before each switch, so it is full on the downbeat", () => {
    expect(parts.map((p) => p.level)).toEqual([0, 1, 3]);
    expect(parts[1]?.from).toBeCloseTo(11.2 + 1.6 + 6.4 - 0.4);
  });

  it("keeps the song's position across the takes", () => {
    // Timeline t is song time lead + t: each part's take time less its origin.
    let at = 0;
    for (const [i, part] of parts.entries()) {
      const origin = [10, 11.2, 9.5][i] ?? 0;
      expect(part.from - origin - cut.lead).toBeCloseTo(at);
      at += part.length - cut.beat;
    }
  });

  it("fills the cut once each crossfade overlaps a beat", () => {
    const sum = parts.reduce((total, p) => total + p.length, 0);
    expect(sum - (parts.length - 1) * cut.beat).toBeCloseTo(cut.length);
  });

  it("refuses a level with no take", () => {
    expect(() => musicParts(switches, { 0: { origin: 0 } }, cut)).toThrow(/level 1/);
  });
});
