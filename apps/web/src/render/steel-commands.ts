/**
 * The Steel commands (#5889), after `docs/art/5273-steel-commands-study.md`:
 * Paragon board C, Command, the orders heard. The one idea: a Warrior's
 * shout with a gold spine. The gold lies on the middle line of the bark and
 * of the plate and nowhere else; a Warrior's have none.
 *
 * The earshot orders (slice 1C1):
 *
 * - **The order bark** (all five): L's bark on the renderer's ring, along
 *   the shouter's facing, with the spine along the arc's middle; Incoming!,
 *   the elite, adds A's hairline.
 * - **The command plate**: L's plate at L's place with the spine along its
 *   middle and one of L's shapes over it, by what the shout does: move, a
 *   chevron out (Fall Back!, Incoming!, Godspeed); guard, a bracket (Stand
 *   Your Ground!); life, a capped bar (We Shall Return!). One plate a body,
 *   shared with the Warrior's (`RALLY`).
 * - **The moving edge**: a move plate's outer edge lit while the body moves.
 * - **The break**: L's, the spine snapped with it, when the bearer's own
 *   attack spent the shout that owned the plate (Fall Back!, Stand Your
 *   Ground!). Every other end is L's fade.
 *
 * The conditional and the adrenal (slice 1C2, #5890):
 *
 * - **The plate on the hurt** (Never Surrender!): life's plate, only on who
 *   got the status; the bark alone when nobody was hurt.
 * - **The strike break** (Go for the Eyes!): the strike shape, a sawtooth,
 *   broken by the bearer's next attack.
 * - **The energy glint** (Never Give Up!): A's glint at every hand that got
 *   Energy, the shouter's included, and nothing worn after it.
 *
 * The directed four and the self shout (slice 1C3, #5892), the board's last:
 *
 * - **The call** (Make Haste!, Help!, Brace Yourself!, Find Their
 *   Weakness!): the bark turned to the ally it names, as L's take is to its
 *   foe; the shouter naming itself keeps the facing.
 * - **The cast test**: Brace Yourself! and Find Their Weakness! fire again
 *   later under their own skill id. The bark is the cast's alone.
 * - **The breath** (Help!): C2's, at the ally its heal gave Health.
 * - **The taunt** (Can't Touch This!): no bark, as it reaches no ally; the
 *   plate alone.
 * - **The break**: Make Haste!'s on the bearer's attack, Find Their
 *   Weakness!'s on the critical that fires it.
 *
 * Leadership's shouts (board F, slice 1F1, #5932), with no tell of their own,
 * as the status icon names the shout:
 *
 * - **Lead the Way!**: the call to the ally it names, and the move plate.
 * - **Make Your Time!**: the order bark alone; its adrenaline is not on the wire.
 * - **They're on Fire!**: the order bark and the guard plate.
 *
 * Nothing here says "while still", "while enchanted", the Health while
 * moving, the better raise, the regeneration, the critical chance, the
 * faster casts or the touches left: no field carries them.
 */

import { getSkill } from "@vibewars/game-core";
import { CAST_BAR_RISE } from "./cast-badge.js";
import type { Box } from "./graphics-cull.js";
import { capped, CASTER_HAND } from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  OnBodyArt,
  OnBodyFrame,
  Point,
  SignatureTable,
} from "./skill-signatures.js";
import { BLOW_SECONDS, GLINT_AT, glintAlpha, handBounds, paintGlintAt } from "./steel-blows.js";
import { hold } from "./steel-hammers.js";
import { rally, type RallyKind, rallyOwner } from "./steel-shouts.js";
import { bark, BREATH, type Spine } from "./steel-signets.js";
import { PARAGON_GOLD } from "./steel-spears.js";
import { type BarBody, CASTER_TALL, chestAt, lineY, OVER_LINE } from "./steel-vocab.js";

/** What a command does for who hears it: the plate's shape. */
export type CommandKind = "move" | "guard" | "strike" | "life";

/** L's shape each kind borrows. */
export const COMMAND_GLYPH: Readonly<Record<CommandKind, RallyKind>> = {
  move: "charge",
  guard: "shields",
  strike: "fear",
  life: "limit",
};

/** The spine's width on the bark and on the plate, u. */
export const SPINE = 1.1;
export const GOLD_SPINE: Spine = { colour: PARAGON_GOLD, width: SPINE };

/** The order bark with the spine; an elite's with A's hairline. */
export function commandBark(elite: boolean): ImpactArt {
  return bark("order", elite, GOLD_SPINE);
}

const CALL = bark("take", false, GOLD_SPINE);
const ELITE_CALL = bark("take", true, GOLD_SPINE);

/** What tells a cast from a later fire, a message's or a frame's. */
export interface Heard {
  readonly hits: readonly { readonly targeted: boolean }[];
  readonly casterApplied: readonly string[];
}

/** Whether a message, or its frame, is the cast of the word that puts `castStatus` on: used on a body, or on the shouter. */
export function isCastOf(castStatus: string, { hits, casterApplied }: Heard): boolean {
  return hits.some((hit) => hit.targeted) || casterApplied.includes(castStatus);
}

/**
 * The call (#5892): the bark with the spine at the ally the shout names.
 * One that fires again under its own id barks on the cast alone: at a body
 * it was used on, or with `castStatus`, its status, just put on the shouter.
 * It declines the message it fires in, whose foe keeps the generic burst (#5921).
 * An elite's has A's hairline (#5984).
 */
export function commandCall(castStatus?: string, elite = false): ImpactArt {
  const call = elite ? ELITE_CALL : CALL;
  if (castStatus === undefined) {
    return call;
  }
  const isCast = (strike: Heard): boolean => isCastOf(castStatus, strike);
  return {
    ...call,
    takes: isCast,
    paintGround(painter, frame) {
      if (isCast(frame)) {
        call.paintGround(painter, frame);
      }
    },
  };
}

/** Help! (#5892): the call, and C2's breath at who its heal gave Health, as the take has it. */
const HELP_CALL: ImpactArt = {
  ...CALL,
  life: (frame) => Math.max(CALL.life(frame), BREATH.life(frame)),
  paintAir(painter, frame) {
    if (frame.age <= BREATH.life(frame)) {
      BREATH.paintAir(painter, frame);
    }
  },
};

/** How far round a hand the glint reaches, u: A's star. */
const GLINT_REACH = 5;
/** How far a body's bars stand over its r+8 line, u: to the cast bar's top. */
const BARS_HIGH = CAST_BAR_RISE - OVER_LINE;

/** A body that got Energy: its hand and its chest. */
interface Gifted extends BarBody {
  readonly hand: Point;
  readonly chest: Point;
}

/** Who got Energy: the shouter, and each living hit that did. */
export function giftedOf(frame: ImpactFrame): Gifted[] {
  const gifted: Gifted[] = [];
  if (frame.energy && frame.caster !== undefined && frame.casterFeet !== undefined) {
    const at = frame.casterFeet;
    gifted.push({ at, tall: CASTER_TALL, hand: frame.caster, chest: chestAt(at, CASTER_TALL) });
  }
  for (const { at, tall, energyGained, dead } of frame.hits) {
    if (energyGained && !dead) {
      const hand = { x: at.x, y: at.y - tall * CASTER_HAND };
      gifted.push({ at, tall, hand, chest: chestAt(at, tall) });
    }
  }
  return gifted;
}

/** Where the glint at a gifted body's hand may paint, its feet at `at`. */
export const giftedHandBounds = (at: Point): Box => handBounds(chestAt(at, CASTER_TALL));

const ORDER = commandBark(false);

/**
 * Never Give Up! (#5890): the bark, then A's glint at every hand that got
 * Energy, moved whole off the bars of the frame's other bodies. A body whose
 * bars lie wholly under the glint, as an ally's far to the south, moves nothing.
 */
const COMMAND_GLINT: ImpactArt = {
  ...ORDER,
  energyGainHits: true,
  life: (frame) => Math.max(ORDER.life(frame), GLINT_AT + BLOW_SECONDS),
  paintAir(painter, frame) {
    const alpha = glintAlpha(frame);
    if (alpha <= 0) {
      return;
    }
    const bodies: BarBody[] = [...frame.hits];
    if (frame.casterFeet !== undefined) {
      bodies.push({ at: frame.casterFeet, tall: CASTER_TALL });
    }
    for (const { at, hand, chest } of giftedOf(frame)) {
      const foot = Math.max(hand.y, chest.y) + GLINT_REACH;
      const bands = bodies
        .filter((body) => body.at !== at)
        .map((body) => ({ at: body.at, tall: body.tall, out: Math.sign(at.x - body.at.x) || 1 }));
      const level = bands.filter((band) => lineY(band) - BARS_HIGH < foot);
      const slid = hold(hand, GLINT_REACH, level);
      // In a knot with no way out sideways it drops, and there every body counts.
      const held = slid.y > hand.y ? hold(hand, GLINT_REACH, bands) : slid;
      const to = { x: chest.x + held.x - hand.x, y: chest.y + held.y - hand.y };
      paintGlintAt(painter, held, to, alpha);
    }
  },
  hitBounds: giftedHandBounds,
};

/** Whether the bearer's own attack ended the shout: a strip's skill is not one, and a run-out names none. */
export function spentByAttack(frame: OnBodyFrame): boolean {
  return (
    frame.endedBySwing || (frame.spentBy !== null && getSkill(frame.spentBy)?.type === "attack")
  );
}

/** Whether the shout that ended had the plate, among the shouts of its last worn frame and itself. */
function ownedPlate(frame: OnBodyFrame): boolean {
  return rallyOwner([...frame.worn, frame.statusId].sort()) === frame.statusId;
}

/**
 * What a command's plate adds: an elite's hairline, the break where the
 * bearer's attack ends the shout, the skill whose fire ends it so too, the
 * ends that take a cup's bead (#5974), whether that bead swells (#5976), and a
 * chant's second gold line (#5923).
 */
interface CommandLook {
  readonly elite?: boolean;
  readonly breaks?: boolean;
  readonly firedAs?: string;
  readonly taken?: (frame: OnBodyFrame) => boolean;
  readonly swells?: boolean;
  readonly sung?: boolean;
}

/** A Paragon word's worn look: L's plate with the spine and `glyph`, and its end. */
export function wornWord(
  glyph: RallyKind,
  { elite = false, breaks = false, firedAs, taken, swells = false, sung = false }: CommandLook = {},
): OnBodyArt {
  return rally(glyph, {
    hairline: elite,
    movingEdge: glyph === COMMAND_GLYPH.move,
    breaks: (frame) =>
      ((breaks && spentByAttack(frame)) || (firedAs !== undefined && frame.spentBy === firedAs)) &&
      ownedPlate(frame),
    ...(taken === undefined
      ? {}
      : { taken: (frame: OnBodyFrame) => taken(frame) && ownedPlate(frame) }),
    swells,
    spine: GOLD_SPINE,
    sung,
  });
}

/** A command's worn look: the word with `kind`'s shape. */
export function command(kind: CommandKind, look?: CommandLook): OnBodyArt {
  return wornWord(COMMAND_GLYPH[kind], look);
}

export const STEEL_COMMANDS_SIGNATURES: SignatureTable = {
  "paragon.fall-back": capped({
    impact: commandBark(false),
    onBody: command("move", { breaks: true }),
  }),
  "paragon.stand-your-ground": capped({
    impact: commandBark(false),
    onBody: command("guard", { breaks: true }),
  }),
  "paragon.incoming": capped({
    impact: commandBark(true),
    onBody: command("move", { elite: true }),
  }),
  "paragon.godspeed": capped({ impact: commandBark(false), onBody: command("move") }),
  "paragon.we-shall-return": capped({ impact: commandBark(false), onBody: command("life") }),
  "paragon.never-surrender": capped({ impact: commandBark(false), onBody: command("life") }),
  "paragon.go-for-the-eyes": capped({
    impact: commandBark(false),
    onBody: command("strike", { breaks: true }),
  }),
  "paragon.never-give-up": capped({ impact: COMMAND_GLINT }),
  "paragon.make-haste": capped({
    impact: commandCall(),
    onBody: command("move", { breaks: true }),
  }),
  "paragon.help": capped({ impact: HELP_CALL, onBody: command("life") }),
  "paragon.brace-yourself": capped({
    impact: commandCall("brace-yourself"),
    onBody: command("guard"),
  }),
  "paragon.find-their-weakness": capped({
    impact: commandCall("find-their-weakness"),
    onBody: command("strike", { breaks: true, firedAs: "paragon.find-their-weakness" }),
  }),
  "paragon.cant-touch-this": capped({ onBody: command("guard") }),
  // Leadership board F, the shouts (#5932).
  "paragon.lead-the-way": capped({ impact: commandCall(), onBody: command("move") }),
  "paragon.make-your-time": capped({ impact: commandBark(false) }),
  "paragon.theyre-on-fire": capped({ impact: commandBark(false), onBody: command("guard") }),
};
