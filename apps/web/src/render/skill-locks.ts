/**
 * The lock layer's map (#5373, ADR-0070): which skills each body has had
 * disabled, read from the `skill-disabled` events of the combat messages
 * every client gets. No Phaser, no wire field: a disabled skill is no
 * status, so it is not in the snapshot, and the web derives it here.
 *
 * One message makes at most one mark per body. Its shape comes from the
 * message's skill id, never from the set of skills it disabled: the web
 * does not know a foe's bar, and a disable that a longer recharge hides
 * logs nothing, so "every skill" or "the same attribute" cannot be read
 * from the events. A mark lives on the match clock alone: it is never
 * drawn on a dead body, and the scene clears the map on a new arena.
 *
 * The steals (#5455) hold a copy too: Inspired and Revealed Enchantment and
 * Hex take a removed status as a skill for 20 s, and `copy-removed` sends
 * no event, so the held pane every viewer sees is read from the steal's
 * message whose caster removed a status.
 */

import { findStatusDefinition, getSkill } from "@vibewars/game-core";
import type { CombatMessage } from "@vibewars/game-session";

/** How a mark looks at the hand slot (docs/art/5273-arcane-interrupts-study.md). */
export type LockShape =
  /** One skill gone: a grey pane, with the snap frozen in it when an interrupt put it there. */
  | "lock"
  /** Power Block: the lock with two smaller behind it, the skill's whole attribute. */
  | "fan"
  /** Blackout: one wide pane with three slats, every skill shut. */
  | "shutter"
  /**
   * Signet of Humility's on the foe (#5466): the lock gold edged its whole
   * life, the seal's diamond where an interrupt's snap would be.
   */
  | "sealed"
  /** Psychic Distraction's own bar: the shutter with a gold notch, the elite left free. */
  | "notched"
  /** A thievery's copy: a clear pane with the robbed foe's team dot, at the caster's hand. */
  | "borrowed"
  /**
   * A Monk's own price (#5436): the mend board's banked hand, its rim thinning
   * (docs/art/5273-holy-vow-study.md), Spell Shield's end and Peace and Harmony's.
   */
  | "banked";

/** One mark on one body: a message's disables of it, or the copy a thievery gave its caster. */
export interface LockEntry {
  readonly actorId: string;
  /** The skill that disabled it: the message's, never the disabled one. */
  readonly skillId: string;
  /** Match clock s: when it was disabled, and when it is usable again. */
  readonly startedAt: number;
  readonly endsAt: number;
  readonly shape: LockShape;
  /** Whether an interrupt of this body in the same message put it there: the frozen snap. */
  readonly snap: boolean;
  /** Signet of Distraction's ticks: that message's `skill-disabled` events for the body; else 0. */
  readonly ticks: number;
  /** Whether the disabling skill is an elite: its gold edge for the first second. */
  readonly elite: boolean;
  /** For a borrowed pane, the foe the copy came from. */
  readonly borrowedFrom?: string;
  /**
   * For a steal's held copy (#5455), what it took: the hairline under the
   * pane, and the dot the team against its wearer, whoever wore the status.
   */
  readonly stolen?: "enchantment" | "hex";
}

/** The skills whose message gives its caster a copy of what it disabled (`copy-disabled`). */
export const THIEVERIES: ReadonlySet<string> = new Set([
  "mesmer.arcane-thievery",
  "mesmer.arcane-larceny",
  "mesmer.simple-thievery",
]);

/**
 * The Steel disables (#5488): their pane stays plain, with no snap frozen in
 * it, because the arrow's pin has already said "interrupted".
 */
export const STEEL_DISABLES: ReadonlySet<string> = new Set([
  "ranger.distracting-shot",
  "ranger.magebane-shot",
]);

/** The skills whose message gives its caster a copy of a status it removed (`copy-removed`, #5455). */
export const STEALS: ReadonlySet<string> = new Set([
  "mesmer.inspired-enchantment",
  "mesmer.revealed-enchantment",
  "mesmer.inspired-hex",
  "mesmer.revealed-hex",
]);

/** How long a steal's copy rides its thread to the hand slot, s: the held pane forms as it lands. */
export const STEAL_RIDE_SECONDS = 0.4;

/** How long `skillId`'s copy of a removed status lasts, s: the catalog's `copy-removed`. */
function copySecondsOf(skillId: string): number {
  for (const effect of getSkill(skillId)?.effects ?? []) {
    for (const each of effect.kind === "if" ? effect.effects : [effect]) {
      if (each.kind === "copy-removed") {
        return each.seconds;
      }
    }
  }
  return 0;
}

/** Whether `skillId`'s mark carries the elite's gold for its first second: the catalog's elites. */
function goldOf(skillId: string): boolean {
  return getSkill(skillId)?.elite === true;
}

/** Locks one body shows at once, the newest in front: the study's stack, as the hex panes fan. */
export const MAX_LOCKS = 3;

/** The shape `skillId`'s disable takes on a body; `own` when that body is the message's caster. */
function shapeOf(skillId: string, own: boolean): LockShape {
  switch (skillId) {
    case "mesmer.power-block":
      return "fan";
    case "mesmer.blackout":
      return "shutter";
    case "mesmer.psychic-distraction":
      return own ? "notched" : "lock";
    case "mesmer.signet-of-humility":
      return own ? "shutter" : "sealed";
    case "monk.spell-shield":
    case "monk.peace-and-harmony":
      return "banked";
    default:
      return "lock";
  }
}

/** What one message did to one body, as it is read. */
interface Disabled {
  count: number;
  seconds: number;
}

/**
 * Every body's marks, by actor id: fed each combat message on arrival and
 * read per body each frame. Reading prunes in place, so a frame allocates
 * nothing; expiry is the match clock's alone.
 */
export class SkillLocks {
  readonly #byActor = new Map<string, LockEntry[]>();

  /** Whether no body wears anything. */
  public get empty(): boolean {
    return this.#byActor.size === 0;
  }

  /** Forget every mark: a new match, or the match over. */
  public clear(): void {
    this.#byActor.clear();
  }

  /** Take `message`'s `skill-disabled` events, and a steal's copy, as marks, at match clock `clock`. */
  public add(message: CombatMessage, clock: number): void {
    this.#disable(message, clock);
    this.#steal(message, clock);
  }

  /** A steal's copy (#5455): one borrowed pane on its caster, when it removed a status. */
  #steal(message: CombatMessage, clock: number): void {
    const skillId = message.cause === "skill" ? message.skillId : "";
    if (!STEALS.has(skillId)) {
      return;
    }
    const removed = message.events.find((event) => event.kind === "status-removed");
    if (removed?.kind !== "status-removed") {
      return;
    }
    this.#prune(clock);
    this.#wear({
      actorId: message.casterSessionId,
      skillId,
      // It forms as the riding copy lands; the game counts its 20 s from the cast.
      startedAt: clock + STEAL_RIDE_SECONDS,
      endsAt: clock + copySecondsOf(skillId),
      shape: "borrowed",
      snap: false,
      ticks: 0,
      elite: goldOf(skillId),
      stolen: findStatusDefinition(removed.statusId)?.category === "hex" ? "hex" : "enchantment",
    });
  }

  /** `message`'s `skill-disabled` events as marks. */
  #disable(message: CombatMessage, clock: number): void {
    let disabled: Map<string, Disabled> | undefined;
    for (const event of message.events) {
      if (event.kind !== "skill-disabled") {
        continue;
      }
      disabled ??= new Map();
      const known = disabled.get(event.targetId);
      if (known === undefined) {
        disabled.set(event.targetId, { count: 1, seconds: event.seconds });
      } else {
        known.count += 1;
        known.seconds = Math.max(known.seconds, event.seconds);
      }
    }
    if (disabled === undefined) {
      return;
    }
    this.#prune(clock);
    const skillId = message.cause === "skill" ? message.skillId : "";
    const casterId = message.casterSessionId;
    const elite = goldOf(skillId);
    const stolen = THIEVERIES.has(skillId);
    for (const [actorId, { count, seconds }] of disabled) {
      const own = actorId === casterId;
      const snap =
        !STEEL_DISABLES.has(skillId) &&
        message.events.some(
          (event) =>
            (event.kind === "interrupted" || event.kind === "attack-interrupted") &&
            event.targetId === actorId,
        );
      this.#wear({
        actorId,
        skillId,
        startedAt: clock,
        endsAt: clock + seconds,
        shape: shapeOf(skillId, own),
        snap,
        ticks: skillId === "mesmer.signet-of-distraction" ? count : 0,
        elite,
      });
      if (stolen && !own) {
        // The copy lasts as long as the disable it came from (`standIn`).
        this.#wear({
          actorId: casterId,
          skillId,
          startedAt: clock,
          endsAt: clock + seconds,
          shape: "borrowed",
          snap: false,
          ticks: 0,
          elite,
          borrowedFrom: actorId,
        });
      }
    }
  }

  /**
   * What `actorId` wears at `clock`, oldest first: nothing on a dead body.
   * Expired marks are dropped as they are read. The array is the map's own.
   */
  public worn(actorId: string, dead: boolean, clock: number): readonly LockEntry[] {
    const entries = this.#live(actorId, clock);
    return entries === undefined || dead ? NONE : entries;
  }

  /** Drop every mark that has run out by `clock`, on every body. */
  #prune(clock: number): void {
    for (const actorId of this.#byActor.keys()) {
      this.#live(actorId, clock);
    }
  }

  /** `actorId`'s marks still running at `clock`, compacted in place; gone from the map when none are. */
  #live(actorId: string, clock: number): LockEntry[] | undefined {
    const entries = this.#byActor.get(actorId);
    if (entries === undefined) {
      return undefined;
    }
    let kept = 0;
    for (const entry of entries) {
      if (entry.endsAt > clock) {
        entries[kept] = entry;
        kept += 1;
      }
    }
    entries.length = kept;
    if (kept === 0) {
      this.#byActor.delete(actorId);
      return undefined;
    }
    return entries;
  }

  /**
   * Put `entry` on its body, in front: one borrowed pane at a time, and at
   * most `MAX_LOCKS` locks, the oldest dropped.
   */
  #wear(entry: LockEntry): void {
    let entries = this.#byActor.get(entry.actorId);
    if (entries === undefined) {
      entries = [];
      this.#byActor.set(entry.actorId, entries);
    }
    const borrowed = entry.shape === "borrowed";
    const same = entries.filter((each) => (each.shape === "borrowed") === borrowed);
    const room = borrowed ? 1 : MAX_LOCKS;
    for (const old of same.slice(0, Math.max(0, same.length - room + 1))) {
      entries.splice(entries.indexOf(old), 1);
    }
    entries.push(entry);
  }
}

const NONE: readonly LockEntry[] = [];
