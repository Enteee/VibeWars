# Marksmanship and Expertise, the payoff shots: signature study (Ranger slice, board D)

Part of #5273. Board D of the Ranger's bow line: the nine single shots
whose arrow is plain in flight and pays off on the land, or on the
Ranger's own bar. Determined Shot, Keen Arrow, Prepared Shot, Sloth
Hunter's Shot, Marauder's Shot and Body Shot (Marksmanship), Oath Shot,
Zojun's Shot and Point Blank Shot (Expertise). The board is
[`5273-steel-payoffs-study.png`](5273-steel-payoffs-study.png), drawn by
`scripts/assets/5273-steel-payoffs-study.mjs` from
`scripts/assets/steel-payoff-vocab.mjs`. That vocabulary stacks on board
C's `steel-volley-vocab.mjs`, on board A's `steel-arrow-vocab.mjs` and
on the Warrior's `steel-study-vocab.mjs`. The doc is the reasoning and
the renderer notes.

The board takes boards A to C whole: the point on the draw, the smear in
flight, the strike and the shaft standing on the land, the push for a
bonus ([`5273-steel-arrows-study.md`](5273-steel-arrows-study.md)), the
pin for an interrupt
([`5273-steel-interrupts-study.md`](5273-steel-interrupts-study.md)),
and the count, speed and path of the arrow
([`5273-steel-volleys-study.md`](5273-steel-volleys-study.md)). It asks
for nothing on the projectile. Every one of the nine is `strikes: 1`
with no `flightSpeed` and no `area`, so in the air they are one arrow,
board A's smear at the bow's own speed. It adds **one idea across all
nine: the arrow pays on the land, or on the bar, only when the frame
says it did.** What separates the nine is the skill id and what the
landing's message really holds: a `damage` with `critical: true`, an
`energy-gain` on the caster, a `skill-disabled` per skill. Bonus damage
is an amount and is never read. A heavier land is a per-skill constant,
as board A's push is 1 or 0.8 by skill.

Of the nine, three have a payoff the frame carries (Keen Arrow's
critical, Prepared Shot's and Body Shot's Energy), two have a price the
lock layer already shows (Marauder's, Oath Shot's miss), and four have
nothing real beyond the hit (Determined, Sloth Hunter's, Zojun's, Point
Blank). The board gives those four a constant land each and says so.

## Family language

Board A's four beats hold, with the payoff as the fourth: the point on
the draw, the smear in flight, the strike on the land, and then **what
the frame says**. Board D adds six lands and three payoff marks. The
six lands are each board A's strike with one thing changed, never a
number:

- **the weight** (Marauder's Shot): six sparks a third longer, the
  shaft driven in to the vanes (10 u showing instead of 18), the push
  at 1. The board's heaviest land. A constant.
- **the close** (Zojun's Shot, Point Blank Shot): the four sparks
  slapped wide (0.95 rad), a sixth longer, the shaft standing, the
  push at 1. A near shot that lands flat.
- **the drive** (Determined Shot): board A's strike with the shaft
  driven in to the vanes, 10 u showing, the push at 0.8. This shaft is
  always this deep, hit for hit.
- **the square** (Body Shot): the four sparks in a tight cone straight
  back (0.3 rad), a quarter longer, the shaft standing. Struck square
  on the body.
- **the shade** (Sloth Hunter's Shot): board A's strike with an iron
  crescent cupping the sparks from the side the arrow came, 8.5 u out
  of the entry. The hunter's shadow on the foe.
- **the oath** (Oath Shot): board A's strike with a band on the
  standing shaft, 9 u out of the entry, clear of the sparks, iron with
  the elite's gold core. The vow on the arrow.

Keen Arrow's land is board A's strike, and its difference is on the
draw and on the critical. The three payoff marks:

- **the edge** (Keen Arrow's draw): the point with the star swapped for
  a glint, a long edge-white flash along the arrow and a short one
  across it, the star's own 2.8 u reach. A whetted head. The one draw
  on this board that is not the plain point, and it claims nothing.
- **the glint** (Keen Arrow's critical): an edge-white flash along the
  shaft's line through the entry, 400 ms, over board A's strike. It
  plays only on a critical.
- **the return** (Prepared Shot's and Body Shot's Energy): at the bow,
  a blue star at the grip and two motes drawn in along the shot's line,
  400 ms. Board A's drain reversed. It plays only when `energy` is set.

The elite's gold rim on the point (Prepared Shot, Oath Shot) is board
A's, as Crippling Shot's and Barrage's. The renderer's sigil under the
Ranger on an elite release is the renderer's and is never repainted.

### Beside boards A to C

Board A's push and strike are under every land here. The weight and
the drive borrow the shaft depth, the close and the square borrow the
spark cone; neither adds a second element to the strike. Board B's pin
and board C's fanned, triple and quick smears are absent on purpose:
none of the nine interrupts and none changes the arrow. Beside the
plain bow shot, every one of the nine has the point on the draw and a
land that differs from board A's plain strike in one place. That is the
whole claim: a skill arrow, and which one, and never how much.

## The nine

Each row is draw, flight, land, and the payoff or the other case. The
flight panel is the same on every row and says so: board A's smear, the
sprite the renderer's, nothing asked of the projectile.

- **Determined Shot** (5e, 0 s, 10 s; +17; if it fails to hit, your
  attack skills recharge). Draw: the plain point. Land: the drive, the
  push at 0.8. The other case, a miss: `attack-missed`, the renderer's
  guard beat and float, no arrow of ours. The recharge is
  `rechargeOthers`, which logs no event; the bar reads it from the
  snapshot. **Cut**, as board A cut Needling Shot's reset.
- **Keen Arrow** (5e, 0 s, 12 s; +13; on a critical, +25 piercing).
  Draw: the edge. Land without a critical: board A's strike and the
  push at 0.8, the same as any skill arrow; only the bar says keen, and
  that is right, the arrow did nothing keen. The critical: the
  renderer's gold star doubles its sparks and the float is marked; ours
  is the glint. It needs a render-only `critical` on the hit, from the
  `damage` event already in the message (see For the renderer).
- **Prepared Shot** (elite, 5e, 0 s, 6 s; +22; under a preparation,
  gain 7 Energy). Draw: the point with the gold rim. Flight: the smear
  and the renderer's sigil under the Ranger. Land without a
  preparation: board A's strike, push at 0.8; the elite's land is the
  family's, not a bigger star. The payoff: the return at the bow. No
  float shows an Energy gain, so this is the only tell.
- **Sloth Hunter's Shot** (10e, 0 s, 15 s; +17, and +13 more if the foe
  is not using a skill). Draw: plain; the condition is the foe's and
  the draw cannot know it. Land: the shade, push at 0.8. The other
  case, the foe casting: the same shade and a smaller amount. The
  condition is not on the frame. **Cut**; the float carries the
  difference.
- **Marauder's Shot** (5e, 0 s, 6 s; +49; your non-attack skills are
  disabled 5 s). Draw: plain. The biggest hit on the board gets the
  same point as the smallest, because a bigger point would be a
  number. Land: the weight, push at 1. The price: `skill-disabled` per
  skill, the renderer's lock layer on your bar, as Focused Shot's in
  board A. Nothing on the Ranger, nothing in the world.
- **Body Shot** (5e, 0 s, 8 s; +17; if the foe has Cracked Armor, gain
  9 Energy). Draw: plain. Land: the square, push at 0.8. The payoff:
  the return at the bow, the same mark as Prepared Shot's from the same
  `energy`. The Cracked Armor cue on the foe is the renderer's; ours
  never reads it, only the Energy that came in.
- **Oath Shot** (elite, 10e, 0 s, 25 s; Expertise 7 or below, 50% to
  miss and all your skills disabled; a hit recharges them all). Draw:
  the point with the gold rim. Flight: the smear and the sigil. Land:
  the oath, push at 0.8 (no bonus, but a skill arrow). The recharge is
  `rechargeOthers`, no event: the bar's. The other case, the low-rank
  miss: rolled at the release, `attack-missed` and the `skill-disabled`
  events in the release entry, no projectile. The renderer's float and
  lock layer; nothing of ours plays, and nothing should.
- **Zojun's Shot and Point Blank Shot** (5e, 0 s, 3 s, half range;
  +34). One factory, two ids, one look. Draw: plain, at half range,
  and the foe really is this near: `RANGE_LONG / 2` is the catalog's.
  Flight: the smear over a short line; `flightSeconds` is simply
  shorter, the distance over the weapon's speed. No look fakes a quick
  arrow. Land: the close, push at 1. The bar says which, as board A did
  for Penetrating and Sundering Attack.

## Reads apart

At 1 px per unit the eight lands sit side by side: board A's plain
strike, the drive, the square, the close, the weight, the shade, the
oath, the glint. Each differs from the plain strike in one place: the
shaft's depth (drive, weight), the sparks' spread or count (square,
close, weight), a mark behind the entry (shade), a mark on the shaft
(oath), a flash through the entry (glint). No two share a place except
the weight, which takes two, and it is the heaviest by design.

**Marauder's beside Focused Shot.** Both are a big hit with the push at
1 and a lock on the bar. Focused Shot's tell is in the air, board A's
3x smear, and its lock is the attacks; Marauder's tell is the land, the
weight, and its lock is everything else. They never read as one: one
arrives announced and lands plain, the other arrives plain and lands
heavy, and the lock layer shows a different half of the bar.

**Prepared beside Body Shot.** The same return at the bow, by design:
it is the same `energy`. The lands differ (board A's strike against the
square) and the elite's rim and sigil are only on Prepared Shot.

**Zojun's and Point Blank** are one look and one definition; the study
does not pretend otherwise.

**Against the plain bow shot.** Every one of the nine has the point on
the draw and a land that is not the plain strike, except Keen Arrow
without a critical, which has the edge on the draw instead. A plain
auto-attack has neither.

## The stack

A Keen Arrow critical on a foe in a stance, enchanted and hexed: the
renderer's rings and halo, its gold star with doubled sparks, its
marked float, and over them board A's strike and the glint along the
shaft's line. The glint is one straight flash through the entry and
crosses nothing the renderer draws around the body. For Prepared Shot
the return sits at the bow under the renderer's elite sigil, 0.6 s from
the release; the sigil is a ring at the feet and the return is at the
grip, so they stack without touching. Nothing of ours reaches r+8 on
the foe or the Ranger.

## Floors

The kit (the weight, the shade, the oath, the glint, the return) on the
four shipped floors:

- **heavenly ground `#e8dfc8`**, the risk: the sparks and the glint lean
  on their iron and the pale stone; the shade's iron crescent is the one
  mark that gains here. The return's blue holds on any floor.
- **wet sand `#878472`**: the steel faces share the sand's value, so the
  sparks and the oath's band hold on their iron. The glint's white core
  is what carries it; the blue return reads at once.
- **Training Ground grass `#353926`**: the driven shaft's vanes keep
  their dark fletch outline on the green; the glint and the sparks are
  bright, the shade reads as a shadow should.
- **the hall `#3a3834`**, the darkest floor, the family's best. Six
  sparks against the dark read as a heavier hit from across the arena;
  the shade nearly goes, and the oath's gold core carries its band
  alone.

## Reduced motion

One frame held 300 ms, no travel of ours. The lands are stills already.
The glint is its full flash held; the return's motes stand at the grip
instead of drawing in. The smear follows the sprite, as board A's. No
shakes, no camera.

## For the renderer

Checked against `origin/main` at `69d7d9f`:
`packages/game-core/src/skills/catalog/ranger.ts`,
`packages/game-core/src/skills/weapon-attack.ts`,
`packages/game-core/src/skills/effects.ts`,
`packages/game-core/src/match/simulation.ts`,
`apps/web/src/render/combat-feedback.ts`, `projectiles.ts`,
`skill-signatures.ts` and `signatures/ranger.ts`, on 2026-12-19.

- **How the art sits on the renderer.** Every look here is an
  `ImpactArt` that calls board A's landing and adds to it, keyed by the
  skill id. The flight is board A's `flight()`; no `ProjectileArt` is
  added for any of the nine. The strike is board A's `strikeGround` and
  `strikeAir` from an `ImpactFrame`. The renderer's guard beats are
  `addGuardBeats` on a message that holds `attack-blocked` or
  `attack-missed`; its gold star is drawn under a signature and doubles
  its sparks on a critical; its lock layer is `addSkillLocks` from
  `skill-disabled`; its elite sigil is `addEliteCasts`; its floats are
  its own. Nothing repaints the sprite, the star, the guard flare, the
  lock layer, the sigil or a float.
- **Keen Arrow's critical needs one render-only field.** The blow's
  `damage` event carries `critical: true`, on the wire today, and
  `combat-feedback.ts` already reads it for the float's slide and the
  star's weight. It is not on `StrikeHit` or `ImpactHit`. `damage` 2
  is not a safe proxy: any rider packet in the same landing makes it 2,
  and Keen Arrow's own `onCritical` packet is one. The ask: a
  **render-only `critical: boolean` on the hit**, set on the client
  from the `damage` event already in the message, as #5496 asked for
  `blocked`. No wire change. If the renderer declines, the glint is cut
  and the gold star's doubled sparks and the marked float are the whole
  payoff. Architect's decision: ask, and cut on a no.
- **Prepared Shot's and Body Shot's Energy is `ImpactFrame.energy`.**
  An `energy-gain` whose target is the caster sets it, on main today.
  It does not say why: a Ranger with Critical Strikes ranks, or an
  `energyPerCritical` status, gains Energy on a critical too, so the
  return can light on a critical without the preparation or the
  Cracked Armor. **Accepted**: the Energy came in on this shot, and the
  mark says Energy came in, nothing more. Never key on the amount; the
  frame has none. The return is drawn at the bow, so the art needs
  `casterBounds` (#5403) for culling, and `ImpactFrame.caster` may be
  `undefined` when the caster left the match: then the return is
  skipped, not moved.
- **Determined Shot's and Oath Shot's recharges are cut.**
  `rechargeOthers` in `effects.ts` writes the cooldowns and logs no
  event; the bar reads them from the snapshot. A client that noticed
  the cooldowns change on a `skill-used` would be a timing heuristic.
  No field is asked for; the bar is the tell.
- **Oath Shot's low-rank miss is not ours.** `#releaseSkill` rolls
  `missChanceAtOrBelowRank` at the release and, on a miss, logs
  `attack-missed` and the `skill-disabled` events in the release entry
  with no projectile and no landing. No `ImpactFrame` is built, so no
  impact art plays. The renderer's float and lock layer show it. A
  block, dodge or obstruct puts the same events in the landing entry,
  and the renderer's guard beat takes that: `ImpactArt` is not called
  on a blocked or missed strike.
- **Marauder's Shot's price is the lock layer's.** `disable-own-skills`
  logs `skill-disabled` per skill on the caster; `addSkillLocks` draws
  it. Nothing on the Ranger, as Focused Shot's in board A.
- **Sloth Hunter's condition is cut.** `conditionalBonus` with
  `not target-using-skill` changes the amount and logs nothing. Reading
  the foe's `castingSkillId` from the snapshot at the land is a client
  heuristic and is not done. The shade is a constant.
- **Zojun's and Point Blank Shot share one look.** They are one factory
  with two ids; the `ImpactArt` table maps both ids to the close. The
  short range is the real `from` and `to`, so the real `flightSeconds`
  is simply shorter; no look fakes it.
- **The bonus is never read.** Determined, Body, Marauder's, Zojun's and
  Point Blank carry a flat bonus; Keen Arrow, Prepared and Sloth
  Hunter's a conditional one. Every heavier land here is the skill's
  constant, chosen once in the vocabulary, never the number on the
  frame.
- **A blocked, missed, dodged or obstructed arrow** is the renderer's
  guard beat and float. Nothing of ours plays, on any of the nine.
- **Reduced motion.** Each look is a still: the glint at full flash, the
  return's motes standing at the grip. The `reducedMotion` flag on the
  frame is the switch; no look needs a second asset.

What the renderer is asked for, in one line: a render-only `critical`
on the hit, from the `damage` event already in the message. Everything
else on this board is a constant land keyed by the skill id, or the
`energy` flag already on the frame.

## Out of scope

Boards A, B and C (#5464, #5472, #5474, #5488, #5491, #5499). The
preparations Read the Wind, Seeking Arrows and Rapid Fire (board E),
whose arrow these nine fly under and whose presence is Prepared Shot's
condition; the Expertise stances (board F); Favorable Winds (board J);
the rest of Expertise, Beast Mastery, Wilderness Survival and pets. The
renderer's bow pose, projectile sprite, gold star, guard beats, lock
layer, elite sigil and floats; the skill bar's recharge display; sound;
mechanics and game code.
