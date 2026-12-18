# Inspiration Magic, the energy drains: signature study (Mesmer slice 5, board A)

The fifth Mesmer slice of the signature visuals epic (#5273), board A
of four: the nine Inspiration Magic skills that take Energy. Power
Drain, Power Leech, Leech Signet and Tease take it by interrupting;
Energy Tap, Energy Drain and Ether Feast take it from a standing foe;
Waste Not, Want Not takes it from a foe doing nothing; Feedback makes
a foe lose it and keeps none. The family's job, in the card's words:
Energy visibly moves from the foe to the Mesmer, and the interrupt
drains read apart from the plain ones. Domination (slice 3) fixed the
readings this board builds on: motes are Energy, motes rising off a
head are Energy lost, motes falling into a head are Energy gained,
motes on a thread toward the caster are Energy received, and the snap
is an interrupt. This board joins them into one shape and varies it.

Board A on one sheet: `scripts/assets/5273-arcane-drains-study.mjs`
draws `5273-arcane-drains-study.png` (1076 by 4627, 1.6 MiB) with the
kit in `scripts/assets/arcane-drain-vocab.mjs`, which builds on the hex
board's `arcane-status-vocab.mjs` (the pane at the slot, the flash, the
steal thread) and #5350's base kit under it (the thread, the motes,
the snap, the seal, the glyph ring, the enchantment ring) and adds the
siphon, the two sources, the split, the flood, the feast, the still,
the leech pane, the strip and the area. Every number on the board is
the catalog's (`packages/game-core/src/skills/catalog/mesmer.ts`,
`statuses/mesmer.ts`) at rank 12, rounded. A family row, then nine
rows of four beats (the cast, the beat or the test, the gain, the
other case), then the floors, the reads-apart row with the stack and a
4v4 at game zoom, and the reduced-motion stills. The study is at 1.4
px per unit, the close-ups at 2.4, the endings at 1.5, the leech pane
at 3.6, the 4v4 at 1, Tease at 0.8 because the area needs the room.

![Arcane drains study](5273-arcane-drains-study.png)

## Family language, continued

Domination's rules hold: the thread is a dead straight double hairline
from hand or seal to the target, the hand ring is a cast and the seal
a signet's, the glyph ring is a mind targeted and forms over the cast,
the snap is two pink hairlines over a cast glow gone grey, and a mote
is a 2.8-unit glass square on plum, one per point of Energy. This board
adds six things and one rule.

- **The siphon** is the family: the thread from the Mesmer's hand to
  the source, the motes riding it back toward the hand, and the gain,
  the motes rising from the hand into the Mesmer's head. Every drain on
  this board is the siphon with a different source, count and ending.
  The thread sags three units at mid-span under the motes, as the hex
  board's steal thread does.
- **The source is the first read.** A plain drain takes from the
  _head_: motes rise off the foe's head in Energy Burn's column and the
  siphon carries them. An interrupt drain takes from the _hand_: the
  snap over the cast glow, the glow torn off into three warm glass
  slivers, and the motes start at the hand. Energy Tap, Energy Drain,
  Ether Feast and Feedback are head drains; Power Drain, Power Leech,
  Leech Signet and Tease are hand drains. Power Leech's trigger is the
  exception that proves it: the spell goes through, so it takes from
  the head with the glow still lit.
- **The split** is the ratio: past the thread's midpoint every mote is
  two sheets side by side (Energy Tap, 2 for 1) or three (Energy Drain,
  3 for 1). What leaves is what the foe lost; what arrives is what the
  Mesmer gained. Nothing else on the board splits.
- **The gain** is motes rising from the hand into the head along a
  short arc, lifted four units, under the health bar at r+8; a mote
  that has gone in is a soft lilac glow at the head. This is Aneurysm's
  reading (motes into the head) turned to come from the thread's end
  instead of from above, because from above it crossed the bar.
  **The flood**: more than ten motes come as two streams side by side
  (Power Drain's 25, Energy Drain's 24, Leech Signet's 13, Power Leech's
  13, Waste Not's and Tease's 12).
- **The feast** is Energy become Health: Ether Feast's three motes rise
  from the hand under the body's rim into the _chest_, not the head,
  turning the health bar's green (`#7ee787`, the renderer's heal float)
  past the halfway mark, and land in a soft green flash. The one drain
  that lands below the head.
- **The still** is a foe doing nothing: an empty grey ring at the hand,
  3.4 units, where a cast glow or a steel arc would be. It is Waste
  Not, Want Not's test made visible before the result, and Tease's
  other case. Waste Not's motes form in the air round the still foe's
  head and gather onto the thread: none rises off the head, because the
  foe loses nothing.
- **The leech** is Power Leech's pane: the hex board's pane at the slot,
  upright and whole, with a cup and two motes rising out of it, and the
  elite's gold edge. The only glyph on a pane that pours upward.
- **The strip** is Feedback: the brass enchantment ring lifts, cracks
  and flies as shards round the body (Shatter Enchantment's beat without
  the spark, since nothing is hurt), then nine motes rise off the head
  and go nowhere. Lost, not stolen: no thread back, nothing at the
  Mesmer.

The rule: **the count is the event's amount, never the catalog's.** A
foe with two Energy gives Energy Drain two motes and two triples; a foe
with none gives nothing, and the renderer gets no event to draw.

## The nine

Rows 1 to 9, each the cast, the beat or the test, the gain and the
other case. Costs, times and recharges are the catalog's.

1. **Power Drain** (5e, 1/4 s, 20 s): interrupt a spell or chant, gain 25. The cast is the hand ring and the thread to the foe's hand, no
   glyph ring (an instant never forms one). The beat is the snap, the
   glow torn and 25 motes starting at the hand, a dense stream. The
   gain is the flood, two streams into the head, the snap gone grey.
   The other case is a swinging foe: no interrupt, no Energy, only the
   cast.
2. **Power Leech** (elite hex, 5e, 1/4 s, 20 s): interrupt a spell or
   chant; for 10 s every spell the foe casts steals 13. The cast is
   Power Drain's with the elite sigil and the leech pane forming at the
   slot. Worn is the pane, 10 s, taking nothing until the foe casts.
   The trigger is the pane lit, the glow unbroken, ten motes off the
   head and 13 on the thread to the Mesmer, the first going in. The
   other case is the interrupt prevented (Mantra of Resolve, Glyph of
   Concentration): the foe was casting, so the hex goes on, pane
   forming, no snap. A foe not casting gets neither.
3. **Energy Tap** (5e, 2 s, 30 s): the foe loses 6 (6.4), you gain 2
   each. The one cast slow enough to show the glyph ring whole. Six
   motes off the head, single under the midpoint, pairs past it, twelve
   into the head as two streams. The other case is a dry foe: nothing
   leaves, no event, only the cast.
4. **Energy Drain** (elite, 5e, 1 s, 20 s): the foe loses 8 (7.6), you
   gain 3 each. Energy Tap's cast with the sigil and the glyph ring
   two-thirds formed; eight motes, triples, 24 as the flood. The other
   case is a foe with two Energy: two motes, two triples, six in.
5. **Ether Feast** (5e, 1 s, 8 s): the foe loses 3, you are healed 56
   each (168). Three motes off the head, single, nothing splits because
   what arrives is not Energy; the feast at the chest and the bar
   filling. The other case is a dry foe: no heal, no event.
6. **Leech Signet** (signet, 1/4 s, 30 s): interrupt any action; if it
   was a spell, gain 13 (12.6). The cast is the seal at the chest, no
   hand ring, the thread from the seal to the foe's hand. The beat on a
   spell is Power Drain's at half the count; the gain is 13 as two
   streams while the seal fades. The other case is an attacking foe:
   the snap over the steel arc and no motes at all.
7. **Waste Not, Want Not** (5e, 1/4 s, 15 s): if the foe is not casting
   or attacking, gain 12. The cast shows the still at the idle foe's
   hand. The test passing is twelve motes forming in the air round the
   head and gathering onto the thread, none off the head. The gain is
   two streams in, the still fading. The other case is a casting foe:
   the thread meets the glow, no Energy, only the cast.
8. **Tease** (elite, 5e, 1/4 s, 20 s), at 0.8x: if the foe is using a
   skill, it and every foe in the area (109 u) are interrupted and you
   steal 4 (0...5) from each. The cast is the sigil and the thread to a
   casting target with a swinging and an idle foe in the area. The
   beat is the area flashing once round the target and every foe in it
   snapped where it was doing something; the idle one has nothing to
   snap and its four motes leave the head. Three threads converge on
   one hand, twelve go in as two streams. The other case is a target
   using nothing: nothing happens to anyone, not even the swinging foe
   beside it.
9. **Feedback** (10e, 1 s, 30 s): the foe loses one enchantment; if one
   was removed, it loses 9 (8.8). The cast has the foe in the renderer's
   brass ring; the strip lifts and shatters it; nine motes rise off the
   head and go nowhere. The other case is a foe with no enchantment:
   nothing removed, nothing lost, no event.

## Reads apart

Row 11. The four endings side by side at 1.5x are the board's reading
test: a plain drain (motes rising off the head), an interrupt drain
(the snap, the slivers, motes leaving the hand), the gain (two streams
climbing into the head), the feast (green into the chest). Four
shapes at four places on the body: above the head, at the hand, from
hand to head, at the chest. The leech pane at 3.6x between Power Flux
and Wastrel's Worry: the cup is the only glyph that pours upward, and
the gold edge is the elite's. Against the rest of the Arcane family:
Energy Burn's column rises and burns pink, this board's never burns;
Aneurysm's motes went in from above, this board's go in from the
hand; the hex board's steal thread is this board's siphon with the
pane as its reason; Arcane Conundrum's payback converges on the hand
from the air, Tease's from three snapped foes.

## The stack

Row 11, third panel: Backfire and Wastrel's Worry fanned up and left
of the slot, Power Leech in front and lit as the foe casts, ten motes
off the head, the brass enchantment ring untouched at the feet, the
hex halo above. Three panes in one slot read as a stack by their fan,
and the gold edge finds the leech. Nothing on this board reaches the
health bar: the loss column stops at 14 units over the head, the gain
and the feast stay under the rim, the panes hang at the slot.

## Floors

Row 10, the kit on the two palest and two darkest shipped floors. The
plum edge on every mote and both hairlines of the thread carry the
family on heavenly ground and wet sand; the glass highlight carries it
on the grass and in the hall, where the columns off and into the heads
are the brightest marks on the board. The snap's pink and the torn
glow's warm slivers hold the hand on every floor. The still's grey
ring has a plum ring under it for the sand. The feast's green is the
health bar's and reads wherever the bar does.

## Reduced motion

Row 12. Each drain is one frame held 300 ms, then the worn frame
(which for every skill but Power Leech is nothing). Energy Drain: the
glyph ring whole, the loss column at mid-height, singles on the near
half of the thread and triples on the far, the flood half-way from
hand to head. Power Drain: the snap, the slivers, the stream the whole
length of the thread, the two streams half-way in. Ether Feast: three
off the head, three on the thread, three green at the chest, the bar
full. Power Leech's trigger: the pane lit, the glow whole, the column
and the thread held, the first motes half-way from hand to head.
Nothing moves, nothing shakes; the count stays one a point.

## For the renderer

Checked against `origin/main` `packages/game-core/src/skills/effects.ts`,
`packages/game-session/src/wire.ts`,
`apps/web/src/render/combat-feedback.ts` and `skill-signatures.ts` on
2026-12-18, and corrected after lead-dev's review of the first draft.

- **No new wire, one render-only field.** Every beat on this board is
  drawn from events the client already gets. There is no `energy-steal`
  event: a steal is an `energy-loss` on the foe followed by an
  `energy-gain` on the caster in the same message, both `{ targetId,
amount }`, both on the wire. `energy-loss` carries what was actually
  lost, never 0. But the client keeps only counts of them: a hit's
  `energyLost` is how many `energy-loss` events landed on it, not their
  sum, and the caster's gain is `energy`, a boolean. The mote count this
  board draws is the amount, so it needs a render-only field on the
  hit: its `energy-loss` amounts summed, beside `healedFor`, which
  already sums `heal` the same way (call it `energyDrained`). Nothing
  is added for the gain; the next bullet cuts it.
- **The gain's count is cut to a draw rule.** No gain amount exists on
  the client and this board asks for none. The streams into the head
  draw from `energy` (true, or no streams) and a count the art owns:
  twice the foe's drained amount for Energy Tap and three times it for
  Energy Drain, which is what the split already says; the sum of the
  hits' drained amounts for Tease; the catalog's flat number for Power
  Drain (25), Leech Signet (13), Waste Not (12) and Power Leech's
  trigger (13). A caster a few points short of full gains less than
  that and the board shows the full stream anyway: the gain floats no
  number, so there is no number for the stream to contradict. Ether
  Feast has no gain to count.
- **Which drains set `energyLossHits`.** A foe that only lost Energy is
  a hit only for an art that sets it. Energy Tap, Energy Drain, Ether
  Feast, Feedback, Power Leech's trigger and Tease set it: their motes
  rise off a body nothing else touched (Feedback's foe is a removal and
  a loss, neither a hit on its own; Tease's idle foe is only a loss).
  Power Drain and Leech Signet do not: a foe that lost Energy to them
  was interrupted, and `hit.interrupted` already makes the hit. Waste
  Not's foe sends nothing and is never a hit; see below.
- **What is cut when the event is missing.** A foe at 0 Energy loses
  nothing and sends no `energy-loss`; the gain is then 0 and sends no
  `energy-gain`; a caster at full Energy sends no `energy-gain` either.
  A trigger with no hits, no Energy and no skill-used plays no impact.
  So every other-case panel is the plain `cast` and nothing more, which
  is what the board draws.
- **Waste Not** is `emptyTarget`: the strike lands on the foe it was
  cast on with no hit and every count 0, and the art draws the still at
  that hand, the thread and the twelve motes when `energy` is true, and
  nothing when it is false (the test failed: the cast only). Power
  Drain's and Leech Signet's gain after an interrupt plays on the
  interrupted hit, the streams from `frame.caster` toward the head, so
  neither needs `energyOnly`.
- **The source.** The interrupt is `hit.interrupted`, set from
  `interrupted` and `attack-interrupted` events (`{ targetId,
skillId }`). The hand drains draw the snap and start the siphon at the
  foe's hand when `hit.interrupted` is true, at the head otherwise
  (Power Leech's trigger, Tease's idle foe). There is no interrupt hook:
  it is the `impact` on the interrupted foe, as slice 3's Power Spike
  draws it. Leech Signet's attack case is `hit.interrupted` with no
  `energy-loss`: the snap over the swing and no motes.
- **Power Leech worn** is `onBody` for the `power-leech` status
  (`statuses/mesmer.ts`: `bearer-casts-spell`, `energy-steal` 13; the
  10 s is the skill's). The trigger is an `impact` on the bearer keyed
  on `mesmer.power-leech` with an `energy-loss` hit, which is how the
  hex board's triggers already arrive and why it sets `energyLossHits`;
  the pane's flash is the hit, the thread runs to the status's
  `casterId` when on screen. The prevented interrupt is a message with
  `energy-loss`-free `status-applied` and no `interrupted`: the pane
  forms, no snap.
- **Tease** is `impact` on every foe in the splash (`AREA_IN_THE_AREA`,
  109 u), each with its own `energy-loss` and `interrupted` or not. The
  area flash is `groundPulse` at the target, once, as Chaos Storm's
  pulse is. The caster gets one `energy-gain` per foe (three of 4, in one
  message), which the client folds into the one `energy` flag; the two
  streams draw from the sum of the hits' drained amounts, as above.
- **Ether Feast's gain** is a `heal` on the caster (`{ targetId,
amount }`), not an `energy-gain`: the feast draws from the heal hit
  and the existing `healed` count, green, into the chest. The renderer
  already floats the heal number; the feast is the shape under it.
- **Feedback** is `status-removed` (`{ targetId, statusId }`) on the
  foe then `energy-loss`: the strip draws from the first (the removed
  status's category is the catalog's), the motes from the second. No
  enchantment: neither event, cast only.
- **The blue float.** `energy-loss` already floats "−N energy" in blue
  over the foe (`combat-feedback.ts`, `combat-readouts.ts`); the board
  leaves it to the renderer and draws no number. `energy-gain` has no
  float today, and this board asks for none: the streams into the head
  are the gain's whole readout.
- Nothing here reaches r+8; the health bar, the cast bar and the hex
  halo stay clear. Reduced motion holds each drain at its 300 ms frame.

## Out of scope

Boards B (the enchantment and hex steals), C (the mantras and the
resistance stances) and D (the signets, Channeling, Lyssa's Aura,
Auspicious Incantation, Mantra of Recall and the ether and spirit
hexes); Fast Casting; the renderer's halo, cast bar and floats
themselves; mechanics and sound.
