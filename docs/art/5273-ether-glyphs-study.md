# Ether: the glyphs: signature study (Elementalist slice, second board)

The second and last Elementalist board of the signature skill visuals
([#5273](https://github.com/Enteee/VibeWars/issues/5273),
[ADR-0070](../adr/0070-signature-skill-visuals.md)): the thirteen
Elementalist skills whose effect is Energy or the next spell and not an
element's art, everything `catalog/elementalist.ts` still had with no
entry in `apps/web/src/render/*.ts`. The five glyphs (Concentration,
Sacrifice, Renewal, Essence, Elemental Power), the four attunements
(Fire, Water, Air, Earth), the three conjures (Flame, Frost, Lightning)
and Second Wind. They sit in Ether, the family the
[storage board](5273-ether-storage-study.md) set: silver ribbon, white
core, gold help hem, red harm hem, beads, nothing jagged (Air) or warm
(Holy). This board adds the five glyph structures, the element tint rule,
the tied ribbon and the release, and closes the Elementalist: 144 skills,
all drawn or studied.

![Ether glyphs study](5273-ether-glyphs-study.png)

`node scripts/assets/5273-ether-glyphs-study.mjs` regenerates the board
(1076 by 4974, 1.85 MiB). 1.4 px per unit, bodies of radius 14
(`ACTOR_RADIUS`), Elementalist left in the friend blue ring. The
renderer's bands are drawn in: brass ring at r+2.5..r+4, health bar at
r+8..r+12, cast bar at r+15..r+19, the gold elite edge at r+5. The shapes
are in `ether-glyph-vocab.mjs`, stacked on `ether-study-vocab.mjs` (the
ribbon, sash, beads, bloom, the storage glyph and its three marks) and
adding only the five structures, the tinted light and hem, the tied
ribbon, the pick-up flash, the release, and stand-ins for the two element
glyphs already drawn. Every number is the catalog's
(`packages/game-core/src/skills/catalog/elementalist.ts`) at rank 12,
not the wiki's.

## The Ether language, second board

**One idea across the thirteen: Ether laid down, worn, and picked up.**

- **Laid: the glyph.** The storage ribbon on the feet ellipse, two rings
  at 1.08 and 0.74 of it, painted under the body (`paintUnder`), inside
  `GLYPH_BOUNDS`. Storage told its three glyphs apart by six small marks
  on the outer ring (hollow, bead, drop). Five more mark kinds of 2-3 px
  would not read at game zoom, so **the five new glyphs are told apart by
  the structure of the rings**, which survives at 1 px per unit (row 6,
  panel 3):

  | glyph                    | structure | what it is                                                                                     |
  | ------------------------ | --------- | ---------------------------------------------------------------------------------------------- |
  | Glyph of Concentration   | SEALED    | the outer ring one thick closed band, 2.4 u where the others' are 1.3; no marks; nothing turns |
  | Glyph of Sacrifice       | NOTCHED   | the outer ring opened 50 degrees at the front, both ends capped with a 1.9 u bead              |
  | Glyph of Renewal         | TRIPLE    | three rings at 1.08, 0.82 and 0.56, thinner inward; at 1x a striped band                       |
  | Glyph of Essence         | POURED    | the floor inside the rings filled with the storage puddle grey, `#98a4b2` at 0.5               |
  | Glyph of Elemental Power | TICKED    | ten ticks from the outer ring in to 0.62, a cog of ten, never counting down                    |

  What turns (the notch, the ticks) turns a sixth of a turn in 8 s, the
  storage pace. The sealed band, the triple and the puddle have nothing
  to turn.

- **The three moments of a glyph** are the three real fields. Being
  laid: the 1 s cast is `ETHER_CAST` (silver on the hand), and under the
  feet the rings draw in from the centre over the first 0.6 s, the
  structure coming after the rings. Lying: `onBody` on the status clock
  (`startedAt`, `endsAt`). Being picked up: the end is an `OnBodyEnd`
  with `spentBy`. **Non-null `spentBy` is the pick-up**: the glyph thins
  and a ring flashes out from the feet, 8 to 22 u in 250 ms, as
  `RESTORATION_BEAT`. **Null `spentBy` is the existing 400 ms fade**, for
  a run-out and for a replacement alike (a replaced glyph sends no
  message: `removeByCategory`'s result is discarded).
- **Worn: the one sash, the element in its light.** An attunement is the
  storage sash with the travelling light (Elemental Attunement's
  feature) **in the element's colour**: fire `#ff8a3d`, water `#3f8a94`
  with a pale core `#c4e3e6` because teal is darker than the ribbon, air
  `#a77bff`, earth `#c98d3c`. The ribbon, beads, rings and bloom stay
  silver. The light is a fifth of the sash long, shoulder to hip and back
  in 4 s, held at the shoulder on reduced motion. Keyed off `skillId`,
  which names the element; storage's "no element tint" (about the paying
  spell, which no field names) still holds.
- **Tied: the conjure.** The ribbon knotted at the weapon hand
  (`casterBounds`' hand point): a 2.8 u knot bead and two tails 10 u
  long, **the hem in the element's colour**, the one other place an
  element shows on a worn Ether mark. It flares when its own message
  fires (`firedAt`): the knot bright, a tinted ring off the hand. At the
  victim, a tinted ring leaves the body (5 to 14 u), two silver beads are
  thrown off, the white pin. Needs only the hit's `at`.
- **Picked up: the release.** Second Wind pulls the sash off. It rises
  off the chest 6 u under a gold hem and fades, four beads fall into the
  head, the bloom opens on the chest. Every shed worn mark ends under
  `releasedBy`. Nothing red: this is help, and it reads apart from Ether
  Prodigy's red fall by direction and hem (row 11, panel 3).
- **Hems.** Gold is help and the family's own: the glyph rings, the
  sash, the release. The conjure's tinted hem is the element, on the
  tails and the knot only. Red stays harm and does not appear on this
  board: none of the thirteen hurts its caster.

## The thirteen

Each row is four beats: the cast or the hand, the worn mark or the land,
the beat or the pick-up, the end or the case. Every look keys off a real
frame field on `origin/main`; **never an amount** (Energy, Health,
Overcast, bonus damage, charges or duration left).

- **Glyph of Concentration** (1 s, 5e, 10 s; 15 s, the next spell cannot
  be interrupted). SEALED. The protected spell starts and the glyph is
  spent at once (the catalog spends every glyph as the spell starts):
  `spentBy` is its own id (`#useNextSkillRules` logs the `status-expired`
  under `rule.skillId`), the band thins and the ring flashes out while
  the spell casts on. At 15 s with no spell, the fade. The interrupt it
  refuses shows nothing: cut.
- **Glyph of Sacrifice** (1 s, 5e, 15 s; 15 s, the next spell casts
  instantly and takes 30 s more to recharge; ends if a non-spell skill
  is used). NOTCHED, the way out the spell takes at once. Picked up when
  a spell is cast on it (no cast bar: the bar's business). The early end
  on a non-spell skill is also a `status-expired` under its own id, so
  `spentBy` is set and the flash is the same: there is no third look. The
  +30 s is a cast rule with no `recharge-lengthened`: cut.
- **Glyph of Renewal** (elite; 1 s, 5e, 10 s; 15 s, the next spell
  recharges instantly). TRIPLE. The elite edge on the cast; spent as the
  spell starts, three rings thin and the flash leaves the feet. The
  instant recharge is the bar's: cut.
- **Glyph of Essence** (1 s, 5e, 20 s; 15 s, the next spell casts
  instantly and you lose all Energy). POURED, the floor inside the rings
  a silver puddle. Picked up as the spell casts at once. The Energy lost
  is set to zero with no event, so no beads rise out of the head: the
  Energy bar shows it, the art does not. The amount: cut.
- **Glyph of Elemental Power** (1 s, 5e, 5 s; 25 s, elemental attributes
  +2 for the next 10 spells). TICKED. Charges are not in `WireStatus`, so
  the ticks stay ten for its life and the first and tenth spell look the
  same; the first nine spends send nothing of their own. On the tenth
  the status expires under **the cast spell's id**, a Fire, Water, Air or
  Earth id, never its own: any non-null `spentBy` is the pick-up, the
  same flash. The run-out at 25 s is the fade. The +2: cut.
- **Fire, Water, Air, Earth Attunement** (1 s, 10e, 30 s; 55 s, each
  spell of that line gives back 1 Energy + 30% of its cost). The sash
  with the tinted light. The beat is an `impact` under its own id with
  `energy: true` and `firedAt` on the `OnBodyFrame`: the chest pulses,
  the light flares wide, four silver beads fall into the head. At full
  Energy `gainEnergy` emits nothing, so no beat: the light travels on.
  The end at 55 s is the sash fading 400 ms. A foe wearing one gets the
  same sash and light. Not in `SASH_IDS` today; their slice adds them to
  the one-sash painter. The amount: cut.
- **Conjure Flame, Frost, Lightning** (1 s, 10e, 30 s; 60 s, +17 fire,
  cold or lightning on every blow of a weapon of that element). The tied
  ribbon, ember, teal or violet hem. Each qualifying blow is its own
  message under the conjure's id: an `impact` at the victim with
  `damage` 1, `caster` the hand, `firedAt` flaring the knot. The weapon's
  damage type is not on the wire (the snapshot has `weaponId` only), so
  the mark draws on every bearer, and a conjure on the wrong weapon is a
  mark that never fires, identical, 60 s: the client cannot say why and
  does not guess. A victim on another layer, or a caster out of view,
  gets the ring and pin at its own `at` alone; nothing is drawn between.
  The end is the fade: a conjure is never picked up, it runs out. The
  17: cut.
- **Second Wind** (elite; 1 s, 5e + 5 Overcast, 5 s; +1 Energy and +5
  Health per point of Overcast; lose all enchantments). The `impact`
  under its id at the caster has `energy: true`, one hit with `healed`,
  and `removedIds` / `casterRemoved` for what was shed; each shed worn
  mark ends with `releasedBy` its id. The release: sash off, beads in,
  bloom. A caster with nothing worn still gets the bloom and beads. The
  Overcast is on the wire for the own player only: never read; both
  amounts cut.

## Reads apart

- **The five glyphs at 1.9x** (row 6, panels 1-2): band, notch, three
  rings, filled floor, cog, beside storage's Glyph of Energy for scale.
  Storage's three keep their marks; the five have none.
- **At game zoom, 1x** (row 6, panel 3): the five over storage's three
  and the two element glyphs. A body at 1x hides the back of its glyph,
  so the read is the front arc: one thick arc, an arc with a gap and two
  beads, a striped arc, a filled crescent, a cog. All five survive; the
  storage marks need the bar, as the storage board said. This is the
  proof the structure rule was for.
- **Against the element glyphs** (row 6, panel 4): Glyph of Immolation
  (`fire-statuses.ts`) is orange, filled at 0.22, six spokes with dots,
  turning slowly; Glyph of Swiftness (`air-statuses.ts`) is pale violet,
  filled at 0.14, six commas, spinning fast. An Ether glyph is silver
  rings with a gold hem, only Essence filled, in grey. Hue keeps the
  families apart.
- **Attunement against Elemental Attunement** (row 7, panel 2): the same
  sash, a tinted light against a white one; Elemental Attunement on the
  same body adds its white light to the same ribbon.
- **The conjure against Spirit's weapon spells** (row 10, panel 1):
  silver cloth with a coloured hem against Brutal Weapon's iron cuff, tag
  and ash band (`spirit-weapon-vocab.mjs`); both at the hand, both inside
  r+6.
- **Second Wind against Ether Prodigy's end** (row 11, panel 3): gold
  hem rising with beads falling in and a bloom, against red hem falling
  to a silver puddle with a red number. Up and gold is help; down and red
  is harm.
- **A spell's own cast art** on a spell that beats an attunement is the
  spell's; the attunement's beat is the chest and the sash alone, so a
  Fire spell's hand glow and the beat never share a place.

## The stack

- **Glyph, attunement, conjure on one body** (row 12, panel 1): feet,
  chest, hand. The three places never share a pixel; three skills on one
  body read as three.
- **All four attunements with Aura of Restoration and Energy Boon**
  (row 7, panel 3): one sash, Boon's width, Aura's ribbon, four lights at
  their own places. Everything inside r+6: the lights sit on the ribbon
  and add no width. With Elemental Attunement that is five attunements on
  one ribbon, still one sash.
- **Second Wind shedding three marks** (row 11): Fire Attunement, Ether
  Renewal's beads and Conjure Flame on one body, then the release, then a
  bare body.
- **A foe due north** ([#5549](https://github.com/Enteee/VibeWars/issues/5549),
  row 12, panel 3): both r+8 lines dashed. The sash stops at r+6, the
  knot and tails hang at the hand and stay under r+8, the glyph lies on
  the feet ellipse below. Nothing of the caster's reaches the foe's bar.
- **The 4v4 at game zoom** (row 12, panel 4): four Elementalists each
  with a glyph, an attunement, two with a conjure; a glyph being picked
  up, a blow landing. The five structures, the four lights and the knots
  read; the bar names the skill.
- **Edges.** Several Elementalists: per body, per message; a glyph is one
  body's. A dead caster: the glyph, sash and knot go with the body, and
  no end beat is drawn on a corpse whatever `spentBy` or `releasedBy`
  says. No caster in view: a conjure's hit draws at the victim's `at`
  alone (`hitBounds`). A victim on another layer: each half draws on its
  own layer. A foe wearing an attunement: the same art; a foe has no
  Energy bar on the wire.

## Floors

Row 13, the kit (a notched glyph, Fire Attunement's light, Conjure
Flame flaring, an ally mid-release, a foe taking the blow) on the
heavenly ground `#e8dfc8`, snow `#7d8a8e`, wet sand `#878472` and
Training Ground grass `#353926`.

- **Heavenly ground**, silver on cream, the hard case: the rings carry on
  their dark step `#56626f` and gold hem; the notch reads as a break in
  the step line. The tinted light and hem are the loudest things there,
  as they should be.
- **Snow**, the floor nearest the silver: the step is the ring; the
  sealed band is the step twice as wide. The ember light and hem read
  first.
- **Wet sand**: the hem's gold nearly the floor's hue; the ring structure
  reads as shape before it reads as silver. Earth's ochre light is the
  one tint to watch and is kept brighter than the hem.
- **Training Ground grass**, light on dark, the easy case; the hall
  `#3a3834` is the same case. Water's teal light needs its pale core on
  every floor.

## Reduced motion

The glyph does not turn (the notch and ticks hold where they were laid;
the sealed band, the triple and the puddle never moved). The attunement's
light is held at the shoulder in its colour. On a beat the beads hang
over the head, the pulse is a still that appears and goes. The release
is a still (sash half off, bloom open) that appears and goes in 400 ms.
The pick-up flash is a still ring at 16 u for 250 ms. Nothing on this
board needs motion to be read: the structures, the tints and the places
carry it.

## For the renderer

Ids are the catalog's: `elementalist.glyph-of-concentration`,
`elementalist.glyph-of-sacrifice`, `elementalist.glyph-of-renewal`,
`elementalist.glyph-of-essence`, `elementalist.glyph-of-elemental-power`,
`elementalist.<element>-attunement` (fire, water, air, earth),
`elementalist.conjure-<element>` (flame, frost, lightning) and
`elementalist.second-wind`. The table is keyed by id
(`skill-signatures.ts`, `SkillSignature`); Ether is a set of entries
that share painters, not a field. Everything below is buildable from
fields on `origin/main`; a study adds no wire field.

- **The five glyphs are `onBody` on the caster, `paintUnder`**, on the
  feet ellipse inside `GLYPH_BOUNDS` (1.4 radii and 4 px:
  `ether-statuses.ts`). `glyph()` there draws two rings and six marks for
  storage's three; the five want a second painter, or a `kind` on the
  same one, that draws the rings and a structure instead of marks:
  sealed (outer ring 2.4 u), notched (the outer ring as an arc with a
  50 degree gap at the front, `TAU / 4` in screen angle, bead caps),
  triple (a third ring at 0.56, the middle at 0.82), poured (an ellipse
  fill at 1.08 in `#98a4b2` at 0.5 and at 0.74 in silver at 0.3, under
  the rings), ticked (ten radial strokes from 1.08 in to 0.62). The draw-
  in over 0.6 s and the 400 ms end are the existing ones. Spin is the
  existing `GLYPH_PACE`.
- **The pick-up reads `spentBy` alone.** `OnBodyEnd` (`skill-signatures.ts`)
  carries `spentBy`: non-null is the flash, a ring from the feet 8 to
  22 u in 250 ms in the `RESTORATION_BEAT` manner, with the glyph
  thinning under it; null is the existing fade. For Concentration,
  Sacrifice, Renewal and Essence `spentBy` is the glyph's own id
  (`#useNextSkillRules`, `simulation.ts`, logs the `status-expired` under
  `rule.skillId`; Sacrifice's early end goes the same way, `status.ts`).
  For Elemental Power it is the tenth spell's id (`#useGlyph` to
  `#logSpent`). The painter does not compare it to anything: non-null
  is enough. A replaced glyph's `spentBy` is null (the `removeByCategory`
  result is discarded; `glyphs.test.ts`), so a replacement looks like a
  run-out, by rule.
- **The attunements join the one-sash painter.** `SASH_IDS` gains the
  four; the painter draws the ribbon once per body as today and, per
  attunement worn, a tinted light at its own phase on the status clock
  (`startedAt`), colour by `skillId`. Elemental Attunement's white light
  stays as it is. Bounds stay inside r+6: the light is on the ribbon.
- **The attunement's beat is an `impact` under its own id** with
  `energy: true` (`simulation.ts` `gainEnergy`, `combat-feedback.ts`),
  and `firedAt` lands on the `OnBodyFrame`. The impact entry paints the
  pulse at the chest and four silver beads into the column over the head;
  the `onBody` painter widens and brightens the light for 300 ms after
  `firedAt`. No tint on the beads. A frame with `marked` alone is the
  cast landing and paints nothing (the storage rule).
- **The conjures are `onBody` on the bearer, `paintOver`**, at the hand
  point the frame already gives (`casterBounds`, the sash's shoulder
  side toward the facing): the knot 2.8 u, two tails 10 u, both hemmed in
  the element's colour by `skillId`. `firedAt` flares the knot for 300 ms.
  Inside r+6 and under r+8 toward a foe due north: the tails hang down
  from the hand, never up.
- **The conjure's blow is an `impact` at the victim under the conjure's
  id** with `damage` 1 and `caster` the hand (`weapon-attack.ts`). The
  impact entry paints the ring (5 to 14 u, 350 ms), the two beads and the
  pin at the hit's `at`, within `hitBounds`; it needs nothing from the
  caster and nothing from the victim's statuses. When `caster` is in
  frame nothing more is drawn: the knot flare is the `onBody` painter's,
  from `firedAt`.
- **Second Wind is an `impact` at the caster under its id** with
  `energy: true`, a hit with `healed`, and `removedIds` (`effects.ts`,
  `combat-feedback.ts`). The impact entry paints the beads in and the
  bloom (storage's, 40 at the chest). The sash rising off is the
  one-sash painter's end: each sash status ends with `releasedBy` the
  Second Wind id, and the painter's end for `releasedBy` is the lift and
  fade over 400 ms instead of the plain fade. The conjure's end under
  `releasedBy` is its ordinary fade. No per-enchantment art.
- **Reduced motion** is the `frame.reducedMotion` branch each painter
  already takes: no spin, the light at phase 0, beads at rest, beats and
  the release as stills.

## Open points (decided here, for the slices to hold)

1. **A replaced glyph sends no message.** The end art reads `spentBy`
   alone: non-null is the pick-up, null the fade, for run-out and
   replacement alike. A `status-removed` on replacement is a possible
   game-core card, not this study's.
2. **A conjure cannot read the weapon's damage type.** The worn mark
   draws on every bearer; the look keys off the conjure's own message
   and `firedAt`; a mark that never fires is correct. A wire field is out
   of scope.
3. **Element tint on the worn marks.** The ribbon stays silver; the
   element's colour goes in one place only, the attunement's light and
   the conjure's hem, keyed off `skillId`.
4. **Second Wind stays Ether.** It has three real fields and its ends
   ride `releasedBy`; it draws beads in, the bloom, the release, and no
   per-enchantment art.
5. **The attunements and `SASH_IDS`.** The four join the one-sash
   painter in their slice; five attunements with Aura and Boon on one
   body stay inside r+6 (row 7, panel 3).
6. **Elemental Power's ten charges.** Ten ticks that never count down;
   any non-null `spentBy` is the pick-up.
7. **The five glyphs by structure, not marks.** Proved at 1x (row 6,
   panel 3). If a sixth Ether glyph ever comes, it gets a structure too.

## Slices

Three slice cards, serial in lane `area:render`, each well under the
epic's ~12:

- **The glyphs (5):** the five structures on the glyph painter and the
  pick-up on `spentBy`.
- **The attunements (4) and Second Wind:** the four joining the
  one-sash painter with the tinted light, the beat, and the release on
  `releasedBy`.
- **The conjures (3):** the tied ribbon with its hem, the flare on
  `firedAt`, and the blow at the victim.

## Out of scope

The renderer's own pieces (`ETHER_CAST`, `glyph()`, the sash painter,
`sashBeat`, `RESTORATION_BEAT`, the lock layer, the energy bar); any
game-core or wire change (a `status-removed` for a replaced glyph, a
weapon damage type or charge count on the wire, Overcast for foes); the
storage board's eleven; sound, mechanics, game code.
