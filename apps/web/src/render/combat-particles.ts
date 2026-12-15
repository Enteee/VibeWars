/**
 * Combat particles (#3974, #4659, ADR-0063): short-lived specks thrown by
 * a combat effect, such as the sparks of a hit. One pool of fixed size for
 * every effect: emitting never allocates, and when the pool is full the
 * oldest particle is reused for the new one. A particle's place is worked
 * out from its age, not stepped, so a slow frame moves it no differently
 * from two quick ones, and a seed always throws the same particles.
 *
 * Purely the client's look: nothing here goes to the simulation or the
 * wire. No Phaser here, so it can be tested in Node.
 */

import type { Vec2 } from "@vibewars/game-core";

import { mix } from "./arena-palette.js";
import { VIEW_SQUASH } from "./camera.js";

/** What threw a particle; each kind flies as its `PARTICLE_LOOK` says. */
const KINDS = [
  "spark",
  "gather",
  "release",
  "heal-rise",
  "sparkle",
  "shard",
  "rise",
  "debris",
] as const;
export type ParticleKind = (typeof KINDS)[number];

/** How many particles live at once, across every effect, before the oldest is reused. */
export const COMBAT_PARTICLE_CAP = 384;

interface ParticleLook {
  /** How far out it flies, px: a range, drawn per particle. */
  readonly reach: readonly [number, number];
  /** How far it has dropped by the end of its life, px, y down. */
  readonly fall: number;
  /** How long it lives, ms: a range, drawn per particle. */
  readonly lifeMs: readonly [number, number];
  /** Its size at birth, px: a range; it shrinks to half that. */
  readonly size: readonly [number, number];
  /**
   * How far its core, a square half its size, is lightened toward white,
   * so it reads over a body's own colours (#4659).
   */
  readonly core: number;
  /**
   * How much its ring is squashed top to bottom: 1 flat round a body on
   * the ground, `VIEW_SQUASH` lying round a standing figure (#4660).
   */
  readonly squash: number;
}

export const PARTICLE_LOOK: Readonly<Record<ParticleKind, ParticleLook>> = {
  spark: { reach: [20, 40], fall: 8, lifeMs: [300, 400], size: [4, 6], core: 0.7, squash: 1 },
  // Drawn in from a ring round a cast's glow (#4660): a negative reach ends it near the middle.
  gather: {
    reach: [-38, -32],
    fall: 0,
    lifeMs: [380, 480],
    size: [3, 4],
    core: 0.7,
    squash: VIEW_SQUASH,
  },
  // Thrown out of the glow as the cast goes off, or greyed as it fizzles (#4660).
  release: {
    reach: [18, 34],
    fall: 0,
    lifeMs: [260, 360],
    size: [3, 5],
    core: 0.7,
    squash: VIEW_SQUASH,
  },
  // A heal's motes (#4662): from the feet, drifting a little apart as they rise.
  "heal-rise": {
    reach: [2, 8],
    fall: 0,
    lifeMs: [450, 600],
    size: [3, 5],
    core: 0.6,
    squash: VIEW_SQUASH,
  },
  // An enchantment's ring of sparkles (#4662), rising round the figure as one.
  sparkle: {
    reach: [0, 3],
    fall: 0,
    lifeMs: [450, 600],
    size: [3, 4],
    core: 0.8,
    squash: VIEW_SQUASH,
  },
  // A hex's shards (#4662), falling in onto the torso.
  shard: {
    reach: [-22, -18],
    fall: 0,
    lifeMs: [320, 420],
    size: [4, 6],
    core: 0.5,
    squash: VIEW_SQUASH,
  },
  // A respawn's motes (#4662), climbing its light column close in.
  rise: {
    reach: [0, 4],
    fall: 0,
    lifeMs: [300, 400],
    size: [3, 4],
    core: 0.7,
    squash: VIEW_SQUASH,
  },
  // A meteor's rubble (#5272): thrown out over the floor, up and back
  // down onto it when emitted with a lift equal to its fall.
  debris: {
    reach: [14, 34],
    fall: 22,
    lifeMs: [500, 700],
    size: [3, 5],
    core: 0.35,
    squash: VIEW_SQUASH,
  },
};

export interface Emission {
  readonly kind: ParticleKind;
  /** Where they fly out from, world px. */
  readonly at: Vec2;
  /** They start this far out from `at`, px: the edge of the body hit. */
  readonly radius: number;
  /**
   * How far they rise over their life, px, y up, easing out as they fly:
   * a figure's height for motes that climb it (#4662), 0 for none.
   */
  readonly lift: number;
  /** The band of the body they came off (ADR-0051), drawn with it. */
  readonly layer: number;
  readonly colour: number;
  readonly count: number;
  readonly seed: number;
}

/** One live particle, as `forEachLive` shows it. Read it there: the object is reused. */
export interface ParticleView {
  readonly kind: ParticleKind;
  readonly x: number;
  readonly y: number;
  readonly layer: number;
  readonly colour: number;
  /** Its core's colour: `colour` lightened by its look's `core`. */
  readonly core: number;
  /** 1 at birth, 0 as it dies. */
  readonly alpha: number;
  readonly size: number;
}

/** A stream of numbers from 0 to 1, the same for the same `seed` on every engine (mulberry32). */
function seeded(seed: number): () => number {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function between([low, high]: readonly [number, number], random: () => number): number {
  return low + (high - low) * random();
}

/** One slot of the pool, written over in place when it is reused. */
interface Slot {
  kind: ParticleKind;
  originX: number;
  originY: number;
  dirX: number;
  dirY: number;
  /** How far out from the origin it starts, px. */
  start: number;
  reach: number;
  lift: number;
  size: number;
  ageMs: number;
  lifeMs: number;
  layer: number;
  colour: number;
  core: number;
}

export class CombatParticles {
  /** Under reduced motion, nothing is thrown. */
  public reducedMotion = false;
  public readonly capacity: number;
  private readonly slots: readonly Slot[];
  /** The slot the next particle takes: the oldest thrown, alive or not. */
  private next = 0;
  private live = 0;
  private readonly view = {
    kind: KINDS[0] as ParticleKind,
    x: 0,
    y: 0,
    layer: 0,
    colour: 0,
    core: 0,
    alpha: 0,
    size: 0,
  };

  public constructor(capacity = COMBAT_PARTICLE_CAP) {
    this.capacity = capacity;
    this.slots = Array.from({ length: capacity }, (): Slot => ({
      kind: "spark",
      originX: 0,
      originY: 0,
      dirX: 0,
      dirY: 0,
      start: 0,
      reach: 0,
      lift: 0,
      size: 0,
      ageMs: 0,
      lifeMs: 0,
      layer: 0,
      colour: 0,
      core: 0,
    }));
  }

  /** How many particles are alive. */
  public get count(): number {
    return this.live;
  }

  /** Throws `count` particles of `kind`, evenly round with a seeded jitter, each taking the oldest slot. */
  public emit({ kind, at, radius, lift, layer, colour, count, seed }: Emission): void {
    if (this.reducedMotion) {
      return;
    }
    const random = seeded(seed);
    const look = PARTICLE_LOOK[kind];
    const turn = random() * 2 * Math.PI;
    for (let k = 0; k < count; k += 1) {
      const slot = this.slots[this.next];
      this.next = (this.next + 1) % this.capacity;
      if (slot === undefined) {
        continue;
      }
      if (slot.ageMs >= slot.lifeMs) {
        this.live += 1;
      }
      const angle = turn + ((k + random() * 0.8) * 2 * Math.PI) / count;
      slot.kind = kind;
      slot.originX = at.x;
      slot.originY = at.y;
      slot.dirX = Math.cos(angle);
      slot.dirY = Math.sin(angle) * look.squash;
      slot.start = radius;
      slot.reach = between(look.reach, random);
      slot.lift = lift;
      slot.size = between(look.size, random);
      slot.ageMs = 0;
      slot.lifeMs = between(look.lifeMs, random);
      slot.layer = layer;
      slot.colour = colour;
      slot.core = mix(colour, 0xffffff, look.core);
    }
  }

  /** Ages every particle by `dtMs`; those past their life die. */
  public step(dtMs: number): void {
    if (this.live === 0) {
      return;
    }
    let live = 0;
    for (const slot of this.slots) {
      if (slot.ageMs < slot.lifeMs) {
        slot.ageMs += dtMs;
        if (slot.ageMs < slot.lifeMs) {
          live += 1;
        }
      }
    }
    this.live = live;
  }

  /**
   * Shows `visit` each live particle where it is now: it flies out fast
   * and slows (ease-out), drops a little or rises by its lift, shrinks to
   * half and fades, slowly at first.
   */
  public forEachLive(visit: (particle: ParticleView) => void): void {
    if (this.live === 0) {
      return;
    }
    const view = this.view;
    for (const slot of this.slots) {
      if (slot.ageMs >= slot.lifeMs) {
        continue;
      }
      const t = slot.ageMs / slot.lifeMs;
      const eased = 1 - (1 - t) * (1 - t);
      const out = slot.start + slot.reach * eased;
      view.kind = slot.kind;
      view.x = slot.originX + slot.dirX * out;
      view.y =
        slot.originY + slot.dirY * out + PARTICLE_LOOK[slot.kind].fall * t * t - slot.lift * eased;
      view.layer = slot.layer;
      view.colour = slot.colour;
      view.core = slot.core;
      view.alpha = 1 - t * t;
      view.size = slot.size * (1 - t / 2);
      visit(view);
    }
  }
}
