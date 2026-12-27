import type { Message } from "./message.js";

/**
 * The string catalogs' group files (#5778), each named for the screens it
 * holds and owning the keys whose first segment is one of its prefixes.
 * English lives in `en/<group>.ts`, a translation in
 * `locales/<code>/ui/<group>.ts`, so two cards on different screens edit
 * different files. A new prefix is added here, to exactly one group.
 */
export const GROUPS = {
  shell: [
    "app",
    "arenaNotice",
    "buildBanner",
    "controls",
    "flyout",
    "fullscreen",
    "help",
    "keys",
    "kit",
    "licences",
    "menu",
    "options",
    "rail",
    "splash",
    "storage",
    "topbar",
  ],
  audio: ["beatEditor", "jukebox", "mood", "music", "sound"],
  builds: [
    "buildDrop",
    "buildEditor",
    "buildPicker",
    "character",
    "effects",
    "gearEditor",
    "gearLibrary",
    "paperDoll",
    "pips",
    "recharge",
    "skillLibrary",
    "skillTooltip",
    "skillType",
    "slotTooltip",
    "weaponSets",
  ],
  teams: ["cosmetics", "guildLink", "player", "teamBuilder", "teamEditor"],
  lobby: [
    "chat",
    "lobby",
    "lobbyWindow",
    "partyWindow",
    "queue",
    "reconnect",
    "relay",
    "relayPrompt",
    "session",
    "teamLobby",
    "teamPlay",
  ],
  match: ["botTag", "combat", "creature", "echo", "hud", "match", "matchView", "zone"],
  results: ["charts", "leaderboard", "matches", "replay", "summary"],
  training: ["training", "tutorial"],
} as const satisfies Readonly<Record<string, readonly string[]>>;

export type Group = keyof typeof GROUPS;

type Prefix<G extends Group> = (typeof GROUPS)[G][number];

/** What an English group file may hold: `<own prefix>.<anything>`. */
export type EnglishGroup<G extends Group> = Readonly<Record<`${Prefix<G>}.${string}`, Message>>;
