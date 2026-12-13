# Lying figure study (#4315, for #4286, epic #3974)

Design only. `scripts/assets/lying-figure-study.mjs` (deleted with the stacked figure in #5194) wrote
[`lying-figure-study.png`](lying-figure-study.png) (≈200 KB, deterministic) and
numbers for this page (`--numbers`). Everything is computed from the real
`stackSlices` / `stackLayers` / `stackTones` of `sprite-stack.ts`, so outfits,
builds and heights are the game's own.

## What the sheet shows

1. **Three ways to lie one figure down** next to the standing one: the card's strips,
   **A** (region shapes) and **B** (laid down), four professions, two headings.
2. **A** at four headings (toward the camera, away, side, mirrored side), six
   professions, ally and foe.
3. **A** on normal, tall, heavy and tall+heavy (warrior and monk).
4. **Creatures** laid down by the generic rule B (spirit, ghost, beast, rat, guard, bone
   minion, golem).
5. **True size**, zoom 1 (r 12 px) and zoom 2 (r 24 px): standing and lying.

## Findings

- **The card's strips read as a picket fence**, as developer@4 saw: each strip is one
  thin board at its own height, so nothing joins into a body.
- **B, "laid down"** (each standing polygon becomes a bar whose front-back depth lies up
  as height, sliced as a solid) is correct geometry but **reads as the standing figure
  seen from behind**: from the game camera a body lying with its head up the screen has
  the same silhouette as a standing one. Skirts and flared robes become walls and need a
  special case. Not recommended.
- **A, dedicated low shapes per body region, reads as a person lying on the floor**: a
  round head, the body-colour torso oval, arms on the ground beside it, legs and
  toes-up boots, the cape spread out under it. The visor on top of a helmet is what says
  "face up". It is also **fewer slices than standing** (28 vs 46) and **needs no
  new tones**.
- **Never a corpse**: it keeps full colour, the team colour on the torso and the
  outline; `drawFalling` corpses stay grey, fading and without a badge.

**Recommend A.** It is the "dedicated lying slices per `BodyRegion`" of the card, with
the dimensions read from the standing slices rather than hand-typed, so a new outfit
needs no lying code.

## Cost (A, measured by the script)

| Physique   | standing slices | lying slices | lying polygons | lifts | frame needed |
| ---------- | --------------- | ------------ | -------------- | ----- | ------------ |
| normal     | 46              | 28           | 38             | 5     | 58 × 59      |
| tall       | 46              | 28           | 38             | 5     | 61 × 63      |
| heavy      | 46              | 28           | 38             | 5     | 59 × 59      |
| tall+heavy | 46              | 28           | 38             | 5     | 62 × 64      |

(Warrior; the other outfits are 42 to 57 standing slices, and A has the same ±3 spread.)

**Lying frame size.** The card's `2 × width` by `ceil(0.6 × height)` frame (88 × 45 at
normal) is **too short and too wide, and too small once the figure turns**: with the feet
as the pivot a 2.4 r body sweeps ±50 px round them, over 98 × 87. **Pivot the frame on the
middle of the body** (about station 14 of 28, i.e. the waist) and the body fits a
**square of 64 × 66 px at the worst physique** (58 × 59 normal), measured over all 16
baked headings at the bake radius (21 px). That is 4224 px² against the card's 3960 px²
(+7%), so the card's budget (+15% for the strip) holds with room. The scene draws the
frame with its centre at the body's middle, which is `PIVOT` stations behind the feet along
the back axis. Heights (lift) top out at 5 STACK_STEPs, so the badge and bars sit
`5 * STEP * r` over the ground.

**Creatures.** B on creatures (section 4) reads badly: beasts and rats are four-legged
bars, spirits and the ghost float, and the humanoid ones read as standing seen from
behind. **Keep all creatures flat** (today's `drawLyingBody`) in #4286, and add creature
shapes as a follow-up only if the operator asks; a spirit or ghost that is knocked down
should simply sink to the ground in place.

## Code-shaped description of A: `lyingSlices(look)`

Body-local units: `x` forward (the figure lies **toward -x**, head away from its facing),
`y` right; `S = STACK_STEP * HEIGHT_SCALE[height]` is one station along the body (a
standing lift, stretched by height), `L(k) = -k * S` the axial position of standing lift
`k`; every shape is an ellipse (14 to 18 sides) `[cx, cy, rx, ry]`; `lift` counts
`STACK_STEP`s off the ground (not stretched); each region is `n` slices, slice `j` of
`n` shrunk by `(j/n) * 0.12`, light rising from `lo` to `hi`. Reads from the standing
slices: `torsoStart` (the first `team` lift), `limbTop`/`limbLow` (the arm polygons
`|y| > 0.5`), `headStart` (the first lift above the arms whose width is under 0.5).

| Region    | Shape                                                                                                                                               | Slices                                    | Lights                | Tone                                                    |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- | --------------------- | ------------------------------------------------------- |
| cape      | one polygon, `y` = ±1.25 × the cape's widest half, from lift `k0` of the cape to `k1 + 3`, swelling in the middle; a second 0.8× narrower on top    | 2, both lift 0, the first is the hem trim | 0.4, 0.5              | `cape`                                                  |
| legs      | per leg (the standing lift-3 polygons): `[mid(L(1), L(torsoStart)), leg y centre, half the span, leg half-width]`                                   | 3                                         | 0.55 to 0.8           | the leg's (`trouser`, a robe's `boot`)                  |
| boots     | per boot: `[L(0.2) - 0.08, y centre, 0.24, boot half-width]` (toes up)                                                                              | 4                                         | 0.7 to 1              | `boot`                                                  |
| torso     | `[mid(L(torsoStart), L(limbTop + 1)), 0, half that span, widest torso y]`                                                                           | 5                                         | 0.6 to 1              | `team`                                                  |
| belt      | `[L(beltLift + 0.5), 0, 0.5 S, belt half-width]`                                                                                                    | 5                                         | 0.8 to 0.95           | `belt` or `rope`                                        |
| arms      | both sides: `[torso mid, ±(torso half-width + 0.14), 0.92 × torso half-length, 0.17]`; hand `[torso mid - 0.1 × half-length, same y, 0.75 ×, 0.12]` | 2 + 1                                     | 0.6 to 0.9, 0.85 to 1 | the arm's, then the hand's                              |
| shoulders | only when the outfit has pauldrons: `[L(limbTop + 1.5), 0, 0.22 × height stretch, widest shoulder y]`                                               | 4                                         | 0.7 to 1              | the shoulders'                                          |
| head      | `[L(headStart) - 0.9 × half-depth, 0, half-depth (x extent / 2), half-width]`                                                                       | 5                                         | 0.6 to 1.05           | the head's tone at its fourth lift (helmet, hair, skin) |
| visor     | `[head centre, 0, 0.55 × half-depth, visor half-width]` when the head has a `visor` tone                                                            | 1, lift 4                                 | 1                     | `visor`                                                 |

Outline and shadow as for a standing figure: 1 px `#08080a`; the ground shadow becomes
an ellipse of 1.5 r by 0.65 r along the body, centred 1.2 r behind the feet. Tones come
from `stackTones` unchanged; **no new tones, no new art**. Alpha 1 throughout.

## Rules checked

`docs/art/visual-style.md` §1 to §4 and §6: dark base up to a lit top, 1 px outline,
the team colour carried by the torso, one silhouette language with the standing figure.
No GW1 copying. The weapon is out of scope (see #4302's study).
