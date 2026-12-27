/**
 * Skills' signature looks (#5272, ADR-0070): a skill named here draws its
 * own art, chosen from its name and description, on top of the type
 * language of docs/art/3191-skill-visuals.md. Render only: every timing
 * comes from the snapshot and the skill catalog, never the wire.
 */

import { type CreatureLook, findStatusDefinition, getSkill } from "@vibewars/game-core";
import type {
  ApplyStatusEffect,
  MaintainStatusEffect,
  PulseRule,
  Skill,
  SkillProfession,
  SkillType,
} from "@vibewars/game-core";

import type { CastBeat } from "./attack-clock.js";
import { capeJumped } from "./cape-motion.js";
import type { SignatureStrike } from "./combat-feedback.js";
import { type Box, overlaps } from "./graphics-cull.js";
import type { GuardBeat, TurnBeat } from "./guard-beats.js";
import { ELEMENTALIST_SIGNATURES } from "./signatures/elementalist.js";
import { MONK_SIGNATURES } from "./signatures/monk.js";
import { NECROMANCER_SIGNATURES } from "./signatures/necromancer.js";
import { MESMER_SIGNATURES } from "./signatures/mesmer.js";
import { RITUALIST_SIGNATURES } from "./signatures/ritualist.js";
import { WARRIOR_SIGNATURES } from "./signatures/warrior.js";
import { RANGER_SIGNATURES } from "./signatures/ranger.js";
import { ASSASSIN_SIGNATURES } from "./signatures/assassin.js";
import { PARAGON_SIGNATURES } from "./signatures/paragon.js";
import { DERVISH_SIGNATURES } from "./signatures/dervish.js";
import { COMMON_SIGNATURES } from "./signatures/common.js";

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** What a pulse area's art paints with: a Phaser Graphics fits. */
export interface SignaturePainter {
  fillStyle(colour: number, alpha: number): unknown;
  fillCircle(x: number, y: number, radius: number): unknown;
  fillPoints(points: readonly Point[], closeShape: boolean): unknown;
  strokePoints(points: readonly Point[], closeShape: boolean): unknown;
  fillTriangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number): unknown;
  lineStyle(width: number, colour: number, alpha: number): unknown;
  lineBetween(x0: number, y0: number, x1: number, y1: number): unknown;
  strokeCircle(x: number, y: number, radius: number): unknown;
}

/** One frame of a pulse area, as its art sees it. */
export interface GroundPulseFrame {
  /** Its centre, world px, lifted by its layer's height. */
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  /** The match clock now, and when the area began and ends, s. */
  readonly clock: number;
  readonly startedAt: number;
  readonly endsAt: number;
  /** When each of its pulses lands, match clock s (`pulseTimes`). */
  readonly pulses: readonly number[];
  readonly reducedMotion: boolean;
  /** Varies one area's art from the next: its debris, its scorch's shape. */
  readonly seed: number;
}

/** A pulse ground effect's own look, drawn each frame from its pulse schedule. */
export interface GroundPulseArt {
  /** Paints what lies on the ground this frame: over its pool, under its edge. */
  paintGround(painter: SignaturePainter, frame: GroundPulseFrame): void;
  /** Paints a strike's light this frame: over the area's edge and flames, under bodies. */
  paintBurst(painter: SignaturePainter, frame: GroundPulseFrame): void;
  /** Paints what flies this frame: over bodies, like a shot. */
  paintAir(painter: SignaturePainter, frame: GroundPulseFrame): void;
  /** Paints what it leaves on the ground at `alpha`, once the area is gone. */
  paintAftermath(painter: SignaturePainter, frame: GroundPulseFrame, alpha: number): void;
  /** The share of its pool's alpha it keeps this frame: dimmed under what the art lays down. */
  poolShare(frame: GroundPulseFrame): number;
  /** How long that aftermath takes to fade out, s. */
  readonly aftermathSeconds: number;
  /** The camera's jolt as a pulse lands on screen: ms, and a share of the view; none at 0. */
  readonly shake: Shake;
  /** Whether it draws its own fire in place of a fire area's tongues (#5280). */
  readonly ownFire: boolean;
  /** Everything it may paint for an area at `x`, `y`, world px. */
  bounds(x: number, y: number, radius: number): Box;
}

/** One frame of a ward or other still ground effect (#5299), as its art sees it: a pulse area's without pulses. */
export type GroundAuraFrame = Omit<GroundPulseFrame, "pulses">;

/** A ground effect's own look when it never pulses (#5299): a ward, drawn each frame for its life. */
export interface GroundAuraArt {
  /** Paints what lies on the ground this frame: over its pool, under its edge. */
  paintGround(painter: SignaturePainter, frame: GroundAuraFrame): void;
  /** Paints its boundary this frame, over the pool's edge and under bodies: who is inside. */
  paintEdge(painter: SignaturePainter, frame: GroundAuraFrame): void;
  /** Paints what it leaves on the ground at `alpha`, once the area is gone. */
  paintAftermath(painter: SignaturePainter, frame: GroundAuraFrame, alpha: number): void;
  /** The share of its pool's alpha it keeps this frame: dimmed under what the art lays down. */
  poolShare(frame: GroundAuraFrame): number;
  /** How long that aftermath takes to fade out, s. */
  readonly aftermathSeconds: number;
  /** Everything it may paint for an area at `x`, `y`, world px. */
  bounds(x: number, y: number, radius: number): Box;
}

/** A camera jolt: ms, and a share of the view. */
export interface Shake {
  readonly ms: number;
  readonly intensity: number;
}

/** One frame of a signature skill's cast (#5279), as its art sees it. */
export interface CastFrame {
  /** The caster's hand (its weapon's far end) and feet, world px, lifted by its layer. */
  readonly hand: Point;
  readonly feet: Point;
  /**
   * The way the caster faces, a unit vector (#5555): the simulation turns it
   * to its cast target, so a weapon spell lays its chain toward the bearer.
   */
  readonly facing: Point;
  /** Where the cast is: growing, just let go, or stopped short. */
  readonly beat: CastBeat;
  /**
   * The feet of the fresh corpses the skill will exploit (#5407), nearest
   * first, as `castCorpses` picked them as the cast began; `[]` for a skill
   * that needs none.
   */
  readonly corpses: readonly Point[];
  /** The match clock now, s. */
  readonly clock: number;
  readonly reducedMotion: boolean;
  readonly seed: number;
}

/** What `castCorpses` reads off a body. */
export interface CorpseBody {
  readonly position: Point;
  readonly layer: number;
  readonly dead: boolean;
  readonly exploited: boolean;
  readonly creatureLook: CreatureLook | undefined;
}

/**
 * The fresh corpses a cast from `casterFeet` on `layer` calls (#5407): within
 * `radius` on the caster's layer, nearest first, the nearest alone unless
 * `all`. Fresh as the client sees `isFreshCorpse`: dead, not exploited, and
 * a body or a flesh golem, the one creature that leaves a corpse.
 */
export function castCorpses(
  actors: readonly CorpseBody[],
  casterFeet: Point,
  layer: number,
  radius: number,
  all: boolean,
): Point[] {
  const fresh = actors
    .filter(
      (actor) =>
        actor.dead &&
        !actor.exploited &&
        actor.layer === layer &&
        (actor.creatureLook === undefined || actor.creatureLook === "flesh-golem"),
    )
    .map((actor) => ({
      at: actor.position,
      away: Math.hypot(actor.position.x - casterFeet.x, actor.position.y - casterFeet.y),
    }))
    .filter((corpse) => corpse.away <= radius)
    .sort((a, b) => a.away - b.away)
    .map((corpse) => corpse.at);
  return all ? fresh : fresh.slice(0, 1);
}

/** What `exploitedBy` reads off a body: a corpse's, and who it is. */
export interface ExploitBody extends CorpseBody {
  readonly id: string;
}

/**
 * The feet of the corpse a strike from `casterFeet` on `layer` exploited
 * (#5411): one fresh in `before` and exploited in `after`, within
 * `radius`, the nearest if two turned at once. The sim never names it, so
 * the turn is the only cue. `undefined` for none: a sacrifice instead.
 */
export function exploitedBy(
  before: readonly ExploitBody[],
  after: readonly ExploitBody[],
  casterFeet: Point,
  layer: number,
  radius: number,
): Point | undefined {
  const fresh = new Set(
    before.filter((body) => body.dead && !body.exploited).map((body) => body.id),
  );
  let nearest: { at: Point; away: number } | undefined;
  for (const body of after) {
    if (!body.dead || !body.exploited || body.layer !== layer || !fresh.has(body.id)) {
      continue;
    }
    const away = Math.hypot(body.position.x - casterFeet.x, body.position.y - casterFeet.y);
    if (away <= radius && (nearest === undefined || away < nearest.away)) {
      nearest = { at: body.position, away };
    }
  }
  return nearest?.at;
}

/** What `diedWearing` reads off a body: who it is, whether it stands, and what it wears. */
export interface MortalBody {
  readonly id: string;
  readonly dead: boolean;
  readonly statuses: readonly { readonly id: string }[];
}

/**
 * The one body that wore `statusId` alive in `before` and is dead in
 * `after` (#6116), by id; `undefined` for none, and for two, since a status
 * drawn names no caster to tell them apart.
 */
export function diedWearing(
  statusId: string,
  before: readonly MortalBody[],
  after: readonly MortalBody[],
): string | undefined {
  const wore = new Set(
    before
      .filter((body) => !body.dead && body.statuses.some(({ id }) => id === statusId))
      .map((body) => body.id),
  );
  const died = after.filter((body) => body.dead && wore.has(body.id));
  return died.length === 1 ? died[0]?.id : undefined;
}

/**
 * A shadow step (#5411): from `previousFeet` to `feet` when a body of
 * `radius` moved further than a walk can, the cape's rule; `undefined`
 * for a walk.
 */
export function stepOf(
  previousFeet: Point,
  feet: Point,
  radius: number,
): { readonly from: Point; readonly to: Point } | undefined {
  const moved = Math.hypot(feet.x - previousFeet.x, feet.y - previousFeet.y);
  return capeJumped(moved, radius) ? { from: previousFeet, to: feet } : undefined;
}

/** What `closestMinion` reads off a body. */
export interface OwnedBody {
  readonly position: Point;
  readonly ownerId: string | undefined;
  readonly dead: boolean;
}

/**
 * The feet of the living creature `ownerId` owns closest to `feet` (#5408),
 * where Infuse Condition's stub points; `undefined` when it owns none.
 */
export function closestMinion(
  actors: readonly OwnedBody[],
  ownerId: string,
  feet: Point,
): Point | undefined {
  let closest: Point | undefined;
  let best = Infinity;
  for (const actor of actors) {
    if (actor.ownerId !== ownerId || actor.dead) {
      continue;
    }
    const away = Math.hypot(actor.position.x - feet.x, actor.position.y - feet.y);
    if (away < best) {
      best = away;
      closest = actor.position;
    }
  }
  return closest;
}

/** A skill's cast in place of the generic hand glow; the cast bar stays. */
export interface CastArt {
  /** Paints what lies on the ground round the caster: under bodies. */
  paintGround(painter: SignaturePainter, frame: CastFrame): void;
  /** Paints what is in the caster's hands: over bodies. */
  paintAir(painter: SignaturePainter, frame: CastFrame): void;
}

/** One frame of a signature shot in flight (#5279), as its art sees it. */
export interface ProjectileFrame {
  /** Where it left, where it lands and where it is, world px, lifted. */
  readonly from: Point;
  readonly to: Point;
  readonly at: Point;
  /** Its heading, radians, and how far through its flight it is, 0..1. */
  readonly heading: number;
  readonly t: number;
  readonly flightSeconds: number;
  /** The match clock now, s. */
  readonly clock: number;
  readonly reducedMotion: boolean;
  readonly seed: number;
}

/** A skill's shot in place of its sprite. */
export interface ProjectileArt {
  /** Paints its shadow on the ground under it: under bodies. */
  paintGround(painter: SignaturePainter, frame: ProjectileFrame): void;
  /** Paints the shot itself and its trail: over bodies, like any shot. */
  paintAir(painter: SignaturePainter, frame: ProjectileFrame): void;
  /** Paints over the shot's sprite (#5756): what sits on the head itself. Only for an attack skill's shot, which keeps its sprite. */
  paintOver?(painter: SignaturePainter, frame: ProjectileFrame): void;
  /** Whether an attack skill's shot flies without its sprite (#5932): a swing sent as a shot. `paintAir` is then all of it. */
  readonly noSprite?: true;
  /**
   * The box it draws in past its flown line, world px (#5499): a lob's apex
   * or a call to its target, so the scene does not cull it while on screen.
   */
  bounds?(frame: ProjectileFrame): Box;
}

/** A body a signature strike landed on, as its art sees it. */
export interface ImpactHit {
  /** The body's feet, world px, lifted, and how tall it stands, px. */
  readonly at: Point;
  readonly tall: number;
  /** The way it faces, a unit vector (#5374): a curse's snap starts at the limb it waits on. */
  readonly facing: Point;
  /** How many damage events it took: two for a bonus strike. */
  readonly damage: number;
  /** Whether this strike set it Burning. */
  readonly burned: boolean;
  /**
   * How many heal events it took: two for a bonus heal (#5368), 0 for none.
   * The Divine Favor heal is not one of them (#5433).
   */
  readonly healed: number;
  /** The health those heals gave in all (#5368). */
  readonly healedFor: number;
  /** How many of its statuses this strike took off it (#5368). */
  readonly removed: number;
  /** How many of those were hexes (#5395). */
  readonly removedHexes: number;
  /** How many of those were enchantments (#5436): a release's motes, not a cleanse. */
  readonly removedEnchantments: number;
  /** The status ids it lost, in event order (#5486): Hypochondria's beads take each giver's own. */
  readonly removedIds: readonly string[];
  /** How many `health-loss` events it took (#5374): Order of Apostasy's price on its caster. */
  readonly healthLost: number;
  /** How many `energy-loss` events it took (#5426): a Visage's motes off each foe it drained. */
  readonly energyLost: number;
  /** Whether it gained Energy in this strike (#5476): Power Return's refund to the foe it cut. */
  readonly energyGained: boolean;
  /** The status ids this strike gave it, in event order (#5378): a plague's motes, a clot's colour. */
  readonly applied: readonly string[];
  /**
   * How many enchantments it wore as the strike reached the client (#5384),
   * read from the snapshot once: Desecrate's damage counts them, and no
   * event does.
   */
  readonly enchantments: number;
  /**
   * The first condition in its status list as the strike reached the
   * client (#5413), read from the snapshot once, as `enchantments` is:
   * Discord's right half takes its cue.
   */
  readonly firstCondition: string | undefined;
  /**
   * Whether it is a minion or a spirit (#6035), read from the body it is drawn
   * on, so one the strike killed counts: Banishing Strike's ray lands on it.
   */
  readonly summoned: boolean;
  /** Whether this strike knocked it down. */
  readonly knocked: boolean;
  /**
   * Whether this strike put a status with a look of its own (`onBody`) on
   * it: a hex going on, rather than the burst it ends in (#5296).
   */
  readonly marked: boolean;
  /** Whether this strike cut its cast or swing short (#5373): only then does an interrupt snap. */
  readonly interrupted: boolean;
  /** Whether this strike raised it from the dead (#5383). */
  readonly raised: boolean;
  /** Whether it is the body the skill was used on (#5413), never the caster. */
  readonly targeted: boolean;
  /** Whether a blow was blocked on it (#5499): Splinter Shot's burst, read from the message's `attack-blocked`. */
  readonly blocked: boolean;
  /** Whether a blow of it crit on this body (#5506): Keen Arrow's glint, read from the `damage` event's `critical`. */
  readonly critical: boolean;
  /**
   * Whether it was dead in the snapshot when the strike was added, or has
   * died since (#5421): a hex's end trigger fires on death too, at a corpse.
   */
  readonly dead: boolean;
}

/** One frame of a signature strike (#5279), as its art sees it. */
export interface ImpactFrame {
  /** The area's centre, or the first body's feet, world px, lifted. */
  readonly at: Point;
  /** The area's radius, or a body's. */
  readonly radius: number;
  /** The caster's hand, world px, lifted; `undefined` once it has gone. */
  readonly caster: Point | undefined;
  /** The caster's feet, world px, lifted as `caster` is; `undefined` exactly when it is (#5340). */
  readonly casterFeet: Point | undefined;
  readonly hits: readonly ImpactHit[];
  /** Whether the caster gained energy from it. */
  readonly energy: boolean;
  /**
   * Whether it lengthened its caster's recharge (#5502): a `recharge-lengthened`
   * on the caster, as Rage of the Ntouka's trigger puts on each adrenal use.
   */
  readonly lengthened: boolean;
  /** The longest Burning it set, s; 0 for none. */
  readonly burnSeconds: number;
  /** The health the caster gave up for it, summed (#5383); 0 for none. */
  readonly casterPaid: number;
  /** Whether it took Energy from its own caster (#5466): Ether Lord's shed. */
  readonly casterLost: boolean;
  /** The status ids it gave its own caster, in event order (#5486): Signet of Midnight's Blind. */
  readonly casterApplied: readonly string[];
  /** The status ids it took off its own caster, in event order (#5757): a Dervish attack's spent enchantment. */
  readonly casterRemoved: readonly string[];
  /**
   * How many enchantments its caster wore as the strike reached the client
   * (#6035), read from the snapshot once, as a hit's are; 0 with the caster
   * unseen. Mystic Sweep's lit edge.
   */
  readonly casterEnchantments: number;
  /**
   * Where the minion or binding spirit its message destroyed last stood
   * (#5408, #5681), as Feast for the Dead spends one and Rupture Soul
   * another: found after it has left; `undefined` for none.
   */
  readonly spent: Point | undefined;
  /**
   * The feet of the corpse it exploited (#5411), as Soul Feast takes one:
   * the one whose ink turned as it landed; `undefined` for none seen.
   */
  readonly exploited: Point | undefined;
  /** Where its caster shadow stepped from and landed (#5411); `undefined` for none seen. */
  readonly step: { readonly from: Point; readonly to: Point } | undefined;
  /**
   * The feet of the body it came from (#5414), where the scene can tell: the
   * Tainted Flesh bearer a melee attacker struck, or the foe a Sand Shards
   * swing did (#6018); `undefined` for none seen.
   */
  readonly source: Point | undefined;
  /**
   * Where its caster shouted from and which way it faced (#5503): its feet,
   * lifted as `casterFeet`, its facing and its radius, where the shout ring
   * starts, pinned on the strike's first frame so a bark stays on the ring,
   * which stays where the caster stood.
   * `undefined` if the caster was never seen.
   */
  readonly shoutedFrom:
    { readonly at: Point; readonly facing: Point; readonly radius: number } | undefined;
  /**
   * Whether its caster wore a shout or a chant on the strike's first frame, or
   * its skill's use had just ended one (#5990): Signet of Aggression's
   * condition, as no event says it paid.
   */
  readonly casterWordSpent: boolean;
  /**
   * Its caster's weapon: its tip, world px, lifted, as a cast's `hand` is, and
   * the hand that grips it, for a mark that stays on the weapon after the cast
   * (#5990); `undefined` once it has gone, knocked down, or holding nothing.
   */
  readonly casterWeapon: { readonly tip: Point; readonly grip: Point } | undefined;
  /** Whether its caster was knocked down when its message arrived (#5503): I Meant to Do That's wedge. */
  readonly casterDown: boolean;
  /**
   * The feet of its caster's dead allies in compass range as it arrived
   * (#5503), where each is drawn now, for an art that `wantsFallen`; one
   * raised or gone is dropped. `[]` for any other.
   */
  readonly fallen: readonly Point[];
  /** How long since it landed, s. */
  readonly age: number;
  readonly reducedMotion: boolean;
  readonly seed: number;
}

/** A skill's strike in place of the generic impact mark; numbers and flashes stay. */
export interface ImpactArt {
  /**
   * Whether this art paints anything for `strike`; absent means always. An
   * art that declines a message leaves it to the generic marks (#5921).
   */
  takes?(strike: SignatureStrike): boolean;
  /** How long it plays, s: past this it is dropped. */
  life(frame: ImpactFrame): number;
  /** Paints what lies on the ground: under bodies. */
  paintGround(painter: SignaturePainter, frame: ImpactFrame): void;
  /** Paints what bursts up and flies: over bodies. */
  paintAir(painter: SignaturePainter, frame: ImpactFrame): void;
  /** The camera's jolt as it lands on screen, if any. */
  readonly shake?: Shake;
  /** Everything it may paint for a strike at `x`, `y`, `radius` across, world px. */
  bounds(x: number, y: number, radius: number): Box;
  /** What it paints around the caster's hand `hand`, world px, for an art that draws there after the land (#5403). */
  casterBounds?(hand: Point): Box;
  /** What it paints round the minion or binding spirit its message spent (#5408, #5681), where that stood. */
  spentBounds?(spent: Point): Box;
  /**
   * What it paints from the corpse it exploited (#5411) to its caster's
   * hand, `undefined` once gone; for an art drawn there, a thread between.
   */
  exploitedBounds?(exploited: Point, hand: Point | undefined): Box;
  /**
   * What it paints from its caster's hand, `undefined` once gone, to the
   * dead allies it found (#5503): I Will Avenge You's threads.
   */
  fallenBounds?(fallen: readonly Point[], hand: Point | undefined): Box;
  /** What it paints round where its caster stepped from (#5411); for an art drawn there. */
  stepBounds?(from: Point): Box;
  /** What it paints round the body it came from (#5414); for an art drawn from there. */
  sourceBounds?(source: Point): Box;
  /**
   * What it paints round any one hit's feet `at` (#5486), for an art whose
   * hits lie past `bounds`: Mirror of Disenchantment's splash has no radius.
   */
  hitBounds?(at: Point): Box;
  /**
   * Whether it plays on the body it was cast on when nothing happened to it
   * (#5368): a heal on a full-health ally sends no event, and still lands
   * there with every count 0. Only for an art that draws that case: any
   * other would play its full look on a blocked or missed strike.
   */
  readonly emptyTarget?: true;
  /**
   * Whether it plays at its caster for a strike that only gave the caster
   * Energy and hit nobody (#5386): an Ether sash's beat. Only for an art
   * that draws that case: any other would start playing on every such strike.
   */
  readonly energyOnly?: true;
  /**
   * Whether it plays at its caster for a strike that only lengthened the
   * caster's recharge and hit nobody (#5502): Rage of the Ntouka's flick. Only
   * for an art that draws that case, as `energyOnly`.
   */
  readonly lengthenOnly?: true;
  /**
   * Whether it plays at its caster for a strike that only took Energy from
   * the caster and hit nobody (#5517): Marksman's Wager lost. Only for an
   * art that draws that case, as `energyOnly`.
   */
  readonly casterLostOnly?: true;
  /**
   * Whether it plays at its caster for a strike that only removed a status
   * from its caster and hit nobody (#5757): a Dervish's release on a whiff, Ebon Dust Aura's
   * cure (#5995), Signet of Malice's (#6044).
   * Only for an art that draws that case.
   */
  readonly casterRemovedOnly?: true;
  /**
   * Whether it plays at its caster for a strike in which only a status of its
   * caster expired and which hit nobody (#6018): Shield of Force catching a
   * shot. Only for an art that draws that case, as `casterRemovedOnly`.
   */
  readonly casterExpiredOnly?: true;
  /**
   * Whether it comes from the body its caster's swing of the same tick struck
   * (#6018), fed as `source`: Sand Shards' shards. `undefined` there when
   * that swing did not strike exactly one body this strike leaves out.
   */
  readonly fromSwing?: true;
  /**
   * Whether it plays at its caster for a strike that only shadow stepped its
   * caster and hit nobody (#6008): Shadow Fang's return. Only for an art that
   * draws that case, as `energyOnly`.
   */
  readonly steppedOnly?: true;
  /**
   * Whether a body this strike only took statuses off is one of its hits
   * (#5374): Order of Apostasy's tear. Only for an art that draws that case:
   * any other would start playing on every body a strip touched.
   */
  readonly removalHits?: true;
  /**
   * Whether a body this strike only drained of energy is one of its hits
   * (#5426): a Visage's adjacent foes. Only for an art that draws that case:
   * any other, as Guilt's stolen motes, plays on a strike with no hit.
   */
  readonly energyLossHits?: true;
  /**
   * Whether a body this strike only gave Energy is one of its hits (#5890):
   * Never Give Up!'s hurt allies. Only for an art that draws that case: any
   * other, as Power Return's refund (#5476), counts it on a body the strike
   * touched.
   */
  readonly energyGainHits?: true;
  /** Whether it reads its caster's dead allies (#5503): the scene finds `fallen` only for these. */
  readonly wantsFallen?: true;
  /**
   * The status whose bearer it comes from (#5647): the one body wearing it
   * from the strike's caster, found in the snapshot as the strike arrives
   * and fed as the frame's `source`. Ancestors' Rage's pulse names no bearer.
   */
  readonly bearerStatus?: string;
  /**
   * The status whose bearer's death it pays for (#6116): the one body that
   * wore it alive in the snapshot before and is dead now, fed as the frame's
   * `source`. A death ends the status before its message, so `bearerStatus`
   * finds nobody. Reaper's Mark's payoff names no corpse.
   */
  readonly diedBearer?: string;
}

/** One frame of a signature status on a body (#5283), as its art sees it. */
export interface OnBodyFrame {
  /**
   * The status this look is drawn for (#5466): Ether Lord's two halves share
   * one look and are told apart by it.
   */
  readonly statusId: string;
  /** The body's feet, world px, lifted by its layer. */
  readonly at: Point;
  /** How tall the body stands, and its radius: world px. */
  readonly tall: number;
  readonly radius: number;
  /** The way it walks, a unit vector, while it moves; `undefined` standing still. */
  readonly moving: Point | undefined;
  /**
   * The way it faces, a unit vector, kept while it stands (#5374): a curse
   * waits on the striking hand, the one toward it.
   */
  readonly facing: Point;
  /** The match clock now, s. */
  readonly clock: number;
  /** When the status was applied and runs out, match clock s; `null` for one with no end. */
  readonly startedAt: number | null;
  readonly endsAt: number | null;
  readonly reducedMotion: boolean;
  /**
   * The body's latest block or miss while it stands, its 250 ms (#5392): a
   * Protection guard flares on it. `undefined` with none standing.
   */
  readonly guardBeat: GuardBeat | undefined;
  /**
   * The body's latest reversal turn while it stands, its 0.6 s (#5394): a
   * hook worn or just spent opens on the chest. `undefined` with none.
   */
  readonly turnBeat: TurnBeat | undefined;
  /**
   * Every status id the body wears this frame, sorted as its looks are
   * painted (#5386): the Ether sash draws one ribbon for all of them.
   */
  readonly worn: readonly string[];
  /**
   * When each status in `worn` was applied, as `startedAt` (#6091); `null`
   * for one with no end or renewed while it stayed on, whose growing in is
   * over: the zeals' one wash sums how far each has grown.
   */
  readonly wornStartedAt: ReadonlyMap<string, number | null>;
  /**
   * The body's cast bar, 0..1, already slowed by the simulation; `null`
   * while it is not casting (#5421): Migraine's drag bar doubles it.
   */
  readonly castProgress: number | null;
  /**
   * The type of the skill the body is casting; `null` while it is not
   * casting (#5425): Confusing Images drags all but an attack.
   */
  readonly castType: SkillType | null;
  /**
   * The id of the skill the body is casting; `null` while it is not casting
   * (#5436): Divine Spirit pays only for a Monk spell's cast.
   */
  readonly castSkillId: string | null;
  /**
   * When the body last swung into an `attack-backfired` as the attacker,
   * match clock s; `null` if it never did (#5425): Calculated Risk's flinch.
   */
  readonly backfiredAt: number | null;
  /**
   * When the body's own message under this status's skill last fired, its
   * cast and recasts aside, match clock s; `null` if it never did (#5951):
   * Dark Apostasy's strip flares its hone.
   */
  readonly firedAt: number | null;
  /**
   * When this status's end last moved forward by a second or more while it
   * stayed worn, match clock s; `null` if it never did (#5421): Recurring
   * Insecurity's silent reapply.
   */
  readonly renewedAt: number | null;
  /**
   * The skill whose use ended this status, from its `status-expired` in that
   * skill's message; `null` while worn, run out or stripped (#5476): a
   * Symbolic Posture or an Echo spent lights.
   */
  readonly spentBy: string | null;
  /**
   * Whether a swing or arrow ended this status, from its `status-expired` in
   * that swing's `cause: "weapon"` message; `false` while worn, run out,
   * stripped or spent by a skill (#5485): Enraging Charge thrown by a hit.
   */
  readonly endedBySwing: boolean;
  /**
   * The body's Health, 0..1, as its bar draws it (#6039): Shroud of Distress
   * lights its edge while its block stands.
   */
  readonly health: number;
  /**
   * The skill of its body's own that took this status off, from the
   * `status-removed` in that skill's message; `null` while worn, run out,
   * spent by a use or stripped by another (#5994): a Dervish's enchantment
   * under her release ends without an end beat.
   */
  readonly releasedBy: string | null;
  /**
   * Whether this status went stopping a knockdown, from its `status-removed`
   * in the message of a skill that knocks down; `false` while worn, run out,
   * spent or stripped (#6017): Fleeting Stability's sole breaks in two.
   */
  readonly stoppedKnockdown: boolean;
  /** Whether it carries any hex this frame (#5384): Well of Darkness' veil is only on those. */
  readonly hexed: boolean;
  /**
   * The feet of the living minion its body owns closest to it (#5408), for
   * an art that `wantsMinion`; `undefined` for any other, or with none.
   */
  readonly minion: Point | undefined;
  /**
   * How many creatures wear a stayed eye kept by its body (#5412), the
   * minions Verata bound to it, for an art that `wantsBound`; 0 for any other.
   */
  readonly bound: number;
  /**
   * Its body's weapon tip, world px, lifted, where the renderer draws it this
   * frame (#5502), for an art that `wantsTip`: a signet held in the blade.
   * `undefined` for any other, knocked down, or holding nothing.
   */
  readonly tip: Point | undefined;
  /** Its body's and its status's, so two bodies never move as one. */
  readonly seed: number;
}

/** A status's look on the body that carries it, on top of its category ring. */
export interface OnBodyArt {
  /** Paints what lies at its feet: under the body, inside its ring. */
  paintUnder(painter: SignaturePainter, frame: OnBodyFrame): void;
  /** Paints what is on and round the body: over it, under its bars and name. */
  paintOver(painter: SignaturePainter, frame: OnBodyFrame): void;
  /** Everything it may paint for a body at `x`, `y`, `tall` high and `radius` round, world px. */
  bounds(x: number, y: number, tall: number, radius: number): Box;
  /** Its end beat (#5313) as the status leaves a living body; without one the look just goes. */
  readonly end?: OnBodyEnd;
  /** Whether it points at its body's closest minion (#5408): the scene finds `minion` only for these. */
  readonly wantsMinion?: true;
  /** Whether it counts the minions its body keeps by the eye (#5412): the scene finds `bound` only for these. */
  readonly wantsBound?: true;
  /** Whether it hangs on its body's weapon tip (#5502): the scene finds `tip` only for these. */
  readonly wantsTip?: true;
}

/**
 * A look's last moment on a body (#5313): played once its status drops out of
 * the snapshot, from the last frame it was worn, following the body.
 */
export interface OnBodyEnd {
  /** How long it plays, s. */
  readonly seconds: number;
  /**
   * Paints it `t` of the way through, 0..1: over the body, inside the art's
   * bounds plus a fall. `frame` tells how it ended, read afresh each frame:
   * `spentBy`, `endedBySwing`, `releasedBy` and `stoppedKnockdown`.
   */
  paint(painter: SignaturePainter, frame: OnBodyFrame, t: number): void;
}

/**
 * One frame of a standing nature spirit (#5607), as its skill's art sees it:
 * only what the snapshot already holds, never its life or time left.
 */
export interface SpiritBodyFrame {
  /** Its feet, world px, lifted by its layer. */
  readonly at: Point;
  /** The centre of the halo its figure draws, world px, bob and all (`stagHalo`). */
  readonly halo: Point;
  /** How tall its figure stands, px: its bar line is `at.y - tall - OVER_HEAD`. */
  readonly tall: number;
  /** How far its figure bobs down this frame, px; 0 under reduced motion. */
  readonly bob: number;
  readonly reducedMotion: boolean;
  readonly seed: number;
}

/**
 * A nature ritual's look on the spirit it plants (#5607): read by the scene
 * as `signatureOf(actor.creatureSkillId)?.spiritBody` for a living
 * `nature-spirit` body. Web only: the skill id is the body's, on the wire.
 */
export interface SpiritBodyArt {
  /** Paints the patch of changed land at its feet, `open` 0..1: on its layer's ground, under bodies. */
  paintPatch(painter: SignaturePainter, frame: SpiritBodyFrame, open: number): void;
  /** Paints the token on its ink disc at the halo: over bodies, facing the camera. */
  paintToken(painter: SignaturePainter, frame: SpiritBodyFrame): void;
  /** The patch's own earth: the clods its killed end throws are this colour. */
  readonly earth: number;
  /** Everything it, its arrival and its ends may paint, world px. */
  bounds(frame: SpiritBodyFrame): Box;
}

/** A skill's own look (#5272), on top of the type language of docs/art/3191-skill-visuals.md. */
export interface SkillSignature {
  /** A pulse ground effect: drawn each frame from its pulse schedule. */
  readonly groundPulse?: GroundPulseArt;
  /** A ground effect that never pulses, such as a ward (#5299): drawn each frame for its life. */
  readonly groundAura?: GroundAuraArt;
  /** Its cast, in the caster's hands and at its feet (#5279). */
  readonly cast?: CastArt;
  /** Its shot in flight (#5279). */
  readonly projectile?: ProjectileArt;
  /** Its strike on the bodies it hits (#5279). */
  readonly impact?: ImpactArt;
  /** Its status on the bodies that carry it (#5283). */
  readonly onBody?: OnBodyArt;
  /** What its hex's `casterStatus` wears on its caster (#5993): nothing unless declared. */
  readonly onBodyCaster?: OnBodyArt;
  /** The nature spirit it plants (#5607): the patch at its feet and the token in its halo. */
  readonly spiritBody?: SpiritBodyArt;
}

/** Skills' signature looks by skill id (#5330). */
export type SignatureTable = Readonly<Partial<Record<string, SkillSignature>>>;

/**
 * Each profession's table, `common` for skills with none (#5330). A slice
 * adds its entries to its art module's own table (#5775), never here, so
 * slices of different modules run in parallel.
 */
export const SIGNATURE_TABLES: Readonly<Record<SkillProfession, SignatureTable>> = {
  elementalist: ELEMENTALIST_SIGNATURES,
  monk: MONK_SIGNATURES,
  necromancer: NECROMANCER_SIGNATURES,
  mesmer: MESMER_SIGNATURES,
  ritualist: RITUALIST_SIGNATURES,
  warrior: WARRIOR_SIGNATURES,
  ranger: RANGER_SIGNATURES,
  assassin: ASSASSIN_SIGNATURES,
  paragon: PARAGON_SIGNATURES,
  dervish: DERVISH_SIGNATURES,
  common: COMMON_SIGNATURES,
};

export const SKILL_SIGNATURES: SignatureTable = {
  ...ELEMENTALIST_SIGNATURES,
  ...MONK_SIGNATURES,
  ...NECROMANCER_SIGNATURES,
  ...MESMER_SIGNATURES,
  ...RITUALIST_SIGNATURES,
  ...WARRIOR_SIGNATURES,
  ...RANGER_SIGNATURES,
  ...ASSASSIN_SIGNATURES,
  ...PARAGON_SIGNATURES,
  ...DERVISH_SIGNATURES,
  ...COMMON_SIGNATURES,
};

export function signatureOf(skillId: string): SkillSignature | undefined {
  return SKILL_SIGNATURES[skillId];
}

/**
 * The art an area of `skillId` draws (#5583): its pulse art, else its aura
 * art. A trap's aura is its laid thing, hidden information, so it draws only
 * for an `armed` area, one from the team's own trap list, and never on the
 * sprung pulse area everyone sees under the same id.
 */
export function areaArtOf(
  skillId: string,
  armed: boolean,
): GroundPulseArt | GroundAuraArt | undefined {
  const signature = signatureOf(skillId);
  if (signature?.groundPulse !== undefined) {
    return signature.groundPulse;
  }
  const trap = getSkill(skillId)?.effects.some(
    (effect) => effect.kind === "create-ground-effect" && effect.act.kind === "trap",
  );
  return armed || trap !== true ? signature?.groundAura : undefined;
}

/**
 * When each pulse of `skill`'s ground effect lands, match clock s, for an
 * area that began at `startedAt` (its `endsAt - durationSeconds`): none
 * for a skill whose ground effect does not pulse. Where the areas sit in
 * `if`s (#5995), as Mystic Sandstorm's 3 s and 6 s ones, the longest's: the
 * others keep its beat, and draw nothing past their own end.
 */
export function pulseTimes(skill: Skill, startedAt: number): number[] {
  const inIfs = skill.effects.flatMap((effect) => (effect.kind === "if" ? effect.effects : []));
  const [pulse] = [
    ...pulsesOf(skill.effects),
    ...pulsesOf(inIfs).sort((a, b) => b.count - a.count),
  ];
  if (pulse === undefined) {
    return [];
  }
  const { count, everySeconds, delaySeconds } = pulse;
  return Array.from({ length: count }, (_, k) => startedAt + delaySeconds + k * everySeconds);
}

/** The pulses of the ground effects among `effects`, in order. */
function pulsesOf(effects: Skill["effects"]): PulseRule[] {
  return effects.flatMap((effect) =>
    effect.kind === "create-ground-effect" && effect.act.kind === "pulse" ? [effect.act.pulse] : [],
  );
}

/**
 * Whether a strike paints anything in `view` (#5403): its hit's box, or the
 * box round its caster's hand for an art that draws there, or round any of
 * its hits for an art that asks (#5486).
 */
export function strikeSeen(art: ImpactArt, frame: ImpactFrame, view: Box): boolean {
  if (overlaps(art.bounds(frame.at.x, frame.at.y, frame.radius), view)) {
    return true;
  }
  if (
    art.spentBounds !== undefined &&
    frame.spent !== undefined &&
    overlaps(art.spentBounds(frame.spent), view)
  ) {
    return true;
  }
  if (
    art.exploitedBounds !== undefined &&
    frame.exploited !== undefined &&
    overlaps(art.exploitedBounds(frame.exploited, frame.caster), view)
  ) {
    return true;
  }
  if (
    art.sourceBounds !== undefined &&
    frame.source !== undefined &&
    overlaps(art.sourceBounds(frame.source), view)
  ) {
    return true;
  }
  if (
    art.fallenBounds !== undefined &&
    frame.fallen.length > 0 &&
    overlaps(art.fallenBounds(frame.fallen, frame.caster), view)
  ) {
    return true;
  }
  if (
    frame.hits.some((hit) => art.hitBounds !== undefined && overlaps(art.hitBounds(hit.at), view))
  ) {
    return true;
  }
  if (
    art.stepBounds !== undefined &&
    frame.step !== undefined &&
    overlaps(art.stepBounds(frame.step.from), view)
  ) {
    return true;
  }
  return (
    art.casterBounds !== undefined &&
    frame.caster !== undefined &&
    overlaps(art.casterBounds(frame.caster), view)
  );
}

/** The pulses that landed after `from` and by `to`, match clock s. */
export function pulsesBetween(pulses: readonly number[], from: number, to: number): number[] {
  return pulses.filter((pulse) => pulse > from && pulse <= to);
}

/** An effect as far as finding the statuses it applies goes: its kind, and the effects it holds. */
interface EffectTree {
  readonly kind: string;
  readonly effects?: readonly EffectTree[];
}

/** A status a skill gives its own caster, as Vampiric Spirit does (#5354). */
type CasterGainsStatusEffect = Extract<Skill["effects"][number], { kind: "caster-gains-status" }>;

/** A status a skill gives its caster's pet, as Strike as One does (#5666). */
type CompanionGainsStatusEffect = Extract<
  Skill["effects"][number],
  { kind: "companion-gains-status" }
>;

/** A ground effect a skill lays, as a well is (#5384): an aura gives its status to whoever stands in it. */
type GroundEffect = Extract<Skill["effects"][number], { kind: "create-ground-effect" }>;

/**
 * The statuses `skill` applies that are its own (#5283): every
 * `apply-status` among its effects, the one it maintains (#5352) and
 * every status it gives its caster (#5354), held ones too, every one it
 * gives its caster's pet (#5666), and the one its ground aura gives
 * those inside (#5384), and what any of those projects on allies (#5601),
 * but no condition, which a
 * great many skills share (Burning Speed sets you on fire). The pet's come
 * last (#5668): the first is the one the caster or the target wears.
 */
export function ownStatusesOf(skill: Skill): string[] {
  const found: string[] = [];
  const pets: string[] = [];
  const walk = (
    effect:
      | EffectTree
      | ApplyStatusEffect
      | MaintainStatusEffect
      | CasterGainsStatusEffect
      | CompanionGainsStatusEffect
      | GroundEffect,
  ): void => {
    if (
      (effect.kind === "apply-status" ||
        effect.kind === "maintain-status" ||
        effect.kind === "caster-gains-status" ||
        effect.kind === "companion-gains-status") &&
      "statusId" in effect
    ) {
      if (findStatusDefinition(effect.statusId)?.category !== "condition") {
        (effect.kind === "companion-gains-status" ? pets : found).push(effect.statusId);
      }
    } else if ("act" in effect) {
      if (
        effect.act.kind === "aura" &&
        findStatusDefinition(effect.act.aura.statusId)?.category !== "condition"
      ) {
        found.push(effect.act.aura.statusId);
      }
    } else if ("effects" in effect) {
      effect.effects.forEach(walk);
    }
  };
  skill.effects.forEach(walk);
  // What a found status projects on others wears its look too (#5601):
  // Protector's Defense's block on each ally.
  for (const id of [...found, ...pets]) {
    const projected = findStatusDefinition(id)?.projectsAura?.statusId;
    if (projected !== undefined) {
      found.push(projected);
    }
  }
  return [...new Set([...found, ...pets])];
}

/** The skill whose `onBody` art each status wears, built once from the catalog (#5283). */
const ON_BODY_SKILL = new Map<string, string>(
  Object.entries(SKILL_SIGNATURES).flatMap(([skillId, signature]) => {
    const skill = getSkill(skillId);
    if (signature?.onBody === undefined || skill === undefined) {
      return [];
    }
    return ownStatusesOf(skill).map((statusId) => [statusId, skillId] as const);
  }),
);

/**
 * The skill whose `onBodyCaster` art each `casterStatus` wears (#5993). Only
 * of the skills that declare one: Life Siphon's regeneration must not wear
 * the hex's own mark on the Necromancer.
 */
const ON_BODY_CASTER_SKILL = new Map<string, string>(
  Object.entries(SKILL_SIGNATURES).flatMap(([skillId, signature]) => {
    const skill = getSkill(skillId);
    if (signature?.onBodyCaster === undefined || skill === undefined) {
      return [];
    }
    return ownStatusesOf(skill).flatMap((statusId) => {
      const casterStatus = findStatusDefinition(statusId)?.casterStatus;
      return casterStatus === undefined ? [] : [[casterStatus, skillId] as const];
    });
  }),
);

/** The `onBody` or `onBodyCaster` art a status wears on a body, and the skill it is that skill's for. */
export function onBodyOf(statusId: string): { skillId: string; art: OnBodyArt } | undefined {
  const own = ON_BODY_SKILL.get(statusId);
  const skillId = own ?? ON_BODY_CASTER_SKILL.get(statusId);
  const signature = skillId === undefined ? undefined : signatureOf(skillId);
  const art = own === undefined ? signature?.onBodyCaster : signature?.onBody;
  return skillId === undefined || art === undefined ? undefined : { skillId, art };
}
