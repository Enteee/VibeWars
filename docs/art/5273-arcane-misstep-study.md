# Illusion Magic, the misstep: signature study (Mesmer slice 4, board B)

The fourth Mesmer slice of the signature visuals epic (#5273), board B
of three: the twelve Illusion Magic skills where the foe strikes the
image. Clumsiness, Ineptitude and Wandering Eye are the misstep hexes
proper: the foe's next attack falls on the phantasm and the foe pays.
Frustration, Fragility, Fevered Dreams and Calculated Risk bite when the
foe is stopped or marked and stay on. Arcane Conundrum, Confusing
Images and Sum of All Fears are the drags. Air of Disenchantment is the
one strip, and Signet of Clumsiness the one signet. Board A established
the mark (the silvered pane and the phantasm standing behind, fed from
the head); this board keeps the pane and moves the ghost to stand
ahead of the body, where the foe's blow falls. Board C is the burden
and the mask (the Burdens, the Visages, the self illusions).

Board B on one sheet: `scripts/assets/5273-arcane-misstep-study.mjs`
draws `5273-arcane-misstep-study.png` (1076 by 5460, 2.28 MiB) with
the kit in `scripts/assets/arcane-misstep-vocab.mjs`, which builds on
board A's `arcane-illusion-vocab.mjs` (the pane, the phantasm and its
stands, the dispel shards, the strike pane) and adds the twelve glyphs,
the misstep, the cancelled swing, the flinch, the drag bar with a
multiplier, Blind's band, the fever threads, the brass break and the
brass dash, the signet's strike pane and the knockdown's dust. Every
number on the board is the catalog's
(`packages/game-core/src/skills/catalog/mesmer.ts`,
`statuses/mesmer.ts`, `catalog/shared.ts`) at rank 12, not the wiki's;
where they differ the caption says which. A family row, then twelve
rows of four beats (the cast, worn, the beat or the test, the end or
the other case), then the floors, the reads-apart row with the glyph
sheet, the stack and a 4v4 at game zoom, and the reduced-motion
stills. The study is at 1.4 px per unit, the close-ups at 2.4, the
glyph sheet at 3.6, the 4v4 at 1.

![Arcane misstep study](5273-arcane-misstep-study.png)

## Family language, continued

Board A's four rules hold: the Illusion hex is the hex board's pane
with a silver bar on its lower edge, a phantasm of the body stands at
one of four stands, the hex's silhouette (whole, cocked, frosted) says
whether it triggers and whether it stays, and the pane dissolves to
dust at the feet when the hex ends. This board uses the second stand
and adds four rules of its own:

- **The ghost stands ahead, over the body.** At (0.7 r, 0.25 r), one
  body radius, drawn over the body rather than under it: it is between
  the foe and whatever the foe swings at. Nothing feeds it; the image
  that feeds is board A's, behind. The stand is the family read: a
  ghost behind is degeneration, a ghost ahead is a misstep waiting.
- **The misstep is the swing through the ghost.** The hex board's
  steel arc at the foe's hand, the ghost ahead breaking into board A's
  dispel shards where the arc passes, and the pink spark at the foe's
  own head: it struck the image and took the damage. A hex that cancels
  the attack adds the hex board's snap over the hand; a hex that ends
  on the trigger lets the pane go to shards with the ghost (cocked); a
  hex that stays flinches instead: a few shards off the ghost's edge,
  and it stands (whole).
- **The drag bar is one mark with a multiplier.** Board A's Migraine
  bar, generalised: a lilac bar above the cast bar at the width the
  cast would have had by now, fading right from where the real cast
  is. Sum of All Fears 1.33, Frustration 1.5, Arcane Conundrum and
  Confusing Images 2. The multiplier is the lilac's length against the
  blue and nothing else; row 0 sets the three side by side.
- **The strike pane does not stay.** Signet of Clumsiness is not a hex:
  its pane is the hex board's, 20 u wide at the head point with the
  signet's glyph, no silver bar, no ghost, gone with the spark. Row 3
  sets it beside a silvered Clumsiness pane.

The twelve glyphs are the phantasm mid-act, as board A's were the
phantasm varied: stumbling (Clumsiness), eyes barred (Ineptitude), the
signet's own (Signet of Clumsiness), looking away (Wandering Eye),
stopped at the mouth (Frustration), cracked across the chest
(Fragility), a knot for a head (Arcane Conundrum), two figures out of
register (Confusing Images), heat lines off the head (Fevered Dreams),
hunched under three weights (Sum of All Fears), a spark in the chest
(Calculated Risk), under a broken ring (Air of Disenchantment). Gold
edges on the three elites: Ineptitude, Fevered Dreams, Air of
Disenchantment.

## The twelve

Four beats each; the row's title carries the catalog's numbers.

- **Clumsiness** (10 energy, 2 s, 12 s recharge): the target and each
  adjacent foe, 4 s flat at every rank; on the bearer's next attack
  beginning, the attack is cancelled and the bearer takes 66 typeless;
  the hex ends. Cocked. The cast is the hex board's glyph ring and
  thread, the pane forming cocked and the ghost stepping out ahead; the
  adjacent foe gets the same without a thread. The beat is the snap,
  the ghost shattered, the pane in shards, the spark. The end, for the
  many that never swing, is dust and the ghost thinning on both at
  once: the area's copies were cast together and expire together.
- **Ineptitude** (elite; 10 energy, 1 s, 15 s recharge): the target and
  each adjacent foe, 4 s; on the bearer's attack, 114 typeless and
  Blind 10 s; the hex ends. Cocked, gold-edged. No snap: the swing goes
  through. The spark is the board's biggest and the dark band across
  the head is Blind's cue arriving. After, the triggered bearer stands
  blind and bare while the adjacent copy still waits: each copy ends on
  its own bearer's attack.
- **Signet of Clumsiness** (no cost, 0.25 s, 12 s recharge): only if
  the target is attacking: every adjacent foe using an attack skill is
  knocked down, then every adjacent foe is interrupted and takes 51
  (PvP, #2367). The cast is the hex board's seal at the caster's chest
  and a thread to the foe's head, no glyph ring: nothing is cast. The
  strike is the strike pane at every adjacent foe's head, the attacker
  down with dust at its feet, the adjacent caster snapped, a spark on
  each. The other case: the target is not attacking; the signet is
  still used and its `if` fails, nothing fires, and the seal greys.
- **Wandering Eye** (10 energy, 2 s, 12 s recharge): single target,
  4 s; on the bearer's next attack beginning, the attack is cancelled,
  the bearer takes 76 and every other foe nearby takes 76; the hex
  ends. Cocked. The beat is Clumsiness' with a spark at the head of
  each nearby foe, plain, no pane: hit by the misstep, not hexed.
- **Frustration** (10 energy, 1 s, 15 s recharge): 17 s; the bearer's
  spells take 1.5 times as long, and whenever it is interrupted, by
  anyone, it takes 41; the hex stays. Whole. Worn and casting, the drag
  bar at 1.5. The beat is the interrupt (the snap over the hand), the
  flinch and the spark; the pane holds.
- **Fragility** (5 energy, 1 s, 8 s recharge): the target and each
  adjacent foe, 17.6 s (18 on the wiki at rank 12); 17 flat whenever
  the bearer gains a condition and whenever it loses one; the hex
  stays. Whole. Two beats that read the same: the Deep Wound's notch
  arriving with a flinch and the board's smallest spark, and the notch
  fading with the same flinch and the same spark.
- **Arcane Conundrum** (10 energy, 2 s, 30 s recharge): the target and
  each adjacent foe, 13 s; their spells take twice as long; when it
  ends, the caster gains 6 energy per hexed foe. Frosted. Worn, the
  drag bar at 2, the board's widest. The end is dust on both bearers
  and the hex board's energy motes on a thread from each head to the
  caster's hand, six each: the one Illusion hex that pays back. A
  hexed foe dying ends its copy too and pays the same six, but with no
  body to start from the thread is skipped: only the caster's energy
  float plays.
- **Confusing Images** (10 energy, 1 s, 20 s recharge): single target,
  8.4 s (8 on the wiki); non-attack skills take twice as long. Frosted.
  The drag bar at 2 under a cast; the test is the foe swinging with no
  drag bar: attacks are excluded, and the ghost is not struck. Nothing
  on the row sparks.
- **Fevered Dreams** (elite; 5 energy, 1 s, 15 s recharge): single
  target, 13 s; whenever the bearer gains a condition, every foe in the
  area gains it too; copies do not spread; no Daze in PvP; the hex
  stays. Whole, gold-edged. The beat is the notch at the bearer's
  chest and a thread head to head to each foe in the area with the pink
  gain walking it; after, the same notch on every foe and the pane only
  on the bearer.
- **Sum of All Fears** (10 energy, 1.5 s, 10 s recharge): single
  target, 10.4 s (10 on the wiki); the bearer moves at 0.67, attacks at
  1.33 and casts at 1.33 times as long. Frosted. Moving, the hex
  board's slowed arc; casting, the drag bar at 1.33, the narrowest. The
  attack's third has no mark of its own: the renderer's swing is simply
  longer, and the board does not fake one.
- **Calculated Risk** (10 energy, 1 s, 12 s recharge): single target,
  10.2 s (10 on the wiki); the bearer's attacks deal 10 more, and half
  of its hits land on the bearer instead, capped at 51; the hex stays.
  Whole. The backfire is the swing completing into nothing (no spark at
  ours: the blow never arrived), the ghost flinching hard and the big
  spark at the foe's own head; the other half is the swing landing on
  ours, plus ten, and nothing coming back. The row shows both outcomes
  of the coin.
- **Air of Disenchantment** (elite; 10 energy, 1 s, 10 s recharge): the
  target and every foe nearby lose one enchantment, then are hexed for
  17 s with their enchantments running out 2.7 times as fast. Frosted,
  gold-edged. The cast breaks the brass ring on each foe in the splash
  as the panes form; worn, the brass ring is dashed on each hexed foe
  that still has an enchantment. The dash is the renderer's ring
  restyled, not a new mark.

## Reads apart

The twelve glyphs at 3.6x, six across, each on its own silhouette with
the gold edge on the elites. The misstep's second frame at 2.4x: the
swing faint, the snap, the ghost's shards falling past the body, the
pane's with them, the spark fading. The 4v4 at game zoom: a Clumsiness
triggering, an elite Ineptitude worn, Frustration dragging a cast, Air
of Disenchantment forming; the ghosts ahead stand in the gap between
the ranks, which is where a ghost that will be struck belongs.

## The stack

Three hexes on one body at 2.4x: Clumsiness in front with its ghost
ahead, a Nightmare behind it with its ghost behind and fed, Ignorance
frosted at the back: the hex board's fan. One ghost per stand, never
two in one place, however many panes. A second misstep hex on the same
body adds a pane to the fan and no ghost: the first misstep to trigger
shatters the one ghost, and the next hex's ghost steps out again on
the next frame.

## Floors

The kit (a Clumsiness triggering, an elite Ineptitude worn, Air of
Disenchantment's dashed brass) on heavenly ground, wet sand, Training
Ground grass and the hall. The ghost ahead sits over the red body, so
its lilac is never against the floor but against the foe, and it reads
on every floor by that alone. The shards of the misstep are glass and
want watching on sand; the pink spark carries the beat where they do
not. Nothing is on the ground but the knockdown's dust, which has a lit
rim (#5289).

## Reduced motion

The cast as one still: the pane half formed at the end of the thread
and the ghost half-way to its stand ahead, for the cast's first 300 ms,
then the worn frame. The misstep as one frame: the faint arc, the snap,
the ghost in shards at its stand, the pane in shards at the slot, the
spark; 300 ms, then the bare body; nothing grows and nothing falls. The
flinch as one frame, the shards held off the ghost's edge. The drag bar
is already a still. The ends as board A's: the pane half gone, the
ghost half thinned, the dust at the feet; the brass ring broken in
place for Air of Disenchantment's cast.

## For the renderer

What the client has today, and what each signature keys on. Nothing on
this board is a join on the tick: every beat is an event of its own or
this skill's own impact.

- **The pane and the ghost** are `onBody`, keyed on the hex's skill id,
  as the hex board's panes are: silhouette and glyph by id, the stand
  by id (ahead for all eleven hexes on this board). The gold edge is
  the elite flag.
- **The misstep is the hex's own `damage` on the bearer.** Clumsiness,
  Ineptitude and Wandering Eye carry their trigger under their own
  skill id, and the simulation logs it as that skill firing
  (`#logFired`), so the damage arrives as the hex's `impact` on the
  bearer with its glyph ring still on the body. That damage event is
  the ghost's shatter and the spark; Wandering Eye's splash is the
  same impact's other `damage` events, a spark each. The
  `attack-interrupted` that precedes it (Clumsiness, Wandering Eye) is
  the snap, and the client already floats and sounds it. Ineptitude has
  no `attack-interrupted`; its `status-applied` of Blind in the same
  tick is `body-conditions.ts`'s to draw.
- **The pane's shatter is `OnBodyEnd`, as on the hex board.** These
  three end when triggered (`endsWhenTriggered`), and a cocked pane
  shatters when its status leaves the list. The ghost's shatter is the
  impact's, the pane's is the end's; they arrive in the same tick or
  one apart and are two marks at two places, so there is no double
  beat. Expiry without a trigger is the same `OnBodyEnd` with no impact
  before it, and draws the dust and the thinning ghost instead: the
  renderer tells them apart by whether the hex's impact landed on that
  body within the last tick.
- **The flinch is the hex's `damage` with the `onBody` still present**
  for Frustration and Fragility: their trigger damage arrives as the
  hex's impact while the status is still in the list, and that is the
  flinch and the spark. Frustration's cue before it is `interrupted` (a
  cast) or `attack-interrupted`, the snap. Fragility's cue is the
  condition's own `status-applied`, `status-expired` or
  `status-removed`, drawn by `body-conditions.ts` as it is.
- **Calculated Risk's flinch is `attack-backfired` in the attacker's
  own weapon-attack message.** No impact of this skill fires: the
  backfire replaces the hit (`backfires()` in weapon-attack.ts), so the
  victim takes nothing and the attacker takes the mitigated blow capped
  at 51 as `damage` on itself, followed by `attack-backfired` with the
  victim's id. The renderer keys the flinch and the spark on an
  `attack-backfired` from a body wearing this hex's `onBody`; the
  victim gets no spark, because no damage reached it. The +10 on the
  other half is inside the hit's `damage` on ours, no mark.
- **Signet of Clumsiness is `cast` plus `impact`**, the strike pane
  forming at the head of every foe the impact names and gone with it,
  as Accumulated Pain's is on board A. `knocked-down` (with its
  duration) is the dust and the renderer's fallen body; `interrupted`
  is the snap; the `damage` events are the sparks. The unmet case is
  `effect-skipped` with the signet's id and the requirement
  `target-attacking`: the seal greys on the caster for the activation
  and nothing else is drawn.
- **Arcane Conundrum's motes are this skill's own impact, with
  `energy: true` and no hits.** The `ends` trigger is logged by
  `#logFired` under `mesmer.arcane-conundrum`, one entry per copy that
  ended, and the entry holds only the caster's `energy-gain`: the foe
  it left is not in it. The impact is the thread's end and its timing,
  the caster's hand, six motes. The thread's start is the one join on
  this board: the foe whose Conundrum `OnBodyEnd` lands in that tick,
  which also draws that body's dust and thinning ghost. No field is
  asked for.
- **Fevered Dreams' threads are this skill's own impact, on hits that
  are not `marked`.** `spread-gained-condition` runs inside the
  trigger's `fire`, and `#logFired` logs it under `mesmer.fevered-dreams`:
  one impact per spread, one hit per foe it reached, each carrying that
  foe's `status-applied` of the condition. As on board A, the impact
  branches on the hit alone: the cast's hit is `marked` (the hex's
  `status-applied` with its `onBody`) and draws the pane forming; the
  spread's hits are not `marked` and draw the threads from the bearer's
  head to each. No join on the tick: an area condition landing on the
  bearer and its neighbours together draws no thread, because it arrives
  under its own skill. Copies carry no trigger, so the spread never
  chains.
- **The drag bar is the renderer's own**, board A's Migraine rule with
  a multiplier per skill id: with the hex in the body's status list the
  lilac bar sits at the multiplier times `castProgress`, capped at
  full. Confusing Images applies it to non-attack skills only; Sum of
  All Fears' movement third is the hex board's slowed cue on the body's
  movement, and its attack third has no mark. None of them sends an
  event.
- **Air of Disenchantment's brass break is the cast impact's `removed`
  count on each hit.** The strip's `status-removed` carries the
  enchantment's own skill as `sourceSkillId`, never this one's
  (effects.ts: "the skill that put it on"), so the renderer does not
  key on it; the hex's `status-applied` in the same message is what
  marks the hit, and `removed` is 1 where an enchantment broke, 0
  where there was none to break. The pane forms in the same impact.
  The dashed ring is the renderer's enchantment ring restyled while the
  hex's `onBody` is in the list and an enchantment is; it returns to
  whole at `OnBodyEnd`.
- **Death.** A misstep hex on a dying bearer leaves with the body, and
  `arena-scene` forgets the body's `OnBodyEnd` with it: nothing plays
  at death, no dust and no shatter, as board A says. The one skill that
  reaches past the corpse is Arcane Conundrum, whose `ends` fires on
  death too (`endAll`): its impact arrives with `energy: true`, but the
  dying foe has no `OnBodyEnd` to start a thread from, so the thread is
  skipped and the caster's energy float is all that plays. Signet of
  Clumsiness' impact on a corpse draws nothing.
- Everything is `paintOver`, the ghost included (it stands ahead); the
  dust ellipse is the only `paintUnder`. The pane is 5.2 by 7.2 u at
  the slot (0.82 r, -0.8 r); the ghost at (0.7 r, 0.25 r), one body
  radius; the strike pane 20 by 16 u at the head point; the drag bar
  2 px tall at study scale, 4 u above the cast bar; the flinch's shards
  within 0.9 r of the ghost's centre.

## Out of scope

Board C (the burden and the mask), Inspiration and Fast Casting, the
renderer's halo, condition, knockdown and heal cues themselves, the
`sourceSkillId` on `energy-gain` itself, mechanics and sound.
