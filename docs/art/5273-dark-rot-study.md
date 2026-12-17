# Curses, the rot and the conditions: signature study (Necromancer slice 3, board C)

The third Necromancer slice of the signature visuals epic (#5273), board
C of four: the fourteen Curses that put a condition on, that rot the body
from under its skin, or that pass a condition along. Enfeeble, Enfeebling
Blood, Enfeebling Touch, Weaken Armor, Poisoned Heart and Envenom
Enchantments put a condition on; Suffering, Parasitic Bond, Weaken Knees
and Defile Flesh are the rot hexes; Plague Touch, Plague Sending and
Plague Signet move the caster's conditions to a foe; Feast of Corruption
is the one damage spell, feeding on hexed bodies. The attack curses are
board A (`5273-dark-curses-study.md`), the casting curses board B
(`5273-dark-casting-study.md`); the wells and strips are board D, on its
own branch. The board is `5273-dark-rot-study.png`, drawn by
`scripts/assets/5273-dark-rot-study.mjs` on `dark-rot-vocab.mjs`, which
builds on board A's `dark-curse-vocab.mjs`
(the places on the body, the lit edge, the slot) and through it on the
Blood hex board's leech and pool and #5332's smoke, droplet, life thread
and pulse.

Four beats per skill: the cast as the mark forms (400 ms), the mark worn
or the condition as the renderer draws it, the trigger or the transfer,
and the end beat or the mark at 1.9x. Then the kit on the two pale floors
and on Training Ground grass without and with the lit rim, every mark at
1.9x four to a panel, a 4v4 at game zoom, the stack, the plague beside
Blood's bite, the reduced-motion stills and the no-caster case. Bodies are
r 14 u at 1.4 px per unit with the renderer's bands drawn in: the brass
enchantment ring at r+2.5..r+4, the health bar at r+8..r+12, the violet
hex halo over it, the cast bar at r+15..r+19. Nothing a mark draws goes
past r+6. The study's foes face left; the study stands them 38 u apart,
inside adjacent (40 u) and nearby (81 u).

![Dark rot study](5273-dark-rot-study.png)

`node scripts/assets/5273-dark-rot-study.mjs` regenerates the board.

## Family language, continued

Dark is the body's cost (#5332): smoke, maroon, the droplet, the life
thread, the pale pulse. Board A hangs the Blood boards' **leech** at the
hex slot of every Dark hex and sets the **pool** at the feet, and puts
each curse at its own place on the body with a lit upper edge. This board
adds three rules:

- **A condition is put on by smothering.** The cast's smoke lands where
  the condition's cue will live (Weakness at the weapon hand, Cracked
  Armor at the breast, Poison on the upper flank) and clings there as a
  deep **clot**, 400 ms, with a few motes in the cue's own colour. Then
  the clot is gone and the condition is the renderer's
  (`body-conditions.ts`): the grey dull weapon, the white crack, the
  green bubbles, the red drops. A condition is no hex: no halo, no leech,
  no pool, and it looks the same whoever put it on. The clot is the
  only Dark signature a condition spell has.
- **A touch is a palm.** The Dark kit's palm flash (a violet-black disc,
  pale heart, four deep fingers lit along their tops) is pressed on the
  foe's chest as the touch completes. It is the sign of the caster's
  hand already being there: a touch skill has no smoke crossing. It reads
  apart from board A's shadow hand by being open and on the chest, not
  closed over the hand.
- **A plague rides the smoke.** The caster's own condition cues peel off
  the body and ride a smoke **plague thread** from the caster's hand into
  the foe's chest; the foe's cues come up as they arrive. Dark moves its
  cost, it does not spend it. The signet rides a pale thread instead of a
  smoke one: no energy, no smoke, the Blood signets' line.

The rot hexes wear a Dark mark at a place of their own, under the leech:
**sores** on the belly (Suffering), the **tick** at the nape (Parasitic
Bond), the **shackles** at the knees (Weaken Knees), the **crust** on the
chest (Defile Flesh). Four heights, four silhouettes, so a stack reads.
Maroon stays the body's hurt: the sores' cores and the tick's head bleed
it, the clot and the crust do not.

## The fourteen

Numbers are the catalog's at rank 12 (`catalog/necromancer.ts`,
`statuses/necromancer.ts`); times are the captions'.

1. **Enfeeble**. 0.25 s cast, Weakness 10 to 26 s. The smoke crosses fast
   and lands on the weapon hand as a loose cloud, then collapses to a
   tight deep blot lit on top and sheds the first three flakes in the
   renderer's Weakness grey. At 1.9x the clot is mid-collapse over the
   cue coming up under it: the motes are the cue's colour so the
   hand-over is seamless.
2. **Enfeebling Blood**. 1 s cast, 17% sacrifice, Weakness 13 s flat on
   the target and every nearby foe. The price first: droplets fall from
   the casting hand into the caster's own pool, which darkens, before the
   smoke. A clot on each weapon hand, 400 ms; one message, three hits,
   three clots. The sacrifice is the Necromancer's for longer than 400 ms
   only on this row, and it is the caster's.
3. **Enfeebling Touch**. 0.75 s touch, the foe loses 5 to 53 health (the
   renderer's number), Weakness 5 to 17 s. The palm presses on the chest
   as the skill completes; the clot slides out from under it to the
   weapon hand as the palm lifts, 400 ms for both. The health lost is a
   loss, not damage: the palm has nothing to key on today.
4. **Weaken Armor**. 0.5 s cast, Cracked Armor 5 to 17 s on the target
   and every adjacent foe. The clot on the breast, where the plate will
   crack, shedding three white chips. Same clot, new place, new colour:
   the place says which condition before the cue does.
5. **Poisoned Heart**. 0.25 s cast, a self spell: Poison 5 to 13 s on the
   caster and every adjacent foe. The smoke curls down off the casting
   hand onto the caster's own chest and the heart clot forms there with
   green motes, one flank clot on each adjacent foe. The one clot on this
   board that sits on a friendly body: Dark's cost paid on the caster
   first.
6. **Envenom Enchantments**. 1 s cast, one enchantment removed, Poison 3
   to 8.6 s per enchantment the foe still has. The brass ring tears as
   Strip Enchantment's does, with green wisps rising from the break; the
   flank clot sheds its bubbles. The tear is the removal, the clot the
   poison; removed one, poisoned none, the tear alone plays. Reads apart
   from Jaundiced Gaze's lift by the ring breaking and the green rising.
7. **Suffering**. 1 s cast, -2 health degeneration 6 to 25 s on the target
   and every nearby foe. The leech grows in at the slot, the pool forms,
   and three deep pocks open on each belly with maroon cores, the lowest
   weeping a bead into the pool every 2 s on the match clock. The cores
   are small: the rot bleeds, it does not wound. The end beat (600 ms):
   the leech slides into the pool, the sores dry and fade.
8. **Parasitic Bond**. 1 s cast, 20 s, -1 health degeneration, the caster
   healed 102 when it ends. The tick sets its legs at the nape, small, its
   maroon head toward the body, and swells as it feeds (swell = elapsed /
   20). At the end it lets go, engorged, and Blood's life thread runs
   from the nape to the caster's hand with the dark pulse where it
   arrives; the leech sinks with it. Reads apart from the slot leech by
   being one body with legs, behind the head, and growing; apart from
   board A's hand leech by place.
9. **Weaken Knees (elite)**. 1 s cast, 1 to 13 s, -1 to -3.4 health
   degeneration the whole time, 5 to 17 damage every second while the foe
   moves. Two deep bands close round the knees on the lower rim, lit along
   their tops, a short chain of three links between them. Standing still
   the pips and the bands are all; at each pulse (300 ms) the bands flash
   lit and the cracks drive up from the knee. The only Dark mark at the
   feet of a standing body (the pool is under it); the chain is the tell
   against a plain lit rim.
10. **Defile Flesh**. 1 s cast, 10% sacrifice, 5 to 29 s, heals on the
    foe reduced to two thirds. Two droplets into the caster's pool, the
    leech, the pool, and a crust of four deep plates with lit seams over
    the chest, a scab the flesh cannot heal through. When a heal lands
    (the foe's Monk, the white pin) the number is the renderer's and
    smaller; the crust does not change and nothing is sent. A worn mark,
    no snap. Reads apart from board A's sigil at the same chest by being
    plates with seams and having no maroon.
11. **Plague Touch**. 0.75 s touch, no recharge, three of the caster's
    conditions to the foe. The palm on the chest; the caster's cues peel
    off and ride the smoke thread from the hand into the palm, each mote
    in its cue's colour, and the foe's cues come up as each arrives,
    Bleeding first. After: the caster clean, the foe wearing all three,
    the same durations. No damage, no hex, no snap.
12. **Plague Sending**. 1 s cast, 10% sacrifice, one to 2.6 conditions to
    the target and copies to every adjacent foe. The price at the hand,
    then the two cues ride the thread from the hand into the target's
    chest; from there the thread forks to every adjacent foe and the same
    cues come up on each, copied, not moved. Three bodies plagued, one
    message. The fork is the only thread on the Dark boards that runs foe
    to foe.
13. **Plague Signet (elite)**. 1 s, a signet: no smoke at the hand, no
    price, the elite's gold edge on the first second (#5274). All the
    caster's conditions go, at 1 to 1.8 times their time left; below
    Curses 5 it fails half the time and then nothing plays, the
    renderer's failure. The cues ride a pale, thin thread, the signet's
    line, four motes, one per condition. Same motes, same way, a
    different line: a spectator tells the signet from the spell by the
    line's colour.
14. **Feast of Corruption (elite)**. 2 s cast, 16 to 67 shadow damage to
    the target and every adjacent foe, 8 to 34 health stolen from each
    one that is hexed. #5332's violet-black burst with its shards on every
    chest; on the hexed bodies Blood's bite besides, beads drawn out of
    the chest and a life thread to the caster's hand, the caster's bar up
    by two takes. The plain foe only bursts. Feast puts no new mark on:
    it feeds on the hexes it finds and does not spend them. The one spell
    on this board where the caster is a hit.

## Reads apart

Row 16 draws every mark at 1.9x, four to a panel, on the same body in the
same place. The clots are one shape in three places and three colours of
mote: Weakness at the weapon hand, Cracked Armor at the breast, Poison at
the upper flank, and the palm at the chest; on plain bodies, since a
condition is no hex. The rot hexes are four heights: the sores low on the
belly with maroon cores, the crust on the chest as plates and seams, the
tick at the nape as one body with legs, the shackles at the knees as two
bands and a chain. Four silhouettes, the leech on each. The threads are
two lines: the plague on smoke (the spell and the touch) and the plague
on the pale signet line; beside them Envenom's green tear and Feast's
burst and bite. The bite draws out, the plague brings in.

The 4v4 at game zoom (1 px per unit) runs Feast's thread from the front
foe to a friend's hand, lands a Plague Touch on the second foe with its
clot, and sets a tick and shackles behind. At this size the leech says
Dark hex and the cue colours say which condition; the clot and the thread
carry the beat.

## The stack

Suffering, Parasitic Bond, Weaken Knees and Defile Flesh on one body at
2.4x: one leech, one pool (the hex slot is shared), each rot at its own
place, belly, nape, knees, chest. No two rot marks share a height, which
is why the places are where they are.

## Floors

Row 15: Heavenly Court marble, Isle wet sand, Training Ground grass
without the rim and with it. Deep and smoke carry on the pale floors
without a rim; the pools read as shadow. The clot's motes and the sores'
maroon are the colours that could fight a pale floor, and each sits on
deep smoke. Marks on the body (sores, crust, tick, shackles, clot) are
lit along their upper edge on every floor, since the body is dark
everywhere. On Training Ground without the rim the pools merge with the
ground and the leeches' tails vanish past the rim, what #5289 found for
soot; with the rim (the dark-floor rule) the pools and the leeches are
edged in the pale violet and the kit reads. Dark floors flip `rimOn`;
nothing else changes.

## The plague beside the bite

Row 17, at 1.9x: both are 400 ms, both on a thread. The plague's motes
arrive at the chest in the cues' colours; the bite's beads leave the
chest, maroon, toward the caster. Direction and colour tell them apart,
and Feast (row 14) is the one place both play at once.

## Reduced motion

The clot is its collapsed frame held, the thread stands with its motes
still, the pulse is its mid frame, no cracks growing. The sores do not
weep, the tick does not swell: the worn frame at its mean. Parasitic
Bond's end plays the thread as a still line. Nothing on this board needs
motion to be read; the marks are shapes in places.

## For the renderer

- The four rot marks are `onBody`, `paintOver`, keyed on the status id,
  at the places the vocabulary names: the belly (-0.28 r, +0.4 r), the nape
  (+0.3 r, -0.66 r, on the slot's side), the knees (±0.5 r, +0.78 r) and
  the chest (0, -0.15 r). The pool stays the `paintGround` exception,
  inside r+6. Bounds: the body's radius plus 6 u.
- A clot is an `impact` on the bearer, keyed on the skill id, 400 ms,
  placed at the cue's own place and coloured by the condition the skill
  applies: `necromancer.enfeeble`, `enfeebling-blood`, `enfeebling-touch`
  (Weakness, weapon hand), `weaken-armor` (Cracked Armor, breast),
  `poisoned-heart` and `envenom-enchantments` (Poison, upper flank). The
  condition itself is `body-conditions.ts` as it is; nothing here
  replaces a cue.
- The palm is the cast-complete impact of the two touches
  (`enfeebling-touch`, `plague-touch`), on the target's chest; the touch
  has no projectile.
- The plague thread is a `projectile`-shaped beat from the caster to the
  target under `plague-touch`, `plague-sending` and `plague-signet`,
  carrying one mote per condition moved, in the condition's cue colour;
  the copies of Plague Sending are the same beat from the target to each
  adjacent foe. What is moved is already in the condition messages; the
  thread needs the list, in order, and nothing more. The signet's thread
  takes the pale line (`#b9a0d8`) and no smoke.
- Suffering's weep and Parasitic Bond's swell cycle on the match clock
  and the status's elapsed time; neither is on the wire. Weaken Knees'
  pulse is the `necromancer.weaken-knees` damage message, 300 ms; the
  renderer does not read movement.
- Defile Flesh has no trigger: the reduced heal is the healer's number.
  Parasitic Bond's end is the status end with the caster healed; the life
  thread plays from the bearer to the caster on that message. Parasitic
  Bond has `endsOnSourceDeath`: when the caster dies the hex ends with no
  heal message, and that end is the plain end beat, no life thread.
  Suffering's end is the status end alone.
- Envenom's tear plays nothing today. Its hit is a `remove-status` and
  an unmarked, undamaging Poison `apply-status`, so `signatureStrikeOf`
  makes nothing of it, as board B says of the cough. The tear wants the
  render-only `removed` count on `ImpactHit` the Holy boards ask for
  (#5365, #5366), above zero; the green wisps play with it, the clot
  only when the Poison lands. Until then the Poison disc cue is the
  whole answer.
- Feast is #5332's burst on every struck body and Blood's bite on the
  hexed ones, from the steal message; no new mark.
- The leech, the pool, the hex halo, the brass ring and the bars are the
  Blood hex board's and the renderer's as they are.

## Out of scope

Board D of this slice (the wells and strips),
Death Magic and Soul Reaping, the renderer's condition cues, hex halo,
brass ring and health bar, the leech and the pool themselves, mechanics
and sound.
