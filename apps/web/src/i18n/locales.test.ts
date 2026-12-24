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
import { en, type Catalog, type MessageKey } from "./en.js";
import { ENGLISH_NAMES, setGameNames, type GameNames } from "./game-names.js";
import { GROUPS, type Group } from "./groups.js";
import { LANGUAGES, LOCALES } from "./languages.js";
import type { Message } from "./message.js";
import { MAX_PROBLEM_CHARS } from "../storage/build-transfer.js";

/*
 * Every test that reads all the locales' tables is in this one file, so
 * the 30 locales are evaluated once: Vitest isolates files (#5818).
 */

/** Each module of a `./locales/*\/` glob, by its folder's code. */
function byCode<T>(files: Readonly<Record<string, T>>): ReadonlyMap<string, T> {
  return new Map(
    Object.entries(files).map(([path, module]) => [path.split("/")[2] ?? path, module]),
  );
}

/** Every locale's catalog present, English's aside. */
const CATALOGS = byCode(
  import.meta.glob<Catalog>("./locales/*/ui.ts", { import: "default", eager: true }),
);

/** Every game-name table present (#2663). */
const GAME_TABLES = byCode(
  import.meta.glob<GameNames>("./locales/*/game.ts", { import: "default", eager: true }),
);

/** Every locale's description grammar. */
const WORDS = byCode(
  import.meta.glob<DescribeWords>("./locales/*/describe.ts", { import: "default", eager: true }),
);

describe("the catalogs and game-name tables", () => {
  /** Every group file (#5778), English's and each locale's, by its path. */
  const groupFiles = {
    ...import.meta.glob<{ default: Readonly<Record<string, Message>> }>("./en/*.ts", {
      eager: true,
    }),
    ...import.meta.glob<{ default: Readonly<Record<string, Message>> }>("./locales/*/ui/*.ts", {
      eager: true,
    }),
  };
  const prefix = (key: string): string => key.split(".")[0] ?? key;

  const placeholders = (message: Message): string[] =>
    (typeof message === "string" ? [message] : Object.values(message))
      .flatMap((text) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1] ?? ""))
      .filter((name, index, all) => all.indexOf(name) === index)
      .sort();

  describe.each([["en", en] as const, ...CATALOGS])("the %s catalog (#2648)", (code, catalog) => {
    const keys = Object.keys(en) as MessageKey[];

    it("is a language of the list, loaded lazily unless English", () => {
      expect(LANGUAGES.some((language) => language.code === code)).toBe(true);
      expect(code === "en" || code in LOCALES).toBe(true);
    });

    it("has English's placeholders in every message, and no empty one", () => {
      for (const key of keys) {
        expect(placeholders(catalog[key]), key).toEqual(placeholders(en[key]));
        const texts =
          typeof catalog[key] === "string" ? [catalog[key]] : Object.values(catalog[key]);
        expect(
          texts.every((text) => text.trim() !== ""),
          key,
        ).toBe(true);
      }
    });

    it("has no import problem the cap would cut, a 40-letter member name in front (#5800)", () => {
      const longest = (key: MessageKey): number => {
        const message = catalog[key];
        const texts = typeof message === "string" ? [message] : Object.values(message);
        return Math.max(...texts.map((text) => text.length));
      };
      const member = longest("storage.teamMember") + 40;
      for (const key of keys.filter((key) => key.startsWith("storage."))) {
        expect(member + longest(key), key).toBeLessThanOrEqual(MAX_PROBLEM_CHARS);
      }
    });

    it("is the disjoint union of its group files (#5778)", () => {
      const dir = code === "en" ? "./en/" : `./locales/${code}/ui/`;
      const groups = Object.entries(groupFiles)
        .filter(([path]) => path.startsWith(dir))
        .map(
          ([path, module]) =>
            [path.slice(dir.length, -".ts".length) as Group, module.default] as const,
        );
      expect(groups.map(([group]) => group).sort()).toEqual(Object.keys(GROUPS).sort());
      let total = 0;
      for (const [group, entries] of groups) {
        const own: readonly string[] = GROUPS[group];
        for (const key of Object.keys(entries)) expect(own, key).toContain(prefix(key));
        total += Object.keys(entries).length;
      }
      expect(total).toBe(Object.keys(catalog).length);
    });

    it("covers every plural category the language has", () => {
      const categories = new Intl.PluralRules(code).resolvedOptions().pluralCategories;
      for (const key of keys) {
        const message = catalog[key];
        if (typeof message !== "string") {
          expect(Object.keys(message).sort(), key).toEqual([...categories].sort());
        }
      }
    });
  });

  describe("the string groups (#5778)", () => {
    it("give every prefix English has to exactly one group, and know no other", () => {
      const prefixes = Object.values(GROUPS).flat();
      expect(new Set(prefixes).size).toBe(prefixes.length);
      expect([...prefixes].sort()).toEqual([...new Set(Object.keys(en).map(prefix))].sort());
    });
  });

  describe("the game-name tables (#2663)", () => {
    it("come with every language's catalog, and only with one", () => {
      expect([...GAME_TABLES.keys()].sort()).toEqual([...CATALOGS.keys()].sort());
    });

    describe.each([...GAME_TABLES])("the %s table", (_code, table) => {
      it.each(Object.keys(ENGLISH_NAMES) as (keyof GameNames)[])(
        "names every %s id there is, and no other",
        (kind) => {
          expect(Object.keys(table[kind]).sort()).toEqual(Object.keys(ENGLISH_NAMES[kind]).sort());
          for (const [id, name] of Object.entries(table[kind])) {
            expect(name.trim(), id).not.toBe("");
          }
        },
      );
    });
  });
});

/**
 * A translated player doc names conditions and professions as the game
 * draws them in its language (#3673): a German reader meets "Blutung" in
 * the game, so the help says "Blutung", not "Bleeding".
 */
describe("player docs use the game's names for conditions and professions (#3673)", () => {
  const DOCS = import.meta.glob<string>("../../../../docs/player/*/*.md", {
    query: "?raw",
    import: "default",
    eager: true,
  });

  /** `line` without what is not prose: code spans, link targets and image paths. */
  function prose(line: string): string {
    return line.replace(/`[^`]*`/g, " ").replace(/\]\([^)]*\)/g, "]");
  }

  /** The ids checked: conditions, not the hexes and enchantments named after their skill, and professions. */
  const CHECKED = {
    statuses: Object.values(STATUS_DEFINITIONS)
      .filter((status) => status.category === "condition")
      .map((status) => status.id),
    professions: Object.values(PROFESSIONS).map((profession) => profession.id),
  } as const;

  /** Every English condition and profession name `table` draws differently, with its own name. */
  function renamed(table: GameNames): [english: string, translated: string][] {
    return (["statuses", "professions"] as const).flatMap((kind) =>
      CHECKED[kind].flatMap((id): [english: string, translated: string][] => {
        const english = ENGLISH_NAMES[kind][id];
        const translated = table[kind][id];
        return english === undefined || translated === undefined || translated === english
          ? []
          : [[english, translated]];
      }),
    );
  }

  it("finds every locale's game names and docs", () => {
    expect(GAME_TABLES.size).toBeGreaterThan(20);
    expect(Object.keys(DOCS).length).toBeGreaterThan(GAME_TABLES.size);
  });

  it.each([...GAME_TABLES])("%s", (code, table) => {
    const terms = renamed(table).map(
      ([english, translated]) =>
        [
          new RegExp(`(?<![\\p{L}\\p{N}])${english}(?![\\p{L}\\p{N}])`, "u"),
          english,
          translated,
        ] as const,
    );
    const found = Object.entries(DOCS)
      .filter(([path]) => path.includes(`/docs/player/${code}/`))
      .flatMap(([path, text]) => {
        let fenced = false;
        return text.split("\n").flatMap((line, index) => {
          if (line.trimStart().startsWith("```")) {
            fenced = !fenced;
            return [];
          }
          if (fenced) {
            return [];
          }
          const words = prose(line);
          return terms
            .filter(([pattern]) => pattern.test(words))
            .map(
              ([, english, translated]) =>
                `${path.replace(/^.*docs\//, "docs/")}:${String(index + 1)}: "${english}" should be "${translated}"`,
            );
        });
      });
    expect(found).toEqual([]);
  });
});

/**
 * Every locale's description grammar is code, and nothing else runs all
 * of it (#2669): every skill and status said in every language, at no
 * ranks and at high ones, throws nothing and leaks none of the control
 * characters a locale marks its words with while it builds a sentence.
 */
describe("the descriptions in every language", () => {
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

  describe.each([...WORDS])("descriptions in %s (#2669)", (code, words) => {
    it("say every skill and status without throwing or leaking a control character", () => {
      const table = GAME_TABLES.get(code);
      expect(table, code).toBeDefined();
      if (table === undefined) {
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
      const words = WORDS.get(code);
      const table = GAME_TABLES.get(code);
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
});
