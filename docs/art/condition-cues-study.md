# Condition cues on the stacked figure (#4661)

Redone after the operator's note: characters are 2.5D stacked figures, so a
cue is more slices of the figure, not a flat overlay.

Study: `4661-condition-cues-stack.png`, regenerate with
`node scripts/assets/condition-cues-stack-study.mjs docs/art` (needs inkscape).
The figure is the game's own warrior, ally blue, drawn by `stackSlices`,
`stackTones` and `stackLayers`. Each cue is extra `StackSlice`s (points in body
radii, a `lift` in `STACK_STEP`s: torso 6 to 17, head 18 to 27). One row per
cue: three moments of its loop at game size (body radius 14) and three at 3x on
three headings.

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

| Cue           | Look                                                                                   | Lift (steps)          | Reduced motion                |
| ------------- | -------------------------------------------------------------------------------------- | --------------------- | ----------------------------- |
| Disease       | five olive motes spiral up round the body, shrinking and fading as they rise           | 8 to 28               | two motes frozen mid-rise     |
| Blind         | dark smoke wisp (four fading blobs, pale lead) winds round the head                    | head 20 / head 27     | wisp frozen at the right      |
| Weakness      | the weapon's glow goes dull grey; three grey flakes peel off the weapon hand and fall  | hand 12, falling to 0 | dull weapon only              |
| Cracked armor | a white crack line flashes across the chest plate every ~1.5 s, grows then fades       | 18 and 19             | faint static crack            |
| Deep wound    | a dark-red ring swells round the chest, twice a second, a red core on the breast plate | 11 and 18             | steady mid-size               |
| Crippled      | tan dust scuffs kicked up at the feet, trailing behind as it limps                     | 0 to 3                | none (shown only when moving) |
| Dazed         | two pale four-point sparks circle above the head; the far one passes behind the crest  | 23 / 31               | sparks frozen, one each side  |

Colours: disease `#8a7a2e` / `#6f6a28`, smoke `#14141f` edge `#7d7d99`, flakes
`#aab0b8`, crack `#f4f8ff`, wound `#7a1018` core `#c4242f`, dust `#c9b48a`,
sparks `#fff3b0`. Nothing is near the friend blue, foe red or nature green.

Honest limits of the study:

- **Cracked armor** is hard to see at game size (it reads at 3x). If the
  approver wants it readable at 1x it needs a bigger, longer flash; say so and
  I will rework it.
- The warrior is the one figure shown. The cues sit at body heights shared by
  every outfit (the lifts above are the warrior's), so a taller or shorter
  build (#4176) scales them with `height`; the implementation should place them
  from the figure's own lifts, not these numbers.
