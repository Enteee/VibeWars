/**
 * The guard beat's map (#5392, ADR-0070): the latest `attack-blocked` or
 * `attack-missed` each body took, read from the combat messages every client
 * gets, so a Protection guard it wears can flare. No Phaser, no wire field:
 * neither event carries a status id or an attacker, so the join to the guard
 * is the look's own (docs/art/5273-holy-guard-study.md, § For the renderer).
 *
 * A beat lives a quarter second on the match clock, the flare's length; the
 * map keeps one per body and the scene clears it on a new arena.
 */

import type { CombatMessage } from "@vibewars/game-session";

/** A body's latest block or miss: which, and when on the match clock, s. */
export interface GuardBeat {
  readonly kind: "blocked" | "missed";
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

  /** Take `message`'s blocks and misses as beats at match clock `clock`, each on its target. */
  public add(message: CombatMessage, clock: number): void {
    for (const event of message.events) {
      if (event.kind === "attack-blocked") {
        this.#byActor.set(event.targetId, { kind: "blocked", at: clock });
      } else if (event.kind === "attack-missed") {
        this.#byActor.set(event.targetId, { kind: "missed", at: clock });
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
