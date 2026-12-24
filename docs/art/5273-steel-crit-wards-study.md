# Steel crit wards study: Critical Strikes board E, the crit enchantments, the hex and the stance

Part of epic #5273, Assassin slice, board E (#5936). The fifth Assassin
board: the six enchantments, the stance and the hex she wears while her
daggers work, nine skills, and the last of Critical Strikes (D's eight plus
these nine). It stacks on board D (`5273-steel-crits-study.md`, #5918): D's
run-through, palm and worn eye are taken unchanged and nothing of them is
redrawn. The board is `5273-steel-crit-wards-study.png` (1076 px wide, 1631
KB), built by `scripts/assets/5273-steel-crit-wards-study.mjs` with no
arguments; the vocabulary is `scripts/assets/steel-crit-ward-vocab.mjs`,
which stacks on `steel-crit-vocab.mjs` and through it on the whole dagger
kit.

Three things the card assumed turned out otherwise on `origin/main`
`e6dca2ff7f`, and the board follows the code: Sharpen Daggers' Bleeding
arrives in a message of its own under the ward's id, so it can be signed (§
For the renderer); Critical Defenses' refresh has no event but moves the
client's `renewedAt`; and the renderer has a `guardBeat` on the worn frame
that a block can key on.

![Board E](5273-steel-crit-wards-study.png)

## Family language

Row 0. One shape for the board, seven kinds on it, two beats, and one mark
on a foe.

1. **The hone**, the worn mark: A's edge laid 7.5 u along her rim, 1.3 u
   wide, with the critical's charcoal under it (D's run-through colour
   `#24262e`, 2.6 u wide, pushed half a unit outward so it shows past the
   edge). It sits at r+4.6, past the renderer's enchantment ring, 0.45 rad
   to the right of her bottom: the near mirror of Critical Eye's place 0.65
   rad to the left, pulled a little nearer the bottom so the off-hand dagger
   at rest, which hangs at her lower right when she faces right, crosses it
   less often. It is screen-fixed and never turns with facing, so an impact
   under a ward's id can find it from her feet alone. A worn Critical
   Strikes language in two halves: the eye on the left says she watches for
   the opening, the edge on the right says the blade is kept keen.
2. **The kinds.** What a ward does is told on the stroke, never by a second
   shape, and eight ids share seven kinds, the motion stroke serving two:
   the plain edge (+crit, Way of the Master); the edge with a grey
   motion stroke inside it and the elite's hairline (Way of the Assassin:
   faster and sharper); twin edges 1.5 u apart (Locust's Fury, the double
   strike); the edge with a bead of wound red at its leading end (Sharpen
   Daggers); the edge turned out across the rim, from r+1.4 to r+8.9
   (Critical Defenses, the block); the dark stroke, charcoal with an iron
   line and the hairline as its only light (Dark Apostasy); the edge with a
   nick across its middle (Assassin's Remedy, the cleanse); the motion
   stroke alone (Deadly Haste). An elite ward carries A's gold hairline,
   0.35 u, along the stroke's outer side.
3. **The flare**: the hone lit, 300 ms. The edge goes to A's spark, swells
   0.4 u and back, over a soft glow of the same line. It plays on every
   message a ward fires under its own id and, for Critical Defenses, on a
   block. Nothing lands on the foe from E.
4. **The pulse**: the Paragon chants' renewal run
   (`5273-steel-chants-study.md`), a bright 2.6 u segment running the
   stroke's length in 300 ms. One use on this board: Critical Defenses'
   refresh, keyed on `renewedAt`.
5. **The seep**, Seeping Wound's mark on the foe: the hone's charcoal alone,
   no edge, with the elite's hairline, on the foe's lower right rim in the
   same place she wears her own hone; the renderer's hex halo stays over the
   bar. While the foe holds any condition, a bead of wound red (1.3 u) sits
   at the seep's leading end: the picture says whether the hex bites.
6. **The end**: the plain fade, 300 ms, as A and D. No throw and no spend:
   nothing on this board is paid by a swing.
7. **Up to three hones** sit side by side, 0.5 rad apart up the right side,
   in sorted id order; a fourth is not drawn. Marks slide as a group and
   keep their shape.

## Beside boards

- **D, the crits** (`5273-steel-crits-study.md`): the run-through on the
  foe's far side is a dagger attack's critical and stays theirs; E draws no
  critical of its own (decision 2). The lower left of her rim is Critical
  Eye's; E takes the lower right. The crit flash D calls "E's" is the
  shipped `critFlash` (`steel-daggers.ts:874`), not this board; this board
  is the crit wards.
- **Dagger Mastery A, B, C** (`5273-steel-daggers-study.md`, `-duals-`,
  `-offhands-`): the edge, the hairline, the daggers at rest, B's dual and
  second star, C's eye, all borrowed; nothing of theirs is redrawn.
- **The Paragon chants** (`5273-steel-chants-study.md`): the renewal pulse,
  a bright run along a worn line.
- **The shouts' plate owner** (`steel-shouts.ts:150`,
  `steel-commands.ts:191`): one art owns a row of marks on a body and draws
  them all; E's hones take the same owner test.
- **Warrior stances** (`steel-stances.ts`): marks on the band at r+2, turned
  with `facing`, slid in π/16 steps clear of a bar box, with `TAKEN` 0.15 s,
  `SPEND` 0.25 s and `FADE` 0.3 s. E takes the slide step and the fade; its
  marks are off the band and never turn. Way of the Assassin is a stance and
  gets the renderer's band and taken ring; its hone sits over the band as
  the others sit over the ring.
- **Warrior blocks** (`steel-blocks.ts`): the guard's three marks at the
  flanks and the bottom, r+1.85, and `paintFlare` at a block, a spark and
  three splinters. Critical Defenses is a block that is an enchantment: one
  turned edge instead of three marks, held instead of spent, and its own
  flare instead of J's splinters.
- **Ranger preparations** (`steel-preparations.ts`): a readied token at the
  quiver slot that an attack pays. Nothing on E is paid by an attack except
  Assassin's Remedy, whose use is a message of its own and flares rather
  than pays.
- **Dagger Mastery's worn pair** (`steel-daggers.ts`): `PLEDGE`, two dagger
  shadows under the body that turn with facing; `BLADES_UP`, two blades
  standing at the band's flanks. The hone is over the body, on the rim, and
  never turns.
- **Necromancer and Mesmer hexes**: the halo is shared (`body-rings.ts:259`,
  violet `#a77bff`); their families lay ink or glass under it. Seeping Wound
  lays steel's charcoal.
- **The renderer's pieces that stay under E**: the gold star and the crit
  slide (`FLASH_SLIDE_CRITICAL`, 5 px for 3), the second star of a double
  strike (`struckTwice`), the Bleeding and Crippled cues, the hex halo, the
  strip motes, the Energy, damage and block floats, the stance band and the
  enchantment ring, the status icons.

## The nine

Rank 12, from `packages/game-core/src/skills/catalog/assassin.ts` and
`statuses/assassin.ts`. All self but Seeping Wound.

| Row | Skill                       | Type, numbers                                                                   | The mark                                           | The beats                                                                  |
| --- | --------------------------- | ------------------------------------------------------------------------------- | -------------------------------------------------- | -------------------------------------------------------------------------- |
| 1   | Way of the Assassin (elite) | stance, 5e, 0 s, 12 s; 20 s, daggers 17% faster, +29% crit                      | edge with the motion stroke, hairline, on the band | none: the critical is the renderer's star                                  |
| 2   | Way of the Master           | enchantment, 5e, 0.25 s, 30 s; 60 s, +27% crit without daggers                  | the plain edge, on the ring                        | none                                                                       |
| 3   | Locust's Fury (elite)       | enchantment, 10e, 0.5 s, 10 s; 30 s, +50% double strike                         | twin edges, hairline                               | none: the second star is the renderer's                                    |
| 4   | Critical Defenses           | enchantment, 10e, 1 s, 30 s; 9 s, block 75%, refreshed on a crit                | the edge turned out across the rim                 | the flare on a block (`guardBeat`); the pulse on a refresh (`renewedAt`)   |
| 5   | Dark Apostasy (elite)       | enchantment, 10e, 0.25 s, 15 s; 14 s, a crit strips 1, then 4 Energy or it ends | the dark stroke, hairline                          | the flare on each strip (its own message); the plain fade when unpaid      |
| 6   | Assassin's Remedy           | enchantment, 10e, 1 s, 20 s; 30 s, next 8 attack skills cleanse 1               | the edge with a nick across                        | the flare on each cleanse (its own message); the fade with the eighth      |
| 7   | Sharpen Daggers             | enchantment, 5e, 0.5 s, 20 s; 25 s, dagger hits cause Bleeding 15 s             | the edge with a bead of wound red                  | the flare on each bleed (its own message)                                  |
| 8   | Deadly Haste                | enchantment, 5e, 1 s, 20 s; 30 s, half-range spells 41% faster, 49% recharge    | the motion stroke alone                            | none, ever                                                                 |
| 9   | Seeping Wound (elite)       | hex, one foe, 10e, 0.25 s, 10 s; 6 s, 33% slower, 25 a second while conditioned | the seep on the foe, the bead while conditioned    | the seep drawn out at the landing; the float each second is the renderer's |

## Decisions on the open points

1. **The worn crit as the Assassin's own: the hone.** One shape, a short
   bright tangent stroke with the critical's charcoal under it, on her lower
   right rim. It reads "Critical Strikes" beside D's eye because it is the
   eye's other half in the same place, the same edge and the same charcoal;
   it is not a stance band mark because it is off the band, 7.5 u long where
   the Warrior's teeth are 3 u radial marks, and screen-fixed where every
   band mark turns with facing; and it takes the right where D reserved the
   left. The variations are all on the stroke (§ Family language 2), so a
   player learns one place and reads the kind at a glance. The three elites
   carry the hairline.
2. **The critical that an enchantment caused: the worn mark alone.** Way of
   the Assassin, Way of the Master, Locust's Fury and Critical Defenses
   never fire a message; their work is `critical` or `doubleStrike` on an
   attack under the attack's id, and nothing on the wire says which status
   raised the chance (`skill-signatures.ts:358`, `wire.ts:507`). D's
   charcoal cut was offered "for a critical its enchantments cause", and E
   declines it: a cut drawn on every critical while a ward is worn would
   claim a cause the client cannot know, and D's cut would stop meaning a
   dagger attack's. Nothing lands at a critical from E; the renderer's star,
   slide and flash say what happened, the hone says what she wears. Decided;
   not left to the slice.
3. **The two that fire: Dark Apostasy and Assassin's Remedy.** Each sends a
   message under its own id with the Assassin as source, after the attack's
   or the skill's own. Dark Apostasy's carries the foe's `status-removed`
   and her `energy-loss`, or her `status-expired` when she cannot pay, never
   both (`weapon-attack.ts:1090-1135`). Assassin's Remedy's carries her
   `status-removed` and, on the eighth use, her `status-expired`
   (`simulation.ts:6670-6705`). Both are drawn: an impact under the id
   flares the bearer's hone, found from `casterFeet` and the screen-fixed
   place; the renderer's motes, floats and cues do the rest, and nothing new
   lands on the foe. The mark does not pay visibly per use: the snapshot
   carries no charge count (`match-connection.ts:165-180`), and counting
   messages on the client would be the heuristic the epic forbids. Eight
   nicks across a 7.5 u stroke would not read at game zoom in any case. A
   use of the Remedy with no condition to remove sends no message and draws
   nothing, though a charge went. Sharpen Daggers joins them (decision 6).
4. **Critical Defenses, the block and the refresh.** The edge turned out
   across the rim: one radial stroke, on the enchantment ring, held for its
   9 s. Against J's guard: three marks on a band at the flanks and the
   bottom, spent at the end; against Flashing Blades: two blades standing at
   the flanks over a stance band. A block: `attack-blocked` rides the
   attacker's message, but her frame carries `OnBodyFrame.guardBeat`, which
   the one-shot guards already read, and the turned edge flares on it. J's
   spark and splinters are a guard's and are not borrowed; the block float
   is the renderer's. The refresh: `refreshOnCritical`
   (`status.ts:5036-5043`) resets the time in place and emits nothing, but
   the snapshot's `endsAt` jumps, and the client moves `renewedAt` whenever
   it jumps by `RENEWED_BY` 1 s or more (`status-renewals.ts:12,44-50`,
   `arena-scene.ts:6559`). The pulse runs along the turned edge on
   `renewedAt`. Two criticals within a second show one pulse: that is the
   hook's rule, not a guess of E's, and no refresh event is asked for.
5. **Seeping Wound, the hex.** The cast lands one `status-applied` on the
   foe under the hex's id; E's impact draws the seep out along the foe's
   lower right rim over 300 ms as the halo appears. Worn, the seep is
   charcoal with the hairline, under the halo. The foe's frame `worn`
   carries every status on the body (`arena-scene.ts:6554`), so the mark
   knows when a condition arrives: the bead of wound red sits at the leading
   end while any condition id is there, and goes when none is. Each
   conditioned pulse is a message under the hex's id with one damage event;
   E's art declines it through `takes` (#5921), so the renderer's float and
   generic burst stay as on every pulse. An unconditioned pulse sends no
   event and no message (`wire.ts:466-490`). Against a Necromancer's or
   Mesmer's hex the halo is the same and the mark is steel's charcoal, not
   ink or glass.
6. **Sharpen Daggers and Deadly Haste.** Sharpen Daggers can be signed after
   all: `attackHitRiders` sends each `onAttackHit` rider as its own entry
   under the rider's skill id (`weapon-attack.ts:1029-1047`), so the
   Bleeding comes in a message under `assassin.sharpen-daggers`, her as
   source, right after the blow's. E's impact flares the beaded hone; the
   drop on the foe is the renderer's cue. A plain swing bleeds too
   (`onAttackHit` is any dagger hit) and flares the same. Deadly Haste
   changes cast and recharge times and never sends anything; its mark is the
   motion stroke alone, the faintest hone, and that is accepted: a ward that
   never acts needs only to be seen worn.
7. **Way of the Master, no daggers.** The reason E hangs its marks on the
   rim and not on the weapon: with a sword, an axe, a scythe or a bow the
   plain edge sits where every hone sits, and nothing changes. Against Way
   of the Assassin: the same edge, on the ring instead of the band, without
   the motion stroke and the hairline. When she holds daggers the
   enchantment does nothing and the hone stays whole: the frame carries no
   weapon class, and a mark dimmed on a client guess would lie half the
   time. The icon says what the ward wants, as with Flashing Blades' blades,
   which never dim on the server's "while attacking".
8. **Reads apart and the stack.** Row 10 and row 11, § Reads apart and § The
   stack below. Five worn at once is three hones and the eye; the fourth
   hone is not drawn.
9. **Floors and load.** § Floors. Eight facings change nothing on the rim; a
   neighbour due south is the one case that moves a hone, measured below.

## Reads apart

Row 10.

- **The hone against D's eye**: both on her lower rim; the eye a 4.8 u ring
  on the left, the hone a 7.5 u stroke on the right. Together they are the
  attribute; apart, each says it alone.
- **The hone against a Warrior's band marks**: those are short radial marks
  on the band at r+2 that turn with the body; the hone is a tangent stroke
  at r+4.6 that never turns, and nothing else on a body is a short bright
  tangent stroke.
- **The hone against Dagger Mastery's worn pair**: the pledge is two dagger
  shadows under the body at the hips, ground art, turning with facing;
  Flashing Blades' blades stand up at the band's two flanks. The hone is
  over the body on the rim.
- **The seven kinds from each other at game zoom**: a split, a red dot, a
  turned stroke, a dark stroke, a cross, a grey tick, a plain edge, each on
  a 7 px stroke with a dark back. The twin reads as a thicker split stroke
  at 1 px/unit; the bead is a 2 px red dot that sits on the rim, never on
  the body where the Bleeding cue sits.
- **The seep against a bare hex**: every hex has the halo over the bar;
  Seeping Wound alone has a dark stroke on the foe's lower right rim, with
  the bead when it bites.
- **The flare against J's block flare and A's star**: the flare is a lit
  stroke on the rim; J's is a spark with splinters at the facing; the star
  is at the foe. None sits where another does.

## The stack

Row 11.

- **Five worn at once** (panel 1): Critical Eye and four wards. The eye
  keeps its left place; the wards sort by id (`CRIT_WARDS`: defenses,
  assassin, locust, sharpen) and the first three take the right places, 0.5
  rad apart up the right side; the fourth is not drawn. The ward whose id
  sorts first among those worn owns the row and draws all of it, the plate
  owner's pattern.
- **Eight facings** (panel 2): screen-fixed marks, so facing changes only
  the daggers. The hones are 1.1 rad or more from her own bar at every
  facing and never under it.
- **An ally due south** (panel 3): the first hone would sit in the ally's
  bar box. It slides round in π/16 steps up the right side until both its
  ends are clear, four steps at most, then is left out; the hones slide as a
  group and keep their shape. The dagger at rest crosses the hone on the
  facings where the off hand hangs at the lower right; the hone is drawn
  over it, as every worn mark is drawn over the daggers.
- **Two wards firing in one blow**: a critical with Dark Apostasy and
  Sharpen Daggers worn sends two messages after the blow's, each under its
  own id; each flares its own hone. Two flares at once on two strokes read
  as two.

## Floors

Row 12 shows three hones and the eye, the seep, a flare and a pulse on
heavenly ground, wet sand, Training Ground grass and the hall. The edge
holds on the two light floors by its charcoal back, as D's sliver does, and
on the two dark floors by the edge itself, which is why it is 1.3 u and not
the blade's thinner line. The dark hone holds everywhere by its hairline and
its iron line, and is the one dark stroke. The beads are red on everything.
The grey motion stroke alone is the faintest piece and is let be.

The band rules are A's. E's marks have one of their own: a hone whose ends
would enter any neighbour's bar box slides round in π/16 steps up the right
side, four at most, then is left out. Measured with one neighbour over 360
bearings at 39 u (the script prints it):

| Hone   | Slid | Steps at most | Left out | What happens                                                          |
| ------ | ---- | ------------- | -------- | --------------------------------------------------------------------- |
| First  | 7    | 4             | 40       | the neighbour south to south-south-east, its box over her lower right |
| Second | 8    | 3             | 55       | the neighbour south-east, further up the right side                   |
| Third  | 0    | 0             | 72       | already at the top of the right side; nowhere to slide                |

On those bearings the ward is told by its icon and, when it fires, by the
flare's absence being the only loss; the renderer's floats, cues and motes
still play. A neighbour due south at melee range covers the whole lower half
of her rim with its bar box, D's eye included, and that is the rule's
geometry, not E's choice.

**Load.** Four Assassins each wearing three in an 8v8 are twelve still
strokes and four eyes for their 9 to 60 s. A flare is one brighter stroke
for 300 ms; nothing is per hit and nothing accumulates. Under A's
`MAX_SHOUT_MARKS` nothing changes: E adds no per-hit mark.

## Reduced motion

Row 13. As A and D: one frame held 300 ms, then gone or back to the worn
mark. The flare is a still of the lit hone, no glow growing and no edge
swelling. The pulse is the whole stroke lit, still. The seep is laid whole
at the landing instead of drawn out, and the bead is a state and stays. The
end is the plain fade, which is the same under both.

## For the renderer

Checked against `origin/main` `b469f2d3e0` on 2026-12-24. #5921 (`takes`)
is merged; D's slices (#5930, #5931) were not yet, and what E takes from
them is named.

- **One `onBody` art for the eight self wards**, registered on each id in
  `CRIT_WARDS`. Owner test: the ward whose id sorts first among `frame.worn`
  draws the whole row; the others return nothing. Keys: `worn` for the set
  and the order; `at` and `radius` for the places (screen-fixed from
  screen-down, 0.45 rad right of it, 0.5 rad apart, at `radius` + 4.6);
  `renewedAt` for the pulse, on `critical-defenses` only; `guardBeat.kind
=== "blocked"` for the flare, on `critical-defenses` only;
  `reducedMotion`. `facing` and `moving` are not read. The slide uses the
  stances' bar-box test (`steel-vocab.ts:62-64,247-258`) against every
  neighbour within melee range, in `SLIDE_STEP` π/16, four steps, then
  nothing. `hitBounds` reaches `radius` + 9 (the turned edge's far end).
  `OnBodyEnd`: the plain fade, 0.3 s; `spentBy` and `endedBySwing` are
  ignored, nothing on this board is spent. Way of the Assassin's stance band
  and taken ring, and every enchantment ring, are the renderer's.
- **No cast art** for any of the nine. The casts are 0 to 1 s and the cast
  bar is the renderer's; the hone appears when the status lands.
- **Dark Apostasy's strip**: a message with `cause: "skill"`, `skillId:
"assassin.dark-apostasy"`, `sourceId` the Assassin, after the attack's own
  message; its events are the foe's `status-removed` and her `energy-loss`,
  or her `status-expired` (`weapon-attack.ts:1090-1135`; the wire keeps
  `energy-loss`, `wire.ts:375-380`). Impact art under that id: the flare on
  her dark hone at `casterFeet`, only when `casterLost` does not hold
  `dark-apostasy`; when it does, nothing, and the `onBody` end plays the
  fade. `removedEnchantments` on the hit is the renderer's motes; `takes`
  returns true for both shapes.
- **Assassin's Remedy's cleanse**: a message under
  `assassin.assassins-remedy`, `sourceId` the bearer, after the skill's
  message and its riders (`simulation.ts:6670-6705`, `status.ts:4892-4927`),
  with her `status-removed` and, on the last charge, her `status-expired`.
  Impact art under that id: the flare at `casterFeet` whenever
  `casterRemoved` is non-empty; nothing else. A use that removed nothing
  sends no message.
- **Sharpen Daggers' bleed**: a message under `assassin.sharpen-daggers`,
  `sourceId` the bearer, right after the blow's
  (`weapon-attack.ts:1029-1047`), with the foe's `status-applied` Bleeding.
  Impact art under that id: the flare at `casterFeet`; the hit's `applied`
  is the renderer's cue. Nothing new at the hit's `at`.
- **Seeping Wound**: the cast's message under `assassin.seeping-wound`
  carries one hit with `applied` holding `seeping-wound`: the impact draws
  the seep out at the hit's `at` over 300 ms. The pulse's message under the
  same id carries a damage event and no `applied`: `takes` returns false and
  the renderer's float and burst stay. The worn seep is an `onBody` on
  `seeping-wound` on the foe: `at`, `radius`, the same screen-fixed place;
  `worn` for the bead (any condition id present); `hexed` is true and the
  halo is the renderer's. The same slide rule. End: the plain fade.
- **Way of the Assassin, Way of the Master, Locust's Fury, Deadly Haste**:
  `onBody` only. `critical` and `doubleStrike` on an attack are the
  renderer's star and second star under the attack's id; E registers no
  impact for them and asks for none.
- **Critical Defenses' block**: `attack-blocked` is in the attacker's
  message with `blocked` on the hit; E registers no impact for it. The flare
  keys on the bearer's `guardBeat`, as above.

### Gaps, named

1. **A critical's cause** is not on the wire and is not asked for: the worn
   mark alone (decision 2).
2. **Assassin's Remedy's charges** are not in `StatusSnapshot`: the mark
   never counts down. A charge count on the snapshot would be a game-core
   card; E does not want it.
3. **Critical Defenses' refresh** within 1 s of the last shows no second
   pulse (`RENEWED_BY`). Accepted. A refresh event would be a game-core
   card; E does not want it.
4. **Way of the Master's weapon class** is not on the frame: the hone never
   dims (decision 7).
5. **`takes`** (#5921) is merged: `takes?(strike): boolean` on the art, absent
   means always. Slice E2's decline of the pulse rests on it: the impact
   art on `assassin.seeping-wound` returns false for the pulse's damage,
   so the renderer's burst stays and the seep is drawn on the cast alone.
6. **Deadly Haste** has nothing to sign. Accepted as a worn mark only.

### Slice cut

Lane `area:render-4`, after D2 (#5931), two slices:

- **E1, the worn marks (8)**, rows 1 to 8's first panels, 10 and 11: the
  `onBody` owner art for the eight ids with all seven kinds, the hairlines,
  the slide and the fade; the pulse on `renewedAt` and the flare on
  `guardBeat` for Critical Defenses. No impact art.
- **E2, the three that fire and the hex (4)**, rows 5, 6, 7 and 9: the three
  impact arts that flare the bearer's hone (Dark Apostasy, Assassin's
  Remedy, Sharpen Daggers), the seep's landing, the worn seep with its bead,
  and the pulse's decline through `takes`.

## Open points

1. **The dagger at rest over the hone.** On the facings where the off hand
   hangs at her lower right the hone is drawn over the dagger. It reads on
   the board; if it does not in play, the hone may move 0.2 rad nearer the
   bottom before anything else is tried. The eye has the same case on the
   left.
2. **The south neighbour.** Forty bearings in 360 lose the first hone to the
   neighbour's bar box. If that reads as a flicker in a scrum, the slice may
   hold the last clear place for 300 ms before leaving the hone out, as the
   stances do not; it is a small change and the measurement is in the
   script.
3. **The haste stroke alone** is the faintest mark on the board, by design.
   If Deadly Haste must read at 1 px/unit on wet sand, the stroke takes a
   thin edge line and becomes the plain hone's dim twin.

## Out of scope

Any `.ts` under `apps/web/src/render`; the catalogue, the statuses and the
wire (a refresh event, a charge count: game-core cards if a slice ever wants
them, named above and not wanted); Deadly Arts (F to H), Shadow Arts (I, J)
and the no-attribute board (K); D's run-through, palm and eye; the
renderer's star, slide, flash, second star, rings, halo, cues, motes and
floats.
