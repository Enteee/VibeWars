import { describe, expect, it } from "vitest";

import { KEPT_MATCHES, parseMatchRecord } from "../../apps/web/src/storage/match-history.ts";
import { loadPlayerKey } from "../../apps/web/src/net/transport/player-key.ts";
import { CLIMB_MATCHES, CLIMB_SECRET, climbPubkey, climbRecords } from "./climb.mjs";

describe("the matches scene's fixture (#4627)", () => {
  const pubkey = climbPubkey();
  const records = climbRecords(pubkey, Date.UTC(2026, 11, 2));

  it("is records of the current type: the app's own parser keeps each whole", () => {
    for (const record of records) {
      expect(parseMatchRecord(record)).toEqual(record);
    }
  });

  it("fills the page's list, no more", () => {
    expect(CLIMB_MATCHES).toBe(KEPT_MATCHES);
    expect(new Set(records.map(({ id }) => id)).size).toBe(KEPT_MATCHES);
  });

  it("is the scene player's own: the key the app loads from its secret", () => {
    const storage = { getItem: () => CLIMB_SECRET, setItem: () => undefined };
    expect(loadPlayerKey(/** @type {Storage} */ (/** @type {unknown} */ (storage))).pubkey).toBe(
      pubkey,
    );
    expect(records.every((record) => record.pubkey === pubkey)).toBe(true);
  });

  it("is newest first", () => {
    const ended = records.map(({ endedAt }) => endedAt);
    expect(ended).toEqual([...ended].sort((a, b) => b - a));
  });
});
