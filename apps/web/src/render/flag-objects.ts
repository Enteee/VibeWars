import {
  FLAG_STAND_ID,
  STAND_HOLD_SECONDS,
  flagId,
  relicId,
  switchTargetId,
  type CapturePoint,
  type CarriedSpawn,
  type FlagField,
  type FlagPlace,
  type FlagState,
  type RelicField,
  type RelicPlace,
  type RelicState,
  type StandState,
  type Vec2,
} from "@vibewars/game-core";
import type { GateDescriptor, SwitchDescriptor, TeleportDescriptor } from "@vibewars/game-protocol";
import type { MapShrine } from "@vibewars/game-maps/match-fields";
import type { GateLook } from "@vibewars/game-maps/schema";
import type { PlayerSnapshot } from "@vibewars/game-session";
import { teamSide, type RenderableActor, type RenderableShape } from "./arena-snapshot.js";
import type { DrawnClickable } from "./pick.js";
import { elevationOf } from "./render-order.js";
import type { SwitchTarget } from "./switch-link.js";

/**
 * A Guild Battle's flags and flag stand as the arena draws them (#1225),
 * and a Relic Run's relics as flags (#1374): stand-in shapes until their
 * asset card. Pure, so where each is drawn and what a right click picks
 * are testable without Phaser.
 */

/** How far from a flag's foot a right click picks it, world units. */
export const FLAG_PICK_RADIUS = 24;
/** The stand's ring, and how far from its centre a right click picks it. */
export const STAND_RADIUS = 36;

/**
 * Where a flag or relic is (#4387): at its spawn, on the stand, on a
 * carrier, or lying where it fell.
 */
export type FlagSpot =
  | { readonly place: "home" }
  | { readonly place: "stand" }
  | { readonly place: "carried"; readonly carrierId: string }
  | { readonly place: "ground" };

/** A flag or a relic where it is: at its spawn, on the ground, on the stand or on its carrier's back. */
export interface RenderableFlag {
  /** Its target id, `flag/<team>` or `relic/<team>`. */
  readonly id: string;
  /** A banner, or a relic's reliquary (#4387). */
  readonly kind: "flag" | "relic";
  /** Its team, in its real colour (#4387): a third team's is never the foe's. */
  readonly team: Team;
  /** Its foot: the carrier's position while carried. */
  readonly position: Vec2;
  /** The layer it lies on, or its carrier stands on (ADR-0051): drawn lifted by it. */
  readonly layer: number;
  /** Carried, nowhere to pick; on the stand, the stand is what a click picks. */
  readonly spot: FlagSpot;
}

export interface RenderableStand {
  readonly id: string;
  readonly position: Vec2;
  /** The layer it stands on (ADR-0051): drawn lifted by it. */
  readonly layer: number;
  /** Whose flag is on it; `undefined`, unlit, for nobody's. */
  readonly holder: Team | undefined;
  /** How far its holder is toward `STAND_HOLD_SECONDS`, 0..1 (#4387). */
  readonly held: number;
}

/** A Relic Run or King of the Hill altar (#1374, #1377) and who holds it (#4387). */
export interface RenderableAltar {
  readonly position: Vec2;
  /** The layer it stands on (ADR-0051). */
  readonly layer: number;
  /** King of the Hill's holder; `undefined`, unlit, for nobody, and on a Relic Run. */
  readonly holder: Team | undefined;
}

/** A team's resurrection shrine (#1199, #4387), in its real team colour. */
export interface RenderableShrine {
  readonly position: Vec2;
  /** The layer it stands on (ADR-0051). */
  readonly layer: number;
  readonly team: Team;
}

/** `team` from `selfTeam`'s view; a spectator reads team 0 as theirs, as the scoreboard does. */
function teamOf(team: number, selfTeam: number | undefined): Team {
  return teamSide(team, selfTeam ?? 0);
}

/** The bundles in a snapshot, flags and relics (#1225, #1374), and the maps' fields they lie on. */
export interface Bundles {
  readonly flags: readonly FlagState[];
  readonly flagField: FlagField | undefined;
  readonly relics: readonly RelicState[];
  readonly relicField: RelicField | undefined;
}

/**
 * Every flag and relic that can be drawn (#1225, #1374, #4631), one way:
 * one whose carrier is not in the snapshot is not drawn, nor any on a
 * map without its field, nor a relic resting on its altar, which the
 * altar's own art carries.
 */
export function renderableBundles(
  bundles: Bundles,
  players: readonly PlayerSnapshot[],
  selfTeam: number | undefined,
): RenderableFlag[] {
  const { flags, flagField, relics, relicField } = bundles;
  const stand =
    flagField === undefined
      ? undefined
      : { position: flagField.stand, layer: flagField.standLayer };
  const drawn = (
    kind: RenderableFlag["kind"],
    spawns: readonly CarriedSpawn[],
    { team, place }: { readonly team: number; readonly place: FlagPlace | RelicPlace },
  ): RenderableFlag[] => {
    const foot = flagFoot(spawns, stand, team, place, players);
    return foot === undefined || place.kind === "altar"
      ? []
      : [
          {
            id: kind === "flag" ? flagId(team) : relicId(team),
            kind,
            team: teamOf(team, selfTeam),
            ...foot,
            spot: spotOf(place),
          },
        ];
  };
  return [
    ...(flagField === undefined
      ? []
      : flags.flatMap((flag) => drawn("flag", flagField.spawns, flag))),
    ...(relicField === undefined
      ? []
      : relics.flatMap((relic) => drawn("relic", relicField.spawns, relic))),
  ];
}

function spotOf(place: FlagPlace): FlagSpot {
  switch (place.kind) {
    case "spawn":
      return { place: "home" };
    case "stand":
      return { place: "stand" };
    case "carried":
      return { place: "carried", carrierId: place.carrierId };
    case "ground":
      return { place: "ground" };
  }
}

/** A point on a layer (ADR-0051). */
interface FlagFoot {
  readonly position: Vec2;
  readonly layer: number;
}

/** Where a flag or relic stands, or its carrier, from the map's spawns and stand; none on an altar. */
function flagFoot(
  spawns: readonly CarriedSpawn[],
  stand: FlagFoot | undefined,
  team: number,
  place: FlagPlace | RelicPlace,
  players: readonly PlayerSnapshot[],
): FlagFoot | undefined {
  switch (place.kind) {
    case "altar":
      return undefined;
    case "spawn": {
      const spawn = spawns.find((at) => at.team === team);
      return spawn === undefined ? undefined : { position: spawn.position, layer: spawn.layer };
    }
    case "ground":
      return { position: place.position, layer: place.layer };
    case "stand":
      return stand;
    case "carried": {
      const carrier = players.find((player) => player.sessionId === place.carrierId);
      return carrier === undefined
        ? undefined
        : { position: { x: carrier.x, y: carrier.y }, layer: carrier.layer };
    }
  }
}

/** The stand, in its holder's colour; `undefined` on a map without one. */
export function renderableStand(
  stand: StandState | undefined,
  field: FlagField | undefined,
  selfTeam: number | undefined,
): RenderableStand | undefined {
  if (field === undefined || stand === undefined) {
    return undefined;
  }
  return {
    id: FLAG_STAND_ID,
    position: field.stand,
    layer: field.standLayer,
    holder: stand.holder === undefined ? undefined : teamOf(stand.holder, selfTeam),
    held: Math.min(1, Math.max(0, stand.heldSeconds / STAND_HOLD_SECONDS)),
  };
}

/** The altar, lit for its holder; `undefined` on a map without one. */
export function renderableAltar(
  layer: number | undefined,
  altar: Vec2 | undefined,
  holder: number | undefined,
  selfTeam: number | undefined,
): RenderableAltar | undefined {
  if (altar === undefined || layer === undefined) {
    return undefined;
  }
  return {
    position: altar,
    layer,
    holder: holder === undefined ? undefined : teamOf(holder, selfTeam),
  };
}

/** Each team's resurrection shrine (#1199), from `selfTeam`'s view. */
export function renderableShrines(
  shrines: readonly MapShrine[],
  selfTeam: number | undefined,
): RenderableShrine[] {
  return shrines.map(({ team, position, layer }) => ({
    position,
    layer,
    team: teamOf(team, selfTeam),
  }));
}

/**
 * Draw `flag` lifted by what this returns (#3634), which records it in
 * `out` for a right click to target as a body is, where it shows: a flag
 * lying at its spawn or on the ground. A carried flag is its carrier's to
 * click, and one on the stand the stand's.
 */
export function recordFlag(
  out: DrawnClickable[],
  flag: RenderableFlag,
  ground: number,
  depth: number,
): number {
  const lift = elevationOf(flag.layer, ground);
  if (flag.spot.place === "home" || flag.spot.place === "ground") {
    const { x, y } = flag.position;
    out.push({
      kind: "flag",
      id: flag.id,
      hit: { circle: { x, y: y - lift, r: FLAG_PICK_RADIUS } },
      depth,
    });
  }
  return lift;
}

/** Draw the stand lifted by what this returns (#3634), which records it in `out` where it shows. */
export function recordStand(
  out: DrawnClickable[],
  stand: RenderableStand,
  ground: number,
  depth: number,
): number {
  const lift = elevationOf(stand.layer, ground);
  const { x, y } = stand.position;
  out.push({
    kind: "stand",
    id: stand.id,
    hit: { circle: { x, y: y - lift, r: STAND_RADIUS } },
    depth,
  });
  return lift;
}

/** A team as the arena colours it: yours, the foe, or a third (#2684). */
export type Team = RenderableActor["team"];

/**
 * A Capture Points shrine (#1378) as the arena draws it (#4385): whose
 * it is, who is taking it and how far, and which teams contest it, each
 * in its real team colour, so a third team never looks like the foe.
 */
export interface RenderableCapturePoint {
  readonly position: Vec2;
  /** The layer it stands on (ADR-0051): its shrine stands on that floor. */
  readonly layer: number;
  /** Whose it is; `undefined`, neutral stone, for nobody's. */
  readonly owner: Team | undefined;
  /** Who is filling or draining it, and how far it is; only while `0 < progress < 1`. */
  readonly capture: { readonly team: Team; readonly fraction: number } | undefined;
  /** The teams standing on it when two or more are, its progress frozen; `[]` otherwise. */
  readonly contested: readonly Team[];
}

/** A gate (#2691): its pressure plate in its team's colour (#4393), or none for anyone's. */
export interface RenderableGate {
  /** A switch's gate (#3025) has no plate. */
  readonly plate: { readonly position: Vec2; readonly team: Team | undefined } | undefined;
  readonly open: boolean;
  /**
   * What it stops while closed (#3031): `all`, a door of the map's walls;
   * `bodies-and-shots`, an energy barrier, drawn as a curtain sight passes.
   */
  readonly blocks: GateDescriptor["blocks"];
  /** The wall it opens: an open gate leaves its outline on the ground. */
  readonly wall: RenderableShape;
  /** The layer its wall stands on (ADR-0051): its ghost lies on that layer's ground. */
  readonly layer: number;
  /** What it is drawn as (#3068): a door, a portcullis, or a secret passage in the rock. */
  readonly look: GateLook;
}

/** Every gate, from your side's view; `[]` on a map without them. */
export function renderableGates(
  gates: readonly GateDescriptor[],
  layers: readonly number[],
  looks: readonly GateLook[],
  open: readonly boolean[],
  selfTeam: number | undefined,
): RenderableGate[] {
  return gates.map(({ opener, wall, blocks }, at) => ({
    plate:
      opener.kind === "plate"
        ? {
            position: opener.plate,
            team: opener.team === null ? undefined : teamOf(opener.team, selfTeam),
          }
        : undefined,
    open: open[at] === true,
    blocks,
    wall,
    layer: layers[at] ?? 0,
    look: looks[at] ?? "door",
  }));
}

/** A switch (#3025) as the arena draws it: its lever, raised or thrown. */
export interface RenderableSwitch {
  /** What a click on it targets: `switch-<id>`. */
  readonly id: string;
  /** Its id on the map, which names its mark. */
  readonly mark: string;
  readonly position: Vec2;
  readonly layer: number;
  readonly up: boolean;
  /** What it works (#3236), in its map's order, each open, on, up or high as `on` says. */
  readonly targets: readonly LinkedTarget[];
}

/** A lever's target (#3236) as it stands now: a gate open, a portal on, a bridge up, a lift high. */
export interface LinkedTarget extends SwitchTarget {
  readonly on: boolean;
}

/** Where each kind of target's state is, by its `at`. */
export interface TargetStates {
  readonly gates: readonly boolean[];
  readonly teleports: readonly boolean[];
  readonly decks: readonly { readonly up: boolean }[];
  readonly lifts: readonly { readonly phase: string }[];
}

function targetOn({ source, at }: SwitchTarget, states: TargetStates): boolean {
  switch (source) {
    case "gate":
      return states.gates[at] === true;
    case "teleport":
      return states.teleports[at] === true;
    case "deck":
      return states.decks[at]?.up === true;
    case "lift": {
      const phase = states.lifts[at]?.phase;
      return phase === "high" || phase === "rising";
    }
  }
}

/** How near a click comes to a switch to pick it. */
export const SWITCH_PICK_RADIUS = 18;

/**
 * Every switch, pointing as `up` says, with what it works (`targets`, by
 * switch, in the map's order) as `states` say; `[]` on a map without them.
 * One hidden (#4581), `null` in `up`, is not there at all.
 */
export function renderableSwitches(
  switches: readonly SwitchDescriptor[],
  up: readonly (boolean | null)[],
  targets: readonly (readonly SwitchTarget[])[],
  states: TargetStates,
): RenderableSwitch[] {
  return switches.flatMap(({ id, position, layer }, at) =>
    up[at] === null
      ? []
      : [
          {
            id: switchTargetId(id),
            mark: id,
            position,
            layer,
            up: up[at] !== false,
            targets: (targets[at] ?? []).map((target) => ({
              ...target,
              on: targetOn(target, states),
            })),
          },
        ],
  );
}

/** The target ids of the switches `up` says are hidden (#4581). */
export function hiddenSwitches(
  switches: readonly SwitchDescriptor[],
  up: readonly (boolean | null)[],
): string[] {
  return switches.flatMap(({ id }, at) => (up[at] === null ? [switchTargetId(id)] : []));
}

/** A portal (#3030) as the arena draws it: its entry, its exit, and whether it is on. */
export interface RenderableTeleport {
  /** Its id on the map, which names its mark. */
  readonly id: string;
  /** Its entry: a body inside `area` on `layer` goes. */
  readonly from: { readonly layer: number; readonly area: readonly Vec2[] };
  /** Where a body that goes stands. */
  readonly to: { readonly layer: number; readonly position: Vec2 };
  readonly on: boolean;
  /** Which pair hue it wears (#4393), so an entry matches its exit: its place in the map's list, mod 4. */
  readonly pair: number;
}

/** How many pair hues there are (#4393): a fifth portal wears the first's again. */
export const TELEPORT_PAIRS = 4;

/** Every teleport, on or off as `on` says; `[]` on a map without them. */
export function renderableTeleports(
  teleports: readonly TeleportDescriptor[],
  on: readonly boolean[],
): RenderableTeleport[] {
  return teleports.map(({ id, from, to }, at) => ({
    id,
    from: { layer: from.layer, area: from.area.points },
    to,
    on: on[at] === true,
    pair: at % TELEPORT_PAIRS,
  }));
}

/**
 * Draw `lever` lifted by what this returns (#3634), which records it in
 * `out` for a right click to target as a bundle is (#3025), where it shows.
 */
export function recordSwitch(
  out: DrawnClickable[],
  lever: RenderableSwitch,
  ground: number,
  depth: number,
): number {
  const lift = elevationOf(lever.layer, ground);
  const { x, y } = lever.position;
  out.push({
    kind: "switch",
    id: lever.id,
    hit: { circle: { x, y: y - lift, r: SWITCH_PICK_RADIUS } },
    depth,
  });
  return lift;
}

/** Every shrine, from your side's view; `[]` on a map without them. */
export function renderableCapturePoints(
  points: readonly CapturePoint[],
  selfTeam: number | undefined,
): RenderableCapturePoint[] {
  // A spectator reads team 0 as theirs, as the scoreboard does.
  const side = (team: number): Team => teamOf(team, selfTeam);
  return points.map((point) => ({
    position: point.position,
    layer: point.layer,
    owner: point.owner === null ? undefined : side(point.owner),
    capture:
      point.capturer === null || point.progress <= 0 || point.progress >= 1
        ? undefined
        : { team: side(point.capturer), fraction: point.progress },
    contested: point.contested.map(side),
  }));
}
