import type { ProfessionId } from "@vibewars/game-core";

/** A secondary's mark on the outfit: a sash, a hem trim or a belt, in its tone. */
export interface Accent {
  readonly kind: "sash" | "trim" | "belt";
  readonly tone: number;
}

/** Each secondary's accent (#4175); one with none adds nothing. */
export const SECONDARY_ACCENTS: Readonly<Partial<Record<ProfessionId, Accent>>> = {
  warrior: { kind: "belt", tone: 0xc8ccd4 },
  ranger: { kind: "trim", tone: 0x6a9a48 },
  monk: { kind: "sash", tone: 0xf2ecdc },
  necromancer: { kind: "belt", tone: 0xd8d0b8 },
  mesmer: { kind: "sash", tone: 0xb06ae0 },
  elementalist: { kind: "trim", tone: 0xff9040 },
  assassin: { kind: "belt", tone: 0xc03040 },
  ritualist: { kind: "sash", tone: 0x40d0b8 },
  paragon: { kind: "trim", tone: 0xf0c850 },
  dervish: { kind: "sash", tone: 0xe0a040 },
};

/** The accent a `secondary` adds: none for no secondary. */
export function accentOf(secondary: ProfessionId | undefined): Accent | undefined {
  return secondary === undefined ? undefined : SECONDARY_ACCENTS[secondary];
}
