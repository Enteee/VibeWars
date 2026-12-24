/**
 * Where peers find each other (#15, #392): the one place to change the
 * relay list or the app id. A relay that dies is fixed here and nowhere
 * else.
 */
import { PROTOCOL_VERSION } from "@vibewars/game-protocol";

import relays from "./relays.json" with { type: "json" };

/** Builds of different protocols never meet: their rooms differ (#15). */
export const APP_ID = `vibewars-p${PROTOCOL_VERSION}`;

/**
 * Nostr relays from Trystero 0.26.0's default list, kept only where a
 * probe from the sandbox opened a socket and got an answer to a `REQ`
 * (2026-10-25, PR for #392). Re-probed 2026-11-13 (#3214): layer.systems
 * answers HTTP 521 and kaleidoswap refuses the ticket's event kind, so both
 * are gone. The 2026-11-13 probe also dropped nos.lol (no `OK` to a publish
 * in 3 runs) and added relay.grigic.org, relay.hackshed.dev and
 * nostr.chaima.info (delivered and answered `OK true` in 2 runs).
 * Re-probed 2026-12-24 (#5880): cdn.satellite.earth (HTTP 403) and
 * nostr.chaima.info (HTTP 404) refuse every connection, so both are gone;
 * relay.nostr.blockhenge.com and relay.nostrmap.net came in (delivered,
 * answered `OK true` and gave a kind 30078 event back in 2 runs).
 * offchain.pub did too, but refuses an address its fifth socket, so two
 * players behind one router would lose it. The same day nostr.stakey.net went
 * (#5897): it answers `rate-limited: too many requests` once two sockets from
 * one address send about eight events. relay.routstr.com came in (all of the
 * above, and `--pair` clean, in 2 runs).
 *
 * The list is `relays.json`, so the leaderboard job (#3574) reads the
 * same one.
 */
export const NOSTR_RELAYS: readonly string[] = relays;

/** How many of `NOSTR_RELAYS` a peer connects to at once. */
export const RELAY_REDUNDANCY = 4;

/**
 * How long after joining a room a peer that has met nobody checks its
 * relays (#707): if not one socket is open then, it says `no-relay`.
 * Before `JOIN_TIMEOUT_MS` (20 s), so the joiner hears it in time; long
 * enough for a slow relay, which can take 5 s to open.
 */
export const RELAY_CHECK_MS = 15_000;

/** The largest message a peer accepts from another (#15). */
export const MAX_RECEIVE_BYTES = 64 * 1024;
