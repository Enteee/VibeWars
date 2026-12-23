# The care and the as One: signature study (Ranger slice, board P)

Part of #5273. Board P of the Ranger's line, the last: the seven Beast
Mastery skills of `type: "skill"`. One that brings the pet and is never
cast (Charm Animal), three that heal or raise it (Comfort Animal, Revive
Animal, Heal as One), one that heals whichever of the two had less
(Companionship), and two that put the beast's fury on a body (Rampage as
One on both, Feral Aggression on the pet). The board is
[`5273-steel-companions-study.png`](5273-steel-companions-study.png),
drawn by `scripts/assets/5273-steel-companions-study.mjs` from
`scripts/assets/steel-companion-vocab.mjs`. That vocabulary stacks on
board O's `steel-bond-vocab.mjs`, through it on boards N, M, L and A to
K, down to `steel-study-vocab.mjs`, and borrows the Monk's and the
Ritualist's heal languages by name for the reads apart
(`holy-mend-vocab.mjs`, `holy-party-vocab.mjs`, `spirit-mend-vocab.mjs`).
The doc is the reasoning and the renderer notes.

**This board is what the Ranger does for the beast.** Boards M and N
drew the pet's blows on the foe; board O drew the Ranger's voice landing
on the pet and the beast getting into the Ranger. This one draws the
Ranger's hand on the pet, and the beast's fury given rather than
called. It stacks on board O
([`5273-steel-bonds-study.md`](5273-steel-bonds-study.md)) and takes its
tawny, its pet, its collar, its prints, its rakes and its feed as
things to read apart from; it re-checks the heal and raise languages
already drawn in other families, the Monk's direct heals (board 3A,
[`5273-holy-healing-study.md`](5273-holy-healing-study.md)), the Monk's
shared heals and resurrections (board 3C,
[`5273-holy-party-study.md`](5273-holy-party-study.md)) and the
Ritualist's heals (board E,
[`5273-spirit-heals-study.md`](5273-spirit-heals-study.md)), and says
how a tawny heal reads apart from a holy and a spirit one. It adds
**one idea across the seven, confirmed from the issue's starting point:
the Ranger tends the beast, and the beast runs with the Ranger.** A heal
is the tend, the Ranger's hand passing across the healed body, sideways,
where the frame says it landed. A raise is the rouse, the beast shaking
itself up where it fell. The two as One are the hackles, a ridge of
raised fur on the spine, and the fury, board O's rakes worn by the
pet. Everything is tawny and every shape is one the family already owns
(a hand, fur, a ridge, a claw). It is neutral: both sides see the same.
Nothing is drawn between the two bodies, even when the heal went both
ways.

The seven are every skill in `catalog/ranger.ts` with top-level
`attributeId: "ranger.beast-mastery"` and `type: "skill"`. Board O's
count holds on `origin/main` `f2b81be9b7`: of the file's 40 Beast
Mastery skills, 8 rituals (L), Viper's Nest (I), 7 pounces (M), 7
strikes (N), 10 shouts and stances (O), 7 here. No later Ranger board is
named anywhere in the plan. None of the seven is signed in
`apps/web/src/render/signatures/ranger.ts`.

| Skill                  | Catalog (`ranger.ts`)                                                                                                                                                                                                                           | What the frame carries                                                                                                                                                                                                                                                                                                                         |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Charm Animal           | `:856`; 10e, 10 s, 0 s, `self`; `effects: []` (`:881`), `companion: WOLF` (`:879`); never cast (`:876-878`)                                                                                                                                     | nothing, ever: no `skill-used` carries its id (`pets.test.ts:149`)                                                                                                                                                                                                                                                                             |
| Comfort Animal         | `:884`; 10e, 1 s, 1 s, `companion`; `heal` 104 on a living pet (`:912`), `resurrect` 48.4% `at: "corpse"` on a dead one (`:919`)                                                                                                                | `skill-used` on the pet, the pet `hits[0]` and `targeted`; then either `heal` (`healed`, `pets.test.ts:313`) or `resurrected` (`raised`, `:323`), never both                                                                                                                                                                                   |
| Revive Animal          | `:1176`; 5e, 0.25 s, 5 s, `self`; `resurrect-companions` 77.2% within `AREA_NEARBY` (`:1202`), an ally's pets too                                                                                                                               | `skill-used` on the Ranger with no target hit; one `resurrected` per raised pet, each a `raised` hit on its own body (`pet-calls.test.ts:236-257`)                                                                                                                                                                                             |
| Companionship          | `:4407`; 5e, 2 s, 10 s, `self`; `caster-health-below-companion` heals the Ranger 102 (`:4435-4438`), `companion-health-below-caster` heals the pet 102 (`:4447-4450`)                                                                           | `skill-used` on the Ranger; one `heal` on whichever was lower, a `healed` hit on that body (`pets-2.test.ts:215`, `:221-227`); equal Health, no `heal` at all                                                                                                                                                                                  |
| Rampage as One (elite) | `:4460`; 25e, 0 s, 10 s, `living-companion`, `range: PET_REACH`; `apply-status rampage-as-one` 12.6 s on the pet (`:4486`), `caster-gains-status` 13 s on the Ranger (`:4492`); the status `statuses/ranger.ts:575`: attacks x0.67, moves x1.25 | `skill-used` on the pet, the pet `hits[0]`, `targeted` and `marked` (once the skill has an `onBody`); the Ranger's `casterApplied` has the same id, and her own `status-applied` marks her a hit too (`combat-feedback.ts:407-409`), harmless with no `impact`. Refused without a living pet (`invalid-target-dead`, `pets-2.test.ts:234-241`) |
| Heal as One (elite)    | `:5326`; 5e, 1 s, 8 s, `companion`; `if` either body under 75% (`:5355`): `heal` 121 on the pet (`:5365`) and on the caster (`:5370`); `resurrect` 50% `at: "corpse"` (`:5378`)                                                                 | `skill-used` on the pet; a living pet under the bar: two `heal`s, two `healed` hits (`mechanics-pets-3.test.ts:243`, `:255`); a dead pet: `resurrected` alone, `raised`; both well: no `heal`, no `resurrected`, nothing lands (`:277`)                                                                                                        |
| Feral Aggression       | `:6369`; 15e, 0 s with `aftercast: true` (`:6382`), 20 s, `self`; `companion-gains-status feral-aggression` 17 s (`:6397`); the status `statuses/ranger.ts:854`: attacks x0.67, +3 to 8.6 damage                                                | `skill-used` on the Ranger, `status-applied` on the pet: a hit, not `marked`, since `ownStatusesOf` skips the kind (the gap below). No living pet: nothing at all (`:6393`, `staples-ranger-a.test.ts:486`)                                                                                                                                    |

GW1 (the vendored corpus, `packages/game-data`): Charm Animal "Once
charmed, your animal companion will travel with you whenever you have
Charm Animal equipped" (`normalized/ranger.charm-animal.json`); Comfort
Animal "heal your animal companion for 20...104 Health. If your
companion is dead, it is resurrected with 10...58% Health"
(`ranger.comfort-animal.json`); Revive Animal "Resurrect all nearby
allied animal companions" (`ranger.revive-animal.json`); Companionship
"If you have less Health than your pet, you are healed ... If your pet
has less Health than you, it is healed"
(`raw/gw-skilldata/skilldesc-en.json:7406`); Rampage as One "both you
and your animal companion attack 33% faster and run 25% faster"
(`:6458`); Heal as One "your animal companion steals 1...20 Health
whenever it hits ... You and your companion are both healed ... If your
companion is dead, it's resurrected with 50% Health" (`:4496`); Feral
Aggression "your pet attacks 33% faster and deals 3...10 additional
damage" (`:7412`). Where the game diverges the art follows the game:
Heal as One here has no steal rider and no duration, only the heals and
the raise behind a 75% bar (`ranger.ts:5353-5384`), so its look is a
landing and nothing is worn; Comfort Animal and Heal as One raise at the
corpse, so the rouse is drawn where the pet fell.

## Family language

The seven share a palette and four shapes. Everything is board O's
tawny (`POUNCE.tawny` `#ec9446`, lit `#ffd59e`, dark `#4e2a10`, and the elite
hairline `POUNCE.elite`); nothing new was mixed. The shapes:

- **The tend** (a heal landed, Comfort Animal, Companionship, Heal as
  One). The Ranger's hand passes across the healed body, sideways, over
  400 ms, then the band fades by 1.6 s: a tawny band 2.4 u wide with a
  dark outline, bulging 1.6 u up the screen at its middle, the hand a
  lit point 1.7 u across at its leading end, and fur ticks left behind
  it every 4 u, leaning back off the band. On the pet the band runs
  along the spine, head to tail (with the fur), 22 u long; on the Ranger
  across the chest along her facing, 2r+4 = 32 u long. **Direction is
  the read.** The Monk's heal falls from above (board 3A's pour), the
  Ritualist's rises from the ground (board E's mend), the Ranger's goes
  across. At game zoom a band crossing a body is this family's and
  nothing else's; the palette is the second read.
- **The cast** (every tend's activation, 0.25 s to 2 s). At the Ranger's
  hand, 0.8 r forward of her centre and 2.5 u up: three fur ticks, 3 u
  long, gathering into the hand from 8 u out to 1.5 u over the
  activation, and the hand point forming. One cast for the four casting
  skills: nothing in the cast may say which of them it is or where the
  heal will land, because the frame does not know yet.
- **The rouse** (a raise landed, Comfort Animal, Revive Animal, Heal as
  One). The beast shakes itself up where it fell: a low tawny ring
  flung out from the rim, r+1 to r+7 over 500 ms, flat on the ground
  (its height is 0.38 of its width), lit on its upper half, with six fur
  flecks thrown with it and capped at r+7. Nothing on the body: the
  renderer stands the pet up, and the rouse is the dust of it. It fades
  by 1.6 s.
- **The hackles** (Rampage as One, worn on both bodies). A ridge of
  raised fur along the spine: a tawny band 1.4 u wide and 1.1 r long,
  with four lit teeth standing 2.2 u up the screen off it. The teeth
  rise over 300 ms at the land and lean 1.1 u back while that body
  moves (board L's moving read, from the frame's `moving`). On the pet
  the ridge runs along the facing, 0.25 r ahead of the centre to 0.85 r
  behind, on the drawn back behind the collar (3.6 u up the screen on
  the board's figure; the renderer takes the back from the figure's own
  slices). A player's spine stands, so on the Ranger the ridge runs
  across the screen, 0.55 r either side of the body's axis, at the
  shoulders, 1.7 r up the screen from the feet, whatever she faces; the
  teeth stand up the screen off it and lean against the screen-x of
  `moving`. The elite's gold hairline runs the ridge. No stance band
  under it: this is a skill.
- **The fury** (Feral Aggression, worn on the pet). Board O's crossed
  rakes, the furies' shape, at the pet's own rim, r+2.2 to r+6.8 on its
  front, with no band: the pet is in no stance. The one mark this board
  borrows unchanged.

**The elite hairline.** Rampage as One and Heal as One carry the
family's gold on their landing and worn marks: along the tend's band
and the hackles' ridge, on the rouse's lit arc. It is never the only
read: the tawny shape under it is the look, the gold says elite up
close, as the fang's and the elite call's did on board O.

**No thread.** Board O drew nothing between the two bodies, and this
board holds to it even for the two heals that go both ways. Heal as One
lands two hits in one message; the look is two tends, one on each body,
and nothing joins them. Companionship lands on one body and the frame
says which; a thread would say why, which the frame does not carry. A
line from the Ranger to the pet would also cross whichever band lies
between them and would need the two positions to agree on a frame:
neither is on offer.

**The pet's body: untouched.** The tend, the hackles and the fury are
over-body marks on the pet; the rouse is a ground mark at its feet. None
repaints the figure (`stack-beasts.ts`, `creature-shape.ts`,
`CREATURE_DRAWN_RADIUS`). Board O's collar is across the neck, 6.6 u
forward; the tend and the ridge are along the spine behind it; the
rakes are at the rim; the condition cues are on the flanks and behind
the feet. Four places, no overlap (§ The stack).

## Beside boards A to O

- **Board O** (`5273-steel-bonds-study.md`): the same tawny on the same
  pet. The collar is a band _across_ the neck, worn; the tend is a band
  _along_ the spine, a beat. The prints and the rakes of the stances
  ride the renderer's steel band; the hackles have no band, and the
  fury's rakes on the pet sit on a bare rim. The feed (Predatory Bond's
  heal on the Ranger) is a drop climbing from the feet, 4 to 11 u, once
  per pet hit; the tend on the Ranger is a hand crossing the chest, once
  per cast. A climb against a pass, a point against a band.
- **Board L** (`5273-steel-seasons-study.md`): the once-per-body rule and
  the moving read are kept for the hackles; the paw is L's shape and is
  not used here.
- **Boards M and N** (`5273-steel-pounces-study.md`,
  `5273-steel-strikes-study.md`): their tawny lands on the foe; this
  board's never does. Nothing here is a blow.
- **Board 3A** (`5273-holy-healing-study.md`): the Monk's heal pours
  from above and settles up the body in gold and white. The tend is
  tawny and sideways.
- **Board 3C** (`5273-holy-party-study.md`): the Monk's rise stands a
  soft white column on the corpse and opens a bloom on the chest. The
  rouse is flat, tawny, at the feet, and leaves the body to the
  renderer.
- **Board E** (`5273-spirit-heals-study.md`): the Ritualist's mend
  climbs from the hem to the chest in ash and the spirit core. Up
  against across.

## The seven

### Charm Animal

Nothing. The catalog has `effects: []` and `companion: WOLF`
(`ranger.ts:879-881`), and the comment says it is never cast: on the
bar it brings the wolf at match start (`pets.test.ts:149`). No
`skill-used` ever carries its id, so there is no frame for a `cast`, an
`impact` or an `onBody` to run from; a signature for it would be dead
code. The pet's arrival and its figure are the renderer's. The board
gives it one panel so the count stays seven and nobody looks for a
missing row.

### Comfort Animal

The cast, 1 s, `target: companion`: the Ranger faces the pet and the
cast gathers at her hand. The frame is `skill-used` on the pet, the pet
`hits[0]` and `targeted`. Then one of two, never both, from the pet's
hit alone:

- **A living pet**: `heal` (`:912`), the hit `healed`
  (`combat-feedback.ts:392-395`). The tend passes along the pet's spine,
  head to tail, 400 ms. The renderer's float says the amount; the tend
  says only that the hand landed.
- **A dead pet**: `resurrect` at the corpse (`:919`), `resurrected` on
  the wire, the hit `raised` (`:428-430`, `pets.test.ts:323`) and never
  `healed`. The rouse flings out from the rim as the renderer stands the
  body up. Nothing on the body, nothing between the bodies.

### Revive Animal

The cast, 0.25 s, `target: self`: the same cast at the hand, nearly
done as it starts. `resurrect-companions` within `AREA_NEARBY`
(`:1202`) raises every dead allied pet, an ally's too
(`pet-calls.test.ts:236-257`): one `resurrected` per pet, one `raised`
hit per pet, one rouse at each pet's own feet. Nothing between the
Ranger and any pet, nothing between the pets, and the same rouse for
the ally's pet as for the Ranger's own: the frame does not say whose it
is and the look does not ask. A living pet inside the area is not in
the frame at all; a cast with every pet alive is `skill-used` with no
hits, and nothing of ours plays after the cast. The study draws no area
ring: the frame carries the raises, never a radius, and a radius is an
amount.

### Companionship

The cast, 2 s, `target: self`. Two `if`s (`:4435-4456`): the Ranger
below the pet heals the Ranger (`:4438`), the pet below the Ranger heals
the pet (`:4450`); equal Health heals nobody. The cast must not guess:
nothing in the frame says which Health was lower until the `heal`
arrives. Then the tend lands on the hit's body: across the Ranger's
chest when the hit is her own body (`pets-2.test.ts:215`), along the
pet's spine when it is the pet's (`:221-227`). The same tend as Comfort
Animal's heal; the frame tells the casts apart by skill id, the eye by
the 2 s cast before it. **The heal on the Ranger lands on her body as a
hit, not at `casterBounds`**: `signatureStrikeOf` makes the caster's
own body `hits[0]` when the `heal` targets her, and the look keys on
that hit's `healed` like any other. The two positions coincide, and the
rule stays "art lands where the hit is". Whose body the hit is comes
from the frame, not the hit: it is hers when its `at` equals
`ImpactFrame.casterFeet`, otherwise the pet's (§ For the renderer). Equal Health: `skill-used` on
the Ranger with no `heal`, no hit `healed`, nothing of ours after the
cast. No "nothing happened" mark: the frame says a skill was used and
nothing landed, which is what the player saw.

### Rampage as One (elite)

The land, 0 s, `target: living-companion`, `range: PET_REACH`:
`apply-status rampage-as-one` on the pet and `caster-gains-status` on
the Ranger, one id (`:4486-4492`), 12.6 s on the pet and 13 s on the
Ranger. The frame is `skill-used` on the pet, the pet `hits[0]`,
`targeted` and `marked`, the Ranger's `casterApplied` with the same id;
once the id has an `onBody`, her own `status-applied` marks her a hit
as well (`combat-feedback.ts:407-409`), which is harmless: the skill
has no `impact` to read it. The hackles rise on both spines over
300 ms, gold-ridged. Worn: the ridge on each spine for the status's
length, the teeth leaning back while that body moves, from the frame's
`moving` of that body (the pet runs while the Ranger stands, and only
the pet's teeth lean). No stance band and no streaks, though the status
quickens the run (`statuses/ranger.ts:575`): the band is a stance's,
and this is a skill. Refused without a living pet
(`invalid-target-dead`, `pets-2.test.ts:234-241`): nothing reaches the
client but the renderer's refusal float. **One status id on both
bodies**, as Run as One is, so the Ranger's `onBody` reaches the pet
through `ON_BODY_SKILL` today (§ For the renderer).

### Heal as One (elite)

The cast, 1 s, `target: companion`: the same cast at the hand. The
catalog (`:5355-5378`) has an `if` on either body under 75% with two
`heal`s inside, then a `resurrect` at the corpse; the comment says a
dead pet skips the heals and a living one the raise. Three outcomes,
each read from the hits:

- **Either body under 75%, the pet alive**: two `heal`s, on the pet
  (`:5365`) and on the caster (`:5370`), two `healed` hits
  (`mechanics-pets-3.test.ts:243`, `:255`), two tends at once, gold
  along each band. Two hands landing, not one thread.
- **A dead pet**: the `resurrect` alone (`:5378`), the pet's hit
  `raised`, the rouse with the gold arc, and nothing on the Ranger
  because the heals did not run.
- **Both at or over 75%** (`:277`): `skill-used` on the pet with no
  `heal` and no `resurrected`; no impact ran, so `hits` is empty
  (`combat-feedback.ts:441-447`), and nothing of ours plays after the
  cast.

Against Comfort Animal the eye has the gold and the cast's skill id;
the frame has the same `healed` against `raised`.

### Feral Aggression

The land, 0 s with `aftercast` (`:6382`), `target: self`:
`companion-gains-status feral-aggression` on the pet (`:6397`), 17 s,
faster and harder blows (`statuses/ranger.ts:854`). The frame is
`skill-used` on the Ranger and `status-applied` on the pet: a hit, and
today not `marked`, because `ownStatusesOf` skips
`companion-gains-status` (the gap below). The fury comes on at the pet's
rim at once; nothing on the Ranger, whose hands are busy for the
aftercast and who has nothing to show. Worn: the crossed rakes at the
pet's rim for the status's length, no band under them: the rakes on a
bare rim are this board's read against the furies' rakes on a steel
band. With no living pet nothing happens at all (`:6393`,
`staples-ranger-a.test.ts:486`): no message, nothing to draw.

## Decisions on the open points

- **The seven and the end of the line: confirmed.** Every `type:
"skill"` in Beast Mastery, exactly seven; the other 33 are boards L
  (8), I (1), M (7), N (7) and O (10). No later Ranger board exists.
- **One idea, the Ranger tends the beast and the beast runs with the
  Ranger: confirmed**, from the issue's starting point. It gave the
  heals and raises one hand and one direction, and the as One pair one
  ridge, without a new shape.
- **How each reaches the client: settled above**, from
  `combat-feedback.ts` and `skill-signatures.ts`. A heal is a hit with
  `healed` (`:392-395`), a raise a hit with `raised` from `resurrected`
  (`:428-430`); `healedFor` is a tally and keys nothing. The cast beat
  is a `cast` hook at `casterBounds`; the tend and the rouse are
  `impact` hooks keyed per hit; the hackles and the fury are `onBody`
  hooks. There is no `onCaster` hook and none is needed: the heal on the
  Ranger is her own body's hit.
- **Charm Animal: nothing.** No frame exists and none is wanted. The
  renderer's arrival is the pet's; the row is one panel.
- **Heal or raise: from the hit, never from the skill.** `healed`
  against `raised` on the pet's hit, for Comfort Animal and Heal as One
  alike; a cast is one of the two, never both. Heal as One's two heals
  are two hits and two tends. Both well: a `skill-used` with `hits`
  empty, and nothing plays. No wasted mark.
- **Revive Animal: one rouse per raised pet, no area.** The frame has
  no radius and the look needs none.
- **Companionship: the healed hit alone.** The look shows where, never
  why, and lands on the hit's body (the Ranger's own when it is hers).
  Equal Health: nothing after the cast.
- **Rampage as One: a ridge, no band.** Read apart from Run as One's
  prints on a band and from the furies' rakes on a band by the band
  first and the shape second; the only gold-ridged mark on a Ranger's
  body. One id on both bodies: no gap.
- **Feral Aggression: board O's rakes on a bare rim, behind the
  developer card.** #5666 is filed and covers it (§ Gaps, named).
- **The pet's body: untouched**; the tend and the ridge along the spine
  behind the collar, the rakes at the rim, the rouse on the ground.
- **The thread: cut**, for the reasons in Family language, for the
  one-way heals and the two-way ones alike.
- **The elite hairline: on the landing and worn marks**, never the only
  read.

## Reads apart

At 1 px/u, the seven from one another: a cast at the hand is any of
four skills and says nothing more until the land (and the skill bar
says which); a band along a pet's spine is a heal on the pet (Comfort
Animal, Companionship, Heal as One), a band across the Ranger's chest a
heal on her (Companionship, Heal as One), both at once Heal as One; a
flat ring at a pet's feet is a raise (Comfort Animal, Heal as One, or
Revive Animal when there are several or the pet is an ally's); a ridge
with teeth on a spine is Rampage as One; crossed rakes on a pet with no
band is Feral Aggression. The gold tells the elites up close.

Against the other heal families (row 9): the Monk's heal pours from
above in gold and white, the Ritualist's climbs from the ground in ash
and the spirit core, the Ranger's passes sideways in tawny. The Monk's
rise is a tall white column; the rouse is a flat tawny ring. Against
board O: the collar is across the neck and worn, the tend along the
spine and a beat; the feed climbs as a point, the tend crosses as a
band; the prints and the stances' rakes ride a band this board never
draws, and the hackles are the one spine mark with teeth. Against the
fur: every mark has a dark outline and a lit edge, and the fur
(`#8a7360`) is duller than the tawny by design (board N).

## What both sides see

The same. Nothing on this board is private: a foe sees the hand land on
the pet, the pet stand up, the ridge on both spines, the rakes at the
rim. The heals carry no amount in the art (the float does); the statuses
carry no duration.

## The stack

Row 8's last panel. A pet running under all five calls, Rampage as One
and Feral Aggression: the collar with five pendants at the neck, the
prints on the band at the back, the ridge along the spine, the rakes at
the rim. Four places, no overlap, each inside the pet's r+8. A Ranger
running in Run as One with Strike as One's fang, the ridge and a tend
landing: the prints at the band's back, the fang on the rim's front, the
ridge across the shoulders, the tend across the chest under it. A
Bleeding, Crippled pet under Symbiotic Bond being tended: the renderer's
drop and dust cues on the flank and behind the feet, the collar at the
neck, the tend along the spine. The tend and the ridge stack on the
Ranger (chest under shoulders) and are told apart by the hand point and
the teeth.

## Floors

Row 8. The study floor and the Training Ground, the darkest: the tawny
bands and the ridge are bright on both and read first by their lit
edges and the hand point; the dark outline under each keeps them off
the pet's dull fur. The Isle's wet sand and the Frozen's snow: the tawny
holds by saturation and its dark outline, as boards M to O's did; the
rouse is the one mark that lies on the floor and the only one at risk
on snow, and its dark outer ring (2.6 u under the 1.4 u tawny) is what
reads there, the flecks outlined for the same reason. The Heavenly
marble, the brightest: every mark is darker than marble and reads by
its body first, outline second; the gold hairline is the lowest-contrast
line on cream and is never the only read. Map look rule kept: every
ground mark is lit on top (the rouse's lit upper arc) and reads on every
floor (`docs/art/visual-style.md`).

## Reduced motion

Row 9's last panel. Every beat is its end state, held for its length
and gone: the tend is the whole band with the hand at its leading end
and all its ticks, no travel; the cast is the three ticks at 1.5 u from
the hand; the rouse is the ring at r+7 with its flecks out, no fling;
the ridge stands with its teeth up, no rise, no lean. Nothing moves and
nothing is lost: the read is the shape and its place.

## For the renderer

Hooks per skill id, from what `signatureStrikeOf`
(`combat-feedback.ts:321`) already builds. No wire field, no game-core
change.

- **Whose body, what radius.** `ImpactHit` (`skill-signatures.ts:295`)
  carries `at`, `tall` and `facing`: no radius and no id, and with no
  area `ImpactFrame.radius` is `ACTOR_RADIUS` (`arena-scene.ts:5486`),
  not the pet's. So a hit is the Ranger's when its `at` equals
  `ImpactFrame.casterFeet`, the read `endSplash` already uses
  (`fire-statuses.ts:524`), and is drawn at `ACTOR_RADIUS` (14). Every
  other hit of these skills is a pet, drawn at
  `CREATURE_DRAWN_RADIUS.beast` (10) as a constant. Never from `tall`: a
  knocked-down player is low too.
- **`ranger.charm-animal`**: nothing. Leave it unsigned.
- **`ranger.comfort-animal`**: `cast`: the ticks gathering at the hand
  from `casterBounds` and the facing, over the activation. `impact`,
  keyed by `hits[0]`: `healed`: the tend along the pet's spine at
  `hits[0].at`, head to tail from the pet's facing, 400 ms from
  `ImpactFrame.age`; `raised`: the rouse at `hits[0].at`, 500 ms, at
  `CREATURE_DRAWN_RADIUS.beast`. Never both.
- **`ranger.revive-animal`**: `cast` as above. `impact`: for every hit
  with `raised`, the rouse at that hit's `at`; nothing for the caster,
  nothing when `hits` is empty.
- **`ranger.companionship`**: `cast` as above. `impact`: for the one hit
  with `healed`, the tend on that hit's body: across the chest along the
  facing at `ACTOR_RADIUS` when its `at` is `casterFeet`, along the
  spine at `CREATURE_DRAWN_RADIUS.beast` otherwise. Nothing when no hit
  is `healed`.
- **`ranger.rampage-as-one`**: `onBody`: the hackles on the body at
  `OnBodyFrame.at`, at the frame's `radius` (the pet's 10 or a body's
  14), the teeth rising over the first 300 ms, leaning back from
  `moving`, the elite hairline. The pet's ridge runs along `facing` on
  the drawn back, its height from the figure's own slices (3.6 u up the
  screen on board O's figure). A player's ridge runs across the screen
  at the shoulders, 1.7 r up the screen from `at` (the garments'
  `shoulderY`), following `tall` when knocked down; its lean is against
  the screen-x of `moving` (#5683). No `impact`: the land is the ridge's
  first 300 ms.
- **`ranger.heal-as-one`**: `cast` as above. `impact`, keyed per hit:
  every `healed` hit gets the tend on its own body (two when both
  landed), with the elite hairline; a `raised` hit gets the rouse with
  the gold arc, each at the radius the `casterFeet` read gives. Both
  well: `hits` is empty and nothing plays.
- **`ranger.feral-aggression`**: `onBody`: board O's crossed rakes at
  `facing`, at the pet's radius, with no band. **Blocked on #5666** (§
  Gaps, named): until `companion-gains-status` is walked, `onBodyOf`
  returns nothing for `feral-aggression` and the pet's hit is not
  `marked`. No `impact`.
- **Timing**: the tend 400 ms then a fade to 1.6 s; the rouse 500 ms
  then the same fade; the cast the activation; the onBody looks fade in
  and out over 300 ms with their status, as the existing looks do.
- **Bounds**: `casterBounds` (#5403) for the cast only, which is at the
  caster's hand; every landing is at a hit's `at` and every worn mark at
  a body's.
- **Nothing reaches r+8 but the Ranger's ridge, upward**: the tend's
  band crosses the chest 4.9 u up
  with its ticks to 9.6 u on a 14 u body (r+8 = 22) and sits on the
  pet's spine with its ticks to 8.5 u over the feet on a 10 u pet (r+8
  = 18); its ends overhang the rim by 2 u sideways, under r+8 by 6. The
  cast's farthest tick is 19.2 u ahead of the Ranger's centre, 2.5 u up.
  The rouse is capped at r+7, flat, 2 u below the feet. The pet's
  hackles end 0.85 r behind the centre and the teeth stand 2.2 u up off
  a ridge inside r. The Ranger's ridge runs 0.55 r either side of the
  axis at the shoulder line, 1.7 r = 23.8 u up from the feet, and its
  teeth top out near 26 u: past r+8 = 22 up the screen, the one mark on
  this board that does, but under the head's crown and the bar line, and
  inside r+8 sideways. The rakes end at r+6.8.

### Gaps, named

- **Feral Aggression's status on the pet (`feral-aggression`)**:
  `ownStatusesOf` (`skill-signatures.ts:841`) walks `apply-status`,
  `maintain-status` and `caster-gains-status` (`:852-854`) and skips
  `companion-gains-status`, so `ON_BODY_SKILL` (`:876`) never maps the
  pet's status to the skill, `onBodyOf` (`:888`) returns nothing for it,
  and the cast's pet hit is not `marked` (`combat-feedback.ts:407-409`).
  **#5666 is the developer card** and covers both Strike as One's
  `strike-as-one-pet` (`ranger.ts:4976`) and Feral Aggression's
  `feral-aggression` (`:6397`): it adds the kind to the walk, with
  tests in `skill-signatures.test.ts`, lane `area:render-3`, ready after
  #5609. Run as One and Rampage as One are unaffected (one id on both
  bodies).
- **A heal's source**: the `heal` event (`effects.ts:130`) carries
  `targetId` and `amount` and no skill id; the frame knows the skill
  from the message it rides in, which is enough for every look here.
  Not a gap.
- **"Nothing happened"**: Companionship at equal Health and Heal as One
  with both bodies well leave a `skill-used` with no landing. No field
  says why; none is wanted, the art shows only what landed. Not a gap.
- **Revive Animal's area**: no radius on the wire and none needed. Not
  a gap.

### Slice cut

- **P1, the heals and the raises (four skills)**: Comfort Animal, Revive
  Animal, Companionship, Heal as One: one `cast` and one `impact` per
  skill id, the cast, the tend and the rouse, with the elite hairline on
  Heal as One's. Everything it keys on (`healed`, `raised`, per hit;
  `casterFeet` for whose body; the pet's radius a constant) is on
  `ImpactFrame` today. No developer card ahead of it.
- **P2, the as One pair (two skills)**: Rampage as One and Feral
  Aggression: one `onBody` per skill id, the hackles on both bodies and
  the rakes on the pet. **After #5666**, which Feral Aggression needs
  for any `onBody` at all; Rampage as One alone could go today, and the
  cut keeps the pair together so the pet's two worn marks land in one
  review.
- **Charm Animal**: no slice.

## Out of scope

Boards A to O and their slices (issues 5464, 5472, 5474, 5488, 5491,
5499, 5500, 5506, 5508, 5516, 5517, 5519, 5532, 5533, 5542, 5557, 5558,
5560, 5567, 5568, 5574, 5576, 5582, 5583, 5584, 5606, 5607, 5609, 5622,
5623, 5624, 5631, 5632, 5634, 5642, 5643, 5656, 5657, 5668, 5669), and
board O's developer card #5666, which this study cites and does not
design. Also out: any runtime code, wire field, game-core or server
change; the pet's figure, poses and arrival; the party window and its
icons; the renderer's heal and raise floats and bars; the condition
cues; the death pose; sound.
