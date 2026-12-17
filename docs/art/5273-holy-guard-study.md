# Holy: Protection Prayers shields: signature study (Monk slice 4, board A)

The fourth Monk slice of the signature skill visuals
([#5273](https://github.com/Enteee/VibeWars/issues/5273),
[ADR-0070](../adr/0070-signature-skill-visuals.md)), board A of three: the
twelve Protection Prayers skills that stand between a body and a blow, the
block chances, the caps and the armor. Board B will be the reversals, the
bonds and the maintained enchantments, board C the cleanses, the pacts and
Rebirth. Row 0 is what this board adds to the Holy family language of the
[smiting](5273-holy-smiting-study.md), [statuses](5273-holy-statuses-study.md),
[healing](5273-holy-healing-study.md) and [worn](5273-holy-worn-study.md)
boards. Each skill then has a row of four beats: the cast, the worn look,
the beat where the shield does its work, and the end or the case that tells
the skill apart. Row 13 puts the kit on the three palest shipped floors and
the Training Ground grass, row 14 proves the guard against Smiting's Shield
of Judgment, the three shields against each other, a 4v4 at game zoom and
the three marks that live at the top of the head, and row 15 is the stack:
five guards on one body, Shield Guardian's block on reduced motion and with
no caster in view, and the body after the ends.

![Holy guard study](5273-holy-guard-study.png)

`node scripts/assets/5273-holy-guard-study.mjs` regenerates the board.
1.4 px per unit, bodies of radius 14 (`ACTOR_RADIUS`), Monk left in the
friend blue ring, the ally beside it in the same ring, a foe in the enemy
red ring where a beat needs a blow. The renderer's bands are drawn in: brass
ring at r+2.5..r+4, health bar at r+8..r+12, cast bar at r+15..r+19. Every
worn mark stays inside r+6, where the worn board put the lamp and the
hands. The shapes are in `holy-guard-vocab.mjs` on top of
`holy-worn-vocab.mjs` and `holy-status-vocab.mjs`, so boards B and C draw
the same light.

## Family language, continued

A Protection enchantment is a **guard**: a soft gold-white arc
(`#ffe9b0`, heart `#fffaf0`) on the body's top rim at r+1 u, 2 u thick,
between the body's edge and the brass ring, no edge line. The worn board's
lamp keeps the heart side and its hands the shoulders; the guard takes the
rim, so the three marks never sit on each other. Its arc length is the
block chance: ±45° for 50%, ±67.5° for 75%, the ring closed for Aegis,
whose attacks miss rather than being blocked. One rule covers Guardian,
Pensive Guardian, Shield of Deflection, Shield Guardian and Shield of
Absorption.

The **armor band** is the deeper gold (`#e8c060`) 1.3 u inside the rim at
r−1.3 u over the same span as the guard, or over ±67.5° on its own: armor
is a band inside the skin, a block is an arc outside it.

The **lintel** is a short bar lying across the top of the head at r+0.5 u,
±0.42 r wide, with a tick down at each end: a lid on how much one hit may
take. 1.8 u thick for Protective Spirit, 1.2 u for Protective Bond.

The **stake ring** is the one Protection mark on the ground: a thin
gold-white ellipse round the feet, 1.2 r by 0.5 r, with four pegs out, the
body cannot be moved.

The **palms** are two short guards, ±14° at ±61° from the top, 2 u thick
with a white heart in each, outside the shoulders where Healing Hands' lamps
sit inside them.

Three beats. The **block**: the guard flares whole for 250 ms, with a white
point and two short rays at the arc's end nearest the blow. The **cap**: the
lintel flares, a white tick drops onto it, and the number that shows is
small. The **end heal**: board B's end bloom on the chest, 4 u plus 1 u per
18 health, white heart, 0.6 s. The block is the `attack-blocked` event
joined to the guard the body wears, as the renderer section says; the cap
keys on nothing the frame carries and is intent.

## The twelve

**Guardian** (1 s cast, 5 energy, 6 s; 6 s: 50% block). The cast is the
Monk's glow toward the ally and the guard drawing itself from the top
outward over the last 0.4 s of the bar. Worn: the plainest guard, ±45°, 2 u,
the brass ring just outside it. The block flares it whole, where today the
word "block" floats and the block sound plays. The end
thins it to 1 u and fades it over 400 ms, no impact: a block does not end
Guardian, so the status clock is the whole story.

**Pensive Guardian** (1 s cast, 5 energy, 5 s; 9.8 s: 50% block against
enchanted foes). Guardian's cast, Guardian's arc, with three brass beads on
it at the top and ±30°: the attackers' enchantments, carried on the shield.
The case: an enchanted foe (brass ring lit) swings and it blocks like
Guardian, on the same event; an unenchanted foe's blow lands and the
renderer's white strike and number show, the guard unmoved. A guard that
does not flare is this one or a failed roll, and the beads say which.

**Shield of Deflection** (0.25 s cast, 10 energy, 5 s; 8.6 s: 75% block,
+27 armor, elite). The quarter-second cast barely glows before the guard is
a third drawn. Worn: the wide guard, ±67.5°, and the armor band under the
same span: wider shield, more block; a band inside, armor. The block flares
the wide arc; three swings in four do this, the fourth lands on the armor
band instead with a smaller number and the band unlit. Beside Guardian
the 50% crescent is plain, the 75% has the band: width first, band second.

**Aegis** (0.25 s cast, 10 energy, 30 s, one ally; 2.6 s: attacks miss, foes'
spells cannot target). The cast's arc keeps going past the shoulders and
closes into the **veil**: a ring at the rim, the body under a faint
gold-white sheen with one gloss at the upper left, glass over the ally. The
beat: a swing meets the glass and flares the whole ring, on the
`attack-missed` event that floats "miss" today; a foe's cast toward the
ally has nothing to land on. The fizzle is intent: the foe's cast simply
has no target. The end, 2.6 s, is the shortest wear in the line: the veil
thins
to 0.4 and goes in 400 ms.

**Shield Guardian** (1.5 s cast, 5 energy, 25 s; 3 s on allies in earshot,
the Monk included: 75% block; a block heals allies in earshot 30 and ends
it on the blocker). The cast has no target: the Monk casts on the air and
the 75% guard forms on every ally in earshot at the same pace, the longest
Protection cast with a visible reach. Worn: three wide guards, one per
body, no armor band, a held breath. The beat: one ally blocks, their guard
flares, a 20 u ring leaves them and the bloom opens on every ally in
earshot, 30 is 5.7 u, the blocker too. After: the blocker is bare, the
other two keep theirs until a swing or 3 s. The flare is the block event,
the blooms the heal event under the skill's own id.

**Protective Spirit** (0.25 s cast, 10 energy, 5 s; 19.4 s: no hit takes
more than 10% of maximum health). The lintel appears half lit over the
head and brightens with the bar; no arc, this is not a block, and it does
not sit on the rim. Worn: the 1.8 u bar, ±0.42 r, a tick at each end, kept
for 19.4 s, the longest timed wear in the line. The cap: a heavy blow lands,
the lintel flares, a white tick drops, and the number is 48, a tenth of
480 (the flare is intent, the small number is the renderer's). At game
zoom lintel, Guardian's crescent and Aegis's veil are a bar, an arc and a
ring: three shapes read apart before any colour.

**Protective Bond** (2 s cast, 10 energy, maintained; no hit takes more
than 5%; the Monk pays 3.6 energy per hit). A long glow toward the ally
with nothing on them until the bar fills, the slow hand being the tell
that something is about to be kept. Worn: the thin lintel, 1.2 u, and the
renderer's upkeep mote riding the brass ring: thinner because it is half of
Spirit's cap and because it stays as long as the Monk pays. The beat is
Spirit's cap, and the Monk's energy bar drops 3.6; nothing is drawn for the
price, a bead from the Monk would be Ether's language, not Holy's. Beside
Spirit's lintel the Bond's is thinner and has the mote; at game zoom the
mote alone is enough.

**Shield of Absorption** (1 s cast, 5 energy, 10 s; 6.2 s: each hit taken
is reduced by 5 more than the last). The cast forms a guard at 50% span;
nothing yet says which. The span is Guardian's, because this shield does
not block at all: the arc is only its place and its being a shield. Worn,
fresh, it is the thinnest guard in the line, 1.5 u, and a fresh Absorption
and a Guardian differ by half a unit of stroke, which is the point. After
three hits it is 3.9 u thick and lit from within, 0.8 u more per hit, each
blow landing softer; the thickening is intent, so the renderer draws it at
1.5 u until a hits-taken count reaches it.

**Shielding Hands** (0.25 s cast, 5 energy, 15 s; 8 s: damage and life
steal reduced by 15; heals 41 when it ends). The palms appear half lit at
the shoulders: Healing Hands lit lamps inside the shoulders on board B,
this holds two short guards outside them. Worn: the two ±14° guards at
±61°, 2 u, a white heart in each, hands held up in front, not a lid, not a
crescent; they leave the 50% guard's ±45° clear, so Guardian and the Hands
stack without touching. The beat: a blow lands softer, 21 becomes 6, and
the palms flare, no block, so no point and no rays (intent). The end: the
palms go and board B's end bloom opens on the chest, 41 is 6.3 u. The one
guard in this board whose end heals.

**Shield of Regeneration** (0.25 s cast, 10 energy, 8 s; 11.4 s: +9 health
regeneration, +40 armor, elite). The cast brightens the armor band alone
in under the rim, no crescent: a shield that does not block has no arc, the
band is the whole guard. Worn: the band at ±67.5° and board B's breath,
half of nine pips in motes rising along the skin, parked. Armor is the
band, regeneration is the breath; the elite edge is the renderer's. On
reduced motion the band and the four or five motes stand still. Beside
Healing Breeze: Breeze's four motes alone, Regeneration's five under the
band; the band is the tell, the mote count second.

**Aura of Stability** (0.25 s cast, 5 energy, 12 s, one ally; 7 s: cannot
be knocked down). The stake ring rises on the ground round the feet, half
lit, the one Protection mark on the ground because what it protects is the
footing. Worn: the thin gold-white ellipse at 1.2 r by 0.5 r with four pegs
out, under the body, inside r+6 at its farthest. The beat: a knockdown blow
lands, the damage is taken and the number shows, and the body stays up; the
ring brightens (intent: the refused knockdown is a status field; the
renderer shows a body still up). Apart from the cradle: Supportive Spirit's
soft arc under the front third of the feet holds up, the pegged ring holds
down.

**Aura of Faith** (0.25 s cast, 5 energy, 8 s; 3 s: heals on you +90%,
damage taken −41%, elite). The cast, on an ally at 70%: the doubled guard
forming with the heart-side lamp already lit; three seconds of wear, so the
cast and the wear are nearly one picture. Worn: the soft arc on the rim and
a mote-gold (`#ffd978`) inner arc under it for the healing it raises, the
lamp flared: a shield with a lamp, damage down, heals up, both at once. The
beat: a 90 heal arrives and opens at 171, a 13.5 u bloom as big as a Heal
Other's; the raise is the hit's `healed` and needs nothing from this mark.
The end, 3 s: the arc thins to 0.35 and goes, the lamp with it. An elite
worn for three seconds is a flash more than a wear; its tell in a fight is
a bloom too big for the spell.

## Apart from each other

Row 14 at 2.4x, then 1.9x. Guardian's guard beside Smiting's Shield of
Judgment: a soft edgeless arc outside the rim against five edged gold panes
inside it. Soft is help, edged is harm; outside shields, inside brands.
Guardian, Shield of Deflection, Shield of Regeneration: arc alone, arc and
band, band alone, which is block, block and armor, armor; the one rim and
three shields that cannot be mistaken at any zoom. The 4v4 at game zoom in
the dark hall: a Deflection, a Spirit, an Aegis under a swing and a cast, a
Stability with Hands; at 14 px the arc, the bar, the ring and the ground
ellipse are each one bright stroke, each different. The lintel, Healing
Hands' lamps and Shielding Hands' palms: a bar over the head, two points
inside the shoulders, two short arcs outside them, three marks in the same
quarter of the body and none shaped like another.

## Floors

Row 13: the heavenly ground `#e8dfc8`, snow `#7d8a8e`, wet sand `#878472`
and the Training Ground grass `#353926`. The heavenly ground is the hard
case: the light halos go to the floor's value and the white cores of the
guard, the lintel and the palms carry; the armor band's deeper gold carries
best, the veil's sheen is lost and only its ring is left, the stake ring on
the pale floor is a line without its glow. On snow the gold-white reads
warm against the cold grey and every mark carries whole; the stake ring on
snow is the clearest it gets. On wet sand the floor is nearly the light's
hue: the white cores do the work, the armor band's deeper gold still
separates from the sand, the sheen is lost as on the heavenly ground. The
grass is the easy case: light on dark, everything reads, and the only care
is that the stake ring's pegs are not taken for the brass ring, which never
sits on the ground.

## Reduced motion

Still frames. A guard is its worn frame at full from the cast's last 0.1 s,
no drawing-in and no fade; a block or a cap is the flare at full for its
250 ms, then the still guard; Shield Guardian's block is the blooms
standing at full size on all three bodies for 0.6 s, the blocker's guard
lit, no ring leaving; Regeneration's motes stand parked. The guards do not
form or fade, they are there, then not.

## For the renderer

- Every shield is `cast` on the Monk plus `onBody` on the wearer for as
  long as the status lasts; the guard, the band, the lintel, the stake ring
  and the palms are worn marks keyed on the status id (`guardian`,
  `shield-of-deflection`, `aegis` and the rest, the bare skill id). Row 15
  shows five of them on one body: crescent, lid, palms, band, breath, stake
  ring, six marks and nothing past r+6, none on another.
- **A block is an event.** The simulation emits `{ kind: "attack-blocked",
targetId }` for a blocked swing (`weapon-attack.ts`) and `attack-missed`
  for Aegis's `attacksAgainstMiss`. Today the client floats "block" or
  "miss" over the target (`combat-readouts.ts`) and plays the block sound;
  `body-impacts.ts` makes no impact of either, and neither carries a
  status id. The block flare is a **client-side join**: the event at a body
  that wears a guard from `onBody` flares that guard for 250 ms, the point
  and rays toward the attacker. With several guards on one body (row 15)
  the arcs flare together, the point on the widest; Pensive Guardian's
  beads stay lit through it. `attack-missed` on a body wearing the veil
  flares the veil; a miss on a body with no guard is the float alone, as
  now. The float and the sound stay: the flare is in addition.
- `OnBodyFrame` has no hits. A capped hit, a reduced hit, a refused
  knockdown and Protective Bond's upkeep are plain status fields
  (`maxDamageFractionPerHit`, `damageReductionPerHitTaken`,
  `preventsKnockdown`, `casterEnergyPerReduction`) that `damage.ts` reads
  with no event kind of their own; nothing is sent. The lintel flare, the
  palm flare, Absorption's thickening and Stability's brightening on this
  board are therefore **intent**. What the renderer draws today for them is
  the still mark and the hit's own white strike and number: a small number
  under a lid is the cap doing its work.
- Two beats are events. **Shield Guardian**: the `bearer-blocks-melee`
  and `bearer-blocks-projectile` triggers heal the blocker (10..30) and
  splash every ally in earshot of them, so an `impact` keyed on
  `monk.shield-guardian` arrives at each healed ally with `healed`; the
  bloom is `healedFor` through the healing board's ladder, 30 is 5.7 u,
  and the blocker's guard going is the status row's own doing. The flare
  on the blocker is the `attack-blocked` join above, with one trap: the
  status has `endsAfterTriggers: 1`, so `spendTrigger` (`status.ts`) ends
  it in the same tick as the block, and the frame that carries
  `attack-blocked` already has `shield-guardian` in `OnBodyEnd`, not in
  `onBody`. The join therefore counts a guard whose end lands in the same
  frame as the block, or reads the previous frame's worn set; a join over
  the current frame's `onBody` alone never finds Shield Guardian's own
  block. **The flare draws the break**: the guard lit for 250 ms, the
  point and rays toward the attacker, then gone. The end fade for a guard
  that ends in the frame of its own block is skipped, so the two do not
  play together; every other end of Shield Guardian (the 3 s running out)
  is the plain fade. The 20 u ring leaves from the same body on the same
  frame.
- **Shielding Hands**: the `on: "ends"` trigger heals the bearer 41, so an
  `impact` keyed on `monk.shielding-hands` arrives at the end with
  `healed`; the end bloom is 4 u plus 1 u per 18 health, 6.3 u at 41.
  Every other end on this board is the worn mark's fade and no impact.
- The same ids arrive at the cast with `marked` only; a marked-only hit
  draws the cast's glow and nothing on the ally, the worn mark follows
  from `onBody`. Shield Guardian's cast has no target.
- Aura of Faith's raise is the heal's own `healedFor` on the healing
  board's hit; the mark adds nothing to it.
- Pensive Guardian's beads, Deflection's and Regeneration's armor bands,
  Protective Bond's thinner lintel and the upkeep mote are fixed per
  status id; nothing reads the attacker's enchantments, the armor value
  or the energy paid, since none is on the frame.
- `age` and `life` on the worn mark drive the cast-in (the last 0.4 s of
  the bar, or the whole 0.25 s of a quarter-second cast) and the 400 ms
  fade; the Bond's mark has no `life` and never fades on its own.

## Out of scope

Boards B and C of this slice (the reversals, the bonds and the maintained
enchantments; the cleanses, the pacts and Rebirth), Divine Favor, a cap or
hits-taken event on the frame, the renderer's strike and number, the
"block" and "miss" floats and their sounds, mechanics.
