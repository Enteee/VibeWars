# Arcane steals: the enchantment and hex steals (Mesmer slice 5, board B)

Study for #5273, Mesmer slice 5, Inspiration Magic, board B: Inspired
Enchantment, Revealed Enchantment, Inspired Hex, Revealed Hex, Drain
Enchantment, Discharge Enchantment, Drain Delusions and Extend
Conditions. The board is `5273-arcane-steals-study.png`, made by
`scripts/assets/5273-arcane-steals-study.mjs` from
`scripts/assets/arcane-steal-vocab.mjs`, which stacks on board A's
`arcane-drain-vocab.mjs` and the interrupts board's
`arcane-lock-vocab.mjs`. Board A (#5438, `5273-arcane-drains-study.md`)
drew the energy drains and set the siphon; this board is what happens
when the thing taken is a status, not Energy.

The family's job here: **a status visibly leaves one body and lands as
something else.** A stolen enchantment or hex pays Energy; a copied
skill lands in the Mesmer's hand; conditions stretch from one foe onto
the foes beside it. Every look is the siphon with a different thing at
the far end. Numbers are the catalog's at rank 12
(`packages/game-core/src/skills/catalog/mesmer.ts`), rounded; where the
game differs from the wiki, the game wins (Extend Conditions spreads,
Inspired and Revealed are twins).

Floors: board A's four. Marks were checked on heavenly ground, wet sand,
Training Ground grass and the hall (row 9).

## Family language, continued

Board A's rules hold: the thread is a dead straight double hairline from
the Mesmer's hand, sagging three units at mid-span under what it
carries; a mote is a 2.8-unit glass square on plum, one per point of
Energy; past the midpoint a mote is `split` sheets side by side; more
than ten arriving come as two streams into the head; Energy become
Health goes green into the chest. Board A's first read was where the
motes _leave_: the head for Energy, the hand for a cast. This board adds
a third source, the status itself, and six things.

- **The lift** is the status leaving the body. An enchantment is the
  renderer's brass ring lifting off the feet and cracking, board A's
  strip (Feedback's beat) with a thread on it. A hex is the hex board's
  pane leaving the slot beside the head and breaking, the shards
  falling, without the trigger's pink spark: nothing is hurt. Ring or
  pane is the first read of every row.
- **The thread ends on the status**, never on the head. For an
  enchantment, the thread runs to the ring's point nearest the Mesmer,
  which lights; for a hex, to the slot. A thread ending on the ring is
  a steal; a thread ending on the head is a drain. That is how Drain
  Enchantment and Energy Drain read apart at the cast, before anything
  breaks.
- **The pay** is what the removal paid: motes forming _in_ the crack,
  at the ring's lit point or at the slot, and riding the thread to the
  Mesmer's hand, then board A's gain into the head. Nothing rises off
  the foe's head: the foe's Energy is its own. Drain Delusions is the
  one exception, and it is the row that says so.
- **The copy** is Inspired and Revealed: the interrupts board's
  borrowed pane, clear glass with the foe's team dot, born in the crack
  behind the motes and riding the same thread to the Mesmer's _hand
  slot_, small while it travels. Held there for its 20 s it gets the
  one mark this board adds to it: a hairline under the pane, brass for
  an enchantment, the halo's violet for a hex. The dot is always the
  enemy's colour, whichever body the status came off: a hex on an ally
  was a foe's spell. Motes are Energy; a pane is a skill.
- **The mend** is a hex taken off an ally: the same pane lift from a
  blue body, the renderer's violet halo going out as the pane breaks.
  The first Mesmer thread on any board that ends at an ally, and cast
  on yourself it is the shortest thread there is, from the hex slot on
  the body's right to the hand slot on its left.
- **The discharge** is the lift with nothing paid: the ring cracks and
  its shards drop straight down round the body to the hex board's dust
  at the feet. No thread back, nothing forming in the crack. Feedback's
  shards flew and its motes went nowhere; Discharge's fall. Grounded,
  not stolen.
- **The stretch** is Extend Conditions: from the target's head a thread
  to each nearby foe's head, the Mesmer at neither end (the first thread
  on a Mesmer board that does not touch the Mesmer), the area's flat
  ring under them once, and riding each thread glass sheets drawn out
  long, longer the farther they go. A mote is Energy, a pane is a
  skill, a stretched sheet is a condition's time.

The rule: **motes come from where the Energy came from.** Off the head
when the foe lost Energy (`energyLost`), out of the crack when the
removal paid (a removal on the hit and the frame's `energy`). A row that
draws both, Drain Delusions, draws both.

## The eight

Each row is four panels: the cast, the lift or the test, the gain, the
other case. Rows 2 and 4 are the twins' rows and spend their panels on
what the first of each pair had no room for: the copy's life, and the
steal cast on yourself.

1. **Inspired Enchantment** (10e, 1 s, 0 s): remove an enchantment from
   the foe, gain 13 (12.6), and for 20 s the skill is that enchantment.
   The thread to the ring; the lift with ten motes born in the crack and
   the copy behind them; the flood of thirteen into the head and the
   copy held at the hand slot, brass hairline. No enchantment: nothing
   removed, nothing gained, no copy, no event; the cast alone.
2. **Revealed Enchantment** (10e, 1 s, 0 s): Inspired Enchantment's twin
   in this game, the same numbers and the same art. The row is the
   copy's life at 2.4x: the held pane flashing once as the Mesmer casts
   the stolen enchantment (what plays next is that enchantment's own
   art); the copy spent, the lock board's clear, a glint going out with
   no shards and no dust because nothing was on the Mesmer; the copy
   expiring at 20 s, the glass thinning to nothing and the same glint;
   and the twins at game zoom. If Revealed ever gets its GW1 self it
   gets its own tint, not a new shape.
3. **Inspired Hex** (5e, 1 s, 0 s): remove a hex from an ally, gain 9
   (8.8), and for 20 s the skill is that hex. The mend: the thread to a
   blue body's hex slot; the pane breaks, the halo goes out, nine motes
   born at the slot and the copy behind them with the foe's dot; nine
   into the head, one stream, and the copy held, violet hairline. A
   clean ally: nothing removed, nothing gained, no event.
4. **Revealed Hex** (5e, 1 s, 0 s): Inspired Hex's twin. The row is the
   shortest steal at 2.4x, cast on yourself: the hand ring with no
   thread, both ends at one body; the pane breaking off the Mesmer's
   own slot and the motes and the copy crossing the body, hex slot to
   hand slot, a head wide; the nine into the head and the copy held;
   then the stolen hex cast at a foe on the hex board's cast, the held
   pane flashing as it goes.
5. **Drain Enchantment** (5e, 2 s, 20 s): remove an enchantment; if one
   was removed, gain 15 (15.2) Energy and 104 Health. The full meal: the
   two-second cast with the glyph ring forming as a drain's does, the
   lift with no copy, and the one gain that lands in both places, the
   flood into the head and the feast into the chest, the health bar
   jumping. No enchantment: neither the Energy nor the Health.
6. **Discharge Enchantment** (10e, 1 s, 15 s): remove an enchantment;
   if the foe is hexed, recharge 44 % faster. The discharge: the ring
   cracks and its shards drop to dust at the feet, no thread back, no
   motes. The hexed case is the same art with the foe's halo and pane
   left standing; the faster recharge is the Mesmer's own bar and the
   board fakes no tell, since nothing on the hit says hexed.
7. **Drain Delusions** (5e, 1/4 s, 12 s): remove one Mesmer hex; if one
   was removed, the foe loses 4 (4.2) and the Mesmer gains 4 for each.
   It takes only panes: a Mesmer hex wears one, a Necromancer's or an
   Elementalist's wears the dark or the fire marks. The pane breaks and
   the halo goes out, and this is the one row where motes also rise off
   the head, board A's take, the foe's own four; past the midpoint each
   is four sheets, the family's widest split, and sixteen flood the
   head. A foe whose hex is not a Mesmer's: cast only.
8. **Extend Conditions** (elite, 5e, 1/4 s, 5 s): spread all of the
   target's conditions to the foes near it, 81 % longer, 30 s at most.
   The stretch: the elite's gold sigil at the cast and the thread to the
   target's head; the threads head to head to each nearby foe with the
   sheets drawn out on them; the sheets settling over each foe's head as
   the renderer's own cues light on them. The target keeps what it had:
   copied, not moved. Nobody near, or no conditions: the cast alone.

## Reads apart

At 1.5x, four endings side by side (row 10): the ring pay, motes born in
a brass crack with the copy behind; the pane pay, born at the slot with
the halo out; the discharge, shards dropping with no thread; the
stretch, sheets drawn long between two heads. No two start at the same
place, and none starts at the head: that is how every row here reads
apart from every row on board A at a glance. Against the rest of the
Mesmer: a thread to a ring is this board, a thread to a head is a
drain, a thread to a hand is an interrupt, a pane riding toward the
Mesmer is a copy (this board or a thievery), a pane riding away is a
hex being cast.

## The stack

A Mesmer holding a copy beside a lock on the same hand slot, under Hex
Breaker's band, inside the brass ring and under the violet halo with a
pane at the hex slot (row 10, third panel, 2.4x): the copy's hairline
is the one new mark, and it sits under the pane where nothing else
goes. The lock board's rule holds: one hand slot, the entries side by
side, the fan behind.

## Floors

Row 9 is the kit on the palest and darkest shipped floors: a ring lift
paying with the copy riding, a hex mended off an ally, a discharge
settling, a stretch between two foes. Brass on wet sand is the weak
pair, and the cracked ring reads there by its gaps and its dust by the
plum edge; the pane lift and the violet going out carry everywhere. The
hairline under the held pane is the smallest mark on the board and
still reads at the hand slot on grass; at game zoom it does not and
need not, the clear pane is the message.

## Reduced motion

Each steal holds its one frame for 300 ms: the lift at the crack with
the motes and the copy standing on the thread, no travel; the gain as
the motes standing at the head and the copy already held; the discharge
as the shards at the feet; the stretch as the sheets standing on the
threads. The held pane and its hairline are a worn frame and do not
move. Nothing shakes anywhere on the board.

## For the renderer

Checked against `origin/main` `packages/game-core/src/skills/effects.ts`,
`packages/game-session/src/wire.ts`, `packages/game-core/src/skills/stand-in.ts`,
`apps/web/src/render/combat-feedback.ts`, `skill-signatures.ts` and
`apps/web/src/ui/echo-strip.ts` on 2026-12-18.

- **No new wire and no new render-only field.** Every beat keys on
  what the hit or the frame already carries: `removedEnchantments` and
  `removedHexes` on the hit (from `status-removed`, sorted by the
  status's category), `energyLost` on the hit (from `energy-loss`),
  `applied` on the hit (from `status-applied`), `healed` and
  `healedFor` on the caster's hit (from `heal`), and the frame's
  `energy` (from `energy-gain` on the caster). Drain Delusions' split
  wants the foe's drained amount; that is the `energyDrained` sum board
  A already asked for, and until it lands the split draws four.
- **Every art here sets `removalHits`.** A removal alone adds counts to
  a body that already has a hit and never makes one, so without it a
  bare Inspired Enchantment has no hit and no impact. With it the
  removed-from body is the hit, ally or foe or the caster itself
  (Revealed Hex on yourself), as `holy-vow.ts` already does for the
  Monk strips. Drain Delusions also sets `energyLossHits` so its take
  draws when the removal paid.
- **The lift is the removal.** `removedEnchantments > 0` draws the
  ring lift, `removedHexes > 0` the pane lift, at the hit. Nothing in
  the event says which enchantment or which hex: the catalog decides
  the category and the art draws the family's ring or pane, never the
  specific status's own worn mark breaking. The renderer's own worn art
  for that status disappears with the snapshot, which is the body
  going bare.
- **The pay is the frame's `energy`.** `energy-gain` on the caster sets
  the flag and no amount reaches the client, so the mote count is a
  draw rule, as board A's gain is: the catalog's number at the caster's
  rank is not on the client either, so the count is the flat 13
  (Inspired and Revealed Enchantment), 9 (Inspired and Revealed Hex),
  15 (Drain Enchantment) and four times the drained amount (Drain
  Delusions). A caster near full gains less and the board shows the
  full stream; the gain floats no number, so nothing contradicts it.
  `energy` false with a removal (a full caster) draws the lift and the
  thread with no motes on it: the status still left.
- **The copy is not an event.** `copy-removed` goes through `standIn`
  and pushes nothing; the only thing on the wire is the caster's own
  bar slot with `copyEndsAt` and `copySeconds`, and a client receives
  only its own bar. So the client already shows the copy to its owner,
  as the bar's echo strip and tooltip line, and nothing to anyone else.
  The held pane on the body for every viewer is an entry in the
  interrupts board's lock map, made from the Inspired or Revealed
  `impact` whose hit has a removal: the message's caster holds a copy
  for the catalog's 20 s, tinted by which count was non-zero, the dot
  from the hit's team. That is how the thieveries' borrowed pane is
  already made, from a message rather than a status. The copy riding
  the thread is the impact's own beat; the flash at the slot when the
  copy is cast keys on a `skill-used` whose `skillId` is the stolen
  skill while the entry is live, and the clear on the entry ending,
  spent or expired, which the map cannot tell apart and the art does
  not need to.
- **The mend's hit is an ally.** Inspired Hex targets `single-ally`;
  `removalHits` makes the ally the hit, and the renderer's halo goes
  with the snapshot. The dot on the copy is the enemy team's colour by
  rule, not from the hit, because the hex's caster is not on the
  removal.
- **Revealed Hex on yourself** is a frame whose hit is `frame.caster`:
  the pane lift at the body's slot, the pay from the slot to the hand
  slot of the same body, the thread a head wide. Nothing special on the
  wire; the art must not assume the hit and the caster differ.
- **Drain Enchantment's Health** is a `heal` on the caster, as Ether
  Feast's is: the feast draws from the caster's `healed` hit into the
  chest while the flood draws from `energy` into the head. The renderer
  floats the heal number; the board draws no number anywhere.
- **Discharge's hexed case is cut.** `enchantments` is read from the
  snapshot onto the hit; there is no `hexes` beside it, and the faster
  recharge is a bar change on the caster with no event. A render-only
  `hexes` count would be cheap and this board does not ask for it: the
  recharge is the readout, on the bar, and the discharge draws the same
  on a hexed and a clean foe.
- **Drain Delusions' "Mesmer hex only"** is the catalog's
  `profession: "mesmer"` on the removal; the client sees only whether a
  hex was removed. A Necromancer hex on the foe gives no
  `status-removed`, no `energy-loss`, no `energy-gain`: cast only. When
  it removes, `removedHexes` draws the pane lift and `energyLost` the
  take off the head, and the frame's `energy` the four-split flood.
- **Extend Conditions** is `spread-conditions`: each nearby foe gets an
  ordinary `status-applied` with the longer duration, so each is a hit
  with `applied` (the condition ids), and the sheets per thread are the
  length of `applied`. The target itself sends no event, and the skill
  has no `area`, so without help `frame.at` would be the first foe it
  spread to, never the target. The art sets `emptyTarget`: the
  `skill-used` target is then a hit unconditionally (never the caster),
  and it is the one hit with no `applied`; every spread foe has some.
  The cast thread ends on that hit's head, the threads run from it to
  each hit with `applied`, and the area's flat ring is one `groundPulse`
  under it, not at `frame.at`. With no hit carrying `applied`, nobody
  near or a target with no conditions, the plain `cast` alone, which
  carries the elite's sigil. The extension's amount is on no event and
  the stretch's length is a fixed shape, not a measure.
- **The twins** are the same art under two skill ids; the signature
  table lists both. Nothing on the wire distinguishes them.
- **Floats.** `energy-loss` already floats blue over Drain Delusions'
  foe and `heal` green over Drain Enchantment's caster; `energy-gain`
  has no float and this board asks for none. `status-removed` floats
  nothing today and the lift is its readout.
- Nothing here reaches r+8 but the held pane, which sits where the lock
  board already put it. Reduced motion holds each steal at its 300 ms
  frame.

## Out of scope

Board A (the energy drains, #5438), board C (the mantras and the
resistance stances) and board D (the signets, Channeling, Lyssa's Aura,
Auspicious Incantation, Mantra of Recall and the ether and spirit
hexes). Fast Casting. The renderer's rings, halo, cues, bars and floats
are drawn here only to put the marks in place; nothing about them
changes. Game code.
