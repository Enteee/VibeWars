# Illusion Magic, the images that feed: signature study (Mesmer slice 4, board A)

The fourth Mesmer slice of the signature visuals epic (#5273), board A
of three: the ten Illusion Magic skills that feed on the mind. Conjure
Phantasm, Conjure Nightmare, Phantom Pain, Shrinking Armor, Crippling
Anguish, Migraine, Images of Remorse, Illusion of Pain and Recurring
Insecurity are the degeneration hexes; Accumulated Pain is the one spell
among them, the test of how many images the foe already carries. Board
B is the misstep (the foe strikes the image: Clumsiness, Ineptitude,
Signet of Clumsiness and their kin), board C the burden and the mask
(Imagined Burden, Ethereal Burden, the Visages and the self illusions).
The three boards share one mark; this one establishes it.

Board A on one sheet: `scripts/assets/5273-arcane-illusion-study.mjs`
draws `5273-arcane-illusion-study.png` (1076 by 4792, 1.88 MiB) with
the kit in `scripts/assets/arcane-illusion-vocab.mjs`, which builds on
the hex board's `arcane-status-vocab.mjs` (the pane at the slot, the
three silhouettes, the shatter, the dust) and adds the phantasm, its
four stands, the silvering, the feed, the step-in, the dispel, the
pulse and the strike pane's Illusion glyph. Every number on the board
is the catalog's (`packages/game-core/src/skills/catalog/mesmer.ts`,
`statuses/mesmer.ts`, `catalog/shared.ts`) at rank 12, not the wiki's;
where they differ the caption says which. A family row, then ten rows
of four beats (the cast, worn, the beat or the test, the end or the
other case), then the floors, the reads-apart row with the glyph sheet,
the stack and a 4v4 at game zoom, and the reduced-motion stills. The
study is at 1.4 px per unit, the close-ups at 2.4, the glyph sheet at
3.6, the 4v4 at 1.

![Arcane illusion study](5273-arcane-illusion-study.png)

## Family language, continued

Arcane is the mind (#5350): glass, thought as a thread, violet with a
plum edge, pink only where something breaks. The hex board hung the
pane at the slot and gave it three silhouettes: whole for a hex that
triggers and stays, cocked for one that triggers and goes, frosted for
one that only sits. Domination is the mind under attack, a shard of
mirror hung beside the head. Illusion is the mind deceived: what the
foe sees is not there. This board adds the image and four rules:

- **The phantasm is the mark.** A ghost of the body's own outline,
  plum under lilac with a glass-pale face, standing a half-step off the
  body. It is the thing the foe believes in. The hex still hangs its
  pane at the slot, in the hex board's silhouette and with its glyph;
  the ghost is what says Illusion from across the map.
- **Where the ghost stands says what the hex does.** Behind, up and
  back of the body at (-0.75 r, -0.5 r): degeneration, the image feeds
  on the body (this board). Ahead: the misstep, the foe strikes the
  image (board B). Trailing, heel to heel on a glass chain: the burden
  (board C). Over, on the body and larger: the mask, an illusion worn
  (board C). Row 0 shows the four side by side at the study's 1.4x: at the
  2.4x close-up scale four stands do not fit one panel.
- **An Illusion pane is silvered.** A second highlight bar along the
  pane's lower right edge. Domination's pane is a window, it shows
  what is there; Illusion's is a mirror, it shows what is not. The
  strike pane of Accumulated Pain is not silvered: silvering is for
  what stays.
- **The feed is Health crossing into the image.** Square motes rise
  from the body's head into the ghost, one per pip of degeneration: the
  hex board's energy motes turned toward the image. Nightmare's eight
  and Phantom Pain's three are told apart by density, not by counting.
- **Two ends.** A plain image's pane dissolves to the feet like every
  Arcane hex and the ghost thins with it. A hex that leaves something
  at its end plays the step-in: the ghost steps into the body with a
  pink ring widening as it goes, and the condition's cue appears where
  it stood. A dispel is the hex board's shatter: the image was never
  there. The catalog's `ends` trigger fires on removal too, so a strip
  of Phantom Pain plays the step-in and wounds.

Nothing past r+6 but the ghost, which is not on the body: it is behind
it, and its far edge crosses the band by design.

## The ten

Four beats each; the row's title carries the catalog's numbers.

- **Conjure Phantasm** (10 energy, 1 s, 5 s recharge): degeneration 5
  for 15 s (15.2 at rank 12, 15 on the wiki). The cast is the hex
  board's glyph ring at the hand, the thread to the slot, the pane
  forming frosted and the ghost stepping out of the body to stand
  behind it. Worn: the silvered pane, the ghost, five motes on the
  feed. The glyph is the phantasm itself, a lone figure. The end is
  dust and the ghost thinning: no step-in, no shards, the plain image
  simply stops being believed.
- **Conjure Nightmare** (15 energy, 1 s, 5 s recharge): degeneration 8
  for 13 s (13.2). The same cast; the energy shows nowhere but the
  caster's bar. Eight motes on the feed, the densest of the board. The
  glyph is the figure with a second, inverted figure hanging from its
  head, the dream over the dreamer. The row sets it beside a Phantasm:
  five motes against eight.
- **Phantom Pain** (5 energy, 2 s, 10 s recharge): degeneration 3 for
  10 s; when it ends, Deep Wound for 17 s. Three motes, the lightest
  feed; the glyph is the figure with a gap in its body. Nothing warns
  of the end while worn: the pane says Arcane, the glyph says which.
  The end is the step-in and the Deep Wound's cue where the ghost
  stood. The other case is the foe's monk stripping it early: the
  step-in plays all the same.
- **Shrinking Armor** (5 energy, 1 s, 8 s recharge): degeneration 3 for
  10 s; when it ends, Cracked Armor for 17 s. Phantom Pain's weight
  with a different glyph (the figure inside a frame that closes on it)
  and a different condition. Its ghost stands a shade smaller than the
  body (0.8), the one stand-size tell on the board. Step-in at the end,
  and the Cracked Armor's cue; ends on removal too.
- **Crippling Anguish** (elite; 10 energy, 1 s, 20 s recharge, the PvP
  numbers): degeneration 5 for 17 s and the foe moves 50% slower. The
  pane forms with the elite's gold edge; the glyph is the figure bent
  at the knee with a bar across its legs. Worn: five motes and the hex
  board's slowed cue, the lagging progress arc under the body, drawn
  only while it moves and only toward where it goes. The catalog slows
  by the hex itself, not by Crippled: no condition cue, so the arc is
  the only tell. The end is dust; the slow goes with the hex.
- **Migraine** (elite; 10 energy, 2 s, 12 s recharge, the PvP numbers):
  degeneration 7 for 14 s (the catalog's flat 14, not the wiki's
  rank-scaled 13.6) and the foe's skills take twice as long to
  activate (the catalog doubles every skill; the wiki exempts attacks).
  Gold-edged pane; the glyph is the figure with a jagged line through
  its head. Seven motes. At rest the slow shows nowhere; when the foe
  casts, its bar fills at half speed and a lilac drag bar above it
  stands where the cast would be by now. The end is dust; a cast
  underway keeps its slowed length.
- **Images of Remorse** (5 energy, 1 s, 5 s recharge): degeneration 3
  (2.6) for 9 s; if the foe was attacking as the hex lands, 44 typeless
  damage. The test is at the cast, once: the steel arc of the foe's
  swing, the thread arrives, the pink spark at the head is the damage.
  The glyph is two figures, one pale and behind: the image and the
  regret. The other case is a cast on a foe that was not attacking: no
  spark, the pane forms all the same, and that is not a miss.
- **Accumulated Pain** (5 energy, 2 s, 15 s recharge): a spell, not a
  hex. 30 typeless damage, and if the foe has two or more hexes, Deep
  Wound for 17 s. No pane at the slot, no ghost of its own: the hex
  board's strike pane forms round the head with Illusion's glyph on it
  (the notch, a wedge cut from a bar), the spark is the damage, and the
  pane shatters toward the head as a hex board trigger does. Hit and
  test are one tick; the shatter plays either way, the Deep Wound's cue
  is the difference.
- **Illusion of Pain** (10 energy, 2 s, 5 s recharge, the PvP numbers):
  9 damage a second (8.6) and degeneration 9 (8.6) for 8 s; when it
  ends, the foe is healed for 103 (`ILLUSION_OF_PAIN_HEAL` at rank 12).
  Nine motes, the heaviest feed, and it is the half of it: every second
  a pink ring leaves the body and a spark burns at the head. The glyph
  is the figure with a spark in its chest. The end is the step-in and a
  glass-white ring closing on the body as the bar goes up; the game's
  heal cue takes over. The other case is a recast while worn: the heal
  fires first, round the half-formed pane, then the new hex lands.
  Stripping it heals the foe.
- **Recurring Insecurity** (elite; 10 energy, 1 s, 3 s recharge):
  degeneration 5 for 5 s; when it ends, if the foe has another hex, it
  is reapplied. The only whole pane on the board, gold-edged; the glyph
  is the figure with a closed ring round it. The row wears it beside a
  Domination pane fanned behind it. At the end with another hex on the
  body the whole pane shatters and forms again, as Backfire's does at a
  trigger, and the ghost steps back out of the body: a new 5 s, no
  spark, no damage. At the end alone it dissolves to dust like any
  image. The board draws both so the two ends read apart.

## Reads apart

The ten glyphs at 3.6x, every one the phantasm varied: lone, with the
hanging dream, gapped, framed, bent with a bar, the ache through the
head, two figures, the notch, the spark in the chest, ringed. Gold
edges on the three elites. At game zoom the pane's silhouette and the
silvering are read first, the ghost's stand second, the glyph last and
only up close; the glyph sheet is there so that up close they are not
confused.

The feed and the pulse at 2.4x, over each other: the Nightmare's eight
square motes on their way up into the ghost and Illusion of Pain's
second, the pink ring leaving the body and the spark at the head.
Square motes are the feed; the spark is damage; the ring is the pulse.

A 4v4 at game zoom (1 px per unit): Illusion of Pain pulsing on one
foe, a Nightmare on the next, an elite Anguish slowed on the third, a
Phantasm forming on the fourth. The ghosts read as a pale second rank
standing behind the red one.

## The stack

Three hexes on one body at 2.4x: a Nightmare in front, silvered;
Diversion cocked behind it; Ignorance frosted at the back: the hex
board's fan, the `n`th pane 2.4 u left and 2.6 u up, behind. One ghost
behind the body whatever else is worn, however many images: the ghost
is the body's, not the hex's. The feed of the front image is the one
drawn; two degenerations on one body are the bar's business.

## Floors

The kit (Illusion of Pain pulsing, an elite Anguish slowed, a Phantasm
at rest) on the two palest and the two darkest shipped floors.
Heavenly ground (#e8dfc8): the plum edge holds the panes, and the
ghost's lilac is its own against the pale stone. Wet sand (#878472):
the same; the ghost's pale face is the brightest point of it, and the
motes read as a dotted line from body to ghost. Training Ground grass
(#353926): the plum sinks, the lilac carries the ghost and the glass
face the panes; the ring of the pulse is what moves. The hall
(#3a3834), the darkest floor: the ghost reads best here, lilac on
near-black, and the pink of the pulse is the brightest thing in the
panel on every floor, which is the point. The slowed arc is the
renderer's and is not judged here.

## Reduced motion

The cast: the pane half-formed at the end of the thread and the ghost
half-way out of the body, for the cast's first 300 ms, then the worn
frame. No ring spins, no mote rises. Worn: the motes stand on the line
from body to ghost at fixed stations, one per pip, and do not climb;
the count still reads, the motion was the garnish. The pulse: the ring
held at half its travel and the spark at the head for 300 ms each
second, then the worn frame. The ends: the step-in as one frame, the
ghost half in the body, the ring at half, the condition's cue already
there; a plain image's end as the pane half gone, the ghost half
thinned, the dust at the feet.

## For the renderer

What the client has today, and what each signature keys on. One thing
is not on the wire; it is named below.

- **The pane, the ghost and the feed** are `onBody`, keyed on the hex's
  skill id, as the hex board's panes are: silhouette and glyph by id,
  the ghost's stand by id (all behind on this board), the mote count a
  constant per id (the degeneration is the status definition's, not a
  wire field). The gold edge is the elite flag.
- **The step-in is this skill's own `impact`, on a hit that is not
  `marked`.** Phantom Pain, Shrinking Armor and Illusion of Pain carry
  an `ends` trigger under their own skill id, and the simulation logs
  it as that skill firing (`#logFired`), so `signatureStrikeOf` fires
  the hex's `impact` a second time at the end. The impact branches on
  the hit alone: the cast's hit is `marked` (the hex's `status-applied`
  with its `onBody`), and draws the pane forming; the end's hit is not
  `marked`, has no `damage`, and for Illusion of Pain has `healed`,
  and draws the step-in. Deep Wound and Cracked Armor have no `onBody`,
  so the end hit never reads as a mark; their cue is
  `body-conditions.ts` as it is, and the step-in leaves it there. The
  trigger fires on expiry, on a strip and on death alike, so the one
  impact covers every end.
- **The hex's own end is `OnBodyEnd`, and for these three it draws
  nothing.** The status leaving the snapshot and the trigger impact
  always arrive together, the snapshot's drop up to a tick behind, and
  a step-in drawn from both would play twice, the Mistrust and
  Wastrel's Worry bug of #5385. The impact carries the step-in and
  Illusion of Pain's closing ring; the `OnBodyEnd` of those three is
  empty. The seven plain images have no end trigger and no second
  impact: their `OnBodyEnd` is the dust and the thinning ghost, as the
  hex board's panes end.
- **The dispel** is the hex board's: a strip arrives as the stripper's
  `impact` and the stripped pane's `OnBodyEnd`, and the shatter is
  drawn there. The three with an `ends` trigger have no shatter of
  their own: stripped, they step in, the wound was earned.
- **Death.** The `ends` trigger fires when the bearer dies too
  (`endAll` on death), so the step-in impact arrives at a corpse, and
  `arena-scene` has already forgotten the body's `OnBodyEnd`. The
  impact draws nothing on a dead actor: the image died with the body,
  and the heal or the wound it would have left has nobody to land on.
- **Images of Remorse's spark** is the damage event from the skill's
  id in the cast's tick, on the hexed body, drawn as the hex board's
  trigger spark at the head; the hex is the `status-applied` that
  follows it. A cast with no damage after it is the hex alone.
- **Accumulated Pain** is `cast` plus `impact`: the strike pane forms
  round the head and shatters in one beat as Overload's does. The
  damage event is the spark, and the Deep Wound's `status-applied` in
  the same tick is the test passed; nothing else distinguishes the
  cases, and nothing more is needed.
- **Illusion of Pain's pulse** is the damage event the status sends
  every whole second from the hex's id; the ring and the spark are
  drawn from it, not from a clock. The end heal is the end hit above:
  the hex's own `impact` with `healed` and no `damage`, and the closing
  ring is drawn from `healedFor`. A recast is one impact whose hit is
  both `marked` and `healed`, with no separate end hit: the pane forms
  and the ring closes in the same beat, as row 9 draws it.
- **Migraine's drag bar** is the renderer's own: the snapshot carries
  only `castProgress`, a fraction, already slowed by the simulation.
  With Migraine in the body's status list the lilac bar sits at twice
  that fraction, capped at full: where the cast would be by now. No
  catalog lookup, no duration on the wire. The slowed arc of Crippling
  Anguish is the hex board's slowed cue on the body's movement. Neither
  sends an event.
- **Recurring Insecurity's reapply is silent.** The status loop resets
  the hex's remaining time in place when it would expire with another
  hex on the body (`status.ts`, `reappliesOnExpiryIf`): no
  `status-expired`, no `status-applied`. The client sees the same
  status with its end moved forward by a full duration. The shatter
  and re-form keys on that: an `onBody` whose remaining time jumps up
  without the status leaving the list. If that read proves too fragile
  on the client, the ask is a `status-renewed` event, a sibling of
  `status-spread`; the board draws the beat either way.
- Everything is `paintOver`; the dust ellipse and the ghost are the
  only `paintUnder` (the ghost stands behind the body). The pane is
  5.2 by 7.2 u at the slot (0.82 r, -0.8 r); the ghost at (-0.75 r,
  -0.5 r), one body radius, 0.8 for Shrinking Armor; the step-in's ring
  from the ghost's centre to r+4; the pulse's ring from r to r+6 in its
  300 ms.

## Out of scope

Boards B and C (the misstep, the burden and the mask), Inspiration and
Fast Casting, the renderer's halo, condition and heal cues themselves,
the renewed-status event itself, mechanics and sound.
