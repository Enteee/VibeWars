# Condition cues on the stacked figure (#4661)

Redone after the operator's note: characters are 2.5D stacked figures, so a
cue is more slices of the figure, not a flat overlay.

Study: `4661-condition-cues-stack.png`, drawn by
`scripts/assets/condition-cues-stack-study.mjs`, deleted with the stacked figure in #5194.
The figures are the game's own warrior and monk, in a pale and a dark team colour, drawn by `stackSlices`,
`stackTones` and `stackLayers`. Each cue is extra `StackSlice`s (points in body
radii, a `lift` in `STACK_STEP`s: torso 6 to 17, head 18 to 27). One row per
cue: three moments of its loop at game size (body radius 14, mixed figures and
headings) and four at 3x (warrior and monk, pale and dark team, front and back).
A last strip shows cracked armor and deep wound at the 640 camera step on a
small window (body radius 11), front and back.

What stacking buys, and every cue uses it:

- **Height.** A cue sits at a height on the body (hips, chest, head, hand),
  not at the ground disc.
- **Turns with the heading.** Slices rotate with `facing`, so a cue keeps its
  place on the body as it turns.
- **Occlusion.** Cues that circle the head (blind, dazed) put their far half
  at a lift under the head and their near half over it, so they pass behind
  and in front.
- **Ground shadow.** The figure's shadow is unchanged; ground cues (dust) lie
  on lift 0.

| Cue           | Look                                                                                                                                          | Lift (steps)          | Reduced motion                |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- | ----------------------------- |
| Disease       | five olive motes spiral up round the body, shrinking and fading as they rise                                                                  | 8 to 28               | two motes frozen mid-rise     |
| Blind         | dark smoke wisp (four fading blobs, pale lead) winds round the head                                                                           | head 20 / head 27     | wisp frozen at the right      |
| Weakness      | the weapon's glow goes dull grey; three grey flakes peel off the weapon hand and fall                                                         | hand 12, falling to 0 | dull weapon only              |
| Cracked armor | a jagged black crack down the breast plate and, mirrored, the back plate, always there; every ~1.5 s it flares white and two plate chips fall | chest and back        | crack, no flare               |
| Deep wound    | a bright red gash down the chest and the back on a dark stain, pulsing twice a second; blood drops fall to the ground                         | chest and back to 0   | steady gash, no drops         |
| Crippled      | tan dust scuffs kicked up at the feet, trailing behind as it limps                                                                            | 0 to 3                | none (shown only when moving) |
| Dazed         | two pale four-point sparks circle above the head; the far one passes behind the crest                                                         | 23 / 31               | sparks frozen, one each side  |

Colours: disease `#8a7a2e` / `#6f6a28`, smoke `#14141f` edge `#7d7d99`, flakes
`#aab0b8`, crack `#f4f8ff`, wound `#7a1018` core `#c4242f`, dust `#c9b48a`,
sparks `#fff3b0`. Nothing is near the friend blue, foe red or nature green.

Honest limits of the study:

- Cracked armor and deep wound are persistent and strong: readable at game size
  and at 640 on both outfits and both team colours. They are drawn on the chest
  **and the back**, so the overhead camera shows them whatever the heading: the
  implementation should mirror the mark onto the back plate (crack and gash) and
  keep the falling drops, which are visible from every side.
- Two outfits are shown (warrior, monk). The cues sit at body heights shared by
  every outfit (the lifts above are the warrior's), so a taller or shorter
  build (#4176) scales them with `height`; the implementation should place them
  from the figure's own lifts, not these numbers.

## Crippled: a limp (round 2)

Strip: `4661-limp-walk.png` (walk above, limp beside it, same four frames, side
view). The limp is a movement-pattern change, not a particle: the dust stays,
and the walk animation itself goes uneven.

1. Same four pose frames, but the cycle is uneven: the bad foot's contact frame
   (`contact-a`) is held 0.3 s, the other three 0.1 s each. 0.6 s per cycle
   against 0.36 s.
2. On the bad foot the whole body sinks one STACK_STEP (every slice above the
   boots drops a lift) and the torso leans a hair toward the bad leg.
3. The game's cycle follows distance walked, so the crippled speed already
   slows it; the limp needs only a frame-hold table beside `WALK` in
   `stackPose`, and a sink of 1 in `PoseMotion` for the bad-foot frame.
4. Reduced motion: the sink and lean stay, the uneven timing goes.
