# Arcane economy: the signets, the self enchantments and the ether hexes (Mesmer slice 5, board D)

Study for #5273, Mesmer slice 5, Inspiration Magic, board D: Signet of
Humility, Hex Eater Signet, Ether Signet, Signet of Recall, Channeling,
Lyssa's Aura, Auspicious Incantation, Mantra of Recall, Ether Lord,
Ether Phantom, Spirit of Failure and Spirit Shackles. The board is
`5273-arcane-economy-study.png`, made by
`scripts/assets/5273-arcane-economy-study.mjs` from
`scripts/assets/arcane-economy-vocab.mjs`, which stacks on board C's
`arcane-mantra-vocab.mjs`, and through it on board B's
`arcane-steal-vocab.mjs`, board A's `arcane-drain-vocab.mjs` and the
interrupts board's `arcane-lock-vocab.mjs`. Board A (#5438,
`5273-arcane-drains-study.md`) set the mote and the gain: Energy is a
tiny glass square, and Energy gained rises into the head. Board B
(#5443, `5273-arcane-steals-study.md`) set the pane as a skill and the
sheet drawn out as time. Board C (#5460, `5273-arcane-mantras-study.md`)
set the hoop and the seal. This board is the rest of the Mesmer's
Energy economy: skills that promise Energy later, skills that spend it
now, and hexes that make the foe's Energy leak.

The family's job here: **a purse at the chest for Energy promised, and
one rule for how it is paid.** Every Energy enchantment on the board
puts a glass square at the chest, inside the brass ring, and fills it
with what it promises; when the promise is kept the purse cracks and
its motes rise into the head, board A's gain in two columns. Everything
else is a reuse: the seal for a signet's cast, the lock board's pane for
a skill disabled, the hex board's pane at the slot for a hex, the
trickle and the leak for a regeneration worn. Numbers are the catalog's
at rank 12 (`packages/game-core/src/skills/catalog/mesmer.ts`),
rounded; where the game differs from the wiki, the game wins (Humility
charges its own price with or without an elite to take, Hex Eater
skips unhexed allies).

Floors: board A's four. Marks were checked on heavenly ground, wet sand,
Training Ground grass and the hall (row 13).

## Family language, continued

Row 0, at 1.6x. Everything here is in `arcane-economy-vocab.mjs`; the
mote, the gain, the pane, the sheet, the hoop and the seal are the
earlier boards'.

- **The purse** (panel 0). A glass square 9 units across at the chest,
  the seal's place, plum edged, inside the brass ring. It is what an
  Energy enchantment promises, and its contents are the promise: a grid
  of tiny motes is Energy to be paid (Mantra of Recall, gold edged for
  the elite; Signet of Recall, with a long sheet beside it for the six
  seconds of debt first), a pane with one mote beside it is a skill
  whose cost comes back (Auspicious Incantation), one mote in a plum
  ring is Energy per foe in the area (Channeling), four tiny motes in a
  gold column are four pips (Lyssa's Aura). A tiny mote is 1.1 units,
  five to a row, twenty-two behind Recall's glass.
- **The sealed lock and the price** (panel 1). The lock board's grey
  pane at the foe's hand slot, gold edged, with the seal's violet
  diamond on it: Signet of Humility's disable, an elite locked by a
  signet. The price is the same seal gone grey at the Mesmer's own
  chest and a short grey shutter across its own hand slot: its own
  skills shut, briefly. Domination's lock, for comparison, carries the
  frozen pink snap: an interrupt did that one.
- **The four glyphs** (panel 2). The hex board's pane at the slot beside
  the head, lilac halo over the bar as every hex, and in the pane one of
  four plum glyphs: a crown of three squares over a bar (Ether Lord,
  Energy taken as a crown), an empty mote, the plum outline of one with
  nothing in it (Ether Phantom, Energy that is not there), a steel slant
  that misses the square at its foot (Spirit of Failure, a swing gone
  wrong), two plum bars over a mote (Spirit Shackles, the shackle and
  what each swing costs).
- **The trickle, the leak and the payout** (panel 3). The trickle: one
  mote at a time rising from the purse into the head, a loop, a
  regeneration worn. The leak: one mote at a time rising off the head
  and fading, a loop, a degeneration worn; it is board A's loss, slowed
  to a drip. The payout: the purse cracks and fades and its motes rise
  into the head in two columns, past ten in a flood, board A's gain
  with a source.

Colour: glass `#f7ecff`, pane `#d9a9ff`, plum `#4e2466` on every edge,
mote `#e6c8ff`, violet `#b35fe0` for the seal's diamond, grey `#a99ab8`
for a skill gone, gold `#d4a72c` for the elite, brass `#e8c27a` for the
enchantment ring. Steel is Failure's swing only, borrowed from the
stances. Nothing on the board is red or blue; pink is the flash only;
nothing shakes.

## The twelve

Rows 1 to 12, four beats each: the cast, worn, the pay, and the end or
the other case.

### Signet of Humility (row 1)

3 s cast, 20 s recharge, no cost; the foe's elite is disabled 13 s and
the Mesmer's own non-Mesmer skills 4 s, elite or none. The cast is the
seal at the chest and the thread of thought to the foe's hand slot,
where the sealed lock forms gold edged; behind the seal the Mesmer's
own shutter is already drawing shut. Worn: the foe carries the lock
13 s, grey glass, gold edge, the seal's diamond where Domination's
locks carry the snap; the Mesmer wears the price, the seal grey at the
chest and the shutter across its own slot, 4 s. The price alone: a foe
with no elite gets no lock, and the Mesmer's shutter closes all the
same (`skill-disabled` twice, or once). The end: at 4 s the shutter
clears, grey to glass to nothing, and the grey seal goes; the foe's lock
thins over its 13 s and clears the same way. Two ends, nine seconds
apart.

### Hex Eater Signet (row 2)

Touch, 1 s, 15 s recharge, no cost: one hex off the touched ally and
off each adjacent hexed ally, ~3 Energy per hex. The cast is the Mesmer
adjacent to the ally, the seal at its chest and a thread to the touched
ally's slot where its hex pane hangs. The lift is board B's mend on
every blue body at once: each pane leaves its slot and cracks, each
halo goes (`status-removed` per ally). The pay: motes form in each
cracked pane, three a hex, and ride to the Mesmer's head, not the hand:
the hexes paid Energy, not a copy. One `energy-gain` for the lot, so
the count is the catalog's per hex times the allies whose
`status-removed` arrived. The other case: the ally wears nothing; the
thread arrives, nothing lifts, nothing pays, the seal fades and the
signet recharges all the same. The game skips unhexed allies where the
wiki reads as if any ally paid; the board draws the game.

### Ether Signet (row 3)

Self, 1 s, 45 s recharge, no cost: under 9 Energy, gain 18; at 9 or
more, nothing, and it recharges all the same. The cast is the seal at
the chest and the cast bar, aimed at nobody. The gather begins:
eighteen motes form in a ring round the head, out of the air, twelve
units off, board A's loose forming (Waste Not, Want Not), Energy from
nowhere. The gather falls in: the ring closes on the head in three
waves of six and the head glows lilac as they go in (`energy-gain`, 18,
under the signet's id): a ring, not two columns, because these motes
had no hand and no purse to start from. The other case: at 9 Energy or
more nothing fires; the seal fades over its last half second with no
motes anywhere. There is no event for the empty case but the
`skill-used` that reaches the client, which is exactly what the frame
should show.

### Signet of Recall (row 4)

Self, 0.25 s, 20 s recharge, no cost: -4 Energy regeneration 6 s, and
when it ends, gain ~19. A quarter-second cast: the seal forms at the
chest and, instead of fading, becomes the purse: nineteen tiny motes
behind glass, the seal's diamond left as a watermark, and a long glass
sheet standing beside it, the time. No brass ring: a signet's effect is
not an enchantment. Worn, the debt: the sheet shortens as the time
runs; the leak rises off the head, a mote at a time. The payout: at 6 s
the purse cracks and fades and its nineteen motes rise from the chest
into the head in two columns, the flood (`energy-gain` and
`status-expired` together). The end: the last motes go in, the head
glows, nothing is left at the chest. A Mesmer who dies before 6 s
never sees it: the status goes with the body and nothing is paid.
Signet of Recall cannot end early otherwise: no foe strips a signet's
effect.

### Channeling (row 5)

Enchantment 5e, 1 s, 10 s recharge, 46 s: whenever you cast a spell,
gain 1 Energy per foe in the area. The cast is the renderer's brass
ring forming at the feet and the purse forming at the chest with one
mote in a plum ring, the ring being the area; a spell on yourself, so a
cast bar and no thread. Worn: 46 s of brass and the purse, nothing
moving. The tithe, at 1 px/unit: a spell at one foe with four in the
area (the flat lilac ring, 109 units, board A's area); a mote forms
loose beside each foe's head and flies into the Mesmer's head: four,
one `energy-gain`. The foe outside the ring pays nothing; nobody loses
anything. The end: at 46 s the ring and the purse fade together,
board B's lift, and the purse goes with the ring and pays nothing,
which is the point of a purse that holds one mote.

### Lyssa's Aura (row 6)

Elite enchantment 5e, 1 s, 30 s recharge, 10 s: +4 Energy regeneration;
a spell at a foe renews the duration. The cast is brass and gold rings
and the purse, gold edged, with four tiny motes in a column: four pips.
Worn: the trickle, one mote at a time rising from the purse's top into
the head, a loop. The renew: a spell at a foe and the aura's duration
resets to 10 s. The game emits nothing for it, only the status'
`endsAt` moves: the purse flashes once when the client sees `endsAt`
jump ahead while the status stays, a render-side join on a real frame
field, and the trickle carries on. The end: 10 s with no spell at a
foe, and the rings and the purse fade; the last trickle mote goes in
and the loop stops. Stripped early, the same fade behind board B's
lift. Lyssa's Aura refunds nothing: its purse was never full, only
running.

### Auspicious Incantation (row 7)

Enchantment 5e, 1 s, 20 s recharge, 20 s: your next spell is disabled
6 s longer and you gain 182% of its cost. The cast is the brass ring
and the purse holding a small pane (a skill, the next one) with a mote
beside it (its cost, back) and a grey hairline under the pane (the
longer recharge to come). Worn: up to 20 s of waiting for a spell; the
purse is the
only mark. A Mesmer wearing Auspicious and one wearing Channeling
differ by what is behind the glass, read at 2.4x and above; at game
zoom both are a purse on brass. The payout: the next spell is cast and
the purse pays as it leaves: the ring goes, the purse cracks, and nine
motes rise into the head for a 5-Energy spell (182%, rounded). Nothing
forms at the hand: the extra 6 s is added to the spell's recharge
(`simulation.ts`), not a disable, and no `skill-disabled` is sent. The
bar's own recharge sweep simply runs 6 s longer; the body carries no
mark for it. The end: nothing at the chest, no ring. The purse is spent:
Auspicious ends when it pays, and if the 20 s run out first it fades
and pays nothing.

### Mantra of Recall (row 8)

Elite enchantment 10e, 1 s, 30 s recharge, 20 s: when it ends, however
it ends, gain ~22 Energy. In the game Mantra of Recall is an
enchantment, not a stance: brass and gold rings, not board C's hoop.
The purse forms at the chest already full: twenty-two tiny motes behind
gold-edged glass. The name says mantra; the body says enchantment,
which is the truth. Worn: the full purse on brass and gold for 20 s.
The glass thins as the time runs (`endsAt`) but the motes stay: the
Energy is owed whatever happens. Beside Signet of Recall's purse there
is no sheet: this one does not need the time to run out. The payout:
at 20 s the purse cracks and fades and twenty-two motes rise from the
chest into the head in two columns, the flood (`energy-gain` and
`status-expired`, the same tick, two entries). The largest single gain
on any Mesmer
board, and it is the Mesmer's own. The other case, stripped: a foe's
thread, the brass ring lifting and cracking (board B's lift), and the
purse paying all the same, its motes rising through the falling shards
(`energy-gain` and `status-removed`). Death is the one end that pays
nothing: the status goes with the body, no `energy-gain` and no end
event is sent, and nothing is drawn, as with Signet of Recall.

### Ether Lord (row 9)

Hex 5e, 2 s, 20 s recharge: you lose all Energy; 9 s: the foe -3 Energy
regeneration, you +3. The cast is the hex board's cast (hand ring,
thread to the slot, the pane forming with its crown) and the Mesmer's
own head shedding every mote it has: `energy-loss` on the caster, all
of it, under the hex's id. Board A's loss, turned on yourself: rising
motes are Energy lost, whoever's head. Worn: 9 s of two loops. The foe
wears the crown pane and the leak; the Mesmer wears the trickle, a
mote at a time rising into its head from the chest, with no purse and
no ring: the Mesmer's half (`ether-lord-regeneration`) is a skill
effect, worn bare. The two halves at 2.4x: the crown over the leaking
head on the right, the trickle climbing on the left. There is no pay
beat: the pips are the pay, and both loops are keyed on their worn
status, not on an amount. The end: at 9 s the pane fades, the halo
goes, both loops stop. Stripped early, the same fade behind board B's
lift, and the Mesmer's half ends with it. Nothing is paid at the end:
Ether Lord was paid in advance, by the Mesmer.

### Ether Phantom (row 10)

Hex 5e, 1 s, 10 s recharge, 10 s: -1 Energy regeneration; if it ends
early, the foe loses ~4 Energy. The cast is the hex board's cast, the
pane forming at the slot with an empty mote drawn in dashes. Worn: 10 s
of the smallest leak, one pip: a single mote rising off the head and
fading, slowly, then the next. The empty mote in the pane is the
promise: remove this and it costs you. The pay, ended early: the foe's
monk removes it (the thread from the right, board B's lift: the pane
leaves the slot and cracks) and four motes rise off the foe's head and
go nowhere (`energy-loss` with `status-removed`): lost, not taken; the
Mesmer gains nothing. The end, on time: at 10 s the pane fades and the
halo goes, and nothing is paid: the foe sat it out. Ether Phantom's
wager is drawn in the two end panels: break it and pay, or carry it
and leak.

### Spirit of Failure (row 11)

Hex 15e, 3 s, 20 s recharge, 30 s: the foe has a 25% chance to miss;
each miss, you gain ~3 Energy. The cast is the longest on the board:
the hex board's cast and the pane forming with a swing past a mote, a
steel slant that misses the square at its foot. Steel is the body's own
colour, borrowed from the stances: this hex is about attacks. Worn:
30 s on an attacker; the foe swings (the renderer's steel arc) at an
ally and hits, nothing happens three times in four; the pane hangs at
the slot, the halo over the bar, and the glyph is the only thing on the
body that says the odds are now against it. The pay: the swing misses
(`attack-missed`, the renderer's float), the pane flashes, and three
motes form at the foe's hand, where the swing went astray, and fly to
the Mesmer's head: a siphon without a thread (`energy-gain` under the
hex's id; the caster is the Mesmer). The end: at 30 s the pane fades
and the halo goes; nothing is paid at the end or when stripped. Spirit
of Failure pays only on the miss, and a foe that stops attacking pays
nothing at all, which is what the Mesmer wanted anyway.

### Spirit Shackles (row 12)

Hex 10e, 3 s, 8 s recharge, 17 s: whenever the foe attacks, it loses
5 Energy. The cast is the hex board's cast, the pane forming with two
plum bars over a mote. The shortest recharge on the board: a Mesmer
can keep two foes in them. Worn: 17 s; nothing moves while the foe does
not attack, the pane is the only mark. The pay: the foe swings (the
steel arc) and the pane flashes; five motes rise off its head and fade,
`energy-loss`, lost, not taken. The Mesmer gains nothing and no thread
is drawn: Shackles punish, Failure pays; rising motes are the foe's
loss on every Mesmer board. Reads apart, at 2.4x, in the row's last
panel: Failure's slant past a mote, Shackles' two bars over a mote. A
slant is an attack that went wrong; bars are a cost. Both carry a mote
at the bottom, both are about Energy and attacks, and the top half says
which way the Energy goes.

## Reads apart

Row 14. The five purses at 2.4x, left to right: full of motes with
gold (Mantra of Recall), full with the diamond and the long sheet
(Signet of Recall), a pane and a mote (Auspicious Incantation), one
mote in a ring (Channeling), four in a column with gold (Lyssa's
Aura). Two full purses, told apart by gold against the sheet; three
light ones, told apart by the shape behind the glass. The glyph frieze
at 3.6x: the crown, the empty mote, the swing past a mote, the two bars
over a mote, and board A's Power Leech pane beside them (a cup with two
motes rising out, gold): five silhouettes before colour, crown,
outline, slant, bars, cup; the leech is the only one with motes leaving
it. Against the rest of the Mesmer: a purse is at the chest, inside
the brass ring, and only an Energy enchantment has one; the seal is
also at the chest but alone, briefly, and violet; a pane at the slot
beside the head is a hex, a pane behind the purse's glass is a skill
promised; a lock is at the hand slot, gold edged under Humility,
snapped under an interrupt; Auspicious puts nothing at the hand. The 4v4 at 1 px/unit: a
Recall purse paying out in two columns, a Channeling cast with three
motes flying in from three foes, an Ether Lord foe leaking. Columns
and flying motes read at game zoom; the purse's contents do not and
need not: the glass square on brass does the work.

## The stack

Row 14, panel 2, at 2.4x: a Mesmer wearing Mantra of Recall's purse at
the chest, Mantra of Flame's lozenge at the hoop's top (board C), a
Power Leech pane at the slot (board A), a lock at the hand slot (the
interrupts board), the brass and gold rings at the feet and the hex
halo over the bar. Six marks, six places; the chest was the one place
a worn mark had not yet taken, and the purse takes it.

## Floors

Row 13, the kit (a Recall payout, an Ether Lord foe leaking, a sealed
lock) on the four shipped floors. Heavenly ground `#e8dfc8`: glass is
its plum edge; the payout's two columns read by their plum and the
head's lilac glow, the leak's single motes by theirs; the sealed lock's
grey holds on white and its gold edge is the brightest thing on the
panel. Wet sand `#878472`, the weak floor for grey: the sealed lock is
nearest the sand's value and leans on its gold edge and the diamond;
the purse's motes are plum edged and hold; the crown in the Lord's
pane is the smallest mark and still reads. Training Ground grass
`#353926`: the payout is the loud thing, as it should be once in
twenty seconds; the leak is quiet and meant to be; the lock reads as a
lock; lilac on green is the family's usual contrast. The hall
`#3a3834`, the darkest floor: glass on near-black at its best, the
cracked purse and the columns are unmistakable, the leak's fading mote
still reads, and the grey lock is the one mark that needs its gold
edge here.

## Reduced motion

A signet's cast is one frame of the seal; an enchantment's cast one
frame of the ring and the purse standing. The payout holds the cracked
purse and two standing columns for 300 ms, no travel; the gather holds
the ring of motes standing round the head; the tithe and Failure's pay
hold their motes standing at the foe. The trickle and the leak do not
loop: one mote standing at the head, lit for the trickle, faded for
the leak. The lift is board B's. Worn is a worn frame and does not
move. The end is the fade only. Nothing shakes anywhere on the board.

## For the renderer

Checked against `origin/main` `packages/game-core/src/skills/effects.ts`,
`packages/game-session/src/wire.ts`,
`packages/game-core/src/skills/catalog/mesmer.ts`,
`packages/game-core/src/skills/statuses/mesmer.ts`,
`apps/web/src/render/arena-snapshot.ts` and `skill-locks.ts` on
2026-12-19.

- **The pay is a wire event with an amount.** `energy-gain` and
  `energy-loss` reach the client with `amount`, `skillId` and the
  target; the purse's payout, the gather, the tithe, Failure's pay,
  Phantom's break and Shackles' cost each key on one of them under the
  skill's id. The count of motes is the amount, capped where the board
  says (two columns past ten; the flood).
- **The purse is a worn mark, keyed on the status.** Mantra of Recall,
  Signet of Recall, Auspicious Incantation, Channeling and Lyssa's Aura
  each put a status on the Mesmer; `status-applied` starts the purse,
  `status-expired` or `status-removed` cracks it. For Recall, Signet of
  Recall and Auspicious the `energy-gain` and the end arrive in the
  same tick: the payout is the join of the two, the crack from the end
  message and the motes from the amount.
- **The trickle and the leak are pips, and pips do not cross the wire
  per status.** `wire.ts` sends each player's net `energyPips` (line 840) but the client's `OnBodyFrame` (`arena-snapshot.ts:155`) carries
  `healthPips` only. The loops are keyed on the worn status (Lyssa's
  Aura, Signet of Recall, Ether Lord's two halves, Ether Phantom), with
  the status' own pip count from the catalog, not on a live number.
  If the renderer wants the loop to follow the net number, the frame
  needs `energyPips` too: a renderer change, not drawn here.
- **No per-tick event for regeneration.** Ether Lord's foe half,
  Phantom's pip, Signet of Recall's debt and Lyssa's Aura's gain emit
  nothing while they run. The leak and the trickle are loops on the
  status, start to end.
- **Lyssa's Aura's renew emits nothing.** The status' `endsAt` moves
  (`renewsOn: bearer-casts-spell-at-foe`). The purse's flash is a
  client-side join: `endsAt` jumped ahead while the status stayed.
- **Humility is two `skill-disabled` messages, or one.** The foe's
  elite lock and the Mesmer's own non-Mesmer lock each arrive as
  `skill-disabled` with the skill id and the seconds (the slot is the
  client's lookup), and only when the disable actually lengthens a
  recharge: the price is charged with no elite to take, so the Mesmer's
  own shutter can arrive alone, and a Humility whose locks lengthen
  nothing sends none. `skill-locks.ts` already reads the lock board's
  pane for a disabled skill; the gold edge and the seal's diamond are a
  variant keyed on the skill id. Auspicious Incantation's extra 6 s is
  not a disable: it is added to the recharge and sends nothing.
- **Hex Eater Signet is one `status-removed` per ally and one
  `energy-gain`.** The per-pane motes are a client-side split of the
  one amount over the removals that arrived under the signet's id in
  the same tick.
- **Ether Signet's empty case has no event** beyond the skill's use;
  the seal fades with nothing else, which is correct.
- **Ether Lord's cast** is `energy-loss` on the caster under the skill
  id `mesmer.ether-lord`, the whole pool: the Mesmer's own head sheds it, board A's loss
  on a friendly body, the first time a Mesmer board draws one.
- **Spirit of Failure's pay** rides on `attack-missed` (the float is
  the renderer's) plus `energy-gain` under the hex's id to the Mesmer;
  the motes start at the foe's hand. **Spirit Shackles** is
  `energy-loss` on the foe under the hex's id, no event for the swing
  beyond the renderer's own arc.
- **The brass ring, the gold elite ring, the hex halo, the bars, the
  cast bar and the floats are the renderer's**, drawn here only to put
  the marks in place. The purse sits at the chest, inside r; the lock
  at the hand slot inside r+6; the pane at the slot inside r+6; nothing
  new reaches r+8.
- **Expiry fades 300 ms, early end flares**, the existing timings.

## Out of scope

Boards A (the energy drains, #5438), B (the steals, #5443) and C (the
mantras, #5460). Fast Casting. The icons for Hex Eater Signet, Ether
Signet and Signet of Humility, which have none yet and are a separate
card. The renderer's rings, halo, cues, bars and floats are drawn here
only to put the marks in place; nothing about them changes. Game code,
including sending `energyPips` to the body frame.
