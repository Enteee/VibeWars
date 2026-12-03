import type { Vec2 } from "../vec2.js";

/**
 * What a Guild Battle's flag (#1225) and a Relic Run's relic (#1374)
 * share, GW1's bundles: one a team, at its spawn, in a carrier's hands
 * or lying where it fell. Each mode adds what it does on arrival; where
 * one is, how it drops and where a player walks for it are here, once.
 *
 * Pure, as `flags.ts` and `relics.ts` are.
 */

/** The flag stand's target id: no seat or creature id is this. */
export const FLAG_STAND_ID = "flag-stand";

/** Where a team's bundle starts, from its map's spawn objective. */
export interface CarriedSpawn {
  readonly team: number;
  readonly position: Vec2;
  /** The layer it starts on (ADR-0051). */
  readonly layer: number;
}

/** Where a bundle lies, or a player walks to for it: a point on a layer. */
export interface CarriedPoint {
  readonly position: Vec2;
  readonly layer: number;
}

/** Where a bundle is: at its spawn, in someone's hands, or on the ground. */
export type CarriedPlace =
  | { readonly kind: "spawn" }
  | { readonly kind: "carried"; readonly carrierId: string }
  | { readonly kind: "ground"; readonly position: Vec2; readonly layer: number };

/** A team's bundle, in a place of `Place`: a flag has one more, the stand. */
export interface CarriedObject<Place extends { readonly kind: string } = CarriedPlace> {
  readonly team: number;
  readonly place: Place;
}

/** A carrier who lets go: dead, leaving, or on the Drop button. */
export interface CarriedDrop {
  readonly kind: "drop";
  readonly carrierId: string;
  readonly position: Vec2;
  /** The layer of whoever let go: it lies there, and is taken up from there (ADR-0051). */
  readonly layer: number;
}

/** A player who reached a bundle, or the stand, this tick, and where they stand. */
export interface CarriedArrival {
  readonly kind: "interact";
  readonly playerId: string;
  readonly team: number;
  readonly targetId: string;
  /** Where a bundle they already carry falls when they take up another (GW1). */
  readonly position: Vec2;
  readonly layer: number;
}

export const AT_SPAWN: CarriedPlace = { kind: "spawn" };

/** The bundles a target id can name, by their id's prefix. */
export type CarriedKind = "flag" | "relic";

/** The target id of `team`'s bundle of `kind`: no seat's id has a `/` in it. */
export function carriedObjectId(kind: CarriedKind, team: number): string {
  return `${kind}/${String(team)}`;
}

/** The team whose bundle of `kind` `id` names, or `undefined` if it names none. */
export function carriedObjectTeam(kind: CarriedKind, id: string): number | undefined {
  const match = /^(flag|relic)\/(\d+)$/.exec(id);
  return match?.[1] === kind ? Number(match[2]) : undefined;
}

/** Whether `id` names a flag, a relic or the flag stand: what Space walks to, not a body. */
export function isCarriedObjectId(id: string): boolean {
  return (
    id === FLAG_STAND_ID ||
    carriedObjectTeam("flag", id) !== undefined ||
    carriedObjectTeam("relic", id) !== undefined
  );
}

/** Any team's bundle, whatever places its mode adds. */
type AnyCarried = CarriedObject<{ readonly kind: string }>;

/** How near a player walks before taking up, returning or planting a bundle. */
export const BUNDLE_REACH_UNITS = 60;
/** A carrier's speed is multiplied by this (GW1's 25% slow): hands full of flag or relic. */
export const BUNDLE_CARRIER_SPEED = 0.75;

/** Why Space on a bundle does nothing: not there, or not yours to take nor return. */
export type BundleRefusal = "no-target" | "not-yours";

/**
 * Whether a member of `team` carries `bundleTeam`'s bundle when they
 * reach it, rather than sending it home: each mode says whose its
 * players carry.
 */
export type CarriesBundle = (bundleTeam: number, team: number) => boolean;

/**
 * Where a player walks to for `targetId`, a bundle of `kind`, and on
 * which layer: its spawn, or where it lies. `undefined` for one carried
 * or in a mode's own place, and for an id that names none.
 */
export function bundlePoint(
  kind: CarriedKind,
  spawns: readonly CarriedSpawn[],
  objects: readonly AnyCarried[],
  targetId: string,
): CarriedPoint | undefined {
  const object = objects.find(({ team }) => carriedObjectId(kind, team) === targetId);
  return object === undefined ? undefined : lyingPoint(spawns, object);
}

/**
 * Why a member of `team` may not walk to `targetId`, a bundle of
 * `kind`, and take it up or return it now, or `undefined` if they may
 * (GW1): one they carry wherever it lies, one they send home only on
 * the ground, never at its spawn. Full hands are no bar: `takeBundle`
 * swaps.
 */
export function bundleRefusal(
  kind: CarriedKind,
  spawns: readonly CarriedSpawn[],
  objects: readonly AnyCarried[],
  carries: CarriesBundle,
  team: number,
  targetId: string,
): BundleRefusal | undefined {
  const object = objects.find((each) => carriedObjectId(kind, each.team) === targetId);
  if (object === undefined || lyingPoint(spawns, object) === undefined) {
    return "no-target";
  }
  return !carries(object.team, team) && object.place.kind !== "ground" ? "not-yours" : undefined;
}

/**
 * `objects` once `playerId`, of `team`, has reached `targetId`, a bundle
 * of `kind`: one they carry is in their hands, and the one they held
 * lies at their feet (GW1: taking a second drops the first); a foe's
 * lying one is back at its spawn. Refused, by `bundleRefusal`, nothing
 * changes.
 */
export function takeBundle<T extends AnyCarried>(
  kind: CarriedKind,
  spawns: readonly CarriedSpawn[],
  objects: readonly T[],
  carries: CarriesBundle,
  arrival: CarriedArrival,
): readonly (T | CarriedObject)[] {
  const { playerId, team, targetId, position, layer } = arrival;
  if (bundleRefusal(kind, spawns, objects, carries, team, targetId) !== undefined) {
    return objects;
  }
  const target = objects.find((object) => carriedObjectId(kind, object.team) === targetId);
  const takes = target !== undefined && carries(target.team, team);
  const hands = takes ? dropCarried(objects, playerId, position, layer) : objects;
  return hands.map((object) => {
    if (carriedObjectId(kind, object.team) !== targetId) {
      return object;
    }
    return takes
      ? { team: object.team, place: { kind: "carried", carrierId: playerId } }
      : { team: object.team, place: AT_SPAWN };
  });
}

/** The bundle `carrierId` carries, or `undefined`. */
export function carriedBy<T extends AnyCarried>(
  objects: readonly T[],
  carrierId: string,
): T | undefined {
  return objects.find(({ place }) => carrierOf(place) === carrierId);
}

/** `objects` with the one `carrierId` carries lying at `position` on `layer`; unchanged if none. */
export function dropCarried<T extends AnyCarried>(
  objects: readonly T[],
  carrierId: string,
  position: Vec2,
  layer: number,
): (T | CarriedObject)[] {
  return objects.map((object) =>
    carrierOf(object.place) === carrierId
      ? { team: object.team, place: { kind: "ground", position, layer } }
      : object,
  );
}

/**
 * Where a player walks to for `object`, and on which layer: its spawn,
 * or where it lies. `undefined` while carried, or in a mode's own place.
 */
export function lyingPoint(
  spawns: readonly CarriedSpawn[],
  object: AnyCarried,
): CarriedPoint | undefined {
  const place: { readonly kind: string } = object.place;
  if (!isCarried(place)) {
    return undefined;
  }
  switch (place.kind) {
    case "spawn": {
      const spawn = spawns.find(({ team }) => team === object.team);
      return spawn === undefined ? undefined : { position: spawn.position, layer: spawn.layer };
    }
    case "ground":
      return { position: place.position, layer: place.layer };
    case "carried":
      return undefined;
  }
}

/** `lyingPoint`, without its layer. */
export function lyingPosition(
  spawns: readonly CarriedSpawn[],
  object: AnyCarried,
): Vec2 | undefined {
  return lyingPoint(spawns, object)?.position;
}

/**
 * The drops of every carrier `fallen` says is down this tick, where it
 * says they lie: the simulation's dead.
 */
export function fallenDrops(
  objects: readonly AnyCarried[],
  fallen: (carrierId: string) => CarriedPoint | undefined,
): CarriedDrop[] {
  return objects.flatMap(({ place }) => {
    const carrierId = carrierOf(place);
    const point = carrierId === undefined ? undefined : fallen(carrierId);
    return carrierId === undefined || point === undefined
      ? []
      : [{ kind: "drop" as const, carrierId, ...point }];
  });
}

/** Who carries a bundle in `place`, or `undefined` if nobody does. */
function carrierOf(place: { readonly kind: string }): string | undefined {
  return isCarried(place) && place.kind === "carried" ? place.carrierId : undefined;
}

/** Whether `place` is one of the three every bundle has, not a mode's own. */
function isCarried(place: { readonly kind: string }): place is CarriedPlace {
  return place.kind === "spawn" || place.kind === "carried" || place.kind === "ground";
}
