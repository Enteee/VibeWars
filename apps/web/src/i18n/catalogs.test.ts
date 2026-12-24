import { describe, expect, it } from "vitest";

import { en, type Catalog, type MessageKey } from "./en.js";
import { ENGLISH_NAMES, type GameNames } from "./game-names.js";
import { GROUPS, type Group } from "./groups.js";
import { LANGUAGES, LOCALES } from "./languages.js";
import type { Message } from "./message.js";
import { MAX_PROBLEM_CHARS } from "../storage/build-transfer.js";

/** Every locale file present, by its folder's code, English included. */
const files = import.meta.glob<{ default: Catalog }>("./locales/*/ui.ts", { eager: true });
const catalogs: [string, Catalog][] = [
  ["en", en],
  ...Object.entries(files).map(([path, module]): [string, Catalog] => [
    path.split("/")[2] ?? path,
    module.default,
  ]),
];

/** Every group file (#5778), English's and each locale's, by its path. */
const groupFiles = {
  ...import.meta.glob<{ default: Readonly<Record<string, Message>> }>("./en/*.ts", { eager: true }),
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

describe.each(catalogs)("the %s catalog (#2648)", (code, catalog) => {
  const keys = Object.keys(en) as MessageKey[];

  it("is a language of the list, loaded lazily unless English", () => {
    expect(LANGUAGES.some((language) => language.code === code)).toBe(true);
    expect(code === "en" || code in LOCALES).toBe(true);
  });

  it("has English's placeholders in every message, and no empty one", () => {
    for (const key of keys) {
      expect(placeholders(catalog[key]), key).toEqual(placeholders(en[key]));
      const texts = typeof catalog[key] === "string" ? [catalog[key]] : Object.values(catalog[key]);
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

/** Every game-name table present (#2663), by its folder's code. */
const gameFiles = import.meta.glob<{ default: GameNames }>("./locales/*/game.ts", { eager: true });
const folder = (path: string): string => path.split("/")[2] ?? path;

describe("the game-name tables (#2663)", () => {
  it("come with every language's catalog, and only with one", () => {
    expect(Object.keys(gameFiles).map(folder).sort()).toEqual(
      Object.keys(files).map(folder).sort(),
    );
  });

  describe.each(Object.entries(gameFiles).map(([path, module]) => [folder(path), module.default]))(
    "the %s table",
    (_code, table) => {
      it.each(Object.keys(ENGLISH_NAMES) as (keyof GameNames)[])(
        "names every %s id there is, and no other",
        (kind) => {
          expect(Object.keys(table[kind]).sort()).toEqual(Object.keys(ENGLISH_NAMES[kind]).sort());
          for (const [id, name] of Object.entries(table[kind])) {
            expect(name.trim(), id).not.toBe("");
          }
        },
      );
    },
  );
});
