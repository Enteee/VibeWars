# Steel spears study: Spear Mastery board A, the wounds

Study for #5273's Paragon slice, board A: the seven Spear Mastery attacks
whose only rider is Bleeding, Crippled or Deep Wound. It is the first
Paragon board, so it sets the Paragon's family language inside the Steel
family and the plan for boards B to I. It is a study: a doc, a board and
the script that regenerates both; nothing here is in the game yet
(`apps/web/src/render/signatures/paragon.ts` is an empty table).

- Board: `5273-steel-spears-study.png` (1076 x 4362, 1311 KB), drawn by
  `scripts/assets/5273-steel-spears-study.mjs` at 2 px/unit (bodies
  28 px), with game-zoom panels at 1 px/unit.
- Kit: `scripts/assets/steel-spear-vocab.mjs`, stacked on the Warrior's
  kit through `steel-sweep-vocab.mjs` (A's star, hand and chest; D's
  opener palette, drop and dust; E's crit and bar line). It imports
  Ranger A's `steel-arrow-vocab.mjs` and Assassin A's
  `steel-dagger-vocab.mjs` only on the board, to show the spear apart.
  It adds only what a thrown spear needs and changes nothing it borrows.
- Skills: `packages/game-core/src/skills/catalog/paragon.ts`, line
  numbers from `origin/main` `2a7ac5345f`, verified at `0433a167ac`.

The epic's Steel line is "white steel, motion blur, each profession's
accent (paragon gold …)". Board A takes the words literally: the steel
is A's; the blur is the smear; the gold is the figure's own accent, on
the spear's head and its trail in the air, and nowhere else.

## Family language

A spear lands once, hard, at range. The Warrior's blow is one frame on
the line of the swing and the Ranger's shot is the edge stretched over
the distance; the Paragon's throw is **the weight sent over it**. The
family's job is that **a spear wound reads as a spear's**, apart from an
axe's (Warrior D), a sword's (H), a dagger's (Assassin A) and an arrow's
(Ranger A), at game zoom and from real events. Four beats:

- **The release** is the renderer's. The throw pose (`weapon-pose.ts`,
  motion `thrown`) fades the held spear while it is away and slides it
  back in halfway through recovery. No cast art of ours paints for the
  wind-up (§ Decisions, 1), as Ranger A and Assassin A chose.
- **The flight.** The renderer's sprite is a bare steel head, 11 px,
  with a soft ground line under it (`public/icons/projectile/spear.svg`,
  `projectiles.ts:196`, `arena-scene.ts:6110`); it has no shaft. Ours
  draws **the javelin** behind it: 30 u of shaft in the figure's own wood
  `#5a3a22`, a cream line `#f1e6cc` along its lit side, a bronze binding
  `#9c6a30` at the neck and a bronze butt. Under it **the smear**: Ranger
  A's streak made heavier and shorter, 30 u (38 u times the spear's
  700 u/s over the longbow's 880, `equipment/weapons.ts`) and 4.4 u wide
  at the head against the arrow's 3.2, lit along its spine for the first
  two thirds, an iron hairline under it so pale floors keep it. The
  head's spine and the smear's spine are **the Paragon gold**, `#f0c850`.
  The smear is cut where it would enter a body's bar band.
- **The land.** The renderer's gold star where the head meets the body,
  kept as every Steel board keeps it. Ours is **the bite**: two heavy
  chips thrown back along the flight (iron over steel, 8.5 u, not A's
  four lit sparks), a 2 u iron dot at the entry, and **the standing
  spear**: the shaft out of the entry along the flight, 22 u of it
  showing, 2.4 u thick, no vanes, bronze at the butt, the head inside
  the body. It stands 0.35 s, shorter than Ranger A's half-second shaft,
  then B's 300 ms fade. The standing spear is walked back from the entry
  in 1 u steps and stops 1 u under any body's r+8 line in that body's
  column; when less than 10 u would show, it is cut and the bite alone
  draws (§ Floors).
- **The payoff.** Three wounds, each a handover of 400 ms in the cue's
  own colours, then the renderer's cue alone. **The tear** for Bleeding
  (Barbed Spear): the entry drawn out to a 6 u slit along the flight,
  iron-dark with a wound-red core, then the renderer's drop. **The low
  land** for Crippled (Maiming Spear): the bite 8 u down, on the legs,
  the standing spear through the shin, then the renderer's dust behind
  moving feet. **The spear opener** for Deep Wound (the other five): D's
  opener's stain `#7a1018`, core `#c4242f` and lit lips, turned across
  the flight so the standing spear goes through its middle, a 10 u gape
  at the entry with three dark drops falling from its lower lip. A spear
  punches in where an axe cuts along; the colours are one Deep Wound
  across Steel, the shape is the weapon's. **E's crit mark** on Vicious
  Attack's `critical`.
- **The elite hairline.** Cruel Spear, the board's one elite, runs A's
  `#d4a72c` along the smear's top edge and the standing shaft's top, as
  Ranger A's elites take it on the smear. Never on the spine, which stays
  the Paragon's.

**The gold holds one place.** The figure already wears `#f0c850` on
every trim, and the board's three other golds, the star `#ffd23d`, the
hairline `#d4a72c` and Smiting's `#e8c060`, all sit within a few degrees
of the same hue. Hue cannot hold them apart, so place and shape do: the
Paragon gold is a line down the head and down the smear's spine, in the
air, moving; the star is a star on a body; the hairline is an edge;
Smiting's is a shaft's step on a ground symbol. At the land the head is
in the body and the flight has faded 0.12 s later, so no gold of ours is
ever on a body, never a star, a rim or a fill. Proposed hex: none new;
it is `PARAGON_TONES.accent`.

**No amount drives a look.** One tear per hit, one opener per hit, the
same size for 5 s or 17 s; the +42, +21 and +17 are folded into the one
damage packet and the float carries them. **Nothing of ours loops**: the
handover is 400 ms, the standing spear 0.35 s; a Deep Wound a spear put
on looks, after that, like one an axe put on.

**Which skill is the read.** Five of the seven end in `applied` holding
`deep-wound` under five server tests (not moving, below half, more
Health, Cracked Armor, a critical), and four of those tests are on no
frame field. The board draws one spear opener for all five and lets the
bar name the skill; Vicious Attack's `critical` is the one test on the
frame, and E's flash is drawn for it. At game zoom the per-skill read is
at body scale: the tear's slit, the low land's stub in the legs, the
opener's red bar across the stub, the flash. The bar names the skill.

## Beside boards A to P

What the earlier boards fixed and this one keeps: A's star at every
land, A's `hand` for the throw hand (the renderer's spear is in the
right hand, `held.ts`), A's chest point for the entry, D's opener
palette, drop and dust, E's crit flash and its bar line, Ranger A's
smear and its rule that the streak is as long as the shot is fast, the
Steel palette `STEEL` from `steel-study-vocab.mjs`, the bar-band rule
(#5652's `overBand`, `steel-vocab.ts:253`: everything over a body's
r+8 line within its column, r+8 either side, open upward), and the
struck rule (`steel-blows.ts:206`: a hit with a `damage` count above 0
or a knockdown).

What it adds: the javelin's shaft, the heavier smear with a gold spine,
the bite's two chips, the standing spear and its clamp, the tear, the
low land and the spear opener. Nothing it borrows changes.

## The seven

Rows 1 to 7 of the board. For each: the land, the other case, the stack
or the read apart, and game zoom.

1. **Barbed Spear** (`paragon.barbed-spear`, `:111`; 2 adrenaline).
   Bleeding 17 s. `impact`: for the struck hit, the bite with **the
   tear** when `applied` holds `bleeding`; the plain bite otherwise. The
   handover: 400 ms of the tear, then the renderer's Bleeding drop
   (`body-conditions.ts:197`) is the whole read. Beside Ranger A's cut
   (three drops off a vaned shaft) and Assassin A's notch (a rim cut
   with nothing left in it): the tear is a slit along a heavy standing
   shaft (row 1, panel 3).
2. **Maiming Spear** (`paragon.maiming-spear`, `:161`; 5 energy, 5 s).
   Crippled 17 s if the foe is Bleeding. `impact`: for the struck hit,
   **the low land** when `applied` holds `crippled`, the dust being the
   renderer's (`:599`, drawn only while the body moves); the plain bite
   at the chest otherwise. The Bleeding is never read from the snapshot:
   `crippled` in `applied` is true exactly when the server found it. The
   stack with Barbed Spear is two messages and two complete looks
   (§ The stack).
3. **Cruel Spear** (`paragon.cruel-spear`, `:53`, elite; 6 adrenaline).
   +42 and Deep Wound 17 s if the foe is not moving. `impact`: the bite
   with the hairline on the shaft, and **the spear opener** when
   `applied` holds `deep-wound`; `projectile`: the javelin and the smear
   with the hairline on the smear's top edge. "Not moving" is the
   server's `target-not-moving` and is never read from the snapshot; the
   +42 is in the one damage packet.
4. **Merciless Spear** (`paragon.merciless-spear`, `:217`; 6 adrenaline).
   Deep Wound 17 s if the foe is below half Health. `impact`: the bite,
   and the spear opener on `applied`. The 50% is the server's
   `target-health-below`; the foe's bar is the only tell on screen and it
   is the renderer's. Beside D's axe opener: across the flight with the
   shaft through it, against along the chop with nothing in it (row 4,
   panel 3).
5. **Slayer's Spear** (`paragon.slayers-spear`, `:2079`; 10 energy, 4 s).
   +21 and Deep Wound 17 s if the foe has more Health than the Paragon.
   `impact`: the bite, and the spear opener on `applied`. The comparison
   is the server's `target-more-health`. Row 5, panel 3 puts the spear's
   flight over the longbow's: 30 u against 38, 4.4 u against 3.2, a gold
   spine against a white one, a wood shaft against vanes.
6. **Chest Thumper** (`paragon.chest-thumper`, `:2183`; 5 energy, 5 s).
   Deep Wound 17 s if the foe has Cracked Armor. `impact`: the bite, and
   the spear opener on `applied`. The pale flecks are the renderer's
   Cracked Armor cue, already on the body; the status is read only
   through the consequence. Row 6, panels 3 and 4 are the blocked and
   the missed throw: nothing of ours at the land, the sprite and its
   smear stop and fade (§ For the renderer).
7. **Vicious Attack** (`paragon.vicious-attack`, `:1979`; 5 energy, 8 s).
   +17 and Deep Wound 13 s on a critical hit (`onCritical`). `impact`:
   the bite; E's crit flash at the entry on `critical`; the spear opener
   on `applied` holding `deep-wound`. The `onCritical` effects land in
   the same message as the `critical` damage event (§ For the renderer),
   so the flash and the opener are one look from one frame.

## Decisions on the open points

1. **The paragon gold: as recommended, the figure's own accent.** On the
   head's spine and the smear's spine only, in the air; never on a body,
   never a star, a rim or a fill. Hue cannot separate it from the star,
   the hairline or Smiting's gold (all about 45°), so the separation is
   by place and shape, drawn in row 8 beside all three and on all four
   floors in row 9. Proposed hex: none new, `PARAGON_TONES.accent`
   `#f0c850`. The alternative, a deeper or redder gold, was weighed and
   dropped: anything apart from the figure's gold stops reading as the
   Paragon's, and a new metal in Steel is a fourth gold to hold apart.
2. **The standing spear: yes, shorter-lived and heavier, with a clamp.**
   22 u showing, 2.4 u thick, 0.35 s against Ranger A's 18 u, 1.6 u and
   0.5 s. It holds r+8 by being walked back in 1 u steps and stopped 1 u
   under any body's line in that body's column; under 10 u it is cut and
   the bite alone draws. Over 360 facings at 77 u it shows whole on
   190, shortened on 54 and cut on
   116; at 40 u whole on 152, shortened on
   38, cut on 170 (§ Floors). The hard facing,
   the Paragon due north (#5549), is row 7, panel 3: the shaft would rise
   back up into the foe's band and is cut.
3. **Five Deep Wounds: one spear opener, E's flash on Vicious.** Four of
   the five tests are on no frame field, so no honest look can tell
   Cruel's opener from Merciless's. The bar names the skill. Vicious
   Attack's `critical` is on the frame and gets E's flash; Cruel Spear's
   elite hairline is the skill's, on the shaft and the smear. The study
   does not promise the hairline apart from a plain stub at 1 px/u
   (§ Open points).
4. **Barbed then Maiming: never joined.** Two landing messages, two
   complete looks: the tear on the first, the low land on the second,
   each on its own 0.35 s clock. No line, fade or timing points from one
   to the other; the renderer's drop and dust both run (row 2, panel 3).
5. **The board plan: confirmed as proposed**, § The Paragon board plan.
   Nothing moves into A.
6. **The smear in a band: cut, not shortened.** The smear rides the
   renderer's sprite and cannot be moved; where it would enter a body's
   bar band it is clipped at the line (row 7, panel 3). The sprite
   itself is the renderer's and keeps flying.
7. **Cut, with no tell:** the release (no cast art), the adrenaline and
   energy costs, the recharges, every amount, and the five server tests
   as such. Each is named in § Gaps.

## Reads apart

- **A spear's Bleeding against an arrow's and a dagger's** (row 1,
  panel 3): the tear is a 6 u slit along a 22 u, 2.4 u standing shaft;
  Ranger A's cut is three drops off an 18 u vaned shaft; Assassin A's
  notch is a rim cut with nothing left in it. At 1 px/u (panel 4) the
  slit is 6 px dark against a 2 px dot, under a stub.
- **The spear opener against D's axe opener** (row 4, panel 3): across
  the flight with the shaft through it, 10 u; along the chop with
  nothing in it, 13 u. Same stain, core and lips: one Deep Wound across
  Steel. At 1 px/u a red bar across a stub against a red slash alone.
- **The flight against the arrow's** (row 5, panels 3 and 4): 30 u
  smear, 4.4 u wide, gold spine, a 30 u wood shaft and no vanes, against
  38 u, 3.2 u, a white spine and green vanes. Speed is real, 700 against
  880 u/s. The renderer's bare head alone is what a plain throw shows.
- **The standing spear against the arrow's shaft** (row 8, panels 3 and
  4): 22 u against 18, 2.4 u against 1.6, a bronze butt against vanes.
  The dagger leaves nothing in the body. The three lands are told apart
  by what stays: thick stub, vaned stub, nothing.
- **The gold against the star, the hairline and Smiting's** (row 8,
  panels 1 and 2): one hue, four places. Ours is a line down a moving
  head and its streak; the star a star on a body; the hairline an edge;
  Smiting's a ground symbol's step. Where they meet, Cruel Spear's land,
  the flight has already faded.
- **Not Air's bolt, not the Necromancer's.** The smear is straight,
  tapered and steel with a gold spine, never jagged and never violet; the
  wound colours are Steel's stain and core.

## The stack

- **Barbed then Maiming on one foe** (row 2, panel 3): two messages, two
  looks, the first fading on its own clock as the second lands low.
  Nothing joins them.
- **Maiming on a sound foe** (row 2, panel 2): `applied` empty, the plain
  bite at the chest, the float and the bar carry the miss of the rider.
- **Cruel on a still and a moving foe** (row 3, panels 1 and 2): the
  opener and the hairline, or the hairline alone. The motion lines are
  the study's stand-in for the body's slide.
- **A blocked or missed throw** (row 6, panels 3 and 4): no hit, nothing
  of ours; the word is the renderer's; the sprite and its smear stop and
  fade in 0.12 s. A dodged throw flies to its aim point.
- **A critical Vicious Attack** (row 7, panel 1): E's flash and the
  opener from one message.
- **An elite landing beside an ally's bar** (row 3, panel 4): every r+8
  dashed, the standing spear stopped 1 u under the ally's line.
- **The Paragon due north** (row 7, panel 3): the smear clipped at the
  foe's line, the shaft cut, the bite alone.
- **Several Paragons, several foes**: per message and per hit, never per
  foe. Two spears in one foe are two standing spears at two angles, each
  with its own clock.

## Floors

Row 9 puts the flight and the land with the opener on the palest and
darkest shipped floors (`steel-study-vocab.mjs`: heavenly `#e8dfc8`,
wet sand `#878472`, Training Ground `#353926`, the hall `#3a3834`).

- **Heavenly ground, the pale risk.** The gold spine sits inside the
  steel smear with the iron hairline under it; the head keeps its iron
  outline; the shaft is dark wood on cream. The opener's stain is the
  darkest thing on the panel. All read.
- **Wet sand.** The wood is three steps darker than the sand, the bronze
  two; the gold is a step lighter and holds by the smear's steel either
  side of it.
- **Training Ground.** Steel's risk floor for iron: the shaft and the
  chips carry by the cream line and the steel; the standing spear is the
  biggest dark mark on the body and reads first.
- **The hall.** The wood is within two steps of the floor and would
  vanish; the cream line along the shaft's top and the bronze butt hold
  it. The gold reads brightest here.

**The band rule.** Every body's r+8 line (`at.y - tall - 8`, where the
health bar sits) and its column r+8 either side is a band nothing of
ours enters. The smear is clipped at any band. The standing spear is
walked back from the entry in 1 u steps and stops 1 u under the first
line it would cross, and is cut under 10 u. The chips reach 8.5 u from
the entry on the caster's side and never leave the rim's neighbourhood;
the opener's gape is 10 u across the entry and its drops fall down the
screen; the tear is 6 u along the flight at the entry; the crit flash is
at the entry. Measured over 360 facings with the pair alone: at 77 u the
spear shows whole on 190 facings, shortened on
54 and cut on 116, first whole 33°
off due north; at 40 u whole on 152, shortened on
38, cut on 170, first whole 52°.
The cut facings are the Paragon due north of the foe and a little either
side, where the entry sits at the foe's top rim and the shaft would
rise. Neighbours add their own bands and the renderer tests the bodies
the frame has.

## Reduced motion

One frame held 300 ms, no travel of ours, no shake (row 10). The
javelin and the smear are drawn as a still around the sprite wherever
the renderer puts it; the sprite's travel is the renderer's and keeps
its own rule. The bite is held at full reach: chips out, the entry, the
standing spear at full length, no settling. The tear and the opener are
stills of their marks for 300 ms, then the renderer's drop, dust and
stain are the read, under their own reduced-motion rules. The crit
flash is at full size at once.

## For the renderer

Checked against `origin/main` `0433a167ac` on 2026-12-22:
`packages/game-core/src/match/simulation.ts`,
`packages/game-core/src/skills/effects.ts`, `status.ts`,
`packages/game-session/src/match-host.ts`, `wire.ts`,
`apps/web/src/render/projectiles.ts`, `arena-scene.ts`,
`combat-feedback.ts`, `skill-signatures.ts`, `steel-blows.ts` and
`steel-vocab.ts`.

- **A spear attack is a weapon shot, confirmed.** The attack resolves
  into the spear's own projectile at 700 u/s over 325 u
  (`equipment/weapons.ts:311`, `SPEAR_RANGE`). The landing is
  `#landBlow` (`simulation.ts:10240`) and `#logShot`, which logs the
  cause skill under its id with the `damage` and `status-applied`
  events, so the landing entry's impact has `applied` and `critical` as
  any strike does. The events themselves carry no skill id; the log
  entry does, and `signatureStrikeOf` (`combat-feedback.ts`) builds the
  `ImpactFrame` from it. The `projectile` hook keys on the sprite's own
  `attackSkillId`.
- **`attackSkillId` reaches `ProjectileFrame`, confirmed.** Set at
  `match-host.ts:1648` when the hit is an attack, carried at
  `wire.ts:850` and `p2p.ts:792`, read at `projectiles.ts:104` and
  `arena-scene.ts:5982` as `signatureOf(shot.attackSkillId)?.projectile`.
  The offline path does the same (`training/local-connection.ts:316`).
  The flight beat needs no new field: this is what Ranger A asked for
  and it is on main.
- **A re-applied Deep Wound still lists `deep-wound` in `applied`,
  confirmed.** `statuses.apply` returns `false` for a refresh
  (`status.ts:3763`), `applyStatus` returns 0, not undefined
  (`effects.ts:1435`), and `landStatus` skips the event only for an
  invulnerable or immune target (`:1650-1659`). So a second Cruel Spear
  on a foe already deep-wounded draws the opener again, correctly: the
  server applied it. The Deep Wound's health loss happens only the first
  time, and nothing of ours reads it.
- **`onCritical` lands in the same message as `critical`, confirmed.**
  On a crit the `onCritical` effects run right after the skill's own
  effects in the same landing (`simulation.ts:10358-10360`), pushing
  plain `status-applied` events into the batch that holds the `damage`
  event with `critical: true`. Vicious Attack's flash and opener are one
  frame.
- **The renderer's spear sprite** is the head only: an 11 px diamond,
  light grey fading to dark with a 2 px near-black outline
  (`public/icons/projectile/spear.svg`), head `along: 8, radius: 4`
  (`projectiles.ts:196`), and a ground line `LINE_SHADOW` 10 px either
  way, 2 px, black at 0.35 (`:229`, `arena-scene.ts:6110-6115`). The
  javelin's shaft is drawn behind this head; the study's plain throw
  (row 0, panel 3) is the sprite alone.
- **No hit on a blocked, missed, dodged or obstructed throw.**
  `attack-blocked` and `attack-missed` reach the client as a float and a
  sound; `signatureStrikeOf` sets `blocked` only on a body that already
  has a hit and never makes one (`combat-feedback.ts:488-495`, #5499).
  The sprite stops at the foe and fades in 0.12 s and the `projectile`
  art goes with it. Nothing of ours at the land.
- **The struck rule**: `hit.damage > 0 || hit.knocked`
  (`steel-blows.ts:206`), where `damage` counts damage events. A spear
  that landed for 0 after armour still counts one event and is struck;
  the bite draws. A spear with no damage event (an immune target) is not
  struck and draws nothing.
- **The five tests are not on the frame.** `target-not-moving`,
  `target-health-below`, `target-more-health` and `target-has-status`
  (`bleeding`, `cracked-armor`) are resolved in `effects.ts` on the
  server and their only trace is `applied`. No look reads the snapshot
  for a position, a Health, a comparison or a status. Vicious Attack's
  test is `critical` on the hit.
- **Hooks per skill id**, from what `signatureStrikeOf` already builds.
  No wire field, no game-core change. Nothing here draws at the hand, so
  no `casterBounds`; every bite sets its bounds round the hit, the
  standing spear included (22 u back along the flight plus the chips).
  - `paragon.barbed-spear`: `projectile` (the javelin and the smear round
    the sprite, clipped at bands); `impact`: for the struck hit, the bite
    with the tear when `applied` holds `bleeding`, plain otherwise.
  - `paragon.maiming-spear`: `projectile`; `impact`: the low land when
    `applied` holds `crippled`, the plain bite otherwise.
  - `paragon.cruel-spear`: `projectile` with the hairline; `impact`: the
    bite with the hairline on the shaft, the spear opener on `applied`
    holding `deep-wound`.
  - `paragon.merciless-spear`, `paragon.slayers-spear`,
    `paragon.chest-thumper`: `projectile`; `impact`: the bite, the spear
    opener on `applied` holding `deep-wound`.
  - `paragon.vicious-attack`: `projectile`; `impact`: the bite, E's crit
    flash at the entry on `critical`, the spear opener on `applied`
    holding `deep-wound`.
- **Timing**: the javelin and the smear live with the sprite; the bite
  0.35 s from `ImpactFrame.age`, then the 300 ms fade; the tear, the low
  land's placement and the opener 400 ms, then the renderer's cues.
- **The band**: the standing spear's clamp and the smear's clip against
  every body on the frame (`hits` and `casterFeet`; a neighbour that was
  not hit is not on an impact frame, and the renderer tests the bodies it
  has).

### Gaps, named

Each needs data the client lacks. None is added; each is cut or is a
developer's card.

- **Moving, below half, more Health, Cracked Armor, Bleeding**: the five
  riders' tests. Read only through `applied`. Never from the snapshot, and
  no flag is added to the wire.
- **Which of the four conditional Deep Wounds landed**: only the bar and
  the log know. One opener for all; cut as a look.
- **The amounts**: 17 s, 13 s, +42, +21, +17, 50%. The floats carry the
  damage; nothing of ours is sized by any of them.
- **Adrenaline**: no event. Barbed, Cruel and Merciless cost it; nothing
  draws for it.
- **The release**: a cast with the skill's id is on the frame
  (`castingSkillId`) but `castGlow` stays silent for attack skills and
  the scene stops before the signature cast. The renderer's call; cut
  here, as Ranger A and Assassin A cut it.
- **A spear's flight when the sprite has no `attackSkillId`**: a plain
  auto-attack. Nothing of ours, correctly: the family's tell is the
  skill's.

### Slice cut

- **Slice 1A, the wounds** (rows 1 to 7): one `projectile` and one
  `impact` per skill id, in a new `steel-spears.ts`: the javelin, the
  smear and its clip, the bite, the standing spear and its clamp, the
  tear, the low land, the spear opener, E's flash, the elite hairline.
  Everything it keys on (`attackSkillId`, `damage`, `critical`,
  `applied`, `casterFeet`, `at`, `tall`) is on `ProjectileFrame` and
  `ImpactFrame` today. One slice of seven, lane `area:render-2`.

## The Paragon board plan

Confirmed as the issue proposed, by `attributeId`, then `type` and
effect kinds; 84 = 7 + 12 + 13 + 6 + 9 + 13 + 11 + 9 + 4. Nothing moves
into A.

- **Spear Mastery (19)**: **A, the wounds (7)**, this board; **B, the
  throws and their riders (12)**: every other Spear Mastery attack (Wild
  Throw, Stunning Strike, Harrier's Toss, Spear of Lightning, Blazing
  Spear, Mighty Throw, Unblockable Throw, Wearying Spear, Disrupting
  Throw, Swift Javelin, Spear of Redemption, Holy Spear).
- **Command (19)**: **C, the shouts (13)**, every Command `shout`; **D,
  the chants and the refrain (6)**.
- **Leadership (22)**: **E, the chants and echoes (9)**; **F, the rest
  (13)**: signets, skills, shouts and Spear Swipe.
- **Motivation (20)**: **G, the chants (11)**; **H, the echoes, shouts,
  signet and skills (9)**.
- **No attribute (4)**: **I**.

What later boards take from A: the javelin, the smear and the bite for
every spear attack (B, and F's Spear Swipe as a melee exception that
takes the bite with no flight); the gold's one place; the standing
spear's clamp. B adds the riders' payoffs on A's bite (Lightning's and
Blazing's element colours on the head, Stunning's daze, Disrupting's
parry, the two unblockables with no tell). **The chants, echoes and
shouts stay in Steel** beside Warrior L's shouts, as recommended: the
Paragon's voice is a battle voice, and Warrior L's rally plate and
moving edge give C to H their family; the Paragon gold marks them as
the Paragon's. Smiting's holy gold is not theirs.

## Open points

1. **The hairline at 1 px/u.** Cruel Spear's elite hairline on a 2.4 u
   stub is a 1 px warm line beside a 1 px cream one; the study does not
   promise it apart from a plain stub at game zoom (row 7, panel 4). The
   developer confirms in the browser; if it does not read, the elite's
   read is the hairline on the smear in flight, which is 30 u long.
2. **The gold's hue.** Held as the figure's `#f0c850`; if the developer
   finds the spine lost against the star at the land in the browser, the
   spine can be widened to 1.6 u before any new hex is mixed.
3. **The standing spear's life.** 0.35 s was chosen as shorter than the
   arrow's 0.5 s because the spear is heavier and should not hang; the
   developer may lengthen it to 0.5 s if the bite reads as a flicker in
   play. The clamp does not depend on it.

## Out of scope

- Boards B to I and their slices. The plan above is confirmed, not
  drawn.
- The renderer's own pieces: the Paragon figure, the throw pose and the
  spear's return, the head sprite and its ground line, the orange skill
  arc, the gold star, the crit tint and slide, the condition cues, the
  floats and the combat-log readout.
- Any game-core or wire change: a moving, Health, comparison or status
  flag on any event, `ImpactHit` or `ImpactFrame`.
- The Dervish, the last Steel profession; elite cinematics (#5274);
  sound.
