# ADR-0068: Characters are authored vector components, assembled from a definition

## Status

Accepted (2026-12-07). Issue #4913, epic #4910 Phase 2, after the
operator passed the #4912 PoC gate with one condition (Q303): the
character's camera is the map's, delivered by #4971. Amends ADR-0057 for
how a character is _constructed_ only. How it is baked and consumed does
not change.

## Context

A body is built by `sprite-stack.ts`: ellipse and polygon slices, one
every 1/12 radius, stacked and baked per heading (ADR-0057). The stacker
makes volume, but it also designs the figure, and a stack of ellipses
designs a bell with a dome on it. The concept behind epic #4910 (§2)
names the cause. Character _design_ and character _construction_ are one
step, so the art can only be what the primitives express. Every new
profession inherits the same construction and differs only in its
clothes.

The #4912 PoC drew the Dervish as authored vector paths instead
(`render/character/poc-dervish.ts`, since #4919 `definitions/dervish.ts`),
lit by material and drawn by `vector-render.ts`. The operator liked it.
But it was one module of hand-placed functions, three views each
written out in full. Nothing could be reused, and a weapon was placed
by numbers that happened to match a hand.

## What was tried

- **Primitive slice stacking** (ADR-0057's construction): solid, cheap
  to bake, and recognisable only as a token with a hat.
- **Tweaking the slices' radii**: the Dervish design studies changed
  hoods, robes, trim and proportions. The variants differed, but they
  shared one visual language, the stacked ellipse.
- **The code-drawn study, #4905**: a scythe, a hood and a flared robe as
  extra slices. Better, but the hood was still a stacked dome and the
  scythe floated beside the hand it was meant to be in.
- **The Pixellab study, #4891**: generated rotations and generated
  slices. The views were inconsistent with each other, and team colour
  had to be masked after the fact. Pixellab was not reproducible from
  code.

## Decision

**Three responsibilities, three modules** (concept §3), all pure TS in
`apps/web/src/render/character/`:

- **Definition** (`definition.ts`): what the character looks like, as
  data. Components, materials by id, the body's anchors, poses,
  directions and a palette. A definition draws nothing.
  `defineCharacter` checks it at load. An anchor, material, direction,
  pose, component or layer that a definition names but does not define
  throws there, not in a match.
- **Assembly** (`assemble.ts`): `assemble(definition, direction, pose)`
  returns a draw list. It is pure: the same input gives the same list.
- **Rendering** (`vector-render.ts`): it draws a draw list into a
  `BakeContext`. It knows nothing about hoods or scythes.

**A component** (`CharacterComponent`) has a slot from the concept's
groups (body, head, clothing, equipment, details). It has geometry for
each direction, authored as closed paths the way the camera sees it at
rest, plus a material, an optional anchor, a layer, a depth, a
visibility (directions, poses) and a transform. A pose never changes
geometry. It moves anchors and transforms components.

**Anchors are 3D** (`anchors.ts`): head centre, neck, shoulders, elbows,
hands, waist, hips, feet, weapon grip and back. Each is a point
`{x, y, z}` in character units relative to the body, and may hang from a
parent: lift the waist and the shoulders, hands and weapon grip follow.
`assemble` turns them to the direction and projects them, and only
there. A component is carried by as far as its anchor moved on screen,
and rotated and scaled about it. A weapon is in the hand because it
hangs from the weapon grip, not because of an offset someone typed.
Mirroring a component across the body's axis swaps its left and right
anchors and flips its geometry on screen. That flip is the body's mirror
only facing front or rear (heading 0 or 180). Turned, the left-right axis
is screen depth, so `defineCharacter` rejects a mirror in any other
direction until #4916 derives the directions. A pose cannot mirror: it is
the component's own.

**One camera**: `render/camera.ts` (#4971). The floor is drawn in plan,
heights go straight up 1:1 (`HEIGHT_SCALE`), and a round cross-section is
squashed to `VIEW_SQUASH` of its width. Round parts are built with
`ring`/`ringArc`/`project`. No module under `render/character/`
declares its own squash, height factor or view angle, and
`assemble.test.ts` enforces that. #4916 and #4921 read the camera from
`camera.ts`.

**Layer order** (`layers.ts`) is, back to front: rear equipment, rear
cape, rear clothing, legs, torso, front clothing, arms, hands, head,
front head covering, weapon, foreground. A definition may give its own
order. A transform may move a component to another layer in one
direction: the Dervish's cape is behind the body from the front and over
it from behind. Within a layer, lower depth draws first, and equal
depths keep definition order.

**Transforms** (`transform.ts`): translation, rotation, scaling,
mirroring, a layer change, a deformation (per-point offsets below a
`top` above 0: a hem swings while the waist stays) and directional adjustments, whose fields
replace the transform's in one direction.

**Consumption stays.** Heading buckets, pose frames, the match-time
atlas, the per-team bake, look keys and the game renderer are ADR-0057's
and do not change. A definition feeds them in place of the stacker once
issue #4918 wires it in.

## Considered

- **Static hand-painted sprites** (concept §12): rejected. They give up
  team colour, look keys, cosmetics and every pose that is not painted,
  and each profession costs a sheet.
- **Full 3D** (concept §5 option B): studied in #4921
  (`docs/art/character-2/3d-study.md`) and rejected as a backend. The
  look lives in authored marks (folds, seams, glints) that a mesh does
  not carry, the rubric scores the 3D Dervish below the vector one, and
  a software render costs about 1 s per look against the 35 ms baseline
  (a GPU path would be a second renderer and a WebGL atlas pass).
- **Anchors as screen points per view**: simpler, but it puts the
  hand-picked offsets back. A part would be on the shoulder in the views
  someone checked and nowhere in particular in the others.

## Consequences

- The next character is a definition, not a renderer. Swapping one
  component (the hood for a turban) assembles without touching any other
  part, and `assemble.test.ts` shows it.
- The PoC Dervish is rebuilt on this. Front and rear are what #4971 drew,
  point for point. Its three views were drawn one by one and disagree
  about the hands by 0.4 units. One 3D hand anchor sits between them,
  so a tilted scythe moves up to 1.3 px in the side and rear cast frames.
  #4916's direction geometry ends the disagreement.
- Geometry is still authored per drawn direction. Deriving all 16
  headings is #4916, and materials and lighting are #4914.

## Amendment (2026-12-07, #4921): vector stays; a hybrid is a door, not a plan

The low-poly 3D study confirms the vector backend. Direction is solved
by derived geometry in #4916, not by 3D. A hybrid (a mesh for the parts
view snapping hurts most, such as a held weapon or a cape, over a vector
body) stays possible because anchors are already 3D and a component
could carry a mesh instead of paths. Nothing is built for it until a
profession's weapon fails #4916's turn test, and then it needs its own
ADR.
