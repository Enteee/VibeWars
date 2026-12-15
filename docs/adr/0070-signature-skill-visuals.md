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
