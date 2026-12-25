# Holy: the avatars: signature study (Dervish, Mysticism board F)

Part of [#5273](https://github.com/Enteee/VibeWars/issues/5273), the
epic on signature skill visuals by element family, under
[ADR-0070](../adr/0070-signature-skill-visuals.md). Mysticism is the
Holy family (Q352, the operator, 2026-12-25). This is the second Holy
board on a Dervish, after E's zeals (`5273-holy-zeal-study.md`): the
five avatars, which are forms and not enchantments, and the four
guards, which are. It says what tells the five gods apart on our 2.5D
body with the renderer's generic form cue kept, what the change and the
return are, what each god answers with when a Dervish enchantment ends
on her, and where a vow, an aura and two interventions sit on a body
E has already filled. Row 0 is the god on the body; rows 1 to 5 one
god each (the change, worn at 3.4x, the answer, the same at game zoom);
row 6 the return; row 7 the one second three looks share; rows 8 to 11
the four guards; rows 12 and 13 the stack, what reads apart and the
load; rows 14 and 15 four floors.

![Holy avatar study](5273-holy-avatar-study.png)

`node scripts/assets/5273-holy-avatar-study.mjs` regenerates the board.
1.4 px per unit, bodies of radius 14 (`ACTOR_RADIUS`), formed bodies
18.9, close-ups 3.4x, game zoom 1 px per unit with bars. Every mark is
`scripts/assets/holy-avatar-vocab.mjs`, stacked on E's
`holy-zeal-vocab.mjs` (the wash, the slots, the four pieces, the flash,
the end going out upward, the motes, the bloom; under it
`holy-worn-vocab.mjs`, `holy-status-vocab.mjs`, `holy-study-vocab.mjs`
and the scythe's grains through `steel-release-vocab.mjs` over
`steel-scythe-vocab.mjs`), on `holy-vow-vocab.mjs` for the veil and on
`holy-guard-vocab.mjs` for the arc the veil is read beside. The one
change to E's vocabulary is additive: it now exports `seat`, the dark
carried under a piece, and E's board re-renders unchanged. Earth's crust
in row 12 is `earth-status-vocab.mjs`'s, standing in for board C's Dust
Cloak. Nothing is copied.

## Family language, on a Dervish

E said what Holy is when a Dervish wears it: the wash, light with no
outline round the body, r-3.5 to r, `#ffe9b0` fading inward, 0.36 at
the rim, under the brass ring and the crust, clear of every Monk place
(the heart side, the hex slot, the brow, the top rim, the shoulders,
the front of the feet, the weapon hand); on it, in nine slots on the
lower half of the rim, a soft gold tell of four pieces, the tongue
(harm out), the bead (energy back), the bar (health back), the hollow
(a removal). Soft is help, edged is harm. Holy's ray is a judgement
that lands on a target's feet, 3.5 u wide; its ring is one thin line of
light over the warm edge, gone in 0.3 s; its motes are 1 u and mean
energy. F changes none of it and adds two things.

**A form is the god standing in her.** The renderer already says so
(#3229): the body at `FORM_SCALE` 1.35, the cape toned to ash, a cold
aura under the disc. F keeps all three and puts the god on top:

- **The god's ash, a tint.** The cape is the one piece of the body a
  form already changes, and the ash it is toned to becomes the god's:
  Melandru's moss `#6e7a5e`, Dwayna's dove `#b4b9bf`, Balthazar's ember
  `#8a625a`, Grenth's bone `#4a4b52`, Lyssa's violet `#86728f`. None
  has a team colour's saturation. But the renderer mixes the ash
  `ASH_SHARE` 0.7 into the cape the player picked (`towardsAsh`,
  `body-painter.ts:288`), and the 0.3 that stays is bigger than the
  lean between two ashes: Melandru over a crimson cape `#c03030` comes
  out `#876450`, beside Balthazar's pure ember `#8a625a`; over the
  friend's blue `#2f6fa8` the five are `#5b7774`, `#8ca3b8`,
  `#6f6671`, `#42566c`, `#6c7197`. So the ash is a tint that leans
  the god's way on a cape the player knows, kept because it costs
  nothing, and never the tell: the sign is. The share stays 0.7,
  because the owner must still read their cape as theirs.
- **The god's sign.** A 6 u Holy-gold glyph (`#e8c060`, white `#fffaf0`
  when it flares), worn twice, in the cold aura at her right and left on
  the body's centre line, r+3 to r+9 outside the rim, fixed in view
  coordinates, in a soft seat of the body's dark so it carries on pale
  floors. Melandru's leaf, Dwayna's wing, Balthazar's sword, Grenth's
  skull, Lyssa's twins. Soft: a form helps her; it is the answer that
  strikes. Holy's gold and not elite gold: the sign stands on the cold
  aura, not on the body's dark, and every form is an elite by its size.
  The sign flares white for 0.4 s when the god answers; it goes out
  upward when the god leaves.

**The cold aura stays cold.** `FORM_AURA_COLOUR` `#c8def2` does not
change: it is the one cue every form shares, as the brass ring is every
enchantment's, and a hue there would be the foe's red for Balthazar,
the friend's blue for Dwayna and the hex's violet for Lyssa. The god is
only ever in the sign, and as a tint in the ash, never in the light.

**A guard is a Mysticism enchantment** and lays E's wash, and E's nine
slots are full. The four guards take a place of their own: three of
them a **knot on the brass ring** at r+3.25, where the Monk's upkeep
mote parks (`holy-status-vocab.mjs:553`), below the sprite in play,
outside E's slots and under the Monk's places: the bar (Faithful
Intervention, health that will come back, held), the bar with a white
heart (Watchful Intervention, the same held for another), the post (a
bar standing: Intimidating Aura, health standing higher). The fourth,
Vow of Silence, wears the Monk's veil (`5273-holy-vow-study.md`, § Family
language, "The veil"): no spell finds the face under it, which is
exactly what the vow does; its hem is elite gold.

The palette is the Holy family's plus the five ashes, which the
renderer mixes into the cape: light `#ffe9b0`, gold `#e8c060`, elite gold
`#d4a72c`, core `#fffaf0`, mote `#ffd978`, the warm edge `#a87a2a` on
the rings only. The aura's `#c8def2`, the brass `#e8c27a`, the halo's
violet and the condition cues are the renderer's.

## Beside boards

- **E, the zeals.** F's gods answer E's ends: every avatar's trigger is
  `bearer-loses-enchantment`, so a god speaks the second a zeal's light
  goes out. E's end beat is kept on the body; the god's answer is at
  the sides and beyond the aura (Decision 3). F takes E's wash for the
  four guards, E's bar for the three knots, E's cure for Melandru, E's
  bloom for Dwayna and the two interventions, E's motes for Lyssa, E's
  end going out upward for everything that ends.
- **B, the releases.** A B scythe spending a zeal on an avatar is B's
  grains, then E's payoff, then the god's answer: three messages in one
  tick, row 7. No scythe spends a form.
- **A, the scythes.** The god's damage type on the steel: none drawn.
  A's Decision 2 (`5273-steel-scythes-study.md:170`) cut the damage-type
  tint because the type is on no event; F follows it. The god on the
  body says what her steel deals.
- **C, Earth's dust.** C's `releasedBy` is read by the four guards'
  ends under B's ring, as E's. C's crust sits inside the rim with E's
  tells; the knots are outside it.
- **The Monk's vow board.** Vow of Silence borrows Spell Breaker's veil:
  two elites, never on one body, one meaning. The Monk's hands, lamp
  and brow are untouched; a D/Mo wears them scaled with the body (row
  12).
- **The Monk's guard board.** The guard arc on the top rim at r+1
  (`5273-holy-guard-study.md:33`) is a block; nothing on F is a block,
  and nothing on F touches the top rim.
- **#3229 and `3191-skill-visuals.md`.** The generic form cue (`:22`),
  "nothing covers a body, a health bar or a hazard" (`:38`), the hex
  halo scaling 1.35x on a form (`:40`), Avatar of Grenth's reduced-motion
  row (`:75`: "aura breath stops; the changed body stays"). F keeps all
  of it and names the two constants it asks to change (§ For the
  renderer).

## The nine

`packages/game-core/src/skills/catalog/dervish.ts` (C:) and
`skills/statuses/dervish.ts` (S:), `origin/main` `53951fb8ff`, rank-12
values. All five avatars: elite, 5 energy, 2 s, 20 s recharge, 45 s
`disabledAfterUseSeconds`, 74 s worn. The catalog's `type` is `"form"`;
the status category is `"form"`; `body-rings.ts:36` sets `formed` from
it.

| id (C:)                         | worn (S:)                                                                                  | what fires, and how it reaches the client                                                                                                                           | the art                                                                                    |
| ------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `avatar-of-melandru` (:881)     | +100 max Health, +30 armor vs elemental, earth attacks (S:394)                             | `bearer-loses-enchantment` → `remove-status` condition x2 on her: her own hit's `removedIds`                                                                        | moss ash, two leaves; the answer: leaves flare, a smudge burns off her shoulder each       |
| `avatar-of-dwayna` (:909)       | holy attacks (S:412)                                                                       | `bearer-uses-skill` (Dervish attack skill) → 1 hex removed on her; `bearer-loses-enchantment` → `heal` 41 on her: `healed`, `healedFor`                             | dove ash, two wings; the answer: wings flare, the bloom 6.3 u; the strip: hexLift          |
| `avatar-of-balthazar` (:937)    | +20 armor vs physical, adrenaline 25% faster, holy attacks (S:442)                         | `bearer-loses-enchantment` → splash `nearby` Burning 3 s: each foe hit's `applied`                                                                                  | ember ash, two swords; the answer: swords flare, the ring from the aura's edge to 81 u     |
| `avatar-of-grenth` (:966)       | dark scythe attacks, immune to Disease, scythe hits steal 10 (S:469)                       | each scythe hit: `life-stolen` inside the swing's message (the foe's `damage`, her `healed`); `bearer-loses-enchantment` → splash `adjacent` Disease 3 s: `applied` | bone ash, two skulls; the answer: skulls flare, the ring to 40 u; the steal: floats        |
| `avatar-of-lyssa` (:995)        | Dervish enchantments recharge 50% faster, chaos attacks (S:514)                            | `bearer-loses-enchantment` → splash `nearby` `energy-steal` 1: each foe hit's `energyLost` (`combat-feedback.ts:412`), her `energy` flag (`:446`)                   | violet ash, two twins; the answer: twins flare, the ring to 81 u, three motes a sign       |
| `vow-of-silence` (:2194)        | elite enchantment, 5e / 0.25 s / 10 s; 9 s: untargetable by spells, no spells (S:850)      | nothing: a spell at her, or hers, is refused at `activation.ts:405-413` before any event                                                                            | the wash and the veil, hem elite gold; the end: the veil lifts                             |
| `intimidating-aura` (:2143)     | 10e / 0.75 s / 20 s; 60 s: +88 max Health, 8.2 less from weaker foes (S:817)               | nothing: the bar's length and smaller floats                                                                                                                        | the wash and the post on the ring at the bottom; the end: out upward                       |
| `faithful-intervention` (:1963) | 5e / 2 s / 20 s; no duration: ends under half Health, any end heals 126 at rank 12 (S:724) | `status-removed` under this id, then `healed` on her own hit with `healedFor`                                                                                       | the wash and the bar on the ring at 67.5°; the end: the bar up, the bloom 11.0 u           |
| `watchful-intervention` (:1943) | 10e / 1 s / 15 s, `single-ally`; 60 s on the ally: ends under a quarter, heals 170 (S:702) | `status-removed` on the ally + `healed` on the ally's hit, the Dervish as source                                                                                    | on the ally: the wash and the hearted bar at 112.5°; the end: the bar up, the bloom 13.4 u |

What is true of a form and of nothing else: no B scythe spends it, no
strip ends it; its 74 s or her death do (`#endForm`,
`match/simulation.ts:6923`, cancels her action and stops her input when
her last form ends). Its 45 s disabled is the bar's. Every god's answer
is a message of its own under the avatar's id, the Dervish as source
(`#logFired`, `:7081`), fired on the same tick as B's spend ring and
E's end payoff.

## The Mysticism board plan

Confirmed as E wrote it: 27 = 9 + 9 + 9 by `attributeId` and kind.

- **E, the zeals (9)**: shipped (#5986).
- **F, the avatars and the guards (9)**, this board: Avatar of
  Melandru, Dwayna, Balthazar, Grenth, Lyssa; Vow of Silence,
  Intimidating Aura, Faithful Intervention, Watchful Intervention.
  Confirmed; nothing moved. E called the four "the vigils"; F calls them
  the guards, because two of them watch over nothing but her size and
  her silence.
- **G, the steel, the touches and the stances (9)**: Mystic Sweep,
  Banishing Strike, Aura Slicer, Rending Touch, Imbue Health, Heart of
  Fury, Pious Haste, Pious Fury, Extend Enchantments.
- **No attribute (1)**: Enchanted Haste, with the last Dervish board.

What G takes from F: nothing new on the body. G's three enchantments
(Heart of Fury, Pious Haste, Extend Enchantments) are Mysticism
enchantments and lay E's wash; E's nine slots are full, and F's answer
for the overflow is the ring (the knots at r+3.25). G may put its three
on the ring too, at 45°, 135° and the two remaining 22.5° steps between
F's knots, or decide a place of its own; F only asks that a knot stays a
piece of E's grammar (a bar is health, a bead energy, a tongue harm, a
hollow a removal) and that no two knots that can share a body share an
angle.

## Decisions on the open points

1. **The god on the body: the ash and the sign; the aura kept.** Three
   candidates were weighed. _The aura taking the god's colour_: the
   biggest surface and the fastest read, and wrong for three gods of
   five: Balthazar's red is the foe's `#ff7b72`, Dwayna's blue the
   friend's `#59c2ff`, Lyssa's violet the hex halo's `#a77bff`; at the
   aura's 0.12 and 0.18 a hue barely registers on a dark floor and
   would have to be raised, which makes a team read worse; and the aura
   is the one thing every form shares, as the brass ring is every
   enchantment's. Kept cold and unchanged. _A crest over the cape's
   emblem slot_: on the cape's back, visible on some facings and not
   others, and a cape at rest is folded under the disc
   (`body-painter.ts:162`); not a mark a player can count on. Not
   taken; but the cape's tone, which shows on every facing to some
   degree and which #3229 already changes, is taken as a tint: **the god's ash**,
   five for one, `ASH_SHARE` 0.7 kept, 0.3 of the player's cape under
   it (§ Family language: a lean, never the tell). _E's wash in the god's
   tone_: the wash says "a Mysticism enchantment worn", and a form is
   none; and Holy's light has one colour. Not taken. **The sign**: a 6 u
   gold glyph worn twice at her sides in the aura, r+3 to r+9, because
   that is the one place on a formed body that is free of everything
   and visible on every facing: inside the rim is E's and the Monk's;
   the crown and the whole upper half are under the sprite in play;
   the top rim is the guard's and the bar's; the bottom is the ring's,
   the band's and the dust's; the sides at the centre line are nobody's,
   and the scythe's haft covers one side only, so the glyph is worn on
   both. The seat under it is E's device (the body's dark carried under
   a piece), lighter here at 0.55, because the sign stands on the aura
   and not on the body. **Which god by what**: at a glance the body's
   size (a form) and the pair of gold points (a god); at a zoom the
   glyph; the cape's tint only confirms what the sign said. Dwayna and
   Balthazar both deal holy: wing against sword, a heal on her against Burning on
   the foes. What GW1 gives: the Form page says the forms "change the
   appearance of the user" and fix an animation set per god; no page
   describes a look in words. Grenth's page: a man's body with a beast's
   skull, and a skull in the chest of the one unique model the form has
   (M.O.X.), with the Kekai Kotaki concept; Lyssa's: twin figures in a
   dance; Dwayna's: feathered wings; Balthazar's: the greatsword;
   Melandru's: a dryad growing from a plant. The five signs are those.
2. **The transformation and the return.** The change: a 2 s cast under
   the renderer's cast bar; at the release Holy's ray lands on HER feet
   (3.5 u, `judge`, as every judgement: the god comes down on her), no
   ring, because nothing goes out at the change; the body is grown at
   once (`FORM_SCALE` applies at the frame; F asks no tween: the ray
   covers the instant), the cape falls to the god's ash, the aura comes
   in, and the signs light from 0.6 of a 0.3 s arrival, as E's tell. The
   45 s disabled is the bar's and nothing on the body: confirmed. The
   return: 0.6 s from the last worn frame (`OnBodyEnd`), the signs go
   out upward, rising a quarter radius and fading, no motes, no ring: a
   form's end pays nothing and strikes nobody. The aura dims with them;
   the body drops back and the cape returns on the next frame (the
   snapshot's). `#endForm` cancels her action and stops her input the
   same tick: the cast bar empties, and that empty bar is the
   renderer's; the signs leaving upward alone say "the god left" rather
   than "she died". Her death ends the form with her: the fallen pose,
   no aura, no sign, no rise; a corpse has no upward light. A form that
   ends is never a spend: `releasedBy` never applies, the end plays
   on every end but her death.
3. **The god's answers.** Each fires on `bearer-loses-enchantment`, a
   message of its own under the avatar's id. On every answer the signs
   flare white for 0.4 s (E's engine flare, on the sign). Then: Melandru,
   Holy's removal beat once per `status-removed` on her, the smudge
   burning off her shoulder (E's cure, `smudgeLift` with `burn`), nothing
   with no condition on her. Dwayna, the Monk's answer bloom on her
   chest, 4 u and a unit per 18: 6.3 u for 41 (`healedFor` is on the
   wire). Dwayna's strip per attack skill: `hexLift` off her, the hex's
   halo gone the same frame, in its own message under this id. Balthazar
   and Grenth, the light leaving her: Holy's ring from the aura's edge
   (r+7) out to the reach, 81 u or 40 u, in 0.3 s, no ray; the foes'
   Burning and Disease are the conditions' own looks and cues; nothing
   with no foe in reach (no hit, as E's end ring). Lyssa, the same ring
   to 81 u and three motes rising off each sign (energy back, E's rule,
   whatever the amount); the foes' loss is the renderer's float. **Apart
   from E's flash lights in the same second**: Heart of Holy Flame's end
   ring runs from the rim and Balthazar's from the aura's edge, 7 u
   further out; at 81 u in 0.3 s they read as one ring, and that is
   right, they say one thing (Burning went out nearby); what says the
   god answered is the flared signs, and the foes' cues say Burning
   either way. **The order** in one tick (row 7): B's grains off the rim
   (the spend message), E's motes and bloom on the body (the zeal's
   message), the god's flare at the sides and ring outside the aura
   (the avatar's message). The art never staggers them; three places
   keep three beats apart. A foe's strip of a zeal on an avatar: the
   plain end beat, no grains, and the god answers all the same
   (`bearer-loses-enchantment` does not ask who ended it): a strip on an
   avatar is a ring. **Declines through `takes`**: every message under
   an avatar's id that carries neither `casterApplied` with the form's
   id, nor a hit on her with `removedIds`, nor `healed` on her, nor a
   hit with `applied`, nor `energy`; her own `marked` hit from the cast
   counts for none of these.
4. **The god's damage on the steel: none drawn.** `ImpactHit`
   (`skill-signatures.ts:300-335`) carries `damage`, `burned`, `healed`,
   `healedFor`, `removed*`, `healthLost`, `energyLost`, `energyGained`
   and no damage type; the `damage` event (`skills/effects.ts:123`) has
   none either. A's Decision 2 cut the tint for this reason; F does not
   ask for the field (§ Gaps names the card). A/B's swing and landing
   are unchanged under every god; the god on the body says what her
   steel deals. Grenth's steal: `life-stolen` is the foe's damage and
   her heal another event, both inside the swing's message under the
   attack's id (`combat-feedback.ts:397`); the floats carry it, the reap
   is A's, and the skull does not flare on it, because the hit is
   another skill's message and heals in an attack's message are the
   floats' (B's Decision 8).
5. **The guards.** _Vow of Silence_: the wash (a Mysticism enchantment)
   and the Monk's veil, the pale cap at 0.2 inside 0.94 r from the top
   of the skin to a hem 0.15 r above the centre, the hem in elite gold
   `#d4a72c` (an elite; no other elite stacks with it). Nothing in a
   slot: a vow says nothing of harm, energy, health or removal. The
   refusal draws nothing: `activation.ts:405-413` refuses before any
   event, there is no message, and the veil worn is the whole message to
   the Monk about to waste a cast and to her about her own spells. The
   end at 9 s: the veil lifts off the top of the skin and the wash goes
   out upward. In play the sprite covers the cap and the hem's middle;
   the hem's ends show beside it, as the Monk's do. _Intimidating Aura_:
   the wash and the post, a 3 u bar standing on the ring at the bottom
   (90°), told from a lying bar by direction at any zoom; +88 max
   Health is the bar's length, 8 less from weaker foes the float. Silent
   for 60 s; the end goes out upward with no payoff. _Faithful
   Intervention_: the wash and the bar lying on the ring at 67.5°, right
   of the bottom; no duration, `endsAt` null, nothing counts down. It
   ends under half Health or on any end at all, and every end heals
   126 at rank 12: the bar goes out upward (`OnBodyEnd`) and the bloom
   opens on her chest, 4 + 126/18 = 11.0 u. A B scythe's spend:
   grains, the bar's own end declining on `releasedBy`, the bloom all
   the same. A foe's strip: no grains, the bar up, the bloom: a strip of
   it heals her and the art shows it. _Watchful Intervention_: on the
   ally's body (`ownStatusesOf`, `skill-signatures.ts:888`; the ally's
   frame carries the `statusId`), the wash and the hearted bar at 112.5°,
   left of the bottom, the lamp's white heart for help given to another;
   the end under a quarter heals 170, the bloom 13.4 u on the ally's
   chest; nothing travels from her to them. **Who shares a look**: Vow of
   Silence and Spell Breaker share the veil and never share a body (two
   elites). Faithful and Watchful can share one body (she may cast it on
   herself, or on a Dervish wearing Faithful), so they differ twice, by
   the heart and by the side of the bottom. All four guards can stack on
   one Dervish, so all four differ: a veil, a post, a bar, a hearted bar,
   and none shares an angle.
6. **Reads apart and the stack.** Rows 12 and 13 (§ Reads apart, § The
   stack).
7. **Floors and load.** Rows 13 to 15 (§ Floors, § Reduced motion). An
   8v8 with four avatars up costs what #3229 already draws plus two
   static glyphs per avatar; an answer is one ring for 0.3 s and one
   flare for 0.4 s; four forms each losing an enchantment every 5 s is
   48 rings a minute across the field, 0.3 s each: a ring on screen for
   14 s of every 60, under one at a time on average.

## Reads apart

- **A form from an enchantment**: the body's size and the cold aura
  against the brass ring; a form has no ring of its own, no wash, no
  tell.
- **One god from another**: the sign's glyph (leaf, wing, sword, skull,
  twins); the cape's tint only confirms it, and never a hue in the
  light. Two gods never
  share a body (one elite per bar).
- **The change from the answer from the end**: a ray on her means she
  changed; a ring from the aura's edge with flared signs means the god
  answered; signs rising with no ring means the god left.
- **The god's ring from E's end ring**: 7 u further out and beside
  flared signs; in one second they are one ring, rightly.
- **The god's ring from B's grains and C's dust**: a line of light that
  goes, against grains that leave the rim, against ochre that settles
  and stays.
- **The sign from the Monk's marks** (row 13): the lamp is a disc with a
  heart inside at the heart side; the upkeep mote is a mote with the
  warm edge on the ring, upper right; the brand is edged, outside, upper
  right; E's tell is inside, lower half; the sign is a glyph in the
  aura, outside, at the sides. Nothing of F is violet or edged.
- **A knot from a tell**: outside the rim on the brass ring against
  inside the rim on the slot ring; E's pieces, held rather than worn.
- **The post from the bar**: direction, at any zoom.
- **The veil from the wash**: a cap with a hem over the upper body
  against a rim lit from inside; the veil's hem is the one straight line
  of light on a Dervish.

## The stack

Row 12. An Avatar of Melandru wearing Pious Renewal and Mystic Vigor
(E's washes summed, the tells in their slots on the grown rim: the
slot ring follows the drawn radius; the board draws the pieces scaled
with it, in play they keep 2.6 u), board C's Dust Cloak (the crust
standing in, 0.6 r on the shoulders) and Faithful Intervention's bar on
the brass ring at the grown r+3.25. Inside the rim is E's and C's; the
ring is the guards'; the aura is the god's; nothing sits on anything.
Under a hex the halo scales with the body (1.35x) and floats above the
bar; the signs are on the centre line, outside the ring and under the
halo's reach. A D/Mo as Avatar of Lyssa with a Monk's lamp at the heart
side and a guard arc on the top rim: the Monk's places are the Monk's,
scaled with the body; the twins are in the aura and touch none of them.
The bar line and r+8 (#5883): the signs at r+3 to r+9 lie on the centre
line, below the r+8 line and outside the bar's column. Eight facings:
the signs are fixed in view coordinates like E's slots and the Monk's
places; the haft covers one side and the other shows.

## Floors

Rows 14 and 15. Grass, hall, snow, heavenly: the kit (an avatar
answering, a Dervish with the vow, an ally with two knots, a burning
foe) and an avatar at 3.4x on the ground a figure really has: no disc,
the shadow lower right, a stand-in sprite 0.9 r wide and 2 r tall over
the body. The signs at the sides and the knots below the ring are clear
of the sprite on every facing. What a pale floor takes: the aura
(`#c8def2` is nearly snow's tone and gone on cream), the veil's cap, the
wash off the sprite. What stays: the body's size, the toned cape (darker
than cream), the signs and the knots in their seats, the elite
hem, the rings' warm edge. Accepted as E accepted the wash: the aura is
a form's colour and never a god's only tell, and every god keeps its
seated signs.

## Reduced motion

The aura still and full (`formAuraBreath` returns 1 today; unchanged).
The signs laid whole at the change and dimming in place at the end with
no rise. The ray as the statuses board draws it still. The answer ring
at rest at its reach for 0.3 s, no run; the flare a still white core
for 0.4 s; the motes standing at the signs; the bloom open at full size;
the smudge lifted whole. The veil formed whole and fading in place; the
knots lit at once and dimming in place. Floats, cues, bars and the halo
are the renderer's and already still.

## For the renderer

All of F keys on what `origin/main` `53951fb8ff` already sends, but
`releasedBy` (C1's). Hooks and fields,
`apps/web/src/render/skill-signatures.ts`:

- **The five avatars are `onBody`**, keyed on the form's status id,
  each with an `end` (`OnBodyArt.end`, `:653`; `OnBodyEnd`, `:666-669`,
  0.6 s). The frame (`OnBodyFrame`, `:539`) gives `worn` (`:577`),
  `startedAt` (`:560`) for the arrival (0.3 s: the signs light from
  0.6), `radius` (`:549`, already `FORM_SCALE` times her own,
  `arena-snapshot.ts:192-195`) for the sign points at `radius` + 3 u to
  - 9 u on the centre line, `endsAt` (`:561`) unused (nothing counts
    down), `moving` and `facing` unused (the signs do not turn),
    `releasedBy` never set for a form (nothing spends one): the `end`
    always plays the signs going out upward. Two static glyphs in a seat
    and a glow per avatar; the flare is the same art redrawn with `flare`
    1 for 0.4 s on the answer's impact.
- **The generic form cue** stays the body painter's and the study asks
  two things of it. `FORM_AURA_COLOUR`, `FORM_AURA_STEPS`,
  `FORM_AURA_BREATH_SECONDS` (`body-painter.ts:235-244`) and
  `FORM_SCALE` (`arena-snapshot.ts:1045`): unchanged, with the reason in
  Decision 1. `ASH` (`body-painter.ts:274`, one `0x7a7672`): becomes an
  ash per god, `FORM_ASH[statusId]` or the like, `ASH_SHARE` 0.7 kept,
  so the result is a tint of the player's cape and no tell (Decision 1);
  `ashCape(look)` takes the god. The ash is chosen where `formed` is
  set (`body-rings.ts:36`), which walks the statuses and so has the
  id. The emblem frame stays off a form's cape (`arena-scene.ts:1123`).
- **The change is `impact`** under the avatar's skill id when
  `casterApplied` (`ImpactFrame`, `:394`) holds the form's status id:
  the ray at `casterFeet` (`:378`), 3.5 u, no ring. She is herself a
  `marked` hit of the cast (`combat-feedback.ts:433-435`); nothing is
  drawn per hit.
- **The answers are `impact`** under the avatar's skill id, each a
  message of its own fired by the worn trigger (`skills/triggers.ts`,
  logged by `#logFired`), never inside the swing's or the spell's
  message. Melandru: a hit on her whose `removedIds` holds condition
  ids: one `smudgeLift` with `burn` per id on her shoulder, which needs
  **`removalHits: true`** (`ImpactArt`, `:514`; #5374): a removal makes
  no hit without it. Dwayna: `healed` on her own hit, the bloom sized by
  `healedFor`; her strip, a hit on her whose `removedIds` holds a hex
  id, `hexLift` (also `removalHits`). Balthazar: hits carrying `applied`
  with `burning`, the ring from `casterFeet` at `ACTOR_RADIUS * FORM_SCALE` + 7 u (her
  grown rim; `frame.radius` is the first hit's, a foe's here) out to
  81 u. Grenth: hits carrying `applied` with `disease`, the ring to
  40 u. Lyssa: hits with `energyLost` for the ring, `energy` (`:381`)
  for the motes at the sign points. Her message has no hits of its own:
  `energy-steal` emits only `energy-loss` and `energy-gain`, and
  `combat-feedback.ts:501` makes a hit of a drained body only when the
  art sets **`energyLossHits: true`** (`ImpactArt`, `:520`; #5426).
  Without it `hits` is empty, `energyOnly` is off, and nothing draws.
  The sign points for the flare and the motes come from `casterFeet`
  and `ACTOR_RADIUS * FORM_SCALE`, her grown radius (the frame carries
  no caster radius; E's slot point uses `ACTOR_RADIUS`; feet are 0.85 r
  below the centre). Grenth's steal has no hook: the hit is the
  attack's message.
- **The four guards are `onBody`** with an `end`: Vow of Silence (the
  wash and the veil; `end` the veil lifting), Intimidating Aura (the
  wash and the post on the ring at 90°), Faithful Intervention (the
  wash and the bar at 67.5°; `endsAt` null), Watchful Intervention on
  the ally's body (the wash and the hearted bar at 112.5°; the ally's
  frame via `ownStatusesOf`, `:888`). The knots sit at `radius` + 3.25 u,
  on the brass ring, fixed in view coordinates. `releasedBy` set: the
  `end` returns at once (a spend, under B's ring); else it plays. No
  impact under `vow-of-silence` or `intimidating-aura`: nothing fires.
- **The two heals are `impact`**: Faithful Intervention when `healed`
  is on her own hit (the bloom on her, sized by `healedFor`), drawn on
  the end's message; Watchful Intervention when `healed` is on the
  ally's hit (the bloom on the ally). Neither message is energy-only;
  neither needs an opt-in. The end's rise is the body's `end`; the
  bloom is the impact; two hooks, one second.
- **Declines through `takes`**: an avatar's message with none of the
  fields above (a Melandru answer with no condition to cure makes no
  hit; a Balthazar or Grenth answer with no foe in reach makes none; a
  Lyssa answer with no foe nearby has neither `energyLost` nor `energy`);
  a guard's message without `healed` on its body. Her `marked` hit from
  the cast counts for none.

### Gaps, named

None is added here; one, `releasedBy`, is C1's.

- **`releasedBy`** (`OnBodyFrame`, render-side, no wire change): board
  C's field, added by C1 (#5994), read by the four guards' ends. Not on
  `main` at `53951fb8ff`. The avatars never read it.
- **The damage type on the hit**: `ImpactHit` has none and the `damage`
  event has none. The god on the body says it; A's Decision 2 holds. A
  damage type on the hit frame would be a game-core card; not asked for
  by this board.
- **Grenth's steal per scythe hit**: inside the swing's message under
  the attack's id. A flare of the skull per hit would need the steal in
  its own message under the avatar's id, a game-core card; not asked
  for: the floats carry it.
- **Lyssa's steal on the foes**: no gap. `energy-loss` on a body not the
  caster is its hit's `energyLost` and `energy-gain` on the caster the
  frame's `energy` (`combat-feedback.ts:412-416, :446`). The amount is a
  count, and the art shows three motes whatever it is.
- **A per-god body or sprite set**: a character card, if wanted. This
  study does not want it: the sign tells the five apart on
  the body we have, and a sprite swap would still need a mark the
  sprite can carry at 1 px per unit.
- **The cape at rest**: how much of the god's ash shows on a standing
  body is a read, not data: the cape's root is under the disc
  (`body-painter.ts:162`) and unfolds with motion. The sign is the read
  that does not depend on it; F1's screenshots confirm the tint.
- **The grow**: `FORM_SCALE` applies at the frame today; no tween asked.
- **The aura on pale floors**: not data, a read (§ Floors). It goes; the
  body's size and the seated signs carry "a form" there.

### Slice cut

Lane `area:render-5`, after E's slices (E1 after C1), two slices:

- **F1, the five gods with their change, return and answers** (rows 0
  to 7): the sign kit as one `holy-avatars.ts` vocabulary (five glyphs,
  the seat, the glow, the flare, the rise); `onBody` with `end` for the
  five form status ids; the ray on the cast; the five answers as
  `impact` under the avatar ids with `removalHits` on Melandru's and
  Dwayna's and `energyLossHits` on Lyssa's; the per-god ash in `body-painter.ts` (`ASH` to a table,
  `ashCape` taking the id) and nothing else of the generic cue. Needs
  nothing of C1.
- **F2, the four guards** (rows 8 to 11): the knot kit (the bar, the
  hearted bar, the post, on the ring at r+3.25); the veil on a Dervish
  (the Monk's `veil` reused, the hem in elite gold) with the wash;
  `onBody` with `end` for the four ids, Watchful's on the ally; the two
  heal impacts. Reads `releasedBy` in the ends: after C1 (#5994).

## Out of scope

Any `.ts` under `apps/web/src/render`; any catalogue, status or wire
change (a damage type on the hit, Grenth's steal in its own message, a
per-god body: named above, not specified); G (the steel, the touches
and the stances) beyond the plan's counts and the ring hint; E's marks
and payoffs; the Burning and Disease condition looks and cues; the
brass ring, the hex halo, the upkeep mote, the bars and the floats; the
cape's shape and motion.
