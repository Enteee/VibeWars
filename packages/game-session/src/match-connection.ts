import type {
  CapturePoint,
  ChainRole,
  CombatEvent,
  CompanionMode,
  CreatureKind,
  CreatureLook,
  FlagState,
  OffhandId,
  ProfessionId,
  RelicState,
  StandState,
  StatusId,
  Vec2,
} from "@vibewars/game-core";
import type {
  CastRefusedMessage,
  ClientIntent,
  CombatBatchMessage as WireCombatBatchMessage,
  CombatMessage as WireCombatMessage,
  MapDescriptor,
  MatchRecordTeam,
  PeerCall,
  SkillBarSlot,
  WireCalls,
  WireCape,
  WireCosmetics,
  WireDeck,
  WireLift,
  WirePing,
  WireMatchChart,
  WireStroke,
  WireWeaponSets,
  WireMatchPhase,
  WirePreMatch,
} from "@vibewars/game-protocol";

/**
 * What a match looks like to the client, whoever runs it: the plain
 * snapshot/intent interface the renderer, the HUD and the input handler are
 * written against (ADR-0001).
 *
 * Implemented by the Training Ground's local simulation (#2 §4.3) and,
 * over a `Transport`, this package's P2P client (#375). It lives here so
 * both share it.
 */

export interface PlayerSnapshot {
  readonly sessionId: string;
  /** The display name the server settled on; never the session id. */
  readonly name: string;
  /** The player's guild tag (#1406), drawn after the name; `undefined` for none. */
  readonly guildTag: string | undefined;
  /** The player's hero rank (#2702), 0 for none. */
  readonly heroRank: number;
  /** Worn behind the body (#1422); `undefined` for none. */
  readonly guildCape: WireCape | undefined;
  /**
   * What its key says it wears (ADR-0056), from the host's last
   * `"cosmetics"`; `undefined` for a bot or no key. Unchecked: the viewer
   * draws only what it verifies.
   */
  readonly worn: SeatWorn | undefined;
  readonly x: number;
  readonly y: number;
  /** Where the player faces, radians, `atan2` convention, 0 = +x (#187). */
  readonly facing: number;
  /** The discrete layer it stands on (ADR-0051): how the renderer lifts and orders it. */
  readonly layer: number;
  /** Who this player is targeting, or `undefined` for no target. */
  readonly targetSessionId: string | undefined;
  /** Who this player is attacking with their weapon, or `undefined` (#160). */
  readonly attackTargetSessionId: string | undefined;
  /** Whether this player is walking to a clicked point (#310, #342). */
  readonly walking: boolean;
  readonly health: number;
  readonly maxHealth: number;
  /** Absent for a foe (#5806), as `maxEnergy`, `overcast` and `energyPips` are: only its own team is told. */
  readonly energy?: number;
  readonly maxEnergy?: number;
  /** Maximum energy lost to overcast (#461); energy fills to `maxEnergy − overcast`. */
  readonly overcast?: number;
  /** Morale in percent (#843): the death penalty below 0, a boost above. */
  readonly morale: number;
  /** Base armor including the off-hand, before statuses. */
  readonly armor: number;
  /** Equipped weapon class id, or `undefined` if the server sent none. */
  readonly weaponId: string | undefined;
  /** The off-hand whose mark the arena draws (#276); `undefined` for none, or one this client does not know. */
  readonly offhandId: OffhandId | undefined;
  /**
   * The build's professions as the server resolved them (#281), or
   * `undefined` for none: a training dummy has neither, most players no
   * secondary.
   */
  readonly primaryProfession: ProfessionId | undefined;
  readonly secondaryProfession: ProfessionId | undefined;
  readonly team: number;
  readonly dead: boolean;
  /** Its corpse was exploited (#466): drawn darker. Only ever true while `dead`. */
  readonly corpseExploited: boolean;
  /**
   * Whole seconds until it comes back (#3367), `null` if it never will;
   * `undefined` while alive, and always for a foe: only its own team is told.
   */
  readonly respawnIn: number | null | undefined;
  readonly castingSkillId: string | undefined;
  readonly castRemaining: number;
  /** The current cast's whole length, dazed included; 0 when not casting. */
  readonly castTotal: number;
  /**
   * The swing under way (#560): seconds into it, and its whole length, the
   * hit landing at the end. `swingTotal` is 0 when not attacking. The
   * weapon mark's pose follows them; nothing is predicted.
   */
  readonly swingElapsed: number;
  readonly swingTotal: number;
  /** Seconds left lying down from a knockdown (#468); 0 standing. Drawn from this, never from the event. */
  readonly knockdownRemaining: number;
  /** Seconds left of a shrine raise's invulnerability (#1233); 0 when not. Drawn from this. */
  readonly invulnerableSeconds: number;
  /** The match second from which it may take a teleport again (#3030); 0 if it never took one. */
  readonly teleportReadyAt: number;
  /** Net health and energy pips as the host applies them (#504): ±10, 0 dead. Drawn, never derived. */
  readonly healthPips: number;
  readonly energyPips?: number;
  /** In the order applied, oldest first (#803). */
  readonly statuses: readonly StatusSnapshot[];
  /**
   * A creature's owner, kind and look (#1052, #1162), `undefined` for a
   * player or a dummy. A creature never counts for its team: not in the
   * scoreboard, the enemy pips or the music. `mode` is a companion's
   * (#1110), `null` for any other creature. `armedAttack` is the pet
   * attack its next blow carries (#1167), `null` when none is armed.
   * `ownerId` is `null` for a map's NPC, as a priest (#1186). `leaderId`
   * is whom a Ghostly Hero follows (#1377), `null` while it stays.
   * `auraRadius` is how far its aura reaches (#3306), `null` for none.
   * `skillId` is the skill that summoned it (#5511), `null` for none.
   */
  readonly creature:
    | {
        readonly ownerId: string | null;
        readonly kind: CreatureKind;
        readonly look: CreatureLook;
        readonly mode: CompanionMode | null;
        readonly armedAttack: ArmedAttackSnapshot | null;
        readonly leaderId: string | null;
        readonly auraRadius: number | null;
        /** The skill that summoned it (#5511); `null` for none, as a map's NPC. */
        readonly skillId: string | null;
      }
    | undefined;
  /** A lobby's bot plays it (#1193), not a peer. */
  readonly bot: boolean;
  /** Its player key's signet bits (#2805), as `WirePlayer.signet`; `undefined` for none. */
  readonly signet: number | undefined;
}

/** A companion's armed pet attack (#1167): a pet-attack skill, and when it lapses. */
export interface ArmedAttackSnapshot {
  readonly skillId: string;
  /** Match clock (`elapsedSeconds`) at which it lapses unused. */
  readonly endsAt: number;
}

/** One status on a player (#803): what the effects monitor draws. */
export interface StatusSnapshot {
  readonly id: StatusId;
  /**
   * Match clock (`elapsedSeconds`) at which it runs out; `null` for a
   * maintained enchantment (#837), which lasts until something ends it,
   * and for a spirit's aura (#1064), which lasts while its bearer is in range.
   */
  readonly endsAt: number | null;
  /**
   * The length of the application that set it: a duration bar's full
   * width. `null` exactly when `endsAt` is.
   */
  readonly durationSeconds: number | null;
  /** Who applied it; it keeps the id after they leave the match. */
  readonly casterId: string;
}

export interface MatchSnapshot {
  readonly selfSessionId: string;
  readonly players: readonly PlayerSnapshot[];
  /** Each team's points by team index (#2682): one a team. */
  readonly score: readonly number[];
  readonly elapsedSeconds: number;
  readonly phase: WireMatchPhase;
  /** The wait before the start (#3818); `null` once `active`. */
  readonly preMatch: WirePreMatch | null;
  /** The winning team, or `undefined` while active or on a draw. */
  readonly winningTeam: number | undefined;
  /** "score", "time", "sudden-death", "annihilation", "morale", "guild-lord", "aggression", "host-left", or `undefined` while active. */
  readonly endReason: string | undefined;
  /** Seconds on the Elite Zaishen Battle's clock (#2692), only once it has ended. */
  readonly clearSeconds?: number | undefined;
  /** Who played on each team and with what build (#3903), only once it has ended. */
  readonly teams?: readonly MatchRecordTeam[] | undefined;
  /** Weapon shots and flying spells in flight, oldest first (#160, #535). */
  readonly projectiles: readonly ProjectileSnapshot[];
  /** Wards on the ground, oldest first (#1087). */
  readonly groundEffects: readonly GroundEffectSnapshot[];
  /** Your team's traps, oldest first (#1105); a foe's never reach you. */
  readonly traps: readonly GroundEffectSnapshot[];
  /** A Guild Battle's flags and where each is (#1225); `[]` on a map without a stand. */
  readonly flags: readonly FlagState[];
  /** Who holds the flag stand (#1225); `undefined` on a map without one. */
  readonly stand: StandState | undefined;
  /** Each team's aggression by team index on a Guild Battle (#1222, #1226); `[]` on any other. */
  readonly aggression: readonly number[];
  /** A Relic Run's relics and where each is (#1374); `[]` on a map without an altar. */
  readonly relics: readonly RelicState[];
  /** The altar a relic is run to (#1374), or a ghost claims (#1377); `undefined` on a map without one. */
  readonly altar: Vec2 | undefined;
  /** The team that holds King of the Hill's altar (#1377); `undefined` for nobody, and off such a map. */
  readonly altarHolder: number | undefined;
  /** Seconds its holder has kept it since the claim or the last point (#1377); 0 off such a map. */
  readonly altarHeldSeconds: number;
  /** Every Capture Points shrine and who holds it (#1378); `[]` on a map without them. */
  readonly capturePoints: readonly CapturePoint[];
  /** Whether each of the map's gates is open (#2691); `[]` on a map without them. */
  readonly gates: readonly boolean[];
  /** Whether each of the map's switches points up (#3025), `null` while hidden (#4581); `[]` on a map without them. */
  readonly switches: readonly (boolean | null)[];
  /** Whether each of the map's teleports is on (#3030); `[]` on a map without them. */
  readonly teleports: readonly boolean[];
  /** Each of the map's breakable walls' health (#3031); `[]` on a map without them. */
  readonly breakables: readonly number[];
  /** Each of the map's switched decks (#3068), up or down and its cracks; `[]` on a map without them. */
  readonly decks: readonly WireDeck[];
  /** Each of the map's lifts (#3079), where it is and how high; `[]` on a map without them. */
  readonly lifts: readonly WireLift[];
  /** What each player did, from the host's `ended` (#1057); `undefined` until then. */
  readonly summary: readonly MatchSummaryRow[] | undefined;
  /** The match's charts, from the host's `match-chart` after `ended` (#3564); `undefined` until they have all come. */
  readonly chart: WireMatchChart | undefined;
}

/**
 * The match as a viewer sees it (#480): everyone's, no one's own. No
 * self, and no traps, which only their own team is ever sent.
 */
export type ObservedSnapshot = Omit<MatchSnapshot, "selfSessionId" | "traps">;

/** A ward or a trap on the ground (#1087, #1105): a circle at `x`, `y` in `team`'s colour, until `endsAt`. */
export interface GroundEffectSnapshot {
  readonly id: number;
  /** The skill that placed it, for its icon. */
  readonly skillId: string;
  readonly team: number;
  readonly x: number;
  readonly y: number;
  /** The layer it lies on (ADR-0051). */
  readonly layer: number;
  readonly radius: number;
  /** Match clock (`elapsedSeconds`) at which it ends. */
  readonly endsAt: number;
  /** How long it was placed for. */
  readonly durationSeconds: number;
}

/** One player's line in the match summary (#1057), as the host tallied it: whole numbers. */
export interface MatchSummaryRow {
  readonly id: string;
  readonly name: string;
  /** The seat's guild tag (#1406); `null` for none. */
  readonly guildTag: string | null;
  /** The seat's hero rank (#2702), 0 for none. */
  readonly heroRank: number;
  readonly team: number;
  /** The player's signet bits (#2822); `null` for a bot. */
  readonly signet: number | null;
  readonly damage: number;
  readonly healing: number;
  readonly taken: number;
  readonly kills: number;
  readonly deaths: number;
  readonly interrupts: number;
}

/**
 * A ranged weapon's shot or a flying spell, as released: it flies from `from` to `to` over
 * `flightSeconds`, starting at `launchedAt` on the match clock.
 */
export interface ProjectileSnapshot {
  readonly id: number;
  /** The shooter's session id, for the side's tint. */
  readonly attackerId: string;
  /**
   * The spell it carries (#535), which picks the sprite; `undefined` for
   * a weapon's shot, drawn from its shooter's `weaponId`.
   */
  readonly skillId: string | undefined;
  /** The attack skill a weapon's shot carries (#5472), for its look; `undefined` for none. */
  readonly attackSkillId: string | undefined;
  readonly from: { readonly x: number; readonly y: number };
  readonly to: { readonly x: number; readonly y: number };
  readonly fromLayer: number;
  readonly toLayer: number;
  readonly launchedAt: number;
  readonly flightSeconds: number;
}

/** One slot of the server-assigned skill bar. */
export type SkillSlot = SkillBarSlot;

/** One slot's recharge: `remaining` is 0 and `spent` false when the skill is ready. */
export interface SlotRecharge {
  readonly remaining: number;
  /** What the recharge started with, for the wipe's proportion. */
  readonly total: number;
  /** Spent until a morale boost (#474): Resurrection Signet's, used. */
  readonly spent: boolean;
}

/**
 * Your team's calls (#443): the foe called, if any, the live pings, and
 * the live compass line segments (#2391), oldest first, `remaining`
 * counted down on the match clock to now.
 */
export interface CallsSnapshot {
  readonly target: WireCalls["target"];
  readonly pings: readonly WirePing[];
  readonly strokes: readonly WireStroke[];
}

export const NO_CALLS: CallsSnapshot = { target: null, pings: [], strokes: [] };

/** A `"combat"` message, its events game-core's. */
export type CombatMessage = WireCombatMessage<CombatEvent>;

/** What one `"combat"` message carries: a tick's entries, in combat-log order (#288). */
export type CombatBatchMessage = WireCombatBatchMessage<CombatEvent>;

/**
 * Where a match's link to its host stands. `host-left` is the host saying
 * it is going; `lost` is it gone without a word, which a guest cannot tell
 * from its own drop.
 */
export type ConnectionState = "online" | "reconnecting" | "lost" | "host-left";

export interface MatchConnection {
  readonly selfSessionId: string;
  /** Notifies when the connection drops and when it comes back. */
  onConnectionChange(handler: (state: ConnectionState) => void): void;
  /** The match's static geometry, received once on join (brief §19). */
  readonly map: MapDescriptor;
  /**
   * How long the match runs, from the host (#476): the clock counts down
   * from it. `null` for one with no limit, as training is.
   */
  readonly timeLimitSeconds: number | null;
  /**
   * The server-assigned skill bar, received on join and again whenever a
   * slot changes, such as a cost a glyph lowers (#637): every slot in its
   * place, `null` where it is empty (#347).
   */
  readonly skillBar: readonly (SkillSlot | null)[];
  /**
   * Attribute id to effective rank, as the host resolved this player's
   * build, a starter build included: what the bar's tooltips describe (#485).
   */
  readonly ranks: ReadonlyMap<string, number>;
  /**
   * The weapon sets this player carries, and which is in hand or queued
   * (#489): sent on join and when either changes; `undefined` until the
   * first arrives.
   */
  readonly weaponSets: WireWeaponSets | undefined;
  sendIntent(intent: ClientIntent): void;
  getSnapshot(): MatchSnapshot;
  onCombat(handler: (message: CombatMessage) => void): void;
  /** Why the server refused one of this player's casts, sent to them alone. */
  onCastRefused(handler: (message: CastRefusedMessage) => void): void;
  /** This player's recharges right now, one entry per skill-bar slot (#152). */
  getRecharges(): readonly SlotRecharge[];
  /**
   * The slot this player pressed during an activation or an aftercast,
   * waiting to go next (#1722); `undefined` for none.
   */
  getQueuedSlot(): number | undefined;
  /**
   * This player's adrenaline right now, one entry per skill-bar slot
   * (#463): the units its skill holds, 0 for one that costs none.
   */
  getAdrenaline(): readonly number[];
  /**
   * Seconds until this player's adrenaline is lost out of combat (#828),
   * never below 0; `null` while every slot is empty.
   */
  getAdrenalineLossIn(): number | null;
  /**
   * The chain mark this player left on `targetId` and still running
   * (#916): which dagger attack of theirs last hit it; `undefined` for
   * none, or one run out.
   */
  getChainMark(targetId: string): ChainRole | undefined;
  /**
   * Call a foe for your team, ping a spot (#443), or draw on the compass
   * (#2391). The host may drop it, and says nothing.
   */
  sendCall(call: PeerCall): void;
  /** Your team's calls right now; nobody else's ever reach you. */
  getCalls(): CallsSnapshot;
  /**
   * Tell the host this player's first frame of the match is drawn (#3852):
   * the pre-match countdown waits for it. Sent once; later calls do nothing.
   */
  sceneReady(): void;
  disconnect(): Promise<void>;
}

/** A seat's signed cosmetics (ADR-0056) and the key that signed them. */
export interface SeatWorn {
  readonly playerPubkey: string;
  readonly cosmetics: WireCosmetics;
}
