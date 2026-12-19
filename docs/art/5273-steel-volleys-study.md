# Marksmanship, the volleys and flights: signature study (Ranger slice, board C)

Part of #5273. Board C of the Ranger's Marksmanship line: the ten shots
whose arrow itself changes, Barrage, Volley, Splinter Shot, Arcing Shot,
Crossfire, Precision Shot, Dual Shot, Forked Arrow, Called Shot and Quick
Shot. Dual Shot, Forked Arrow, Called Shot and Quick Shot have no
attribute in the catalog. They are here because how many arrows fly and
how fast is one look, as board B argued for the interrupt. The board is
[`5273-steel-volleys-study.png`](5273-steel-volleys-study.png), drawn by
`scripts/assets/5273-steel-volleys-study.mjs` from
`scripts/assets/steel-volley-vocab.mjs`. That vocabulary stacks on board
A's `steel-arrow-vocab.mjs`, which stacks on the Warrior's
`steel-study-vocab.mjs`. The doc is the reasoning and the renderer notes.

The board takes board A's family whole: the point on the draw, the smear
in flight, the strike and the shaft standing on the land, the push for a
bonus and the handovers to the renderer's cues
([`5273-steel-arrows-study.md`](5273-steel-arrows-study.md)), and board
B's pin for an interrupt
([`5273-steel-interrupts-study.md`](5273-steel-interrupts-study.md)). It
takes #5472's `WireProjectile.attackSkillId` as given and asks for
nothing more on the projectile. It adds **one idea across all ten: the
arrow itself changes.** How many arrows fly, how fast, on what path, and
what happens when one is blocked. That is what the wire really gives:
one `WireProjectile` per foe for the volleys, a `flightSeconds` that is
the skill's own speed, and the `attack-blocked` event already in the
landing's message. The family's job is that the ten read as skill arrows
like board A's, and apart from each other by **count, speed and path**,
and that a conditional payoff shows only when it really happened. Two of
the ten (Crossfire, Precision Shot) have nothing real to show beyond
board A's arrow; each gets one mark that names the skill and claims
nothing, the cross in the air and the bullseye on the land.

Every later Ranger board builds on the arrow this one settles. Board D's
payoff shots, board E's preparations (Read the Wind's speed, Seeking
Arrows' unblockable), Favorable Winds in board J and the Wilderness
Survival arrow preparations in board H all change an arrow that is drawn
in flight here.

## Family language

Five flight shapes, each a change to board A's smear and nothing else,
and the bullseye on the land.
The arrow sprite is still the renderer's. The strike and the shaft
standing are still board A's. Nothing here keys on an amount.

- **The fan** (Barrage, Volley). One smear per foe, each its own
  `WireProjectile` with the same `attackSkillId` and `launchedAt`, all
  leaving the one bow. Every smear is the **fanned smear**: board A's
  smear whose tail frays into three tines, "one of a spread", with the
  elite gold hairline on Barrage. The tines are this board's one change
  to the volley's smear. No arrow is heavier than the rest: the primary
  target is not on the landing frame (see For the renderer), so the fan
  is even by design, not by compromise. In an 8v8 six smears from one
  bow read as one fan because they share a root and a moment.
- **The twin** (Dual Shot, Forked Arrow's land). Two shafts side by side
  under one smear, a shaft's width apart. Dual Shot's two is the skill's
  own constant, so the flight may draw it. Forked Arrow's count is
  decided at release and is not on the wire, so its flight draws a single
  shaft with a **forked tail**, the smear split in a V behind it: it
  names the skill and promises no count. The fork itself shows only on
  the land, from `damage` counting two.
- **The ghost and the call** (Quick Shot, Called Shot). A fast arrow is
  board A's smear with a second, fainter smear behind it, the ghost, for
  ×2; and the call, a thin bright line ahead of the head to the target,
  for ×3. The speed is real: it is folded into `flightSeconds`, so the
  smear is simply shorter-lived, and the ghost and the call sit on a
  flight that is really faster. Board A's Focused Shot and Needling Shot
  have real speeds too, at the bow's and ×1.5: they stay board A's plain
  smear and nothing more, so the ghost means ×2 and the call means ×3
  and nothing in between.
- **The cross and the bullseye** (Crossfire, Precision Shot). The two
  skills whose condition is never on the frame. Each gets one mark that
  names the skill and claims nothing about it, as the forked tail does.
  The cross is a second short streak crossing the smear behind the head;
  the bullseye is two thin rings round the entry under board A's strike.
  Neither says whether the ally was near or the block was refused.
- **The lob** (Arcing Shot). The one arrow that leaves the sprite's line.
  Our arrow is lifted on a parabola 0.18 of the distance high, from the
  frame's `from`, `to` and `t`, with the short ×0.5 smear along the
  tangent and a soft shadow on the straight line where the sprite flies.
  The sprite stays where the renderer puts it and the lob rides above it:
  nothing is repainted, and the shadow is the join between the two.
- **The burst** (Splinter Shot). A blocked arrow is nothing of ours
  (board A). Splinter Shot alone draws something on a block: the shaft
  bursts at the foe's guard, the snapped rear flung back, slivers fly in
  a fan, and a sliver stands in each foe in the area that took the
  splash. No shaft standing and no gold: the arrow never landed. It keys
  on a render-only `blocked` read from the `attack-blocked` already in
  the message (see For the renderer), or it is cut.

The draw stays cut, as in board A: an attack skill's cast art is silent
and the renderer's bow pose is its own. Precision Shot's and Quick Shot's
wind-ups are named below. Unblockable has no tell, as board A found: the
block never happens, so there is nothing to draw and nothing to say.

### Beside boards A and B

Board A's arrows differ on the land and the payoff: a push, a condition's
colour, a drain. Board B's differ on the land too: the pin. This board's
differ **in the air**. A player who sees two shafts, a fan, a ghost, a
call or a lob knows the skill before it lands, and the land is then
board A's strike or board B's plain shot. The three boards together give
the Ranger one arrow with three places to speak: the flight, the land,
the payoff.

## The ten

Each row is four beats: the draw, the flight, the land, and the payoff or
the other case. Numbers are the catalog's at rank 12.

- **Barrage** (elite, 5e, 0 s, 1 s): one arrow at every foe adjacent to
  the target, up to six, +5..17; removes the Ranger's preparations. The
  draw is the elite point on one nocked arrow: nothing at the draw says
  how many will fly, because the count is in the air. The flight is the
  fan, one fanned smear per foe, the tail in three tines, each with the
  gold hairline. The land is board A's strike on
  every foe hit, the push at 0.8 for the bonus; each landing is its own
  entry, so each hit draws on its own, and six at once is the stack row's
  cost. A lone foe is one elite arrow, one strike, one push: Barrage with
  nobody adjacent looks like a heavy shot, which it is. The preparation
  shed at the bow is cut (see For the renderer).
- **Volley** (5e, 0 s, 2 s): up to four, +1..8; removes preparations. As
  Barrage without the gold: the plain point, a fan of up to four fanned
  smears, board A's strike and push on each. Beside Barrage the fan is
  thinner and the hairline is missing; that is the whole difference, and
  it is the real one.
- **Splinter Shot** (10e, 0 s, 5 s): +3..13; if blocked, 5..53 typeless
  on the target and on foes in the area. The draw is board A's point.
  The flight is board A's plain shot at the bow's speed: in the air it is
  any skill arrow, because the skill shows only when it is blocked. Not
  blocked: board A's strike and the push at 0.8, the splinter never
  fires, and nothing says it could have. Blocked: the burst at the guard,
  a sliver in each foe in the area that took the splash. The target's own
  damage is the `onBlocked` packet, in the same landing entry.
- **Arcing Shot** (5e, 0 s, 3 s): unblockable, flies at ×0.5, +10..30.
  The draw is board A's point: the arc is not drawn until the arrow
  leaves. The flight is the lob, 1.2 s over a longbow's full range. The
  land is board A's strike at the chest and the push at 0.8: the lob
  comes down into it, and the arc was the whole tell. Coming down at a
  foe in a stance: unblockable, so the block never happens, and the
  strike plays through the ring from real events, with no tell of ours.
  Late in the flight the arrow is low and steep, the smear short.
- **Crossfire** (5e, 0 s, 4 s): unblockable while the target is near an
  ally of the Ranger, +5..17. Board A's point. The flight is the cross,
  a second short streak crossing the smear behind the head, drawn for
  the skill id. The land is board A's strike and push. Whether the
  condition held is not on the frame, and a block that did not happen
  leaves no mark, so the cross names the skill and says nothing about
  the ally: a plain skill arrow with its name on it.
- **Precision Shot** (10e, 1 s, 6 s): easily interrupted, unblockable,
  +3..9. The 1 s wind-up is a cast with `castingSkillId`, and an attack
  skill's cast art is silent today, so the draw is the renderer's own
  pose under the cast bar and nothing of ours, as board A cut it. The
  flight is board A's plain shot. The land is the bullseye, two thin
  rings round the entry under board A's strike, the push at 0.8. The
  rings name the skill and stay inside r+5. Easily interrupted lands in
  the foe's message, not this skill's, and is cut. Unblockable has no
  tell.
- **Dual Shot** (10e, 0 s, 10 s, no attribute): one arrow, two blows at
  0.75 weapon damage. The draw is board A's point on one nocked arrow:
  the sprite is one arrow too, the twin is ours. The flight is the twin,
  two shafts side by side under one smear, allowed because two is the
  skill's constant. Both blows land: the twin strike, two shafts standing
  at two points, board A's star and sparks once. It keys on `damage`
  counting two, never on the 0.75. One blow blocked or missed, `damage`
  one: board A's strike, one shaft standing, and the renderer's word for
  the other. Both blocked: no hit, nothing of ours, the sprite fades at
  the guard. No push: the no-attribute shots have no bonus.
- **Forked Arrow** (10e, 0 s, 5 s, no attribute): two blows, one while
  the Ranger is enchanted or hexed. The draw is board A's point: the
  Ranger's own rings are the renderer's and decide the count; our art
  reads none of them. The flight is the forked tail, one shaft and the
  smear split in a V behind it, which names the skill and promises no
  count. Both blows land, `damage` two: the fork, two shafts standing
  from one entry in a V. One blow (the Ranger enchanted or hexed at the
  release, or one blow blocked): board A's strike and one shaft. The
  flight looked the same; the land tells. This is the architect's
  decision: no new field.
- **Called Shot** (5e, 0 s, 3 s, no attribute): unblockable, flies at ×3.
  Board A's point. The flight is the call, a thin bright line from the
  head to the target over a smear that lives a third as long. The land is
  board A's strike, no push. Beside Quick Shot the call is ahead of the
  head where the ghost is behind it, and ×3 really arrives sooner.
- **Quick Shot** (elite, 5e, ½ s, 1 s, no attribute): flies at ×2. The
  ½ s wind-up is a cast and is silent, as Precision's. The flight is the
  ghost, the elite hairline on the lead smear and a fainter smear a
  length behind it. The land is board A's strike with the elite gold, no
  push. Beside board A's Needling Shot at ×1.5 the ghost is the
  difference, and it is drawn only at ×2.

### Splitting the board

The ten split three ways by what is real on the wire. The volleys
(Barrage, Volley) are real in the count: a projectile per foe. The
speeds (Arcing, Called, Quick) are real in `flightSeconds`. The rest are
real only on the land (Dual, Forked, Splinter) or not at all (Crossfire,
Precision). Nothing in the family draws from the third group's
condition: Crossfire's cross and Precision's bullseye are drawn for the
skill id, name the skill and claim nothing, as the forked tail does.

## Reads apart

The seven arrows at 1 px/unit in the reads-apart row: board A's plain
skill shot, the fanned tail, the twin, the forked tail, the cross, the
ghost at ×2 and the call at ×3. Each differs from the plain shot in one
place: the tail, the shaft, the head or ahead of it. The tests that
matter:

- **Called and Quick beside Focused and Needling** (board A). Focused is
  the bow's speed and Needling ×1.5, both plain smears. The ghost starts
  at ×2 and the call at ×3, so a fast plain smear is board A's and a
  doubled or led one is ours. Speed alone does not separate them; the
  mark does, and the mark is tied to a speed that is really there.
- **Dual beside Forked.** In the air Dual is two shafts under one smear
  and Forked is one shaft with a split tail. On the land both can stand
  two shafts; Dual's at two points side by side, Forked's in a V from
  one entry. A one-blow Forked lands as board A's shot.
- **Barrage beside Volley.** Gold hairline and up to six, against plain
  and up to four. With one foe each is a single arrow and Barrage reads
  as any elite shot, which is right.
- **Arcing beside everything.** The only arrow off the sprite's line.
  Its shadow on the line keeps it attached to the renderer's sprite
  rather than floating as a second projectile.
- **Splinter's burst beside the renderer's block.** The renderer's block
  beat is the guard's flare on the target (`addGuardBeats`) and the
  Blocked float. The burst sits at the same point and the same moment,
  thrown outward where the flare is on the body, so the two read as one
  event: blocked, and it splintered.
- **Beside Arcane and Fire.** Nothing of the Ranger's is violet or
  ember. Steel, the lit spine, the green vane and the gold hairline are
  the whole palette, as in boards A and B.

## The stack

The 8v8 at 1 px/unit: a Barrage in the air, six fanned smears from one
bow, beside a plain strike. The cost is six smears of about a dozen
strokes each for 0.6 s, under the projectile cap of 256 by two orders.
Each landing is its own entry, so the land stack is up to six strikes in
the same frame, each board A's and each bounded on its own; that is six
of what board A already costs, for one frame.

A foe twin-struck in a stance, enchanted, hexed, with the push under it
and the bullseye's rings for reach: the rings stay inside r+5, the
shafts stand through the brass ring as board A's do, and nothing reaches
r+8. The bar and the halo stay clear. Four smears over a crowd stay
over bodies and under floats, as board A's smear does.

## Floors

The floors row puts the fanned shot, the twin, the lob and the burst
with a sliver on the four shipped floors:

- **Heavenly ground** `#e8dfc8`: the risk, as for every steel mark. The
  tines and the call lean on their iron hairlines; the lob's shadow is
  the one mark that gains here. The slivers keep the iron under their
  edge.
- **Wet sand** `#878472`: the steel faces share the sand's value, so
  every tine, sliver and ghost holds on its iron. The twin's two shafts
  read by their dark outlines.
- **Training Ground grass** `#353926`: the lit spines carry the smears.
  The burst's spark is bright, the slivers read as steel flecks, and the
  vanes keep their dark fletch outline.
- **The hall** `#3a3834`, the darkest floor: the family's best. The
  fan's tines and the ghost read from across the arena; the shadow under
  the lob is the one mark that nearly goes, and the lifted arrow carries
  the read alone.

Nothing on this board is a dark decal on a dark floor: the one shadow is
under a lifted arrow that is itself lit.

## Reduced motion

One frame held 300 ms, no travel of ours. The lob is a still at mid-arc
with its shadow; the ghost and the call are stills ahead and behind the
sprite; the twin and the forked tail are stills at the sprite. The smear
follows the sprite in every case, as board A's does under reduced
motion, so the still moves with the sprite and nothing shakes the camera
or the body. The burst is one still of the slivers at the guard; the
land stills are board A's.

## For the renderer

Checked against `origin/main` at `402be56`:
`packages/game-core/src/skills/catalog/ranger.ts`,
`packages/game-core/src/skills/weapon-attack.ts`,
`packages/game-core/src/match/simulation.ts`,
`packages/game-session/src/match-host.ts`,
`packages/game-protocol/src/p2p.ts`,
`apps/web/src/render/combat-feedback.ts`, `projectiles.ts`,
`skill-signatures.ts`, `cast-beats.ts`, `steel-arrows.ts` and
`steel-interrupts.ts`, on 2026-12-19.

- **How the art sits on the renderer.** A skill arrow keeps the weapon's
  sprite: `WireProjectile.skillId` is `null` and `attackSkillId` names
  the skill for its look only. The renderer flies the sprite on a
  straight lerp from `from` to `to`, its progress the clock since
  `launchedAt` over `flightSeconds`, and gives the art a
  `ProjectileFrame` with `from`, `to`, `at`, `heading`, `t`,
  `flightSeconds`, `clock`, `reducedMotion` and `seed`. `ProjectileArt.paintGround` is under bodies and `paintAir`
  over them, as board A's `flight()` in `steel-arrows.ts` does. The
  strike is board A's `strikeGround` and `strikeAir` from an
  `ImpactFrame`; the renderer's block and miss beats are `addGuardBeats`
  on a message that holds `attack-blocked` or `attack-missed`, and its
  floats are its own. Every look here is a `ProjectileArt` that calls
  board A's smear and adds to it, plus an `ImpactArt` that calls board
  A's landing and adds to it. Nothing repaints the sprite, the star, the
  guard flare or a float.
- **The fan is real and needs nothing.** `#releaseSkill` fires one
  projectile per foe in the area, each a `WireProjectile` with the same
  `attackSkillId` and `launchedAt`. Each flies and lands on its own.
  Each landing is its own entry (`#logShot`), with no `skill-used` in it
  (that is logged at the release), so `targeted` on every `StrikeHit`
  is false and **the primary target is not on the landing frame**. No
  look needs it: the fan is even, and the fanned smear's tines are drawn
  on every smear whose `attackSkillId` is Barrage's or Volley's. Keying
  a heavier centre arrow on the
  first of the shots that share a `launchedAt` would be a client
  heuristic and is not done. Architect's decision: one arrow per foe,
  no primary.
- **The preparation shed is cut.** `removePreparations` in
  `weapon-attack.ts` pushes `status-removed` on the attacker into the
  release entry, so the event is on the wire. `combat-feedback.ts`
  counts a `status-removed` into `removed` on the body it names, but a
  strike's `hits` are the bodies that took damage or a status, and the
  caster with only a removal on it is never a hit. A shed at the bow
  would need a render-only field read from that existing event, and
  `casterBounds` (#5403) to bound it. Neither is asked for here: **cut**.
  The lock layer's own preparation cue going out is the tell, if there
  is one.
- **Splinter's burst keys on a render-only `blocked`.** `StrikeHit` has
  `damage`, `applied`, `knocked`, `interrupted`, `targeted` and the rest,
  and no `blocked`. A blocked target takes one `damage` (the typeless
  `onBlocked` packet), exactly as a hit target does, and an unblocked
  Splinter also has one `damage` on its target, so the amount of hits
  cannot tell them apart; "more than one hit" fails when no foe stands
  near. The `attack-blocked` event is in the same landing message
  (`combat-feedback.ts` reads it for `addGuardBeats`). The burst needs a
  render-only `blocked: boolean` on the hit, true when the message holds
  an `attack-blocked` on that body, read from the event already there.
  No wire field, no amount. If the renderer declines the field, the
  burst is cut and a blocked Splinter is the renderer's block beat
  alone; the slivers in the splashed foes are then board A's nothing,
  since those foes took a `damage` with no arrow and no art would claim
  it.
- **Dual Shot's twin flight is allowed; its land keys on `damage`.**
  `strikes: 2` is the skill's constant, so two shafts under the smear is
  no claim about the frame. On the land, `damage` 2 is both blows, 1 is
  one blocked or missed. The 0.75 is never read; the hit count is.
- **Forked Arrow's count is not on the wire.** `strikeCount` reads the
  count at release from the Ranger's enchantments and hexes, and
  `WireProjectile` carries no `strikes`. Reading the Ranger's statuses
  from the snapshot on the client is not allowed. Architect's decision:
  **the flight draws a single shaft with the forked tail, the fork shows
  only on the land from `damage` 2, no new field.**
- **Speed keys on the skill id plus the real `flightSeconds`.** Arcing's
  ×0.5, Called's ×3 and Quick's ×2 are folded into `flightSeconds` by the
  sim (`simulation.ts`); the host only forwards it. The ghost and the
  call are drawn for the skill id; the speed is
  simply there. The lob is a parabola of `from`, `to` and `t` with its
  apex 0.18 of the distance high; the smear follows the lob's tangent,
  not the sprite, and the shadow is drawn at the sprite's `at` on the
  straight line. The sprite stays where `projectiles.ts` puts it.
- **Unblockable has no tell.** Called, Arcing and Precision are
  `unblockable: true`; Crossfire's is `target-near-caster-ally`, decided
  by `unblockableNow` at the land and never logged. A block that did not
  happen is no event, and the land is board A's strike. **Cut**, as board
  A found. Crossfire's cross and Precision's bullseye are drawn for the
  skill id and say nothing about the block.
- **The wind-ups are silent.** Precision Shot's 1 s and Quick Shot's ½ s
  activation are casts with `castingSkillId`, and `castGlow` returns
  nothing for a skill with `attack` set: an attack's wind-up is its beat.
  The draw is **the renderer's call**, not this board's; if a bow pose
  for a 1 s draw is ever wanted it is a renderer card. Precision's
  "easily interrupted" lands in the foe's message and is cut.
- **A missed, dodged or obstructed arrow** is no hit and nothing of
  ours, as in board A. The sprite fades where the renderer fades it.
- **Caster-drawn art needs `casterBounds` (#5403).** Nothing on this
  board is drawn at the Ranger once the shed is cut. The fan leaves from
  the sprites' own `from`, which is the projectile's, not the caster's.
- **Cost.** A smear is about a dozen strokes. A Barrage is six of them
  for its flight, well under `MAX_WIRE_PROJECTILES` (256). The land stack
  is up to six board A strikes in one frame, each bounded by its own
  `strikeBounds`. Nothing loops, nothing keys on an amount, and under
  reduced motion each is one still.

Data this board asks for: one render-only `blocked` on `StrikeHit`,
derived on the client from the `attack-blocked` event already in the
message, for Splinter Shot alone. No wire change.

## Out of scope

Boards A and B (#5464, #5472, #5474, #5488). The rest of Marksmanship:
the payoff shots Determined Shot, Keen Arrow, Prepared Shot, Sloth
Hunter's Shot, Marauder's Shot and Body Shot (board D, with the Expertise
shots Oath Shot, Zojun's Shot and Point Blank Shot), the preparations
Seeking Arrows, Read the Wind and Rapid Fire (board E), and Favorable
Winds (board J, with the rituals). Also out: Expertise, Beast Mastery,
Wilderness Survival, Antidote Signet, Storm's Embrace, pets, the
renderer's bow pose, projectile sprite, gold star, guard beats and floats
themselves, sound, mechanics and game code.
