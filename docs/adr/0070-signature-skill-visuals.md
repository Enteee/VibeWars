# ADR-0070: Signature skill visuals

## Status

Accepted (2026-12-15). Issue #5272, operator decision of 2026-12-15
(Q333). Amends the "colour by type, not by skill" rule of
`docs/art/3191-skill-visuals.md` for the skills it names.

## Context

Every skill was drawn in the type language of #3191: a damage spell is a
warm orb, a fire area is an orange disc with flames, and so on. That
reads well, but it reads samey. Meteor Shower, a rain of burning rock,
looked like any other fire disc. The operator asked for skills to get a
look of their own, chosen from their name and description.

## Decision

**A skill may have its own look, keyed by its skill id**
(`apps/web/src/render/skill-signatures.ts`, `SKILL_SIGNATURES`). The
look is chosen from the skill's name and description. For that skill,
it overrides the #3191 "colour by type" rule; every other skill keeps
the type language.

A signature is a set of hooks, one per kind of visual it replaces. The
first is `groundPulse`, for a pulsing ground effect, painted through a
narrow painter interface so it is unit-tested without Phaser. Hooks are
added when the first skill needs one, never ahead of it.

These readability rules still bind every signature:

- friend blue and foe red stay on bodies; a signature uses no large red
  or blue;
- harmful ground keeps its dashed edge;
- nothing lies over a body, health bar or hazard for longer than a shot
  in flight does: ground art stays under bodies, and only what is
  thrown, like a falling rock or debris, flies over them;
- reduced motion holds everything still;
- it is render only. Its timing comes from data the snapshot and the
  skill catalog already carry (`pulseTimes`), never a new wire field.

## Considered

- **Colour by type only** (#3191). Rejected by the operator: it reads as
  samey, and a showpiece skill cannot look special.
- **A wire field for the pulse schedule.** Not needed: the pulse times
  follow from the area's `endsAt - durationSeconds` and the skill's
  `pulse` act.

## Consequences

- Every skill may eventually get a signature (#5273 fills the registry
  slice by slice). An unknown or unlisted skill draws the generic art.
- A signature costs per frame only while its area is in the camera view.

## The lock layer

Amendment for #5373 (Mesmer slice 3 of #5273). A disabled skill is drawn
as a mark at the body's hand slot: a grey lock, Power Block's fan,
Blackout's shutter, Psychic Distraction's notched shutter, Signet of
Distraction's ticks, and the borrowed pane a thievery gives its caster.

- **It is not a status.** A disabled skill is not in the snapshot, so
  `onBody`, which looks a mark up by a status id, cannot carry it. The
  lock layer is a worn layer of its own, drawn with the bodies beside
  the `onBody` pass, from a map of each body's marks
  (`apps/web/src/render/skill-locks.ts`).
- **It is derived on the client from `skill-disabled` events.** Every
  disable in the core logs one on the combat channel every client gets,
  with its target, the disabled skill and its seconds. The map takes them
  as they arrive, and each mark expires on the match clock. No wire field
  is added. A disable that a longer recharge hides logs nothing and draws
  nothing, which is right: the skill was not newly locked.
- **Its shape is keyed by the disabling skill's id**, the message's,
  never by the set of skills disabled. One message makes one mark per
  body, so several events for one body make one fan or shutter, not a
  stack of panes.
- **Lifetime is time alone.** A mark is not drawn on a dead body, and
  the map empties on a new match. It does not copy the core's death or
  respawn rules.

Considered: **inferring the shape from the set of events** (one event a
lock, several sharing an attribute a fan, every skill on the bar a
shutter). Rejected: the web does not know a foe's bar, and a disable
hidden by a longer recharge logs nothing, so "the whole attribute" or
"every skill" cannot be read from the events.
