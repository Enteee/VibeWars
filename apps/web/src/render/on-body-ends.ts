/**
 * The end beats of signature statuses on bodies (#5313): which looks have
 * just left a living body, and how far through their end beat each is.
 *
 * The trigger is a status dropping out of a body's snapshot, never an
 * event, so a removal that sends none (a shrine's raise) still plays. A look
 * past its `endsAt` counts as gone at once: it stops painting there, before
 * the server's next tick drops it, and the beat must start where it stops. Kept
 * free of Phaser so it is tested without a canvas.
 */

import { holds } from "./signature-kit.js";
import type { OnBodyArt, OnBodyEnd, OnBodyFrame } from "./skill-signatures.js";

/** A look a body wears this frame, by its status id. */
export interface WornLook {
  readonly statusId: string;
  readonly art: OnBodyArt;
  readonly frame: OnBodyFrame;
}

/** An end beat playing on a body: its last worn frame and how far through it is, 0..1. */
export interface PlayingEnd {
  readonly statusId: string;
  readonly end: OnBodyEnd;
  readonly frame: OnBodyFrame;
  readonly t: number;
}

interface Ending {
  readonly end: OnBodyEnd;
  readonly frame: OnBodyFrame;
  readonly goneAt: number;
}

export class OnBodyEnds {
  /** Per body, the looks with an end beat it wore last frame. */
  private readonly worn = new Map<string, Map<string, WornLook>>();
  /** Per body, the end beats playing on it. */
  private readonly ending = new Map<string, Map<string, Ending>>();

  /** Whether `body` has anything here: a body with neither skips its looks at once. */
  public holds(body: string): boolean {
    return this.worn.has(body) || this.ending.has(body);
  }

  /** Whether no body has anything here, so a frame can skip `keep`. */
  public get empty(): boolean {
    return this.worn.size === 0 && this.ending.size === 0;
  }

  /**
   * What living `body` wears now, at `now` s: a look it wore last frame and
   * not now, or now past its end, starts its end beat from the last frame
   * that held; one worn again cancels its own.
   */
  public wear(body: string, looks: readonly WornLook[], now: number): void {
    const before = this.worn.get(body);
    const after = new Map<string, WornLook>();
    for (const look of looks) {
      if (look.art.end !== undefined && holds(look.frame)) {
        after.set(look.statusId, look);
      }
    }
    const ending = this.ending.get(body) ?? new Map<string, Ending>();
    for (const statusId of after.keys()) {
      ending.delete(statusId);
    }
    for (const [statusId, look] of before ?? []) {
      if (!after.has(statusId) && look.art.end !== undefined) {
        ending.set(statusId, { end: look.art.end, frame: look.frame, goneAt: now });
      }
    }
    this.store(this.worn, body, after);
    this.store(this.ending, body, ending);
  }

  /** The end beats playing on `body` at `now` s; those that have run out are dropped. */
  public playing(body: string, now: number): PlayingEnd[] {
    const ending = this.ending.get(body);
    if (ending === undefined) {
      return [];
    }
    const out: PlayingEnd[] = [];
    for (const [statusId, { end, frame, goneAt }] of ending) {
      const t = (now - goneAt) / end.seconds;
      if (t >= 1 || t < 0) {
        ending.delete(statusId);
      } else {
        out.push({ statusId, end, frame, t });
      }
    }
    this.store(this.ending, body, ending);
    return out;
  }

  /** Drops all of `body`'s: it died, and death reads on its own. */
  public forget(body: string): void {
    this.worn.delete(body);
    this.ending.delete(body);
  }

  /** Drops every body not among `bodies`: it left vision or the match. */
  public keep(bodies: ReadonlySet<string>): void {
    for (const map of [this.worn, this.ending]) {
      for (const body of map.keys()) {
        if (!bodies.has(body)) {
          map.delete(body);
        }
      }
    }
  }

  /** Drops everything: a new arena. */
  public clear(): void {
    this.worn.clear();
    this.ending.clear();
  }

  private store<T>(map: Map<string, Map<string, T>>, body: string, entries: Map<string, T>): void {
    if (entries.size === 0) {
      map.delete(body);
    } else {
      map.set(body, entries);
    }
  }
}
