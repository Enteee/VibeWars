import {
  IMPLEMENTED_SKILLS,
  PROFESSIONS,
  STATUS_DEFINITIONS,
  describeSkill,
  describeStatus,
  type DescribeWords,
} from "@vibewars/game-core";
import { afterEach, describe, expect, it } from "vitest";

import { describeNames } from "./describe-words.js";
import { ENGLISH_NAMES, setGameNames, type GameNames } from "./game-names.js";

/**
 * Every locale's description grammar is code, and nothing else runs all
 * of it (#2669): every skill and status said in every language, at no
 * ranks and at high ones, throws nothing and leaks none of the control
 * characters a locale marks its words with while it builds a sentence.
 */

const WORDS = import.meta.glob<DescribeWords>("./locales/*/describe.ts", {
  import: "default",
  eager: true,
});

const GAME_TABLES = import.meta.glob<GameNames>("./locales/*/game.ts", {
  import: "default",
  eager: true,
});

/** The control characters in `text`, as their codes: a sentence's newlines aside. */
function controls(text: string): number[] {
  return Array.from({ length: text.length }, (_, index) => text.charCodeAt(index)).filter(
    (code) => (code < 0x20 && code !== 0x0a) || code === 0x7f,
  );
}

const ATTRIBUTE_IDS = Object.values(PROFESSIONS).flatMap((profession) =>
  profession.attributes.map((attribute) => attribute.id),
);

const RANKS = [
  new Map<string, number>(),
  new Map(ATTRIBUTE_IDS.map((id) => [id, 12] as const)),
] as const;

const LOCALES = Object.keys(WORDS).map((path) => {
  const code = /\.\/locales\/([^/]+)\/describe\.ts$/.exec(path)?.[1] ?? path;
  return { code, path };
});

/** Every string in a description, however deep. */
function strings(value: unknown): string[] {
  if (typeof value === "string") {
    return [value];
  }
  if (typeof value === "object" && value !== null) {
    return Object.values(value).flatMap(strings);
  }
  return [];
}

afterEach(() => {
  setGameNames(ENGLISH_NAMES);
});

describe.each(LOCALES)("descriptions in $code (#2669)", ({ code, path }) => {
  it("say every skill and status without throwing or leaking a control character", () => {
    const words = WORDS[path];
    const table = GAME_TABLES[`./locales/${code}/game.ts`];
    expect(words, code).toBeDefined();
    expect(table, code).toBeDefined();
    if (words === undefined || table === undefined) {
      return;
    }
    setGameNames(table);
    const names = describeNames();
    for (const ranks of RANKS) {
      for (const skill of IMPLEMENTED_SKILLS) {
        const said = strings(describeSkill(skill, ranks, words, names)).join("\n");
        expect(controls(said), `${code} ${skill.id}: ${said}`).toEqual([]);
      }
      for (const id of Object.keys(STATUS_DEFINITIONS)) {
        const said = describeStatus(id, ranks, words, names);
        expect(controls(said), `${code} ${id}: ${said}`).toEqual([]);
      }
    }
  });
});

/**
 * A space, or an English stop, semicolon or colon, that a join put
 * next to Japanese or Chinese text (#4722). A decimal point before a
 * digit is a number's, not a join's.
 */
const ASCII_JOIN =
  /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}][ .;:](?!\d)|[ ;:][\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}]/u;

/** The names in `table` that have a space in them, longest first. */
function spacedNames(table: GameNames): string[] {
  return strings(table)
    .filter((name) => name.includes(" "))
    .sort((a, b) => b.length - a.length);
}

/** Whether `line` has an ASCII join once every name is one word: a name is content, not a join. */
function joinedInEnglish(line: string, names: readonly string[]): boolean {
  if (!ASCII_JOIN.test(line) && !line.endsWith(".")) {
    return false;
  }
  const bare = names.reduce((text, name) => text.split(name).join("名"), line);
  return ASCII_JOIN.test(bare) || bare.endsWith(".");
}

describe.each(["ja", "zh"])("descriptions in %s (#4722)", (code) => {
  it("join with the language's own punctuation, never an English space or stop", () => {
    const words = WORDS[`./locales/${code}/describe.ts`];
    const table = GAME_TABLES[`./locales/${code}/game.ts`];
    expect(words, code).toBeDefined();
    expect(table, code).toBeDefined();
    if (words === undefined || table === undefined) {
      return;
    }
    setGameNames(table);
    const names = describeNames();
    const spaced = spacedNames(table);
    const joined: string[] = [];
    for (const ranks of RANKS) {
      const said = [
        ...IMPLEMENTED_SKILLS.map((skill) => ({
          id: skill.id,
          text: strings(describeSkill(skill, ranks, words, names)),
        })),
        ...Object.keys(STATUS_DEFINITIONS).map((id) => ({
          id,
          text: [describeStatus(id, ranks, words, names)],
        })),
      ];
      for (const { id, text } of said) {
        for (const line of text.flatMap((part) => part.split("\n"))) {
          if (joinedInEnglish(line, spaced)) {
            joined.push(`${id}: ${line}`);
          }
        }
      }
    }
    expect(joined).toEqual([]);
  });
});
