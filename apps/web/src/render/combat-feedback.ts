import {
  type CreatureLook,
  distanceWithinRange,
  findStatusDefinition,
  getSkill,
  isWeaponId,
  RANGE_COMPASS,
  vec2,
  WEAPONS,
} from "@vibewars/game-core";
import type { CombatMessage, MatchSnapshot } from "@vibewars/game-session";

import { floatingCueFor, type FloatingCue } from "../ui/combat-readouts.js";
import {
  ACTOR_RADIUS,
  AREA_FLASH_SECONDS,
  FLOATING_TEXT_OFFSET_X,
  FLOATING_TEXT_OFFSET_Y,
  FLOATING_TEXT_SECONDS,
  BEACON_BOLT_SECONDS,
  type BeaconBolt,
  SKILL_ARC_COLOUR,
  SKILL_ARC_SECONDS,
  SWING_FLASH_GAP,
  SWING_FLASH_SECONDS,
  teamColour,
  type AreaFlash,
  type FloatingText,
  type SwingFlash,
} from "./arena-snapshot.js";
import { impactsFor, particlesFor, type Impact, type ParticleBurst } from "./body-impacts.js";
import { favorDropsOf, SMITERS_BOON_STATUS, type FavorDrop } from "./favor-drops.js";
import {
  FLASH_SLIDE,
  FLASH_SLIDE_CRITICAL,
  FLASH_TINT,
  FLASH_TINT_CRITICAL,
  FLASH_TINT_TICK,
  slideAway,
  type BodyFlash,
} from "./body-reactions.js";
import { isSpiritLook } from "./creature-shape.js";
import { taintedSourceOf } from "./dark-chills.js";
import { eliteCastsIn, type EliteCast } from "./elite-moments.js";
import { elevationOf } from "./render-order.js";
import { shoutMarksFor, type ShoutMark } from "./shout-marks.js";
import { signetConsumedOf } from "./spirit-hexes.js";
import { destructionBurstOf, spiritTurnsOf, type DestructionBurst } from "./spirit-channel.js";
import { lifeBurstOf, spiritMendsOf, type LifeBurst } from "./spirit-menders.js";
import { minionBlowOf, type MinionBlow } from "./minion-blows.js";
import { SHOOTING_LOOKS } from "./projectiles.js";
import {
  BINDING_LOOK,
  restorationBurstOf,
  spiritShotOf,
  type RestorationBurst,
  type SpiritSeen,
  type SpiritShot,
} from "./spirit-bindings.js";
import { STEALS } from "./skill-locks.js";
import { onBodyOf, signatureOf, type ImpactArt } from "./skill-signatures.js";

/**
 * Combat events as floating text. Kept apart from the Phaser scene so it
 * can be tested without one: all it needs is somewhere to put the text.
 */

/** Where floating text and flashes go: the arena scene, or a test's recorder. */
export interface FloatingTextSink {
  addFloatingText(text: FloatingText): void;
  addAreaFlash(flash: AreaFlash): void;
  addSwingFlash(flash: SwingFlash): void;
  /** The Storm Beacon struck a body (#2694). */
  addBeaconBolt(bolt: BeaconBolt): void;
  /** An actor's swing struck twice: its off hand stabs too (#561). */
  struckTwice(actorId: string): void;
  /** A skill landed on these bodies (#1139). */
  addImpacts(impacts: readonly Impact[]): void;
  /** A skill healed, enchanted or hexed these bodies (#4662): their particles. */
  addParticleBursts(bursts: readonly ParticleBurst[]): void;
  /** A shout or chant went out (#3301). */
  addShoutMarks(marks: readonly ShoutMark[]): void;
  /** A body was struck (#3365): it flashes white and gives way a little. */
  addBodyFlash(flash: BodyFlash): void;
  /** A skill with a signature strike landed (#5279): its own look plays. */
  addSignatureStrike(strike: SignatureStrike): void;
  /** A message disabled skills (#5373): the lock layer reads its `skill-disabled` events. */
  addSkillLocks(message: CombatMessage): void;
  /** A message blocked or missed attacks (#5392): a Protection guard on the target flares. */
  addGuardBeats(message: CombatMessage): void;
  /** A message ended statuses by a skill use (#5476): a charm spent by it lights. */
  addSpentEnds(message: CombatMessage): void;
  /** A message whose damage a swing may have done (#6018). */
  addSwingHits(message: CombatMessage): void;
  /** A message turned blows into health on these bodies (#5394): a reversal's hook opens. */
  addTurnBeats(turned: ReadonlyMap<string, number>): void;
  /** A message's swing backfired on its attacker (#5425): a Calculated Risk it wears flinches. */
  addBackfires(message: CombatMessage): void;
  /** A skill's own message (#5951): a ward whose skill fired it flares. */
  addFired(message: CombatMessage): void;
  /** A message brought Divine Favor heals (#5433): each falls onto its body's brow. */
  addFavorDrops(drops: readonly FavorDrop[]): void;
  /** A minion's swing carried a look (#5416): its feed, its Bleeding, its master's price. */
  addMinionBlow(blow: MinionBlow): void;
  /** A message spread Disease (#5414): each catch walks the ground from its carrier. */
  addDiseaseRuns(runs: readonly DiseaseRun[]): void;
  /** Bodies used an elite (#5274): its sigil, and the local seat's punch and glow. */
  addEliteCasts(casts: readonly EliteCast[]): void;
  /** Binding spirits paid health for their auras (#5511): each crumbles and lights its mark. */
  addSpiritPayments(payments: readonly SpiritPayment[]): void;
  /** Binding spirits were killed (#5511): the snapped links at each. */
  addSpiritDeaths(ids: readonly string[]): void;
  /** Creatures ran out under the Signet of Ghostly Might (#5556): its collar springs open at each. */
  addSignetConsumed(ids: readonly string[]): void;
  /**
   * The binding spirit `id` as the scene last observed it, drawn or just gone (#5511): a payment,
   * or Wanderlust's knockdown (#5512), may kill it before its message is read.
   */
  seenSpirit(id: string): SpiritSeen | undefined;
  /** A shooting binding spirit's shot landed (#5512): its land on the target, its mark lit. */
  addSpiritShot(shot: SpiritShot): void;
  /** Restoration raised bodies as it ended (#5512): the urn tips and its ash runs to each. */
  addRestorationBurst(burst: RestorationBurst): void;
  /** Life healed allies as it ended (#5570): its urn's lid lifts and its ash rains on each. */
  addLifeBurst(burst: LifeBurst): void;
  /** Destruction hit foes as it ended (#5635): a shard flies out of its urn's mouth into each. */
  addDestructionBurst(burst: DestructionBurst): void;
  /** Gaze of Fury destroyed allied spirits (#5635): each leaves on the turn, its mark knocked off. */
  addSpiritTurns(ids: readonly string[]): void;
  /** Binding spirits whose heal a message is (#5570): each lights its mark. */
  lightSpirits(ids: readonly string[]): void;
}

/** A body a signature strike touched, by id, and what it did to it. */
export interface StrikeHit {
  readonly id: string;
  /** How many damage and life-steal events it took. */
  readonly damage: number;
  /** Whether it was set Burning. */
  readonly burned: boolean;
  /**
   * How many heal events it took, and the health they gave in all (#5368),
   * the Divine Favor heal left out (#5433): a pour is the spell's own heal.
   */
  readonly healed: number;
  readonly healedFor: number;
  /** How many of its statuses it lost (#5368): its `status-removed` events. */
  readonly removed: number;
  /** How many of those were hexes (#5395). */
  readonly removedHexes: number;
  /** How many of those were enchantments (#5436): a release's motes, not a cleanse. */
  readonly removedEnchantments: number;
  /** The status ids it lost (#5486): its `status-removed` events, in event order. */
  readonly removedIds: readonly string[];
  /** How many `health-loss` events it took (#5374). */
  readonly healthLost: number;
  /** How many `energy-loss` events it took (#5426). */
  readonly energyLost: number;
  /** Whether it gained Energy (#5476): an `energy-gain` on a body not the caster, Power Return's refund. */
  readonly energyGained: boolean;
  /** The status ids it was given (#5378): its `status-applied` events, in event order. */
  readonly applied: readonly string[];
  /** Whether it was knocked down. */
  readonly knocked: boolean;
  /** Whether this strike put a status with a look of its own (`onBody`) on it. */
  readonly marked: boolean;
  /** Whether it cut a cast or a swing of this body short (#5373): an interrupt that landed. */
  readonly interrupted: boolean;
  /** Whether it raised this body from the dead (#5383): its `resurrected` event. */
  readonly raised: boolean;
  /** Whether it is the body the skill was used on (#5413), its `skill-used` target, never the caster. */
  readonly targeted: boolean;
  /** Whether a blow of this strike was blocked on it (#5499): an `attack-blocked` on a body it touched. */
  readonly blocked: boolean;
  /** Whether a blow of this strike crit on it (#5506): a `damage` with `critical`, Keen Arrow's glint. */
  readonly critical: boolean;
}

/** A strike of a skill with a signature impact (#5279, ADR-0070), read from its message. */
export interface SignatureStrike {
  readonly skillId: string;
  readonly casterId: string;
  readonly area: { readonly x: number; readonly y: number; readonly radius: number } | undefined;
  /**
   * Whether it was cast on its caster, as Shockwave is: with no area and
   * nobody hit, it still plays, where its caster stands (#5336).
   */
  readonly onCaster: boolean;
  /** The bodies it touched, in the order first touched. */
  readonly hits: readonly StrikeHit[];
  /** Whether the caster gained energy from it. */
  readonly energy: boolean;
  /** Whether it lengthened its caster's recharge (#5502): Rage of the Ntouka's trigger. */
  readonly lengthened: boolean;
  /** The longest Burning it set, s; 0 for none. */
  readonly burnSeconds: number;
  /** The health its caster gave up for it (#5383): its `sacrifice` events on the caster, summed. */
  readonly casterPaid: number;
  /**
   * Whether it took Energy from its own caster (#5466), as Ether Lord's
   * cast does: an `energy-loss` on the caster, which is never a hit.
   */
  readonly casterLost: boolean;
  /**
   * The status ids it gave its own caster (#5486), in event order, as Signet
   * of Midnight's Blind: a `status-applied` on the caster, which is never a hit.
   */
  readonly casterApplied: readonly string[];
  /**
   * The status ids it took off its own caster (#5757), in event order, as a
   * Dervish attack spends one of its enchantments: a `status-removed` on the
   * caster, which is a hit only when the caster is one for another reason.
   */
  readonly casterRemoved: readonly string[];
  /**
   * The status ids of its own caster that ended by use in it (#6018), in event
   * order, as a block ends Shield of Force: a `status-expired` on the caster,
   * which is never a hit.
   */
  readonly casterExpired: readonly string[];
  /** The minion it destroyed (#5408), as Feast for the Dead spends one: its `creature-destroyed` target. */
  readonly spentId: string | undefined;
  /**
   * Whether it shadow stepped its caster (#5411), as Consume Corpse does: its
   * `shadow-stepped` event on the caster, `shadow-stepped-back` (#6008) as
   * Shadow Fang returns her, `shadow-stepped-away` (#6023) as Heart of
   * Shadow takes her off, or `shadow-swapped` (#6043) as Swap does, though
   * she may not have moved.
   */
  readonly stepped: boolean;
  /**
   * Whether its caster was knocked down in the snapshot it arrived with
   * (#5503): a shout goes off from the floor, as I Meant to Do That does.
   */
  readonly casterDown: boolean;
  /**
   * Its caster's dead allies on its layer within compass range in that
   * snapshot (#5503), for an art that `wantsFallen`: I Will Avenge You's
   * threads. `[]` for any other.
   */
  readonly fallen: readonly string[];
  /**
   * The one body wearing its art's `bearerStatus` from its caster in that
   * snapshot (#5647): Ancestors' Rage's bearer, whose ring its pulse leaves.
   * `undefined` for none, for more than one, and for any other art.
   */
  readonly bearerId: string | undefined;
}

/**
 * Whether a strike that hit nobody plays where its caster stands: one cast on
 * its caster (#5336), or one that only gave it Energy, for an art that draws
 * that (#5386), an Ether sash's beat, only lengthened its recharge (#5502),
 * Rage of the Ntouka's flick, or only took Energy from it (#5517), Marksman's
 * Wager lost, or only took a status off it, for an art that draws that
 * (#5757): a Dervish attack that missed but spent its enchantment, or Ebon
 * Dust Aura's cure (#5995), Guiding Hands' (#6005) or Enchanted Haste's
 * (#6006), or only ended a status of it by use (#6018): Shield of Force
 * catching a shot, or only stepped it (#6008): Shadow Fang's return.
 */
export function playsAtCaster(strike: SignatureStrike, art: ImpactArt): boolean {
  return (
    strike.hits.length === 0 &&
    (strike.onCaster ||
      (strike.energy && art.energyOnly === true) ||
      (strike.lengthened && art.lengthenOnly === true) ||
      (strike.casterLost && art.casterLostOnly === true) ||
      (strike.casterRemoved.length > 0 && art.casterRemovedOnly === true) ||
      (strike.casterExpired.length > 0 && art.casterExpiredOnly === true) ||
      (strike.stepped && art.steppedOnly === true))
  );
}

/** A strike's hit on one body, as its events are read. */
interface StrikeTally {
  damage: number;
  burned: boolean;
  healed: number;
  healedFor: number;
  removed: number;
  removedHexes: number;
  removedEnchantments: number;
  removedIds: readonly string[];
  healthLost: number;
  energyLost: number;
  energyGained: boolean;
  applied: readonly string[];
  knocked: boolean;
  marked: boolean;
  interrupted: boolean;
  raised: boolean;
  targeted: boolean;
  blocked: boolean;
  critical: boolean;
}

/** One Disease catch (#5414): the diseased body it walked from and the one that caught it. */
export interface DiseaseRun {
  readonly fromId: string;
  readonly targetId: string;
}

/** The Disease catches in `message` (#5414), one per `status-spread` of Disease, in order. */
export function diseaseRunsOf(message: CombatMessage): DiseaseRun[] {
  const runs: DiseaseRun[] = [];
  for (const event of message.events) {
    if (event.kind === "status-spread" && event.statusId === "disease") {
      runs.push({ fromId: event.fromId, targetId: event.targetId });
    }
  }
  return runs;
}

/**
 * The statuses a binding spirit pays health for (#5511): the four holders'
 * auras, Rejuvenation's heals (#5570) and Agony's pulses (#5635).
 */
const SPIRIT_PAYMENTS: ReadonlySet<string> = new Set([
  "shelter",
  "union",
  "displacement",
  "earthbind",
  "rejuvenation",
  "agony",
]);

/** One payment a binding spirit made for its aura (#5511): its `health-lost` event. */
export interface SpiritPayment {
  readonly spiritId: string;
  readonly statusId: string;
  readonly amount: number;
}

/**
 * The payments in `message` (#5511): each `health-lost` of a holder's
 * status on a body `lookOf` names a binding spirit. A player's or another
 * creature's loss brings none.
 */
export function spiritPaymentsOf(
  message: CombatMessage,
  lookOf: (id: string) => CreatureLook | undefined,
): SpiritPayment[] {
  const payments: SpiritPayment[] = [];
  for (const event of message.events) {
    if (
      event.kind === "health-lost" &&
      SPIRIT_PAYMENTS.has(event.statusId) &&
      lookOf(event.targetId) === BINDING_LOOK
    ) {
      payments.push({ spiritId: event.targetId, statusId: event.statusId, amount: event.amount });
    }
  }
  return payments;
}

/** The spirits `message` killed (#5511), binding or nature (#5607): its `death` events on them, by id. */
export function spiritDeathsOf(
  message: CombatMessage,
  lookOf: (id: string) => CreatureLook | undefined,
): string[] {
  return message.events.flatMap((event) =>
    event.kind === "death" && isSpiritLook(lookOf(event.targetId)) ? [event.targetId] : [],
  );
}
/** `message` as a signature strike, or `undefined` when its skill has no signature impact, or one that declines it (#5921). */
export function signatureStrikeOf(message: CombatMessage): SignatureStrike | undefined {
  const impact = message.cause === "skill" ? signatureOf(message.skillId)?.impact : undefined;
  if (message.cause !== "skill" || impact === undefined) {
    return undefined;
  }
  const hits = new Map<string, StrikeTally>();
  const hitOf = (id: string): StrikeTally => {
    const known = hits.get(id) ?? {
      damage: 0,
      burned: false,
      healed: 0,
      healedFor: 0,
      removed: 0,
      removedHexes: 0,
      removedEnchantments: 0,
      removedIds: [],
      healthLost: 0,
      energyLost: 0,
      energyGained: false,
      applied: [],
      knocked: false,
      marked: false,
      interrupted: false,
      raised: false,
      targeted: false,
      blocked: false,
      critical: false,
    };
    hits.set(id, known);
    return known;
  };
  const removed = new Map<
    string,
    { all: number; hexes: number; enchantments: number; ids: string[] }
  >();
  const applied = new Map<string, string[]>();
  const casterExpired: string[] = [];
  const drained = new Map<string, number>();
  const gained = new Set<string>();
  const blocked = new Set<string>();
  let energy = false;
  let lengthened = false;
  let burnSeconds = 0;
  let casterPaid = 0;
  let casterLost = false;
  let spentId: string | undefined;
  let stepped = false;
  for (const event of message.events) {
    if (event.kind === "status-applied") {
      applied.set(event.targetId, [...(applied.get(event.targetId) ?? []), event.statusId]);
    }
    if (event.kind === "damage" || event.kind === "life-stolen") {
      // A steal is the foe's damage event, its caster's heal another (#5332).
      const struck = hitOf(event.targetId);
      struck.damage += 1;
      // A critical blow marks the body it made a hit of, never one of its own (#5506).
      struck.critical ||= event.kind === "damage" && event.critical;
    } else if (event.kind === "health-loss") {
      // Health a foe loses to a hex is its damage, as Spoil Victor's bite (#5354);
      // any body's, its caster's too, is counted, as Order of Apostasy's price (#5374).
      const lost = hitOf(event.targetId);
      lost.healthLost += 1;
      lost.damage += event.targetId === message.casterSessionId ? 0 : 1;
    } else if (event.kind === "heal" && event.divineFavor === true) {
      // The favor is its own light, at the brow, never the spell's pour: the
      // generic drop draws it, per message (#5433).
    } else if (event.kind === "energy-loss" && event.targetId !== message.casterSessionId) {
      // What the caster pays, as Distortion's block, is never on the caster.
      drained.set(event.targetId, (drained.get(event.targetId) ?? 0) + 1);
    } else if (event.kind === "energy-loss") {
      // Its own, as Ether Lord's whole pool, is the frame's (#5466).
      casterLost = true;
    } else if (event.kind === "heal") {
      const healed = hitOf(event.targetId);
      healed.healed += 1;
      healed.healedFor += event.amount;
    } else if (event.kind === "status-removed") {
      const lost = removed.get(event.targetId) ?? { all: 0, hexes: 0, enchantments: 0, ids: [] };
      const category = findStatusDefinition(event.statusId)?.category;
      lost.all += 1;
      lost.hexes += category === "hex" ? 1 : 0;
      lost.enchantments += category === "enchantment" ? 1 : 0;
      lost.ids.push(event.statusId);
      removed.set(event.targetId, lost);
    } else if (event.kind === "status-expired" && event.targetId === message.casterSessionId) {
      casterExpired.push(event.statusId);
    } else if (event.kind === "status-applied" && event.statusId === "burning") {
      hitOf(event.targetId).burned = true;
      burnSeconds = Math.max(burnSeconds, event.durationSeconds ?? 0);
    } else if (event.kind === "status-applied" && onBodyOf(event.statusId) !== undefined) {
      // A hex or enchantment with a look of its own marks who it went on (#5283).
      hitOf(event.targetId).marked = true;
    } else if (event.kind === "status-applied" && event.targetId !== message.casterSessionId) {
      // A strike that only hexes or blinds still lands on its foe (#5287).
      hitOf(event.targetId);
    } else if (event.kind === "knocked-down") {
      hitOf(event.targetId).knocked = true;
    } else if (event.kind === "interrupted" || event.kind === "attack-interrupted") {
      // An interrupt with no damage still lands on the body it cut short (#5373).
      hitOf(event.targetId).interrupted = true;
    } else if (event.kind === "attack-blocked") {
      blocked.add(event.targetId);
    } else if (event.kind === "energy-gain" && event.targetId === message.casterSessionId) {
      energy = true;
    } else if (event.kind === "recharge-lengthened" && event.targetId === message.casterSessionId) {
      // Never a hit: the flick is drawn at the caster (#5502).
      lengthened = true;
    } else if (event.kind === "energy-gain") {
      // Another body's, as Power Return's refund to its foe, is that hit's (#5476).
      gained.add(event.targetId);
    } else if (event.kind === "resurrected") {
      // A raise lands on the body it stood up (#5383); its fractions are the bars'.
      hitOf(event.targetId).raised = true;
    } else if (event.kind === "sacrifice" && event.targetId === message.casterSessionId) {
      // What the caster paid is the frame's, never a hit on the caster (#5383).
      casterPaid += event.amount;
    } else if (
      (event.kind === "shadow-stepped" ||
        event.kind === "shadow-stepped-away" ||
        event.kind === "shadow-stepped-back" ||
        event.kind === "shadow-swapped") &&
      event.targetId === message.casterSessionId
    ) {
      // The step is read off the caster's feet jumping, its art from where it stood (#5411).
      stepped = true;
    } else if (event.kind === "creature-destroyed") {
      // A minion it spent makes no hit: it is gone, and its art plays from where it stood (#5408).
      spentId = event.targetId;
    }
  }
  // A heal that did nothing sends no event: an art that asks for it still
  // has the body it was cast on, with nothing on it (#5368). Never the caster.
  const used = message.events.find((event) => event.kind === "skill-used");
  if (
    impact.emptyTarget === true &&
    used !== undefined &&
    used.targetId !== message.casterSessionId
  ) {
    hitOf(used.targetId);
  }
  // The body it was used on, as Taste of Pain's thread starts there (#5413):
  // with `emptyTarget` it always has a hit, landed on or not.
  const target = used?.targetId === message.casterSessionId ? undefined : used?.targetId;
  const aimed = target === undefined ? undefined : hits.get(target);
  if (aimed !== undefined) {
    aimed.targeted = true;
  }
  // A removal counts on a body the strike touched, but makes no hit of its
  // own: no other skill starts playing on a body it only stripped (#5368),
  // unless its art asks for that case (#5374).
  for (const [id, lost] of removed) {
    const known = impact.removalHits === true ? hitOf(id) : hits.get(id);
    if (known !== undefined) {
      known.removed += lost.all;
      known.removedHexes += lost.hexes;
      known.removedEnchantments += lost.enchantments;
      known.removedIds = [...known.removedIds, ...lost.ids];
    }
  }
  // Energy a foe lost counts on a body the strike touched, as a removal does,
  // and makes a hit only for an art that asks: a Visage's drained foes (#5426),
  // never Guilt's, whose stolen motes play on a strike with no hit.
  for (const [id, lost] of drained) {
    const known = impact.energyLossHits === true ? hitOf(id) : hits.get(id);
    if (known !== undefined) {
      known.energyLost += lost;
    }
  }
  // Energy a body gained counts on a body the strike touched, as a removal
  // does (#5476), and makes a hit only for an art that asks: Never Give Up!'s
  // hurt allies (#5890).
  for (const id of gained) {
    const known = impact.energyGainHits === true ? hitOf(id) : hits.get(id);
    if (known !== undefined) {
      known.energyGained = true;
    }
  }
  // A block counts on a body the strike touched, as a removal does, and
  // never makes a hit of its own: a blocked arrow is nothing of ours (#5499).
  for (const id of blocked) {
    const known = hits.get(id);
    if (known !== undefined) {
      known.blocked = true;
    }
  }
  // What a body was given counts on a body the strike touched, as a removal
  // does: the caster's own Poison from Poisoned Heart makes no hit (#5378).
  for (const [id, given] of applied) {
    const known = hits.get(id);
    if (known !== undefined) {
      known.applied = given;
    }
  }
  const strike: SignatureStrike = {
    skillId: message.skillId,
    casterId: message.casterSessionId,
    area: message.area,
    onCaster: message.events.some(
      (event) => event.kind === "skill-used" && event.targetId === message.casterSessionId,
    ),
    hits: [...hits].map(([id, hit]) => ({ id, ...hit })),
    energy,
    lengthened,
    burnSeconds,
    casterPaid,
    casterLost,
    casterApplied: applied.get(message.casterSessionId) ?? [],
    casterRemoved: removed.get(message.casterSessionId)?.ids ?? [],
    casterExpired,
    spentId,
    stepped,
    casterDown: false,
    fallen: [],
    bearerId: undefined,
  };
  return impact.takes?.(strike) === false ? undefined : strike;
}

/**
 * The one body in `snapshot` wearing `statusId` from `casterId` (#5647);
 * `undefined` for none and for more than one. The join is by id alone.
 */
function bearerOf(snapshot: MatchSnapshot, statusId: string, casterId: string): string | undefined {
  const bearers = snapshot.players.filter((p) =>
    p.statuses.some((status) => status.id === statusId && status.casterId === casterId),
  );
  return bearers.length === 1 ? bearers[0]?.sessionId : undefined;
}

/**
 * A strike with what its caster's snapshot tells (#5503): whether it was
 * down, and, for an art that `wantsFallen`, its dead allies, as the
 * server's `dead-allies-within` counts them, but on its layer alone; for
 * an art with a `bearerStatus`, the one body wearing it from the caster
 * (#5647), Ancestors' Rage's bearer.
 */
export function strikeInSnapshot(
  strike: SignatureStrike,
  art: ImpactArt,
  snapshot: MatchSnapshot,
): SignatureStrike {
  const caster = snapshot.players.find((p) => p.sessionId === strike.casterId);
  if (caster === undefined) {
    return strike;
  }
  const fallen =
    art.wantsFallen === true
      ? snapshot.players
          .filter(
            (p) =>
              p.dead &&
              p.sessionId !== caster.sessionId &&
              p.team === caster.team &&
              p.layer === caster.layer &&
              distanceWithinRange(vec2(p.x, p.y), vec2(caster.x, caster.y), RANGE_COMPASS),
          )
          .map((p) => p.sessionId)
      : [];
  const bearerId =
    art.bearerStatus === undefined
      ? undefined
      : bearerOf(snapshot, art.bearerStatus, strike.casterId);
  return { ...strike, casterDown: caster.knockdownRemaining > 0, fallen, bearerId };
}

/** Tainted Flesh (#5414): a strike drawn from the bearer its attacker struck. */
const TAINTED_FLESH_ID = "necromancer.tainted-flesh";

/**
 * The body a strike came from, where its art draws from there: its bearer,
 * found as it arrived (#5647), Ancestors' Rage's; else, for Tainted Flesh,
 * the bearer its first hit, the attacker, struck (#5414); else none. The
 * scene feeds that body's drawn feet as the frame's `source`.
 */
export function strikeSourceId(
  strike: SignatureStrike,
  bodies: Parameters<typeof taintedSourceOf>[1],
): string | undefined {
  if (strike.bearerId !== undefined) {
    return strike.bearerId;
  }
  if (strike.skillId !== TAINTED_FLESH_ID) {
    return undefined;
  }
  const attacker = bodies.find((body) => body.id === strike.hits[0]?.id);
  return attacker === undefined ? undefined : taintedSourceOf(attacker, bodies);
}

const COLOURS: Record<FloatingCue["tone"], number> = {
  damage: 0xff7b72,
  heal: 0x7ee787,
  energy: 0x79c0ff,
  neutral: 0xffd866,
};

let nextFloatingId = 0;
let nextFlashId = 0;
let nextSwingId = 0;
let nextBoltId = 0;

/** Whether a weapon swings rather than shoots. An unknown one does neither. */
function isMelee(weaponId: string | undefined): boolean {
  return (
    weaponId !== undefined &&
    isWeaponId(weaponId) &&
    WEAPONS[weaponId].projectileSpeed === undefined
  );
}

/**
 * The arc a melee weapon event flashes (#161): around the attacker, toward
 * the target it swung at, and a melee attack skill's thick warm one
 * (#3292). Nothing for a ranged weapon or attack skill, whose shot is the
 * feedback, for any other skill, or when either side is not in the snapshot.
 */
export function swingFlashFor(
  message: CombatMessage,
  snapshot: MatchSnapshot,
): Omit<SwingFlash, "id"> | undefined {
  const skill = message.cause === "skill" ? getSkill(message.skillId) : undefined;
  if (message.cause !== "weapon" && skill?.type !== "attack") {
    return undefined;
  }
  const attacker = snapshot.players.find((p) => p.sessionId === message.casterSessionId);
  // A creature that shoots holds `unarmed` too: its landed shot is no swing (#5416).
  const look = attacker?.creature?.look;
  if (
    attacker === undefined ||
    !isMelee(attacker.weaponId) ||
    (look !== undefined && SHOOTING_LOOKS.has(look))
  ) {
    return undefined;
  }
  // The first one hit is the target; a cleave's others come after it.
  const targetId = message.events.find((event) => event.targetId !== attacker.sessionId)?.targetId;
  const target = snapshot.players.find((p) => p.sessionId === targetId);
  if (target === undefined || (target.x === attacker.x && target.y === attacker.y)) {
    return undefined;
  }
  const self = snapshot.players.find((p) => p.sessionId === snapshot.selfSessionId);
  const swung = {
    centre: vec2(attacker.x, attacker.y),
    layer: attacker.layer,
    angle: Math.atan2(target.y - attacker.y, target.x - attacker.x),
    radius: ACTOR_RADIUS + SWING_FLASH_GAP,
    own: attacker.sessionId === snapshot.selfSessionId,
  };
  return skill === undefined
    ? {
        ...swung,
        kind: "swing",
        colour: teamColour(attacker.team === self?.team ? "ally" : "enemy"),
        remainingSeconds: SWING_FLASH_SECONDS,
      }
    : { ...swung, kind: "skill", colour: SKILL_ARC_COLOUR, remainingSeconds: SKILL_ARC_SECONDS };
}

/** Turn server combat events into floating numbers above the right actor. */
/** The bolt a Storm Beacon's strike draws (#2694); nothing for any other message. */
/** The two reversals that spend themselves on a blow: their `status-expired` is the turn (#5394). */
const SPENT_REVERSALS: ReadonlySet<string> = new Set(["reversal-of-fortune", "life-sheath"]);

/**
 * The bodies `message` turned a blow on (#5394), and the health each got:
 * a body that spent Reversal of Fortune or Life Sheath in it, or one a foe's
 * message healed, which is Mark of Protection turning the hit. The heal is
 * 0 on a body at full health, which sends none. `teamOf` is a body's team
 * in the snapshot; a caster not in it turns nothing on a heal.
 */
export function turnBeatsOf(
  message: CombatMessage,
  teamOf: (id: string) => number | undefined,
): ReadonlyMap<string, number> {
  const casterTeam = teamOf(message.casterSessionId);
  const turned = new Map<string, number>();
  for (const event of message.events) {
    if (event.kind === "status-expired" && SPENT_REVERSALS.has(event.statusId)) {
      turned.set(event.targetId, turned.get(event.targetId) ?? 0);
    } else if (event.kind === "heal") {
      const team = teamOf(event.targetId);
      if (casterTeam !== undefined && team !== undefined && team !== casterTeam) {
        turned.set(event.targetId, turned.get(event.targetId) ?? 0);
      }
    }
  }
  for (const event of message.events) {
    if (event.kind === "heal" && turned.has(event.targetId)) {
      turned.set(event.targetId, (turned.get(event.targetId) ?? 0) + event.amount);
    }
  }
  return turned;
}

export function beaconBoltFor(
  message: CombatMessage,
  snapshot: MatchSnapshot,
): Omit<BeaconBolt, "id"> | undefined {
  if (message.cause !== "beacon" || message.area === undefined) {
    return undefined;
  }
  const struck = snapshot.players.find((p) => p.sessionId === message.events[0]?.targetId);
  return struck === undefined
    ? undefined
    : {
        from: vec2(message.area.x, message.area.y),
        to: vec2(struck.x, struck.y),
        remainingSeconds: BEACON_BOLT_SECONDS,
      };
}

/** How much of a combat message to show: the splash fight shows its art without the numbers (#5547). */
export interface CombatFeedbackOptions {
  readonly floatingText: boolean;
}

export function showCombatFeedback(
  scene: FloatingTextSink,
  message: CombatMessage,
  snapshot: MatchSnapshot,
  ground: number,
  options: CombatFeedbackOptions,
): void {
  const swing = swingFlashFor(message, snapshot);
  if (swing !== undefined) {
    nextSwingId += 1;
    scene.addSwingFlash({ id: nextSwingId, ...swing });
  }
  if (message.doubleStrike) {
    scene.struckTwice(message.casterSessionId);
  }
  // A signature strike plays its own look in place of the generic mark.
  const strike = signatureStrikeOf(message);
  const art = signatureOf(message.skillId)?.impact;
  if (strike !== undefined && art !== undefined) {
    scene.addSignatureStrike(strikeInSnapshot(strike, art, snapshot));
  }
  if (
    message.events.some(
      (event) =>
        event.kind === "skill-disabled" ||
        (event.kind === "status-removed" &&
          message.cause === "skill" &&
          STEALS.has(message.skillId)),
    )
  ) {
    scene.addSkillLocks(message);
  }
  if (
    message.events.some(
      (event) =>
        event.kind === "attack-blocked" ||
        event.kind === "attack-missed" ||
        event.kind === "interrupt-missed",
    )
  ) {
    scene.addGuardBeats(message);
  }
  if (message.events.some((event) => event.kind === "status-expired")) {
    scene.addSpentEnds(message);
  }
  if (message.events.some((event) => event.kind === "damage")) {
    scene.addSwingHits(message);
  }
  const turned = turnBeatsOf(
    message,
    (id) => snapshot.players.find((p) => p.sessionId === id)?.team,
  );
  if (turned.size > 0) {
    scene.addTurnBeats(turned);
  }
  if (message.events.some((event) => event.kind === "attack-backfired")) {
    scene.addBackfires(message);
  }
  if (message.cause === "skill") {
    scene.addFired(message);
  }
  // Disease walks whatever gave it (#5414): a condition's look, not a skill's.
  const runs = diseaseRunsOf(message);
  if (runs.length > 0) {
    scene.addDiseaseRuns(runs);
  }
  // The favor drop is every Monk spell's, signature or not (#5433).
  const drops = favorDropsOf(message, (id) =>
    snapshot.players
      .find((p) => p.sessionId === id)
      ?.statuses.some((status) => status.id === SMITERS_BOON_STATUS),
  );
  if (drops.length > 0) {
    scene.addFavorDrops(drops);
  }
  const blow = minionBlowOf(
    message,
    (id) => snapshot.players.find((p) => p.sessionId === id)?.creature,
  );
  if (blow !== undefined) {
    scene.addMinionBlow(blow);
  }
  // A spirit shoots as a creature, with the weapon message minionBlowOf reads (#5512). The shot
  // that kills it (Wanderlust's last knockdown) may come after it has left the snapshot.
  const shot = spiritShotOf(message, (id) => {
    const creature = snapshot.players.find((p) => p.sessionId === id)?.creature;
    if (creature !== undefined) {
      return creature;
    }
    const seen = scene.seenSpirit(id);
    return seen === undefined
      ? undefined
      : { look: seen.creatureLook, skillId: seen.creatureSkillId ?? null };
  });
  if (shot !== undefined) {
    scene.addSpiritShot(shot);
  }
  const burst = restorationBurstOf(message);
  if (burst !== undefined) {
    scene.addRestorationBurst(burst);
  }
  const life = lifeBurstOf(message);
  if (life !== undefined) {
    scene.addLifeBurst(life);
  }
  // Destruction's burst names its owner, never its spirit (#5635): the scene joins it to the urn.
  const destruction = destructionBurstOf(message);
  if (destruction !== undefined) {
    scene.addDestructionBurst(destruction);
  }
  // Gaze of Fury's destroy, joined by id to the old spirit's own departure, whichever comes first.
  const spiritTurns = spiritTurnsOf(message);
  if (spiritTurns.length > 0) {
    scene.addSpiritTurns(spiritTurns);
  }
  // A spirit's payment may kill it, and leave the snapshot, before its message is read and
  // before the scene has observed that snapshot (#5511): the scene still knows it either way.
  const lookOf = (id: string): CreatureLook | undefined =>
    snapshot.players.find((p) => p.sessionId === id)?.creature?.look ??
    scene.seenSpirit(id)?.creatureLook;
  const payments = spiritPaymentsOf(message, lookOf);
  if (payments.length > 0) {
    scene.addSpiritPayments(payments);
  }
  // Preservation's and Rejuvenation's pulses come from the spirit, which lights its mark (#5570).
  const mended = spiritMendsOf(message, lookOf);
  if (mended !== undefined) {
    scene.lightSpirits([mended]);
  }
  const killed = spiritDeathsOf(message, lookOf);
  if (killed.length > 0) {
    scene.addSpiritDeaths(killed);
  }
  const consumed = signetConsumedOf(message);
  if (consumed.length > 0) {
    scene.addSignetConsumed(consumed);
  }
  // An attack keeps its gold star under its signature (#5451): the blow draws over it.
  const attack = message.cause === "skill" && getSkill(message.skillId)?.type === "attack";
  const impacts = strike === undefined || attack ? impactsFor(message) : [];
  if (impacts.length > 0) {
    scene.addImpacts(impacts);
  }
  const bursts = particlesFor(message);
  if (bursts.length > 0) {
    scene.addParticleBursts(bursts);
  }
  const shout = shoutMarksFor(message, (id) => {
    const player = snapshot.players.find((p) => p.sessionId === id);
    return player === undefined
      ? undefined
      : {
          team: player.team,
          position: vec2(player.x, player.y),
          layer: player.layer,
          radius: ACTOR_RADIUS,
        };
  });
  if (shout.length > 0) {
    scene.addShoutMarks(shout);
  }
  const elites = eliteCastsIn(message, (id) => {
    const player = snapshot.players.find((p) => p.sessionId === id);
    return player === undefined
      ? undefined
      : {
          position: vec2(player.x, player.y),
          layer: player.layer,
          radius: ACTOR_RADIUS,
          dead: player.dead,
        };
  });
  if (elites.length > 0) {
    scene.addEliteCasts(elites);
  }

  const bolt = beaconBoltFor(message, snapshot);
  if (bolt !== undefined) {
    nextBoltId += 1;
    scene.addBeaconBolt({ id: nextBoltId, ...bolt });
  }

  if (message.area !== undefined && message.cause !== "beacon") {
    // In the caster's side's colour, from where you stand: never the
    // yellow that means "your target".
    const self = snapshot.players.find((p) => p.sessionId === snapshot.selfSessionId);
    const caster = snapshot.players.find((p) => p.sessionId === message.casterSessionId);
    nextFlashId += 1;
    scene.addAreaFlash({
      id: nextFlashId,
      position: vec2(message.area.x, message.area.y),
      radius: message.area.radius,
      colour: teamColour(caster !== undefined && caster.team === self?.team ? "ally" : "enemy"),
      remainingSeconds: AREA_FLASH_SECONDS,
    });
  }

  // A degeneration tick lands every sim tick, about a point each: as
  // numbers they would fill the stack and push out the hits that matter.
  // The health bar shows them, as GW1 does. A death by bleeding still says so.
  const ticking = message.cause === "degeneration";

  const source = snapshot.players.find((p) => p.sessionId === message.casterSessionId);
  for (const event of message.events) {
    if (event.kind === "damage") {
      const struck = snapshot.players.find((p) => p.sessionId === event.targetId);
      if (struck !== undefined) {
        // Bleeding and the like have no body to give way from: tint only.
        const sourceless = ticking || source === undefined || source === struck;
        const tint = sourceless
          ? FLASH_TINT_TICK
          : event.critical
            ? FLASH_TINT_CRITICAL
            : FLASH_TINT;
        const pixels = event.critical ? FLASH_SLIDE_CRITICAL : FLASH_SLIDE;
        scene.addBodyFlash({
          id: struck.sessionId,
          ageSeconds: 0,
          tint,
          slide: sourceless
            ? { x: 0, y: 0 }
            : slideAway(vec2(struck.x, struck.y), vec2(source.x, source.y), pixels),
        });
      }
    }
    if (!options.floatingText) {
      continue;
    }
    if (ticking && (event.kind === "damage" || event.kind === "heal")) {
      continue;
    }
    const subject = snapshot.players.find((p) => p.sessionId === event.targetId);
    if (subject === undefined) {
      continue;
    }

    const cue = floatingCueFor(
      event.kind,
      "amount" in event ? event.amount : undefined,
      event.kind === "damage" && event.critical,
    );
    if (cue === undefined) {
      continue;
    }

    // A spirit or pet stands beside its owner, either side: its numbers go
    // the side away from it, so they never read as the owner's (#5641).
    const owner = snapshot.players.find(
      (p) => p.sessionId === subject.creature?.ownerId && !p.dead && p.x > subject.x,
    );
    nextFloatingId += 1;
    scene.addFloatingText({
      id: nextFloatingId,
      anchorId: subject.sessionId,
      text: cue.text,
      position: vec2(
        subject.x + (owner === undefined ? FLOATING_TEXT_OFFSET_X : -FLOATING_TEXT_OFFSET_X),
        subject.y + FLOATING_TEXT_OFFSET_Y - elevationOf(subject.layer, ground),
      ),
      lift: 0,
      colour: COLOURS[cue.tone],
      remainingSeconds: FLOATING_TEXT_SECONDS,
      weight: cue.critical ? "critical" : message.cause === "weapon" ? "light" : "normal",
      align: owner === undefined ? "start" : "end",
    });
  }
}
