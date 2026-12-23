import audio from "./en/audio.js";
import builds from "./en/builds.js";
import lobby from "./en/lobby.js";
import match from "./en/match.js";
import results from "./en/results.js";
import shell from "./en/shell.js";
import teams from "./en/teams.js";
import training from "./en/training.js";
import type { GROUPS, Group } from "./groups.js";
import type { Message } from "./message.js";

/**
 * English, the source of truth (#2648, ADR-0050): every player-facing
 * string, keyed `<screen or area>.<camelCase>`. The keys live in one file
 * per group of screens, `en/<group>.ts` (#5778, `groups.ts` says which
 * prefix goes where); a translation mirrors them in
 * `locales/<code>/ui/<group>.ts`. Keys stay sorted and grouped by screen
 * inside each file: insert in place, never append, so parallel PRs touch
 * different hunks.
 */
export const en = {
  ...shell,
  ...audio,
  ...builds,
  ...teams,
  ...lobby,
  ...match,
  ...results,
  ...training,
} as const satisfies Readonly<Record<string, Message>>;

export type MessageKey = keyof typeof en;

/** A translation: every key English has, no other, each a `Message`. */
export type Catalog = Readonly<Record<MessageKey, Message>>;

/** One group of a translation: exactly English's keys with those prefixes. */
export type CatalogGroup<G extends Group> = Pick<
  Catalog,
  Extract<MessageKey, `${(typeof GROUPS)[G][number]}.${string}`>
>;
