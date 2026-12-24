/**
 * Inspiration Magic, the mantras and the resistance stances (#5461,
 * ADR-0070), Mesmer slice 5C of #5273. The study is #5457
 * (`docs/art/5273-arcane-mantras-study.md`). One hoop, one charm: every
 * one of the eleven wears Hex Breaker's band (`paintBand`) grown from the
 * top, and the charm hung at the hoop's top is the whole read. Its growth
 * is the cast: no cast art, nothing at the feet, nothing aimed.
 *
 * The charms are a latch (the interrupt guards; Resolve's carries a mote),
 * a lozenge in an element's colour (the element mantras; quartered for
 * Elemental Resistance, steel for Physical), a keeper pane (a seal dot for
 * Signets, two hairlines for Inscriptions) and a long sheet (Persistence).
 *
 * The end comes from the snapshot: a look that left well before its end
 * was cut short. A latch plays the break, open, shards and a pink flare;
 * any other charm flares pink and goes; one run out fades. Replaced,
 * stripped and broken are not told apart. The pays draw only on real
 * data: the light (two motes off the lozenge into the head) on the
 * frame's `energy`, Signets' feast on a heal, Resolve's toll on a `held`
 * guard beat, the keepers' gleam on the bearer's `castSkillId`. Mote
 * counts are the art's, never an amount. Nothing reaches r+8 over a body,
 * and under reduced motion each beat holds one frame.
 */

import { getSkill } from "@vibewars/game-core";
import { DEEP } from "./air-strikes.js";
import { casterOf, drain, fadeOf, feast, gainOf } from "./arcane-drains.js";
import {
  BAND_END,
  BAND_FORM,
  BROKEN_EARLY,
  CHARM_SIZE,
  charmRowOf,
  paintBand,
} from "./arcane-interrupts.js";
import { headOf } from "./arcane-statuses.js";
import {
  ARCANE_GLASS,
  ARCANE_MOTE,
  ARCANE_PANE,
  ARCANE_PINK,
  ARCANE_PLUM,
  along,
  mote,
  shard,
} from "./arcane-vocab.js";
import { STANCE_COLOUR } from "./body-rings.js";
import { FIRE } from "./fire-signatures.js";
import { GUARD_BEAT_SECONDS } from "./guard-beats.js";
import { noise } from "./meteor-shower.js";
import { bodyBounds, capped, clamp01, easeOut, elapsed, holds, none } from "./signature-kit.js";
import type {
  ImpactArt,
  OnBodyArt,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";

/** The element lozenges' colours past fire and lightning: ochre earth, ice frost. */
const OCHRE = 0xc8a26a;
const ICE = 0x7fd0ff;
/** Each lozenge's glint: the light at its heart. */
const FIRE_CORE = 0xffd9a8;
const OCHRE_CORE = 0xf1e4c4;
const ICE_CORE = 0xeef7f8;
const WHITE = 0xffffff;

/** The latch: how far its foot sits under the hoop's top, and how long it stands, px. */
const LATCH_FOOT = 1;
const LATCH_LONG = 4.6;
/** How far the latch's halves swing open, rad. */
const LATCH_OPEN = (2 * Math.PI) / 7;
/** Where Resolve's mote stands over the hoop's top, px: under the bar. */
const PRICE_UP = 5.2;
/** The lozenge: its top and foot over and under the hoop's top, its half width, its middle, px. */
const LOZENGE_UP = 5.6;
const LOZENGE_DOWN = 0.8;
const LOZENGE_HALF = 2.6;
const LOZENGE_MIDDLE = 2.4;
/** The keeper pane: its middle over the hoop's top, its size; the long sheet's, px. */
const KEEPER_UP = 2.6;
const KEEPER_WIDE = 3.8;
const KEEPER_TALL = 5;
const SHEET_WIDE = 2.2;
const SHEET_TALL = 7.4;
/** A lit charm's flash, px round its middle: under the bar. */
const FLASH = 4;

/** How much of the band's form the hoop takes; the charm comes after. */
const HOOP_SHARE = 0.7;
const CHARM_FROM = 0.55;
/** The break's shards, and how much of the end they fly for. */
const BREAK_SHARDS = 6;
const BREAK_FLIGHT = 0.6;
/** The toll's motes, and how far out past the hoop they fall, px. */
const TOLL_MOTES = 5;
const TOLL_OUT = 3.2;
const TOLL_FALL = 2;
/** The light's motes, and how far they lift on the way to the head, px. */
const LIGHT_MOTES = 2;
const LIGHT_LIFT = 2;
const LIGHT_SPREAD = 1.4;
/** Signets' feast: its sheets. */
const FEAST_MOTES = 3;
/** How fast a keeper's gleam breathes while it holds, rad/s. */
const GLEAM_RATE = 7;

/** What hangs at the hoop's top: the eleven's only difference. */
type Charm =
  | { readonly kind: "latch"; readonly price: boolean }
  | {
      readonly kind: "lozenge";
      readonly fill: number;
      readonly core: number;
      readonly fork: boolean;
    }
  | { readonly kind: "quartered" }
  | { readonly kind: "keeper"; readonly mark: "seal" | "lines" }
  | { readonly kind: "sheet" };

/** How a charm is drawn this frame: faded, lit, its latch opened, pink. */
interface CharmLook {
  readonly alpha: number;
  readonly lit: number;
  readonly open: number;
  readonly pink: boolean;
}

const WORN: CharmLook = { alpha: 1, lit: 0, open: 0, pink: false };

// --- The shapes -------------------------------------------------------------------

/** A sheet `wide` by `tall` round `at`. */
function sheet(at: Point, wide: number, tall: number): Point[] {
  return [
    { x: at.x - wide / 2, y: at.y - tall / 2 },
    { x: at.x + wide / 2, y: at.y - tall / 2 },
    { x: at.x + wide / 2, y: at.y + tall / 2 },
    { x: at.x - wide / 2, y: at.y + tall / 2 },
  ];
}

/** `points` drawn `share` of the way in to `middle`. */
function inward(points: readonly Point[], middle: Point, share: number): Point[] {
  return points.map((point) => along(middle, point, share));
}

/** A soft glass flash round `at`, `alpha` lit. */
function flash(painter: SignaturePainter, at: Point, alpha: number): void {
  if (alpha <= 0) {
    return;
  }
  painter.fillStyle(ARCANE_PANE, 0.3 * alpha);
  painter.fillCircle(at.x, at.y, FLASH);
  painter.fillStyle(ARCANE_GLASS, 0.6 * alpha);
  painter.fillCircle(at.x, at.y, FLASH * 0.5);
}

/** The latch on the hoop's `top`: a glass bar standing radial, its halves `open` apart; Resolve's price on it. */
function latch(painter: SignaturePainter, top: Point, price: boolean, look: CharmLook): void {
  const foot = { x: top.x, y: top.y + LATCH_FOOT };
  const halves = look.open > 0 ? [-1, 1] : [0];
  for (const side of halves) {
    const angle = -Math.PI / 2 + side * look.open * LATCH_OPEN;
    const base = { x: foot.x + side * 0.6, y: foot.y };
    const tip = {
      x: foot.x + Math.cos(angle) * LATCH_LONG,
      y: foot.y + Math.sin(angle) * LATCH_LONG,
    };
    for (const [width, colour, alpha] of [
      [2.4, ARCANE_PLUM, 0.9],
      [1.2, look.pink ? ARCANE_PINK : ARCANE_PANE, 0.95],
      [0.45, ARCANE_GLASS, 0.8],
    ] as const) {
      painter.lineStyle(width, colour, alpha * look.alpha);
      painter.lineBetween(base.x, base.y, tip.x, tip.y);
    }
    painter.fillStyle(ARCANE_PLUM, 0.9 * look.alpha);
    painter.fillCircle(tip.x, tip.y, 0.9);
    painter.fillStyle(ARCANE_GLASS, 0.95 * look.alpha);
    painter.fillCircle(tip.x, tip.y, 0.5);
  }
  if (price && look.open === 0) {
    mote(painter, { x: top.x, y: top.y - PRICE_UP }, look.alpha);
  }
}

/** The lozenge on the hoop's `top`: a diamond on plum, whole in one colour or quartered in four, muted. */
function lozenge(painter: SignaturePainter, top: Point, charm: Charm, look: CharmLook): void {
  const middle = { x: top.x, y: top.y - LOZENGE_MIDDLE };
  const outline: Point[] = [
    { x: top.x, y: top.y - LOZENGE_UP },
    { x: top.x + LOZENGE_HALF, y: middle.y },
    { x: top.x, y: top.y + LOZENGE_DOWN },
    { x: top.x - LOZENGE_HALF, y: middle.y },
  ];
  flash(painter, middle, look.lit * look.alpha);
  painter.fillStyle(ARCANE_PLUM, 0.92 * look.alpha);
  painter.fillPoints(outline, true);
  const inner = inward(outline, middle, 0.7);
  if (charm.kind === "quartered") {
    const colours = [FIRE, DEEP, ICE, OCHRE];
    colours.forEach((colour, index) => {
      const a = inner[index];
      const b = inner[(index + 1) % inner.length];
      if (a !== undefined && b !== undefined) {
        painter.fillStyle(colour, 0.55 * look.alpha);
        painter.fillTriangle(middle.x, middle.y, a.x, a.y, b.x, b.y);
      }
    });
    return;
  }
  if (charm.kind !== "lozenge") {
    return;
  }
  painter.fillStyle(charm.fill, (0.95 - 0.1 * look.lit) * look.alpha);
  painter.fillPoints(inner, true);
  if (look.lit > 0) {
    painter.fillStyle(charm.core, 0.6 * look.lit * look.alpha);
    painter.fillPoints(inward(outline, middle, 0.4), true);
  }
  if (charm.fork) {
    const fork: Point[] = [
      { x: top.x + 0.6, y: top.y - 4.4 },
      { x: top.x - 0.5, y: top.y - 2.6 },
      { x: top.x + 0.5, y: top.y - 2.2 },
      { x: top.x - 0.6, y: top.y - 0.4 },
    ];
    painter.lineStyle(0.55, charm.core, 0.95 * look.alpha);
    painter.strokePoints(fork, false);
  } else {
    painter.fillStyle(charm.core, 0.9 * look.alpha);
    painter.fillCircle(top.x - 0.8, top.y - 3.4, 0.55);
  }
}

/** A keeper pane on the hoop's `top`, its seal dot or two hairlines; or the long sheet, time kept. */
function keeper(painter: SignaturePainter, top: Point, charm: Charm, look: CharmLook): void {
  const middle = { x: top.x, y: top.y - KEEPER_UP };
  flash(painter, middle, look.lit * look.alpha);
  if (charm.kind === "sheet") {
    const outline = sheet(middle, SHEET_WIDE, SHEET_TALL);
    painter.fillStyle(ARCANE_PLUM, 0.8 * look.alpha);
    painter.fillPoints(outline, true);
    painter.fillStyle(ARCANE_GLASS, 0.9 * look.alpha);
    painter.fillPoints(inward(outline, middle, 0.7), true);
    painter.lineStyle(0.5, ARCANE_MOTE, 0.9 * look.alpha);
    painter.lineBetween(middle.x, middle.y - 3.2, middle.x, middle.y + 3.2);
    return;
  }
  const outline = sheet(middle, KEEPER_WIDE, KEEPER_TALL);
  painter.fillStyle(ARCANE_PLUM, 0.85 * look.alpha);
  painter.fillPoints(outline, true);
  painter.fillStyle(ARCANE_PANE, 0.9 * look.alpha);
  painter.fillPoints(inward(outline, middle, 0.72), true);
  painter.fillStyle(ARCANE_GLASS, (0.75 + 0.2 * look.lit) * look.alpha);
  painter.fillPoints(inward(outline, middle, 0.4), true);
  if (charm.kind === "keeper" && charm.mark === "seal") {
    painter.fillStyle(ARCANE_PLUM, 0.9 * look.alpha);
    painter.fillCircle(middle.x, middle.y, 1.1);
    painter.fillStyle(ARCANE_GLASS, 0.95 * look.alpha);
    painter.fillCircle(middle.x, middle.y, 0.65);
    return;
  }
  painter.lineStyle(0.5, ARCANE_PLUM, 0.9 * look.alpha);
  for (const dy of [-0.9, 0.9]) {
    painter.lineBetween(middle.x - 1.2, middle.y + dy, middle.x + 1.2, middle.y + dy);
  }
}

/**
 * A painter that draws through `painter` `k` times bigger round a point
 * (#5479): the charms keep their first cut's numbers and are drawn at
 * `CHARM_SIZE`. One, aimed afresh for each charm, with its points reused.
 */
class ScaledPainter implements SignaturePainter {
  #painter: SignaturePainter | undefined;
  #x = 0;
  #y = 0;
  #k = 1;
  readonly #points: { x: number; y: number }[] = [];

  aim(painter: SignaturePainter, about: Point, k: number): this {
    this.#painter = painter;
    this.#x = about.x;
    this.#y = about.y;
    this.#k = k;
    return this;
  }

  #to(): SignaturePainter {
    if (this.#painter === undefined) {
      throw new Error("ScaledPainter used before aim");
    }
    return this.#painter;
  }

  #map(points: readonly Point[]): readonly Point[] {
    this.#points.length = points.length;
    points.forEach((point, index) => {
      const mapped = this.#points[index] ?? { x: 0, y: 0 };
      mapped.x = this.#x + (point.x - this.#x) * this.#k;
      mapped.y = this.#y + (point.y - this.#y) * this.#k;
      this.#points[index] = mapped;
    });
    return this.#points;
  }

  fillStyle(colour: number, alpha: number): void {
    this.#to().fillStyle(colour, alpha);
  }

  lineStyle(width: number, colour: number, alpha: number): void {
    this.#to().lineStyle(width * this.#k, colour, alpha);
  }

  fillCircle(x: number, y: number, radius: number): void {
    this.#to().fillCircle(this.#sx(x), this.#sy(y), radius * this.#k);
  }

  strokeCircle(x: number, y: number, radius: number): void {
    this.#to().strokeCircle(this.#sx(x), this.#sy(y), radius * this.#k);
  }

  fillPoints(points: readonly Point[], closeShape: boolean): void {
    this.#to().fillPoints(this.#map(points), closeShape);
  }

  strokePoints(points: readonly Point[], closeShape: boolean): void {
    this.#to().strokePoints(this.#map(points), closeShape);
  }

  fillTriangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number): void {
    this.#to().fillTriangle(
      this.#sx(x0),
      this.#sy(y0),
      this.#sx(x1),
      this.#sy(y1),
      this.#sx(x2),
      this.#sy(y2),
    );
  }

  lineBetween(x0: number, y0: number, x1: number, y1: number): void {
    this.#to().lineBetween(this.#sx(x0), this.#sy(y0), this.#sx(x1), this.#sy(y1));
  }

  #sx(x: number): number {
    return this.#x + (x - this.#x) * this.#k;
  }

  #sy(y: number): number {
    return this.#y + (y - this.#y) * this.#k;
  }
}

const CHARM_PAINTER = new ScaledPainter();

/** `charm` hung on the charm row's `top`, as `look` says, at `CHARM_SIZE`. */
function paintCharm(painter: SignaturePainter, top: Point, charm: Charm, look: CharmLook): void {
  if (look.alpha <= 0) {
    return;
  }
  const big = CHARM_PAINTER.aim(painter, top, CHARM_SIZE);
  switch (charm.kind) {
    case "latch":
      latch(big, top, charm.price, look);
      return;
    case "lozenge":
    case "quartered":
      lozenge(big, top, charm, look);
      return;
    case "keeper":
    case "sheet":
      keeper(big, top, charm, look);
  }
}

/** The latch's shards thrown out from the hoop's `top`, sideways and under the bar, `k` of their flight. */
function breakOut(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  top: Point,
  k: number,
  alpha: number,
): void {
  for (let index = 0; index < BREAK_SHARDS; index += 1) {
    const side = index % 2 === 0 ? 1 : -1;
    const tilt = -0.2 + 0.5 * Math.floor(index / 2) + (noise(frame.seed, 1300 + index) - 0.5) * 0.2;
    const angle = side > 0 ? tilt : Math.PI - tilt;
    const out = (3 + 9 * noise(frame.seed, 1310 + index)) * k;
    const at = {
      x: top.x + Math.cos(angle) * out,
      y: top.y - LOZENGE_MIDDLE * CHARM_SIZE + Math.sin(angle) * out + 3 * k * k,
    };
    shard(painter, at, angle, 2.2 + noise(frame.seed, 1320 + index), alpha);
  }
}

/** Resolve's toll: five motes off the latch, down both sides of the hoop, fading before the feet; `k` of their fall. */
function toll(painter: SignaturePainter, frame: OnBodyFrame, k: number): void {
  const centre = { x: frame.at.x, y: frame.at.y - frame.tall + frame.radius };
  const reach = frame.radius + 1.25;
  for (let index = 0; index < TOLL_MOTES; index += 1) {
    const side = index % 2 === 0 ? 1 : -1;
    const t = clamp01(k - index * 0.08);
    const angle = -Math.PI / 2 + side * t * ((2 * Math.PI) / 3.2);
    const out = reach + TOLL_OUT + TOLL_FALL * t;
    const at = {
      x: centre.x + Math.cos(angle) * out + (noise(frame.seed, 1400 + index) - 0.5) * 1.5,
      y: centre.y + Math.sin(angle) * out,
    };
    mote(painter, at, 1 - 0.8 * t);
  }
}

// --- The worn hoop ----------------------------------------------------------------

/** How far a held toll has fallen, 0..1: standing half-way under reduced motion; `undefined` with none. */
function tollOf(frame: OnBodyFrame): number | undefined {
  const beat = frame.guardBeat;
  if (beat?.kind !== "held") {
    return undefined;
  }
  const since = frame.clock - beat.at;
  if (since < 0 || since >= GUARD_BEAT_SECONDS) {
    return undefined;
  }
  return frame.reducedMotion ? 0.5 : since / GUARD_BEAT_SECONDS;
}

/** One mantra's worn look: the hoop, its charm, and what its body's frame wakes on it. */
interface Worn {
  readonly charm: Charm;
  /** Whether the bearer's cast is the kind its keeper keeps: the gleam. */
  readonly keeps?: (skillId: string) => boolean;
  /** Whether a `held` guard beat plays the toll on it: Resolve's. */
  readonly tolls?: true;
}

/** How lit a keeper's gleam is in `frame`: 0 unless the bearer casts what it keeps; held lit under reduced motion. */
function gleamOf(worn: Worn, frame: OnBodyFrame): number {
  if (worn.keeps === undefined || frame.castSkillId === null || !worn.keeps(frame.castSkillId)) {
    return 0;
  }
  return frame.reducedMotion ? 1 : 0.7 + 0.3 * Math.sin(frame.clock * GLEAM_RATE);
}

/**
 * A mantra's hoop (#5461): Hex Breaker's band grown from the top, the
 * charm last. It ends from the snapshot: cut short, a latch breaks open
 * and throws its shards as the hoop flares pink, any other charm flares
 * and goes; run out, both fade.
 */
function hoop(worn: Worn): OnBodyArt {
  return {
    paintUnder: none,
    paintOver(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      const grown = frame.reducedMotion ? 1 : clamp01(elapsed(frame) / BAND_FORM);
      paintBand(painter, frame, easeOut(clamp01(grown / HOOP_SHARE)), 1, false);
      const charm = clamp01((grown - CHARM_FROM) / (1 - CHARM_FROM));
      const top = charmRowOf(frame);
      paintCharm(painter, top, worn.charm, { ...WORN, alpha: charm, lit: gleamOf(worn, frame) });
      const fall = worn.tolls === true ? tollOf(frame) : undefined;
      if (fall !== undefined) {
        toll(painter, frame, fall);
      }
    },
    bounds: bodyBounds(1.4, 8),
    end: {
      seconds: BAND_END,
      paint(painter, frame, t) {
        const early = frame.endsAt === null || frame.endsAt - frame.clock > BROKEN_EARLY;
        // An early end holds its flare under reduced motion; the fade is the fade.
        const alpha = early && frame.reducedMotion ? 1 : 1 - t;
        const breaks = early && worn.charm.kind === "latch";
        const top = charmRowOf(frame);
        paintBand(painter, frame, 1, alpha, early);
        paintCharm(painter, top, worn.charm, {
          alpha,
          lit: 0,
          open: breaks ? (frame.reducedMotion ? 1 : easeOut(clamp01(t / 0.4))) : 0,
          pink: breaks,
        });
        if (breaks) {
          const flight = frame.reducedMotion ? 0.6 : easeOut(clamp01(t / BREAK_FLIGHT));
          breakOut(painter, frame, top, flight, alpha);
        }
      },
    },
  };
}

// --- The pays ---------------------------------------------------------------------

/**
 * An element mantra's light (`energyOnly`): the trigger's own message, the
 * Mesmer's gain and no hit. The lozenge lights at the hoop's top and two
 * motes fall from it into the head on board A's gain timing, the lilac
 * glow there as they land. Without `energy`, its cast, nothing.
 */
function light(charm: Charm): ImpactArt {
  return {
    ...drain((painter, frame) => {
      const body = casterOf(frame);
      if (!frame.energy || body === undefined) {
        return;
      }
      const top = charmRowOf(body);
      const fade = fadeOf(frame);
      paintCharm(painter, top, charm, { ...WORN, alpha: fade, lit: 1 });
      const from = { x: top.x, y: top.y - LOZENGE_MIDDLE * CHARM_SIZE };
      const head = headOf(body);
      let home = 0;
      for (let index = 0; index < LIGHT_MOTES; index += 1) {
        const q = gainOf(frame, index, LIGHT_MOTES);
        if (q >= 1) {
          home += 1;
          continue;
        }
        if (q <= 0) {
          continue;
        }
        const at = along(from, head, q);
        mote(
          painter,
          {
            x: at.x + (index === 0 ? -1 : 1) * LIGHT_SPREAD,
            y: at.y - LIGHT_LIFT * Math.sin(q * Math.PI),
          },
          fade,
        );
      }
      if (home > 0) {
        painter.fillStyle(ARCANE_MOTE, 0.45 * fade * (home / LIGHT_MOTES));
        painter.fillCircle(head.x, head.y, 3);
      }
    }),
    energyOnly: true,
  };
}

/**
 * Mantra of Signets' heal: the trigger's own message after a signet, the
 * Mesmer the hit it healed. Board A's feast, three sheets from the hand
 * into its own chest. Its cast, the marked hit healed 0, draws nothing.
 */
const SIGNETS_FEAST: ImpactArt = drain((painter, frame) => {
  const fed = frame.hits.find((hit) => hit.healed >= 1);
  if (fed !== undefined) {
    feast(painter, frame, fed, FEAST_MOTES);
  }
});

/** Whether `skillId` is a signet: what Signets and Inscriptions keep. */
function isSignet(skillId: string): boolean {
  return getSkill(skillId)?.type === "signet";
}

/** Whether `skillId` is an Illusion Magic hex: what Persistence keeps. */
function isIllusionHex(skillId: string): boolean {
  const skill = getSkill(skillId);
  return skill?.type === "hex" && skill.attributeId === "mesmer.illusion-magic";
}

// --- The eleven -------------------------------------------------------------------

function element(fill: number, core: number, fork = false): SkillSignature {
  const charm: Charm = { kind: "lozenge", fill, core, fork };
  return capped({ onBody: hoop({ charm }), impact: light(charm) });
}

export const MANTRA_OF_CONCENTRATION: SkillSignature = capped({
  onBody: hoop({ charm: { kind: "latch", price: false } }),
});

export const MANTRA_OF_RESOLVE: SkillSignature = capped({
  onBody: hoop({ charm: { kind: "latch", price: true }, tolls: true }),
});

export const MANTRA_OF_FLAME: SkillSignature = element(FIRE, FIRE_CORE);

export const MANTRA_OF_EARTH: SkillSignature = element(OCHRE, OCHRE_CORE);

export const MANTRA_OF_FROST: SkillSignature = element(ICE, ICE_CORE);

export const MANTRA_OF_LIGHTNING: SkillSignature = element(DEEP, WHITE, true);

export const MANTRA_OF_SIGNETS: SkillSignature = capped({
  onBody: hoop({ charm: { kind: "keeper", mark: "seal" }, keeps: isSignet }),
  impact: SIGNETS_FEAST,
});

export const MANTRA_OF_INSCRIPTIONS: SkillSignature = capped({
  onBody: hoop({ charm: { kind: "keeper", mark: "lines" }, keeps: isSignet }),
});

export const MANTRA_OF_PERSISTENCE: SkillSignature = capped({
  onBody: hoop({ charm: { kind: "sheet" }, keeps: isIllusionHex }),
});

export const ELEMENTAL_RESISTANCE: SkillSignature = capped({
  onBody: hoop({ charm: { kind: "quartered" } }),
});

export const PHYSICAL_RESISTANCE: SkillSignature = capped({
  onBody: hoop({ charm: { kind: "lozenge", fill: STANCE_COLOUR, core: WHITE, fork: false } }),
});

export const ARCANE_MANTRAS_SIGNATURES: SignatureTable = {
  // Inspiration Magic: the mantras and the resistance stances (#5461).
  "mesmer.mantra-of-concentration": MANTRA_OF_CONCENTRATION,
  "mesmer.mantra-of-resolve": MANTRA_OF_RESOLVE,
  "mesmer.mantra-of-flame": MANTRA_OF_FLAME,
  "mesmer.mantra-of-earth": MANTRA_OF_EARTH,
  "mesmer.mantra-of-frost": MANTRA_OF_FROST,
  "mesmer.mantra-of-lightning": MANTRA_OF_LIGHTNING,
  "mesmer.mantra-of-signets": MANTRA_OF_SIGNETS,
  "mesmer.mantra-of-inscriptions": MANTRA_OF_INSCRIPTIONS,
  "mesmer.mantra-of-persistence": MANTRA_OF_PERSISTENCE,
  "mesmer.elemental-resistance": ELEMENTAL_RESISTANCE,
  "mesmer.physical-resistance": PHYSICAL_RESISTANCE,
};
