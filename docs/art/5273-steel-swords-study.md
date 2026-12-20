# Swordsmanship, the sword bleeds: signature study (Warrior slice, board H)

Part of #5273. Board H opens the Warrior's Swordsmanship line with the
eight sword attacks that lay or pay off a condition: Sever Artery,
Barbarous Slice, Crippling Slash, Seeking Blade, Gash, Hamstring, Knee
Cutter and Quivering Blade. It is chained on board G (the smashes on the
fallen, [`5273-steel-smashes-study.md`](5273-steel-smashes-study.md)),
F (the knockdowns,
[`5273-steel-hammers-study.md`](5273-steel-hammers-study.md)), E (the
crits and sweeps,
[`5273-steel-sweeps-study.md`](5273-steel-sweeps-study.md)), D (the
wound chain, [`5273-steel-bleeds-study.md`](5273-steel-bleeds-study.md))
and the Strength boards A (the blows,
[`5273-steel-blows-study.md`](5273-steel-blows-study.md)), B (the
stances, [`5273-steel-stances-study.md`](5273-steel-stances-study.md))
and C (the signets and shouts,
[`5273-steel-signets-study.md`](5273-steel-signets-study.md)), and
keeps their format. The board is
[`5273-steel-swords-study.png`](5273-steel-swords-study.png), drawn by
`scripts/assets/5273-steel-swords-study.mjs` from
`scripts/assets/steel-sword-vocab.mjs`, which builds on G's
`steel-smash-vocab.mjs` and through it on F's `steel-hammer-vocab.mjs`,
E's `steel-sweep-vocab.mjs`, D's `steel-axe-vocab.mjs` and A's
`steel-study-vocab.mjs`. This doc holds the reasoning and the renderer
notes.

**The split.** `catalog/warrior.ts` has 19 skills with
`attributeId: "warrior.swordsmanship"`, matching #5493's plan of "H
Sword bleeds 8; I Sword slashes 11". Board H is every Swordsmanship
skill that lays a condition or pays off one (Bleeding, Deep Wound,
Crippled, Dazed). Board I is the other eleven, whose hit carries no
condition. Only five of the eight touch Bleeding or Deep Wound; "bleeds"
is the family name, and the leg cuts and Quivering Blade's daze belong
with them because they share the one grammar H adds: a mark left on the
body by a cut, keyed on `applied`.

The family's job here: **the cut that stays open.** A sword blow is
light; its weight is what it leaves on the body. H adds the sword's own
stroke and two marks on it, and one way for it to fail:

- **the slash**, the sword's stroke: long, thin and level, through the
  near rim and out past the far side. Board I reuses it unchanged for
  its eleven;
- **the vein** (`applied` holds `bleeding`): the slash's line left on
  the body as a thin red cut that beads and lets its drops fall,
  handing over to the renderer's Bleeding drop;
- **the hamstring** (`applied` holds `crippled`): the slash dropped to
  the back of the knee, ending in a short scuff on the floor;
- **the turned blade** (Seeking Blade's `blocked`): the slash stopped on
  A's guard spark at the near rim and glancing off.

The payoffs that are not new are marks the earlier boards already own:
D's opener (Gash's Deep Wound), A's glint (Knee Cutter's Energy), G's
ringing (Quivering Blade's Dazed), E's crit mark, A's bite, stamp,
guard spark and elite hairline. Every look sits on top of what the
renderer already draws for a sword attack, and none of it is
repainted:

- the sword's weapon pose, "a cut: the blade cocks back and out, then
  sweeps across the front to the left" (`weapon-pose.ts:123-128`);
- the gold star on every struck body of an attack skill
  (`body-impacts.ts`);
- the crit tint and slide (`combat-feedback.ts`);
- the condition cues (`body-conditions.ts`): the Bleeding drop (:197),
  the Deep Wound stain (:537), the Dazed sparks circling the head
  (:461), the Crippled dust at moving feet (:599);
- the stance ring and its fade (board B), on the Warrior and on a foe;
- the floats, the Energy float included.

**Slices.** The eight split four and four, as the card suggests. Slice
1 is rows 1 to 4: Sever Artery, Barbarous Slice, Crippling Slash,
Seeking Blade. It lands the whole sword vocabulary: the slash, the vein,
the turned blade, and the hamstring, which Crippling Slash needs. Slice
2 is rows 5 to 8: Gash, Hamstring, Knee Cutter, Quivering Blade. It
lands the cash-ins and the plain leg cut, and needs nothing new beyond
slice 1 and the marks D, A and G already ship. Moving Crippling Slash
to slice 2 so the hamstring lands with Hamstring would make it three
and five; see the open points.

## Family language

Board A's colours and D's, E's and G's reuse stand. H adds no hex: the
slash is A's steel, the vein A's wound red with the renderer's Bleeding
coral for its beads, the scuff G's dust shade with D's tan. The stain,
drop and dust are the renderer's cues copied in for context and ship
nowhere.

| Role      | Hex       | Where                                                           |
| --------- | --------- | --------------------------------------------------------------- |
| iron      | `#4a4e58` | the slash's outline and the lead-in's underline; the tendon     |
| steel     | `#c4ccd6` | the slash's blade                                               |
| edge      | `#eef3f9` | the slash's lit top line, the vein's lip, the tendon's ends     |
| motion    | `#9aa3ad` | the lead-in from the Warrior's hand                             |
| gold      | `#ffd23d` | the renderer's attack star, under A's bite on the slash         |
| elite     | `#d4a72c` | A's hairline inside Crippling Slash's and Quivering's blade     |
| wound     | `#c4242f` | the vein's cut; D's opener on Gash                              |
| stain     | `#7a1018` | the vein's dark underline; the renderer's Deep Wound stain      |
| bead      | `#ff7b72` | the vein's beads and drops, the renderer's Bleeding drop colour |
| scuff     | `#5c5346` | G's dust shade, the hamstring's scuff on the floor              |
| scuff rim | `#c9b48a` | D's cripple tan, the scuff's top edge                           |
| spark     | `#fff6d6` | A's guard spark, where the turned blade stops                   |
| flash     | `#fffbe8` | E's crit mark at the slash's bite                               |
| energy    | `#79c0ff` | A's glint at the Warrior's hand: Knee Cutter's Energy back      |
| ringing   | `#fff3b0` | G's ringing, three sparks off the slash's bite                  |
| stance    | `#dfe7f1` | B's pale ring                                                   |

The four H marks, in the places the earlier boards left free:

- **The slash.** A faint lead-in from the Warrior's weapon hand, then
  the blade: one thin lit stroke, 3.2 u at its widest, level at chest
  height (3 u over the centre), with a shallow downward bow, from r+9
  before the near rim to r+13 past the far side, ending in a needle
  point. A's bite at 0.8 on its line at the near rim, over the
  renderer's star; A's stamp at 1 under the feet. No fan, no hook, no
  blunt end.
- **The vein.** On the slash's line from the near rim (r-1.5) to 2 u
  past the centre: the stain's dark line under a thin wound-red cut,
  its upper lip lit, three coral beads on it and two drops letting go
  from the inner beads and falling straight down. Inside the disc,
  gone within the impact (300 ms); the renderer's drop then falls
  beside the feet for the duration.
- **The hamstring.** The slash dropped to the knee (8 u under the
  centre); at the back of the knee, the far rim, the tendon parted: two
  short lit ends pried apart across the line. Past the far side the
  blade's tip runs down to the floor and lands in one flat scuff, 16 u
  long, dark with a tan top edge, at r+2.5 under the centre.
- **The turned blade.** The slash runs to A's guard spark, set level at
  chest height 20 u out on the near side, and glances off down and back,
  thinning out. No stamp: the blow did not land its weight.

### Beside boards A to G

A owns the edge (the wide Strength fan at the chest), D the chop (a
steep short fan ending in the beard), F the smash (a thick level run, a
hook, a blunt end on the slab). H's slash is none of them: one thin lit
line with no fill and no end shape, running out past the body. A
Warrior swapping sword, axe and hammer is told apart at game zoom by
the stroke alone (row 10, panel 1). D owns the opener and the
laceration; H reuses the opener for Gash, aimed along the slash, and
draws a vein of its own because the laceration is drawn for a fallen
body (decision 3). A's bite, stamp, guard spark, glint and hairline, E's
crit mark and G's ringing come over unchanged in shape and colour; only
their aim follows the slash. The renderer's cues are what every H mark
hands over to: the vein to the drop, the hamstring to the dust (when
the foe moves), the opener to the stain, the ringing to the circling
sparks.

## The eight

Rows 1 to 8, each the wind-up, the slash, the close-up at 2.4x and the
other case. Costs, times and numbers are the catalog's at rank 12
(`catalog/warrior.ts`). All eight are sword attacks in melee,
`target: "single-enemy"`, `area: undefined`, `strikes: 1`, no
knockdown, no `onCritical`, 0 s activation; only Seeking Blade has an
`onBlocked`. An attack's cast hook never draws (`cast-beats.ts:65-66`),
so every row is impact-only and the wind-up is the renderer's sword
pose.

1. **Sever Artery** (3 adrenaline, `:200`): Bleeding 21 s, no bonus.
   The slash and the vein, the sword's baseline opener: the hit's
   `applied` holds `bleeding`. No bonus damage, so the float is the
   base hit and the vein is what the blow was for. Already Bleeding:
   the refresh still sends `status-applied` and the vein plays again
   over the renderer's drop. Immune: no `status-applied`
   (`effects.ts:1628-1631`), the plain slash. Crit: E's mark at the
   slash's bite. The 21 s and the adrenaline: cut.
2. **Barbarous Slice** (6 adrenaline, `:5150`): +25; Bleeding 13 s only
   if the Warrior is not in a stance. The slash and the vein, the same
   as Sever Artery's, from `applied` holding `bleeding`, which it does
   only without a stance. In a stance (the renderer's ring on the
   Warrior): no Bleeding, the plain slash, and nothing says why.
   "Not in a stance" is the server's (`caster-lacks`,
   `effects.ts:3389-3397`). The +25 is the float's (decision 5).
3. **Crippling Slash** (elite, 5 adrenaline, `:4364`): Crippled 13 s
   and Bleeding 22 s. One hit, two payoffs: `crippled` in `applied`
   drops the slash to the knee and plays the hamstring; `bleeding` lays
   the vein on that low line, its drops shorter so they stay inside the
   disc. A's gold hairline runs inside the blade. Immune to Crippled:
   the slash stays at chest height with the hairline and the vein.
   Immune to both: the elite slash alone.
4. **Seeking Blade** (5 Energy, 4 s, `:2928`): +16; if blocked, the foe
   takes 16 typeless and Bleeds 25 s. The turned blade, the board's
   only payoff on a block. A hit: the plain slash, bite and stamp.
   Blocked: the catalog's `onBlocked` sends `damage` and `status-applied
bleeding`, which make the hit; `attack-blocked` then sets `blocked`
   on it. The slash stops on A's guard spark and glances off; the vein
   opens anyway. A foe immune to Bleeding still takes the damage: the
   turned blade without the vein. Every other miss or block makes no
   hit.
5. **Gash** (5 adrenaline, `:874`): on a Bleeding foe, +17 and Deep
   Wound 17 s. The slash and D's opener, unchanged in shape and colour,
   laid along the slash's line where the vein lies, from `applied`
   holding `deep-wound`, which it does only when the foe was Bleeding.
   The renderer's drop on the foe before the hit is the player's tell
   that the cash-in is live. Gash adds no Bleeding, so no vein. Not
   Bleeding: the plain slash, and nothing says why.
6. **Hamstring** (5 Energy, 10 s, `:781`): Crippled 12.6 s. The slash
   dropped low and the hamstring, from `applied` holding `crippled`. The
   renderer's Crippled dust draws only while the foe moves
   (`body-conditions.ts:599-603`, and never under reduced motion), so on
   a still foe the hamstring is the only thing that says Crippled went
   on. A foe walking off gets the same hamstring and the renderer's
   dust behind it. Already Crippled: the refresh plays it again.
   Immune: the plain slash at chest height.
7. **Knee Cutter** (5 adrenaline, 1 s recharge, `:4510`): on a Crippled
   foe, gain 6 Energy and 2.6 strikes of adrenaline. The plain slash
   and A's glint at the Warrior's hand, from the frame's `energy` (the
   caster's `energy-gain`, `combat-feedback.ts:410-411`). It lays no
   Crippled, so no hamstring: the leg cut means a cripple went on,
   never one was cashed. Not Crippled, or the Warrior at full Energy
   (`gainEnergy` sends nothing when nothing fills,
   `effects.ts:788-800`): no glint, the plain slash. The glint is
   caster-drawn, so the row sets `casterBounds`.
8. **Quivering Blade** (elite, 4 adrenaline, `:3020`): +34; on a moving
   foe, Dazed 10 s. The elite slash and G's ringing, three sparks
   thrown off the slash's bite forward and a little up, from `applied`
   holding `dazed`; the renderer's Dazed cue circles the head after. A
   Dazed that breaks a spell sets `interrupted`
   (`effects.ts:1664-1667`); no interrupt spark is added (decision 4).
   On a still foe: the elite slash alone. The +34 never makes the blade
   heavier (decision 5).

## Reads apart

Row 10, at 1 px/unit and study zoom.

- **The slash from A's edge, D's chop and F's smash.** A's is a wide
  translucent fan round the Warrior with its lit arc at the chest; D's
  a steep short fan ending in the beard; F's a thick level run and a
  hook ending blunt on the slab. The slash is one thin lit line, no
  fill and no end shape, running out past the body to a point.
- **The vein from D's laceration, D's opener and the renderer's drop.**
  The vein lies along the slash on a standing body, thin and beaded,
  its drops falling straight down. The laceration is three light-red
  nicks across a chop on a fallen body; the opener one thick cut held
  open with lit lips, its dark drops thrown on along the blow; the
  renderer's drop is one coral drop falling beside the feet for the
  duration. The vein is gone in 300 ms (row 10, panel 4).
- **The hamstring from D's rake and the renderer's dust.** The
  hamstring is one low line, the tendon parted at the far rim and one
  flat scuff past the feet. The rake is three scores dragged down the
  body from the stain to a rimmed ellipse at the feet; the dust is soft
  puffs trailing a moving foe's feet.
- **The three openers.** Sever Artery, Barbarous Slice and Crippling
  Slash without its cripple share the slash and the vein; the bar, the
  float and Crippling Slash's hairline tell them. That is the decision,
  not a gap (decision 5).

## The stack

Row 11. Panel 1: a Gash crit on a foe already wearing the renderer's
Bleeding drop and Deep Wound stain, the Warrior in a Strength stance
(B's ring). E's mark at the bite, D's opener on the slash's line over
it, the stain at the centre, the drop at the feet: four places on one
body, none hiding another. Panel 2: a Seeking Blade blocked by a foe in
a stance, the turned blade on the guard spark beside the ring and the
vein opening on the rim anyway; below it a Hamstring on a foe standing
still, with no dust, the tendon and the scuff the only Crippled read.
Panel 3 is the 4v4 at game zoom, a Sever Artery, a Crippling Slash and
a blocked Seeking Blade: each run-out stops short of a neighbour's bar
band, and each mark stays inside its own pair.

## Floors

Row 9: the kit (a plain slash, the slash with the vein, the leg cut
with the hamstring, the turned blade with the vein) on the palest and
darkest shipped floors.

- **Heavenly act tone** (the palest): the slash's iron outline carries
  the thin blade; the vein's dark line under the red carries the cut;
  the scuff is the darkest thing on the floor.
- **Coast wet sand**, the risk floor for the scuff: dark and tan on mid
  tan. The dark lens body carries it and the tan rim lifts its top
  edge; the slash's lit top line sits between the two greys.
- **Training Ground grass**: every mark reads by its lit edge, the
  blade's top line, the vein's lip, the tendon's ends, the scuff's rim.
- **The hall** (the darkest): the blade and the guard spark are the
  brightest things after the renderer's star; the vein's red holds on
  the foe's dark body by its coral beads.

## Reduced motion

Row 11, panel 4: one frame held 300 ms, no travel, no fade, as on
boards A to G. The slash is a line; the vein a beaded cut with its
drops already below it; the hamstring a parted tendon and a scuff; the
turned blade a stopped line on a spark. None of it needs movement to
read, and nothing falls or runs. The renderer's Crippled dust is off
under reduced motion (`body-conditions.ts:599-603`), so the hamstring is
then the only Crippled read on any foe.

## For the renderer

Checked against `origin/main` (3677b300b6) on 2026-12-20:

- `packages/game-core/src/skills/effects.ts`, `skills/types.ts`,
  `skills/weapon-attack.ts`, `skills/catalog/warrior.ts` and
  `match/simulation.ts`;
- `packages/game-session/src/wire.ts`;
- `apps/web/src/render/combat-feedback.ts`, `skill-signatures.ts`,
  `cast-beats.ts`, `body-conditions.ts`, `body-impacts.ts`,
  `weapon-pose.ts`, `lying-pose.ts`, `steel-blows.ts` and
  `signatures/warrior.ts`.

- **No new wire and no render-only field.** Every look keys on a field
  the hit or the frame already carries:
  - `applied` on the hit, filled from `status-applied` on that body
    (`combat-feedback.ts:488-493`): `bleeding` for the vein (Sever
    Artery, Barbarous Slice, Crippling Slash, Seeking Blade blocked),
    `crippled` for the low slash and the hamstring (Crippling Slash,
    Hamstring), `deep-wound` for D's opener (Gash), `dazed` for G's
    ringing (Quivering Blade);
  - `blocked` on the hit for the turned blade (Seeking Blade);
  - the frame's `energy`, the caster's `energy-gain`
    (`combat-feedback.ts:410-411`), for A's glint (Knee Cutter);
  - `critical` per hit for E's mark at the slash's bite, under the
    renderer's tint and slide.
- **"Was bleeding", "was crippled", "was moving" and "not in a stance"
  are on no field, and are cut.** Gash and Knee Cutter gate on
  `target-has-status` (`effects.ts:3454-3455`), Quivering Blade on
  `target-moving` (`:3448-3449`), Barbarous Slice on `caster-lacks
stance` (`:3389-3397`); the hit carries only the result. The payoff
  is the read, as on boards D and G; without it each row is the plain
  slash and nothing says why. No render-only field is asked for.
- **A payoff can fail when its condition held.** A foe immune to the
  status sends no `status-applied` (`effects.ts:1628-1631`); a Warrior
  at full Energy sends no `energy-gain` (`gainEnergy`,
  `effects.ts:788-800`). Then the slash lands with no payoff. A refresh
  still sends `status-applied`, so a foe already Bleeding or Crippled
  still shows the vein or the hamstring.
- **An invulnerable foe draws no slash.** The damage stops at
  `effects.ts:457-459` and the status at `:1644-1646`, each sending
  `invulnerable` instead, which makes no hit (`combat-feedback.ts`
  keys hits on `damage` and `status-applied`). With no hit `struck`
  is empty (`steel-blows.ts:148-150`): no slash, no bite, no vein, no
  hamstring, no opener and no ringing. Only Knee Cutter's glint can
  still draw: it keys on the frame's `energy`, not on a hit.
- **Seeking Blade blocked is the one blocked hit.** By data, not by
  flag, as D's Swift Chop: a sword's block pushes `attack-blocked`
  (`weapon-attack.ts:1728`) and then the skill's `onBlocked` riders on
  the blocked victims (`weapon-attack.ts:1795`), here `damage` and
  `status-applied bleeding` (`catalog/warrior.ts:2961-2969`). The
  `damage` makes the hit, `attack-blocked` sets `blocked` on it
  (`combat-feedback.ts:408-409`, `:480-485`) and `struck` keeps it
  (damage > 0, `steel-blows.ts:148-150`). Key the turned blade on
  `blocked` and the vein on `applied` holding `bleeding`. Every other
  blocked or missed attack among the eight makes no hit, so no impact
  plays; no row sets `emptyTarget`.
- **An attack's cast hook never draws.** `castGlow` returns nothing for
  a skill with an `attack` (`cast-beats.ts:65-66`).
- **The art sits on the sword pose** (`weapon-pose.ts:123-128`, rot 30
  dx -4 on the wind-up, rot -55 on the strike), the gold star
  (`body-impacts.ts`) and the crit tint and slide. The slash is drawn
  at the strike, after the pose has swept across the front.
- **The vein is not the renderer's drop.** The drop falls from the
  body's foot for the duration (`body-conditions.ts:197-222`); the vein
  lies on the slash's line inside the disc and is gone within the
  impact.
- **The hamstring is not the renderer's dust.** The dust draws only
  while the foe moves and never under reduced motion
  (`body-conditions.ts:599-603`). The hamstring keys on `applied`, so
  it plays on a still foe too.
- **The adrenaline is on no event.** Six of the eight costs and Knee
  Cutter's gain: `adrenaline-gained` is dropped on the wire
  (`wire.ts:481-483`). Cut.
- **Nothing reaches r+8 over any body**, the health bar line, in any
  direction, the Warrior due north of the foe included (#5549). Row 12
  asks it the hard way with each body's line dashed. The blade runs at
  chest or knee height, far under the foe's line; the lead-in from the
  hand is held out of every bar band (r+8 up 16 u, the bar's half width
  either side), stepping out to the band's side, so with the Warrior
  due north it comes down beside the foe's bar and in level from the
  side, never over the head; a run-out that would reach the Warrior's
  own band or a neighbour's is cut short. With the Warrior due south
  at melee range its own band lies across the foe's knees, so the leg
  cut stays at the chest: the tendon parts on that line and no scuff
  is laid (row 13). A's guard
  spark is set level at chest height on the near side, never on the
  line between the bodies where it would sit in the foe's band. The
  vein stays inside the disc; the hamstring and its scuff lie on the
  floor; G's ringing goes forward and only a little up, its last spark
  at most 11 u over the bite, a star's tip included, against a line
  about 20 u over it. Every pair in rows 12 and 13 stands 38.6 u
  apart, inside `RANGE_MELEE` 40.
- **Caster-drawn art needs `casterBounds`** (`skill-signatures.ts:438`,
  #5403): every row draws the lead-in from the Warrior's hand, so each
  sets it; Knee Cutter draws the glint there too.
- **Where the art sits.** Eight entries in `signatures/warrior.ts`
  after the axe rows (`:108-124`), on top of `steelBlowSignature`: the
  slash, bite and stamp for all; the vein, the low slash and hamstring,
  the turned blade, the opener, the ringing and the glint as per-hit
  and per-frame adds keyed as above. None of the eight has a signature
  yet; Sever Artery and Hamstring appear only as test fixtures.
- **Cuts (decision 6):** "was bleeding", "was crippled", "was moving",
  "not in a stance", the adrenaline, the Energy amount, the bonus
  damage and every seconds value. No new field asked for.

## Decisions

1. **The split.** H is the eight that lay or pay off a condition; I is
   the eleven with none. The slash is drawn on H and reused unchanged
   by I.
2. **One wound look per weapon line: D's opener on the sword.** Gash
   reuses D's opener, a cut held open, the sword's nature, laid along
   the vein's line; never A's gash and never a new cut, as G's decision 3.
3. **The vein is new.** The slash's own line left red and beading, not
   D's laceration, because the sword bleeds standing foes and the
   laceration is drawn for a fallen one; row 10 shows them side by
   side.
4. **Quivering Blade: G's ringing on `applied` `dazed`**, thrown off the
   slash's bite; no interrupt spark even when the Dazed breaks a spell.
5. **Weights.** All plain weight from the skill id, A's stamp at 1 and
   A's bite at 0.8, except the elite hairline on Crippling Slash and
   Quivering Blade. Quivering Blade's +34 never makes it heavy.
6. **Cut:** "was bleeding", "was crippled", "was moving", "not in a
   stance", the adrenaline, the Energy amount, the bonus damage and the
   seconds. No new field asked for.

## Open points for the architect

- **The slice cut:** H1 rows 1 to 4 (the slash, the vein, the turned
  blade and, for Crippling Slash, the hamstring), H2 rows 5 to 8 (the
  cash-ins and Hamstring), as the card suggests (recommended). The
  alternative moves Crippling Slash to H2 so the hamstring lands with
  Hamstring, at three and five.
- **The stance tell:** cut, as above (recommended). The client draws
  the Warrior's stance ring and could explain Barbarous Slice's missing
  vein; nothing asks it to.

## Out of scope

- Boards A to G and their slices (#5451, #5485, #5490, #5502, #5503,
  #5524, #5525, #5538, #5539, #5549, #5553, #5554, and any G slice).
- **Swordsmanship board I**, the slashes (11): Pure Strike, Final
  Thrust, Galrath Slash, Savage Slash, Hundred Blades, Dragon Slash,
  Jaizhenju Strike, Sun and Moon Slash, Silverwing Slash, Steelfang
  Slash, Standing Slash. Tactics boards J to L and no attribute M
  (#5493's plan).
- The renderer's own pieces: the weapon pose, attack star, lying pose,
  crit tint and slide, condition cues, stance ring and fade, lock layer
  and floats.
- Study "intent" and adrenaline beats, sound, mechanics and game code.
