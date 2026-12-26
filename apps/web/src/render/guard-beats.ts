/**
 * The guard beat's map (#5392, ADR-0070): the latest `attack-blocked` or
 * `attack-missed` each body took, read from the combat messages every client
 * gets, so a Protection guard it wears can flare. No Phaser, no wire field:
 * neither event carries a status id or an attacker, so the join to the guard
 * is the look's own (docs/art/5273-holy-guard-study.md, § For the renderer).
 * An interrupt a body's guard paid Energy to hold is a beat too (#5461).
 *
 * A beat lives a quarter second on the match clock, the flare's length; the
 * map keeps one per body and the scene clears it on a new arena.
 */

import { findStatusDefinition, getSkill } from "@vibewars/game-core";
import type { CombatMessage } from "@vibewars/game-session";

/** A body's latest block, miss or held interrupt: which, and when on the match clock, s. */
export interface GuardBeat {
  readonly kind: "blocked" | "missed" | "held";
  readonly at: number;
}

/** How long a beat stands after its event, s: the study's 250 ms flare. */
export const GUARD_BEAT_SECONDS = 0.25;

export class GuardBeats {
  readonly #byActor = new Map<string, GuardBeat>();

  /** Forget every beat: a new arena. */
  public clear(): void {
    this.#byActor.clear();
  }

  /**
   * Take `message`'s blocks and misses as beats at match clock `clock`, each
   * on its target. An `interrupt-missed` on a body that also lost Energy in
   * it is `held`: a guard paid to hold it, as Mantra of Resolve's (#5461).
   * An out-of-sequence miss is no beat: the attack failed for want of its
   * lead, not on a guard, and leaves an earlier beat standing (#5686).
   */
  public add(message: CombatMessage, clock: number): void {
    for (const event of message.events) {
      if (event.kind === "attack-blocked") {
        this.#byActor.set(event.targetId, { kind: "blocked", at: clock });
      } else if (event.kind === "attack-missed" && event.reason !== "out-of-sequence") {
        this.#byActor.set(event.targetId, { kind: "missed", at: clock });
      } else if (
        event.kind === "interrupt-missed" &&
        message.events.some(
          (paid) => paid.kind === "energy-loss" && paid.targetId === event.targetId,
        )
      ) {
        this.#byActor.set(event.targetId, { kind: "held", at: clock });
      }
    }
  }

  /**
   * `actorId`'s beat as it stands at `clock`: none once its 250 ms are past.
   * One later than `clock` stands too: an end beat asks at the clock its
   * look was last worn, and the block that ended it may land after.
   */
  public beatOf(actorId: string, clock: number): GuardBeat | undefined {
    const beat = this.#byActor.get(actorId);
    return beat !== undefined && clock - beat.at < GUARD_BEAT_SECONDS ? beat : undefined;
  }
}

/**
 * A reversal's turn (#5394): the health a blow turned into on a body, and
 * when on the match clock. `amount` 0 when the body was at full health.
 */
export interface TurnBeat {
  readonly amount: number;
  readonly at: number;
}

/** How long a turn stands after its message, s: the answer bloom's 0.6 s. */
export const TURN_BEAT_SECONDS = 0.6;

/**
 * The turn beat's map (#5394): each body's latest reversal turn, from
 * `turnBeatsOf` in the combat feedback, so a hook it wears or just spent
 * can open on its chest. One per body, the later replacing the earlier.
 */
export class TurnBeats {
  readonly #byActor = new Map<string, TurnBeat>();

  /** Forget every beat: a new arena. */
  public clear(): void {
    this.#byActor.clear();
  }

  /** Take `turned`, health by body id, as beats at match clock `clock`. */
  public add(turned: ReadonlyMap<string, number>, clock: number): void {
    for (const [actorId, amount] of turned) {
      this.#byActor.set(actorId, { amount, at: clock });
    }
  }

  /** `actorId`'s beat as it stands at `clock`: dropped once its 0.6 s are past. */
  public beatOf(actorId: string, clock: number): TurnBeat | undefined {
    const beat = this.#byActor.get(actorId);
    if (beat === undefined) {
      return undefined;
    }
    if (clock - beat.at >= TURN_BEAT_SECONDS) {
      this.#byActor.delete(actorId);
      return undefined;
    }
    return beat;
  }
}

/**
 * The backfire map (#5425): when each body last swung into an
 * `attack-backfired` as the attacker, read from the weapon-attack messages
 * every client gets, so a Calculated Risk it wears can flinch. The event
 * names the victim; the attacker is the message's caster.
 */
export class BackfireBeats {
  readonly #byActor = new Map<string, number>();

  /** Forget every backfire: a new arena. */
  public clear(): void {
    this.#byActor.clear();
  }

  /** Take `message`'s backfire, if it has one, as its caster's at match clock `clock`. */
  public add(message: CombatMessage, clock: number): void {
    if (message.events.some((event) => event.kind === "attack-backfired")) {
      this.#byActor.set(message.casterSessionId, clock);
    }
  }

  /** When `actorId` last backfired, match clock s; `null` if it never did. */
  public backfiredAt(actorId: string): number | null {
    return this.#byActor.get(actorId) ?? null;
  }
}

/**
 * The fired map (#5951): when each body's own message under a skill last
 * fired, so the ward that skill put on it can flare. The cast's message, and
 * every recast's, applies a status to its caster and is not one: it puts the
 * ward on.
 */
export class FiredBeats {
  /** The match clock of each last firing, s, by body and skill. */
  readonly #byKey = new Map<string, number>();

  /** Forget every firing: a new arena. */
  public clear(): void {
    this.#byKey.clear();
  }

  /** Take `message`, if a skill's and no cast on its own caster, as that skill's firing at match clock `clock`. */
  public add(message: CombatMessage, clock: number): void {
    const { casterSessionId, cause, events, skillId } = message;
    if (
      cause === "skill" &&
      !events.some((event) => event.kind === "status-applied" && event.targetId === casterSessionId)
    ) {
      this.#byKey.set(`${casterSessionId}\u0000${skillId}`, clock);
    }
  }

  /** When `actorId`'s `skillId` last fired, match clock s; `null` if it never did. */
  public firedAt(actorId: string, skillId: string): number | null {
    return this.#byKey.get(`${actorId}\u0000${skillId}`) ?? null;
  }
}

/** How long an end by use stands after its message, s: the message and the snapshot's end may land either way round. */
export const SPENT_END_SECONDS = 0.5;

/**
 * The spent-end map (#5476): which skill's use ended each body's status,
 * read from the `status-expired` events a skill's message carries, so a
 * charm spent by a use (Symbolic Posture, Echo, Arcane Echo) can light;
 * and which a swing or arrow ended (#5485), from a `cause: "weapon"`
 * message's, so a stance spent by a hit (Enraging Charge) can throw. A
 * run-out has no such message, and a strip is a `status-removed`.
 */
export class SpentEnds {
  /** Each end by body and status: the skill whose use ended it, `null` for a swing. */
  readonly #byKey = new Map<string, SpentEnd>();

  /** Forget every end: a new arena. */
  public clear(): void {
    this.#byKey.clear();
  }

  /**
   * Take `message`'s `status-expired` events, a skill's or a swing's, as
   * ends by that skill or by a swing at match clock `clock`.
   */
  public add(message: CombatMessage, clock: number): void {
    if (message.cause !== "skill" && message.cause !== "weapon") {
      return;
    }
    const skillId = message.cause === "skill" ? message.skillId : null;
    for (const event of message.events) {
      if (event.kind === "status-expired") {
        this.#byKey.set(`${event.targetId}\u0000${event.statusId}`, { skillId, at: clock });
      }
    }
  }

  /**
   * The skill whose use ended `actorId`'s `statusId`, as it stands at
   * `clock`; `null` once its 500 ms are past, or for a swing's end. One
   * later than `clock` stands too: an end beat asks at the clock its look
   * was last worn.
   */
  public of(actorId: string, statusId: string, clock: number): string | null {
    return this.#standing(actorId, statusId, clock)?.skillId ?? null;
  }

  /** Whether a swing or arrow ended `actorId`'s `statusId`, as it stands at `clock`, read as `of` is. */
  public bySwing(actorId: string, statusId: string, clock: number): boolean {
    const end = this.#standing(actorId, statusId, clock);
    return end?.skillId === null;
  }

  /**
   * The statuses of `actorId` that `skillId`'s use ended (#5990), as they
   * stand at `clock`, read as `of` is. One that waited for the next skill
   * (Lyric of Zeal) counts after any use: the simulation logs its end under
   * its own skill, not under the one used.
   */
  public endedBy(actorId: string, skillId: string, clock: number): readonly string[] {
    const body = `${actorId}\u0000`;
    return [...this.#byKey.keys()]
      .filter((key) => key.startsWith(body))
      .map((key) => key.slice(body.length))
      .filter((statusId) => {
        const ender = this.of(actorId, statusId, clock);
        return (
          ender !== null &&
          (ender === skillId || ender === findStatusDefinition(statusId)?.nextSkill?.skillId)
        );
      });
  }

  #standing(actorId: string, statusId: string, clock: number): SpentEnd | undefined {
    const end = this.#byKey.get(`${actorId}\u0000${statusId}`);
    return end !== undefined && clock - end.at < SPENT_END_SECONDS ? end : undefined;
  }
}

/** How far apart one tick's messages may arrive, s: well under the quickest swing. */
export const SAME_TICK_SECONDS = 0.05;

/**
 * The swing map (#6018): the bodies each body's last swing or attack skill
 * struck, read from the `damage` events of its messages, so what that swing
 * set off (Sand Shards) can fly from the foe it struck. The simulation logs a
 * swing before what it fires, in the same tick.
 */
export class SwingHits {
  readonly #byActor = new Map<string, { readonly struck: Set<string>; readonly at: number }>();

  /** Forget every swing: a new arena. */
  public clear(): void {
    this.#byActor.clear();
  }

  /** Take the bodies `message` struck, if a swing's or an attack skill's, at match clock `clock`. */
  public add(message: CombatMessage, clock: number): void {
    const { casterSessionId, cause, events, skillId } = message;
    if (cause !== "weapon" && !(cause === "skill" && getSkill(skillId)?.type === "attack")) {
      return;
    }
    const last = this.#inTick(casterSessionId, clock);
    const struck = last?.struck ?? new Set<string>();
    for (const event of events) {
      if (event.kind === "damage" && event.targetId !== casterSessionId) {
        struck.add(event.targetId);
      }
    }
    this.#byActor.set(casterSessionId, { struck, at: last?.at ?? clock });
  }

  /**
   * The one body `actorId`'s swing of the tick at `clock` struck that is not
   * among `others`; `undefined` for no such swing, for none and for several.
   */
  public struckBeside(
    actorId: string,
    others: readonly string[],
    clock: number,
  ): string | undefined {
    const struck = this.#inTick(actorId, clock)?.struck ?? [];
    const left = [...struck].filter((id) => !others.includes(id));
    return left.length === 1 ? left[0] : undefined;
  }

  #inTick(actorId: string, clock: number) {
    const last = this.#byActor.get(actorId);
    return last !== undefined && Math.abs(clock - last.at) < SAME_TICK_SECONDS ? last : undefined;
  }
}

/**
 * The released map (#5994): which of a body's own skills took each status
 * off it, read from the `status-removed` events a skill's message carries on
 * its caster, so an enchantment a Dervish releases ends without its own end
 * beat. A foe's strip is another caster's, and a run-out or a use no removal.
 */
export class ReleasedEnds {
  /** Each release by body and status. */
  readonly #byKey = new Map<string, { readonly skillId: string; readonly at: number }>();

  /** Forget every release: a new arena. */
  public clear(): void {
    this.#byKey.clear();
  }

  /** Take what `message`, if a skill's, took off its own caster as released at match clock `clock`. */
  public add(message: CombatMessage, clock: number): void {
    const { casterSessionId, cause, events, skillId } = message;
    if (cause !== "skill") {
      return;
    }
    for (const event of events) {
      if (event.kind === "status-removed" && event.targetId === casterSessionId) {
        this.#byKey.set(`${casterSessionId}\u0000${event.statusId}`, { skillId, at: clock });
      }
    }
  }

  /** The skill by which `actorId` released `statusId`, as it stands at `clock`, read as `SpentEnds.of` is. */
  public of(actorId: string, statusId: string, clock: number): string | null {
    const end = this.#byKey.get(`${actorId}\u0000${statusId}`);
    return end !== undefined && clock - end.at < SPENT_END_SECONDS ? end.skillId : null;
  }
}

/** Whether a skill knocks a body down, and whether its own caster. */
interface Knocks {
  readonly caster: boolean;
  readonly others: boolean;
}
const NO_KNOCKDOWN: Knocks = { caster: false, others: false };
const knocksBySkill = new Map<string, Knocks>();

/**
 * Whether anything in `node`, a skill or a status of the catalogue, knocks
 * down, however deep: under a condition, a splash, an attack's hit, or a
 * status it puts on. `seen` holds the statuses walked already.
 */
function knocksIn(node: unknown, seen: Set<string>): Knocks {
  if (typeof node !== "object" || node === null) {
    return NO_KNOCKDOWN;
  }
  const found: Knocks[] = [];
  if ("kind" in node && node.kind === "knockdown") {
    const caster = "on" in node && node.on === "caster";
    found.push({ caster, others: !caster });
  }
  if ("kind" in node && node.kind === "apply-status" && "statusId" in node) {
    const { statusId } = node;
    if (typeof statusId === "string" && !seen.has(statusId)) {
      seen.add(statusId);
      found.push(knocksIn(findStatusDefinition(statusId), seen));
    }
  }
  found.push(...Object.values(node).map((value) => knocksIn(value, seen)));
  return {
    caster: found.some(({ caster }) => caster),
    others: found.some(({ others }) => others),
  };
}

/**
 * Whom `skillId` knocks down: walked once a skill, for the catalogue never
 * changes. An id outside it is not kept: the host sends any string it likes.
 */
function knocksOf(skillId: string): Knocks {
  const known = knocksBySkill.get(skillId);
  if (known !== undefined) {
    return known;
  }
  const skill = getSkill(skillId);
  if (skill === undefined) {
    return NO_KNOCKDOWN;
  }
  const knocks = knocksIn(skill, new Set());
  knocksBySkill.set(skillId, knocks);
  return knocks;
}

/**
 * The stopped-knockdown map (#6017): which statuses a skill's message took
 * off a body that the same skill would have knocked down. No event says a
 * knockdown was stopped: Fleeting Stability's own removal, in the message of
 * the skill that tried it, is all there is. A strip by any other skill is not one.
 */
export class StoppedKnockdowns {
  /** When each went, match clock s, by body and status. */
  readonly #byKey = new Map<string, number>();

  /** Forget every one: a new arena. */
  public clear(): void {
    this.#byKey.clear();
  }

  /** Take what `message`, if of a skill that knocks down, took off those it knocks down, at match clock `clock`. */
  public add(message: CombatMessage, clock: number): void {
    const { casterSessionId, cause, events, skillId } = message;
    if (cause !== "skill") {
      return;
    }
    for (const event of events) {
      if (event.kind !== "status-removed") {
        continue;
      }
      const knocks = knocksOf(skillId);
      if (event.targetId === casterSessionId ? knocks.caster : knocks.others) {
        this.#byKey.set(`${event.targetId}\u0000${event.statusId}`, clock);
      }
    }
  }

  /** Whether `actorId`'s `statusId` went stopping a knockdown, as it stands at `clock`, read as `SpentEnds.of` is. */
  public of(actorId: string, statusId: string, clock: number): boolean {
    const at = this.#byKey.get(`${actorId}\u0000${statusId}`);
    return at !== undefined && clock - at < SPENT_END_SECONDS;
  }
}

interface SpentEnd {
  readonly skillId: string | null;
  readonly at: number;
}
