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
 * Nothing here says "while still", "while enchanted", the Health while
 * moving or the better raise: no field carries them.
 */

import { getSkill } from "@vibewars/game-core";
import { capped } from "./signature-kit.js";
import type { ImpactArt, OnBodyArt, OnBodyFrame, SignatureTable } from "./skill-signatures.js";
import { rally, type RallyKind, rallyOwner } from "./steel-shouts.js";
import { bark, type Spine } from "./steel-signets.js";
import { PARAGON_GOLD } from "./steel-spears.js";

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
const GOLD_SPINE: Spine = { colour: PARAGON_GOLD, width: SPINE };

/** The order bark with the spine; an elite's with A's hairline. */
function commandBark(elite: boolean): ImpactArt {
  return bark("order", elite, GOLD_SPINE);
}

/** Whether the bearer's own attack ended the shout: a strip's skill is not one, and a run-out names none. */
function spentByAttack(frame: OnBodyFrame): boolean {
  return (
    frame.endedBySwing || (frame.spentBy !== null && getSkill(frame.spentBy)?.type === "attack")
  );
}

/** Whether the shout that ended had the plate, among the shouts of its last worn frame and itself. */
function ownedPlate(frame: OnBodyFrame): boolean {
  return rallyOwner([...frame.worn, frame.statusId].sort()) === frame.statusId;
}

/** What a command's plate adds: an elite's hairline, and the break where the bearer's attack ends the shout. */
interface CommandLook {
  readonly elite?: boolean;
  readonly breaks?: boolean;
}

/** A command's worn look: L's plate with the spine and `kind`'s shape, and its end. */
function command(
  kind: CommandKind,
  { elite = false, breaks = false }: CommandLook = {},
): OnBodyArt {
  return rally(COMMAND_GLYPH[kind], {
    hairline: elite,
    movingEdge: kind === "move",
    breaks: (frame) => breaks && spentByAttack(frame) && ownedPlate(frame),
    spine: GOLD_SPINE,
  });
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
};
