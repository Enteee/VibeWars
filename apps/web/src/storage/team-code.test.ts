import { IMPLEMENTED_SKILLS, PROFESSIONS } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";

import {
  TEAM_CODE_PREFIX,
  decodeTeamCode,
  encodeTeamCode,
  looksLikeTeamCode,
} from "./team-code.js";

/**
 * A team code is the team's JSON in another shape (#4491): whatever goes
 * in comes back exactly, and anything not a whole code comes back as
 * nothing, never as a throw or as different JSON.
 */

/** A seeded run of numbers, so a failure names the same input every run. */
function numbers(seed: number): () => number {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1103515245) + 12345) >>> 0;
    return state;
  };
}

/** Text of `length` characters from `alphabet`, chosen by `next`. */
function text(next: () => number, alphabet: readonly string[], length: number): string {
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += alphabet[next() % alphabet.length] ?? "";
  }
  return out;
}

/** Eight members whose bars hold every skill and whose attributes are every attribute. */
function everything(): string {
  const skills = IMPLEMENTED_SKILLS.map((skill) => skill.id);
  const attributes = Object.values(PROFESSIONS).flatMap((profession) =>
    profession.attributes.map((attribute) => ({ attributeId: attribute.id, rank: 12 })),
  );
  const members = Array.from({ length: 8 }, (_, index) => ({
    format: "vibewars.character",
    name: `Member ${String(index + 1)}`,
    attributes,
    skillBar: skills.filter((_, skill) => skill % 8 === index),
  }));
  return JSON.stringify({ format: "vibewars.team", name: "Every skill", size: 8, members });
}

describe("team code", () => {
  it("gives back exactly the JSON it was given", () => {
    const samples = [
      "",
      "{}",
      '{"name":"Duo","size":2}',
      JSON.stringify({ name: "Zoë の 🛡 فريق", escapes: 'a"b\\c\n\t\u0000' }),
      JSON.stringify({ lone: "\ud800" }),
      "x".repeat(1000),
      "ab".repeat(700),
      everything(),
    ];
    for (const json of samples) {
      expect(decodeTeamCode(encodeTeamCode(json))).toBe(json);
    }
  });

  it("gives back exactly any text, ASCII or not", () => {
    const next = numbers(4491);
    const ascii = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i));
    const wide = [...ascii.slice(0, 20), "é", "ß", "の", "ف", "🛡", " ", '"', "\\"];
    for (let round = 0; round < 200; round += 1) {
      const alphabet = round % 2 === 0 ? ascii.slice(0, 2 + (round % 90)) : wide;
      const json = text(next, alphabet, next() % 3000);

      expect(decodeTeamCode(encodeTeamCode(json))).toBe(json);
    }
  });

  it("is one line of URL-safe characters, shorter than a team's JSON", () => {
    const json = everything();
    const code = encodeTeamCode(json);

    expect(code).toMatch(/^VWT:[A-Za-z0-9_-]+$/);
    expect(code.length).toBeLessThan(json.length / 2);
  });

  it("drops whitespace a chat client wrapped it with", () => {
    const json = everything();
    const code = encodeTeamCode(json);
    const wrapped = ` \t${code.match(/.{1,60}/g)?.join("\r\n") ?? ""}\n\n`;

    expect(decodeTeamCode(wrapped)).toBe(json);
  });

  it("gives nothing for a code cut off anywhere", () => {
    const build = { name: "Alice", skillBar: ["elementalist.fireball", null, null, null] };
    const code = encodeTeamCode(JSON.stringify({ name: "Duo", members: [build, build] }));
    for (let length = 0; length < code.length; length += 1) {
      expect(decodeTeamCode(code.slice(0, length))).toBeUndefined();
    }
  });

  it("gives nothing for a code with any one character changed", () => {
    const code = encodeTeamCode('{"name":"Duo","size":2,"members":[]}');
    for (let i = TEAM_CODE_PREFIX.length; i < code.length; i += 1) {
      for (const other of ["A", "f", "9", "-"]) {
        if (other === code[i]) {
          continue;
        }
        expect(decodeTeamCode(`${code.slice(0, i)}${other}${code.slice(i + 1)}`)).toBeUndefined();
      }
    }
  });

  it("gives nothing for text that is not a code", () => {
    for (const junk of ["", "VWT", "VWT:", "VWT:!!!!", "vwt:AAAA", '{"format":"vibewars.team"}']) {
      expect(decodeTeamCode(junk)).toBeUndefined();
    }
  });

  it("will not inflate past what a team could be", () => {
    expect(decodeTeamCode(encodeTeamCode("a".repeat(300 * 1024)))).toBeUndefined();
  });

  it("is recognised by its prefix, whole or clipped", () => {
    const code = encodeTeamCode("{}");

    expect(looksLikeTeamCode(code)).toBe(true);
    expect(looksLikeTeamCode(`  ${code.slice(0, 5)}`)).toBe(true);
    expect(looksLikeTeamCode("VWT")).toBe(false);
    expect(looksLikeTeamCode('{"format":"vibewars.team"}')).toBe(false);
  });
});
