import {
  PROFESSIONS,
  parseBuildEquipment,
  type BuildEquipment,
  type ProfessionId,
} from "@vibewars/game-core";
import { sanitizeCharacterName } from "@vibewars/game-session";

import { t } from "../i18n/index.js";
import { validateBuild, SKILL_BAR_SLOTS } from "./build-validation.js";
import {
  CHARACTER_SCHEMA_VERSION,
  isStoredCharacter,
  type StoredAttribute,
  type StoredCharacter,
  type TeamCharacter,
} from "./schema.js";

/**
 * Build import/export (brief §24).
 *
 * Builds are shared as text: a player pastes one into chat, a teammate
 * pastes it back in. That makes an imported build **untrusted input**,
 * no different from a network payload — it can be truncated by a chat
 * client, hand-edited, or crafted. So this module never throws on bad
 * input and never half-applies a build: it returns either a complete,
 * validated character or a list of reasons it was rejected.
 *
 * The exported format is deliberately plain JSON rather than a compact
 * base64 code. A player who hits a problem can read what they pasted,
 * and anyone can see exactly what a build contains before importing it —
 * worth more than a shorter string for a game played among friends on a
 * LAN. It is one line, so a chat client does not reflow it (#572).
 *
 * JSON stays the default. GW1 skill template codes (`gw1-template.ts`)
 * exist beside it for interop with the GW1 build corpus, PvX and the
 * forums (#494). A code's skills this game lacks become empty slots by
 * design, so a GW1 build still arrives: the one exception to "never
 * half-applies".
 */

/** Marks a blob as ours, so a stray paste fails with a useful message. */
export const BUILD_FORMAT = "vibewars.character";
/**
 * What `exportBuild` writes and the only version `importBuild` reads.
 * A build string from any other version is refused, not adapted
 * (ADR-0016).
 */
export const BUILD_FORMAT_VERSION = 5;

/**
 * UTF-16 units a pasted code may have before it is read (#5800): at least
 * four times the largest honest team code, chat client's wrapping included.
 */
export const MAX_PASTE_CHARS = 64 * 1024;
/** Problems kept; the rest are counted in one closing line, so a toast stays one screen. */
export const MAX_PROBLEMS = 12;
/**
 * UTF-16 units kept of one problem, which may quote the paste. Room for the
 * longest honest one in any language, a team member's name in front.
 */
export const MAX_PROBLEM_CHARS = 300;

/** `problem` cut to `MAX_PROBLEM_CHARS`, never through a surrogate pair. */
function cutProblem(problem: string): string {
  if (problem.length <= MAX_PROBLEM_CHARS) {
    return problem;
  }
  return `${problem.slice(0, MAX_PROBLEM_CHARS - 1).replace(/[\uD800-\uDBFF]$/, "")}…`;
}

/** A paste's problems, each cut: keeps the first `MAX_PROBLEMS` and counts the rest (#5800). */
export class Problems {
  readonly #kept: string[] = [];
  #dropped = 0;

  push(problem: string): void {
    if (this.#kept.length < MAX_PROBLEMS) {
      this.#kept.push(cutProblem(problem));
    } else {
      this.#dropped += 1;
    }
  }

  /** Adds all of `other`'s, those it kept as `line` words them. */
  pushAll(other: Problems, line: (problem: string) => string): void {
    for (const problem of other.#kept) {
      this.push(line(problem));
    }
    this.#dropped += other.#dropped;
  }

  get empty(): boolean {
    return this.#kept.length === 0;
  }

  /** The kept problems, then how many more there were, if any. */
  list(): readonly string[] {
    return this.#dropped === 0
      ? [...this.#kept]
      : [...this.#kept, t("storage.moreProblems", { count: this.#dropped })];
  }
}

export interface ExportedBuild {
  readonly format: typeof BUILD_FORMAT;
  readonly formatVersion: number;
  readonly name: string;
  readonly primaryProfession: string;
  readonly secondaryProfession: string | null;
  readonly attributes: readonly StoredAttribute[];
  readonly skillBar: readonly (string | null)[];
  readonly equipment: BuildEquipment;
}

export type ImportResult =
  | { readonly ok: true; readonly character: StoredCharacter }
  | { readonly ok: false; readonly problems: readonly string[] };

/**
 * Serialise a character for sharing.
 *
 * Identity and timestamps are deliberately dropped. A build you receive
 * is a *new* character of your own, not a copy of someone else's record:
 * keeping their id would make importing a build silently overwrite one of
 * yours the moment it was saved.
 */
export function exportBuild(character: StoredCharacter): string {
  return JSON.stringify(buildPayload(character));
}

/** What `exportBuild` writes, as an object: a team code holds one per member (#577). */
export function buildPayload(character: TeamCharacter): ExportedBuild {
  return {
    format: BUILD_FORMAT,
    formatVersion: BUILD_FORMAT_VERSION,
    name: character.name,
    primaryProfession: character.primaryProfession,
    secondaryProfession: character.secondaryProfession ?? null,
    attributes: character.attributes.map((attribute) => ({
      attributeId: attribute.attributeId,
      rank: attribute.rank,
    })),
    skillBar: [...character.skillBar],
    equipment: character.equipment,
  };
}

/**
 * Whether pasted text is meant as a build, so a paste on the editor
 * imports it (#572). A clipped or broken build still counts, so its
 * import fails out loud; any other text is ignored.
 */
export function looksLikeBuild(text: string): boolean {
  return text.includes(`"${BUILD_FORMAT}"`);
}

function isProfessionId(value: unknown): value is ProfessionId {
  return typeof value === "string" && Object.hasOwn(PROFESSIONS, value);
}

/**
 * A pasted value as a problem names it: a string quoted, anything else by
 * its type, as `JSON.stringify` overflows the stack on deep nesting (#5800).
 */
function quoted(value: unknown): string {
  return typeof value === "string" ? JSON.stringify(value) : typeof value;
}

function readAttributes(value: unknown, problems: Problems): StoredAttribute[] {
  if (!Array.isArray(value)) {
    problems.push(t("storage.notAList", { field: "attributes" }));
    return [];
  }
  const attributes: StoredAttribute[] = [];
  for (const entry of value) {
    if (typeof entry !== "object" || entry === null) {
      problems.push(t("storage.attributeNotObject"));
      continue;
    }
    const record = entry as Record<string, unknown>;
    const { attributeId, rank } = record;
    if (typeof attributeId !== "string") {
      problems.push(t("storage.attributeNeedsId"));
      continue;
    }
    // Integer-and-finite, not just "a number": NaN and Infinity survive a
    // JSON round trip through some encoders and would poison the point
    // arithmetic downstream.
    if (typeof rank !== "number" || !Number.isInteger(rank)) {
      problems.push(t("storage.attributeRankNotWhole", { attribute: attributeId }));
      continue;
    }
    attributes.push({ attributeId, rank });
  }
  return attributes;
}

function readSkillBar(value: unknown, problems: Problems): (string | null)[] {
  if (!Array.isArray(value)) {
    problems.push(t("storage.notAList", { field: "skillBar" }));
    return [];
  }
  if (value.length !== SKILL_BAR_SLOTS) {
    problems.push(t("storage.skillBarSlots", { slots: SKILL_BAR_SLOTS }));
    return [];
  }
  const bar: (string | null)[] = [];
  // `Array.isArray` narrows `unknown` to `any[]`, so each entry has to be
  // re-typed as `unknown` before it can be checked (ADR-0008: no `any`).
  for (const entry of value as readonly unknown[]) {
    if (entry === null || typeof entry === "string") {
      bar.push(entry);
      continue;
    }
    problems.push(t("storage.skillSlotInvalid"));
    return [];
  }
  return bar;
}

/**
 * Parse, validate and adopt a shared build.
 *
 * `id` is supplied by the caller rather than generated here so the
 * function stays pure and testable — and so the caller controls whether
 * an import creates a new character or replaces one it already owns.
 */
export function importBuild(text: string, id: string, now: number): ImportResult {
  if (text.length > MAX_PASTE_CHARS) {
    return { ok: false, problems: [t("storage.pasteTooLong")] };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, problems: [t("storage.buildNotJson")] };
  }

  const problems = new Problems();
  const character = readBuild(parsed, id, now, problems);
  return character === undefined
    ? { ok: false, problems: problems.list() }
    : { ok: true, character };
}

/**
 * Validate and adopt one parsed build: what `importBuild` does after
 * parsing the text, and what a team code's every member goes through
 * (#577), so both read builds the one way. `undefined` when refused, with
 * why in `problems`, which the caller passes empty.
 */
export function readBuild(
  parsed: unknown,
  id: string,
  now: number,
  problems: Problems,
): StoredCharacter | undefined {
  if (typeof parsed !== "object" || parsed === null) {
    problems.push(t("storage.buildNotObject"));
    return undefined;
  }

  const record = parsed as Record<string, unknown>;
  if (record.format !== BUILD_FORMAT) {
    problems.push(t("storage.buildWrongFormat", { format: BUILD_FORMAT }));
    return undefined;
  }
  const formatVersion = record.formatVersion;
  if (typeof formatVersion !== "number" || !Number.isInteger(formatVersion)) {
    problems.push(t("storage.buildNoFormatVersion"));
    return undefined;
  }
  if (formatVersion !== BUILD_FORMAT_VERSION) {
    problems.push(
      t("storage.buildFormatVersion", { version: formatVersion, supported: BUILD_FORMAT_VERSION }),
    );
    return undefined;
  }

  const name = sanitizeCharacterName(record.name, "");
  if (name === "") {
    problems.push(t("storage.buildNeedsName"));
  }

  if (!isProfessionId(record.primaryProfession)) {
    problems.push(
      t("storage.unknownPrimaryProfession", { profession: quoted(record.primaryProfession) }),
    );
  }
  const secondaryRaw = record.secondaryProfession ?? null;
  if (secondaryRaw !== null && !isProfessionId(secondaryRaw)) {
    problems.push(t("storage.unknownSecondaryProfession", { profession: quoted(secondaryRaw) }));
  }

  const attributes = readAttributes(record.attributes, problems);
  const skillBar = readSkillBar(record.skillBar, problems);

  if (!problems.empty) {
    return undefined;
  }
  if (!isProfessionId(record.primaryProfession)) {
    // Unreachable: the check above pushed a problem and returned. Present
    // so the type narrows without a non-null assertion (ADR-0008).
    problems.push(t("storage.unknownPrimaryProfessionPlain"));
    return undefined;
  }

  const equipment = parseBuildEquipment(record.equipment);
  if (equipment === undefined) {
    problems.push(t("storage.buildEquipmentMalformed"));
    return undefined;
  }

  const character: StoredCharacter = {
    schemaVersion: CHARACTER_SCHEMA_VERSION,
    id,
    name,
    primaryProfession: record.primaryProfession,
    secondaryProfession: isProfessionId(secondaryRaw) ? secondaryRaw : undefined,
    attributes,
    skillBar,
    equipment,
    updatedAt: now,
  };

  // The same validator the editor and the save path use. An imported
  // build that breaks the attribute budget or equips a skill its
  // professions cannot access is rejected here rather than becoming an
  // illegal character that only fails later, at join time.
  const invalid = validateBuild(character);
  if (invalid.length > 0) {
    for (const problem of invalid) {
      problems.push(problem.message);
    }
    return undefined;
  }

  // Belt and braces: the structural guard the storage layer will apply
  // when this is read back. Failing here would mean export and storage
  // disagree about the record shape.
  if (!isStoredCharacter(character)) {
    problems.push(t("storage.schemaMismatch"));
    return undefined;
  }

  return character;
}
