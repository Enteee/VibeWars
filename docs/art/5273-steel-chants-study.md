# Steel chants study: Command board D, the anthems and the refrain

DRAFT (#5916, developer@3): findings and design settled; the board, the
vocab and the final prose are still to do. Headings to end with, as C:
Family language, Beside boards, The six, Decisions on the open points,
Reads apart, The stack, Floors, Reduced motion, For the renderer, Gaps,
Slice cut, Out of scope.

## Found in the code (`origin/main` `e3f7f1aa6d`)

- **Gap 1, the spend: there is an event, of two kinds.**
  - Weariness, Crippling, Disruption, Envy: `nextAttackSkillOf`
    (`skills/weapon-attack.ts:1296`) takes every one worn at once, and
    `useNextAttackSkill` pushes a `status-expired` per status into **the
    ally's attack skill's message**, hit, blocked or missed; a ranged one at
    the release (`simulation.ts`, `#releaseSkill`), before the shot lands.
    So `OnBodyFrame.spentBy` is the attack skill's id: C's `spentByAttack`
    holds as it is.
  - Guidance: `#useNextSkillRules` (`simulation.ts:4628`) ends it as the
    attack skill **starts**, and `#logFired` logs that as its own
    `cause: "skill"` message under **the chant's own id**, `sourceId` the
    bearer. So `spentBy === "paragon.anthem-of-guidance"`, and C's
    `spentByAttack` (type `attack`) is false: D's test must add it.
    An interrupted attack skill does not give it back.
- **Guidance's spend replays the cast's marks.** That message makes
  `shoutMarksFor` send a ring from the bearer, with one chevron, and runs the
  chant's impact there. The bark needs C's cast test (1C3, #5892): paint only
  when `casterApplied` holds the chant's status, which every real cast does
  (`includesCaster`). The replayed ring is today's behaviour: C's open point 2.
- **Gap 2, the renewal: no event, but the client sees it.** A chant or shout
  that ends for any cause on a living bearer (`triggers.ts`
  `fireChangeTriggers`, `ended`) calls `#renew`, which only resets
  `remainingSeconds`. The snapshot's end jumps, and
  `OnBodyFrame.renewedAt` (`status-renewals.ts`, a jump of 1 s or more)
  already carries it. A renewal in the refrain's first second is not seen.
- An `echo` gets no ring and no chevron: `shoutMarksFor` takes only `shout`
  and `chant`. To check: whether `ImpactFrame.shoutedFrom` is set for an echo.
- The live `RALLY` (`steel-shouts.ts:97`) and the vocab's `COMMAND` list the
  plate's ids; `rallyOwner` takes the first one worn, sorted.
- Card against code: the chant's id "nowhere in that message" is true of
  four; Guidance's is a message of its own.

## Decisions

1. **The doubled mark**: a near-and-far pair, the same bark twice on the
   renderer's ring, the far one behind (nearer the chanter), smaller and
   fainter, each with C's gold spine. Never two equal barks.
2. **The cast**: a held word, one short gold spine line in steel at the
   chanter's mouth side of the chest, growing with `beat.progress`, a second
   behind it over the last third; it leaves as the pair. Not E's
   `readiedSpark`: that is a thing readied in the bow hand, and an anthem is
   breath. `stopped` paints nothing. Reduced motion: held at full size.
3. **The worn anthem**: C's plate at the same place with a double spine.
   `RALLY` and `plateOwner` grow by five ids, one plate a body, first id
   sorted. An anthem's id sorts before most shouts, so Anthem of Guidance
   takes the plate over Go for the Eyes!. All five are the strike shape:
   each acts on the next attack skill. The status icon names which. The two
   elites (Crippling, Guidance) add C's hairline.
4. **The spend**: C's break with both spines snapped, only when the ended
   anthem owned the plate. Weakness, Crippled, the interrupt and the damage
   keep their existing looks; "cannot be blocked" has no tell.
5. **The refrain**: a mark of its own, not the plate, so both show: a short
   steel edge laid aslant on the shield side, one gold line along it, off the
   rally place and clear of L's keep-outs. The pulse on `renewedAt` runs
   along the gold line, 300 ms; under reduced motion the line is lit, still.
   The cast is C's call without a ring. Not J's blocks: no spark, no flare.
6. **Reads apart**: reserve for E (Leadership) and G (Motivation): the double
   spine is every chant's; the shape on the plate and the refrain's edge
   stay Command's.
7. **Slices**: 1D1, the five anthems; 1D2, the refrain. Lane
   `area:render-5`, after 1C3 (#5892).

## Settled while drawing (supersedes the above where they differ)

- `shoutedFrom` is set for any caster (`arena-scene.ts:5526`), an echo too,
  so the refrain's bark has its origin.
- The held word is not at the chest: it lies on the ground in front of the
  singer, r+5.8 (near) and r+2.6 (far), where the bark leaves from, so it
  becomes the bark. `CastFrame` has `feet` and `facing`; no radius field, so
  the renderer uses `ACTOR_RADIUS`. An anthem holds two arcs, the refrain one.
- The far bark is 0.25 of the ring's life behind (10 u), at 0.6.
- The refrain's edge: r+4.8, 2.2 rad off the facing on the shield side (past
  the renderer's block arc, 45 to 105 degrees), slid 0.6 rad off the top. The
  rim has no second free run at most facings, so it is off the rim.
- Guidance over Go for the Eyes!: Guidance breaks as the attack skill starts,
  the plate passes to Go for the Eyes!, and that breaks at the attack. Two
  breaks in a row: an open point.
- C's vocab gained `sung` on the plate and the break, `more` on
  `plateOwner`, and exports `spine` and `SPINE`; C's own art is unchanged.

## To do

- Look at the png (crops, 800 px or less) and fix what reads badly.
- Rewrite this file under the final headings, prettier, eslint, the PR.
