# Holy: Healing Prayers shared heals and resurrections: signature study (Monk slice 3, board C)

The third Monk slice of the signature skill visuals
([#5273](https://github.com/Enteee/VibeWars/issues/5273),
[ADR-0070](../adr/0070-signature-skill-visuals.md)), board C of three: the
twelve Healing Prayers skills that heal more than one body, or none of the
living. Board A is the [direct heals](5273-holy-healing-study.md) and set
the pour, the bloom, the settle and the pool; board B the
[worn enchantments](5273-holy-worn-study.md) and set the lamp and the
answer. This board has the three ring heals (Heal Area, Healing Ring,
Karei's Healing Circle), the two party heals (Heal Party, Light of
Deliverance), Healing Burst and Healing Ribbon, Infuse Health, Signet of
Rejuvenation and the three resurrections (Restore Life, Resurrection
Chant, Renew Life). Row 0 is what it adds to the Holy language. Each
skill then has a row of four beats: the cast or the hand, the land, the
settle, and the case or the miss that tells the skill apart. Then the
floors, the reads-apart panels with a 4v4 at game zoom, and the stack
with reduced motion and no caster in view. This closes Healing Prayers;
Protection Prayers and Divine Favor are later slices.

![Holy party study](5273-holy-party-study.png)

`node scripts/assets/5273-holy-party-study.mjs` regenerates the board
(1076 by 5460, 2.36 MiB). 1.4 px per unit, bodies of radius 14
(`ACTOR_RADIUS`), Monk left in the friend blue ring. The renderer's bands
are drawn in: brass ring at r+2.5..r+4, health bar at r+8..r+12, cast bar
at r+15..r+19, the gold elite edge at r+5. A corpse is the renderer's
fallen ellipse in corpse grey with its team ring dimmed. The shapes are
in `holy-party-vocab.mjs` on top of `holy-worn-vocab.mjs`,
`holy-mend-vocab.mjs`, `holy-status-vocab.mjs` and
`holy-study-vocab.mjs`. Every number is the catalog's
(`packages/game-core/src/skills/catalog/monk.ts`) at rank 12, not the
wiki's.

## Family language, continued

A direct heal is a **pour** from the sky onto one chest. A shared heal
has one pour, or none, and its light **runs**. Soft is help, edged is
harm, as on boards A and B: nothing on this board has an edge, a ray or
a ring with a line to it.

- **The spill** (row 0, first panel). The heal's light running out along
  the floor from the healed body's feet to the skill's reach: 40 u
  (adjacent) for the ring heals, 81 u (nearby) for the Ribbon, 350 u
  (earshot) for Healing Burst's and Renew Life's splash. An 8 u soft
  band with a white core line and a faint sheet of light left inside it,
  0.6 s to run out and 0.4 s to fade. Every body it crosses **blooms**:
  the bloom sized as board B's answer, 4 u and a unit per 18 health
  (38 is 6.1, 57 is 7.2, 82 is 8.6, 115 is 10.4, 150 is 12.3), capped at
  the ladder's top, 14 u, with the settle and a small pool but no pour
  of its own: nothing came from the sky onto that body. Beside it the
  Smiting burst from the statuses board, an edged ring with rays on the
  foes, for contrast: help runs, harm strikes.
- **The rain** (second panel). A party heal has no place to run to, so
  every party member is poured on at once, each with its own pour,
  bloom, settle and pool, sized by the ladder as a direct heal is. Four
  pours at the same instant is what no single heal does. Light of
  Deliverance's rain comes from one **source**, a bright point 46 u over
  the Monk's head, **fanned** in tapered bands to each chest.
- **The infuse and the hollow** (third panel). Infuse Health has no sky:
  the Monk's own light runs as a band from the Monk's chest straight
  across to the ally's, the ladder's width, and leaves the **hollow**
  where it left: the banked hand's dark disc and thin gold rim, at the
  Monk's heart instead of the hand, dimming over a second while the
  Monk's bar sits halved beside it.
- **The vigil and the rise** (fourth panel). A resurrection is the long
  cast first: motes falling onto the corpse and a pool gathering under
  it for the whole 4 or 6 s, from the sky or from the Monk's palm. Then
  the land: a 14 u soft white column with a taller core stands on the
  corpse, the grey ellipse fades as the upright body appears inside it,
  the biggest bloom on the board (11 u) opens on its chest, the settle
  runs the whole body and a 12 u wave leaves the feet. Nothing blue is
  drawn for the energy; it is the bar's.
- **The sign** (row 9). A signet costs no energy, so the hand gathers no
  glow: it draws a soft 4 u circle in the air over the weapon hand
  instead, closed when the cast bar fills. The one new cast mark on the
  board.

## The twelve

Numbers are the catalog's at rank 12; times are the captions'.

1. **Heal Area**. 10 energy, 1 s, 5 s recharge; adjacent, everyone,
   the Monk too, 150. The ladder's top pour on the Monk's own chest and
   the spill to 40 u; every body inside blooms 12.3 u. The case: the
   catalog's `affects: "all"` means an adjacent foe is healed and blooms
   like an ally, red ring and all.
2. **Healing Ring**. 5 energy, 1 s, 10 s; adjacent, everyone but the
   Monk, 150. The light comes down as a hollow **tube**: two thin
   columns at 22 u either side of the Monk and a ground ring between
   them, nothing on the Monk in the eye; the spill runs from the ring.
   The miss: a Ring round nobody is the tube and the wave over an empty
   floor, no bloom anywhere.
3. **Karei's Healing Circle**. 10 energy, 1 s, 5 s; adjacent, everyone,
   the Monk too, 150: the same numbers as Heal Area. The **circle** is
   drawn during the cast, a soft line running clockwise at 40 u with a
   bright head, closed when the bar fills; then the pour and the spill
   inside it. The one ring heal with its reach on the floor, because the
   name says so; the case shows an ally at 37 u blooming and one at 44 u
   not.
4. **Heal Party**. 15 energy, 1 s, 10 s; the whole party, 66. The rain:
   a 7 u pour (66 is under the ladder's 70) on every party member at
   once, the Monk included, the foe between them dark, no spill. The
   miss, one of them: a member at full health takes board A's faint pour
   (7 u at a third of its light, no bloom, no motes, no pool).
5. **Light of Deliverance** (elite). 5 energy, 1 s, 8 s; the whole
   party, 57; the Monk's Smiting Prayers are disabled for 20 s. The
   source gathers over the Monk's head during the cast, the fan runs to
   every party member's chest at the land and each blooms 7.2 u, no
   pools because nothing poured straight down. The price is board A's
   banked hand with Light of Deliverance's own 20 s.
6. **Healing Burst** (elite). 5 energy, 0.75 s, 6 s; one ally 100, then
   every other party member in earshot for the Divine Favor bonus,
   round(16 × rank / 5) (`primary-attributes.ts`): 0 at rank 0, 38 at
   12, 38 here; Smiting disabled 20 s. The 9.6 u pour on the ally, and
   from the ally's feet the one wave on the board that runs to 350 u and
   leaves the view; every other party member it crosses blooms 6.1 u,
   the Monk's own included, the foes it crosses get nothing. The target
   is not in the splash (`effects.ts`, no centre): they get the 100 and
   their own bonus once, and no second bloom. The fourth panel is the
   reach at 0.35 px/u, a whole party inside the wave. The splash is
   `hits: "party"`; the wave does not care and runs through everyone.
7. **Healing Ribbon**. 10 energy, 1 s, 5 s; one other ally 92, and up
   to two allies within 81 u of them for 82 (`maxTargets: 2`). The
   8.9 u pour on the target, and from the target's chest two
   **ribbons**, soft 4.5 u bands with a white core lifting 14 u through
   an arc to two allies' chests, a bright head on each while they run;
   the tied allies bloom 8.6 u with no pour and no pool. Not from the
   Monk: the heal is shared from the one who got it. A third nearby ally
   stays dark. The ribbon is cloth where Healing Light's return and the
   Seed's sharing are motes on a line.
8. **Infuse Health**. 10 energy, 0.25 s, no recharge; the Monk loses
   half their current health and the ally is healed 129% of it. Almost
   no cast to draw. The infuse: a 14 u band (the ladder's top, the
   amount is in the hundreds) from the Monk's chest across to the
   ally's, its head running the gap in 0.3 s, the hollow opening at the
   Monk's heart and the Monk's bar cut in half behind it; the ally
   wears the 14 u bloom with the settle and a pool. The miss: on a full
   ally the Monk still pays, the hollow and the halved bar show, the
   band runs faint and finds nothing to fill. An invulnerable Monk pays
   nothing and the ally still heals: no hollow, the bar stays, the band
   and the bloom play as on the land.
9. **Signet of Rejuvenation**. No energy, 1 s, 8 s; one ally 63, and 63
   more if they are casting or attacking. The sign over the hand instead
   of the gathering glow, then the ladder's bottom pour, 7 u, and from
   there Orison's shape. The case: the second heal event makes 126
   together, the **second breath**, a taller white core inside an 11.9 u
   pour and an 8 u bloom, one size up.
10. **Restore Life**. 10 energy, 4 s, 8 s, touch; the ally stands up
    where they fell with 56% health and 80% energy. The hand: board A's
    touch, undoubled, where the palm meets the corpse, and the vigil's
    motes falling from the palm, the pool gathering for four seconds.
    The land: the rise, the palm's light going out. The fourth panel is
    the vigil at 3.8 s, the one slow mark in Healing Prayers: anyone
    watching the corpse saw it coming.
11. **Resurrection Chant**. 10 energy, 6 s, 15 s, half spell range
    (210 u); the ally stands with the Monk's current health and 29%
    energy. The chant is Word of Healing's two arcs from the Monk's
    mouth repeating through the cast, and over the corpse the strikes
    board's sky mark, a bright point 40 u up, with the vigil's motes
    falling from it. The land: a 10 u pour from the sky point onto the
    corpse and the rise inside it, the one resurrection with a pour. The
    risen bar is the Monk's bar; the case shows a Monk at 12% raising an
    ally at 12%.
12. **Renew Life**. 15 energy, 4 s, 5 s, touch; the ally stands with 50%
    health and 17% energy, and every ally in earshot is healed 115
    (`includesCentre`, so the risen ally takes it too). Up to the land
    it is Restore Life's picture; at the land the floor answers, the
    spill running from the corpse's feet to 350 u with every ally it
    crosses blooming 10.4 u, the Monk among them, the foes dark. No
    banked hand: Renew Life costs energy, not skills. The fourth panel is
    the reach at 0.35 px/u: Healing Burst's picture with a rising body at
    its centre instead of a pour, and `hits: "allies"`, not party, so a
    spirit would bloom too.

## Reads apart

Row 14, first panel, the three ring heals at game zoom: Heal Area is a
pour on the Monk and the wave, Healing Ring a tube round a dark Monk,
Karei's the pour, the wave and the drawn line. Three ground marks, three
reads, with the same 40 u and the same 150. Second panel, the band
against the thread: Infuse Health's 14 u band from the Monk's chest and
Healing Light's three energy motes running back to the Monk's hand; a
band is life given, motes on a line are something returning. Third
panel, the 4v4 at game zoom: a Heal Party lands and four thin pours fall
on four friends at once, the foes dark; at 14 px bodies the four
together are the read, no one pour is. Fourth panel: the rain's straight
parallel pours from nowhere against the fan's bands from one point over
the elite Monk.

## The stack

Row 15, first panel, at 2.4x: a Vigorous Spirit wearer crossed by a Heal
Area. The lamp sits heart-side, the shared bloom on the chest's centre,
the brass ring and upkeep mote outside both, and the bloom's halo (1.4
times its 12.3 u) stops inside r+6. A shared bloom never moves a worn
mark: the lamp, the hands and the cradle keep their places.

## Floors

Row 13: the kit (a Heal Area spilling over two allies, the Monk with the
hollow infusing a third, a body rising) on the heavenly ground, snow,
wet sand and Training Ground grass. On the three pale floors the spill's
halo goes to the floor's value and only its white core line carries; the
blooms' hearts, the column's core and the hollow's dark disc read on
every floor, and on the heavenly ground the hollow is the strongest mark.
On the grass everything reads; the hollow is the one mark weaker there,
and it has the halved bar beside it.

## Reduced motion

Row 15, second panel: a Heal Area held. The wave stands at its full
40 u, the pour and the blooms at full size, the motes where they are;
nothing runs, grows or fades. The vigil shows its pool and its motes
still; the rise shows the body upright in the column at once. The
picture says what happened; the motion was only how.

## For the renderer

- A shared heal is one `ImpactFrame` with one `ImpactHit` per body
  healed (`combat-feedback.ts`, a hit per body with `healed`), keyed on
  the skill id. The spill is drawn from the frame's `at` (the first
  hit's feet) to the catalog's radius, which the slice hard-codes per
  id (40, 81, 350); a shared bloom is painted at each hit's `at`. A body
  at full health sends no heal event and is no hit, so it neither blooms
  nor stops the wave: the wave is the skill's reach, the blooms are what
  it did.
- The bloom's size is the ladder's input, board A's `healedFor` per
  hit, or the catalog's number per id until that field exists. The
  `removed` count the Holy boards ask for is not needed here: nothing
  on this board strips.
- Heal Area's and Karei's `at` is the Monk's own feet when the Monk was
  healed; a Monk at full health is no hit and `at` is the first adjacent
  body, from which the wave runs. Accepted: the wave is centred a body
  off in that case, and the 40 u still says adjacent. Healing Ring never
  hits the Monk, so its tube is drawn at `caster`, not `at`, and plays
  nothing when `caster` is `undefined`.
- Karei's circle, the sign, the source and the vigil are `cast` art: the
  circle and the sign grow with the cast's progress and close as it
  ends; the vigil's pool and mote count grow with it. The cast art has
  no target position, so the vigil is drawn at the cast's target when the
  `CastArt` frame carries one, and at the Monk's hand reach otherwise;
  if the frame has no target, the slice adds it.
- The rain is each hit's own pour, bloom and pool at its `at`, sized by
  the ladder, nothing between them. The fan is drawn from `casterFeet`
  (the source 46 u up) to each hit; with no caster in view the fan plays
  as the rain.
- The infuse is drawn from `caster` to the hit; the hollow is Infuse
  Health's own `impact` art at `caster` for a fixed 1 s, played with
  the hit. The Monk's loss is a `sacrifice` event on the caster
  (`effects.ts`), not `health-loss`; `signatureStrikeOf` makes no hit
  from it, nor from `skill-used`. On a full ally `applyHeal` emits no
  heal, so the frame has no hits and the miss plays nothing today: no
  faint band, no hollow, the renderer's number alone. The miss wants
  the caster's sacrifice read into the frame, a render-only caster-side
  amount on `ImpactFrame`, the same field the Dark boards ask for Rend's
  price; with it the hollow and the faint band play from `caster` to
  the cast's target. An invulnerable Monk has no sacrifice and the hit
  plays as a land.
- The banked hand is Light of Deliverance's and Healing Burst's `impact`
  at `caster` for their flat 20 s, board A's mark with these ids'
  seconds.
- A resurrection is the `resurrected` event (`effects.ts`: `targetId`,
  `healthFraction`, `energyFraction`) on the log entry under the skill's
  id and caster, classed `help` by `body-impacts.ts`. `signatureStrikeOf`
  has no branch for it, so today the frame has no hit at the corpse and
  the rise plays nothing. Needed: a hit per `resurrected` `targetId`
  at the corpse's position, `healed` false, marked as a raise. The rise
  is then the skill's `impact` at that hit's `at` and replaces the respawn
  column `arena-scene.ts` plays today on the dead-to-alive flip for
  these three ids; the shrine raise keeps the respawn art. The bars are
  the renderer's, the art reads neither fraction. Renew Life's splash
  hits are in the same entry and play the spill from the corpse.
- The ribbon runs from the target hit's `at` to each other hit's `at`;
  with one hit there is no ribbon. The second breath is Signet of
  Rejuvenation's second heal event on the one hit: `ImpactHit.healed` is
  a boolean on main, so it waits on the count board A proposes for Word
  of Healing's bonus, and until then the sign plays one breath.
- The pour, the band, the fan, the ribbon, the column and the motes are
  `paintAir`; the spill, the ring, the circle, the vigil's pool and the
  pools `paintGround`. Nothing worn past r+6; bounds reach 72 u above
  the chest for the column and 350 u along the floor for the earshot
  wave, clipped by the camera as every area is.

## Out of scope

Protection Prayers and Divine Favor, the renderer's green heal number,
the respawn column and the shrine raise, the corpse itself, the
`healedFor` field, energy restored, mechanics and sound.
