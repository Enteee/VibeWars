# Steel crits study: Critical Strikes board D, the crit attacks and the touches

Study for #5273's Assassin slice, board D (#5918): six dagger attacks,
one touch and one worn skill of Critical Strikes. It is the fourth
Assassin board and the first outside Dagger Mastery. It stacks on board
A (`5273-steel-daggers-study.md`, the chain), B
(`5273-steel-duals-study.md`, the duals) and C
(`5273-steel-offhands-study.md`, the off-hands out of order), takes
their thrust, landing, notch, bolt and band rules unchanged, and adds
three things: what a critical looks like when it is the skill's point,
an open hand, and an eye worn on the body. It is a study: a doc, a board
and the script that regenerates the board; nothing here is in the game
yet.

- Board: `5273-steel-crits-study.png` (1076 x 5520, 1287 KB), drawn by
  `scripts/assets/5273-steel-crits-study.mjs` at 2 px/unit (bodies
  28 px), with close-ups at 2.6x and game-zoom panels at 1 px/unit.
- Kit: `scripts/assets/steel-crit-vocab.mjs`, stacked on C's
  `steel-offhand-vocab.mjs` and through it on B's, A's and the
  Warrior's. It changes nothing it borrows.
- Skills: `packages/game-core/src/skills/catalog/assassin.ts`, line
  numbers from `origin/main` `e3f7f1aa6d` (the issue's).

## Family language

A dagger attack's near side is full: the thrust, the notch or the latch,
the renderer's gold star, B's second star, E's crit flash. The far side
of the foe is empty floor. D puts the critical there.

- **The run-through** (every `critical` on D's six attacks). The blow
  went all the way in, so A's shadow comes out behind: a charcoal
  `#24262e` sliver on the floor from r+1 to r+8, 5.6 u wide at the foe
  and a point away from it, along the blade's own line, with A's edge as
  a 0.6 u rim. Ground art, under every body. No star and no gold. It
  grows outward over the first 80 ms and fades with the shadow.
- **On a dual**, `critical` is one flag for the body and does not say
  which blade, so there is one sliver, on the landing's inward normal,
  between the two blades.
- **The fork**: two slivers, one on each blade's line. Only Critical
  Strike has it, because only there are both blades sure to have crit.
- **The palm** (Palm Strike). An open hand, fingers up the screen,
  5.8 u across the palm: A's charcoal as a glove with A's edge round it.
  Held at the off hand through the cast, then laid on C's bolt, three
  blur strokes behind it, no blade and no blade's shadow.
- **The worn eye** (Critical Eye). C's eye at 1.7 times the size, 4.8 u
  across the ring, dark-backed, with a lit slit. It sits on her own rim
  0.65 rad left of the bottom: down the screen, C's "mine" end.
- **The elite hairline**, A's gold, on Shattering Assault's two blades
  and on Palm Strike's bolt. Never the only read.

## Beside boards A, B and C

- **A's lead** is taken whole by Black Lotus Strike and Unsuspecting
  Strike: thrust, shadow, notch. A's glint, the blue star at the main
  hand, is Black Lotus Strike's and Critical Strike's Energy.
- **B's dual** is taken whole by Twisting Fangs, Critical Strike and
  Shattering Assault: two thrusts at one landing, the stars by `damage`,
  no latch.
- **C's bolt** is Palm Strike's land: it counts as an off-hand and no
  lead let it in, which is what the bolt says.
- **E's crit flash** already plays at the landing of every shipped
  dagger attack that crits, and plays here too. The run-through is added
  to it on D's six only. Dagger Mastery's 28 stay as shipped: a critical
  there is luck, here it is the attribute.

## The eight

Values at rank 12. "Fields" are what the look keys on.

| Skill (catalog)                     | Type, chain; cost, recharge                  | Fields                                                | Look                                                                             |
| ----------------------------------- | -------------------------------------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------- |
| Black Lotus Strike (`:47`)          | lead; 5e, 6 s                                | `damage` > 0; `ImpactFrame.energy`; `critical`        | A's lead; the glint on `energy`; the run-through                                 |
| Unsuspecting Strike (`:1042`)       | lead; 10e, 2 s                               | `damage` > 0; `critical`                              | A's lead; the run-through; nothing for the +63                                   |
| Malicious Strike (`:1003`)          | attack, no chain; 5e, 6 s                    | `damage` > 0; `critical`, forced on a conditioned foe | the main hand's thrust, no notch, no latch; the run-through                      |
| Twisting Fangs (`:220`)             | dual; 10e, 15 s                              | `damage` count; `applied` `deep-wound`; `critical`    | B's dual; D's opener (the Warrior swords board); the run-through                 |
| Critical Strike (`:960`)            | dual; 5e, 6 s                                | `damage` count; `critical`, always; `energy`          | B's dual; the fork at `damage` 2, one sliver at 1; the glint                     |
| Shattering Assault (`:2027`, elite) | dual; 10e, 6 s                               | `damage` count; `critical`                            | B's dual with the hairline; the run-through; the strips are the renderer's motes |
| Critical Eye (`:480`)               | skill, self; 5e, 30 s                        | the `critical-eye` status on her                      | the worn eye, still for 30 s                                                     |
| Palm Strike (`:1504`, elite)        | skill, touch, 0.75 s; off-hand mark; 5e, 7 s | the cast; `damage` > 0                                | the palm held, then laid on C's bolt with the hairline                           |

Row 0 is the family, rows 1 to 8 the eight in the order of the board's
titles, row 9 the alternatives rejected, row 10 the reads apart, row 11
the stack, row 12 the floors, row 13 reduced motion.

## Decisions on the open points

1. **The crit: the run-through, on the far side.** Three alternatives
   are drawn once in row 9 and rejected. A star on the far rim makes a
   third gold star where stars already count blows. A latch on a
   critical is A's answer and would say step two is done. A second glint
   on the foe says the foe gained Energy.
2. **The leads.** Black Lotus Strike's glint keys on `energy` and claims
   only that she got Energy. It does not claim the hex: a critical gives
   her Energy in the same message (`landedCritical`,
   `weapon-attack.ts:412`). C's hex eye is left off for the same reason;
   the halo over the foe already says it is hexed. **Unsuspecting
   Strike's heavy blow has no mark.** The +63 is inside the one `damage`
   event, and reading the foe's Health from the snapshot would be a game
   test on the client. The float says it: about twice the number.
3. **The duals.** One gash for Twisting Fangs' two conditions: the
   opener is the Deep Wound's, and the Bleeding is the renderer's drop.
   Shattering Assault adds nothing to the motes the renderer already
   sends off the foe, up to two strips' worth.
4. **Malicious Strike: the thrust alone.** It leaves no chain mark, so an
   uncut rim is the truth: nothing here invites a follow-up. On a
   conditioned foe the run-through is there every time. It differs from
   Critical Strike by count: one blade and one sliver against two and
   the fork.
5. **Palm Strike: the bolt with the hand on it.** The bolt is what a
   following dual reads; the hand says how it got there. A palm with no
   bolt (row 9) hides that a dual may follow.
6. **Critical Eye: constant.** No wink when a critical pays. No event
   names the skill and `OnBodyFrame` has no field for a critical its
   bearer lands. The run-through and the Energy float already show it.
   It has no end beat: the eye goes with the status.
7. **Reserved for later boards.** The far side of the foe from r+1 to
   r+8, in charcoal, is a critical's: E may use it for a critical its
   enchantments cause and for nothing else. The lower left of her rim is
   Critical Eye's; E's worn marks take other places. For F, **the palm
   says "a hand" and the mark under it says the step**: Iron Palm places
   a lead (`:954`), so its palm goes on A's notch; Mantis Touch places an
   off-hand (`:1501`), so its palm goes on a latch. The hairline is not
   theirs, since neither is elite.

## Reads apart

Row 10.

- **A dual with and without the critical**: the stars do not change. The
  floor behind the foe does: nothing, one point, two points.
- **The run-through against A's own shadow**: the blade's shadow lies
  between the bodies, the run-through past the foe. The foe's body is
  always between them.
- **Against the Warrior's heavy blows**: the hammer is broad, lit and on
  the near side. D's mark is thin, dark and behind.
- **Critical Eye against C's eye**: 4.8 u with a slit on her rim for
  30 s, against 2.8 u on a bolt's end for one still.
- **Black Lotus Strike against Golden Lotus Strike**: one look, a lead
  and a glint. The run-through sets Black Lotus Strike apart when it
  crits; otherwise the bar names it.
- **Unsuspecting Strike against a plain lead**: no difference in the
  art, by decision 2. The number is the tell.

## The stack

Row 11.

- **A whole chain on one foe in 1.5 s**: a lead that crit, an answer and
  Critical Strike. The near side stacks as on A's and B's boards. Behind
  the foe the newest slivers lie over the one that is fading.
- **Two Assassins, both crit**: each sliver is on its own Assassin's far
  side, so the two also say who struck from where.
- **A foe up the screen**: Palm Strike's hand slides out of her bar band
  and stays on the bolt.
- **A foe due south**: the blade lies level under his bar band, and
  the sliver leaves level on the other side, whole.

## Floors

Row 12 shows the fork, the worn eye and the palm on heavenly ground, wet
sand, Training Ground grass and the hall. The sliver holds by its own
dark on the two light floors and by its rim on the two dark ones, which
is why the rim is 0.6 u and not the blade shadow's thinner one. The palm
does the same. The worn eye carries its own dark back.

The band rules are A's, and each piece of D's has one of its own:

1. **The run-through** is cut where it would enter any body's bar band.
   Under 2.5 u left, it is not drawn.
2. **The palm** slides to the nearest clear place, in 0.2 u steps, down,
   aside or between, 4 u at most.
3. **The worn eye** is below her band at every facing.

Measured over 360 facings at 39 u (the script prints it):

| Piece           | Facings | What happens                                                      |
| --------------- | ------- | ----------------------------------------------------------------- |
| The landing     | 37      | blocked, nothing of ours: A's figure, the foe within 18° of north |
| The run-through | 24      | left out, the foe up the screen; whole on the other 299           |
| The fork        | 25      | at least one of the two slivers left out                          |
| The palm laid   | 157     | slid, 3.8 u at most; never left out                               |
| The palm held   | 53      | slid, 1.6 u at most; never left out                               |

On those 24 facings the critical is told by the renderer's star, slide
and float and by E's flash, as on every other dagger attack.

**Load.** Four Assassins chaining in an 8v8 add at most two filled
triangles a strike, for the strike's own 0.7 s, and one still eye each.
Nothing accumulates: a new strike on the same foe replaces the old one's
still.

## Reduced motion

Row 13. As A: one frame held 300 ms, no travel, no shake. The sliver is
whole at once and does not grow. The held palm is open from the first
frame. The laid palm, the bolt and the worn eye are stills already.

## For the renderer

No wire field, no game-core change and no protocol bump. All of it fits
`chainImpact` in `apps/web/src/render/steel-daggers.ts` and two new
arts beside it.

- **The renderer's own critical stays** under all six attacks: the gold
  star (`combat-feedback.ts:880`) and the slide (`:957`). So does
  `critFlash` (`steel-daggers.ts:874`), which `chainImpact` already
  paints.
- **The run-through** is painted in `paintGround`, for a stabbed hit with
  `critical` whose landing clears, at `shadowAlpha`. It is a new
  `ChainLook` option, set on D's six only: one sliver, or the fork.
  - One hand: along `thrustOf`'s line. A dual: along the landing's
    inward normal.
  - Fork: both blades' lines when `hit.damage >= 2`; at 1 the normal,
    as any dual.
  - It starts and ends where that line leaves circles of r+1 and r+8
    about the foe, half width 2.8 u to 0, cut by `inBands`.
  - With the Assassin gone there is no thrust: along the normal.
  - `strikeBounds` already covers r+8 on every side of the foe.
- **Black Lotus Strike**: `lead` with `glint`. **Unsuspecting Strike**:
  `lead`.
- **Malicious Strike**: needs a fifth `mark`, one that draws neither
  notch nor latch nor second star. `handsOf` already gives an attack
  with no chain the main hand.
- **Twisting Fangs**: `dual` with `payoff: opener`, which keys on
  `applied` `deep-wound`. **Critical Strike**: `dual` with `glint` and
  the fork. **Shattering Assault**: `dual` with `elite`;
  `removedEnchantments` draws nothing of ours.
- **Palm Strike**, two hooks:
  - `cast`: the palm at the off hand, from `CastFrame.feet` and
    `facing`, opening over the cast. Only her own band is known there.
  - `impact`: the targeted hit with `damage` > 0, `latchOf` at
    `landingOf` with the hairline, then the palm 1 u out from the
    landing, slid clear, for A's 400 ms and fade. The Crippled cue is
    the renderer's.
  - `handsOf` returns the main hand for it, since it has no `attack`:
    pass `OFF_HAND`.
  - It is no attack, so it is never blocked and has no gold star; its
    signature replaces the renderer's burst.
- **Critical Eye**: `onBody` on `critical-eye`, `paintOver`, from
  `OnBodyFrame.at` alone. No `impact` and no `end`. `casterApplied` is
  not needed: the status is on the snapshot.

### Slices

Lane `area:render-4`.

- **D1, the six dagger attacks** (rows 1 to 6): the run-through, the
  fork and the chainless mark.
- **D2, Palm Strike and Critical Eye** (rows 7 and 8): the palm, its
  slide, the worn eye. Needs nothing of D1.

## Gaps

Each needs data the client lacks. None is asked for; each is cut.

- **Which blade of a dual crit**: `ImpactHit.critical` is one boolean.
  One sliver on the normal claims no more than that.
- **Whether Unsuspecting Strike's condition held**: no field.
- **Whether Black Lotus Strike's Energy came from the hex**: `energy` is
  one boolean on the frame. The glint claims only the Energy.
- **A critical landed by Critical Eye's bearer**: not on `OnBodyFrame`.
- **The off-hand mark Palm Strike places**: `chain-mark` pushes no event
  (`effects.ts:3212`). Not needed: a landed hit always places it.
- **"Cannot be blocked"**, on Shattering Assault: a server test with no
  field, and a blow that lands looks the same either way.

## Out of scope

- Any `.ts` under `apps/web/src/render`, and any catalogue, status or
  wire change.
- Board E (Critical Strikes' nine enchantments, hex and stance), Deadly
  Arts (F to H), Shadow Arts (I, J), no attribute (K). The board plan in
  `5273-steel-daggers-study.md` stands: Critical Strikes is 17, D's 8
  and E's 9.
- The renderer's own pieces: the figure, the pose, the gold star, the
  critical slide, the condition cues, the Energy float, the strip motes,
  the hex halo and the cast bar.
