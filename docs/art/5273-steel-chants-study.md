# Steel chants study: Command board D, the anthems and the refrain

Study for #5273's Paragon slice, board D (#5916): the five Command anthems
and Bladeturn Refrain. It is the fourth Paragon board and the last Command
one. It stacks on Paragon C (`5273-steel-commands-study.md`), whose
gold-spined bark, plate and break it takes and doubles, and through it on
Warrior L (`5273-steel-shouts-study.md`). It is a study: a doc, a board and
the script that regenerates both; nothing here is in the game yet.

- Board: `5273-steel-chants-study.png` (1076 x 3586, 1398 KB), drawn by
  `scripts/assets/5273-steel-chants-study.mjs` at 2 px/unit (bodies 28 px),
  with close-ups at 2.6x and game-zoom panels at 1 px/unit.
- Kit: `scripts/assets/steel-chant-vocab.mjs`, stacked on C's
  `steel-command-vocab.mjs`. C's vocab gained a `sung` option on the plate
  and the break, `more` ids on `plateOwner`, and exports `spine` and
  `SPINE`. C's own art is unchanged.
- Skills: `packages/game-core/src/skills/catalog/paragon.ts`, line numbers
  from `origin/main` `e3f7f1aa6d`, numbers at rank 12.

## Family language

**The one idea: a shout is one word, a chant is the word sung on, so it is
doubled.** Everything C draws once, an anthem draws twice.

1. **The held word** (cast): a short gold-spined steel arc on the ground in
   front of the singer, where the bark will leave from. It grows with the
   cast; an anthem's second arc stands behind it over the last third. The
   refrain holds one arc only.
2. **The pair** (the word lands): C's bark on the renderer's ring, and the
   same bark 10 u behind it, nearer the singer and at 0.6. Always near and
   far, never two equal barks.
3. **The anthem plate** (worn): C's plate at C's place, with two gold lines
   for one. All five anthems act on the next attack skill, so all five have
   C's strike shape. The status icon names which.
4. **The end**: C's break with both lines snapped, 250 ms, when an attack
   skill spent the anthem; the 300 ms fade for everything else.
5. **The refrain's edge** (Bladeturn Refrain, worn): not the plate but a
   mark of its own, a small steel blade laid aslant behind the shield
   shoulder, off the rim, with a gold line along it. A bright run goes down
   the line, 300 ms, each time the echo is renewed.

The two elites, Crippling Anthem and Anthem of Guidance, add C's hairline
on the held word, the pair and the plate's inner edge. No new hex is mixed.
Cost, cast length and amounts size nothing.

## Beside boards

- **Paragon C, the shouts**: the bark, the call, the plate, the strike
  shape, the break, the hairline and the gold, unchanged. One plate a body,
  shared by three boards now.
- **Ranger E, the preparations**: the other Steel board with a `cast` hook.
  Its `readiedSpark` is a thing made ready in the bow hand. A song is
  breath, so D's cast is in front of the body and has no spark.
- **Warrior J, the blocks**: its guard is three marks round the band and
  flares on a block. The refrain is one blade on one side and never flares.
- **Ranger O, the bonds**: also a gift worn for 20 s, but with a holder to
  point at. The refrain points at nobody.

## The six

Rows 1 to 6 of the board, in slice order.

1. **Anthem of Weariness** (`paragon.anthem-of-weariness`, `:1064`;
   5 energy, 1 s cast, 10 s). The next attack skill also causes Weakness,
   8 s to use it. The held word, the pair, a plate on every ally in earshot
   and the singer. The spend breaks the bearer's plate; the Weakness is the
   condition's own cue. A plain attack spends nothing.
2. **Anthem of Disruption** (`paragon.anthem-of-disruption`, `:1122`;
   10 energy, 2 s cast, 15 s). The next attack skill also interrupts, 8 s.
   The slowest held word, by the bar and never by a clock. The interrupt's
   own spark shows on the foe only if a cast was stopped. A miss or a block
   still spends the anthem.
3. **Anthem of Envy** (`paragon.anthem-of-envy`, `:1244`; 6 adrenaline,
   1 s cast, 6 s). The next attack skill deals +18 to a foe above 50%
   Health, 10 s. The bonus is inside the float. Against a foe below half it
   is spent for nothing, with the same break.
4. **Crippling Anthem** (`paragon.crippling-anthem`, `:1093`, elite;
   3 adrenaline, 1 s cast, no recharge). The next attack skill causes
   Crippled, 10 s. Sung again, a plate still worn is renewed in place and
   does not flash.
5. **Anthem of Guidance** (`paragon.anthem-of-guidance`, `:1188`, elite;
   2 adrenaline, 1 s cast, no recharge). The next attack skill cannot be
   blocked, 10 s. The odd one: it is spent as the attack skill starts, not
   as it lands, and an interrupt after that does not give it back. "Cannot
   be blocked" has no tell, as on board B.
6. **Bladeturn Refrain** (`paragon.bladeturn-refrain`, `:732`, echo;
   5 energy, 1 s cast, 8 s). One non-spirit ally has +34 armor against
   slashing, 20 s, renewed each time a chant or shout ends on it. One held
   arc, C's call turned to the ally, then the edge on it. There is no ring
   and no chevron.

One line of the card reads otherwise in the code: the chant's id is "nowhere
in that message" for four of the five. Guidance's spend is a message of its
own, under the chant's id.

## Decisions on the open points

1. **The doubled mark: a near-and-far pair**, one bark behind the other, not
   one shape with two lines. Two equal barks would read as two shouts. It
   sits on the generic ring as C's does.
2. **The cast: a held word.** Not the raised spear, whose pose is the
   attack's, and not nothing: a 1 to 2 s cast that can be interrupted should
   be seen on the body. It lies where the bark starts, so on release it
   becomes the bark. A stopped cast paints nothing more, and no bark leaves.
3. **The worn anthem takes C's plate**, with the double spine. A second
   mark for "the next attack is stronger" would say one thing in two places.
   The owner is still the first id, sorted, over the Warrior's, C's and D's
   words together. Anthem of Guidance therefore covers Go for the Eyes!.
   The five are told apart by the icon alone.
4. **The spend: draw the break, leave the payoff.** The break plays on the
   bearer when the ended anthem owned the plate. Weakness, Crippled, the
   interrupt and the damage keep their existing looks.
5. **The refrain: C's call and its own mark.** The call says one ally was
   named. The edge is off the plate's place, so a body wears both, and the
   plate can break while the edge lights: that is the refrain working. A
   blow it softens shows nothing.
6. **Reserved for Leadership (E) and Motivation (G): the pair, the held
   word and the double spine are every chant's.** The strike shape on the
   plate and the refrain's edge are Command's. E and G bring their own shape
   to the same plate; row 8, panel 4 shows it bare.
7. **The ring and the chevrons stay under the signature**, as C's decision
   6 has it. For an anthem they go out as the cast ends, which is when the
   word is sung.

## Reads apart

- **Sung against shouted** (row 8, panels 1 and 2): by the bark, two in
  line against one, at game zoom. On the plate the double spine is one wider
  gold line at 1 px/u: a hint, not a count. The icon names the anthem.
- **The five from each other**: only the elite hairline, under a pixel at
  game zoom, and then the icon. Their payoffs differ on the foe.
- **The refrain against Warrior J's guard** (row 8, panel 3): one blade
  against three marks, still against flaring. Worn together they stay two.
- **The refrain against the plate**: outside the rim against inside it.
- **Against a Monk's party enchantment**: iron and steel round a thin gold
  line, against light with no outline.
- **Against Warrior L's plate**: by the gold, as C.

## The stack

- **Five words and the refrain on one body** (row 9, panel 1): one plate,
  Anthem of Guidance's, and the edge. The stitches and the pennant keep
  their places.
- **Guidance over Go for the Eyes!**: Guidance breaks as the attack skill
  starts, the plate passes to Go for the Eyes!, and that breaks at the
  attack. Two breaks in a row, both true (open point 2).
- **Several anthems of the other four**: one attack skill spends all of them
  at once, and one plate breaks, the owner's.
- **Eight facings** (row 9, panel 3): the plate and the edge turn with the
  body and never meet. The edge slides off the top so the health bar stays
  clear.

## Floors

Row 7 puts the kit on four shipped floors. Gold never meets the floor: it
lies inside steel that is outlined in iron.

- **Heavenly ground** (`#e8dfc8`): the far bark is the risk, faint steel on
  cream. Its iron holds it, so it may not go under 0.6.
- **Wet sand** (`#878472`): the pair reads by its outlines. The refrain's
  edge lies past the rim, and its iron keeps it off the sand.
- **Training Ground grass** (`#353926`): the pair is the brightest thing on
  the ground.
- **The hall** (`#3a3834`): every gold line reads, the held word's too.

**Load**: Crippling Anthem over a team of eight (row 9, panel 2) is one
ring, one pair, eight chevrons and eight plates. It has no recharge, so it
may be sung again every few seconds. Each time adds one ring and one pair,
renews the plates in place, and refreshes the chevrons, which
`MAX_SHOUT_MARKS` (64) caps.

## Reduced motion

As A and C (row 9, panel 4). The held word stands at full size through the
cast, both arcs for an anthem. The pair is held at half earshot on the
renderer's still ring, 0.5 s. A renewal lights the refrain's whole line,
still, 300 ms. A break is the plain fade.

## For the renderer

Checked against `origin/main` `e3f7f1aa6d` on 2026-12-24. 1C3 (#5892) was
still in review; what D takes from it is named.

- **The cast** is `SkillSignature.cast`, a `CastArt`, in place of the
  generic hand glow; the bar stays. Painted in `paintGround` from
  `CastFrame.feet`, `facing` and `beat.progress` while `beat.phase` is
  `casting`; nothing on `stopped`, and nothing on `released`, where the bark
  takes over. `CastFrame` has no radius, so it uses `ACTOR_RADIUS`. The near
  arc is at r+5.8, the far at r+2.6, half-span 0.36 rad.
- **The landing** is one `CombatMessage`: `cause: "skill"`, the anthem's
  `skillId`, `area`, and a `status-applied` for each ally in earshot, the
  singer included. The pair is painted once, at `ImpactFrame.shoutedFrom`,
  never per hit.
- **The refrain's landing**: the same without `area`, one `status-applied`
  on the named ally. C's call takes the way from `shoutedFrom` to the
  `targeted` hit. `shoutedFrom` is set for any caster (`arena-scene.ts:5526`),
  an echo's too. `shoutMarksFor` takes only `shout` and `chant`, so there is
  no ring under it, and none is wanted.
- **The plate** is `onBody`, keyed on `worn`. `RALLY` (`steel-shouts.ts:97`)
  grows by the five anthem ids, in sorted place, so the Warrior's, C's and
  D's looks share one owner.
- **Gap 1, the spend: there is an event, of two kinds.** Never a client
  timing guess.
  - **Weariness, Crippling, Disruption, Envy**: `useNextAttackSkill`
    (`weapon-attack.ts:1327`) puts a `status-expired` each into the
    attack skill's own message, hit, blocked or missed. A ranged one sends
    it at the release, before the shot lands. `spentBy` is the ally's
    attack skill's id, so C's `spentByAttack` holds as it is.
  - **Guidance**: `#useNextSkillRules` (`simulation.ts:4628`) logs through
    `#logFired`, a `cause: "skill"` message under the chant's id with the
    bearer as `sourceId`. `spentBy` is `paragon.anthem-of-guidance` and
    `spentByAttack` is false; 1C3's `firedAs` on `command(...)` is what it
    needs.
- **Guidance's pair needs the cast test**, 1C3's, for the spend's message
  runs the chant's impact again: paint only when `casterApplied` holds
  `anthem-of-guidance`, which every real cast has (`includesCaster`). The
  other four never fire under their own id. The ring and the chevron it
  replays on the bearer are today's behaviour, C's open point 2.
- **Gap 2, the renewal: no event, but the client sees it.** When a chant or
  shout ends on the bearer, for any cause, the server only resets the
  echo's remaining time. The snapshot's end jumps forward, and
  `OnBodyFrame.renewedAt` (`status-renewals.ts`, a jump of 1 s or more)
  already carries it. The pulse runs for 300 ms from it.
- **The edge** is `onBody` on `bladeturn-refrain`, off the plate's owner
  test: centre at r+4.8, 2.2 rad off the facing on the shield side, past the
  block arc (45 to 105 degrees), kept 0.6 rad clear of the top. `hitBounds`
  must reach past the rim.

No wire, game-core or frame field is added.

### Gaps, named

None is filled here.

- **A renewal in the refrain's first second** moves the end by less than
  `RENEWED_BY`, so it does not pulse.
- **A recast on the same ally** moves the end too and pulses as a renewal.
  It is one, so the pulse stays.
- **+34 armor, the +18, "cannot be blocked"**: inside the damage or the hit,
  no field.
- **Which blow is slashing**: not on the hit, so nothing at the edge answers
  one.

### Slice cut

Two slices, lane `area:render-5`, after 1C3 (#5892), one after the other:

- **1D1, the anthems (5)**, rows 1 to 5. It opens the kit: the held word,
  the pair, the double spine on plate and break, the five ids in `RALLY`,
  Guidance's `firedAs` and cast test.
- **1D2, the refrain (1)**, row 6: the single held arc, the call without a
  ring, the edge and its pulse.

## Open points

1. **The held word is half behind the spear** when the weapon rests across
   it (rows 1 to 6, panel 1). The second arc and the bar still show. If it
   is lost in the browser, move it out to r+8; it does not grow brighter.
2. **Two breaks in a row** for Guidance over Go for the Eyes!. If it reads
   as a stutter in play, let the second plate appear only after the first
   break is done.
3. **The far bark at 0.6** is the floor on cream. It may go up to 0.75, not
   to 1.

## Out of scope

- Any `.ts` under `apps/web/src/render`; the slices build it.
- Leadership and Motivation chants, echoes and refrains (boards E, G, H).
- The renderer's own ring, chevrons, cast bar, floats, condition cues, the
  interrupt and status icons.
- Any game-core, catalog or wire change.
