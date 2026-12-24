# Steel commands study: Command board C, the shouts

Study for #5273's Paragon slice, board C (#5858): the thirteen Command
shouts. It is the third Paragon board and the first with no spear: the
Paragon's voice. It stacks on Warrior L (`5273-steel-shouts-study.md`),
whose plate, place, break and bark it takes unchanged, and holds Paragon
A's gold (`5273-steel-spears-study.md`). It is a study: a doc, a board and
the script that regenerates both; nothing here is in the game yet
(`apps/web/src/render/signatures/paragon.ts` holds only boards A and B).

- Board: `5273-steel-commands-study.png` (1076 x 6015, 2117 KB), drawn by
  `scripts/assets/5273-steel-commands-study.mjs` at 2 px/unit (bodies
  28 px), with game-zoom panels at 1 px/unit.
- Kit: `scripts/assets/steel-command-vocab.mjs`, stacked on L's
  `steel-shout-vocab.mjs` (which now also exports the plate's parts) and on
  A's `steel-spear-vocab.mjs`. It redraws nothing of either.
- Skills: `packages/game-core/src/skills/catalog/paragon.ts`, line numbers
  from `origin/main` `95e6be6386`, numbers at rank 12.

## Family language

**The one idea: a Warrior's shout with a gold spine.** The Paragon speaks
in Warrior L's voice, the bark and the rally plate, and the gold's one
place is the middle line of each, as A runs it down the javelin's head and
its smear. A Warrior's bark and plate have none.

1. **The bark** (cast): L's iron-outlined steel arc on the renderer's
   ring, with a 1.1 u gold line along its middle. It leaves with the ring,
   300 ms. There are three calls:
   - **the order**: along the shouter's facing, to everyone in earshot;
   - **the call**: turned to the one ally it names. An ally naming itself
     keeps the facing;
   - **the taunt**: no bark, for the word reaches no ally.
2. **The command plate** (worn): L's plate at L's place on the rim, the
   gold spine along it and one shape cut over it. Twelve worn shouts share
   four shapes, by what they do: **move** (a chevron out: Fall Back!,
   Incoming!, Godspeed!, Make Haste!), **guard** (a bracket: Stand Your
   Ground!, Brace Yourself!, Can't Touch This!), **strike** (a sawtooth: Go
   for the Eyes!, Find Their Weakness!) and **life** (a capped bar: Never
   Surrender!, Help!, We Shall Return!). The shapes are L's own. The status
   icon names the shout.
3. **The end**: L's break, the spine snapped with it, 250 ms, when the
   bearer's own deed spent the shout; the 300 ms fade for everything else.
4. **The gifts**: C2's breath for Help!'s Health, Warrior A's energy glint for
   Never Give Up!. Neither carries gold of ours.

A moving bearer lights the plate's outer edge on the four move shouts, L's
rule for "Charge!". Incoming!, the only elite, adds Paragon A's hairline on the
bark and along the plate's inner edge. No new hex is mixed. Cost, length
and amounts size nothing.

There is no cast art: all thirteen are instant.

## Beside boards

- **Warrior L, the shouts**: the same plate, place, break, moving edge and
  bark. C adds the spine and the bark turned to an ally. One plate a body,
  shared between the two professions.
- **Warrior A and C2**: the energy glint and the breath, unchanged.
- **Paragon A, the wounds**: the gold and the elite hairline. The
  spine rule moves from the spear to the voice.
- **Paragon B, the throws**: nothing shared but the gold. B is never on an
  ally, C never on a foe.
- **Warrior B, the stances, and the bonds**: weighed for the worn look and
  left. A stance is one's own and a bond has a holder to point at; a shout
  is said once and then carried, which L's plate already says.

## The thirteen

Rows 1 to 13 of the board, in slice order.

1. **Fall Back!** (`paragon.fall-back`, `:317`; 10 energy, 25 s). 33%
   faster and Health while moving, 8.8 s, ends when the bearer lands a hit.
   Order, move. The hit breaks the plate on the bearer; a miss, or a blow
   taken, ends nothing. The Health is regeneration inside the tick, with no
   event, so nothing pulses.
2. **Stand Your Ground!** (`paragon.stand-your-ground`, `:349`; 15 energy,
   30 s). +24 armor while still, 17 s, ends if the bearer attacks. Order,
   guard. The plate is the same standing or walking. The bearer's attack
   breaks it; a hit taken does not.
3. **Incoming!** (`paragon.incoming`, `:381`, elite; 10 energy, 25 s).
   Fall Back! without the end. Order, move, with the hairline. The bearer
   hits and the plate stays whole.
4. **Godspeed!** (`paragon.godspeed`, `:2293`; 10 energy, 30 s). 25% faster
   while enchanted, 17 s. Order, move, on every hearer. Without an
   enchantment the plate does not change: the missing enchantment ring is
   the tell.
5. **We Shall Return!** (`paragon.we-shall-return`, `:2614`; 5 energy,
   15 s). Resurrection skills restore more, 10 s. Order, life. The raise is
   the resurrection skill's own look, and it does not spend the shout.
6. **Never Surrender!** (`paragon.never-surrender`, `:1342`; 5 energy,
   20 s). Allies below 75% Health regenerate, 10 s. Order; life on those
   that qualified only. Healed past 75%, the bearer keeps it. With nobody
   hurt, the bark and no plate.
7. **Go for the Eyes!** (`paragon.go-for-the-eyes`, `:1961`; 4 adrenaline,
   4 s). The next attack has +66% critical chance, 10 s. Order, strike. The
   next attack breaks the plate, critical or not, if this shout owns it.
8. **Never Give Up!** (`paragon.never-give-up`, `:1988`; 5 energy, 20 s).
   Allies below 75% Health gain about 8 Energy. Order, then the energy glint in
   the hand of each ally that got Energy, the shouter included. No status,
   so no plate: the one shout with nothing worn after it.
9. **Make Haste!** (`paragon.make-haste`, `:413`; 5 energy, 10 s). One
   other ally is 33% faster, 17 s, until it lands a hit. Call, move, on
   that ally alone. The end is Fall Back!'s.
10. **Help!** (`paragon.help`, `:2355`; 5 energy, 15 s). One ally gains 41
    Health, and allies' spells on it cast 50% faster, 8.2 s. Call, life, and
    C2's breath under the green float.
11. **Brace Yourself!** (`paragon.brace-yourself`, `:2385`; 5 energy, 8 s).
    One other ally's next knockdown becomes 75 damage to a near foe, 13 s.
    Call, guard. When it saves, the bearer stays up, the foe takes the
    float and the plate fades.
12. **Find Their Weakness!** (`paragon.find-their-weakness`, `:2557`;
    10 energy, 15 s). One ally's next critical adds Deep Wound, 17 s. Call,
    strike. The critical breaks the plate; a plain hit leaves it whole.
13. **Can't Touch This!** (`paragon.cant-touch-this`, `:2247`; 5 energy,
    10 s). The next 4 touch skills on the Paragon fail, 20 s. Taunt, guard.
    The fourth failed touch takes the plate with the fade.

Four lines of the card read otherwise in the code, and the board follows
the code:

- "ends on a hit" on Fall Back! and Make Haste! is `endsWhenBearerHits`:
  the bearer lands one. It is never "is hit".
- Never Surrender! is +4 regeneration at rank 12; +5 is past it.
- Can't Touch This! does get one chevron, over the shouter: the renderer
  marks every same-team target of a shout, and a use names its own target,
  so the shouter wears one on every self or earshot shout.
- The worn statuses are twelve, not eleven: thirteen less Never Give Up!.

## Decisions on the open points

1. **The Paragon rally: the spine, and three calls.** The gold sits on the
   middle line of the bark and of the plate and nowhere else. Earshot and
   directed shouts share the plate and differ in the bark; the self shout
   has the plate and no bark. A second plate shape for "directed" would be
   lost at game zoom; who wears it already says who was named.
2. **Conditional reach: ours marks only who got it.** The bark goes out to
   all; the plate or the glint lands on the allies below 75%. No "refused"
   mark on the others. The renderer's chevron also sits on the shouter,
   whoever was hurt: the use itself (`skill-used`) names it. Rows 6 and 8,
   panels 1 and 3.
3. **The worn look: L's plate, one a body.** The owner is the first id,
   sorted, among the Warrior's and the Paragon's worn shouts. The break
   plays only when the shout that ended owned the plate: Go for the Eyes!
   ends at every attack, and a team of eight would otherwise crack a plate
   at each swing. Watch Yourself! keeps L's rule and always breaks.
   "While enchanted" and "while still" are not drawn.
4. **The later triggers: left to the existing looks.** Brace Yourself!'s
   foe has the damage float and Find Their Weakness!'s victim the Deep
   Wound cue. C draws only the plate's end.
5. **Reserved for the chants (D): the doubled mark**, two barks one behind
   the other and a double spine, for a word that is sung on. C never
   doubles either. Row 15, panel 4 sketches it; D settles it.
6. **The ring and the chevrons stay under the signature.** They are the
   renderer's and say "a shout" for every shout; the bark sits on the ring.

## Reads apart

- **Against the Warrior's shouts** (row 15, panels 1 and 2): by the spine.
  On the bark it is a 20 u gold line and reads at game zoom. On the plate
  it is 1.1 px: it warms the fleck and is a hint, not a name. Colour alone
  is not enough there, so the status icon carries the profession.
- **The four shapes** collapse at 1 px/u, as L's did. Nothing depends on
  them.
- **Incoming! against Fall Back!** (row 3, panel 4): one hairline, under a
  pixel at game zoom. The icon tells them apart, then the break.
- **The call against L's take** (row 15, panel 2): the take points at a
  foe and wears its hairline on the edge; the call points at an ally, gold
  in the middle.
- **Help! against a Monk's heal** (row 15, panel 3): three steel strokes in
  toward the chest against light poured from above. The only gold is the
  spine on the rim. Against Lion's Comfort, the same breath: Help! leaves a
  plate.

## The stack

- **Five shouts of two professions on one body** (row 16, panel 1): one
  plate, Fall Back!'s, the first by id. The Warrior's stitches and pennant
  keep their places.
- **Go for the Eyes! over a team of eight** (row 16, panel 2): one ring,
  one bark, eight chevrons, eight plates. The next cast, 4 s later, renews
  the plates in place and adds only the ring, the bark and the chevrons,
  which `addShoutMarks` refreshes and `MAX_SHOUT_MARKS` (64) caps.
- **Three shouters at once** (row 16, panel 3): three rings and barks, each
  at its own shouter, one plate a body.

## Floors

Row 14 puts the kit on four shipped floors. The spine never meets the
floor: it lies inside steel that is outlined in iron.

- **Heavenly ground** (`#e8dfc8`): the risk, gold on cream, held by the
  steel either side.
- **Wet sand** (`#878472`): the bark reads by its outline, the spine by
  hue.
- **Training Ground grass** (`#353926`): the bark is the brightest thing on
  the ground.
- **The hall** (`#3a3834`): steel and spine both read at once.

The plates sit on the body's own disc and never touch the floor.

## Reduced motion

As L (row 16, panel 4). The plate is still already. The bark is held at
half earshot on the renderer's still ring for 0.5 s. The breath and the
glint are one frame each. A break is the plain fade, with no slide.

## For the renderer

Checked against `origin/main` `95e6be6386` on 2026-12-24.

- **What the cast sends.** One `CombatMessage` with `cause: "skill"`, the
  shout's `skillId`, `casterSessionId` and an event per target:
  `status-applied` for the twelve, `heal` too for Help!, `energy-gain` for
  Never Give Up!. Once a status has an `onBody`, each hearer is a `marked`
  hit, the shouter included (L's finding). The impact paints the bark once,
  at `shoutedFrom`, never per hit.
- **The bark must tell the cast from a later trigger.** Three shouts fire
  later: Brace Yourself!, Find Their Weakness! and Can't Touch This!. Each
  logs through `#logFired` (`simulation.ts:7086`) as `cause: "skill"` under
  the shout's own `skillId`, so `shoutMarksFor` replays its ring and the
  impact runs again.
  - **Brace Yourself! and Find Their Weakness! need a cast test**: paint the
    bark only when a hit is `targeted` or `casterApplied` holds the shout's
    status, which only the cast has.
  - **Can't Touch This! needs none**, only because it has no bark. Each
    failed touch (`#failsTouch`) still replays its ring.
  - The other ten never fire later and need no test; on the conditional ones
    it would drop the bark when the Paragon itself is unhurt.
- **The replayed ring is today's behaviour and stays**: at the bearer for
  Find Their Weakness! (`sourceId` is the attacker, `weapon-attack.ts`),
  with a chevron on it, as the rider's `status-expired` names the bearer; at
  the Paragon for Brace Yourself! (`sourceId` is who applied the status,
  `triggers.ts`, `fire`) and for Can't Touch This!.
- **Never Give Up! and Never Surrender! with nobody hurt**: no hits. The
  bark plays at the caster through `onCaster`, as "Retreat!"'s does.
- **The plate** is `onBody`, keyed on `worn`; the moving edge on
  `OnBodyFrame.moving`. The owner test is L's `rallyOwner` over both
  professions' ids. L's six looks must use the same list, or a body under
  both wears two plates.
- **The break** plays on `spentBy` or `endedBySwing`, from the
  `status-expired` in a skill or weapon message (`guard-beats.ts:160`), and
  only when the ended shout owned the plate in the look's last worn frame:

  | shout                               | what ends it early                | read       |
  | ----------------------------------- | --------------------------------- | ---------- |
  | Fall Back!, Make Haste!             | `endsWhenBearerHits`              | break      |
  | Stand Your Ground!, Go for the Eyes | `endsWhenBearerAttacks`           | break      |
  | Find Their Weakness!                | `onCriticalHit`, `endsWhenFired`  | break      |
  | Brace Yourself!                     | `status-removed` with the save    | fade (gap) |
  | Can't Touch This!                   | the fourth failed touch, no event | fade       |
  | the other five                      | only time, or a strip             | fade       |

  A fade plays only when no other shout is left to take the plate, L's
  rule.

- **Help!**: the breath on the hit with `healed`. The float is the
  renderer's.
- **One addition, render-only: `energyGainHits`** on `ImpactArt`, beside
  `energyLossHits` (`skill-signatures.ts`). An ally's `energy-gain` makes
  no hit in `combat-feedback.ts` today; the shouter's own is already
  `frame.energy`. No wire or game-core change.

### Gaps, named

None is filled here; each is cut.

- **Health while moving**: regeneration in the tick, no event.
- **Brace Yourself!'s save**: the status is `status-removed` in the
  knocker's message, not `status-expired`, so `spentBy` is never set and it
  cannot break.
- **A failed touch**: `spell-failed` on the toucher makes no hit, and the
  touches left are on no frame field.
- **The 75% test, "while enchanted", "while still"**: the server's. Read
  only through who got the status.
- **The +66%, the faster cast, the better raise**: no field; the blow, the
  healer's cast bar and the Health bar carry them.

### Slice cut

Three slices, lane `area:render-5`, after Ranger board P, one after the
other:

- **1C1, the earshot orders (5)**, rows 1 to 5: Fall Back!, Stand Your
  Ground!, Incoming!, Godspeed!, We Shall Return!. It opens the kit: the
  spine on L's bark and plate, the four shapes, the shared owner, the break
  and the moving edge.
- **1C2, the conditional and the adrenal (3)**, rows 6 to 8: Never
  Surrender!, Go for the Eyes!, Never Give Up!. It adds `energyGainHits`.
- **1C3, the directed four and the self shout (5)**, rows 9 to 13: Make
  Haste!, Help!, Brace Yourself!, Find Their Weakness!, Can't Touch This!.
  It adds the call, the taunt and the cast test above.

## The Paragon board plan

Unchanged from A (`5273-steel-spears-study.md`, § The Paragon board plan).
C's thirteen are every Command `shout`; D has the other six. Later boards
take from C: the spine as the gold's place on any spoken skill, the call
for any directed shout, one plate a body, and the doubled mark for chants.

## Open points

1. **The spine on the plate at 1 px/u** is 1.1 px. If the developer finds
   it lost in the browser, it can widen to 1.5 u; it does not move to the
   edge, which is the elite's.
2. **The replayed ring** at a later trigger (Brace Yourself!, Find Their
   Weakness!, each failed touch on Can't Touch This!) says "a shout" when
   nobody shouts. It is not new and not C's; if it reads wrong in play, the fix is
   in `shoutMarksFor`, on its own card.
3. **Brace Yourself!'s save** would read better as a break. That needs
   the removal told apart from a strip, on its own card.

## Out of scope

- Any `.ts` under `apps/web/src/render`; the slices build it.
- Board D (the chants and the refrain), Leadership and Motivation.
- The renderer's own ring, chevrons, floats, condition cues, status icons
  and speed marks.
- Any game-core, catalog or wire change.
