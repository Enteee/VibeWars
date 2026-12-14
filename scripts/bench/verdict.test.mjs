import { describe, expect, it } from "vitest";

import { CHARACTER_CEILINGS, MAP_CEILINGS } from "./ceilings.mjs";
import {
  EXIT_TOO_NOISY,
  characterVerdict,
  costVerdict,
  exitCode,
  fitsRetry,
  flatBaseline,
  judgeWithRemeasures,
  medianOnP95Breach,
  mapFailures,
  settled,
  shardOf,
  verdict,
  withP95Ratio,
} from "./verdict.mjs";

/**
 * Maps in a row, each bracketed by the windows either side of it.
 * @param {number[]} windows
 * @param {number[]} p50s
 */
const bracketed = (windows, p50s) =>
  p50s.map((p50, i) => ({
    mapId: `m${String(i)}`,
    p50,
    p95: p50,
    before: windows[i] ?? NaN,
    after: windows[i + 1] ?? NaN,
  }));
/** @param {number[]} p50s */
const maps = (...p50s) => bracketed([100, 100], p50s);

describe("verdict", () => {
  it("calls noisy the bracket that straddles a drop, and judges the others against their own mean", () => {
    const result = verdict({
      maps: bracketed([81.4, 79.3, 62.1, 62.9], [100, 100, 100]),
      maxRatio: 3,
      maxSpread: 0.2,
    });
    expect(result[0]?.base).toBeCloseTo(80.35);
    expect(result[2]?.base).toBeCloseTo(62.5);
    expect(result[0]?.noisy).toBeUndefined();
    expect(result[1]?.noisy).toMatch(/unstable around m1 .*spread 24 % > 20 %/);
    expect(result[2]?.noisy).toBeUndefined();
    expect(result.flatMap((r) => r.failures)).toEqual([]);
  });

  it("passes a drift whose every step is under the threshold", () => {
    const result = verdict({
      maps: bracketed([80, 75, 70, 66], [100, 100, 100]),
      maxRatio: 3,
      maxSpread: 0.2,
    });
    expect(
      result.flatMap((r) => [...r.failures, ...(r.noisy === undefined ? [] : [r.noisy])]),
    ).toEqual([]);
  });

  it("fails a map at 3.01× its bracket and passes it at 2.99×", () => {
    const run = (/** @type {number} */ p50) =>
      verdict({ maps: maps(p50), maxRatio: 3, maxSpread: 0.2 });
    expect(run(301)[0]?.failures[0]).toMatch(/3\.01×/);
    expect(run(299)[0]?.failures).toEqual([]);
  });

  it("judges a single map against its one bracket", () => {
    const [only] = verdict({
      maps: bracketed([60, 80], [140]),
      maxRatio: undefined,
      maxSpread: 0.3,
    });
    expect(only?.base).toBe(70);
    expect(only?.ratio).toBe(2);
    expect(only?.failures).toEqual([]);
  });

  it("fails a map's p95 at 3.01× its bracket and passes it at 2.99× (#5205)", () => {
    const run = (/** @type {number} */ p95, maxP95Ratio = 3) =>
      verdict({
        maps: [{ mapId: "m0", p50: 100, p95, before: 100, after: 100 }],
        maxRatio: 10,
        maxP95Ratio,
        maxSpread: 0.2,
      })[0];
    expect(run(301)?.failures).toEqual([expect.stringMatching(/p95 is 3\.01× the calibration's/)]);
    expect(run(299)?.failures).toEqual([]);
    expect(run(299)?.p95Ratio).toBeCloseTo(2.99);
  });

  it("does not gate the p95 without BENCH_MAX_P95_RATIO", () => {
    const [only] = verdict({
      maps: [{ mapId: "m0", p50: 100, p95: 9000, before: 100, after: 100 }],
      maxRatio: 3,
      maxP95Ratio: undefined,
      maxSpread: 0.2,
    });
    expect(only?.failures).toEqual([]);
  });

  it("reports a breach on a stable bracket without calling it noise", () => {
    const [only] = verdict({ maps: maps(400), maxRatio: 3, maxSpread: 0.2 });
    expect(only?.failures).toHaveLength(1);
    expect(only?.noisy).toBeUndefined();
  });
});

describe("exitCode", () => {
  const gated = { unsettled: false, reportOnly: false };

  it("fails report-only only when the warm-up never settled", () => {
    const only = { breach: true, noisy: true, reportOnly: true };
    expect(exitCode({ ...only, unsettled: false })).toBe(0);
    expect(exitCode({ ...only, unsettled: true })).toBe(EXIT_TOO_NOISY);
  });

  it("exits 0 clean, 1 on a breach, 75 on noise alone", () => {
    expect(exitCode({ ...gated, breach: false, noisy: false })).toBe(0);
    expect(exitCode({ ...gated, breach: true, noisy: false })).toBe(1);
    expect(exitCode({ ...gated, breach: false, noisy: true })).toBe(EXIT_TOO_NOISY);
    expect(EXIT_TOO_NOISY).toBe(75);
  });

  it("lets a breach win over noise", () => {
    expect(exitCode({ ...gated, breach: true, noisy: true })).toBe(1);
  });
});

describe("ceilings", () => {
  const ceilings = [{ mapId: "m0", ratio: 4, issue: 3254 }];
  /** @param {number} p50 */
  const run = (p50) => verdict({ maps: maps(p50), maxRatio: 3, maxSpread: 0.2, ceilings })[0];

  it("gates a listed map at its ceiling", () => {
    expect(run(390)?.failures).toEqual([]);
    expect(run(401)?.failures[0]).toMatch(/4\.01× .*over 4× \(ceiling, #3254\)/);
  });

  it("fails a listed map at or under the default / 1.25 as stale (#3255)", () => {
    expect(run(240)?.failures[0]).toMatch(
      /m0 is under 2\.40× \(3× \/ 1\.25\): delete its BENCH_CEILINGS entry \(#3254\)/,
    );
  });

  it("keeps a listed map just under the default, within runner noise (#3255)", () => {
    expect(run(241)?.failures).toEqual([]);
    expect(run(290)?.failures).toEqual([]);
  });

  it("leaves other maps at the default", () => {
    const [other] = verdict({
      maps: [{ mapId: "m1", p50: 350, p95: 350, before: 100, after: 100 }],
      maxRatio: 3,
      maxSpread: 0.2,
      ceilings,
    });
    expect(other?.failures[0]).toMatch(/over 3×/);
  });
});

describe("settled", () => {
  const rule = { minMs: 20_000, tol: 0.05 };
  /** @param {number} n */
  const every = (n, step = 2500) => Array.from({ length: n }, (_, i) => (i + 1) * step);

  it("does not settle on the slow plateau before the minimum time", () => {
    expect(settled([81, 79, 62, 63], every(4), rule)).toBeUndefined();
  });

  it("settles on the first agreeing pair after the minimum time", () => {
    const windows = [81, 79, 62, 63, 60, 60, 60, 60, 60, 60];
    expect(settled(windows, every(10), rule)).toBe(8);
  });

  it("settles a flat run at the first window past the minimum", () => {
    expect(settled(Array(10).fill(60), every(10), rule)).toBe(8);
  });

  it("never settles on a steady fall", () => {
    expect(settled([72, 60, 50, 42, 35, 30, 25, 21, 18, 15], every(10), rule)).toBeUndefined();
  });
});

describe("shardOf", () => {
  const list = ["a", "b", "c", "d", "e", "f", "g"];
  const flat = () => 1;
  // Twenty maps, two of them env2-judged: today's CI list in shape (#5097).
  const maps = Array.from({ length: 20 }, (_, i) => `map-${String(i).padStart(2, "0")}`);
  const env2 = new Set(["map-07", "map-08"]);
  const weightOf = (/** @type {string} */ id) => (env2.has(id) ? 4 : 1);
  const shards = (/** @type {number} */ n) =>
    Array.from({ length: n }, (_, i) => shardOf(maps, `${String(i + 1)}/${String(n)}`, weightOf));

  it("is the whole list without a spec", () => {
    expect(shardOf(list, undefined, flat)).toEqual(list);
    expect(shardOf(list, "", flat)).toEqual(list);
  });

  it("puts every map in exactly one shard, in list order", () => {
    const all = shards(13).flat();
    expect([...all].sort()).toEqual(maps);
    for (const shard of shards(13)) {
      expect(shard).toEqual(maps.filter((id) => shard.includes(id)));
    }
  });

  it("never puts two env2 maps on one shard while another shard has none", () => {
    for (const shard of shards(13)) {
      expect(shard.filter((id) => env2.has(id)).length).toBeLessThanOrEqual(1);
    }
    // An env2 map shares its shard with no other map while legacy maps are spread one or two a shard.
    expect(shards(13).find((shard) => shard.includes("map-07"))).toEqual(["map-07"]);
  });

  it("keeps shard weights within the heaviest single weight of each other", () => {
    for (const n of [3, 5, 13]) {
      const loads = shards(n).map((shard) => shard.reduce((sum, id) => sum + weightOf(id), 0));
      expect(Math.max(...loads) - Math.min(...loads)).toBeLessThanOrEqual(4);
    }
  });

  it("is the same split each time", () => {
    expect(shards(13)).toEqual(shards(13));
  });

  it("throws on a bad spec, and never reads it as 1/1", () => {
    for (const bad of ["0/3", "4/3", "1", "a/b", "1/0", "1/3/2", "-1/3"]) {
      expect(() => shardOf(list, bad, flat)).toThrow(/BENCH_SHARD/);
    }
  });

  it("throws on a shard with no map", () => {
    expect(() => shardOf(["a", "b"], "3/3", flat)).toThrow(/no map/);
  });
});

describe("flatBaseline (#4879)", () => {
  it("is the median of two samples that agree", () => {
    expect(flatBaseline([100, 110], 0.2)).toEqual({ p50: 105 });
  });

  it("outvotes an outlier once the re-measures agree", () => {
    const base = flatBaseline([70, 130, 128, 126], 0.2);
    expect(base).toEqual({ p50: 127 });
    // sunken-bastion's 187.8 ms reads 1.48, not 2.69.
    expect(187.8 / ("p50" in base ? base.p50 : NaN)).toBeCloseTo(1.48, 2);
  });

  it("is noisy when the last two never agree", () => {
    expect(flatBaseline([70, 130, 90, 140], 0.2)).toEqual({ noisy: true });
  });

  it("needs two samples", () => {
    expect(() => flatBaseline([100], 0.2)).toThrow();
  });
});

describe("characterVerdict (#4917, #5182)", () => {
  /** @type {import("./verdict.mjs").CharacterNumbers} */
  const baseline = {
    textureBytes: 1000,
    perLookMs: 10,
    perLookMs2: 10,
    maxStepMs: 3,
    stepBoundMs: 4,
    frameP50: 16.7,
    textureSwitches: 2,
  };
  const ceilings = CHARACTER_CEILINGS;

  it("fires on nothing while there is no new pipeline to judge", () => {
    expect(characterVerdict({ baseline, current: undefined, ceilings })).toEqual([]);
  });

  it("passes a roster at the reference, and at every limit", () => {
    expect(characterVerdict({ baseline, current: baseline, ceilings })).toEqual([]);
    const edge = {
      ...baseline,
      textureBytes: 1000 * ceilings.memory,
      perLookMs: 10 * ceilings.bake,
      perLookMs2: 10 * ceilings.lookBake,
      frameP50: 16.7 * (1 + ceilings.noiseBand),
      maxStepMs: 3 * ceilings.step,
    };
    expect(characterVerdict({ baseline, current: edge, ceilings })).toEqual([]);
  });

  it("fails each axis on its own, just over its limit", () => {
    /** @param {Partial<typeof baseline>} change */
    const fails = (change) =>
      characterVerdict({ baseline, current: { ...baseline, ...change }, ceilings });
    const over = 1.01;
    expect(fails({ frameP50: 16.7 * (1 + ceilings.noiseBand) * over })).toHaveLength(1);
    expect(fails({ textureSwitches: 3 })).toHaveLength(1);
    expect(fails({ textureBytes: 1000 * ceilings.memory * over })).toHaveLength(1);
    expect(fails({ perLookMs: 10 * ceilings.bake * over, perLookMs2: 10 })).toHaveLength(1);
    expect(fails({ perLookMs2: 10 * ceilings.lookBake * over })).toHaveLength(1);
    expect(fails({ maxStepMs: 3 * ceilings.step * over })).toHaveLength(1);
    expect(
      fails({ frameP50: 16.7 * (1 + ceilings.noiseBand) * over, textureSwitches: 3 }),
    ).toHaveLength(2);
  });

  it("judges a step only when both rosters timed one (#5182)", () => {
    const slow = { ...baseline, maxStepMs: 100 };
    expect(
      characterVerdict({ baseline: { ...baseline, maxStepMs: null }, current: slow, ceilings }),
    ).toEqual([]);
    expect(
      characterVerdict({ baseline, current: { ...baseline, maxStepMs: null }, ceilings }),
    ).toEqual([]);
    expect(characterVerdict({ baseline, current: slow, ceilings })).toHaveLength(1);
  });

  it("judges a definition's look only when both rosters have one (#5067)", () => {
    const slow = { ...baseline, perLookMs2: 100 };
    expect(
      characterVerdict({
        baseline: { ...baseline, perLookMs2: null },
        current: slow,
        ceilings,
      }),
    ).toEqual([]);
    expect(characterVerdict({ baseline, current: slow, ceilings })).toHaveLength(1);
  });
});

describe("costVerdict (#4932, #5205)", () => {
  const SCREEN = 100;
  /** Textures at the ceiling, in bytes. */
  const CEILING = SCREEN * MAP_CEILINGS.screens;
  const run = {
    mapId: "jungle-ruins",
    textureBytes: 100,
    loadFrameMs: 0,
    loadFrameP95Ms: 0,
  };
  /** @type {(drawn: typeof run) => ReturnType<typeof costVerdict>} */
  const judge = (drawn) => costVerdict({ run: drawn, ceilings: MAP_CEILINGS, screenBytes: SCREEN });

  it("passes a map at its screens of memory and load-frame ceilings", () => {
    const edge = { ...run, textureBytes: CEILING, loadFrameMs: 100, loadFrameP95Ms: 50 };
    expect(judge(edge)).toEqual({ failures: [], stalls: [] });
  });

  it("fails on memory, on load frames over their p95 ceiling, and on one stall", () => {
    expect(judge({ ...run, textureBytes: CEILING + 1 }).failures).toEqual([
      expect.stringContaining("textures"),
    ]);
    expect(judge({ ...run, loadFrameP95Ms: 51, loadFrameMs: 51 }).failures).toEqual([
      expect.stringContaining("at p95"),
    ]);
    expect(judge({ ...run, loadFrameMs: 101 }).stalls).toEqual([
      expect.stringContaining("a load frame"),
    ]);
  });

  it("keeps a lone stall apart from failures, so a re-measure can confirm it (#5084)", () => {
    const verdict = judge({ ...run, loadFrameMs: 112 });
    expect(verdict.failures).toEqual([]);
    expect(verdict.stalls).toHaveLength(1);
    expect(judge({ ...run, loadFrameMs: 112, loadFrameP95Ms: 51 }).failures).toHaveLength(1);
  });
});

describe("fitsRetry (#5097)", () => {
  const MIN = 60_000;

  it("retries only when the run so far plus the round's measured cost ends by the deadline", () => {
    // Shard 7 in run 48665818298: 16.7 min in, a 2 min round fits 19 but not 17.5.
    expect(fitsRetry(16.7 * MIN, 2 * MIN, 19 * MIN)).toBe(true);
    expect(fitsRetry(17.5 * MIN, 2 * MIN, 19 * MIN)).toBe(false);
    expect(fitsRetry(17 * MIN, 2 * MIN, 19 * MIN)).toBe(true);
    expect(fitsRetry(16.7 * MIN, 2 * MIN, 17.5 * MIN)).toBe(false);
  });
});

describe("judgeWithRemeasures", () => {
  /** @type {(results: { failures: string[], noisy: string[] }[]) => { judge: (attempt: number) => Promise<{ failures: string[], noisy: string[] }>, attempts: number[] }} */
  const sequence = (results) => {
    /** @type {number[]} */
    const attempts = [];
    return {
      attempts,
      judge: (attempt) => {
        attempts.push(attempt);
        return Promise.resolve(results[attempt - 1] ?? { failures: [], noisy: ["x"] });
      },
    };
  };
  const noisy = { failures: [], noisy: ["x"] };
  const clean = { failures: [], noisy: [] };

  it("passes once a noisy attempt is followed by a clean one", async () => {
    const { judge, attempts } = sequence([noisy, noisy, clean]);
    expect(await judgeWithRemeasures(judge, 2)).toEqual(clean);
    expect(attempts).toEqual([1, 2, 3]);
  });

  it("stays noisy when the noise persists after the re-measures", async () => {
    const { judge, attempts } = sequence([noisy, noisy, noisy, clean]);
    expect(await judgeWithRemeasures(judge, 2)).toEqual(noisy);
    expect(attempts).toEqual([1, 2, 3]);
  });

  it("never retries a failure, noisy or not", async () => {
    const failing = { failures: ["over"], noisy: ["x"] };
    const { judge, attempts } = sequence([failing, clean]);
    expect(await judgeWithRemeasures(judge, 2)).toEqual(failing);
    expect(attempts).toEqual([1]);
  });
});

describe("judgeWithRemeasures stalls (#5084)", () => {
  const stall = { failures: [], noisy: [], stalls: ["slow"] };
  const clean = { failures: [], noisy: [], stalls: [] };

  /** @param {{ failures: string[], noisy: string[], stalls: string[] }[]} results */
  const run = async (results) => {
    /** @type {number[]} */
    const attempts = [];
    const judged = await judgeWithRemeasures((attempt) => {
      attempts.push(attempt);
      return Promise.resolve(results[attempt - 1] ?? clean);
    }, 2);
    return { judged, attempts };
  };

  it("passes a stall that does not repeat", async () => {
    const { judged, attempts } = await run([stall, clean]);
    expect(judged).toEqual({ failures: [], noisy: [] });
    expect(attempts).toEqual([1, 2]);
  });

  it("fails a stall that repeats, as a failure and not as noise", async () => {
    const { judged, attempts } = await run([stall, stall, stall]);
    expect(judged).toEqual({ failures: ["slow"], noisy: [] });
    expect(attempts).toEqual([1, 2]);
  });

  it("fails a second stall at once, even when a clean attempt would follow", async () => {
    const { judged, attempts } = await run([stall, stall, clean]);
    expect(judged).toEqual({ failures: ["slow"], noisy: [] });
    expect(attempts).toEqual([1, 2]);
  });

  it("never retries a failure beside a stall", async () => {
    const { judged, attempts } = await run([{ failures: ["over"], noisy: [], stalls: ["slow"] }]);
    expect(judged.failures).toEqual(["over", "slow"]);
    expect(attempts).toEqual([1]);
  });
});

describe("mapFailures", () => {
  const base = {
    maxRatio: 3,
    maxP95Ratio: undefined,
    maxFollowRatio: 3,
    maxFollowP95Ratio: undefined,
    maxSpread: 0.2,
    flatP50: 10,
    flatP95: 12,
  };
  const still = [{ mapId: "m", p50: 100, p95: 100, before: 100, after: 100 }];

  it("is empty for a map inside both ratios", () => {
    expect(
      mapFailures({ ...base, maps: still, followed: [{ mapId: "m", p50: 20, p95: 24 }] }),
    ).toEqual([]);
  });

  it("carries the still ratio's failure, so a re-measure cannot re-roll it", () => {
    const slow = [{ mapId: "m", p50: 400, p95: 400, before: 100, after: 100 }];
    expect(mapFailures({ ...base, maps: slow, followed: [] })).toHaveLength(1);
  });

  it("carries the follow ratio's failure", () => {
    expect(
      mapFailures({ ...base, maps: still, followed: [{ mapId: "m", p50: 40, p95: 24 }] }),
    ).toHaveLength(1);
  });

  it("carries the still p95 ratio's failure, only when it is set (#5205)", () => {
    const hitch = [{ mapId: "m", p50: 100, p95: 250, before: 100, after: 100 }];
    expect(mapFailures({ ...base, maps: hitch, followed: [] })).toEqual([]);
    expect(mapFailures({ ...base, maxP95Ratio: 2.4, maps: hitch, followed: [] })).toHaveLength(1);
    expect(mapFailures({ ...base, maxP95Ratio: 2.5, maps: hitch, followed: [] })).toEqual([]);
  });

  it("carries the follow p95 ratio's failure, over the flat baseline's p95, only when it is set (#5205)", () => {
    // 36 / 12 = 3: a walk whose p50 is fine and whose p95 is a hitch.
    const hitch = [{ mapId: "m", p50: 20, p95: 36 }];
    expect(mapFailures({ ...base, maps: still, followed: hitch })).toEqual([]);
    expect(mapFailures({ ...base, maxFollowP95Ratio: 2.9, maps: still, followed: hitch })).toEqual([
      expect.stringMatching(/p95 is 3\.00× the flat baseline's walked p95, over 2\.9×/),
    ]);
    expect(mapFailures({ ...base, maxFollowP95Ratio: 3, maps: still, followed: hitch })).toEqual(
      [],
    );
  });
});

describe("judgeWithRemeasures budget", () => {
  it("stops retrying once mayRetry says no", async () => {
    /** @type {number[]} */
    const attempts = [];
    const noisy = { failures: [], noisy: ["x"] };
    const judged = await judgeWithRemeasures(
      (attempt) => {
        attempts.push(attempt);
        return Promise.resolve(noisy);
      },
      2,
      () => false,
    );
    expect(judged).toEqual(noisy);
    expect(attempts).toEqual([1]);
  });
});

describe("medianOnP95Breach (#5205)", () => {
  /**
   * @param {number} first
   * @param {number[]} later
   * @param {number | undefined} [limit] the ceiling, 6 unless given
   * @param {() => boolean} [mayRetry]
   */
  const run = (first, later, limit = 6, mayRetry = () => true) => {
    const rest = [...later];
    let measured = 0;
    return medianOnP95Breach({
      first,
      ratioOf: (row) => row,
      remeasure: () => {
        measured++;
        return Promise.resolve(rest.shift() ?? NaN);
      },
      maxP95Ratio: limit,
      mayRetry,
    }).then((out) => ({ ...out, measured }));
  };

  it("measures a map under the limit once", async () => {
    expect(await run(5.9, [9, 9])).toEqual({ row: 5.9, ratios: [5.9], median: 5.9, measured: 0 });
  });

  it("measures twice more on a breach and judges the median, logging all three", async () => {
    expect(await run(6.05, [4.1, 4.4])).toEqual({
      row: 4.4,
      ratios: [6.05, 4.1, 4.4],
      median: 4.4,
      measured: 2,
    });
  });

  it("does not pass on one good retry: the median of a repeat breach still breaches", async () => {
    const out = await run(6.5, [3, 6.8]);
    expect(out.row).toBe(6.5);
    expect(out.row).toBeGreaterThan(6);
  });

  it("judges the first row alone when the time budget is spent, or with no limit", async () => {
    expect((await run(9, [1, 1], 6, () => false)).measured).toBe(0);
    expect(
      (
        await medianOnP95Breach({
          first: 9,
          ratioOf: (r) => r,
          remeasure: () => Promise.resolve(1),
          maxP95Ratio: undefined,
        })
      ).ratios,
    ).toEqual([9]);
  });

  it("returns the median ratio", async () => {
    expect((await run(6.05, [4.1, 4.4])).median).toBe(4.4);
  });
});

describe("withP95Ratio (#5205)", () => {
  it("swaps only the p95: the first row's p50 stays, so a re-measure cannot clear a p50 failure", () => {
    const row = { p50: 900, p95: 1000, before: 100, after: 140 };
    expect(withP95Ratio(row, 4)).toEqual({ p50: 900, p95: 480, before: 100, after: 140 });
  });
});
