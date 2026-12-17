# Curses, the wells and the strips: signature study (Necromancer slice 3, board D)

The third Necromancer slice of the signature visuals epic (#5273), board
D of four: the four Curses wells and the seven strips. Well of Silence,
Well of Darkness, Well of Ruin and Well of Weariness are exploited from a
corpse and work on every foe inside; Lingering Curse is the one hex on
the board, Rip Enchantment, Corrupt Enchantment, Pain of Disenchantment,
Rend Enchantments, Desecrate Enchantments and Defile Enchantments tear
enchantments off, and Chilblains counts them and strikes. The attack
curses are board A (`5273-dark-curses-study.md`), the casting curses
board B (`5273-dark-casting-study.md`), the rot and the conditions board
C (`5273-dark-rot-study.md`). This is the last Necromancer board before
Death Magic.

Board D on one sheet: `scripts/assets/5273-dark-wells-study.mjs` draws
`5273-dark-wells-study.png` (1076 by 5321, 2.08 MiB) with the kit in
`scripts/assets/dark-wells-vocab.mjs`, which extends the rot kit
(`dark-rot-vocab.mjs`) and the casting kit (`dark-casting-vocab.mjs`)
with the four hearts, the drain, the veil, the pall, the shard, the
shatter, Pain's shard and the count. Every number on the board is the
catalog's (`packages/game-core/src/skills/catalog/necromancer.ts`,
`statuses/necromancer.ts`), not the wiki's; where they differ the
caption says which. Twelve rows of four beats, cast, worn or inside,
trigger or price, end or 1.9x; then three extra rows: the floors, the
reads-apart panels with a 4v4 at game zoom, and the stack with Blood's
heart beside the Curses', reduced motion, and no caster in view. The
wells are drawn at 0.8 px per unit, as the Blood wells were: a well is
109 u across.

![Dark wells study](5273-dark-wells-study.png)

## Family language, continued

Dark is the body's cost (#5332): smoke, maroon, the droplet, the life
thread, the pale pulse. The Blood boards gave a well a **heart**, a
maroon dome at the pool's centre, and a **tear**, the brass enchantment
ring split in two arcs lifting off in smoke. Board A hangs the leech at
the hex slot and sets the pool at the feet; board B put the gag at the
mouth; board C put the conditions on by smothering. This board adds three
rules:

- **A well is a mouth.** A Curses well is the renderer's violet pool with
  its wisps (#4054, every well's), a heart at its centre that says which
  of the four it is, and the **drain**: a dark tendril along the ground
  from the feet of every foe inside to the heart, maroon beads running
  along it toward the heart, one a second. Blood's wells gave along the
  ground, beads from the heart out to each ally; the Curses take, beads
  from each foe in to the heart. The heart is deep (`#1e1626`) where
  Blood's was maroon, and a size up (9 u to Blood's 7): it carries a
  tell, Blood's only a colour. A well is no hex: nothing it puts on a
  body outlives standing in it, and the drain lets go the moment a foe
  steps out.
- **A strip is a tear, one arc per enchantment.** Blood's tear split the
  ring in two for the one enchantment it took; here the ring breaks into
  as many arcs as enchantments came off, each wrapped in smoke, lifting
  and dissolving, up to Rend's eight. Count the arcs, count the
  enchantments. The ring is the renderer's; the tear is Dark's. Desecrate
  and Defile tear nothing and count instead: one thin deep ring per
  enchantment stepping out from the body's rim toward r+6, the
  enchantments left where they are.
- **What a strip does next is its own mark, in the family it belongs
  to.** Rip's Bleeding is board C's clot at the hem in the cue's red,
  Corrupt's hex is one torn arc that settles on the chest as the shard,
  Pain's loss is the arcs turned pale and flying outward to each
  neighbour with board A's snap, Rend's price is the caster's own
  droplets, Chilblains' frost is board B's rime on the arcs. A tear is
  never the whole signature; it is the first 400 ms of one.

Four hearts, four tells, at 1.9x in the reads-apart row: Silence is the
deep dome with a lit slit across it and two ripples running inward,
Darkness is the one unlit mark on any Dark board, a lens round a darker
core with no lit edge, Ruin is the dome with three cracks in the Cracked
Armor white driving out from its centre, Weariness is a pale rim round a
deep pit with pale beads sinking into it. Slit, no light, cracks, pale
ring. The one pale ring on the ground on any Dark board is Weariness',
and energy is pale, never blue, as board B set it.

## The twelve

1. **Well of Silence**. 1 s cast, 10 energy, 20 s recharge, 10 to 26 s.
   Exploits the nearest corpse within spell range (420 u); with none, the
   well rises under the caster and the price is 66% of the caster's
   health, droplets off the hand into the caster's own pool. The corpse,
   the price and the area, 109 u across (in the area), are the same for
   all four wells and are said here once. Every foe inside takes -3
   health degeneration and cannot shout or chant: they
   wear board B's gag, the same forbidding and the same mark, grown in
   as they step in and gone as they step out, and the drain runs maroon
   beads from their feet to the heart. The heart is the closed mouth:
   the slit lit above and dark below, the ripples running in. The pips
   on the bar are the renderer's.
2. **Well of Darkness**. 1 s cast, 5 to 41 s. Hexed foes inside miss
   half their attacks. The heart has no lit edge, a deep lens round a
   darker core under a soft smoke halo, the one unlit Dark mark: it reads
   by what it lacks, and anything lit on the same floor reads as
   not-darkness. The hexed bodies inside wear the **veil**, a smoke band
   across the eyes, lit along its top, its ends trailing back into smoke
   behind the head; higher and wider than the gag, and straight. A plain
   foe between them stands in the well unveiled. A hex landing on a foe
   already inside grows the veil in from the well's own rule, no new
   message. The miss is the renderer's miss; the veil does not flinch at
   it. The hex halo and the leech on those bodies are the hex's, not the
   well's.
3. **Well of Ruin**. 1 s cast, 5 to 25 s. The cracked heart: the deep
   dome with three cracks in the renderer's Cracked Armor white driving
   out from its centre. Inside, nothing, until a physical hit lands on a
   foe; the well waits, and takes nothing by itself, so there is no
   drain. On the hit, board C's clot at the breast in the crack colour,
   400 ms, then Cracked Armor 17 s flat, the renderer's cue; every hit
   renews it. The heart's cracks and the breast clot are the same white:
   the well says what it will do and the clot says it did. After the
   clot nothing of the well is on the body: a condition looks the same
   whoever put it on.
4. **Well of Weariness**. 1 s cast, 5 energy, 5 s recharge, 10 to 46 s:
   the cheapest well. -1 energy degeneration inside. The heart is the
   pale pit: a pale rim round a deep throat with a darker core, pale
   beads sinking along three spokes and vanishing in the core. The drain
   runs pale beads from every foe's feet to the pit, Blood's gift
   reversed and in energy's colour; nothing is worn on the body, the
   energy bar is the player's own. The well that marks the ground and not
   the body. A foe stepping out: their drain lets go, the tendril fading
   from the feet back to the pit, the last bead still sinking; stepping
   back in starts it again. The well does not remember them.
5. **Lingering Curse** (elite). 1 s cast, 15 energy, the elite's gold
   edge on the first second (#5274). A hex on the target and every nearby
   foe (81 u): the leech grows in at the slot and the pool forms, and the
   **pall** draws across each upper rim from shoulder to shoulder as it
   lands, 400 ms. Worn (6 to 25 s): -3 health degeneration and heals on
   the body at three quarters. The pall is a deep crescent along the
   upper rim under the bar, lit along its top, three tatters hanging, a
   bead of maroon at each shoulder: the one Dark mark that spans the
   body. A heal landing heals three quarters; the number is the
   renderer's and smaller, the pall does not change, and nothing is sent
   under the curse's id. A worn mark, no snap, as Defile Flesh's crust.
6. **Rip Enchantment**. 1 s cast, 5 energy. One enchantment removed, and
   because it was, Bleeding 5 to 21 s. The tear is Blood's, the ring
   split in two arcs lifting off in smoke; under it, board C's clot at
   the hem in the renderer's Bleeding red, the smothering: the tear's
   edge cuts. The clot sits at the hem because that is where the Bleeding
   drops live, with red motes, the cue's own, so the hand-over is
   seamless. After, the ring gone and the foe bleeding, nothing of the
   Necromancer's remains. Removed none, nothing plays at all: no tear, no
   clot.
7. **Corrupt Enchantment** (elite). 0.75 s cast, 5 energy, the gold edge.
   One enchantment removed, and because it was, the hex: the leech grows
   in at the slot, the pool forms, and one of the two torn arcs does not
   dissolve. It settles onto the chest, tarnishing as it falls, and is
   worn as the **shard** for 10 s flat: the arc lying across the chest,
   deep with a thin brass edge and a lit rim, maroon seeping from under
   it, -7 health degeneration, the heaviest on any board. The enchantment
   gone bad is the hex. The only brass on a worn Dark mark (board A's
   Apostasy token is on the caster): a strip that stayed.
8. **Pain of Disenchantment** (elite). 1 s cast, 10 energy, the gold
   edge. Removes enchantments; if any came off, the target loses 10 to 82
   health and every adjacent foe loses the same. The **shatter**: one
   arc per enchantment removed, up to three, and these are pale, not
   brass, the ring's pieces turned to Dark's pale pulse and flying
   outward instead of lifting and dissolving. A pale shard flies from the ring to each
   neighbour and board A's snap strikes inward on all three. A loss, not
   damage: the renderer's number. Pale is energy and the pulse; here it
   is the enchantment's light leaving.
9. **Rend Enchantments**. 2 s cast, 5 energy: the long cast, the study's
   cast bar at a third. Up to eight enchantments come off, the ring in
   eight arcs lifting off in smoke; a ring in eight pieces is a body
   stripped bare and reads so at any size. The arcs keep the ring's
   radius so the brass still reads as the enchantment ring broken, not
   as new art. Then the price, late at 600 ms: for every Monk enchantment
   that came off the caster loses 55 to 31 health, droplets off the hand
   into the caster's own pool. The 600 ms is the art's delay, the beat
   that lets the tear read before the pay; the sim removes and charges in
   the same message. Board A's Apostasy pays the same way.
10. **Desecrate Enchantments** and **Defile Enchantments**. One skill
    twice in the catalog, two ids and the same cost, cast, numbers and
    effect: one look, keyed on either id. 2 s cast, 10 energy. The hit is
    the target and every nearby foe (81 u): 6 to 49 shadow damage plus 4
    to 17 per enchantment on each foe, nothing removed. The **count**:
    #5332's burst on the chest and one thin deep ring per enchantment
    counted stepping out from the rim toward r+6, lit on the upper arc
    like every Dark mark; three on a foe with three, one on a foe with
    one, none on the bare foe. After, the rings are still on: the only
    Curses strip that leaves the enchantments where they are. Reads apart
    from Feast (a burst with a bite) by the rings, apart from the shatter
    by the brass ring staying whole.
11. **Chilblains**. 2 s cast, 25 energy, the dearest Curse. The price is
    a condition: the caster is Poisoned for 10 s, so board C's clot forms
    on the caster's own flank with green motes as the cast begins
    (Poisoned Heart's rule). Then the **rimed tear**: the target and every
    foe in the area (109 u, the widest strip) take 10 to 37 cold damage
    and lose two enchantments, two arcs off every ring, beaded with frost
    (board B's rime) along their outer edge so the brass still reads.
    Dark's smoke and Shivers' frost together. The damage is a hit: the
    kit's dark pulse plays under it on each body, and the beads are
    enough at 400 ms. Reads apart from Pain's pale arcs by colour, apart
    from the plain tear by the frost.

Row 0 is the language: the well as a mouth with its drain on a corpse,
the one-enchantment tear beside the three-arc tear and the eight-arc
shatter, and the four places on the body at 1.9x: the pall along the
upper rim, the veil over the eyes, the gag at the mouth, the shard on
the chest, a heart below them at the kit's size, nothing past the
dashed r+6.

## Reads apart

Row 13 draws every mark at 1.9x, four to a panel. The four hearts on a
piece of their pool: slit, no light, cracks, pale ring. The worn marks on
one body in their four places: the pall at the upper rim with its
tatters and two beads, the shard on the chest with its brass edge and
seep, the gag curled round the jaw with its mouth-ends, the veil across
the eyes, straight, trailing left. The gag is worn by plain bodies
in game, the veil, the pall and the shard by hexed ones, so the halo and
the leech sort them before the mark does. The tears: one enchantment
(Rip, Corrupt), two brass arcs up in smoke; Pain's three pale arcs
flying out; Chilblains' two rimed arcs; Rend's eight. The arc count is
the enchantment count; the colour is what happens next: brass gone,
pale pain, frost cold. The fourth panel is a 4v4 at game zoom, 1 px per
unit: a Well of Silence under the right half, three foes gagged and
draining, a Lingering Curse pall and a Corrupt shard on two of them, a
Rend shattering the ring of a third. At that size the pool says well,
the gag says which, the arcs say stripped.

## The stack

Row 14: Lingering Curse, Corrupt Enchantment and a body standing in
Silence and Darkness at once, on one hexed body. One leech, one pool,
the pall on the rim, the veil at the eyes, the gag at the mouth, the
shard on the chest: no two marks share a height, which is why the places
were fixed on board A. Beside it Blood's heart and the Curses' at 1.9x:
the same dome and lit upper left, a size up; maroon gives, deep takes,
and the heart's colour tells the two apart before any bead moves.

## Floors

Row 12 draws the kit at 0.8 px per unit on Heavenly Court marble, Isle
wet sand, Training Ground grass without the rim and with it. The
renderer's violet pool reads on its own on every floor; the heart is
deep on pale, the drain's tendril a shadow, the beads maroon. Marks on
the body (pall, shard, gag, veil) are lit along their upper edge on every
floor, since the body is dark everywhere. On grass without the rim the
pool's violet still carries, but the heart sinks into the grass, the
tendril vanishes and the leeches' tails go: the dark-floor rule (#5289)
gives the pool its upper arc, the tendrils and the leeches a lit rim and
the heart reads again. Pain's pale arcs are the one thing that nears the
pale floors' colour; their deep shadow arc under each keeps them.
Weariness' pale rim would do the same and is not shown. Darkness' heart
stays unlit even on grass with the rim: it is the one exception.

## Reduced motion

The heart's ripples and beads stand still at their mid frame, the drain's
tendril is drawn with its beads fixed, a tear is its half-lifted frame
held, Pain's shard stands mid-flight, the count's rings all on. Nothing
here needs motion to be read.

No caster in view: a well needs none, it is the ground's; the drain runs
to the heart whoever dug it. A shatter plays whole on the body it strips;
Rend's price falls off-screen on its caster. Only Pain's shards and
Chilblains' area need two bodies, and those are foe to foe.

## For the renderer

- A well is the renderer's area (#4054) with the heart as its signature
  in the centre, drawn from the well's position with the well's own id;
  the heart grows in over the first 400 ms. The heart is drawn over the
  corpse, never under it: the mouth opens on the body. With no corpse
  the well is under the caster and the heart at the caster's feet.
- The drain is per foe inside: it starts when the foe gains the well's
  status (`well-of-silence`, `well-of-darkness`, `well-of-weariness`)
  and ends when they lose it, from the foe's feet to the well's
  position. Ruin has no drain. The gag and the veil are worn on the same
  status; the veil only on bodies that also carry a hex. The beads cycle
  on the match clock; nothing is on the wire.
- Every tear and shatter on this board wants the render-only `removed`
  count on `ImpactHit` that the Holy boards ask for (#5365, #5366): the
  number of arcs is that count, and a count of zero plays nothing. The
  field does not exist on main, so today the strips play only what their
  hit already carries: the kit's burst for Desecrate's, Defile's and
  Chilblains' damage, and the renderer's own ring vanishing. Rip's clot
  and Corrupt's shard are conditional on the same count, and until it
  exists the Bleeding cue and the hex's leech are the answer.
- Pain's and Rend's losses are `lose-health`, not damage: the shards fly
  and the snap strikes on that message, the number is the renderer's.
- Rend's price plays nothing today. A `lose-health` with no `target`
  recipient is a `sacrifice` event on the caster (`skills/effects.ts`),
  sized by the count of Monk enchantments removed; `signatureStrikeOf`
  tallies damage and life-stolen and ignores it, and `ImpactFrame` has
  neither a caster loss nor a removed-by-profession count. The droplets
  want a render-only caster-side field, the sacrifice amount or the
  count, next to the `removed` count above; until it exists the price is
  the renderer's number alone. The 600 ms is the art's delay, not the
  sim's: removal and price land in one message, and the droplets wait.
- The count's rings are one per enchantment on the struck body at the
  moment of the hit; the renderer reads the body's enchantment count, in
  order, and nothing more. Chilblains' frost is on the arcs, keyed on the
  damage message.
- Lingering Curse's pall is a worn mark on the hex, grown in at the
  status-applied event on each body; the reduced heal sends nothing under
  the curse's id. Corrupt's shard is the same on its hex. Both end on the
  plain end beat.
- The pool, its wisps, the brass ring, the hex halo, the leech and the
  gold edge are the renderer's as they are; the gag is board B's, the
  clot board C's, the tear and the heart Blood's.

## Out of scope

Death Magic and Soul Reaping, the renderer's well pool and wisps, hex
halo, enchantment ring, gold elite edge and condition cues, the leech and
the pool themselves, the `removed` count itself, mechanics and sound.
