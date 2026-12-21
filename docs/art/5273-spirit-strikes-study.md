# Channeling, the strikes: signature study (Ritualist slice, board G)

The seventh Ritualist slice of the signature visuals epic (#5273), board
G of the ten the Ritualist plan cuts, and the second in Channeling
Magic: the six single-foe strikes (Spirit Burn, Essence Strike, Gaze
from Beyond, Spirit Boon Strike, Channeled Strike, Wielder's Strike),
the rift (Spirit Rift), the rage (Ancestors' Rage) and the siphon
(Spirit Siphon). Board F set Channeling's hurt, board A's shard, and had
the spirits throw it. Board G has **the Ritualist throw it herself**.

The whole board is one idea: **the Ritualist's own hurt is board F's
shard, sent from the hand, and what a spirit adds shows only as its
event.** None of the nine has a projectile, so there is no flight to
draw: the shard leaves the reaching hand and is standing in the foe in
the same frame. The bonus a spirit nearby gives (Burning, Blind,
Energy) is drawn from the event that bonus put in the message, never
from a spirit standing near, because which spirit counted is not on the
wire.

Board G on one sheet: `scripts/assets/5273-spirit-strikes-study.mjs`
draws `5273-spirit-strikes-study.png` (1076 by 5906, 2.41 MiB) with the
kit in `scripts/assets/spirit-strike-vocab.mjs`. That kit imports board
F's `spirit-channel-vocab.mjs`, and through it boards E, D, C, B and A,
as each board imports the last. It adds on top: `RIFT_R`, `release`,
`releaseEnd`, `handStrike`, `rift`, `riftReach`, `riftBurst`,
`riftClose`, `rageRing`, `ragePulse`, `siphonRun` and `siphon`. To read
apart from, it also adds `holyRay`, `eruption`, `mesmerDrain` and
`blindingFlash`. No earlier kit changes and nothing recolours a board A
to F look.

The sheet's rows:

- row 0, the family;
- rows 1 to 9, the nine skills at 1.4 px per unit, four beats each
  (the cast; the land or the arrival; the work or the payoff; the end,
  or not);
- row 10, the floors;
- rows 11 and 12, reads apart at 1 px per unit;
- row 13, the stack;
- row 14, the reduced-motion stills.

Numbers are the catalog's at rank 12
(`packages/game-core/src/skills/catalog/ritualist.ts`,
`statuses/ritualist.ts`), checked on `origin/main`.

![Spirit strikes study](5273-spirit-strikes-study.png)

## Family language

Everything is boards A to F's: the grey-green ash, the iron, the core
tone spent only on the beat the payoff happened, nothing over r+8. Board
G adds four shapes and one rule.

**The release.** The throw inside the strike. Board E's hand cast ends
with a core point in the reaching palm; on the strike message that
point spends itself into the release, a straight streak of ash 9 u long
and 2.2 u wide from the hand toward the foe, the core along its first
half, two flakes off its end. Over the strike's life the point drains
and the streak thins to a hairline. In the same frame board F's shard
(9 u, 2 u under the body centre, pointing away from the hand) stands in
the foe. Nothing is ever between the two: there is no projectile, so
there is no dart in the air. The release's far end is clamped 0.5 u
under r+8 when the foe stands straight above (row 0, measured in the
script's `R8` block: worst margin 0.5 u at 225 degrees; unclamped it
would cross by 6.1 u).

**Who is lit tells the origin.** The shard in the foe is the same for
a spirit's shot (boards A and F), board F's splinter and the hand's
release. What tells them at game zoom is the origin that is lit: a
spirit's chest mark and its 5 px dart in the air; a bearer's 7 px tag
on the cuff; the Ritualist's hand, a 6.4 px core disc with the 9 px
streak (row 11). Each tell is over 3 px, boards A to F's measure of
what reads at 1 px per unit.

**The rift.** A lens-shaped split in the ground at the foe's spot: dark
ash over a near-black fill, a faint core seam along its middle, an ash
edge line, ash rising slowly out of it. The pulse's reach, 40 u
(`AREA_ADJACENT`), is a thin dashed ash ring round it, foreshortened to
the ground, where the renderer draws a plain disc today. The lens is 58
u wide and 9 u tall when open, so it reads at game zoom as a dark bar
with a light seam. Nothing of it stands up.

**The rage ring.** Worn on an ally: four 4.5 u shards circling low
round the hem on a dark ash ring 16 by 6.5 u, 6 u under the body
centre, points out, turning once a status life. It lights on the pulse
frame only. Nothing of it rises above the hem, so it never meets r+8.
It is not board B's cuff (the wrist, a tag) and not board A's stances
(a spirit, stakes).

**The siphon run.** Board D's take at the spirit's feet, then ash on one
straight line through the air from the spirit's chest to the caster's
hand, flakes strung along it, the core point forming at the hand past
0.7 of the run. Board E's drain runs on the ground and ends at an
ally's feet; board F's gather closes a full ring on the hand from
nowhere. The siphon has one spirit and one line in the air.

**The rule: a spirit's gift shows only as its event.** Spirit Burn,
Essence Strike and Gaze from Beyond are stronger "if a spirit is
near". The sim tests earshot from the caster, any team's living spirit,
walls ignored, and tells nobody which spirit it found. The look keys on
`burned`, on `blind` in the foe's `applied`, on `energy`. No spirit
lights up and no client earshot check stands in for the event. When the
event is missing with a spirit near (Essence Strike at full Energy),
the look says nothing, and that is true.

## The nine

Numbers at rank 12.

| Row | Skill              | Type, target       | Cost, cast, recharge | The work                                                       | The payoff lit, or not                                                 |
| --- | ------------------ | ------------------ | -------------------- | -------------------------------------------------------------- | ---------------------------------------------------------------------- |
| 1   | Spirit Burn        | spell, single foe  | 5, 1 s, 6 s          | 41 lightning; Burning 4.2 s if a spirit is within earshot      | the renderer's Burning on `burned`; the board adds nothing             |
| 2   | Essence Strike     | spell, single foe  | 5, 1 s, 8 s          | 51; +7.4 Energy to the caster if a spirit is within earshot    | board F's gather at the hand on `energy`; full Energy, nothing         |
| 3   | Gaze from Beyond   | spell, single foe  | 5, 1 s, 10 s         | 56; Blind 5.2 s if a spirit is within earshot                  | board A's ash blind once on `blind` in `applied`; then the renderer's  |
| 4   | Spirit Boon Strike | spell, single foe  | 5, 1 s, 3 s          | 56; 56 Health to each of her own spirits within earshot        | board C's climb at each `healed` spirit, no run; full spirits, nothing |
| 5   | Channeled Strike   | spell, single foe  | 10, 2 s, 4 s         | 77, +29 in the packet while holding an item                    | none: the bonus has no event, cut; board D's urn shows the item        |
| 6   | Wielder's Strike   | spell, single foe  | 5, 1 s, 6 s          | 50, +42 in the packet while wearing a weapon spell             | none: cut; board F's band shows the weapon spell                       |
| 7   | Spirit Rift        | spell, single foe  | 10, 2 s, 5 s         | a 3.1 s ground effect; at 3 s, 105 and Cracked Armor 16.2 s    | the lens in `groundPulse`; the burst's shards from its own message     |
| 8   | Ancestors' Rage    | skill, single ally | 5, 1 s, 8 s          | 3 s; each whole second, 41 to her foes adjacent to the bearer  | the ring worn (`onBody`); a shard from the ring on each pulse message  |
| 9   | Spirit Siphon      | spell, **self**    | 5, ¼ s, 3 s          | the nearest spirit of any team loses all Energy; 54% to caster | the take on `energyLost`; the run to the hand only on `energy`         |

Catalog lines: Spirit Rift `catalog/ritualist.ts:1107` (the pulse at
`:1129-1171`), Spirit Burn `:1175`, Essence Strike `:1226`, Spirit Boon
Strike `:2550`, Gaze from Beyond `:2893`, Ancestors' Rage `:2943`,
Channeled Strike `:2972`, Wielder's Strike `:3428`, Spirit Siphon
`:4192`. The status: `ancestors-rage` `statuses/ritualist.ts:791-801`,
a `damagePulse` of 41 at `AREA_ADJACENT`, `hitsBearer: false`.

All nine have `projectile: undefined`. All six strikes and the rift and
the rage deal `lightning`; the type is not on the wire (`wire.ts`: a
`damage` event carries target, amount and crit), so no look keys on it,
and nothing on the board is electric.

Row by row:

- **Spirit Burn** (row 1). The cast is board E's hand cast, the same
  for all nine. The land is the release and the shard, on the strike
  message's one hit, the `damage` marked `targeted`. When Burning went
  on, the message carries a `status-applied` of `burning`, `burned` is
  set and the renderer's Burning (`body-conditions.ts`) stands on the
  foe from the next frame. The board adds nothing: no new hue for
  Burning (board F's rule), no spirit lit. No spirit near, or Burning
  already on (a refresh, not an apply): the shard alone.
- **Essence Strike** (row 2). The same cast and land. On `energy` (an
  `energy-gain` on the caster), board F's gather at the hand: the same
  beat as Signet of Spirits, because it is the same event, told from
  the signet's by the shard standing in a foe at the same moment. Needs
  `casterBounds`. A caster at full Energy gains nothing and the sim
  sends nothing (`gainEnergy`), so nothing gathers.
- **Gaze from Beyond** (row 3). The same cast and land. On `blind` in
  the foe's `applied`, board A's ash blind once at the eyes, the band
  with its puff; from the next frame the worn Blind is the renderer's
  cue. Shadowsong's blind is the same band, told from this one by the
  shard's origin (row 12). Blind already on refreshes and the band does
  not play again.
- **Spirit Boon Strike** (row 4). The same cast and land, and in the
  same message a `heal` hit on each of the caster's own spirits within
  earshot that was hurt. At each, board C's mend climb exactly as a
  healing spirit's own, with `hitBounds` because the spirits can stand
  far from the frame's `at`. No run from the foe and no thread from the
  caster: no event says where the heal came from. Spirits at full
  Health send nothing and show nothing.
- **Channeled Strike** (row 5). The hand cast while the caster holds
  board D's urn, 2 s. One damage packet, 106 with the bonus. The +29 is
  a `conditionalBonus` folded into the packet and has no event; reading
  the held item off the snapshot would copy the sim. Cut. The urn in
  the hand already shows the item and the float shows the sum. Without
  an item: the same shard and a 77.
- **Wielder's Strike** (row 6). The hand cast while the caster wears
  board F's band (her own weapon spell), not lit: this is a spell, the
  rider does not fire. One packet, 92 with the bonus. The +42 has no
  event. Cut. Without a weapon spell: the same shard and a 50.
- **Spirit Rift** (row 7). The cast message has `skill-used` and
  nothing else (`create-ground-effect` sends no event), so there is no
  hit and the impact art does not play. The rift arrives from the
  snapshot: a ground effect under `ritualist.spirit-rift`, anchored
  where the foe stood, radius 40, `endsAt`, `durationSeconds` 3.1. The
  `groundPulse` art's `paintGround` draws the lens open for its life
  with the reach ring; `pulseTimes` lands the burst at `startedAt + 3`.
  The burst is one message under the skill from the owner with the
  `area` and a `damage` hit on each foe adjacent to the rift then,
  `cracked-armor` in `applied`: `paintBurst` flashes the lens and throws
  the ash up, and the `impact` sends board F's shard flat out of the
  lens into each foe hit. Area and hits ride one message, so the flight
  needs no join. Nobody adjacent at 3 s: no message, and the rift opens
  and closes with no shard. Cracked Armor's worn look is the renderer's;
  no land mark of the board's.
- **Ancestors' Rage** (row 8). The cast message has `skill-used` on the
  ally and `status-applied` `ancestors-rage` there: a hit, `marked` once
  the `onBody` art exists (`ownStatusesOf` keeps a non-condition). Worn:
  the rage ring, an `onBody` look for the status's life from the wire's
  `startedAt` and `endsAt`. Each pulse is a message under the same skill
  from the Ritualist with `damage` on each foe adjacent to the bearer,
  no `skill-used`, no area and no bearer; `at` is the first foe's feet
  and `caster` is the Ritualist's hand, which is not where the shards
  come from. The bearer is a snapshot join: the one body wearing
  `ancestors-rage` whose `WireStatus.casterId` is the message's caster,
  fed as `ImpactFrame.source`. The ring lights and a shard flies flat
  from it into each foe hit. When the join is not unique the land plays
  alone: a shard standing upright in each foe, no flight. The art tells
  a cast from a pulse by its hits (`applied` against `damage`), never by
  time, and never draws a pulse from the clock: a status ending between
  pulses deals no partial one, and no message means no shard.
- **Spirit Siphon** (row 9). A quarter second of the hand cast; the
  spell is on self, so `skill-used` lands on the caster. With
  `energyLossHits` on the art the spirit's `energy-loss` makes it a hit
  (`energyLost`), and board D's take plays at its feet, with
  `hitBounds`. Only on `energy` (an `energy-gain` on the caster) the
  run goes from the spirit's chest to the caster's hand and the core
  point forms there, with `casterBounds`. A full caster drains with no
  arrival; a gain that rounds to 0 sends nothing; both play the take
  alone. No spirit in range, or one with no Energy: `skill-used` alone,
  `playsAtCaster` plays the art with no hits, which draws nothing.

## Reads apart

Row 11, at 1 px per unit:

- **Three origins of one shard.** A spirit's shot (boards A and F): a 5
  px dart in the air, the spirit's chest mark lit. Board F's splinter:
  off the bearer's weapon side, the 7 px tag lit on the cuff. Board G's
  release: nothing in the air, a 6.4 px core disc at the Ritualist's
  hand and the 9 px streak. The shard in the foe is 9 by 2 px in all
  three.
- **The board against Air and Smiting.** Board G: straight, single,
  grey, from the hand, flat. Elementalist Air (`5273-air-strikes-study`):
  a pale violet-white jagged polyline from the sky with its halo. Monk
  Smiting (`5273-holy-smiting-study`): a white-gold column from above,
  bright at the foot. Every board G packet is lightning in the sim and
  none of it looks electric.
- **Spirit Rift against Destruction, Ray of Judgment and Eruption.** The
  rift is a dark lens in the floor with shards flying flat out of it.
  Destruction (F) is an urn's lid thrown off with shards level out of
  its mouth. Ray of Judgment and Kirin's Wrath (Monk, `groundPulse`)
  are white-gold columns standing on the spot. Eruption (Earth) is
  granite and ochre thrown up. The rift is the only dark one and the
  only one with a seam.
- **Ancestors' Rage against Agony's pinch and the splinter.** The rage's
  shards come out of the ring at a living ally's hem, several at once,
  the ring lit. Agony's pinch (F) is two shards closing on a foe's chest
  from both sides with no origin. The splinter (F) is one shard off the
  bearer's weapon side with the tag lit. The ring sits at the hem and
  the cuff at the wrist; they never share a height.

Row 12, at 1 px per unit:

- **The gathers and the siphon.** Signet of Spirits (F) and Essence
  Strike play the same gather, the same event. Essence Strike's has a
  shard standing in a foe at the same moment. Spirit Siphon is one
  straight line in the air from one spirit, no ring.
- **The drains.** Spirit Transfer (E): the take at a spirit's feet,
  board C's thread along the ground, the climb at an ally. Spirit
  Siphon (G): the same take, then one grey line through the air to the
  caster's own hand. A Mesmer's drain (`5273-arcane-drains-study`): a
  pink double hairline from a foe's head with lilac motes. Grey against
  pink, one line against two, a spirit's chest against a foe's head.
- **The blinds.** Shadowsong (A) and Gaze from Beyond (G) share board
  A's ash band, reused, told by the shard's origin (a spirit's shot
  from above against the hand's release) and by what is lit. Blinding
  Flash (Air) is a pale violet-white flash ring with a spark at the
  eyes: light and round against grey and flat.
- **The six strikes against each other.** The shard is the same 9 by 2
  px six times, by decision: a per-skill shard (say board A's
  `secondShard` as Channeled Strike's own) would differ by 2 to 3 px,
  under what boards A to F found readable at 1 px per unit. The payoff
  carries the skill when it happened: Burn's flames, Essence's gather,
  Gaze's band, Boon's climb at her spirit. Channeled Strike and
  Wielder's Strike have no payoff and look like a plain Spirit Burn.
  The cast bar (2 s against 1 s for Channeled) and the float tell them,
  and the board says so rather than inventing a tell below the measure.

## The stack

Row 13: the card's four stacks.

- **Spirit Burn and Gaze from Beyond on one foe in a rift that bursts
  the same second.** The hand's shard (both strikes land it, the later
  redraws it), the renderer's flames, board A's ash band, and the rift's
  shard out of the lens pointing the other way. Every piece keeps its
  place: ground, rim, eyes.
- **Ancestors' Rage pulsing on an ally beside two foes while Bloodsong
  drinks one.** Two origins lit in one frame, the ring at the hem and
  the spirit's chest mark. The drunk foe wears Bloodsong's shard with
  its three flakes pulled back toward the spirit, and the rage's from
  the ring. Each is its own message's hit; nothing pairs them.
- **Spirit Siphon emptying a spirit Spirit Boon Strike just healed.**
  One spirit, two beats: board C's climb (light, rising) and board D's
  take (dark, scattering low), then the run to the hand. They share the
  feet without a clash.
- **Essence Strike right after Signet of Spirits.** Two gathers at one
  hand, one look and one event. Recommend that the second restarts the
  ring rather than doubling the flakes: the hand's point is already
  full. The shard in the foe says which was the strike.

## Floors

Row 10: the kit (a hand strike, the rift open, the rage ring lit, the
siphon run) on the four shipped floors, rimmed ash on the dark two
(#5289).

- **Heavenly ground** `#e8dfc8`: the ash is darker than the floor; the
  release, the shard and the ring read as grey strokes on pale stone,
  the dark under-strokes carrying them. The lens is the darkest thing
  on the panel.
- **Wet sand** `#878472`: the risk, as on every Spirit board. The
  release and the shard are carried by their dark under-strokes and the
  core at the hand, the ring by its dark ellipse. The lens is a 40% step
  down from the sand and its seam is light.
- **Training ground** `#353926`, rimmed: the pale rims keep the release,
  the siphon's line and the ring's shards off the floor. The lens loses
  contrast; recommend its seam lit up (alpha 0.5 from 0.35) on the two
  dark floors.
- **Hall** `#3a3834`, rimmed: the lens reads by its seam and its ash
  edge, not its fill, and the reach ring is faint. The study accepts
  that and lets the renderer's plain ground disc stay under the lens on
  the dark floors, as it is drawn today.

## Reduced motion

Row 14: every beat is its last frame. Nothing flies, falls or tumbles.

- **The six strikes:** the shard standing and the release already
  thinned to its hairline, in one frame; the payoff laid whole (the
  gather drawn in, the band across the eyes, the climb at its top). The
  renderer's Burning is its own reduced-motion case.
- **Spirit Rift:** the lens open with the ash standing still over it; at
  the pulse the flash is skipped and every shard stands at once; the
  close is the hairline and the pile in one step.
- **Ancestors' Rage:** the ring at one phase, lit on the pulse frame,
  the shards standing with no flight.
- **Spirit Siphon:** the take scattered and, on `energy`, the line laid
  whole with the point formed. Without `energy`, the take alone.

## For the renderer

Checked against `origin/main`: game-core,
`packages/game-session/src/wire.ts`, and in `apps/web/src/render/`
`combat-feedback.ts`, `skill-signatures.ts`, `body-conditions.ts` and
`arena-scene.ts` (hooks `groundPulse`, `cast`, `impact`, `onBody`; no
`projectile`, which none of the nine has). The rules:

- Every look keys on a frame field or a snapshot, never on time and
  never on an amount.
- No look pairs two messages by time. Ancestors' Rage's cast and its
  pulses are separate messages; so are Spirit Rift's cast and its
  burst.
- The study adds no wire field. Web-only plumbing that reads wire events
  and snapshot fields is fine.
- `damage`, `healedFor`, `energyLost` and `burnSeconds` never scale
  anything. Spirit Rift's 105 and 16.2 s, Spirit Burn's 41 and 4.2 s,
  Essence Strike's 51 and 7.4, Spirit Boon Strike's 56 and 56, Gaze from
  Beyond's 56 and 5.2 s, Channeled Strike's 77 and 29, Wielder's
  Strike's 50 and 42, Ancestors' Rage's 41 a second, Spirit Siphon's 54%
  and every duration belong to the bars and the floats.

**On `origin/main` today.** None of the nine has a signature:
`signatures/ritualist.ts` holds board A's twelve, board B1's six and
board B2's five, and nothing under `render/` names the nine except
`ancestors-rage`'s status icon (`status-icons.ts`). Every one of them
plays the generic impact. Spirit Rift's area draws as a plain ground
effect with no `groundPulse`. Boards C to F's slices are not on main:
`lidUrn`, `quietCrumble`, `stealBack` and `mendSpirit` are not in the
web code yet.

**"If a spirit is near" is never computed on the client.** Spirit Burn,
Essence Strike and Gaze from Beyond test `caster-spirit-within` at
earshot (`effects.ts`, `spiritsWithin` in `targeting.ts`): any team's
living spirit, walls ignored, measured from the caster. Which spirit
counted is not on the wire, and a client earshot check copies the sim
and would be wrong across floors and deaths. The look keys on the
event: `burned` (a `status-applied` of `burning`), `blind` in the foe's
`applied`, `energy` (an `energy-gain` on the caster). The event can be
missing with a spirit near, as Essence Strike at full Energy
(`gainEnergy` sends nothing). Then the look says nothing, and that is
true.

**How the work arrives:**

- **No flight.** All nine have `projectile: undefined`; there is no
  `WireProjectile` and no `projectile` hook for them. The throw is drawn
  inside `impact`, from `ImpactFrame.caster` (the caster's hand) to the
  hit, within the strike's `life`, and needs `casterBounds` for the
  release at the hand.
- **A single-foe strike** is one `cause: "skill"` message: `skill-used`
  on the foe and a `damage` hit there, marked `targeted`
  (`combat-feedback.ts`). A blocked or missed strike with no hit plays
  nothing without `emptyTarget`. Recommend no `emptyTarget` on the
  board: a strike that did not land shows nothing, and the renderer's
  block float says why.
- **Hits and counts** (`combat-feedback.ts`):
  - a `status-applied` of `burning` sets `burned` and `burnSeconds`;
    the worn Burning, Blind and Cracked Armor are `body-conditions.ts`'s
    on any body that wears them, from the frame after the strike, so the
    board draws none of them;
  - a `status-applied` with an `onBody` look sets `marked`; any other on
    a non-caster makes a hit with it in `applied`;
  - an `energy-gain` on the caster sets `energy`;
  - an `energy-loss` on anyone else counts `energyLost` only on a body
    that is already a hit, unless the art asks for `energyLossHits`;
  - a `heal` makes a hit with `healed`; a heal that fills nothing sends
    no event;
  - `ImpactFrame.at` is the message's area centre, or the first hit's
    feet.
- **A tick's entry with no events is dropped** (`wire.ts`).

**Per skill:**

| Skill              | What the sim does                                                                                                                                                    | What the look reads                                                                                                                                                                                                                                  | Flag                                                                                                                                                                                                                                                            |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spirit Burn        | 41 to the foe; Burning 4.2 s when any spirit is within earshot of the caster                                                                                         | `damage` on the foe; `burned` only when Burning went on                                                                                                                                                                                              | the release and the shard; on `burned` the flames are the renderer's and the strike adds nothing. The spirit that counted: **cut**                                                                                                                              |
| Essence Strike     | 51; +7.4 Energy to the caster when a spirit is within earshot                                                                                                        | `damage`; `energy` only when Energy came                                                                                                                                                                                                             | the shard, then board F's `gather` at the hand on `energy`, with `casterBounds`                                                                                                                                                                                 |
| Gaze from Beyond   | 56; Blind 5.2 s when a spirit is within earshot                                                                                                                      | `damage`; `blind` in the foe's `applied`                                                                                                                                                                                                             | the shard, then board A's `ashBlind` once at the eyes; then the renderer's worn Blind                                                                                                                                                                           |
| Spirit Boon Strike | 56 to the foe; 56 Health to each of the caster's own spirits within earshot of the caster (`own-spirits`)                                                            | `damage` on the foe; a `heal` hit on each own spirit that was hurt                                                                                                                                                                                   | the shard; board C's `mend` at each healed spirit with `hitBounds`; no run, no thread; full spirits, nothing                                                                                                                                                    |
| Channeled Strike   | 77, +29 in the same packet while the caster holds an item (`caster-holds-item`, a status of category `item`)                                                         | one `damage`                                                                                                                                                                                                                                         | the shard; the bonus **cut** (no event); board D's urn shows the item                                                                                                                                                                                           |
| Wielder's Strike   | 50, +42 in the same packet while the caster wears a weapon spell (`caster-has`)                                                                                      | one `damage`                                                                                                                                                                                                                                         | the shard; the bonus **cut**; board F's band shows the weapon spell                                                                                                                                                                                             |
| Spirit Rift        | ground effect at the target's spot (anchored), 3.1 s; one pulse at 3 s: 105 and Cracked Armor 16.2 s to every foe adjacent to the rift then                          | the cast: `skill-used` only, no hit. The area: a snapshot ground effect with `skillId`, x, y, radius 40, `endsAt`. The burst: a `cause: "skill"` message with an `area`, `damage` per foe, `cracked-armor` in `applied`. Nobody adjacent: no message | the lens in `groundPulse` (`paintGround`), `paintBurst` at `pulseTimes`'s 3 s; the shards from the burst's `impact`, out of the area centre; no land mark for Cracked Armor                                                                                     |
| Ancestors' Rage    | status `ancestors-rage` (category `skill-effect`) on the ally, 3 s; each whole second worn, 41 from the status's source to that source's foes adjacent to the bearer | the cast: `skill-used` and `status-applied` on the ally (`marked`; on self, `casterApplied`). Each pulse: a message from the Ritualist, `damage` per adjacent foe, no `skill-used`, no area, no bearer                                               | the ring as `onBody`; the pulse's shards from the bearer found by the snapshot join (`WireStatus.casterId` = the message's caster) fed as `ImpactFrame.source`, web-only, the developer's; not unique, the land only. Never from `caster`, never from the clock |
| Spirit Siphon      | the living spirit of any team nearest the caster within 420 loses all its whole Energy; the caster gains 54%, rounded                                                | `skill-used` on the caster (`onCaster`); `energy-loss` on the spirit, a hit only with `energyLossHits`; `energy` when the caster gained                                                                                                              | `energyLossHits`; board D's take at the spirit on `energyLost` with `hitBounds`; the run to the hand on `energy` with `casterBounds`; no hits, nothing                                                                                                          |

**Known, checked:**

- Spirit Rift's ground effect is in the snapshot from its cast
  (`create-ground-effect`, with no event), and `pulseTimes` lands its
  one pulse at `startedAt + 3` from the catalog's `pulse` block.
- The burst message keeps its `area` on the wire (`wireCombat`), so it
  plays at the area centre, which is the rift's.
- Ancestors' Rage's third pulse: a status that ends between pulses
  deals no partial one. Whether the 3 s mark fires or not, the look
  reads messages and draws what arrives, never three by the clock.
- `energyLossHits` makes Spirit Siphon's spirit a hit when the caster
  gained nothing, so the take plays alone, as recommended.
- `body-conditions.ts` draws Burning, Blind and Cracked Armor on a foe
  the frame after the strike, so the board draws none of them.

**Needs the developer, on their own card:** the signature hooks;
`casterBounds`, `hitBounds` and `energyLossHits` on the arts; the
`groundPulse` art for Spirit Rift; the `onBody` art and the bearer join
as `ImpactFrame.source` for Ancestors' Rage. No wire field.

## Decisions

The card's recommendations, taken as the architect signed off:

- **Spirit Siphon and Ancestors' Rage stay on this board.** The rule
  (`spell`, non-elite, plus the attribute's one `skill`) puts them here
  and boards A and F list them here. Both are Channeling's hurt or its
  fuel, sent by the Ritualist.
- **"If a spirit is near" is drawn only from its event.** No spirit
  lights and there is no earshot check on the client.
- **The two in-packet bonuses are cut.** Channeled Strike's +29 and
  Wielder's Strike's +42 have no event; the held urn and the worn band
  already show the condition.
- **The six single-foe strikes share the shard.** A per-skill shard
  does not measure apart at game zoom (row 12); the payoff carries the
  skill, and where there is none the cast bar and the float do.
- **The cast is board E's hand cast for all nine.** The strike reads
  apart at the land, not in the hands.
- **Spirit Burn's Burning gets no mark of the board's.** The flames are
  the renderer's and there is no new hue.
- **Spirit Rift is the lens in `groundPulse` and the shards from the
  burst message.** Cracked Armor gets no land mark.
- **Ancestors' Rage's origin is the snapshot join when unique, else the
  land only.** Never a pulse drawn from the clock, never from `caster`.
- **Spirit Boon Strike's spirits get the climb, no run.**
- **Spirit Siphon's arrival plays only on `energy`.**
- **No `emptyTarget` on the board.**

## Open points

- **The release's size at the hand.** 9 u by 2.2 u with the 3.2 u core
  disc: the smallest tell on the board, measured at 6.4 px for the disc
  (row 11). If the slice finds it lost behind the caster's own body at
  some facings, the fallback is the disc alone, never a dart in the
  air.
- **The reach ring on dark floors.** It is faint on the hall floor by
  design; the renderer's plain disc stays under the lens there. The
  slice may drop the ring on dark floors and keep the lens.
- **Ancestors' Rage cast on a spirit.** `single-ally` takes spirits; the
  ring on a ghost's hem is drawn the same, at the ghost's feet plus 6
  u. Not on the sheet; the slice checks it on Shelter or Union.

## Slices

The board cuts in two by what the developer touches:

- **G1, the single-foe strikes** (Spirit Burn, Essence Strike, Gaze
  from Beyond, Channeled Strike, Wielder's Strike: 5). One shared
  `impact` art: the release from the hand with `casterBounds`, the
  shard; `gather` on `energy`; `ashBlind` on `blind`. It adds the web
  shard if board F's F1 has not landed it, and otherwise imports it.
  Lane: the Ritualist signature table (`signatures/ritualist.ts`).
- **G2, the strikes that reach past the foe** (Spirit Boon Strike,
  Spirit Rift, Ancestors' Rage, Spirit Siphon: 4). Boon's climb with
  `hitBounds`; Rift's `groundPulse` and burst `impact`; Rage's `onBody`
  and the bearer join as `source`; Siphon's `energyLossHits`, the take
  and the arrival. Comes after G1 (the shard and the same file) and C1
  (#5570, board C's climb in the web vocab).

## Out of scope

The earlier boards, whose kits this board imports as they are: A
(#5478, PR #5509), B (#5514, PR #5543), C (#5559, PR #5565), D (#5575,
PR #5580), E (#5598, PR #5611) and F (#5620, PR #5625). The rest of the
Ritualist by the plan's cut:

- **Channeling board H, the rest:** Painful Bond, Lamentation, Renewing
  Surge, Grasping Was Kuurong, Cruel Was Daoshen, Destructive Was
  Glaive, Clamor of Souls, Offering of Spirit, Caretaker's Charge.
- **Spawning Power board I:** the enchantments and Weapon of Renewal.
- **Spawning Power board J:** the rest.

Elite cinematics, mechanics, sound and intent are out of scope, and so
is game code. The developer's, on their own cards: the signature hooks;
`casterBounds`, `hitBounds` and `energyLossHits` on the arts; the
Ancestors' Rage bearer join; any wire field.
