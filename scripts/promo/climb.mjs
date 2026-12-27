/**
 * The `matches` scene's fixture (#4627): a player's long list of kept
 * matches, as the Matches page's "My matches" reads them from IndexedDB
 * (`apps/web/src/storage/match-history.ts`). Pure, so `climb.test.mjs`
 * checks every record with the app's own parser: one of a stale shape
 * fails there, and the page would delete it.
 */
import { createHash } from "node:crypto";

import { hashes, schnorr } from "@noble/secp256k1";

hashes.sha256 = (message) => new Uint8Array(createHash("sha256").update(message).digest());

/** The scene's player key, as `localStorage` holds it: fixed, so its matches are "mine". */
export const CLIMB_SECRET = "0f".repeat(32);

/** The player key's public key, hex, as the app derives it. */
export function climbPubkey() {
  return Buffer.from(schnorr.getPublicKey(Buffer.from(CLIMB_SECRET, "hex"))).toString("hex");
}

/** As many as the page keeps (`KEPT_MATCHES`). */
export const CLIMB_MATCHES = 50;

const MAPS = ["wardens-gallery", "broken-tower", "ember-pits", "arena-canyon"];
const TEMPLATES = ["OgVFoMm8lmMgufXOyleRGFB", "OQMAQVF4u3IAAAAAAAAAA", "OQMRE5oqZEAAAAAAAAA"];
const FRIENDS = ["Aria Stormveil", "Kael Emberhand", "Mira Dawnsong", "Torvin Ashguard"];
const FOES = ["Warrior Bot", "Ranger Bot", "Monk Bot", "Necromancer Bot"];

/**
 * One kept match, `i` matches back from `now`: the player and three
 * friends, keyed, against four bots; they win most.
 *
 * @param {number} i
 * @param {string} pubkey
 * @param {number} now ms
 */
export function climbRecord(i, pubkey, now) {
  const friendKey = (/** @type {number} */ n) =>
    n === 0
      ? pubkey
      : createHash("sha256")
          .update(`friend-${String(n)}`)
          .digest("hex");
  const won = i % 5 !== 3;
  return {
    id: `climb-${String(i).padStart(2, "0")}`,
    endedAt: now - (i + 1) * 47 * 60_000,
    mapId: MAPS[i % MAPS.length] ?? "",
    mode: i % 3 === 0 ? "hosted-game" : "team-arena",
    teamCount: 2,
    selfId: "me",
    pubkey,
    selfTeam: 0,
    durationSeconds: 140 + ((i * 37) % 260),
    bots: FOES.map((_, n) => `bot-${String(n)}`),
    ended: {
      winningTeam: won ? 0 : 1,
      endReason: i % 2 === 0 ? "annihilation" : "score",
      summary: [],
      clearSeconds: null,
      teams: [
        {
          players: FRIENDS.map((name, n) => ({
            name,
            guildTag: "VIBE",
            bot: false,
            pubkey: friendKey(n),
            template: TEMPLATES[(i + n) % TEMPLATES.length] ?? "",
          })),
        },
        {
          players: FOES.map((name, n) => ({
            name,
            guildTag: null,
            bot: true,
            pubkey: null,
            template: TEMPLATES[(i + n + 1) % TEMPLATES.length] ?? "",
          })),
        },
      ],
    },
    chart: null,
    replayHash: null,
  };
}

/**
 * The whole list, newest first.
 *
 * @param {string} pubkey
 * @param {number} now ms
 */
export function climbRecords(pubkey, now) {
  return Array.from({ length: CLIMB_MATCHES }, (_, i) => climbRecord(i, pubkey, now));
}
