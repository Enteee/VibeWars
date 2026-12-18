# Illusion Magic, the burden and the mask: signature study (Mesmer slice 4, board C)

The fourth Mesmer slice of the signature visuals epic (#5273), board C
of three: the twelve Illusion Magic skills that are neither a feed nor
a misstep. Imagined, Ethereal, Kitah's and Shared Burden are the
burdens: the foe drags its image behind it. Soothing Images, the two
Visages, Illusion of Haste, Illusion of Weakness and Illusionary
Weaponry are the masks: an image worn on the body, by choice or put
on. Distortion is the family's one stance and Signet of Illusions its
one signet. Board A established the mark (the silvered pane and the
phantasm standing behind, fed from the head); board B moved the ghost
ahead of the body. This board uses the last two stands board A named:
trailing, heel to heel on a glass chain, and over, the ghost worn.

Board C on one sheet: `scripts/assets/5273-arcane-burden-study.mjs`
draws `5273-arcane-burden-study.png` (1076 by 5668, 2.28 MiB) with the
kit in `scripts/assets/arcane-burden-vocab.mjs`, which builds on board
B's `arcane-misstep-vocab.mjs` (the drag bar, the glyph helpers) and
board A's `arcane-illusion-vocab.mjs` under it (the pane, the phantasm
and its stands, the dispel shards) and adds the twelve glyphs, the
chain, the trailing ghost, Shared Burden's splash, the chain's break,
the energy coming back, the mask and its face pane, the cast on an
ally, the offer (health crossing into the mask), the mask sliding off,
Crippled's hobble, the ghost blow, the Visage's beat, Distortion's
split and its block, and the signet's seal with pips. Every number on
the board is the catalog's
(`packages/game-core/src/skills/catalog/mesmer.ts`,
`statuses/mesmer.ts`) at rank 12, not the wiki's; where they differ
the caption says which. A family row, then twelve rows of four beats
(the cast, worn, the beat or the test, the end or the other case), then
the floors, the reads-apart row with the glyph sheet, the stack and a
4v4 at game zoom, and the reduced-motion stills. The study is at 1.4
px per unit, the close-ups at 2.4, the glyph sheet at 3.6, the 4v4 at
1, Shared Burden's cast at 0.8 because the splash needs the room.

![Arcane burden study](5273-arcane-burden-study.png)

## Family language, continued

Board A's four rules hold: the Illusion hex is the hex board's pane
with a silver bar on its lower edge, a phantasm of the body stands at
one of four stands, the hex's silhouette (whole, cocked, frosted) says
whether it triggers and whether it stays, and the pane dissolves to
dust at the feet when the hex ends. This board uses the third and
fourth stands and adds five rules of its own:

- **The ghost trailing is the burden.** At (-1.35 r, 0.15 r), drawn
  under the body, with a glass chain from heel to heel: three glass
  links on a plum cord. Board A placed this stand at (-0.95 r, 0.1 r);
  at that distance the ghost is under the body and the chain has no
  length, so this board moves it out, and `arcane-illusion-vocab.mjs`
  carries the new number. The stand is the family read: a ghost behind
  is degeneration, ahead is a misstep waiting, trailing is a slow. The
  chain is the one mark no other stand has, and the burdens are the
  only hexes that have it.
- **The ghost over is the mask.** The over-ghost at 1.15 r with its
  plum fill thinned so the team ring shows through, faceless, and a
  small silvered pane, 4.6 u square, at its head for a face, carrying
  the glyph. Hexes hang their pane at the slot; a worn illusion wears
  its pane as a face. On one of ours the renderer's brass ring sits
  outside it; on a foe (Soothing Images, the one hex on the over
  stand) the hex's own pane hangs at the slot as well. One ghost per
  stand: two Visages on one bearer share a ghost and fan their faces.
- **The energy comes back on a thread from the image.** Ethereal and
  Kitah's Burden pay the caster at any end: four motes on the hex
  board's steal thread, from the ghost's head to the caster's hand, as
  the chain's links fly off. The thread starts at the image, never at
  the foe: the foe lost nothing.
- **A stance is the body refusing to be where it is.** Distortion is
  the renderer's stance hoop (Hex Breaker's band on the interrupts
  board) with the over-ghost split in two, out of register by a sixth
  of a radius, no pane and no face. A block throws the halves apart
  and flares the hoop; the price is two motes off the head.
- **A signet carries its count on its seal.** Signet of Illusions is
  the hex board's seal at the chest with three pips in a row across
  its lower half, plum under glass while lit, a plum ring once spent,
  as Ether's glyph carries its charges. The seal goes to dust with the
  third spell.

The twelve glyphs are the phantasm burdened, or the mask, as board B's
were the phantasm mid-act: bent under a sack (Imagined Burden), bent
with three beads rising off it (Ethereal Burden), dragging a weight on
a cord (Kitah's Burden), two small figures under one yoke (Shared
Burden), under a slow wave (Soothing Images), the mask with a tear
(Sympathetic Visage), the mask under three strokes (Ancestor's
Visage), leaning forward with speed lines behind (Illusion of Haste),
hollow at the chest (Illusion of Weakness), an arm raised with the
arm's ghost beside it (Illusionary Weaponry), a ripple through the
figure (Distortion), the signet's diamond with a small mask in it
(Signet of Illusions). Gold edges on the three elites: Shared Burden,
Illusionary Weaponry, Signet of Illusions.

## The twelve

Four beats each; the row's title carries the catalog's numbers.

- **Imagined Burden** (15 energy, 1 s, 30 s recharge): one foe, 17.6 s
  at rank 12 (18 on the wiki); it moves at half speed and nothing
  else. Frosted: nothing triggers. The cast is the hex board's glyph
  ring and thread, the pane forming frosted, the ghost stepping out of
  the body to its heels and the chain laid from the body outward. Worn
  and walking, the hex board's slowed arc at the feet toward where it
  goes; standing still, only the ghost and the chain. The test sets it
  beside board A's Nightmare: same pane, same ghost, a different stand,
  and the chain. The end is dust, the links flying off the cord, the
  ghost thinning; the arc goes with the status.
- **Ethereal Burden** (15 energy, 1.5 s, 30 s recharge): one foe,
  10.8 s (10 on the wiki), half speed; when the hex ends, by any end,
  the caster gains 16 Energy. Frosted. The end is the chain's break and
  four motes on a thread from the ghost's head to the caster's hand.
  The other end is a strip: the pane shatters as the hex board's strip,
  the chain breaks, and the same thread runs: any end pays.
- **Kitah's Burden** (15 energy, 1.5 s, 30 s recharge): Ethereal
  Burden's numbers with its own id (16.4 Energy at rank 12; 16 on the
  wiki, which rounds), so the two can sit on one foe. The test sets
  the two side by side: the weight on its cord against the rising
  beads is the whole difference. Two burdens ending together send two
  threads, one per hex id.
- **Shared Burden** (elite; 10 energy, 2 s, 20 s recharge): the target
  and every foe in the area (109 u, the target included), 17 s (10 on
  the wiki, which this game lengthens); moves at 0.67, attacks and
  casts 1.33 times as long. Frosted, gold-edged. The cast, at 0.8x,
  is the lilac ellipse of in-the-area round the target, the first
  Illusion ground, for the cast's beat only; every foe inside gets its
  own pane and trailing ghost at once. Worn and casting it is board
  B's drag bar at 1.33x; the attack third has no mark, as on board B.
  The copies were cast together and expire together; nothing comes
  back to the caster.
- **Soothing Images** (15 energy, 2 s, 8 s recharge): the target and
  each adjacent foe, 17.6 s (18 on the wiki); they gain no adrenaline,
  and keep what they hold. Frosted, and the one hex on the over stand:
  the pane at the slot and a mask put on the foe's face, the figure
  under a slow wave. The test is the foe swinging at ours and gaining
  nothing, and there is no mark for it: adrenaline is not on the body
  and the blocked gain is silent, so the mask standing still is the
  whole tell. The end is dust and the mask thinning; no chain, ever.
- **Sympathetic Visage** (10 energy, 1 s, 20 s recharge): an ally,
  8.8 s (8 on the wiki); whenever the bearer is hit by a melee attack,
  every adjacent foe loses all adrenaline and 3 Energy; the enchantment
  stays. The cast is the ring at the caster's hand and a thread to the
  ally's head, not a slot: nothing hangs. Worn, the over-ghost and the
  face pane with the mask-and-tear glyph, the brass ring outside. The
  beat is the foe's steel arc, the face flaring, and three motes off
  each adjacent foe's head; the one out of reach nothing; the
  adrenaline has no mark. The end is the mask thinning and dust.
- **Ancestor's Visage** (10 energy, 1 s, 20 s recharge): the same beat
  and numbers with its own id, so the two stack: one over-ghost, two
  face panes, the second fanned up and left as the hex board fans a
  second pane; one brass ring, because `enchanted` is a boolean. The
  beat with both is one blow, both faces flaring, six motes off each
  adjacent foe: two energy-loss entries under two ids. The end of one
  thins its pane out of the fan; the ghost belongs to the stand and
  goes with the last mask.
- **Illusion of Haste** (5 energy, 1 s, 8 s recharge): self, 9.8 s (10
  on the wiki), you move 1.33 times as fast; when it ends, by any end,
  you are Crippled for 3 s. The cast is the self ring and the mask
  forming. Worn, the mask leads the body by a fifth of a radius, the
  one mask that does not sit square; no arc at the feet, which is for
  slows. The strip and the expiry are the same end: the mask slides
  down off the face to dust and the pink hobble under the heel is
  Crippled arriving, a stand-in for the condition's own cue.
- **Illusion of Weakness** (10 energy, 2 s, 30 s recharge): self, no
  duration; you lose 202 Health on casting; when your Health drops
  below 25% it ends and heals you for 202. The cast is the self ring,
  the mask forming, and board A's feed stood on end: six Health motes
  rising from the chest into the face as the bar drops. Worn with no
  clock, the hollow-chested glyph. The beat is the mask shattering as
  board A's dispel and the motes falling back into the chest, the bar
  climbing. A strip before the quarter heals the same: any end pays.
- **Illusionary Weaponry** (elite; 5 energy, 1 s, 10 s recharge):
  self, 30 s flat at every rank; melee attacks deal no weapon damage
  and each lands 52 typeless, never missing, never blocked. The mask's
  pane is gold-edged for the elite's second. The beat is the ghost
  blow: the hex board's steel arc at the hand in glass and lilac with
  the arm's ghost a half-beat behind, and the pink spark at the foe's
  head. The other case is a foe in a stance (the hoop) and the blow
  landing anyway: no block, no miss, nothing to float but the spark.
- **Distortion** (5 energy, instant, 8 s recharge): a stance, 4.2 s
  (4 on the wiki); you block 75% of attacks, each block costs 2 Energy,
  and if you cannot pay the stance ends. The cast is the hoop forming
  over the shoulders and the over-ghost splitting as it forms. Worn,
  the hoop and the two faceless halves a sixth of a radius apart; no
  brass ring. The beat is the foe's arc meeting the split image, the
  halves jumping apart, the hoop flaring, two motes off the head. The
  other end is a block unpaid: the hoop flares and goes, the halves
  snap back and thin, dust.
- **Signet of Illusions** (elite; no cost, 2 s, 5 s recharge): self;
  your next three spells use your Illusion Magic rank whatever their
  attribute. The cast is the hex board's seal forming at the chest, no
  glyph ring. Worn, the seal with three pips, the gold edge for the
  elite's second. The beat is a spell cast under it and one pip gone
  plum. The third spell takes the last pip and the seal with it, to
  dust, in the spell's own tick.

## Reads apart

The twelve glyphs at 3.6x on silvered frosted panes, named; the mask
at 2.4x (the over-ghost at 1.15 r, the face pane 4.6 u square with its
silver bar, the glyph at 0.7, the brass ring outside, all inside the
r+6 limit); the stack; and a 4v4 at game zoom: Imagined Burden
trailing on one foe, Shared Burden dragging a cast on the next,
Ethereal Burden ending on the third with its thread home, and ours
wearing a flaring Visage, Distortion, and the elite's mask landing a
ghost blow. At 1 px per unit the chain's links are gone and the cord
and the ghost carry the burden; the face pane is a lit square and the
over-ghost's ring the mask; the split is the stance.

## The stack

All four stands on one body at 2.4x: a Nightmare behind and fed, a
Clumsiness ahead, an Imagined Burden trailing on its chain, Soothing
Images over as a mask; three panes fanned at the slot. One ghost per
stand, four ghosts at most, never two in one place. Two burdens on one
foe (Ethereal and Kitah's) share the trailing ghost and the chain and
fan their panes; two Visages share the over-ghost and fan their faces.

## Floors

The kit (a burden trailing, a Visage flaring under a blow, Distortion
split at a block) on the two palest and the two darkest shipped
floors. On heavenly ground the plum edge holds the panes and the
chain's cord, and the trailing ghost sits under the red body so its
lilac reads against the foe, not the stone; the hoop is glass on glass
there and leans on its clasps. On wet sand the links are glass on sand
and the cord carries them. On the Training Ground grass and in the
hall the ghosts, the chain and the split read best, lilac and glass on
dark; the chain lies on the ground, and its glass links keep it off
the dark floor where a plum cord alone would go (#5289's rule for dark
marks on dark floors).

## Reduced motion

Four stills. The cast: the pane half-formed at the end of the thread,
the ghost half-way to its heels and the chain half laid, for 300 ms,
then the worn frame. The Visage's beat: the arc, the face lit, the
motes held at mid-column for 300 ms. The block: the arc, the split at
twice its offset, the hoop lit and the two motes held. The ends:
Ethereal Burden with the pane half gone, the links in the air and the
motes half-way up the thread; Illusion of Haste with the mask half-way
down the body and the hobble already under the heel. Nothing rises,
drifts or swings; the hoop never pulses; the split rests.

## For the renderer

What the client has today, and what each signature keys on. No event
carries a skill id on its own: the id is on the entry that wraps it
(`CombatLogEntry.skillId`, `FiredTrigger.skillId`), and that is what
every beat below keys on. Three things are joins on the tick or on
the log rather than events of their own; they are named.

- **The pane, the ghost and the mask** are `onBody`, keyed on the
  skill id, as the hex board's panes are: silhouette and glyph by id,
  the stand by id (trailing for the four burdens, over for the five
  masks and Soothing Images), the chain with the trailing stand. The
  gold edge is the elite flag; the brass ring is the renderer's own
  `enchanted` and stays a single ring however many masks are worn.
- **The slows and the haste have no event.** Movement multipliers,
  `attackDuration` and `castTime` are the simulation's; the trailing
  ghost and the chain are the whole read of a burden, the slowed arc
  is the hex board's cue on the body's movement, and Shared Burden's
  cast third is board B's drag bar at 1.33 with the hex in the status
  list. Illusion of Haste draws nothing for its speed but the mask
  leading the body.
- **The burden's end is `OnBodyEnd` on the foe** (`status-expired` or
  `status-removed`), as on the hex board: dust, the chain's break, the
  ghost thinning. For Ethereal and Kitah's Burden the `ends` trigger
  fires this skill's `impact` a second time, `energy: true` and no
  hits: the trigger entry holds only the caster's `energy-gain`, the
  foe is not in it. That impact is the thread's end and its timing, the
  caster's hand, four motes; its start is a join, the foe whose burden
  `OnBodyEnd` lands in that tick, as board B's Conundrum. The impact
  never redraws the cast: the cast's hit is `marked`, and only a
  marked hit forms the pane. Shared Burden's splash arrives as one
  `status-applied` per foe in one entry, and the entry's `area` is
  set; there is no splash event, so the ellipse is drawn from the
  cast's entry for the cast's beat.
- **The Visage's beat is one `energy-loss` 3 per adjacent foe under
  the Visage's id**, one entry per Visage worn (`visageTriggers`): two
  masks, two entries, six energy off each foe. The adrenaline loss is
  silent on the wire and has no mark. The hit that fired it is the
  weapon attack's own entry before it. The gap: `energy-loss` is not
  in `signatureStrikeOf`'s tally, so a Visage entry is an impact with
  no hits, and the renderer has no body to put the motes on. The ask
  is `energy-loss` counting as a hit, an `energyLost` on `ImpactHit`
  the way #5374 added `healthLost`; until then the face flares (the
  impact's caster is the bearer) and the motes wait. A foe with no
  energy sends no event and sheds no motes.
- **Soothing Images is silent.** The blocked adrenaline gain sends
  nothing. The pane and the mask are the mark; the row says so.
- **Illusion of Weakness' cast is a `sacrifice` on the caster, not a
  `health-loss`**: the catalog's lose-health has no recipient, so the
  simulation reports it as the caster's own. The offer is drawn from
  that event in the cast's entry, the hit `marked`; `status-applied`
  arrives with a null duration. The quarter trigger has no effect of
  its own: its entry has no events at all, an impact with no hits that
  draws nothing, and it sends `status-expired` under the enchantment's
  id. The end trigger's entry is this skill's `impact` again, one
  `healed` hit, not `marked`: that hit is the motes falling back. The
  shatter is the `OnBodyEnd`, the heal is the impact's, never both for
  one thing; a strip is `status-removed` then the same heal.
- **Illusion of Haste's end is this skill's `impact` again, an
  unmarked hit with Crippled applied**, in the tick of its
  `status-expired` or `status-removed`: the mask sliding off is that
  hit's, so `OnBodyEnd` draws nothing for this mask; the hobble is
  `body-conditions.ts`'s to draw from the condition's own event.
- **Illusionary Weaponry's blow is a `FiredTrigger` under the
  enchantment's id with one `damage` event**, 52 typeless, per melee
  attack; the attack returns before the miss and block checks, so no
  `attack-missed` and no `attack-blocked` is ever sent for it. The
  ghost blow and the spark are drawn from that entry.
- **Distortion's block is a `FiredTrigger` under `mesmer.distortion`
  with the bearer as caster, paid or not**: `pay-energy-or-end` logs
  one in both cases, and neither entry has a hit or `energy`, so the
  paid and the unpaid impact look the same. The renderer tells them
  apart by the stance's `OnBodyEnd`: the impact draws the flare and the
  halves jumping apart only when no Distortion `OnBodyEnd` lands on the
  bearer in that tick; the unpaid block is the halves collapsing at
  the `OnBodyEnd`, never the flare. That look-aside is the third join
  on this board. `attack-blocked` floats and sounds today, as it is.
  The split and the hoop are `onBody`.
- **Signet of Illusions sends nothing per spell.** The seal and three
  pips are `onBody`; the count down is a join on the log, the bearer's
  own `cast` entries since the seal formed. When the third is spent
  the signet's status ends under that spell's skill id; the renderer
  ends the mark on `status-expired` and need not count at all. Charges
  are not in the snapshot; the pips are drawn, not read.
- **Death.** `arena-scene` forgets a dying body's `OnBodyEnd`: nothing
  plays at death, not the chain's break, not a mask thinning. Ethereal
  and Kitah's still pay (death is an end, `endAll` fires `ends`) and
  the impact arrives with `energy: true`; with no `OnBodyEnd` to start
  from, the thread is skipped and the caster's energy float is all
  that plays, as board B's Conundrum. Illusion of Weakness' end heals
  a corpse for nothing and draws nothing.
- The trailing ghost and the chain are `paintUnder`; the mask, the
  face pane, the split, the hoop, the seal and the pane at the slot
  are `paintOver`. The ghost at (-1.35 r, 0.15 r), the chain from
  feet to feet with three links; the mask at 1.15 r, its face pane 4.6
  u square at the ghost's head; the split a sixth of a radius each
  way, doubled at a block; the hoop in the stance band r+0.5..r+2; the
  seal at the chest, 11.2 u, its pips 3.2 u apart on its lower half;
  the splash 109 u; the thread home from the ghost's head to the
  caster's hand.

## Out of scope

Boards A and B, Inspiration and Fast Casting, the renderer's halo,
condition, knockdown and heal cues themselves, a per-spell event for
Signet of Illusions, an adrenaline mark, mechanics and sound.
