import type { Vec2 } from "../vec2.js";
import {
  AT_SPAWN,
  BUNDLE_REACH_UNITS,
  bundlePoint,
  bundleRefusal,
  carriedBy,
  carriedObjectId,
  carriedObjectTeam,
  dropCarried,
  takeBundle,
  type CarriedArrival,
  type CarriedDrop,
  type CarriedObject,
  type CarriedPlace,
  type CarriedPoint,
  type CarriedSpawn,
} from "./carried.js";
import { atObjective, type BodyOnFloors } from "./layer-rules.js";

/**
 * Heroes' Ascent's Relic Run (#1374, GW1): each team has one relic in
 * its base; a member carries it onto the altar in the centre to score a
 * point. A foe who reaches it lying on the ground sends it home. On a
 * map of the other variant (#2695, GW1) a team carries the foe's relic
 * to its own Ghostly Hero instead, and sends its own home. The
 * tutorial's relic (#4631) rests on its altar once carried there.
 *
 * Pure, as `flags.ts` is: the simulation walks the players and says who
 * arrived, scored, dropped or died; this decides where every relic is
 * and who scored.
 */

/** Where a relic is carried to score, by map (#2695). */
export type RelicTarget = "altar" | "own-ghost";
/** Whose relic a team carries, by map (#2695); the other side's it sends home. */
export type RelicCarry = "own" | "foe";
/** What a scored relic does (#4631): goes home to be run again, or rests on the altar for good. */
export type RelicOnScore = "home" | "rest";

/** A Relic Run map's objectives: one `relic-spawn` per team, and its altar if it scores there. */
export interface RelicField {
  readonly altar: Vec2 | undefined;
  /** The layer the altar is on (ADR-0051); the ground when there is no altar. */
  readonly altarLayer: number;
  readonly relicTarget: RelicTarget;
  readonly relicCarry: RelicCarry;
  readonly onScore: RelicOnScore;
  readonly spawns: readonly CarriedSpawn[];
}

/** Where a relic is: a bundle's three, or resting on the altar (#4631), taken by nobody. */
export type RelicPlace = CarriedPlace | { readonly kind: "altar" };

/** A team's relic: at its spawn, carried, lying where it fell, or on the altar. */
export type RelicState = CarriedObject<RelicPlace>;

export interface RelicsState {
  readonly relics: readonly RelicState[];
}

/** Why Space on a relic does nothing. */
export type RelicRefusal = "no-target" | "not-your-relic" | "hands-full";

/**
 * One thing that moves a relic this tick, in simulation order: a carrier
 * on the altar scoring, a carrier dropping it, or a player arriving.
 */
export type RelicAction =
  | { readonly kind: "score"; readonly carrierId: string; readonly team: number }
  | CarriedDrop
  | CarriedArrival;

export interface RelicStep {
  readonly state: RelicsState;
  /** The team of every point scored this tick, in order. */
  readonly scored: readonly number[];
}

const AT_ALTAR: RelicPlace = { kind: "altar" };

/** The target id of `team`'s relic: no seat's id has a `/` in it. */
export function relicId(team: number): string {
  return carriedObjectId("relic", team);
}

/** The team whose relic `id` names, or `undefined` if it names none. */
export function relicTeamOf(id: string): number | undefined {
  return carriedObjectTeam("relic", id);
}

/** Every relic at its spawn. */
export function initialRelics(field: RelicField): RelicsState {
  return { relics: field.spawns.map(({ team }) => ({ team, place: AT_SPAWN })) };
}

/** The relic `carrierId` carries, or `undefined`. */
export function carriedRelic(
  relics: readonly RelicState[],
  carrierId: string,
): RelicState | undefined {
  return carriedBy(relics, carrierId);
}

/** Whether `body` is on the altar: near enough for a carrier to score, on its layer or a ramp to it. */
export function onAltar(field: RelicField, body: BodyOnFloors): boolean {
  return (
    field.altar !== undefined &&
    atObjective(field.altar, field.altarLayer, body, BUNDLE_REACH_UNITS)
  );
}

/** Whether `team` carries `relicTeam`'s relic where its map's `carry` says so, rather than sending it home. */
export function carriesRelic(carry: RelicCarry, relicTeam: number, team: number): boolean {
  return (relicTeam === team) === (carry === "own");
}

/**
 * Where a player walks to for `targetId`, and on which layer: a relic
 * at its spawn or on the ground. `undefined` for one carried, and for
 * an id that names none.
 */
export function relicTargetPoint(
  field: RelicField,
  relics: readonly RelicState[],
  targetId: string,
): CarriedPoint | undefined {
  return bundlePoint("relic", field.spawns, relics, targetId);
}

/** `relicTargetPoint`, without its layer. */
export function relicTargetPosition(
  field: RelicField,
  relics: readonly RelicState[],
  targetId: string,
): Vec2 | undefined {
  return relicTargetPoint(field, relics, targetId)?.position;
}

/**
 * Why a member of `team`, `playerId`, may not walk to `targetId` and
 * take up or return a relic there now, or `undefined` if they may: one
 * their team carries wherever it lies, with empty hands; one it sends
 * home only on the ground, never at its spawn, and with empty hands.
 */
export function relicRefusal(
  field: RelicField,
  state: RelicsState,
  playerId: string,
  team: number,
  targetId: string,
): RelicRefusal | undefined {
  const refusal = bundleRefusal(
    "relic",
    field.spawns,
    state.relics,
    carries(field),
    playerId,
    team,
    targetId,
  );
  return refusal === "not-yours" ? "not-your-relic" : refusal;
}

/** Whose relic a member of a team carries on `field`, as `carriesRelic` says. */
function carries(field: RelicField): (relicTeam: number, team: number) => boolean {
  return (relicTeam, team) => carriesRelic(field.relicCarry, relicTeam, team);
}

/** One arrival, as `stepRelics` takes it: refused ones change nothing. */
function interact(field: RelicField, state: RelicsState, action: CarriedArrival): RelicsState {
  return { relics: takeBundle("relic", field.spawns, state.relics, carries(field), action) };
}

/** A carrier's score: the relic goes home, or rests on the altar, and their `team` has a point. */
function score(field: RelicField, state: RelicsState, carrierId: string, team: number): RelicStep {
  const relic = carriedRelic(state.relics, carrierId);
  if (relic === undefined) {
    return { state, scored: [] };
  }
  return {
    state: {
      relics: state.relics.map((each) =>
        each === relic
          ? { team: each.team, place: field.onScore === "home" ? AT_SPAWN : AT_ALTAR }
          : each,
      ),
    },
    scored: [team],
  };
}

/**
 * One tick of the relics (#1374): `actions` in order. The simulation
 * puts the scores first, so a carrier who reaches the altar and dies in
 * the same tick scores before the drop; and the drops before arrivals,
 * so a returned relic is returned once, by whoever reached it first.
 */
export function stepRelics(
  field: RelicField,
  state: RelicsState,
  actions: readonly RelicAction[],
): RelicStep {
  let next = state;
  const scored: number[] = [];
  for (const action of actions) {
    switch (action.kind) {
      case "score": {
        const step = score(field, next, action.carrierId, action.team);
        next = step.state;
        scored.push(...step.scored);
        break;
      }
      case "drop":
        next = {
          relics: dropCarried(next.relics, action.carrierId, action.position, action.layer),
        };
        break;
      case "interact":
        next = interact(field, next, action);
        break;
    }
  }
  return { state: next, scored };
}
