# Ether: Energy Storage: signature study (Elementalist slice, one board)

The Energy Storage slice of the signature skill visuals
([#5273](https://github.com/Enteee/VibeWars/issues/5273),
[ADR-0070](../adr/0070-signature-skill-visuals.md)): the eleven
Elementalist skills that are about Energy rather than an element. They
have no family in the renderer yet, so this board sets one, Ether: the
three glyphs (Lesser Energy, Energy, Restoration), the six worn
enchantments (Aura of Restoration, Ether Renewal, Master of Magic,
Elemental Attunement, Ether Prodigy, Energy Boon), Ether Prism and
Energy Blast. Row 0 is the Ether language. Each skill then has a row of
four beats: the cast or the hand, the land or the worn mark, the beat or
the trigger, and the end or the case that tells the skill apart. Then
the floors, the reads-apart panels with a 4v4 at game zoom, and the stack
with reduced motion and no caster in view.

![Ether storage study](5273-ether-storage-study.png)

`node scripts/assets/5273-ether-storage-study.mjs` regenerates the board
(1076 by 5126, 1.85 MiB). 1.4 px per unit, bodies of radius 14
(`ACTOR_RADIUS`), Elementalist left in the friend blue ring. The
renderer's bands are drawn in: brass ring at r+2.5..r+4, health bar at
r+8..r+12, energy bar under it, cast bar at r+15..r+19, the gold elite
edge at r+5. The shapes are in `ether-study-vocab.mjs` on top of
`skill-signature-study-lib.mjs`. Every number is the catalog's
(`packages/game-core/src/skills/catalog/elementalist.ts`) at rank 12,
not the wiki's.

## The Ether language

Ether is one ribbon, worn, laid, folded, thrown or strung, and Energy is
beads.

- **The ribbon.** Silver (`#dde5ee`) with a white core line and a hem.
  Worn it is the sash: a 2.2 u ribbon across the chest, shoulder to
  hip, inside r+6, the one worn mark of the family. Laid it is the
  glyph: two rings on the feet ellipse at 1.08 and 0.74 of it. Folded it
  is the prism: six facets round the body at r+3.5. Thrown it is the
  surge: a ribbon from the caster's chest to the foe. Strung it is the
  thread: a 1.2 u ribbon from hand to ally.
- **The two hems.** Gold (`#c9a24a`, the brass family) is help and the
  family's own: sash, glyph, prism, thread wear it. Red
  (`#ff7b72`, the renderer's damage red) is harm: the surge bursting on
  a foe, Prodigy's price falling off its caster. Nothing in Ether is
  jagged (Air) or warm (Holy).
- **Beads.** Energy as the game already reads it (Arcane's motes):
  round silver beads, 1.1 to 1.6 u, in a 22 u column over the head.
  Beads falling into the head are Energy gained; beads rising out of it
  are Energy paid. One bead per pip, so the count is the number.
- **The glyph's marks.** A glyph carries its charges as six marks on
  the outer ring: hollow rings for Lesser Energy, full beads for Energy,
  inward drops for Restoration. One kind per glyph, so three glyphs on
  three bodies read apart by their marks alone.
- **The bloom.** A heal the reserve pays for, on the chest, 1 u per 18
  health: Holy's ladder in silver, with no sky above it. Restoration's
  glyph and Aura's and Renewal's beats open it.
- **The sash beats.** A worn Ether mark does nothing until a spell is
  cast; then its highlight runs the ribbon in 300 ms, the chest lights,
  and the beads fall. Between spells the sash is still: the beat is the
  only motion the family has while worn.

## The eleven

1. **Glyph of Lesser Energy** (1 s cast, 5 energy, 30 s; the next two
   spells cost 16 less; 15 s). The cast: silver on the hand, and under
   the feet the two rings draw themselves in from the centre over the
   first 0.6 s, the marks coming after. Worn: the glyph with six hollow
   rings, the cost cut as a bead with nothing in it. The beat: a spell
   cast on it (intent: the glyph sends no event today, see For the
   renderer), a ring flashes out from the feet, 22 u, 250 ms, and two
   beads rise out of the head for what the spell still cost; the glyph
   does not change, charges are not in the snapshot. The end: after the
   second spell or at 15 s the glyph thins to 0.35 and fades over 400 ms,
   no end impact. The glyph turns a sixth of a turn in 8 s, the family's
   quiet clock.
2. **Glyph of Energy** (elite; 1 s cast, 5 energy, 25 s; the next three
   spells cost 22 less, no Overcast, elemental attributes +2). The same
   rings, six full silver beads for marks: the reserve kept whole. The
   gold elite edge is the renderer's and goes with the cast. The beat is
   the same 22 u ring (intent, as above) and a single bead rises for what the spell still
   cost; no Overcast means no price past it. The case: three glyphs on
   three bodies at game zoom, hollow rings, beads, drops, one shape.
3. **Glyph of Restoration** (1 s cast, 5 energy, 8 s; the next two
   spells heal you 90 + 3.5 x their cost; 15 s). The rings, six silver
   drops pointing in at the body. The beat: a 10-energy spell cast, the
   feet ring flashes and the silver bloom opens on the chest, 125 health
   so 6.9 u, white heart, gold hem. No sky, no pour: the light is the
   body's own. The end is the bloom's settle, 0.6 s, and after the
   second spell the glyph thins and fades.
4. **Aura of Restoration** (0.25 s cast, 5 energy, 20 s; 60 s: each
   spell gives 1 Energy and heals 3.6 x its cost). The quarter-second
   hand: the silver barely forms before the bar is full. Worn: the sash,
   plain, the longest Ether wear, so the quietest mark. The beat: a
   15-energy spell, the highlight runs the sash, the chest lights, one
   bead falls, the bloom opens for 54 health, 3 u. At 60 s the sash
   thins and fades.
5. **Ether Renewal** (elite; 1 s cast, 10 energy, 30 s; 10 s: each
   spell gives 3 Energy and heals 17 per enchantment worn). The sash
   with beads strung on it, one per enchantment the body wears, Renewal
   counted. The beat: every bead on the sash flares, the highlight
   runs, three beads fall into the head, and the bloom opens for 17 x
   the enchantment count. The case: five enchantments, five beads on
   the sash, five falling, the bloom 85 so 4.7 u.
6. **Master of Magic** (elite; 1 s cast, 5 energy, 10 s; 49 s:
   elemental attributes 13; each elemental skill gives 1 Energy + 0.3 x
   its cost). The crossed sash: a second ribbon mirrored over the first,
   the one feature that adds a whole ribbon, still inside the chest. The
   beat: an elemental skill cast (its own art elsewhere), the sash
   beats and the beads that fall are tinted the skill's element (intent:
   silver today, see For the renderer), Fire
   orange, Water blue, Air violet-white. The tint names the line that
   paid. No bloom: this one heals nothing.
7. **Elemental Attunement** (elite; 1 s cast, 10 energy, 20 s; 53 s:
   elemental attributes +2; each elemental skill gives back 1 Energy +
   half its cost). The sash with the travelling light: a white run a
   fifth of the sash long, shoulder to hip and back in 4 s, always
   circling. The beat is Master's with more beads: 1 + half the cost.
   On reduced motion the light stops at the shoulder.
8. **Ether Prodigy** (elite; 1 s cast, 5 energy + 10 Overcast, 5 s;
   17.6 s: removes your enchantments, +6 Energy regeneration; ends: lose
   2 health per Energy). The price first: the brass ring breaks into six
   arcs that shrink into the chest and go dark, four beads where they
   went. Worn: the sash with six beads always falling into the head, one
   per pip, a 1.5 s loop; the only sash that moves without a spell. The
   beat is the wear itself: the column keeps falling for 17.6 s, the
   energy bar fills faster. The end: the sash comes undone and its two
   halves fall red-hemmed from the chest to the feet, a silver puddle
   spreading there, the red number over the head. The one Ether end
   that hurts.
9. **Ether Prism** (elite; instant, 5 energy, 20 s; 3 s: a quarter of
   the damage; when it ends you gain 17 Energy). The snap: a 20 u ring
   leaves the body and the prism folds up round it in 200 ms, the elite
   edge flashing once. Worn: six silver facets at r+3.5, a white point
   at each corner, the inside a tenth silver; not an enchantment, so no
   brass ring. The beat: a blow taken, the facet it came through lights
   white (intent: the prism is still today), the small number is the
   renderer's. The end, 3 s: the facets
   lift toward the head, shrink, and become six beads falling in, the
   17 Energy. The one Ether end that gives.
10. **Energy Boon** (elite; 1 s cast, 10 energy, 12 s, one ally; both
    gain 9.8 Energy, the caster 6 more; 55 s: +2.6 max health per max
    Energy). The cast: the thread already on its way, a 1.2 u ribbon
    along a shallow arc to the ally's chest, head at the midpoint as the
    bar passes it. The land: the thread arrives and beads fall into both
    heads, four on the ally, six on the caster; the thread holds 300 ms
    and fades from the hand end. Worn: the broad sash, 3.4 u, on both;
    width is the sash's feature for a bigger vessel. The case: cast on
    themselves, no thread, seven beads into one head, the broad sash.
11. **Energy Blast** (1.5 s cast, 5 energy, 20 s, one foe; 1.8 damage
    per Energy held, up to 130). The cast: the longest Ether cast, the
    beads gather into the hand through it, three at a time; the one
    Ether skill with a foe. The flight: the surge, the ribbon thrown
    from the caster's chest to the foe's, undulating and settling as it
    goes, a white bead at its head, 350 u/s. The land: the ribbon's head
    bursts on the chest, silver on a red hem with six red-hemmed
    slivers out, 12 u, 300 ms, the tail snapping home behind it. The
    case: the width is the reserve, 20 Energy a 3.4 u ribbon and a
    36-damage burst, 72 Energy 7 u, the cap and the full 130.

## Reads apart

Row 13, first panel, at 2.4x: Ether's sash against Holy's lamp. A silver
ribbon across the chest against a warm point at the heart side,
different shape, different place, different temperature, both inside
r+6. Second panel: Ether's beads falling against Arcane's motes falling,
same reading, same column, same direction, round silver beads against
violet glass squares; Energy is Energy, the family is the shape. Third
panel, the three glyphs at 1.9x: hollow rings, beads, drops; Lesser
Energy's marks are empty, Energy's are full, Restoration's point in.
Fire's glyph is hot ticks, Air's cold commas, Ether's are beads on the
same two rings. Fourth panel, the 4v4 at game zoom: one Elementalist
with the sash, the glyph and beads falling, a prism on a friend, a surge
bursting on a foe. The sash is a bright stroke on the body; the prism
and the burst are the loud ones.

## The stack

Row 14, first panel, at 2.4x: Aura, Renewal, Master, Attunement and Boon
on one body. One sash: Boon's width, Master's cross, Renewal's five
beads, Attunement's light. Five enchantments, one ribbon, still inside
r+6. Every Ether enchantment a body wears adds its feature to the same
sash, so five of them on one chest still read as one mark. Fourth panel:
the same body a second after Ether Prodigy. The five features went with
their enchantments; what is left is the plain sash and the falling
column, the brass ring back for Prodigy alone.

## Floors

Row 12: the kit (the sash, the glyph, a prism, a thread, a surge
bursting) on the heavenly ground, snow, wet sand and Training Ground
grass. On the heavenly ground silver on cream is the hard case: the
ribbon's dark step (`#56626f`) and the gold hem carry it, the white core
goes to the floor; never drop the step. On snow the step line is the
whole ribbon and the hem is a warm thread beside it; the red-hemmed burst
reads first, as harm should. On wet sand the hem is gold nearly the
floor's hue; the silver and the step do the work, and the glyph's rings
read as a shape on the feet ellipse before they read as silver. On the
grass everything reads; the one care is the surge's red hem against the
floor's warm dark, which is why it is wide.

## Reduced motion

Row 14, second panel: the glyph does not turn, Attunement's light sits at
the shoulder, Prodigy's beads hang over the head at rest and do not
fall, the prism is still. Beats are stills: the flare and the bloom
appear and go without running. Third panel, no caster in view: a Boon's
thread and a Blast's surge from an Elementalist off screen. Thread and
ribbon are drawn from the hit's caster when it is in the frame, from the
view's edge when not; the burst and the beads need only the hit.

## For the renderer

Ids are the catalog's, `elementalist.glyph-of-lesser-energy`,
`elementalist.energy-blast` and so on; every one is an Energy Storage
skill and the table is keyed by id (`skill-signatures.ts`,
`SkillSignature`), so Ether is a set of entries that share painters, not
a field. What follows says which beats the renderer can build today and
what each is keyed on; the panels that go past that are intent, named
as such.

- **All self but two.** Nine of the eleven are `onBody` on the caster
  only: the three glyphs, the six worn marks, the prism. Energy Boon is
  `onBody` on the caster and on the ally (the catalog applies it to
  both), with a `projectile` thread from caster to ally and an `impact`
  on the ally for the land. Energy Blast is the one `impact` on a foe,
  with a `cast` (beads into the hand) and a `projectile` (the surge).
  Nothing in Ether is ground art: the glyph is `onBody`, painted under
  the body on the feet ellipse (`paintUnder`), not a `groundAura`.
- **One sash painter.** The six worn marks share one `onBody` painter
  that draws the ribbon once per body and adds each worn Ether status's
  feature: Aura the ribbon itself, Renewal its beads, Master its cross,
  Attunement its light, Boon its width, Prodigy its falling column. The
  painter reads the body's `statuses` (`arena-snapshot.ts`,
  `ActorStatus`) for the other Ether ids, so five enchantments are one
  sash and the stack row is free. Bounds stay inside r+6. The sash
  itself never changes on a beat: an `OnBodyFrame` has no hits.
- **The sash beat is an `impact` on the enchantment's own id.** A
  status trigger goes out under the enchantment's id (`triggers.ts`,
  `skillId: trigger.skillId`), so when a spell is cast on Aura the
  renderer gets an `ImpactFrame` for `elementalist.aura-of-restoration`
  at the caster, with `energy: true` and, for Aura and Renewal, a hit
  with `healed`. Aura, Renewal, Master and Attunement each get an
  `impact` entry that paints the beat: the highlight run along the sash
  line, the chest light at the body's centre, the beads falling into
  the column over the head, and the bloom for the heals. The impact
  lines up with the worn sash by geometry alone: both take the body's
  `at` and radius, and the sash is always the same shoulder-to-hip
  line at r 0.75, so the impact draws its highlight on that line and
  needs nothing from the `onBody` painter. The impact's `life` is the
  300 ms run plus the bloom's 0.6 s settle. Prodigy's column and
  Attunement's light are `onBody` motion on the status clock, no
  event needed.
- **A marked-only hit draws nothing.** The same ids also arrive on the
  cast (`status-applied` of a status with a look sets `marked`,
  `combat-feedback.ts`). The beat's impact paints only when the frame
  has `energy` or a hit has `healed`; a frame with `marked` alone is
  the cast landing, and the cast's own light (the `cast` entry's silver
  on the hand, the sash fading in under `onBody`) is all it shows.
- **No element tint.** The beat frame's `skillId` is the
  enchantment's, not the Fire, Water or Air spell that paid, and
  nothing in the message names that spell, so Master's and
  Attunement's beats are silver like the rest. The tinted beads in
  rows 6 and 7 are intent: what a field naming the used skill would
  buy, an issue of its own, not this board.
- **Bead counts are the catalog's per id.** There is no energy amount
  in what the renderer gets (`ImpactHit` carries `damage`, `healed`,
  `knocked`, `marked`; `energy` is a frame-level boolean). The board's
  counts (Aura 1, Renewal 3, Master 1 + 0.3 x cost, Attunement 1 + half
  the cost, Boon 4 and 6, Prism 6 at the end) are what an
  `energyGained` per hit would buy; until it exists, paint the per-id
  number, and for the cost-scaled ones the number at a 10-energy spell.
  The bloom's size is the hit's `healed` on Holy's ladder, 1 u per 18.
- **Renewal's bead count** is the number of the body's `statuses` that
  are enchantments. `enchanted` is a boolean; the count comes from the
  ids the signature tables know as worn marks. Until the painter has
  that, Renewal shows one bead, its own.
- **The glyphs: two are worn art only.** Glyph of Lesser Energy and
  Glyph of Energy are pure cost modifiers with no trigger; they send
  no event when a spell is cast on them, so their ring flash and the
  rising paid beads (rows 1 and 2, third panel) have nothing to key on
  and are cut: the glyph is `onBody`, drawn in over 0.6 s, turning a
  sixth in 8 s on the status clock from `endsAt - durationSeconds`,
  and its `end` is the 400 ms fade (`OnBodyEnd`) when the status drops,
  after its spells or at 15 s. The flash and the paid beads would need
  a new event, out of scope here. Glyph of Restoration does trigger (a
  heal), so it gets an `impact` on its own id like the sash beats: the
  feet ring flashes out 22 u and the bloom opens for the hit's
  `healed`. Charges are not in the snapshot: the six marks stay six for
  the glyph's life on all three.
- **The two ends that do something** use `OnBodyEnd`. Prodigy: 0.6 s,
  the sash splits and its halves fall red-hemmed to the feet, the
  puddle spreading there; the health loss number is the renderer's,
  not the art's. Prism: 0.6 s, the facets lift, shrink and become six
  beads falling into the head. Both are keyed on the status ending,
  not on a hit.
- **The prism's facet flash** needs the wearer's incoming hit `at` in
  the onBody paint, which `OnBodyFrame` does not have. So the prism is
  still while worn and the small damage number is the beat; the
  fold-up and the end carry the skill. Row 9's third panel is intent.
- **Energy Blast's width is the reserve.** The caster's Energy is not in
  the snapshot either; paint the 50-Energy surge (5.6 u ribbon, 12 u
  burst) until an amount exists, and scale by the `damage` on the hit
  when it lands: 36 is the thin one, 130 the cap. The surge is a
  `projectile` with a trailing ribbon settling behind its head, 350
  u/s; the impact is 300 ms, six red-hemmed slivers.
- **Energy Boon's land** is Boon's `impact` on the cast message's hit
  at the ally: the thread's arrival and the beads into both heads, per
  id (four and six). The caster's own `energy: true` on that frame is
  the same event; draw it once.
- **The thread and the ribbon** are drawn from the hit's `caster` when
  the caster is in the frame and from the view's edge toward the target
  when not; the burst and the beads need only the hit's `at`.
- **Reduced motion.** The glyph does not turn, Attunement's light
  sits at the shoulder, Prodigy's beads hang over the head, the prism is
  still, the surge and the thread appear whole. Beats are stills: the
  sash highlight and the bloom appear and go without running.
- **Colours.** Ribbon core and bead hearts `#ffffff`, ribbon, beads and
  bloom silver `#dde5ee`, steel `#aab6c4`, the step under the ribbon on
  pale floors `#56626f`, help hem `#c9a24a`, harm hem the renderer's
  red `#ff7b72`, Prodigy's puddle `#98a4b2`.

## Out of scope

The four elements' own art (the skill cast on a sash is drawn by its own
family), Overcast's own mark, the energy bar, the renderer's damage and
heal numbers, the attribute change under Master and Attunement, Energy
Storage as a passive, mechanics and sound.
