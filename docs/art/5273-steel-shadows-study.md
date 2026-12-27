# Steel shadows study: Shadow Arts board I, the steps, the shadow hexes and the powders

Part of epic #5273, the Assassin slice: the ninth Assassin board
(`5273-steel-daggers-study.md` § The Assassin board plan). It settles twelve
of Shadow Arts: the six spells that shadow step (Death's Charge, Heart of
Shadow, Viper's Defense, Death's Retreat, Beguiling Haze, Return), the four
shadow hexes (Mirrored Stance, Hidden Caltrops, Shadow Shroud, Shadowy Burden)
and the two powders (Caltrops, Blinding Powder). Built by
`scripts/assets/5273-steel-shadows-study.mjs` on
`scripts/assets/steel-shadow-vocab.mjs`, which stacks on H's step vocabulary
and copies nothing.

**The counts hold**: 6 + 4 + 2 = 12. Three are elite, not two: Beguiling Haze,
a step, besides Hidden Caltrops and Shadow Shroud.

**Checked first.** The four steps to a body send `shadow-stepped` with `toId`;
the two away send `shadow-stepped-away` with none (`effects.ts:2869-2892`), and
only the first sets `stepped` (`combat-feedback.ts:460`). The away step is
175 u along the line from her selected target through her, stopped by walls
(`simulation.ts:10591-10612`); with no selection the event is sent and she does
not move. A heal of 0 sends no event. A strike that hit nobody plays only on a
self-cast or with `emptyTarget` (`combat-feedback.ts:246`, `:472`).

![Board I](5273-steel-shadows-study.png)

## Family language

Row 0.

- **The step is H's**, line for line, for all six. Who stands at the landing
  tells the kind: a foe, an ally, or nobody.
- **The stitches.** Where a spell heals her, her shut shadow is sewn: three
  steel stitches on the seam before her and three behind. One by one, whole by
  100 ms, gone by 400.
- **The parting.** A blow struck where she stood, as she goes: a hard ring
  broken in eight, opening to the adjacent radius (40 u) in 180 ms and gone by 300. Green beads in its gaps poison; caltrops in them cripple.
- **The haze.** The foe's outline seen double: one arc off each side, steel
  inside, the elite hairline outside, 300 ms.
- **Four tips on G's scar.** The cut doubled (Mirrored Stance), a caltrop
  (Hidden Caltrops), a barred brass ring (Shadow Shroud), a weight (Shadowy
  Burden). Dark while it waits, steel when it harms. The second cut lies past
  the target ring (r + 8 to r + 10), which is drawn over the scar and would hide
  it; the png still shows it nearer.
- **The powders.** Nine caltrops on the ground of the area for 0.9 s; a burst
  of hard grains for 300 ms and a grey smear over each blinded
  body's eyes for 500. The caltrops lie under the bodies, the one at each struck
  heel too. Nothing is seen to fly.

Palette: H's charcoal, motion-grey rim and steel edge; the renderer's poison
cue green on the parting's beads only; the renderer's enchantment brass on the
barred ring only.

## Beside boards

- **H**: `steelStep(S)` whole, and its rule that a chain that did not follow
  draws nothing. Its three scars keep their slots.
- **G**: the scar, its slots, its rule of four shown.
- **A**: the off-hand's mark, which Blinding Powder spends.
- **E and G on her**: hones lower right, haste at the left shoulder. The
  stitches are gone in 400 ms and take no place.
- **J**: Shadow of Haste's return, and the stances and enchantments of Shadow
  Arts. J can use the stitches for a heal in steel.

## The twelve

Rank 12, `packages/game-core/src/skills/catalog/assassin.ts` and
`skills/statuses/assassin.ts` on `origin/main` `0d67cfd613` (2026-12-25).

| Row | Skill                   | Type, numbers                                                                                  | What I draws                                                 | Keys                       |
| --- | ----------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | -------------------------- |
| 1   | Death's Charge          | spell, 5e, 0.25 s, 30 s; steps to a foe, heals 173 if they have more Health (`:405`)           | the step; the stitches if healed                             | `step`; her `healedFor`    |
| 2   | Heart of Shadow         | spell, 5e, 0.25 s, 15 s; heals 126, steps away (`:1114`)                                       | the step; the stitches if healed                             | `step`; her `healedFor`    |
| 3   | Viper's Defense         | spell, 5e, 0.25 s, 10 s; adjacent foes Poisoned 17 s, steps away (`:1142`)                     | the parting with beads; the step                             | `step`                     |
| 4   | Death's Retreat         | spell, 5e, 0.25 s, 20 s; steps to an ally, heals 112 if they have more Health (`:1180`)        | the step; the stitches if healed                             | `step`; her `healedFor`    |
| 5   | Beguiling Haze (elite)  | spell, 10e, 0.25 s, 20 s; steps to a foe, Dazed 7.8 s (`:1572`)                                | the step; the haze on the foe                                | `step`; the foe's hit      |
| 6   | Return                  | spell, 5e, 0.25 s, 15 s; adjacent foes Crippled 7 s, steps to an ally (`:2423`)                | the parting with caltrops; the step                          | `step`                     |
| 7   | Mirrored Stance         | hex, 5e, 0.25 s, 15 s; 30 s, she gains each stance the foe uses (`:2671`)                      | the cut doubled; the second steel while they hold a stance   | worn                       |
| 8   | Hidden Caltrops (elite) | hex, 5e, 1 s, 12 s; 50% slower 8.2 s, then Crippled 12.2 s (`:2900`)                           | a dark caltrop; at the end three on the ground, spikes steel | worn; `OnBodyEnd`          |
| 9   | Shadow Shroud (elite)   | hex, 5e, 0.25 s, 20 s; 6 s, no enchantment can be put on them (`:3437`)                        | the barred brass ring                                        | worn                       |
| 10  | Shadowy Burden          | hex, 10e, 0.25 s, 15 s; 25% slower 12.6 s, 28 less armour to her while it is alone (`:3523`)   | the weight; its foot steel while it is the only hex          | worn                       |
| 11  | Caltrops                | spell, 5e, 0.25 s, 10 s, half range; the foe and adjacent Crippled and Bleeding 13 s (`:1261`) | nine caltrops on the ground, one at each struck foe's heel   | `at`, `radius`; the hits   |
| 12  | Blinding Powder         | spell, 5e, 0.25 s, 20 s; after an off-hand, the foe and adjacent Blind 12.6 s (`:3166`)        | the burst; the smear on each blinded body                    | the targeted hit; the hits |

## Decisions on the open points

1. **One step, three kinds of landing.** A foe, an ally and open ground are
   already three pictures, so none gets a shape of its own. An arrow or a
   colour for "ally" would only repeat the body beside her. The
   0.25 s cast has no art, H's rule.
2. **The payoff at the origin belongs to the cut shadow.** The parting opens
   round `step.from` while the halves slip apart. It is ground art, thin and
   empty in the middle, so the cut stays readable inside it. It opens with
   nobody adjacent too: the blow was struck and paid for.
3. **An away step is drawn like any other.** No destination is on the wire,
   and none is needed: `step.to` is where she stands. The one render change is
   that `shadow-stepped-away` sets `stepped` for the caster too. When she did
   not move there is no `step`; then the stitches stand upright on her and the
   parting opens round her feet.
4. **The heal is sewn on; its absence is not drawn.** The stitches key on her
   own hit's `healedFor` over 0. Landing beside a weaker body, or at full
   Health, shows the step alone. Nothing went wrong, so nothing says so.
5. **Four hexes, four outlines, one rule.** Steel shows only when the mark is
   doing harm: the mirror while they hold a stance, the caltrops when they
   drop, the weight while it is alone. The mirror also lights for a stance
   already held when the hex landed, which she did not get: accepted, `worn`
   cannot tell. Hidden Caltrops drops at any end, a removal included, because
   the spell cripples then too. The Shroud never flares: a refused enchantment
   is refused before it is cast (`activation.ts:423`) and an area one skips
   the bearer in silence.
6. **The powders land, they are not thrown.** Neither has a projectile, so a
   handful in the air would look like something to dodge. Caltrops lie held
   for 720 ms and are off by 900 with no pulse: they harm nobody who walks in
   later, and must not look like a trap. Blinding Powder without the
   off-hand's mark draws nothing (H decision 4).
7. **Reads apart and the stack**, and 8. **floors and load**: below.

## Reads apart

Row 13.

- **The eighteen scars**: a second line, a star of spikes, a brass ring with a
  bar, a flat foot. The closest pairs are Scorpion Wire's barb and the
  caltrop, Shadow Fang's point and the weight's foot, and Shadow Prison's two
  grey holes and the Shroud's one brass one.
- **Consume Corpse**: soft smoke and violet against hard halves, steel lines
  and stitches.
- **Return's ring and Caltrops**: a ring is empty and lasts 300 ms; Caltrops
  fills its circle and lasts 900.
- **The haze and the shells**: the haze is on the foe and never shuts; the
  shells are on her and always do.
- **Eight landings**: the stitches turn with the seams, along the way she came.

## The stack

Row 14. Slots are G's eleven, H's three, then these four in catalog order,
four shown at most, so no slot moves. A foe wearing all four over a Seeping
Wound shows all five marks; a fifth scar goes undrawn. One Assassin landing
where another leaves by Return, beside a foe on Caltrops, puts the cut and the ring under the
bodies and the shells on her rim. Four Assassins stepping in one second make
four cuts, four landings and at most four partings, with no line between any
two ends. The bar line (#5883): landing straight up or down, the seam under
the stitches ends at r+5.2; the haze reaches r+7.6 at the sides; the shells
r+7.5. The scars hang below.

## Floors

Row 15. Heavenly ground and wet sand: the charcoal carries everything, and the
caltrops are read by their dark limbs. Training Ground: the grey rim draws the
ring; the green beads hold by their charcoal bed. The hall: rims and steel do
the work, and the lit spikes read best of all four.

## Reduced motion

Row 16. What lies over a body is one still for 150 ms (`STILL_FLASH`): the
shells, the haze, the burst and the smear. What lies on the ground stands
longer: the cut and the parting, at its full radius, for 500 ms, and caltrops,
the heel's too, in place from the start for 900 and gone without a fade. The
six stitches are whole at once and held for 400 ms, the one exception, because
they are a heal (§ For the renderer). Hidden Caltrops' three are on the ground
at once. The scars' states change at once, as they do in motion.

H holds both stills of the step for 250 ms. The shared strike tests allow
neither: air art ends by 150 ms, and the ground must look the same at 200 ms
as at 410. The numbers here are the ones to build.

## For the renderer

Checked against `origin/main` `0d67cfd613` on 2026-12-25. None of the twelve
has a signature.

- **The one render change** (decision 3): `combat-feedback.ts:460` sets
  `stepped` on `shadow-stepped-away` for the caster as well.
- **The six steps: an `ImpactArt` each**, over H1's step export (#6008).
  - The strike plays on: Heart of Shadow and Viper's Defense by themselves,
    being self-cast. The other four set `emptyTarget`, or Death's Charge and
    Death's Retreat without a heal, and Return with nobody adjacent, would
    draw nothing.
  - `step` paints the cut and the shells. `takes` must not ask for `stepped`:
    a Heart of Shadow that could not move still heals, and a Viper's Defense
    still poisons.
  - The stitches paint on the caster's own hit when `healedFor` is over 0,
    along `step`, or upright without one.
  - The parting paints once, under the bodies, round `step.from`, or
    `casterFeet` without one, at `AREA_ADJACENT`. None of the six has an
    `area`, so `radius` does not say it. `stepBounds` must cover `from` and
    40 u round it.
  - The haze paints on the targeted hit, over the body.
- **Layers.** Ground, under every body: the cut, the parting, the nine
  caltrops and the heel's. Air, over the bodies: the shells, the stitches, the
  haze, the burst and the smear. All air art is gone by `AIR_CAP` (600 ms); the
  smear is the longest, at 500.
- **Three heals.** Death's Charge, Heart of Shadow and Death's Retreat join
  `HEALS` in `skill-signatures.test.ts`, because the stitches need a heal and
  outlast `STILL_FLASH`. Their own test holds the shells to 150 ms and the
  stitches to 400 under reduced motion. So `capped` does not wrap these three;
  it may wrap the other five strikes.
- **The four scars: G1's `onBody` on four more status ids**, `scarsOf` over
  `SHADOW_ORDER`. The mirror is lit while `worn` holds a status whose
  definition is a stance; the weight while exactly one of `worn` is a hex,
  drawn or not. No frame field is new.
- **Hidden Caltrops' end: the scar's `OnBodyEnd`, 300 ms**, on every end;
  `spentBy` is not read. A dead body plays none (`arena-scene.ts:6244`).
- **Caltrops: an `ImpactArt`** with `area` at the target, 40 u: the ground at
  `at` and `radius`, 900 ms; the heel's caltrop at each hit, 3 u below
  the rim, on the ground layer for the same 900 ms.
- **Blinding Powder: an `ImpactArt`** without `area`: the burst round the
  targeted hit, the smear on each hit, both air. No `emptyTarget`, so a cast without the
  off-hand's mark draws nothing.
- **Declined.** Hidden Caltrops' Crippled comes as a message under the hex's
  own id and keeps the generic marks and cue. The message Mirrored Stance sends when it
  fires is not taken (gap 1).

### Gaps, named

1. **Nothing on the bearer says that Mirrored Stance fired.** The message
   comes under the hex's id with her as source and the stance's
   `status-applied` on her (`triggers.ts:642`). Accepted: her new stance ring
   is the answer.
2. **`shadow-stepped-away` does not set `stepped`.** A render change, in I1.
3. **A refused enchantment is silent.** Accepted (decision 5).
4. **`worn` names no source and no order**, G gap 5. The mirror's early light
   is its cost here.
5. **If the target of Blinding Powder took nothing**, there is no targeted hit
   and no centre. Then only the smears are drawn. Accepted.

### Slice cut

Lane `area:render-4`, after H's last slice, three slices:

- **I1, the six steps (6)**, rows 1 to 6: the stitches, the parting, the haze,
  and gap 2.
- **I2, the four hexes (4)**, rows 7 to 10: the four tips and the drop.
- **I3, the two powders (2)**, rows 11 and 12.

I1 needs H1's step and I2 the scar as H1 leaves it. I3 shares only the caltrop
with the other two; whichever ships first exports it.

## Out of scope

Any `.ts` under `apps/web/src/render`; any catalogue, status or wire change;
the halo; the rest of Shadow Arts (J) and no attribute (K); the renderer's own
floats, cues, bars and stance rings; the status icons; the combat log.
