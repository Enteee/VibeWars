# Steel echoes study: Leadership board E, the chants and the echoes

Part of epic #5273, the Paragon slice. Board E is the first Leadership
board: the three Leadership chants (Anthem of Flame, Defensive Anthem,
Anthem of Fury) and the six echoes (Aggressive Refrain, Blazing Finale,
Burning Refrain, Enduring Harmony, Hasty Refrain, Soldier's Fury). It sits
on board D (`5273-steel-chants-study.md`), which reserved for it the pair,
the held word and the double spine, and on C's shouts under that. Row 0 is
what this board adds to the Steel family language of the Paragon; rows 1
to 3 are the chants (slice 1), rows 4 to 9 the echoes (slice 2), then the
floors, the reads apart, and the stack with reduced motion.

![Board E](5273-steel-echoes-study.png)

Built by `scripts/assets/5273-steel-echoes-study.mjs` from
`scripts/assets/steel-echo-vocab.mjs`, which stacks on
`steel-chant-vocab.mjs` and `steel-command-vocab.mjs` and copies nothing.
1076 px wide, 1.95 MB.

## Family language

**The one idea: a chant is two words, near and far, and an echo is the far
word that stays.** D's pair goes out as near and far; an echo keeps the far
one on the body after the singing. Leadership's own word is the leader's
spearhead on the plate.

1. **The crest** (worn, the three chants): Leadership's shape on D's plate,
   where Command cuts its strike. The Paragon's spearhead, a filled iron
   diamond over the double spine, the one filled glyph among L's and C's
   strokes. Bare for Anthem of Fury, hot-tipped for Anthem of Flame, set
   between two iron posts (a wall) for Defensive Anthem. One glyph, three
   states; the status icon names the chant.
2. **The echo arc** (worn, the six echoes): D's far word, worn. The same
   short gold-spined steel arc, held astern on the spear side at r+4.8,
   2.2 rad off the facing, the mirror of the refrain's edge. Closed for a
   gift on an ally; cut open through the steel for a rhythm on the singer
   (Aggressive Refrain, Soldier's Fury), whose gold runs on across the
   cut: faster, and exposed. Enduring Harmony's is half again as long.
   Burning Refrain carries one ember at its leading tip, Blazing Finale one
   at each end.
3. **The pulse** (a renewal): D's bright run, along the arc instead of the
   edge, 300 ms, each time a chant or shout ending on the bearer renews the
   echo. The arc never flares for anything else.
4. **The ember** (the fire beat): the one Fire bit allowed on a Steel board.
   A small hot dot on the ground just below a burned foe's feet: 22 u
   straight down the screen from the body's centre, the body's 14 u radius
   plus 8 u, clear of the body and of its rings so the hot core shows. The
   lib's §1 fire pair, 300 ms, growing from 2.6 u to 4.2 u as it goes out.
   Set by Blazing Finale on every adjacent foe and by Burning Refrain on the
   one hit. Never a Fire impact, never on the singer; the flames on the body
   are the renderer's Burning cue.
5. **The states**: Soldier's Fury's arc is dim at half while no chant or
   shout is on the bearer and lit along its spine while one is. Hasty
   Refrain's outer edge lights spark-white while the body moves, Make
   Haste!'s rule.

The three elites, Defensive Anthem, Anthem of Fury and Soldier's Fury, add
C's hairline on the held word, the pair, the plate's inner edge or outside
the arc. No new hex is mixed. Cost, cast length and amounts size nothing.

## Beside boards

- **Paragon D, the chants**: the held word, the pair, the double spine and
  the break, unchanged. One plate a body, shared by four boards now.
- **Paragon C, the shouts**: the bark, the call, the plate, the hairline
  and the gold, unchanged. Can't Touch This! is the model for a word that
  reaches nobody else: no bark, the mark alone. The two self echoes take
  it.
- **Paragon A, the spears**: the gold's one place. Aggressive Refrain and
  Soldier's Fury change the swing's pace; A's swing is the swing, and E
  marks the body, not the weapon.
- **Ranger O, the bonds** and **Ranger E, the preparations**: an ally
  wearing a gift, with a holder to point at; a self-buff that changes every
  attack, made ready in the bow hand. The echo arc points at nobody and
  holds nothing: it is a word kept.
- **Warrior J, the blocks**: Defensive Anthem blocks half of everything
  without being a stance. The block is the renderer's float and sound; the
  plate neither flares nor changes, so it is told from J's guards, which do.
- **The Fire family** (epic table): embers rising is its word for what a
  fire leaves. E takes one ember, on the ground, for one beat. Licks,
  bursts, pools and scorch stay the Elementalist's.

## The nine

Numbers at rank 12, from `packages/game-core/src/skills/catalog/paragon.ts`
and `skills/statuses/paragon.ts` on `origin/main` `71611fcc4c`
(2026-12-24).

| row | skill                   | type, target              | cost, cast, recharge | what the board draws                                                                                 |
| --- | ----------------------- | ------------------------- | -------------------- | ---------------------------------------------------------------------------------------------------- |
| 1   | Anthem of Flame         | chant, earshot            | 5e, 1 s, 10 s        | the sung word, the pair, the hot-tipped crest; D's break on the spend, the Burning cue on the foe    |
| 2   | Defensive Anthem, elite | chant, earshot            | 15e, 2 s, 15 s       | the 2 s sung word, the walled crest; a block is the renderer's float; the break on the bearer's hit  |
| 3   | Anthem of Fury, elite   | chant, earshot            | 5e, 1 s, 10 s        | the bare crest; the break on the spend, from a message under the chant's id; adrenaline is unseen    |
| 4   | Aggressive Refrain      | echo, self                | 15e, 1 s, 20 s       | one held arc, no bark, the open arc astern; the pulse on a renewal; the fade                         |
| 5   | Blazing Finale          | echo, one ally, no spirit | 5e, 1 s, 8 s         | the call, the closed arc with two embers; the ember at every adjacent foe's feet when a word ends    |
| 6   | Burning Refrain         | echo, one ally, no spirit | 10e, 1 s, 10 s       | the call, the closed arc with one ember; the ember at the foe's feet on a hit, if it had more Health |
| 7   | Enduring Harmony        | echo, one ally, no spirit | 5e, 1 s, 10 s        | the call, the long arc; nothing ever happens on it; the fade                                         |
| 8   | Hasty Refrain           | echo, one ally, a spirit  | 5e, 1 s, 10 s        | the call, the closed arc; the outer edge lit while moving; the pulse on a renewal                    |
| 9   | Soldier's Fury, elite   | echo, self                | 5e, 1 s, 5 s         | one held arc with the hairline, the open arc dim; lit along the spine while a chant or shout is worn |

Durations: Anthem of Flame 10 s and Burning 4 s; Defensive Anthem 8.8 s;
Anthem of Fury 10 s and 4.4 adrenaline; Aggressive Refrain 21 s;
Blazing Finale 30 s and Burning 4 s; Burning Refrain 20 s and Burning 3 s;
Enduring Harmony 30 s and 1.5 times; Hasty Refrain 17.6 s; Soldier's Fury
30 s. None of them is drawn.

## Decisions on the open points

1. **Leadership's shape: the spearhead, filled.** Not one of
   `COMMAND_GLYPH`'s four, which are Command's, and not a fifth stroke
   shape: every one of L's and C's shapes is an open iron stroke, so a
   filled diamond is the one new silhouette left that reads apart at the
   plate's size. It is the Paragon's spear, A's javelin head where the gold
   runs. The three read apart by what is done to the head: nothing, a hot
   tip, two posts. Fire, fury and guard are not three glyphs but one in
   three states, which is what three chants of one attribute should be.
   Defensive Anthem against L's guard plates: a solid head between posts
   against an open bracket.
2. **The echo's mark: one mark, two cuts.** The echo arc serves all six.
   The self pair against the gifts is the one distinction that matters at
   a glance (whose buff is this, and who paid armor for it), so it is cut
   into the steel: open for a rhythm, closed for a gift. Inside the two,
   the kinds are told by what sits on the arc (an ember, two embers,
   nothing, a longer arc) and by what the arc does (lit while moving, dim
   and lit by state). Not two marks: a second mark would need a third
   place on the rim, and the body has none left that stays clear of the
   bar at every facing.
3. **The finale: embers at the foes, nothing on the bearer.** The fire beat
   is one ember on the ground just below each burned foe's feet, 22 u under
   the body's centre where it clears the body and the rings, 300 ms, under
   the operator's bar for a real beat but inside Steel: a dot, not a lick.
   The message carries the foes and the Paragon who cast the finale, not the
   bearer (gap 3), so the beat is drawn where the message says the fire is;
   because the foes are adjacent, the embers ring the bearer anyway. The arc
   does not flash: nothing on the wire names it, and a client guess from the
   bearer's `worn` changing would be the timing heuristic the card forbids.
   With no adjacent foe no message is sent and nothing is drawn. The call on
   a finale's or a refrain's landing is the cast's alone: the fire comes
   back as a message under the same skill id, so both impact arts take 1C3's
   cast test (§ For the renderer).
4. **The spends: three, all with an event.** Anthem of Flame's rider and
   Defensive Anthem's end both ride the ally's own attack message, so D's
   break plays off `spentByAttack` as it is. Anthem of Fury's spend is a
   message of its own under the chant's id, Guidance's path in D, so its
   break keys on `firedAs`, and its pair needs the cast test. The
   renderer's part is named in § For the renderer; no client timing guess
   anywhere.
5. **The two rhythms: the open arc, and a state for Soldier's Fury.** The
   cut through the steel with the gold running on is "faster, exposed" in
   two colours and no new shape; it is on the arc, so it is told from
   Ranger E's preparations in the bow hand and from Warrior stances on the
   band. Soldier's Fury is lit only while the snapshot shows a chant or
   shout on the bearer, which the client can tell from the status id's
   category; dim at half otherwise, as J dims Soldier's Defense. Always-on
   would say the fury works when it does not.
6. **Reads apart and the stack: three places, one owner each.** A Paragon
   wearing an anthem, a Command shout, Bladeturn Refrain and Aggressive
   Refrain shows one plate in front (the first id sorted over the
   Warrior's, C's, D's and E's words), one edge astern on the shield side,
   one arc astern on the spear side. One arc a body, the first echo id
   sorted, as the plate. Reserved for Motivation (G, H): D's bare plate for
   its chants and the bare arc for its echoes; the crest, the open cut and
   the embers are Leadership's.
7. **Floors and reduced motion: as D, plus the ember.** The ember is the
   brightest thing on the ground for its 300 ms on grass and in the hall,
   and holds on cream and sand by its hot core. Reduced motion holds the
   word, the pair and the arc still as D does, and holds the ember at its
   first size for its 300 ms.

## Reads apart

- **The crest from C's strike and D's anthem** (row 11, panel 1): at
  1 px/unit all three are a dark fleck on a warm gold line; the crest's
  three states are under a pixel there, and the icon names the chant. At
  the close-up the solid head reads against the sawtooth at once.
- **The three crests from each other**: by the hot tip and the posts, at
  the close-up; on the field by the icon and by what follows (a burning
  foe, a block float, nothing).
- **The arc from the edge** (row 11, panels 1 and 2): an arc concentric
  with the rim on the spear side against a blade leaning off it on the
  shield side. Worn together they are on opposite sides.
- **The arc from J's guard**: one arc off the rim against three marks on
  the band that flare. The arc never flares; it pulses on a renewal only.
- **The open arc from the closed**: the cut is 0.2 rad of missing steel
  with the gold across it, a visible gap at 2 px/unit and a thinning at
  1 px/unit. The icon tells the rest.
- **The ember from the Elementalist's fire** (row 11, panel 3): a dot on
  the ground for 300 ms against pools, licks and bursts. From the Burning
  cue: the cue is flames on the body for the burn's length; the ember is
  where it was lit.
- **Against a Monk's party enchantment**: iron and steel round a thin gold
  line, against light with no outline, as D.

## The stack

- **Three words and three echoes on one body** (row 12, panel 1): Anthem of
  Fury's plate over Anthem of Guidance, Go for the Eyes! and Watch
  Yourself!; Aggressive Refrain's arc over Hasty Refrain and Soldier's Fury;
  the edge in its place. The stitches and the pennant keep theirs.
- **Anthem of Fury over Guidance**: both spend from a message under their
  own id; the plate passes from one to the other and breaks twice, D's open
  point 2, unchanged.
- **A team of eight** (row 12, panel 2): one ring, one pair, eight
  chevrons, eight plates, two arcs, one edge. Nothing on E is per hit: the
  pair is painted once, and the embers only when a fire is set.
- **Eight facings** (row 12, panel 3): the plate in L's free run past the
  front, the edge and the arc astern on their sides, both slid off the top
  so the health bar stays clear. They never meet.
- **Two finales, one foe**: a foe adjacent to two bearers when a word ends
  on both gets two messages and two embers in one place. It was lit twice.

## Floors

Row 10. The ember is the new risk: orange on heavenly ground's cream and
near in hue to wet sand. Its two-step glow and hot core keep it a thing on
the ground on both; it is never drawn at less than 2.6 u. The arcs read by
their iron outline, as the edge does, and the far bark keeps D's 0.6 floor.
Under A's `MAX_SHOUT_MARKS` nothing changes: E adds no per-hit mark.

## Reduced motion

Row 12, panel 4. The held word stands at full size through the cast; the
pair is held at half earshot on the still ring, 0.5 s; a renewal lights the
whole arc, still, 300 ms; the ember stands at its first size, still,
300 ms; a break is the plain fade. Hasty Refrain's moving edge and
Soldier's Fury's lit state are states, not motion, and stay.

## For the renderer

Checked against `origin/main` `71611fcc4c` on 2026-12-24. 1C3 (#5892) and
D's slices were not yet merged; what E takes from them is named.

- **The cast** is D's `SkillSignature.cast`: a `CastArt` painted in
  `paintGround` from `CastFrame.feet`, `facing` and `beat.progress` while
  `beat.phase` is `casting`, nothing on `stopped` or `released`. The three
  chants are sung (two arcs); the six echoes hold one arc, as Bladeturn
  Refrain does.
- **A chant's landing** is one `CombatMessage`: `cause: "skill"`, the
  chant's `skillId`, `area`, and a `status-applied` for each ally in
  earshot, the singer included. The pair is painted once at
  `ImpactFrame.shoutedFrom`.
- **A gift's landing**: the same without `area`, one `status-applied` on
  the named ally; C's call runs from `shoutedFrom` to the `targeted` hit.
  **A self echo's landing** (Aggressive Refrain, Soldier's Fury): one
  `status-applied` on the caster and nothing else; no impact art is
  registered, as Can't Touch This! has none, and the arc appears through
  `onBody`.
- **The plate** is `onBody`, keyed on `worn`, through `RALLY`
  (`steel-shouts.ts:97`), which grows by the three chant ids in sorted
  place: one owner across the Warrior's, C's, D's and E's words. The crest
  is drawn in place of C's `kind` shape; `elite` adds the hairline.
- **The arc** is `onBody` on each of the six echo ids, with an owner test
  of its own over the six, sorted. Its place is `facing` plus 2.2 rad at
  `radius` + 4.8, slid 0.6 rad clear of screen-up. `hitBounds` reaches past
  the rim, as the edge's does. `renewedAt` runs the pulse, `moving` lights
  Hasty Refrain's edge, `worn` sets Soldier's Fury's state: lit when any
  worn id's `getStatusDefinition(id).category` is `chant` or `shout`
  (`ui/effect-marks.ts:27` does the same lookup), dim otherwise.
- **Gap 1, the spends: an event each, of two kinds.** Never a client
  timing guess.
  - **Anthem of Flame**: `useNextAttackSkill` (`skills/weapon-attack.ts`,
    the push at `:1326-1336`, the strike at `:1785`) puts the anthem's
    `status-expired` into the ally's attack skill's own message, and the
    Burning `status-applied` with it (`:1776`). A bow sends the
    `status-expired` at the release (`match/simulation.ts:8984`) and the
    Burning in the shot's message (`:9533-9551`), both under the attack
    skill's id. `spentBy` is the ally's attack skill, so C's
    `spentByAttack` holds.
  - **Defensive Anthem**: `endsWhenBearerHitsWithAttackSkill` is served by
    `bearerHit` (`weapon-attack.ts:1255-1257`, through
    `status.ts:5005-5016`), which pushes the `status-expired` into the
    attack's own events. The same `spentByAttack`. A block ends nothing and
    sends the renderer's `attack-blocked`; the plate ignores it.
  - **Anthem of Fury**: `nextSkill`, not `nextSkillRule`, so
    `#useNextSkill` (`simulation.ts:6670-6701`, from `:6430`) logs a
    message of its own: `cause: "skill"`, `skillId:
"paragon.anthem-of-fury"`, `sourceId` the ally, with an
    `adrenaline-gained` and the `status-expired`. The wire drops every
    `adrenaline-gained` (`game-session/src/wire.ts:481-483`), so the
    client gets the `status-expired` alone: `spentBy` is the chant's id,
    1C3's `firedAs`. The spend's message runs the chant's impact again, so
    the pair takes 1C3's cast test: paint only when `casterApplied` holds
    `anthem-of-fury`, which every real cast has.
- **Gap 2, the renewal: no event, and no gap.** `#renew`
  (`skills/status.ts:4232-4248`) resets the time and emits nothing; the
  snapshot's end jumps and `OnBodyFrame.renewedAt`
  (`status-renewals.ts:13,44-50`, `RENEWED_BY` 1 s) carries it. Aggressive
  Refrain, Burning Refrain and Hasty Refrain renew. Blazing Finale,
  Enduring Harmony and Soldier's Fury have no `renewsOn` and never pulse,
  except on a recast, which also moves the end.
- **Gap 3, the finale: an event, at the foes.** The trigger
  (`skills/triggers.ts:310-322`) is logged by `#logFired`
  (`simulation.ts:7102-7114`): `cause: "skill"`, `skillId:
"paragon.blazing-finale"`, `sourceId` the Paragon who cast the finale
  (`triggers.ts:681-688`), no `area` (`triggers.ts:708`), one
  `status-applied` Burning per adjacent foe, no damage event. Impact art is
  found by that `skillId` (`combat-feedback.ts:345-346`), and each Burning
  `status-applied` is a hit with `burned` set (`:428-430`). The ember is
  painted 22 units straight down the screen from each hit's `at`:
  `ACTOR_RADIUS` 14 plus 8, clear of the body and its rings. `ImpactHit`
  carries no body radius, only `tall`, so the offset is a constant from
  `at`, never from `tall`; and never at `casterFeet`, which is the Paragon's
  and may be across the field. The fire message runs the echo's impact art
  again, so the call takes 1C3's cast test: `commandCall("blazing-finale")`
  only when a hit is `targeted` or `casterApplied` holds `blazing-finale` (a
  self-cast), which only the cast has. The ember only on hits with `burned`.
  A fire message has neither tell and draws embers alone. A message with no
  events is not sent (`wire.ts:494`): no adjacent foe, nothing drawn.
- **Burning Refrain's fire**: not in the attack's message. `#logFired` gives
  it a message under `paragon.burning-refrain` with the ally as `sourceId`
  (`weapon-attack.ts:1047`) and one Burning `status-applied` on the foe,
  after the blow's own message. The impact art is the same ember at the same
  offset from the hit's `at`, under the same cast test:
  `commandCall("burning-refrain")` on the cast's message only, the ember
  only on a hit with `burned`. `attackSkillsOnly` is false, so a plain swing
  fires it too.
- **Enduring Harmony** has `chantShoutDurationMultiplier` and nothing
  else; its status icon's timer is the only tell of the longer word, and no
  tell is added.
- **The Burning cue** on the foe, the block float, the speed and the icons
  (`status-icons.ts:245-255` for the echoes) stay the renderer's.

No wire, game-core or frame field is added.

### Gaps, named

None is filled here.

- **The arc does not flash when a finale fires**: the message names the
  foes and the caster, not the bearer. A join from the bearer's `worn`
  losing a chant or shout would name it, and is the heuristic the card
  rules out. The embers ring the bearer because the foes do.
- **A spirit wearing Hasty Refrain** has a facing in the snapshot like any
  body; the arc takes it. Nothing is special-cased.
- **+33% adrenaline, -20 armor, 25% and 33% faster, 50% longer, 50%
  block**: inside the swing, the damage or the timer, no field.
- **Which foe had more Health**: the server's test; the refrain's arc
  cannot say which foes qualify.

### Slice cut

Two slices, lane `area:render-5`, after 1D2, one after the other:

- **1E1, the chants (3)**, rows 1 to 3. The crest on D's plate, the three
  ids in `RALLY`, Anthem of Fury's `firedAs` and cast test. Nothing else is
  new: the held word, the pair, the double spine and the break are D's.
- **1E2, the echoes (6)**, rows 4 to 9. The echo arc and its owner test, the
  pulse on `renewedAt`, the open cut, the embers on the arc, the two impact
  arts (Blazing Finale, Burning Refrain): the call under 1C3's cast test (a
  `targeted` hit, or the echo's status in `casterApplied`), the ember 22
  units below each hit with `burned`, Hasty Refrain's `moving` edge,
  Soldier's Fury's state from `worn`.

## Open points

1. **The crest at 2.6x is small**: the plate is C's plate, and the head
   fills what the sawtooth filled. If the posts are lost in the browser at
   the close-up zoom, widen them to 1.8 u apart; the head does not grow.
2. **The ember on wet sand** is the nearest hue on the board (row 10,
   panel 2). It holds by its core; if it does not in play, darken the glow
   step to the lib's `dangerDeep`, not the core.
3. **Two embers in one place** when a foe was lit by two finales at once.
   If it reads as a stutter, the second ember may be skipped when one is
   already alive at that foe within 100 ms.
4. **The dim arc at half** for Soldier's Fury in the hall. If it vanishes
   there, raise the floor to 0.6; it never goes to 1 unlit.

## Out of scope

Any `.ts` under `apps/web/src/render`; board F (#5922), Motivation (G, H),
Command (C, D); catalogue or status changes; a wire field. Player docs:
none, an art study.
