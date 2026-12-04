import fs from "node:fs";
import { describe, expect, it } from "vitest";

import {
  CAPTIONED,
  MUSIC_FADE,
  beatGrid,
  captionBox,
  checkTake,
  cutSeconds,
  decodedSeconds,
  LEGACY_SECONDS,
  RUSH_MIN_SECONDS,
  RUSH_SECONDS,
  fightClash,
  fightPlan,
  musicOffset,
  musicPlan,
  musicSettled,
  portraitX,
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

describe("beats (#3811)", () => {
  const onsets = [0.2, 0.7, 1.2, 1.7, 2.2, 2.7];

  it("finds a half-second beat", () => {
    expect(beatGrid(onsets)).toEqual({ period: 0.5, phase: 0.2 });
  });

  it("folds a half-time pulse into the beat", () => {
    expect(beatGrid([0, 1.2, 2.4, 3.6, 4.8])?.period).toBeCloseTo(0.6);
  });

  it("needs a few onsets", () => {
    expect(beatGrid([0, 1])).toBeUndefined();
  });

  it("puts a beat on the frame the music must hit", () => {
    const grid = { period: 0.5, phase: 0.2 };
    const offset = musicOffset(grid, 14.1, 0);
    expect(offset).toBeGreaterThanOrEqual(0);
    // The beat at music time `offset + 14.1` is on the grid.
    expect(((offset + 14.1 - grid.phase) / grid.period) % 1).toBeCloseTo(0, 5);
  });
});

describe("the music slice (#3983)", () => {
  it("contains no switch: it starts after the last one has faded in, still on the beat", () => {
    const takeStartedAt = 1_000_000;
    // The menu's track, then the match's, 20 s into the take at 72 BPM.
    const switches = [
      { heardAtEpochMs: takeStartedAt + 300, cps: 0.5 },
      { heardAtEpochMs: takeStartedAt + 20_000, cps: 0.3 },
    ];
    const settled = musicSettled(switches, takeStartedAt);
    const grid = { period: 0.8333, phase: 20.1 };
    const offset = musicOffset(grid, 14.1, settled);
    for (const { heardAtEpochMs, cps } of switches) {
      // A switch sounds from its fade-out, a cycle before it lands, to a cycle after.
      const heard = (heardAtEpochMs - takeStartedAt) / 1000;
      expect(heard + 1 / cps).toBeLessThanOrEqual(offset);
    }
    expect(offset - settled).toBeLessThan(grid.period);
    expect(((offset + 14.1 - grid.phase) / grid.period) % 1).toBeCloseTo(0, 5);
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

  it("must hold the part the cut plays and one beat more", () => {
    const part = { from: 20, length: 30 };
    expect(() => {
      checkTake("battle", 50.5, part, 0.5);
    }).not.toThrow();
    expect(() => {
      checkTake("battle", 50.4, part, 0.5);
    }).toThrow(/50\.4 s, the cut needs 50\.5 s/);
  });

  it("throws on a length that is not a number", () => {
    expect(() => {
      checkTake("battle", Number.NaN, { from: 0, length: 1 }, 0.5);
    }).toThrow();
  });
});

describe("musicPlan (#4627)", () => {
  const grid = { period: 0.44, phase: 0.1 };
  const cut = { length: 48, legacy: 18.5 };
  const plan = musicPlan(cut, { settled: 3 }, { settled: 20, grid });
  const half = MUSIC_FADE / 2;

  it("plays the menu's take, calm, from its settled point into the crossfade", () => {
    expect(plan.calm).toEqual({ from: 3, length: cut.legacy + half });
  });

  it("puts a battle beat on the legacy cut's frame", () => {
    // The battle part enters at `legacy - half`: the legacy frame is `half` into it.
    const beats = (plan.battle.from + half - grid.phase) / grid.period;
    expect(beats - Math.round(beats)).toBeCloseTo(0);
  });

  it("starts the battle part after its take's last switch", () => {
    expect(plan.battle.from).toBeGreaterThanOrEqual(20);
    expect(plan.battle.from).toBeLessThan(20 + grid.period);
  });

  it("fills the cut once the crossfade overlaps the two parts", () => {
    expect(plan.calm.length + plan.battle.length - MUSIC_FADE).toBeCloseTo(cut.length);
  });
});
