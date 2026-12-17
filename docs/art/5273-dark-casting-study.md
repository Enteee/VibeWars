# Curses, the casting curses: signature study (Necromancer slice 3, board B)

The third Necromancer slice of the signature visuals epic (#5273), board
B of four: the eleven Curses that tax what a body casts, says or thinks.
Malaise, Wither and Depravity drain or spill energy; Cacophony, Vocal
Minority and Ulcerous Lungs punish or forbid the shout; Soul Bind and Soul
Barbs punish the heal and the next hex or enchantment; Spinal Shivers and
Shivers of Dread make a cold hit interrupt; Atrophy holds the mind. The
attack curses are board A (`5273-dark-curses-study.md`); the rot and the
conditions, and the wells and strips, are boards C and D, on their own
branches. The board is `5273-dark-casting-study.png`, drawn by
`scripts/assets/5273-dark-casting-study.mjs` on `dark-casting-vocab.mjs`,
which builds on board A's `dark-curse-vocab.mjs` (the hex with its leech
and pool, the snap, the sliver, the chest) and the first Necromancer
slice's `dark-study-vocab.mjs` (#5332's smoke, droplet, life thread and
pulse).

Four beats per skill: the cast as the mark forms (400 ms), the mark worn,
the trigger or the thing it forbids, and the end beat or the mark at 1.9x,
where reduced motion is also described. Then the kit on the two pale
floors and on Training Ground grass without and with the lit rim, every
mark at 1.9x beside its neighbours, a 4v4 at game zoom, the stack, the
two snaps side by side, the reduced-motion stills and the no-caster case.
Bodies are r 14 u at 1.4 px per unit with the renderer's bands drawn in:
the brass enchantment ring at r+2.5..r+4, the health bar at r+8..r+12,
the violet hex halo over it, the cast bar at r+15..r+19. Nothing a mark
draws goes past r+6. The study's foes face left. The pale energy bar
under a hexed foe and the dashed r+6 ring are the study's; the renderer
has neither.

![Dark casting curses study](5273-dark-casting-study.png)

## Family language, continued

Dark is the body's cost (#5332): smoke, maroon, the droplet, the life
thread, the pale pulse. Every Dark hex hangs a **leech** at the hex slot
with its maroon bead and sets a **pool** of smoke at the feet. Board A
put the attack curses on the limb of the deed they punish. This board
puts the casting curses where casting lives:

- **A casting curse waits where casting lives.** The leech says Dark hex;
  the curse's own mark sits at the place the thing it taxes comes from.
  The **throat**, under the chin, is the voice: the gag, the bell, the
  lungs' pipe. The **brow**, the top of the head, is the mind: Atrophy's
  band, the dread's hood. The **belt**, the hip on the shield side, is the
  energy: the vial. The **chest** is the soul: Soul Bind's knot, the
  lungs' two lobes. The **rim under the slot** is what lands on the body
  next: Soul Barbs' spines. Five places, and no two marks on this board
  share one at the same height.
- **The deed done, it snaps inward**, as on board A: the mark flashes
  lit, three deep cracks drive from it into the body, a dark pulse runs
  inside the rim, 300 ms. Two snaps are this board's own. Wither's vial
  bursts at energy 0, the one snap the bearer's own energy sets off, and
  the hex ends with it. Soul Bind's snap plays on another body: the knot
  waits on the hexed foe, but the trigger hurts the healer, so the knot
  forms at the healer's chest and the cracks drive in there, and the
  hexed body draws nothing.
- **Energy is pale, never blue.** The vial's fill, the rime's beads and
  Depravity's spill are Dark's one light tone (`pale`, the pulse's), as
  the first Necromancer slice set. Blue is a team's and stays off every
  mark.
- **Maroon is the body's hurt**, so it appears once: Ulcerous Lungs'
  ulcers and the cough's drips. Nothing else on this board bleeds.
- **Nothing from the caster.** No curse here draws a thread, shard or
  pulse from the Necromancer, so a caster out of view changes nothing
  (row 14, last panel).
- **Lit along the upper edge on every floor.** The body is dark on every
  floor, so each mark on it carries a lit edge (`rim`, #8d74a8) along
  its top, as board A's do. The deep smoke marks of this board (the
  shrivel, the bell, the spines) wear a heavier lit thread than board
  A's, since they sit against the body's darkest band and had none of
  board A's bulk.

## The eleven

Numbers are the catalog's at rank 12 (`statuses/necromancer.ts`); times
are the captions'.

1. **Malaise**. -1 energy degeneration, 5 to 29 s, a 2 s cast. The vial
   at the belt: a small smoke flask, deep, its neck and shoulder lit, the
   energy inside a pale fill. The fill sinks and a bead drips from the
   vial's foot every 1.2 s on the match clock; the fill does not read the
   foe's energy (the frame has none), it cycles. No trigger, no message.
   End: the leech slides into the pool, the vial fades where it hangs and
   its last bead falls.
2. **Wither (elite)**. -4 health and -1 energy degeneration, 5 to 29 s;
   at energy 0, 63 damage and the hex ends (`bearer-energy-empty`,
   `endsWhenTriggered`). Two marks, one place each: Malaise's vial at the
   belt for the energy, and the shrivel for the health, three dry
   tendrils spreading from the chest across the torso, deep with a lit
   thread, thinner than any limb mark. The snap and the end play as one
   beat (300 + 600 ms): the vial bursts, three shards leave the belt, the
   pale fill flashes, the cracks drive in, and the leech is already
   sliding. Also ends on the caster's death (`endsOnSourceDeath`): the
   plain end beat.
3. **Depravity (elite)**. 5 to 17 s; when the foe casts a spell, it and
   one nearby foe lose 4 energy (`bearer-casts-spell`, a splash). The
   vial again, but leaning, a lit crack down its side and a bead held at
   the crack's lip: it does not drain, it waits to spill. The intended
   trigger: the vial tips and a pale thread spills off the body toward
   the near foe. **Nothing plays today**: an energy loss is no hit (see
   For the renderer), so the worn vial is the whole look.
4. **Cacophony**. 15 s flat; when the foe uses a shout or a chant, 90
   damage (`bearer-uses-skill` for shouts and for chants). The bell at the
   throat, mouth down, hung from the chin, its shoulder lit, the deep
   clapper under it: a shout is what the hexed foe must not do, and the
   bell hangs where one would leave. Snap: the bell splits down the
   middle, the crack lights, the cracks drive in from the throat. The
   shout itself is the other skill's art.
5. **Vocal Minority**. 5 to 17 s on the target and every nearby foe: no
   shouts, no chants. The gag: a deep smoke band across the mouth, lit
   along its top, its ends knotted back at the jaw. Each body wears its
   own leech, pool and gag. The one worn mark on this board that forbids
   rather than punishes, so it has no snap: the game rejects the shout
   before any message, and nothing is drawn.
6. **Ulcerous Lungs**. 10 to 26 s on the target and every nearby foe;
   -4 health degeneration while Bleeding; when the foe uses a shout or a
   chant it Bleeds 5 to 17 s (`bearer-uses-skill`, an `apply-status`).
   Two deep lobes on the chest either side of the midline, lit along
   their tops, each flecked maroon, with a pipe up to the throat; the
   lobes breathe on the match clock (a 3 s swell, 0.95..1.05). The
   degeneration pips are the renderer's; the lungs do not change. The
   cough (300 ms): the lobes heave and three maroon drips leave the
   mouth; the Bleeding disc cue below is the renderer's.
7. **Soul Bind (elite)**. 30 s; whoever heals the hexed foe with a skill
   takes 68 (`bearer-healed-by-skill`, target the healer). The knot at
   the chest: two interlocked smoke rings, with a loose cord-end lying up
   over the far shoulder, the hand it waits for. The foe's Monk is not
   marked: the renderer learns who heals only when it happens. Snap on
   the healer (300 ms): the knot forms at the healer's chest and the
   cracks drive in there, while the hexed body does nothing.
8. **Soul Barbs**. 30 s, a 2 s cast; when a hex or an enchantment goes
   on the hexed foe, 27 damage (`bearer-gains-hex-or-enchantment`). Four
   deep thorns rising from the rim on the right flank under the leech,
   where the next hex or enchantment lands: the one mark on this board
   that bristles outward, and it stops at r+4. Snap: the tips flash lit
   and the cracks drive in from the rim beside the slot. Reads apart from
   board A's Barbs (three barbs on the rim's front) by side and shape:
   these are on the slot's flank, longer, fewer, lit only at the snap.
9. **Spinal Shivers**. 10 to 34 s, a 2 s cast; a cold hit while the foe
   uses a skill interrupts it and the Necromancer pays 4 energy or the hex
   ends (`bearer-takes-damage-from-foe`, cold, `whileUsingSkill`). The
   rime: five pale beads, large and small by turns, on a deep line down
   the spine from the nape, on the slot's side so the leech and the rime
   share a flank. The beads never move. **Nothing plays today**: an
   interrupt and an energy loss are no hit. Ends on the caster's death:
   the plain end beat.
10. **Shivers of Dread**. Spinal Shivers' twin in this game, the same
    numbers and the same trigger. The rime, and three more beads hooding
    the brow: the dread is in the head. The hood is the one difference,
    so a Mesmer's eye tells which hex it is clearing before the name. End:
    the beads go out from the waist up, the hood last, as the leech slides
    into the pool. The trigger plays nothing today, as Spinal Shivers'.
11. **Atrophy**. 3 to 6 s; the foe's primary attribute goes to 0. The
    band round the brow, deep smoke lit along its front: the mind held,
    so the mark is on the head. It squeezes in over the first 400 ms and
    bites at the temples, two deep dents with a lit point; short, so the
    squeeze is the whole worn life. No trigger, no message. End: the band
    loosens, the dents go first, and fades as the leech sinks.

## Reads apart

Row 13 draws every mark at 1.9x, four to a panel, on the same body in the
same place. The energy and the cold are one silhouette told three ways:
Malaise's vial stands upright and drains, Depravity's leans with a crack
and holds, Wither's is Malaise's vial with the shrivel across the chest.
The rime is beads down the spine, the only mark on the back. The voice
and the mind stack by height: the gag is a band across the mouth, the
bell hangs under the chin, the lungs are two lobes on the chest with
maroon in them, the brow band rings the crown with its dents; four
heights on the head and chest, no two the same. The knot is two rings at
the chest with a cord-end over the far shoulder, and reads apart from
board A's sigil (five spokes) and the lungs (two lobes, maroon) at the
same chest. The spines are thorns on the slot's flank; Cacophony mid-snap
is the bell split with the cracks driving in from the throat. The last
panel is the 4v4 at game zoom, 1 px per unit: Cacophony goes off on the
front foe, the foe Monk behind takes Soul Bind's knot as it heals the
hexed one (the white pin is the heal's art), a gag and a vial sit on the
far foe. The leech says Dark hex at this size; the snap carries the
trigger.

## The stack

Malaise, Cacophony, Soul Barbs and Atrophy on one body at 2.4x: one
leech, one pool (the hex slot is shared), each curse at its own place:
belt, throat, flank, brow. Nothing on the striking hand, which is board
A's.

## Floors

Row 12: Heavenly Court marble, Isle wet sand, Training Ground grass
without the rim and with it. Deep and smoke carry on the pale floors
without a rim; the pools read as shadow. The pale fill of the vial and
the rime's beads are the marks that could fight a pale floor, and each
sits in a deep smoke housing (the flask, the spine line), which is why
they do not. Marks on the body (vial, bell, gag, lungs, knot, spines,
band) are lit along their upper edge on every floor, since the body is
dark everywhere. On the Training Ground without the rim the pools merge
with the ground, the leeches' tails vanish past the rim and the vial's
drip is lost where it lands, as #5289 found for soot; with the rim
(`rimOn`, the dark-floor rule) the pools and the leeches are edged in the
pale violet and the kit reads. Nothing else changes.

## Reduced motion

The worn marks hold as stills: the vial's bead hangs mid-fall, the lungs
do not breathe, the band does not squeeze, the rime never moved. Every
snap is its mid frame held for the 300 ms: no cracks growing, no shards
flying, no pulse running. The end beat is the worn frame until the status
leaves the snapshot. Nothing on this board needs motion to be told from
its neighbours; the places and the silhouettes carry it.

## For the renderer

- The eleven marks are `onBody`, `paintOver`, keyed on the status id, at
  the places the vocabulary names: the throat (0, -0.52 r), the brow
  (0, -0.8 r), the belt (+0.38 r, +0.42 r, the shield side), the nape
  (+0.2 r, -0.62 r), the chest (0, -0.15 r, board A's) and the rim on the
  slot's flank for the spines. The pools are the `paintGround` exception,
  inside r+6. Vocal Minority and Ulcerous Lungs put a mark on every body
  they land on; each is its own status instance and draws its own.
- A snap is an `impact` on the body that takes the damage, keyed on the
  curse's own skill id. Every trigger goes out as a combat message under
  that id with the Necromancer as its caster (`skillId` on the status
  trigger, `triggers.ts`): Cacophony on `bearer-uses-skill` for a shout or
  a chant, Soul Barbs on `bearer-gains-hex-or-enchantment`, Wither on
  `bearer-energy-empty`. The 300 ms snap is the impact's; the worn mark
  itself does not change. A snap is a hit with `damage >= 1`, as #5364's
  smiting board reads `judged()`.
- Soul Bind's snap is on the healer, not the bearer. Its trigger on
  `bearer-healed-by-skill` targets the healer, so the message's one hit
  is the healer's and the hexed body has no event: the impact plays at
  the healer's chest, and the bearer's worn knot does not move. The
  healer's own heal message is a different message under the Monk's skill
  id and draws the Monk's art; the two are not ordered, and the board
  does not ask them to be.
- The cast shares the key. The Necromancer's cast message (`skill-used`
  plus the `status-applied` of the hex) goes out under the same skill id,
  and `signatureStrikeOf` (`combat-feedback.ts`) makes it a hit with
  `marked` set, since `onBodyOf` finds the fresh hex. That hit draws
  nothing from the impact: the cast is the `CastArt` and the mark forming
  is the `onBody`'s first frames. Vocal Minority's and Ulcerous Lungs'
  casts carry one such hit per body.
- Ulcerous Lungs' trigger is an `apply-status` of Bleeding with no
  damage, so its hit is neither `marked` (the status applied is not the
  curse) nor damaging, and `signatureStrikeOf` makes nothing of it today.
  The cough wants a render-only count on `ImpactHit` of the body's
  `status-applied` events under the curse's id, the twin of the `removed`
  count the Holy boards ask for (#5365, #5366), the cough playing when it
  is above zero. Until
  then the Bleeding disc cue is the whole answer, and the lungs stay as
  they are.
- Depravity, Spinal Shivers and Shivers of Dread play nothing today.
  Depravity's trigger is an `energy-loss` splash, and an energy loss is
  not a hit (`ImpactHit` has no energy field and `signatureStrikeOf`
  counts no `energy-loss` event). The shivers' trigger is an `interrupt`
  and a `pay-energy-or-end` on the caster, and the cold hit that set it
  off is another skill's message; nothing under the curse's id reaches
  the bearer as a hit. Both would need a render-only field for the lost
  energy or the interrupt on the hit, and this board does not ask for
  one: the worn vial, with its lean and crack, and the worn rime are the
  look until the frame can see those events. The spill toward the near
  foe and the shiver are drawn here so the shape is set when it can.
- Wither's end is its own trigger (`endsWhenTriggered`): the burst impact
  and the `OnBodyEnd` of the status play as one beat, shards still landing
  as the leech sinks. Wither's and the shivers' end on the caster's death
  (`endsOnSourceDeath`) is the plain end beat.
- Malaise and Atrophy are worn only and read nothing. The vial's fill
  cycles on the match clock, since the frame carries no energy; the band's
  squeeze is the first 400 ms of the worn life. Vocal Minority's refusal
  happens before any message (`cannot-shout-or-chant`), so nothing is
  drawn: the gag alone is the reason. No dashed ring and no energy bar
  are drawn in game.
- The leech, the pool, the hex halo, the brass ring and the bars are the
  Blood hex board's and the renderer's as they are; no art here replaces
  them. Bounds: the body's radius plus 6 u, the spines at r+4.

## Out of scope

Boards C and D of this slice (the rot and the conditions, the wells and
strips), Death Magic and Soul Reaping, the renderer's hex halo, brass
ring and health bar, the leech and the pool themselves, the energy and
interrupt fields the renderer lacks, mechanics and sound.
