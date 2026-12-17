# Domination Magic hexes: signature study (Mesmer slice 2)

The second Mesmer slice of the signature visuals epic (#5273): the
Domination Magic skills that leave a hex on a foe. Sixteen hexes:
Backfire, Empathy, Wastrel's Worry, Wastrel's Demise, Mind Wrack,
Overload, Diversion, Shame, Guilt, Mistrust, Ignorance, Panic,
Enchanter's Conundrum, Price of Pride, Power Flux and Visions of Regret.
The interrupts, disables and signets of the rest of Domination are the
next board. The board is `5273-arcane-statuses-study.png`, drawn by
`scripts/assets/5273-arcane-statuses-study.mjs` on
`arcane-status-vocab.mjs`, which builds the marks on the Arcane
vocabulary of the first Mesmer slice (`arcane-study-vocab.mjs`, #5350's
pane, glyph ring, thread of thought, shards, motes and snap).

Four beats per hex: the cast as the mark forms (400 ms), the mark worn,
the trigger (or the arrival, or the other case the hex has), and the
end beat (or the other case), where reduced motion is also described.
Then the kit on the two palest and the two darkest shipped floors, the
sixteen glyphs at 3.6x by silhouette, three panes stacked on one body
at 2.4x, a 4v4 at game zoom, and the reduced-motion stills. Bodies are
r 14 u at 1.4 px per unit with the renderer's bands drawn in: the brass
enchantment ring at r+2.5..r+4, the health bar at r+8..r+12, the violet
hex halo over it, the cast bar at r+15..r+19.

## Family language

Arcane is the mind (#5350): glass, thought as a thread, violet with a
plum edge, pink only where something breaks. The strikes' pane is the
impact that forms round the head and is gone. This board hangs the pane
up and leaves it there.

**The hex is a pane of glass hung beside the head**, 5.2 by 7.2 u at
the hex slot (0.82 r right, 0.8 r up from the body centre, the place
every worn hex has taken since Rodgort's Mark), half the strikes' pane.
A shard of mirror stuck in the mind. The renderer's violet halo stays
the read of "hexed"; the pane says Arcane, its silhouette says what kind
of hex, and the glyph on it says which.

**Three silhouettes** (row 0, second panel, at 2.4x):

- **whole**: a recurring hex. It shatters toward the head when it
  triggers and forms again in the same beat. Backfire, Empathy,
  Wastrel's Demise, Mind Wrack, Panic, Visions of Regret.
- **cocked**: a one-shot hex, the pane leaning hard with a hairline
  already in it. It shatters once and is gone. Diversion, Shame, Guilt,
  Mistrust, Wastrel's Worry, Price of Pride.
- **frosted**: a passive hex, the glass gone matte lilac with a dull
  highlight. Nothing to trigger; its whole job is to be seen on the
  foe's status row. Ignorance, the Conundrum's slowing, Power Flux's
  degeneration.

**One trigger for all** (row 0, third panel): the pane flashes glass
white in a pink ring and shatters toward the head, shards flying in,
not out. What the hex does is drawn where it happens: damage is a pink
spark at the head and the bar drops; a failed spell is the snap at the
foe's own hand, the strike board's interrupt mark; lost energy is motes
rising off the head; stolen energy is motes on a thread to the caster's
hand. Nothing shakes, and nothing is drawn from the caster when a hex
triggers: the caster may be across the map. The motes of a steal are
the one thing drawn toward the caster, and only because the caster
receives them.

**Nothing on the ground** but the end. A pane ends by dissolving into
three dust motes that fall to the feet, where a lilac dust ellipse
settles for a moment (the strike boards' aftermath). Nothing reaches
r+6; the bar at r+8 stays clear.

**The elite edge**: Panic, the Conundrum and Power Flux carry #5274's
gold on the pane for the elite's first second, then it goes. Price of
Pride is not an elite but keeps a thin gold edge for its whole life:
the gold says it watches for one.

## The sixteen

Rows 1 to 16. Durations and numbers are the game's, from
`catalog/mesmer.ts` and `statuses/mesmer.ts` (ranges run from 0 to 12
Domination Magic); the captions carry them. Where the game differs from
the wiki, the game wins: Backfire's 119, Diversion's 47 s, Price of
Pride's energy.

**Backfire** (whole, 10 s): the hook glyph, the cast turned back.
Whenever the foe casts a spell it takes 119 damage. The trigger is
drawn as the foe's own hand glow running back up a pink thread into its
head, the pane shattering toward it, the spark the damage. The cast is
not interrupted: the cast bar keeps filling. A beat later the spell has
landed on its target anyway, the shards are falling, and the pane is
forming again.

**Empathy** (whole, 5..13 s): a sword glyph, blade and guard. Whenever
the foe attacks it takes 39 damage. The swing is a steel-white arc at the
foe's hand (#3191's attack arc) and the same arc mirrored as a pink
slash across its own head; the pane shatters, the spark is the damage.
The swing itself lands.

**Wastrel's Worry** (cocked, 3 s): an hourglass, sand running. The
lower half of the pane fills with lilac while it is worn, the only
Arcane mark that moves while worn. At 3 s the pane is full and
shatters: the spark is the damage (20..84, and the same to adjacent
foes) and the hex is over, no reform. If the foe uses a skill first, the pane dissolves to dust at
once, no damage, no shatter: a quiet end tells the player it was wasted.

**Wastrel's Demise** (whole, 5 s): the hourglass with the lower bulb
filled, the sand already ran. 8 damage every second, to it and adjacent
foes: the pane flashes and a small spark takes the damage, the bar drops
a step, no shards. Each pulse is an `impact` under Demise's own skill id,
not a trigger, drawn like any other. A crack grows in the pane with
the time; five pulses, then it ends on time. If the foe uses a skill it ends early: the pane dissolves to dust
mid-pulse, no final damage. Worry and Demise are the two Arcane marks
that reward a foe for acting.

**Mind Wrack** (whole, 5..33 s): a web, three hairlines from the
centre, a mind starting to crack. Each of the caster's other Mesmer
skills on the foe costs it 1 energy: the pane flashes and one mote
leaves the head. The cracks in the web are the hex's remaining time,
as Demise's are, not a count: the client knows no count. The trigger
that empties the energy carries damage (15..83), so that impact
shatters the pane for real, the spark is the damage, and the hex ends.

**Overload** (whole, 5 s): the burst glyph. If the foe is using a skill
as the hex lands, it takes 15..63 damage and adjacent foes 11..47. The
pane forms already cracked while the foe's hand still glows, shatters at
once, and the strike board's echo carries the adjacent share. Either way
the hex is then worn for 5 s as -3 health degeneration: the pane sits
whole and the bar's own degeneration tick does the rest, the mark draws
nothing for it. If the foe was idle there is no damage and the pane
simply forms whole. The player reads the difference at the first frame:
cracked means it hit.

**Diversion** (cocked, 6 s): an open coil with a barb, the recharge.
The next skill the foe uses takes 47 s longer to recharge. The pane
shatters with no spark (no damage) and the coil grows into a glyph ring
round the head, the mind being bound, which sinks into the head and is
gone with the dust. The health bar never moves in this row: Diversion
costs time, not health.

**Shame** (cocked, 6 s): a bar over a small red dot, the foe's spell on
its own side. The next spell the foe casts on its own side fails and
the caster steals 12 energy. The snap at the foe's hand (the spell fails),
the pane shatters with no spark, and three motes leave its head on a
thread toward the caster, arriving at the caster's hand. The ally was
never healed.

**Guilt** (cocked, 6 s): the same bar over a small blue dot, the foe's
spell on our side. Shame and Guilt are twins, told apart by the dot;
the dots are 1.3 u, the only red and blue on any Arcane mark (row 9,
last panel, at 2.4x).

**Mistrust** (cocked, 6 s): a bar with a pink spark under it, the spell
fails and it hurts. The next spell on one of our allies fails and deals
50 damage to the foe and 38 to nearby foes (81 u). The snap at the hand,
the pane shatters with a spark, and the echo steps toward both nearby
foes. One beat holds all three reads. If 6 s pass with no spell on our
side the pane dissolves to dust: a cocked pane that was never sprung.

**Ignorance** (frosted, 8..18 s): a signet's seal, grey, barred. The foe
cannot use signets; a passive hex. If the foe tries a signet the
renderer refuses it, and the study shows why: the grey seal at its
chest, barred pink, and the pane flashes once, no shatter. The frost
dissolves to dust like any pane.

**Panic** (elite, whole, 1..8 s): three linked dots, minds sharing
one panic. One thread to the target, and a pane forms on it and on
every nearby foe at once, each with the gold edge of an elite's first
second. Worn, the panes are three separate hexes on three bodies with
nothing between them: at rest Panic looks like three Visions. When one
foe uses a skill, the trigger impact carries every hit, so for that
one beat a pink hairline runs from the actor's slot to each other
casting foe, whose pane flashes and takes the snap; the one who acted
is not interrupted. The line is gone with the beat. The panes crack a
step with time and each ends on its own clock, to dust.

**Enchanter's Conundrum** (elite, frosted, 10 s): a frosted pane with a
brass glyph, the enchantment ring in miniature with a knot through it;
the gold edge for the first second. The foe casts enchantments slower:
its cast glow goes frosted grey and a second, lagging progress arc runs
under the first, the cast bar filling at a third of its speed (2..2.8
times slower). If the foe was unenchanted as the hex landed, the pane
forms and shatters in the same beat (10..82 damage) and the echo
carries 7..61 to the adjacent foe,
then it is worn as on the left. The brass knot is the one brass on an
Arcane mark; it says enchantment and nothing else.

**Price of Pride** (cocked, 5 s): a crown glyph on a cocked pane with a
thin gold edge. The next elite skill the foe uses costs it 3..13 energy:
the gold edge of #5274 flashes round the foe, the pane shatters with no
spark, three motes rise off the head, and the elite goes off. One shot,
so the dust falls at once; no damage anywhere in the row. The player
reads the gold pane on a foe as a tax on its elite, and the foe's
player reads it the same way.

**Power Flux** (elite, frosted, 4..9 s): a drip glyph, three motes one
under the other; gold-edged for the first second. The cast interrupts a
spell or chant (the snap at the foe's hand) and the interrupted foe
suffers -2 energy degeneration: one mote rises off the head, slowly,
every two seconds. Nothing flashes, nothing triggers. If the foe was
not casting there is no hex at all: the thread arrives and nothing
follows, no impact and no `onBody`. The cast art cannot know what comes
after it, so no miss is drawn; the absence is the miss. No spark
anywhere in this row: Power Flux never deals damage.

**Visions of Regret** (elite, whole, 10 s): an eye, the mind watching
its own regret. A thread to the target; a pane forms on it and on each
adjacent foe (not the nearby one), each its own hex, no link between
them. Each takes 10..26 damage whenever it uses a skill, and 5..33 more if it
wears no other Mesmer hex: a violet ghost of its body steps back out of
it (the vision), its pane shatters and the spark is the damage; the
target's pane is untouched. Recurring, each on its
own clock. Visions and Panic are the two Arcane hexes that land on
several bodies from one thread.

## Reads apart

Row 18. The sixteen glyphs at 3.6x on their own silhouettes: the whole
panes carry the recurring glyphs (hook, sword, ran hourglass, web,
burst, three linked dots, eye), the cocked ones the one-shots (running
hourglass, barbed coil, bar over red, bar over blue, bar over a spark,
the gold crown), the frosted ones the passives (barred seal, brass knot,
drip).
Silhouette first, glyph second: a player who cannot read the glyph at
game size still knows whether the hex will fire again, once, or never.
The 4v4 at game zoom (1 px per unit) finds the hexed from across the
field by halo and pane; a Backfire triggering on a casting foe is the
pink of the trigger, the brightest thing in the panel.

## The stack

Row 18's third panel: Backfire, Diversion and Ignorance on one body at
2.4x. One slot holds them all: the `fan`th Arcane pane hangs 2.4 u left
and 2.6 u up of the first, behind it, so the whole pane in front,
the cocked one behind, the frosted one at the back. Nothing past the
dashed r+6, the bar clear.

## Floors

Row 17: a whole, a cocked and a frosted pane, and Backfire triggering,
on heavenly ground `#e8dfc8`, wet sand `#878472`, Training Ground grass
`#353926` and the hall `#3a3834`. The plum edge `#4e2466` round every
pane holds it against the pale stone, as it did the strikes' pane, and
the glass highlight `#f7ecff` and the lilac carry it on the dark floors.
On wet sand the frosted pane is the one to watch: its matte lilac is
close to the floor and the plum edge is what keeps it. Nothing is drawn
on the ground, so #5289's lit-rim rule for dark floors has nothing to
do here.

## Reduced motion

Row 19, at 2.4x. The cast is the pane standing half-formed at the end
of the thread for 300 ms, then the worn frame; no glyph ring spins, no
mote rises. The trigger is the mirrored slash (or the snap, or the
hand glow) and the shards standing round the slot for 300 ms with the
spark held at the head, then the worn frame again, the pane whole. The
steal is the three motes standing on the thread between the foe's head
and the caster's hand for 300 ms, no travel, then gone. The end is the
pane half gone with its dust already at the feet as one frame; Worry's
sand is held at the level it would have reached.

## For the renderer

- The sixteen hexes are `onBody`, keyed on the hex's skill id: kind
  (whole, cocked, frosted) and glyph by id. A trigger is an `impact`
  keyed on the hex's own skill id at the wearer, as the Holy board's
  judgement beat and the Dark board's bite are: `caster` on that frame
  is the hex's caster, not the wearer, so nothing is drawn from it.
  The trigger's extras are drawn at the wearer too: the snap at its
  hand, the spark at its head, the motes off its head.
- Shame's and Guilt's steal is the one travel: motes on a thread from
  the wearer's head to the caster's hand, drawn only when the caster
  is on screen; off screen the motes rise and fade.
- Panic and Visions of Regret are one `onBody` per hexed foe, and an
  `OnBodyArt` paints one body and sees no other, so nothing spans
  bodies while worn. Panic's pink line is drawn by the trigger
  `impact`, whose frame carries the hits, from the actor to each foe
  it snaps, for that beat only.
- Overload and the Conundrum's unenchanted case are `cast` plus
  `impact`: the pane forming cracked and shattering in one beat, the
  echo to adjacent as `dark-strikes.ts` and the Fire strikes carry
  theirs.
- Worry's sand, Demise's and Mind Wrack's cracks and the elites' gold
  are the pane's own state: the `onBody` draws from the hex's remaining
  time only (a snapshot status is id, end, duration and caster; there
  is no counter, and the slice adds no wire field). Overload's degeneration
  and Power Flux's are the bar's and the energy row's; the mark adds
  only Flux's slow motes.
- Power Flux's hex is applied only to a foe that was casting. A
  `CastArt` cannot know what follows it, so there is no miss art: the
  cast is the thread, the hit is the snap `impact`, the hex is the
  `onBody`, and a cast with neither after it simply shows nothing more.
- Everything is `paintOver`; the end's dust ellipse is the only
  `paintUnder`. Nothing above r+6. The pane is 5.2 by 7.2 u at the slot
  (0.82 r, -0.8 r); the stack fans the `n`th pane 2.4 u left and 2.6 u
  up, behind.

## Out of scope

The rest of Domination Magic (Power Leak, Power Lock, Power Spike,
Power Block, Complicate, Blackout, the thieveries, Chaos Storm,
Aneurysm, Hex Breaker, Psychic Distraction, Signet of Distraction,
Signet of Weariness), the next board; Illusion, Inspiration and Fast
Casting; the renderer's halo and the status row themselves; mechanics
and sound.
