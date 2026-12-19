# Arcane mantras: the mantras and the resistance stances (Mesmer slice 5, board C)

Study for #5273, Mesmer slice 5, Inspiration Magic, board C: Mantra of
Concentration, Mantra of Resolve, Mantra of Flame, Mantra of Earth,
Mantra of Frost, Mantra of Lightning, Mantra of Signets, Mantra of
Inscriptions, Mantra of Persistence, Elemental Resistance and Physical
Resistance. The board is `5273-arcane-mantras-study.png`, made by
`scripts/assets/5273-arcane-mantras-study.mjs` from
`scripts/assets/arcane-mantra-vocab.mjs`, which stacks on board B's
`arcane-steal-vocab.mjs`, and through it on board A's
`arcane-drain-vocab.mjs` and the interrupts board's
`arcane-lock-vocab.mjs`. Board A (#5438, `5273-arcane-drains-study.md`)
set the mote and the gain; board B (#5443, `5273-arcane-steals-study.md`)
the pane as a skill and the sheet drawn out as time. This board is the
family's first worn self-stance: nothing leaves anybody, the Mesmer
wears a guard and the guard is seen to work.

The family's job here: **one hoop, one charm that says against what,
and a small tell when it pays.** Every mantra is an instant stance on
yourself, one at a time, and the renderer already has a word for a
stance: Hex Breaker's glass hoop over the shoulders. The eleven differ
only by the charm hung at its top, and the charm is the whole read:
a shut latch is an interrupt guard, a lozenge in an element's colour is
that element, a pane is a kind of skill kept. Numbers are the catalog's
at rank 12 (`packages/game-core/src/skills/catalog/mesmer.ts`),
rounded; where the game differs from the wiki, the game wins (the
element mantras cut 45% and give 2 Energy, and Persistence stretches
Illusion hexes only).

Floors: board A's four. Marks were checked on heavenly ground, wet sand,
Training Ground grass and the hall (row 10).

## Family language, continued

Boards A and B hold: a mote is a 2.8-unit glass square on plum, one per
point of Energy, and a gain is motes sliding into the head under a lilac
glow; a pane is a skill; a sheet drawn out long is time; plum
`#4e2466` edges everything; nothing shakes and nothing is red or blue.
The new words, all of them hung on one hoop (row 0):

- **The hoop.** Hex Breaker's glass hoop over the shoulders, in the
  renderer's stance band r+0.5..r+2, 120° wide, two clasps at its ends.
  Every mantra wears it, unchanged, and nothing else on the Mesmer
  changes: no ring at the feet, no halo, no cast bar (a stance is
  instant and aims at nobody). Casting one while wearing another swaps
  the charm on the same hoop; the old one flares and goes.
- **The latch.** A glass bar standing on the hoop's top, radial, shut:
  an interrupt guard. Alone it is Concentration. With a mote sitting on
  it, Resolve: this guard costs Energy each time it holds.
- **The lozenge.** A diamond on the hoop's top in the Ether board's
  element colour (`ether-study-vocab.mjs`): ember `#ff8a3d` Flame,
  ochre `#c8a26a` Earth, ice `#7fd0ff` Frost, deep violet `#6f55c4`
  with a white fork Lightning. The fork is the only non-straight line
  on a Mesmer board, borrowed from Air on purpose, so deep violet reads
  "lightning" and never "hexed": the hex halo's lilac is `#a77bff`, and
  the two are kept apart in row 11. Quartered in all four colours,
  muted under glass, the lozenge is Elemental Resistance; in the
  renderer's stance steel `#dfe7f1`, Physical Resistance.
- **The keeper.** A pane (a skill) hung on the hoop's top. A seal dot
  in it keeps signets (Mantra of Signets); two hairlines across it,
  inscriptions (Mantra of Inscriptions); a sheet drawn out long,
  board B's stretch, keeps time (Mantra of Persistence: Illusion hexes
  last longer). The keepers pay nothing visible of their own; they
  gleam while the bearer casts the kind of skill they keep.
- **The break, the toll, the light, the gleam.** The four pays, below.

The charm sits in r+0.6..r+6 and the bar is at r+8: the hoop's top was
the one place on a Mesmer still free (row 11, third panel), and every
charm fits under the bar without touching it. Pink `#ff8fd4` is the
break only, the one loud thing on the board: a guard spent is worth
hearing about once.

## The eleven

Four beats each: cast (instant, on yourself), worn, the pay, the end or
the other case. Rows 1 to 9; the four element mantras share rows 3 and 4.

### Mantra of Concentration (row 1)

The next interrupt against you fails, then the stance ends (5e,
instant, 30 s recharge, 31 s). Cast: the hoop grows from the top over
the shoulders, the latch last, a glass flash where it shuts; nothing
aimed. Worn: the shut latch while the Mesmer casts; a foe casts an
interrupt at it, the interrupts board's hand ring and thread aimed at
the head. **The break**, the pay: the thread stops at the hoop, the
interrupt's pink cross lands there, the latch flies open, shards go out
(a hex trigger throws in), the hoop flares pink and goes. The cast bar
keeps filling, and the break is also the end: the mantra is spent. The
other case: a knockdown. It is not an interrupt in `status.ts`; the
latch holds nothing, the body goes down, the cast is lost the ordinary
way, and the hoop stays on the fallen Mesmer. Nothing of the mantra's
plays.

### Mantra of Resolve (row 2)

Each interrupt against you fails and costs 5 Energy; under 5 it ends
and the interrupt lands (10e, instant, 20 s recharge, 5 s). Cast: the
same hoop with a mote standing on the latch, the price. Worn: five
seconds only, so the hoop is up for one spell, two at most. **The
toll**, the pay: the cross lands at the hoop and the latch holds; five
motes fall off it down both sides of the hoop and fade before the feet.
Energy spent, nothing gained, nothing broken: the cast goes on, the
stance stays. The other case, under 5 Energy: the latch flies open and
the hoop goes as Concentration's does, and the interrupt lands: the
interrupts board's snap over the hand's cast glow, the cast lost, with
the renderer's own interrupted mark after it.

### Mantra of Flame (row 3)

Fire damage from foes 45% less, and 2 Energy each time (10e, instant,
20 s recharge, 78 s). Cast: the hoop, the ember lozenge last. Worn:
ember on glass under the bar, through most of a fight; the worn mark
carries the read, not the cast. **The light**, the pay: the fire STOPS
at the hoop (the streak ends at r+2, never on the body), the lozenge
lights, and two motes slide from it down into the head under the lilac
glow of a gain: board A's gain, two. The 45% is a smaller number on the
float; nothing carries it. The end: at 78 s the hoop and lozenge fade
over 300 ms, no shards, no flare. Replaced by another stance: it goes as
the new one forms (row 8).

### Mantra of Earth, Mantra of Frost, Mantra of Lightning (row 4)

Flame's beats under their own colour (10e, instant, 20 s recharge,
78 s). Earth: the ochre lozenge lights under an earth hit stopping at
the hoop; the streak is the element's colour and nothing else of the
element's (the Earth boards' stone stays on the Earth boards). Frost:
ice on glass; the pale lozenge keeps its plum edge so it does not vanish
into the hoop, and lit, the flash is what carries it. Lightning: deep
violet with the white fork, the one non-straight line here. The fourth
panel is the four worn side by side at 1.6x: which element the Mesmer is
guarded against is read off the lozenge's colour alone, the hoop is the
same, and each gain is two motes.

### Mantra of Signets (row 5)

+3 armor per signet on your bar, and each signet you use heals you 49
(5e, instant, 20 s recharge, 34 s). Cast: the hoop, then the keeper
pane with the seal dot, the interrupts board's pane with a seal: a
skill, kept. Worn: the +3 per signet is a count the client does not
have and a number the player cannot see; the pane says "signets" and no
more. The pay: the Mesmer uses a signet (the seal on the chest, the
signets board's); the keeper pane gleams and the heal lands green in
the chest: board A's feast, three sheets, Energy-coloured until the
midpoint and green after. The heal event is the mantra's own. The end:
34 s, the fade; replaced, flare and go.

### Mantra of Inscriptions (row 6)

Your signets recharge 34% faster (10e, instant, 20 s recharge, 21 s).
Cast: the hoop, then the keeper pane with two hairlines across it, an
inscription. Worn: the inscribed pane under the bar; the 34% is on no
event and no frame field but the Mesmer's own bar, and the mantra has
no pay beat and must not invent one. **The gleam**, not a pay: while the
Mesmer casts a signet the keeper pane catches light. The frame knows the
cast's skill and the signet's type is the client's catalog: a real
field, no amount, the one bonus look this row gets. The end: 21 s, the
fade. The signets' faster wheels on the bar are the bar's business.

### Mantra of Persistence (row 7)

Your Illusion Magic hexes last 34% longer (5e, instant, 15 s recharge,
21 s). Cast: the hoop, then a sheet drawn out long hung on it, board B's
stretched sheet: time kept, not a skill kept, so it is not a pane. Worn:
the long sheet under the bar, the one charm taller than it is wide, read
apart from the keepers by that alone. The gleam while the Mesmer casts
an Illusion hex (the hand ring, the glyph ring forming on the foe), from
the cast's skill and the catalog's attribute. The end: 21 s, the fade.
The hex on the foe outlasts the mantra by design and wears the hex
board's mark unchanged: Persistence never draws on a foe.

### Elemental Resistance (row 8)

+40 armor against elemental damage, -14 against physical (10e, instant,
20 s recharge, 78 s). Cast: the hoop, then the quartered lozenge, all
four colours muted under glass: "all of them, a little" against the one
lit lozenge of a mantra. Worn: the plate under the bar, 78 s of armor,
nothing else. The pay that is not one: fire lands and the streak stops
at the hoop as every hit on a hoop does, but the lozenge does not light
and no mote moves. The 40 armor is a smaller number; no event. A
physical hit is the same panel with a steel streak and a bigger number.
The other case, replaced: the Mesmer casts Physical Resistance. The
quartered plate flares and goes (an early end, by `endsAt`) as the steel
plate forms on the same hoop. One stance at a time; the renderer sees
the old status drop and the new one start in one tick.

### Physical Resistance (row 9)

+40 armor against physical damage, -14 against elemental (10e, instant,
20 s recharge, 78 s). Cast: the hoop, then the steel plate: the
renderer's stance steel on a glass hoop, the Warrior boards' word for
the body, the one charm with no arcane colour in it. Worn: steel under
the bar; against a Warrior's bar this is the mantra most worth reading
at game zoom, and the steel does it. The pay that is not one: a steel
blow stops at the hoop, nothing lights, nothing moves, the float is
smaller. Cut: no event, no field. The ends, side by side: ran out, the
hoop and plate fading over 300 ms, no shards; ended early, a flare of
pink and gone. Early is replaced or stripped; the end beat cannot tell
those apart and does not try.

## Reads apart

Row 11, the charm frieze at 3.6x: ember, ochre, ice, deep violet with
the fork, and the quartered plate. Four colours and a split: no two the
same hue, and the plate is the only one with an edge inside it. Beside
them the latch, the latch with its mote, the seal pane, the inscribed
pane and the long sheet: bar, bar-and-mote, pane-dot, pane-lines, tall
sheet, five silhouettes before colour, all read at the top of the hoop
under the bar. Against the rest of the Mesmer: a hoop is a stance
(Hex Breaker's or this board's), and the charm says which; a pane at
the slot beside the head is a hex or a held copy, a pane on the hoop's
top is a keeper; deep violet with a fork is lightning, lilac without
one is a hex. The 4v4 at 1 px/unit: a fire streak stopping at a hoop
and two motes dropping into a head, a latch flying open in pink under
an interrupt. Both read at game zoom; the charm's inside detail does
not and need not, colour and the pink do the work.

## The stack

A Mesmer wearing Flame, with a board-A leech pane at the slot beside the
head, a lock at the hand slot, the brass ring at the feet and the hex
halo over the bar (row 11, third panel, 2.4x): five marks, five places.
The lozenge sits at the hoop's top, the one place still free, and the
hoop itself is the stance band the renderer already draws for Hex
Breaker, so stacking a mantra on a Mesmer adds exactly one small mark.

## Floors

Row 10 is the kit on the palest and darkest shipped floors: Flame's
light paying, Concentration's break, Physical worn beside a lock. On
heavenly ground the glass hoop is its plum edge, and the ember and the
steel plate carry on their own. Wet sand is the weak pair: ochre would
be the weak lozenge there (row 4), ember and steel are not, and the
pink of the break is the loudest thing on the board on every floor, as
a guard spent should be. On Training Ground grass the hoop reads as a
hoop and the lozenge as a bead under the bar; the two motes of the light
are the smallest marks and still read by their plum. In the hall the
glass on near-black is at its best, the steel plate brightest, and the
fire streak's stop at the hoop unmistakable.

## Reduced motion

The cast is one frame: the hoop and its charm standing, no growth. The
break holds the latch open with the cross on it for 300 ms, no shards
travelling; the toll holds the five motes standing on the hoop's sides;
the light holds the two motes standing at the head with the lozenge
lit; the gleam is a lit frame of the pane. Worn is a worn frame and does
not move. The end is the fade only, and an early end holds its flare
frame for 300 ms. Nothing shakes anywhere on the board.

## For the renderer

Checked against `origin/main` `packages/game-core/src/skills/effects.ts`,
`packages/game-session/src/wire.ts`,
`packages/game-core/src/skills/catalog/mesmer.ts`,
`apps/web/src/render/combat-feedback.ts`, `skill-signatures.ts`,
`guard-beats.ts`, `arcane-interrupts.ts` and `arena-snapshot.ts` on
2026-12-19.

- **All eleven are instant self stances, category `stance`, one at a
  time.** A new stance drops the old one early. There is no event for
  the replacement: the client sees one status end with `endsAt` still
  ahead and another start in the same tick. Replaced and stripped are
  indistinguishable, and the board's early end (flare and go) does not
  distinguish them.
- **The hoop is the stance band already drawn** (Hex Breaker's,
  `arcane-interrupts.ts`), keyed on the worn status's category. The
  charm is a per-skill-id mark on the same band: no new field.
- **Concentration's break** (`interruptGuard: once`): the interrupter's
  message carries `status-removed` for the mantra and
  `interrupt-missed`. The on-body end beat fires with the early test
  (`BROKEN_EARLY` 0.25 s, `arcane-interrupts.ts:297,388`), Hex Breaker's
  own path. Knockdown is not guarded and plays nothing of the mantra's.
- **Resolve's toll** (`interruptGuard: pay-energy 5`): an `energy-loss`
  on the bearer inside the interrupter's message, stance kept. **No beat
  reaches the on-body renderer today**: `guard-beats.ts` reads only
  `attack-blocked` and `attack-missed`, and `interrupt-missed` is
  stripped from trigger, weapon and area messages on the wire. The toll
  needs a render-only GuardBeats kind for `interrupt-missed`, read the
  way the block beat is, and the five motes are drawn from the amount
  the catalog states, not from the frame. Until then the toll is cut and
  the worn mote on the latch carries it. Under 5 Energy: `status-removed`
  plus `interrupted`, the break's path.
- **The element mantras' light** (`damageTypeTakenMultiplier 0.55`,
  trigger `energy-gain 2`): the gain is its own message under the
  mantra's skill id, so an impact with `energyOnly` plays at the bearer
  (`combat-feedback.ts:143`) and the two motes are board A's gain. The
  `damage` event has no element: the lozenge's colour comes from the
  worn skill id, and the streak's stop at the hoop is the element's
  streak already drawn by the Ether boards, ended at r+2 when the target
  wears a stance. The reduction itself is **cut**: nothing distinct from
  the damage reaches the client.
- **Signets' feast**: a `heal` of 49 under the mantra's id on a signet
  use, the feast's existing path. The armor is **cut**.
- **Inscriptions and Persistence**: no event. The gleam keys on
  `OnBodyFrame.castSkillId` (`arena-snapshot.ts:178`) and the catalog's
  type (signet) or attribute (Illusion Magic): real frame fields, no
  amounts. The recharge and duration bonuses are cut.
- **The resistance stances**: nothing beyond the worn plate. The streak
  stopping at the hoop is the stance band's existing rule, and the
  smaller float is the float's.
- **Expiry fades 300 ms, early end flares**, the stance band's existing
  timings. Nothing here reaches r+8 but the hoop's charm, which sits
  under the bar.

## Out of scope

Boards A (the energy drains, #5438) and B (the steals, #5443), and
board D (the signets, Channeling, Lyssa's Aura, Auspicious Incantation,
Mantra of Recall and the ether and spirit hexes). Fast Casting,
including Mantra of Recovery. The renderer's rings, halo, cues, bars and
floats are drawn here only to put the marks in place; nothing about
them changes. Game code.
