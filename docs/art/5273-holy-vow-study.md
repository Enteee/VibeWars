# Holy: Divine Favor, the vows and the strips: signature study (Monk slice 5, board B)

The fifth Monk slice of the signature skill visuals
([#5273](https://github.com/Enteee/VibeWars/issues/5273),
[ADR-0070](../adr/0070-signature-skill-visuals.md)), board B of two: the
Divine Favor enchantments the Monk wears for itself and the skills that take
things off bodies. The four vows (Divine Spirit, Blessed Aura, Holy Haste,
Scribe's Insight), the signet that counts what the Monk maintains (Blessed
Signet), the two veils (Spell Shield, Spell Breaker), the two releases
(Contemplation of Purity, Release Enchantments) and the three hex strips
(Withdraw Hexes, Deny Hexes, Peace and Harmony). Board A is
[the favor, the heals, the boons and the watch](5273-holy-favor-study.md).
Row 0 is what this board adds to the Holy family language of the
[smiting](5273-holy-smiting-study.md), [statuses](5273-holy-statuses-study.md),
[healing](5273-holy-healing-study.md), [worn](5273-holy-worn-study.md),
[party](5273-holy-party-study.md), [guard](5273-holy-guard-study.md),
[bond](5273-holy-bond-study.md), [cleanse](5273-holy-cleanse-study.md) and
[favor](5273-holy-favor-study.md) boards. Each skill then has a row of four
beats: the cast, the worn look or the target, the beat where the skill does
its work, and the end or the case that tells the skill apart. Row 13 puts the
kit on the three palest shipped floors and the Training Ground grass, row 14
proves the three brow marks against each other, the veil against the guard,
the two Energy threads and a 4v4 at game zoom, and row 15 is the cases: a body
in trouble at 2.4x, reduced motion, the land with no caster in view, and the
body after the ends.

![Holy vow study](5273-holy-vow-study.png)

`node scripts/assets/5273-holy-vow-study.mjs` regenerates the board. 1.4 px
per unit, bodies of radius 14 (`ACTOR_RADIUS`), Monk left in the friend blue
ring, the ally beside it in the same ring, a foe in the enemy red ring. The
renderer's bands are drawn in: brass ring at r+2.5..r+4, health bar at
r+8..r+12, cast bar at r+15..r+19, the renderer's violet hex arc over the bar
on a hexed body. Every worn mark stays inside r+6. The shapes are in
`holy-vow-vocab.mjs` on top of `holy-favor-vocab.mjs` (and under it the
cleanse, bond, guard, worn, healing, party and status boards), so every Monk
board draws the same light. Numbers are the catalog's at rank 12
(`catalog/monk.ts`, `statuses/monk.ts`); the favor is `divineFavorHeal(12)` =
38 (`primary-attributes.ts`).

## Family language, continued

Board A put every Divine Favor mark at the brow, at (0, −0.64 r), the one
place on the body no other Holy mark uses. This board keeps it there and adds
one rule: **Energy is the hand's.** The mend board's return and the bond
board's zeal already fly motes to the Monk's weapon hand; everything here
that is Energy ends at the hand too. Soft is help, edged is harm, as on every
Holy board: nothing here has an edge.

- **The vow.** A Divine Favor enchantment the Monk wears for itself: the seal
  bound by a fillet, a soft gold circlet across the brow from temple to
  temple, 0.62 r each side of the centre, dipping 0.22 r at the ends where
  it follows the skin, 1.4 u of `#ffe9b0` with a 0.5 u white heart. Divine
  Spirit, Blessed Aura and Scribe's Insight wear the plain vow; Holy Haste's
  has two 2.2 u ticks slanting back off the band at ±0.2 r, motion lines.
  A vow flares, band and seal, on its beat.
- **The pay.** The vow paying: three motes on a short thread from the seal to
  the weapon hand, 1.4 u `#ffd978` motes with a glow and a white heart,
  bowing 2.5 u. Divine Spirit pays as a Monk spell's cast begins, Scribe's
  Insight as a signet lands. The thread is inside one body and never leaves
  the skin.
- **The gather.** Blessed Signet: a thread of five motes from each maintained
  ally's upkeep mote, parked on its ring at r+3.25, back to the Monk's hand,
  bowing 6 u, the status board's tie run the other way and all at once. The
  one Energy thread on this board that crosses the floor.
- **The veil.** A pale translucent cap over the upper body inside 0.94 r,
  `#ffe9b0` at 0.2, from the top of the skin down to a hem 0.15 r above the
  centre, 1.3 u of light along the hem with a white heart: no foe's spell
  can find the face under it. Spell Breaker wears it for the duration; Spell
  Shield shows it only while the cast bar runs. The seal sits under it.
- **The release.** The Monk's own enchantments spent: their marks thin while
  the status board's leaving motes rise off them, four a mark, no higher than
  r+6, and the heal that follows is the bloom with no pour by the worn
  board's ladder, 4 u and a unit per 18 health, capped at 14 u. Nothing
  from the sky: the light came off the Monk's own body.
- **The toll.** Withdraw Hexes' recharge paid: short gold ticks, 2.6 u, 1.6
  u apart, over the hand slot where the mend board's banked hand sits, one
  per hex removed, 2 s each, fading as they are paid.
- **The gutter.** A failed spell: the cast glow goes out and five motes fall
  off the hand toward the feet, dimming. Withdraw Hexes under Divine Favor 4.
- **The quick.** Peace and Harmony worn: the seal with a thin gold hand
  running round it from the centre out to 0.3 r inside a faint 0.3 r halo, a
  clock that goes fast. What is still worn beside it is going nine tenths
  faster, and thins as the hand goes round.

## The twelve

**Divine Spirit** (¼ s, 10 energy, 60 s; 11.4 s at 12, Monk spells cost 5
less). Cast on the Monk's own body, the glow on the raised hand with no target
to lean toward. Worn: the vow, with the favor's drop onto the Monk's own brow
a beat after the cast, the Monk being an ally of its own and an enchantment a
spell, +38. The beat is the pay: as an Orison's cast begins the vow flares and
three motes run from the seal to the casting hand. Nothing on the wire carries
this; the client draws it from a Monk spell's cast by a bearer of the vow. The
end is the clock: the fillet and the seal thin, the motes leave upward, the
ring goes, and the next spell costs its whole price.

**Blessed Aura** (2 s, 10 energy, 2 s; maintained, Monk enchantments last
1.3x at 12). The only maintained vow: worn with the status board's upkeep mote
circling the ring, the favor's drop on the brow, no clock. The beat is a Monk
enchantment landing on an ally, here a 50% guard, and lasting 1.3x; the vow
flares on the Monk as the cast lands and nothing on the ally is drawn
differently, the favor's drop there being the guard's own. A longer life is
read on the clock, not on the body. The end is dropped, stripped or lost:
`upkeep-lost` names it when the Monk cannot pay, and the parked mote goes with
the fillet; the guard already cast keeps its lengthened time.

**Holy Haste** (1 s, 5 energy, 10 s; 48 s at 12, Healing Prayers cast in
half the time, ends when the Monk casts an enchantment). Worn: the haste vow,
the fillet with two ticks slanting back off it, the favor's drop. The beat is
a Healing Prayers cast with the bar running twice as fast and the haste vow
flaring for the length of it, the ticks stretching with the flare. The end is
the Monk casting an enchantment, here a lamp onto an ally: the vow ends as it
lands, the ticks and the fillet thin, the motes leave.

**Scribe's Insight** (elite; ¼ s, 5 energy, 20 s; 30 s at 12, 3 Energy for
every signet). The plain vow, the same fillet and seal as Divine Spirit's;
the two are told apart by when they pay. The beat is a signet landing, here
Signet of Devotion's 100 on an ally, and the Monk gaining 3: three motes from
the seal to the hand, the vow flaring, +3 in the mote gold at the hand. No
favor on the ally: a signet is not a spell. The case is Blessed Signet under
Scribe's Insight, the gather and the pay ending at the same hand, +9 in one
event.

**Blessed Signet** (2 s, no energy, 10 s; 3 Energy per maintained
enchantment, 19.8 at most at 12). Cast on the Monk's own body with three
allies wearing maintained enchantments, each with its parked ring mote: those
are what it counts. Nothing is worn before or after and no favor comes: a
signet. The land is the gather, a thread from each parked mote back to the
Monk's hand, five motes each, one `energy-gain`, one number; the allies keep
what they wear. With nothing maintained the signet counts nothing and nothing
is drawn but the cast; the body says so by staying plain.

**Spell Shield** (1 s, 10 energy, 30 s; 17 s at 12, untargetable by foe
spells while casting, every skill disabled 4.8 s at the end). Worn idle: the
seal alone, the favor's drop, the ring; the brow is lit but the veil is not
up, and between casts a foe's spell finds the Monk as ever. The beat: while
the Monk's cast bar runs the veil is up, and a foe's spell cannot take the
Monk as its target, refused at activation, nothing arriving, nothing drawn.
The end is the seal thinning and then the price: the mend board's banked
hand on the weapon hand, the dark disc with the gold rim thinning over 4.8 s.

**Spell Breaker** (elite; 1 s, 15 energy, 45 s; 14.6 s at 12 on an ally,
untargetable by foe spells). Worn: the veil up with the seal under it, the
favor's drop, the ring. A veil on a body that is not casting is Spell
Breaker's and only Spell Breaker's. The beat is a foe casting at the veiled
ally and failing to: refused at targeting before any cast bar, no float, no
flash on the veil; the whole read is the veil standing. The end is the veil
thinning and the seal going with the motes. An attack is not a spell: a foe's
sword, arrow and the hexes already worn do their work through the whole
duration.

**Contemplation of Purity** (¼ s, 5 energy, 10 s; a skill: lose all
enchantments, 64 health, one hex and one condition per enchantment lost at
12). Cast on the Monk's own body in trouble: a lamp and a vow, two hex panes,
two smudges, half health. The strip is the release: both marks thin while
eight motes rise off them, the ring goes, the hexes and smudges unmoved. The
land is 128, the bloom with no pour at 11.1 u, the settle, and the cleanse
board's pane lift on the right shoulder and the palm's wipe on the left, two
each. No favor: a skill is not a spell. With nothing worn to lose it strips,
heals and cleans nothing, and the body does not change.

**Release Enchantments** (¼ s, 5 energy, 5 s; a spell: lose all
enchantments, every party member healed 29 per Monk enchantment lost at 12).
The same strip as Contemplation's, then the favor's drop: Release is a spell
on an ally, the Monk, so 38 falls onto the brow as the marks leave it, and
that drop is the two told apart. The land is the party board's fan from a
point over the Monk's head to each chest, however far, the bloom with no pour
at 7.2 u on each for 58, the Monk's own bloom with the favor's flash at the
brow. With one enchantment lost the blooms are 5.6 u for 29 and the favor's
38 is the bigger heal: on a thin Release the brow outshines the chest. The
amount is in the bloom, never in the band.

**Withdraw Hexes** (elite; 1 s, 5 energy, 5 s; every hex off an ally and
every ally adjacent, the recharge 2 s longer per hex, half the casts fail
under Divine Favor 5). The target ally wears three hexes and a neighbour one;
the glow leans toward the target only. The land is four panes lifting softly
off two right shoulders, the favor's drop on the target alone, and the toll
on the Monk: four gold ticks over the hand slot, one per hex, fading as the
longer recharge is paid. The case is the gutter at low rank: `spell-failed`,
the cast glow out and five motes falling off the hand, the panes staying, no
favor, no toll, the energy spent and the recharge as written.

**Deny Hexes** (1 s, 5 energy, 12 s; one hex, and one more per recharging
Divine Favor skill of the Monk's, Deny Hexes itself among them). The count is
the Monk's bar's, read before either removal, so a bar with Deny Hexes alone
recharging takes two: two panes lift and the third stays on the shoulder,
still, under the violet arc, the favor's drop on the brow. What is left reads
next to what went, as on the cleanse board. A Monk with Divine Healing and
Spell Shield also recharging takes four: all three panes lift, the arc goes,
the same shape, the count read nowhere on the body.

**Peace and Harmony** (elite; ¼ s, 5 energy, 15 s; 3.2 conditions or hexes
off at 12, then 2.6 s of conditions and hexes expiring nine tenths faster,
the Monk's Smiting Prayers disabled 20 s). The ally wears two hexes and three
conditions. The land is three going in the order worn: both panes lift, one
smudge wipes under the palm's stroke, two stay, the favor's drop on the brow.
Worn: the quick, the seal with its running hand, the two smudges left thinning
as the hand goes round, the ring under for two and a half seconds. The price
is on the Monk: the banked hand on the weapon hand, the longest it ever holds.

## Apart from each other

Row 14 at 1.9x. The three brow marks: the eye's lid is an arc capping the
seal at 0.22 r, 200° to 340°; the fillet is a circlet through the seal
reaching the temples, 0.62 r each side and dipping at the ends; the quick's
hand is one radial stroke to 0.3 r. Cap, band, hand. The veil against the
guard at 2.4x on one body: the guard is a line on the top rim outside the
skin, the veil a fill inside the rim with a hem, a cap rather than a line,
and it covers the seal rather than sitting beside it. The two Energy threads:
the vow's pay inside one body, seal to hand, three motes on a 2.5 u bow; the
gather between bodies, from a parked ring mote to the Monk's hand, five motes
on a 6 u bow. Both end at the hand. The 4v4 at game zoom: a Monk paying its
vow as a spell begins, an ally veiled, one with two panes lifting under the
favor's flash, one wearing the quick, a foe Monk's glow aimed at the veiled
ally with nowhere to land. At r 14 px the fillet is a 17 px band, the veil's
hem a 1.3 px line across 26 px, the quick's hand a 4 px stroke: lit band,
lit cap, lit point, and the brow reads lit or not.

Against board A: a boon's rays go down to the shoulders from the seal; the
fillet goes sideways to the temples. The eye's lid is above the seal; the
fillet runs through it. The favor's falling point crosses the ring from
above; the pay's motes never leave the skin.

## Floors

Row 13: a Monk paying its vow mid-cast with a toll at the hand, a veiled ally,
a hex lift with the favor landing, the quick over fading smudges, on the
heavenly ground, snow, wet sand and the Training Ground grass. The heavenly
ground is the hard case: the vow, the veil and the quick sit on the dark body
and carry, the veil's cap being a fill on the skin and not the floor; the
pay's motes cross skin only; the toll's ticks are the one gold on the pale
and their white hearts do it. On snow nothing touches the floor but the panes
lifting past the rim and the favor's falling point, both board A's problems,
both solved by a white heart; the veil's hem is read against the body's dark.
On wet sand the fillet, the widest pale line on these boards at 1.4 u, sits on
skin and never leaves it, so the sand never meets it. On the grass everything
carries; the one thing to check is the veil's hem against the brass ring on
an enchanted body, and the hem stops 0.06 r inside the skin, 1 u clear of the
ring at 1.4x.

## Reduced motion

Still frames. The vow stands at full flare with its three motes parked at the
hand, one frame; the gather's motes stand at the hand too. The panes stand
half lifted, the favor's flash at the brow at its fullest. The quick's hand
stands at twelve and does not run; the smudges beside it stand at half. The
veil comes and goes in a step with the cast bar; the release's motes stand at
r+6 over the thinned marks with the bloom at full. The toll's ticks stand and
go in a step; the gutter is the glow out and the motes at the feet. Nothing
moves, everything is said.

## For the renderer

- **The vows are self-enchantments and the favor rides along.** `divine-spirit`,
  `blessed-aura`, `holy-haste`, `scribes-insight` and `spell-shield` are
  `target: "self"` enchantments; `isSpell` (`skills/types.ts`) counts
  `enchantment` as a spell, so `resolveSkillEffects` applies
  `divineFavorHeal` to the Monk as `targets[0]`: a second `heal` on the Monk
  under the vow's skillId, the favor's drop onto its own brow. Contemplation
  of Purity is `type: "skill"` and Blessed Signet a `signet`: no favor.
- **Divine Spirit's pay has no event.** `ownSkillModifiers` with
  `energyDiscount: 5` on Monk spells (`statuses/monk.ts`) cuts the cost
  before it is paid; nothing is pushed. The pay is the client's join: a
  `skill-used` for a Monk spell by a body wearing `divine-spirit` in the
  status view flares the vow and runs the thread. Blessed Aura's
  `durationMultiplier` is the same kind of silence: nothing to draw on the
  ally, the flare on the Monk from the cast of a Monk enchantment by a
  bearer.
- **Holy Haste ends on its own trigger.** `on: "bearer-uses-skill"` with
  `usedSkill: { type: "enchantment" }` and `endsWhenTriggered: true`: the
  status ends in the tick the enchantment is used, a `status-expired` on the
  Monk. The `activationMultiplier: 0.5` is in the cast bar's length, nothing
  more.
- **Scribe's Insight and Blessed Signet are `energy-gain` events.** Scribe's
  trigger `on: "bearer-uses-skill"`, `usedSkill: { type: "signet" }`,
  `energy-gain` of 3 under `monk.scribes-insight`. Blessed Signet's catalog
  entry is one `energy-gain` with a `per` count of `maintained-enchantments`,
  3 each, capped by the attribute: one event, one amount. The client draws
  the pay from the first and the gather from the second, each thread to an
  ally wearing an enchantment the Monk maintains, which the status view
  already knows for the upkeep mote.
- **Untargetable has no event on the veiled body.** `untargetableByFoeSpells`
  on `spell-breaker` and `spell-shield` (the latter with `whileCasting: true`)
  makes `activation.ts` reject the foe's cast with
  `invalid-target-untargetable` before any cast bar or effect. Nothing
  reaches the veiled body; the veil is drawn from the status view alone, and
  for Spell Shield gated on the bearer's own cast bar being live.
- **Spell Shield's end and Peace and Harmony's price are `skill-disabled`.**
  `disable-own-skills` (`which: "all"`, 4.8 s at 12, on `spell-shield`'s
  `on: "ends"` trigger; Smiting Prayers for 20 s in Peace and Harmony's
  effects) goes through `disableOwnSkills`, one `skill-disabled` per skill
  with `targetId` the Monk. The banked hand is drawn on the first and held
  for the longest `seconds` among them, the mend board's rule.
- **The releases are `status-removed` then `heal`.** `remove-status` with
  `category: "enchantment"`, `count: "all"`, `from: "caster"`: one
  `status-removed` per enchantment on the Monk, then Contemplation's one
  `heal` of the whole, then its hex and condition removals one per
  enchantment lost; Release's `heal` to the caster and the `splash` over the
  `party` with `RELEASE_ENCHANTMENTS_HEAL` per body. The bloom with no pour
  is drawn on each `heal`; the release's motes on the `status-removed`
  burst whose statuses are all enchantments on the caster of the message.
- **Withdraw Hexes' toll and gutter.** `lengthen-recharge` with
  `perRemoved: "hex"` pushes one `recharge-lengthened` on the Monk with
  `skillId` and the summed `seconds`; the tick count is `seconds / 2`.
  `failChanceUnless` rank 5 fails the cast with `spell-failed` on the Monk,
  no effects run. The adjacent allies' removals are the `splash` with
  `AREA_ADJACENT`, which is a radius.
- **Deny Hexes' count is the Monk's bar.** Two `remove-status` effects, the
  second with `perCount: { kind: "recharging-skills", attributeId:
"monk.divine-favor" }`; nothing on the wire says how many were counted,
  only how many `status-removed` arrive. Draw the lift per event.
- **Peace and Harmony's quick.** `conditionsExpireFaster: 0.9` and
  `hexesExpireFaster: 0.9` on the status, 2.6 s at 12; the remaining marks'
  own `status-expired` events arrive sooner, and that is all the wire shows.
  The hand's turn is the status's own remaining time.
- **Sizes.** Fillet 0.62 r each side of the brow at (0, −0.64 r), dipping
  0.22 r at the ends, 1.4 u; haste ticks 2.2 u at ±0.2 r; veil inside 0.94 r
  with the hem 0.15 r above the centre, 1.3 u; pay three motes, bow 2.5 u;
  gather five motes per ally, bow 6 u; release four motes per mark, no higher
  than r+6; toll ticks 2.6 u, 1.6 u apart, over the hand slot at (0.82 r,
  0.1 r); quick's hand to 0.3 r. Palette: core `#fffaf0` (hearts), light
  `#ffe9b0` (fillet, veil, seal), gold `#e8c060` (the toll's ticks, the
  quick's hand), glow `#f0d890` (halos), mote `#ffd978` (the pay, the gather,
  the gutter, Energy's numbers), no edge anywhere.

## Out of scope

Board A's marks, the renderer's enchantment ring and upkeep mote themselves,
the mend board's banked hand, the cleanse board's pane lift and wipe, the
party board's fan, the healing ladder's numbers, mechanics.
