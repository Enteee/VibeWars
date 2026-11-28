import { describe, expect, it } from "vitest";

import type { Leaderboard, LeaderboardEntry } from "../net/leaderboard.js";
import { loadPlayerKey } from "../net/transport/player-key.js";
import { DEATH_SECONDS, RESPAWN_SECONDS } from "../render/body-reactions.js";
import { NO_BODY_CHOICE, bodyFromKey } from "./body.js";
import {
  COSMETIC_CATALOG,
  COSMETIC_SLOTS,
  STREAK_FLAME,
  cosmeticById,
  type CosmeticEntry,
} from "./catalog.js";
import { checkCosmetic } from "./check.js";
import {
  buildSelection,
  factsOf,
  ownCosmetics,
  signSelection,
  verifySelection,
  visibleBody,
  visibleCosmetics,
  wornOf,
} from "./selection.js";
import { createCosmeticsStore } from "./store.js";
import { FLAME_STREAK, TIERS, TOP_RANK, isUnlocked, streakFlame } from "./unlocks.js";

/** A `Storage` in memory. */
function memory(): Storage & { readonly items: Map<string, string> } {
  const items = new Map<string, string>();
  return {
    items,
    get length() {
      return items.size;
    },
    clear: () => {
      items.clear();
    },
    key: (index) => [...items.keys()][index] ?? null,
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => {
      items.set(key, value);
    },
    removeItem: (key) => {
      items.delete(key);
    },
  };
}

function entry(id: string): CosmeticEntry {
  const found = cosmeticById(id);
  if (found === undefined) {
    throw new Error(`no ${id}`);
  }
  return found;
}

const facts = (wins: number, rank: number | null = null, streak = 0) => ({ wins, rank, streak });

function boardWith(pubkey: string, wins: number, rank: number | null = null): Leaderboard {
  const listed: LeaderboardEntry = {
    pubkey,
    rank,
    name: "Ana",
    rating: 1600,
    conservative: 1500,
    matches: wins,
    provisional: false,
    wins,
    streak: 0,
  };
  return { asOf: 1_700_000_000, entries: [listed] };
}

describe("unlocks (ADR-0056)", () => {
  it("opens a wins tier at its count, not one short", () => {
    expect(isUnlocked(entry("frame-rose"), facts(TIERS[2] - 1))).toBe(false);
    expect(isUnlocked(entry("frame-rose"), facts(TIERS[2]))).toBe(true);
  });

  it("opens Top only while ranked in it, whatever the wins", () => {
    expect(isUnlocked(entry("frame-orchid"), facts(10_000, null))).toBe(false);
    expect(isUnlocked(entry("frame-orchid"), facts(0, TOP_RANK + 1))).toBe(false);
    expect(isUnlocked(entry("frame-orchid"), facts(0, TOP_RANK))).toBe(true);
  });

  it("lights the flame from the streak alone, and never off the board (#4325)", () => {
    expect(streakFlame(facts(500, 1, FLAME_STREAK - 1))).toBe(false);
    expect(streakFlame(facts(0, null, FLAME_STREAK))).toBe(true);
    expect(streakFlame(undefined)).toBe(false);
  });

  it("has no flame to pick: it is no item and no slot (#4325)", () => {
    expect(cosmeticById("flame-streak")).toBeUndefined();
    expect(COSMETIC_SLOTS).not.toContain("flame");
    expect(COSMETIC_CATALOG.some((each) => each.look.kind === "flame")).toBe(false);
  });

  it("earns nothing off the leaderboard", () => {
    expect(COSMETIC_CATALOG.some((each) => isUnlocked(each, undefined))).toBe(false);
  });
});

describe("checkCosmetic (ADR-0056 §4)", () => {
  it("passes every catalog entry", () => {
    for (const each of COSMETIC_CATALOG) {
      expect(checkCosmetic(each), each.id).toEqual([]);
    }
  });

  it("passes the streak flame, drawn as an item would be (#4325)", () => {
    const flame: CosmeticEntry = {
      id: "streak-flame",
      slot: "title",
      requires: { wins: 0 },
      look: STREAK_FLAME,
      name: "cosmetics.item.flame",
    };
    expect(checkCosmetic(flame)).toEqual([]);
  });

  it("fails a team colour, a big or strong ground effect, and one with no size", () => {
    const frame = entry("frame-jade");
    if (frame.look.kind !== "frame") {
      throw new Error("frame-jade is a frame");
    }
    const blue = { ...frame, look: { ...frame.look, colour: 0x59c2ff } };
    expect(checkCosmetic(blue)).toContain("frame-jade: #59c2ff reads as the cue #59c2ff");
    const ground = {
      ...frame,
      look: {
        ...frame.look,
        layer: "under-body" as const,
        ground: { radiusOfBody: 0.8, alpha: 0.5 },
      },
    };
    expect(checkCosmetic(ground)).toHaveLength(2);
    const bare = { ...frame, look: { ...frame.look, layer: "under-body" as const } };
    expect(checkCosmetic(bare)).toHaveLength(1);
  });

  it("holds a spawn or death style to the default time, the body never fainter (#3580)", () => {
    const spawn = entry("spawn-light");
    const dissolve = entry("dissolve-ash");
    if (spawn.look.kind !== "spawn" || dissolve.look.kind !== "dissolve") {
      throw new Error("spawn-light spawns and dissolve-ash dissolves");
    }
    expect(spawn.look.seconds).toBe(RESPAWN_SECONDS);
    expect(dissolve.look.seconds).toBe(DEATH_SECONDS);
    // Quicker: the team ring or the falling body is fainter than by default.
    const quick = { ...spawn, look: { ...spawn.look, seconds: RESPAWN_SECONDS / 2 } };
    expect(checkCosmetic(quick)).toEqual([
      "spawn-light: 0.25 s, not the default 0.5 s",
      "spawn-light: the body fainter than by default at 0.01 s",
    ]);
    const quickFall = { ...dissolve, look: { ...dissolve.look, seconds: 0.3 } };
    expect(checkCosmetic(quickFall)).toHaveLength(2);
    // Slower holds the body longer, but it is still not the default time.
    const slow = { ...dissolve, look: { ...dissolve.look, seconds: 1 } };
    expect(checkCosmetic(slow)).toEqual(["dissolve-ash: 1 s, not the default 0.45 s"]);
  });

  it("has four spawn styles and four death dissolves, at tiers 2 to 5 (#3580)", () => {
    for (const slot of ["spawn", "dissolve"] as const) {
      const wins = COSMETIC_CATALOG.filter((each) => each.slot === slot).map((each) =>
        "wins" in each.requires ? each.requires.wins : undefined,
      );
      expect(wins).toEqual([TIERS[2], TIERS[3], TIERS[4], TIERS[5]]);
    }
  });

  it("has four emblem frames, at tiers 1, 3, 4 and Top, each the trim or a neutral metal (#3581)", () => {
    const frames = COSMETIC_CATALOG.filter((each) => each.slot === "emblemFrame");
    expect(frames.map((each) => each.requires)).toEqual([
      { wins: TIERS[1] },
      { wins: TIERS[3] },
      { wins: TIERS[4] },
      { rankAtMost: TOP_RANK },
    ]);
    const gilt = entry("emblem-frame-gilt");
    if (gilt.look.kind !== "emblemFrame") {
      throw new Error("emblem-frame-gilt is an emblem frame");
    }
    const gold = { ...gilt, look: { ...gilt.look, colour: 0xffcc00 } };
    expect(checkCosmetic(gold)).toEqual(["emblem-frame-gilt: #ffcc00 is no neutral metal"]);
  });

  it("has unique ids that fit the wire", () => {
    const ids = COSMETIC_CATALOG.map((each) => each.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every((id) => id.length <= 32)).toBe(true);
  });
});

describe("a cosmetic selection (ADR-0056)", () => {
  const key = loadPlayerKey(memory());
  const other = loadPlayerKey(memory());
  const choice = { frame: "frame-rose", title: "title-contender" } as const;
  const signed = signSelection(key, choice, { height: "tall", build: null }, 1_700_000_000_000);

  it("lists its ids in slot order, one per slot", () => {
    expect(
      buildSelection(key.pubkey, { title: "title-veteran", frame: "frame-jade" }, NO_BODY_CHOICE, 5)
        .ids,
    ).toEqual(["frame-jade", "title-veteran"]);
  });

  it("has no cape pattern slot, which the operator removed (#4219)", () => {
    expect(COSMETIC_SLOTS).not.toContain("cape");
  });

  it("verifies for its own key and nothing changed", () => {
    expect(verifySelection(key.pubkey, signed)).toBe(true);
    expect(verifySelection(other.pubkey, signed)).toBe(false);
    expect(verifySelection(key.pubkey, { ...signed, ids: ["frame-orchid"] })).toBe(false);
    expect(verifySelection(key.pubkey, { ...signed, at: signed.at + 1 })).toBe(false);
  });

  it("signs its body, each axis, the ones never picked as its key's (#4250)", () => {
    expect(signed.body).toEqual({ height: "tall", build: bodyFromKey(key.pubkey).build });
    for (const body of [
      { ...signed.body, height: signed.body.height === "tall" ? "short" : "tall" },
      { ...signed.body, build: signed.body.build === "lean" ? "heavy" : "lean" },
    ] as const) {
      expect(verifySelection(key.pubkey, { ...signed, body })).toBe(false);
    }
  });

  it("draws a verified body even with nothing earned, and the key's for anything else (#4250)", () => {
    const seat = { playerPubkey: key.pubkey, cosmetics: signed };
    expect(visibleCosmetics(seat, undefined)).toEqual({});
    expect(visibleBody(seat, "p1")).toBe(signed.body);
    const forged = { ...signed, body: { height: "short", build: "heavy" } } as const;
    expect(visibleBody({ playerPubkey: key.pubkey, cosmetics: forged }, "p1")).toEqual(
      bodyFromKey(key.pubkey),
    );
    expect(visibleBody({ playerPubkey: other.pubkey, cosmetics: signed }, "p1")).toEqual(
      bodyFromKey(other.pubkey),
    );
    expect(visibleBody(undefined, "bot-3")).toEqual(bodyFromKey("bot-3"));
  });

  it("signs an empty list too", () => {
    expect(verifySelection(key.pubkey, signSelection(key, {}, NO_BODY_CHOICE, 0))).toBe(true);
  });

  it("shows another seat what its board says it earned", () => {
    const seat = { playerPubkey: key.pubkey, cosmetics: signed };
    const worn = visibleCosmetics(seat, boardWith(key.pubkey, TIERS[2]));
    expect(worn.frame?.id).toBe("frame-rose");
    expect(worn.title?.id).toBe("title-contender");
    // Five wins earn the title but not the rose frame.
    expect(visibleCosmetics(seat, boardWith(key.pubkey, TIERS[1]))).toEqual({
      title: entry("title-contender"),
    });
  });

  it("draws the default for a selection signed by another key, an unlisted key, or a broken signature", () => {
    const board = boardWith(key.pubkey, TIERS[5]);
    expect(visibleCosmetics({ playerPubkey: other.pubkey, cosmetics: signed }, board)).toEqual({});
    expect(visibleCosmetics({ playerPubkey: key.pubkey, cosmetics: signed }, undefined)).toEqual(
      {},
    );
    const forged = { ...signed, at: signed.at + 1 };
    expect(visibleCosmetics({ playerPubkey: key.pubkey, cosmetics: forged }, board)).toEqual({});
  });

  it("works a seat out once a board, not once a frame", () => {
    const seat = { playerPubkey: key.pubkey, cosmetics: signed };
    const board = boardWith(key.pubkey, TIERS[2]);
    const worn = visibleCosmetics(seat, board);
    expect(visibleCosmetics({ ...seat }, board)).toBe(worn);
    expect(visibleCosmetics(seat, boardWith(key.pubkey, TIERS[1]))).not.toBe(worn);
  });

  it("finds a key in a board of thousands", () => {
    const [listed] = boardWith(key.pubkey, TIERS[2]).entries;
    if (listed === undefined) {
      throw new Error("boardWith lists its key");
    }
    const others = Array.from({ length: 5000 }, (_, index) => ({
      ...listed,
      pubkey: index.toString(16).padStart(64, "0"),
    }));
    const board: Leaderboard = { asOf: 0, entries: [...others, listed] };
    expect(factsOf(board, key.pubkey)).toBe(listed);
    expect(factsOf(board, other.pubkey)).toBeUndefined();
  });

  it("passes over an id from a newer build, and a second id for a slot", () => {
    expect(wornOf(["frame-of-the-future", "frame-jade", "frame-rose"], facts(TIERS[5]))).toEqual({
      frame: entry("frame-jade"),
    });
  });

  it("wears the flame at a streak of FLAME_STREAK, whatever the ids (#4325)", () => {
    expect(wornOf([], facts(0, null, FLAME_STREAK))).toEqual({ flame: STREAK_FLAME });
    expect(wornOf([], facts(0, null, FLAME_STREAK - 1))).toEqual({});
    expect(wornOf([], undefined)).toEqual({});
    expect(wornOf(["frame-jade"], facts(TIERS[1], null, FLAME_STREAK))).toEqual({
      frame: entry("frame-jade"),
      flame: STREAK_FLAME,
    });
    expect(wornOf(["frame-jade", "flame-streak"], facts(TIERS[1]))).toEqual({
      frame: entry("frame-jade"),
    });
  });

  it("keeps a lost Top item picked, but draws it default for you too", () => {
    expect(ownCosmetics({ frame: "frame-orchid" }, facts(0, TOP_RANK))).toEqual({
      frame: entry("frame-orchid"),
    });
    expect(ownCosmetics({ frame: "frame-orchid" }, facts(0, TOP_RANK + 1))).toEqual({});
  });
});

describe("the cosmetics store (ADR-0056)", () => {
  it("keeps picks and facts across pages, per browser", () => {
    const storage = memory();
    const first = createCosmeticsStore(storage);
    first.pick("frame", "frame-jade");
    first.rememberFacts(facts(7, null, 1));
    const next = createCosmeticsStore(storage);
    expect(next.choice()).toEqual({ frame: "frame-jade" });
    expect(next.lastFacts()).toEqual(facts(7, null, 1));
  });

  it("deletes a stored record of another shape rather than reading it (ADR-0016)", () => {
    const storage = memory();
    storage.setItem(
      "vibewars.cosmetics",
      JSON.stringify({ choice: { frame: "title-veteran" }, facts: null }),
    );
    expect(createCosmeticsStore(storage).choice()).toEqual({});
    expect(storage.items.has("vibewars.cosmetics")).toBe(false);
  });

  it("deletes a stored record that picked the flame, now no item (#4325)", () => {
    const storage = memory();
    storage.setItem(
      "vibewars.cosmetics",
      JSON.stringify({
        choice: { frame: "frame-jade", flame: "flame-streak" },
        body: NO_BODY_CHOICE,
        facts: null,
      }),
    );
    expect(createCosmeticsStore(storage).choice()).toEqual({});
    expect(storage.items.has("vibewars.cosmetics")).toBe(false);
  });

  it("keeps the body as picked, axis by axis, none, some or all (#4250)", () => {
    const storage = memory();
    expect(createCosmeticsStore(storage).body()).toEqual(NO_BODY_CHOICE);
    const store = createCosmeticsStore(storage);
    store.pickBody({ build: "heavy" });
    expect(createCosmeticsStore(storage).body()).toEqual({ height: null, build: "heavy" });
    store.pickBody({ height: "short" });
    expect(createCosmeticsStore(storage).body()).toEqual({ height: "short", build: "heavy" });
    store.pickBody({ build: null });
    expect(createCosmeticsStore(storage).body()).toEqual({ height: "short", build: null });
  });

  it("deletes a stored record with no body or an unknown one (#4250)", () => {
    for (const body of [undefined, { height: "giant", build: null }, { height: null }]) {
      const storage = memory();
      storage.setItem(
        "vibewars.cosmetics",
        JSON.stringify({ choice: { frame: "frame-jade" }, body, facts: null }),
      );
      expect(createCosmeticsStore(storage).choice()).toEqual({});
      expect(storage.items.has("vibewars.cosmetics")).toBe(false);
    }
  });
});
