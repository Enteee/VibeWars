import type { MapData } from "@vibewars/game-maps/schema";
import type {
  GroundEffectSnapshot,
  PlayerSnapshot,
  ProjectileSnapshot,
} from "@vibewars/game-session";

/**
 * The objectives a map draws where they stand (#4923): what a combat shot
 * needs one of in frame. A spawn point is only where something starts.
 */
const DRAWN_OBJECTIVES: ReadonlySet<string> = new Set([
  "storm-beacon",
  "flag-stand",
  "altar",
  "capture-point",
  "resurrection-shrine",
  "guild-lord",
]);

/** What a combat shot centred on a fight has in frame (#4923). */
export interface FightFrame {
  readonly x: number;
  readonly y: number;
  /** Shots and flying spells in the air. */
  readonly projectiles: number;
  /** Wards on the ground and casts under way. */
  readonly telegraphs: number;
  /** The kind of the first drawn objective in frame, `undefined` for none. */
  readonly objective: string | undefined;
}

/**
 * Where a fight is (#4923): halfway between the two closest living foes,
 * or `undefined` when no two of different teams are alive.
 */
export function fightCentre(
  players: readonly Pick<PlayerSnapshot, "x" | "y" | "team" | "health">[],
): { readonly x: number; readonly y: number } | undefined {
  const alive = players.filter((player) => player.health > 0);
  let best: { x: number; y: number; distance: number } | undefined;
  for (const [at, one] of alive.entries()) {
    for (const other of alive.slice(at + 1)) {
      const distance = Math.hypot(one.x - other.x, one.y - other.y);
      if (one.team !== other.team && (best === undefined || distance < best.distance)) {
        best = { x: (one.x + other.x) / 2, y: (one.y + other.y) / 2, distance };
      }
    }
  }
  return best === undefined ? undefined : { x: best.x, y: best.y };
}

/**
 * The frame `half` world units each side of the fight in `snapshot`
 * (#4923), and what is in it: `undefined` when nobody fights.
 */
export function fightFrame(
  snapshot: {
    readonly players: readonly Pick<
      PlayerSnapshot,
      "x" | "y" | "team" | "health" | "castingSkillId"
    >[];
    readonly projectiles: readonly Pick<
      ProjectileSnapshot,
      "from" | "to" | "launchedAt" | "flightSeconds"
    >[];
    readonly groundEffects: readonly Pick<GroundEffectSnapshot, "x" | "y">[];
    readonly elapsedSeconds: number;
  },
  objectives: MapData["objectives"],
  half: { readonly x: number; readonly y: number },
): FightFrame | undefined {
  const centre = fightCentre(snapshot.players);
  if (centre === undefined) {
    return undefined;
  }
  const inFrame = (x: number, y: number): boolean =>
    Math.abs(x - centre.x) <= half.x && Math.abs(y - centre.y) <= half.y;
  const projectiles = snapshot.projectiles.filter((shot) => {
    const flown =
      shot.flightSeconds > 0
        ? Math.min(1, Math.max(0, (snapshot.elapsedSeconds - shot.launchedAt) / shot.flightSeconds))
        : 1;
    return inFrame(
      shot.from.x + (shot.to.x - shot.from.x) * flown,
      shot.from.y + (shot.to.y - shot.from.y) * flown,
    );
  }).length;
  const wards = snapshot.groundEffects.filter((ward) => inFrame(ward.x, ward.y)).length;
  const casts = snapshot.players.filter(
    (player) =>
      player.health > 0 && player.castingSkillId !== undefined && inFrame(player.x, player.y),
  ).length;
  const objective = objectives.find(
    (one) =>
      DRAWN_OBJECTIVES.has(one.kind) &&
      "position" in one &&
      inFrame(one.position.x, one.position.y),
  );
  return { ...centre, projectiles, telegraphs: wards + casts, objective: objective?.kind };
}

/**
 * Whether `frame` has all a combat shot asks for (#4923): a shot, a
 * telegraph and an objective, the last only on a map that draws one
 * (#5037: an annihilation map has none, and its fight is still a frame).
 */
export function fullFrame(
  frame: FightFrame | undefined,
  objectives: MapData["objectives"],
): boolean {
  return (
    frame !== undefined &&
    frame.projectiles > 0 &&
    frame.telegraphs > 0 &&
    (!drawsObjective(objectives) || frame.objective !== undefined)
  );
}

/** Whether a map with `objectives` draws any: whether a full frame wants one in view. */
export const drawsObjective = (objectives: MapData["objectives"]): boolean =>
  objectives.some((one) => DRAWN_OBJECTIVES.has(one.kind));
