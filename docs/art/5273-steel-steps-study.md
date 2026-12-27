# Steel steps study: Deadly Arts board H, the stepping hexes and the signets

Part of epic #5273, the Assassin slice: the eighth Assassin board
(`5273-steel-daggers-study.md` § The Assassin board plan, "H, the stepping
hexes and the signets (9)"). It settles the three Deadly Arts hexes that
shadow step on cast (Shadow Prison, Shadow Fang, Dark Prison), the four
signets (Toxic Shock, Shadows, Sadist's, Deadly Corruption), Way of the
Empty Palm and Deadly Paradox, and with them **steel's shadow step**, which
Shadow Arts (board I) and G's two triggered steps inherit. Built by
`scripts/assets/5273-steel-steps-study.mjs` on
`scripts/assets/steel-step-vocab.mjs`, which stacks on G's hex vocabulary
and borrows the palm, the dual's ghost, the drop and Impale from F's.

**The counts hold**: 3 + 4 + 2 = 9. Signet of Twilight and Signet of Malice
have no attribute and stay on K.

**Checked first.** Nothing in the renderer plays on `shadow-stepped`: it
sets `stepped` (`combat-feedback.ts:462`), `resolveStrike` turns that into
the frame's `step {from, to}` (`arena-scene.ts:5588`), and only a signature
that draws `step` shows it, today Consume Corpse (`dark-corpse.ts`).
`stepOf` (`skill-signatures.ts:218`) gives no step under three body radii
(`JUMP_RADII`, `cape-motion.ts:53`). Fang's return is a second message with
one `shadow-stepped-back` event (`simulation.ts:10534`), which only the
combat log reads (`combat-readouts.ts:95`). Toxic Shock without Poison and
Deadly Corruption without a dual send nothing past `skill-used`; a damage or
a heal of 0 sends no event either (`effects.ts:2167`, `:699`).

![Board H](5273-steel-steps-study.png)

## Family language

Row 0.

- **The step.** Her shadow is cut in two where she leaves and shuts on her
  where she lands; nothing is drawn between. At `from`: a body-wide charcoal
  shape cut along the way she went, the halves slipping apart to slivers. At
  `to`: two thin shells, from r+7.5, shut on her rim by 110 ms and fade.
  Steel on the cut, hard edges, no smoke. 250 ms.
- **Three tips on G's scar.** One link hung off the cut (Dark Prison), two
  links and the elite hairline (Shadow Prison), a charcoal tooth with a steel
  tip pointing out (Shadow Fang).
- **The signet.** An iron band closing on the main dagger through the cast, a
  gold line growing in it: the Warrior's collar and the Paragon's clasp in
  her own weapon. What lands is its **brand**, iron ring and gold line on the
  foe's near side, with what the signet read drawn out of it.
- **Hers.** An open hand at her right shoulder (Empty Palm); cord round both
  daggers (Paradox).

Palette: E's charcoal with G's motion-grey rim, steel edge, iron and gold on
the signet, wound red on Sadist's and Corruption, the renderer's poison cue
green on Toxic Shock's beads only.

## Beside boards

- **A**: the daggers at rest and the thrust. **D**: the hand back, not used:
  a signet's cast is the band's.
- **E**: the hones and hairline. Its lower right stays the hones'.
- **F**: `paintPalm`, the dual's ghost; Impale beside Corruption; its rule
  that a missing mark is the miss.
- **G**: the scar, its slots, the haste at the left shoulder. H changes none.
- **C (Warrior signets)**: `steel-signet-vocab.mjs` holds a charge in the
  blade until an attack spends it. H's four spend at once, so they take the
  collar's look and not its bead.
- **I and G2**: import `steelStep(S)` whole and copy nothing.

## The nine

Rank 12, `packages/game-core/src/skills/catalog/assassin.ts` and
`skills/statuses/assassin.ts` on `origin/main` `56cada89ac` (2026-12-25).

| Row | Skill                         | Type, numbers                                                                                      | What H draws                                                        | Keys                               |
| --- | ----------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ---------------------------------- |
| 1   | Shadow Prison (elite)         | hex, 5e, 0.25 s, 15 s; steps, 66% slower 5.8 s (`:1303`)                                           | the step; the scar with two links and the hairline                  | `step`; worn                       |
| 2   | Shadow Fang                   | hex, 10e, 0.25 s, 20 s; steps, 10 s, then she returns and a Deep Wound 17 s (`:2328`)              | the step; the tooth out; at the end the tooth driven in             | `step`; worn; `OnBodyEnd`          |
| 3   | Dark Prison                   | hex, 10e, 0.25 s, 30 s; steps, 33% slower 5 s (`:2560`)                                            | the step; the scar with one link                                    | `step`; worn                       |
| 4   | Signet of Toxic Shock         | signet, 1 s, 15 s; 82 to a poisoned foe (`:1541`)                                                  | the band; the brand with three beads forced out                     | `cast`; `damage`                   |
| 5   | Signet of Shadows             | signet, 1 s, 15 s; 29, or 80 if Blind (`:2064`)                                                    | the band; the brand with two shadows, four if Blind                 | `cast`; `damage`, `firstCondition` |
| 6   | Sadist's Signet               | signet, 1 s, 8 s; she gains 34 per condition (`:2466`)                                             | the band; its line red, three drops run in, on her                  | `cast`; `healedFor` on the caster  |
| 7   | Signet of Deadly Corruption   | signet, melee, 1 s, 12 s; after a dual 29 per condition, at most 130 (`:2987`)                     | the band; the dual's ghost, the brand, three veins                  | `cast`; `damage`                   |
| 8   | Way of the Empty Palm (elite) | enchantment, 5e, 0.25 s, 10 s; off-hands and duals free, 45% faster recharge, 13 s (`:2700`)       | the half-closed hand; open and lit through an off-hand or a dual    | worn; `castSkillId`                |
| 9   | Deadly Paradox                | stance, 15e, no cast, 10 s; attack skills disabled 10 s, Assassin skills 33% faster 13 s (`:2747`) | the daggers corded 10 s, then loosed; streaks through a faster cast | worn; `startedAt`, `castSkillId`   |

## Decisions on the open points

1. **Steel's step is two ends and no path.** A line between them would say a
   dash or a shot. The cut's direction is the only pointer from one to the
   other. It keys on `step.from` and `step.to` alone, so any skill that steps
   can take it. Below three radii there is no `step` and nothing is drawn:
   there was no distance to cut through. `#stepBeside` lands her two radii
   from the foe on the side she came from, facing them, or on the foe itself
   when that spot is blocked; the shells are then on the foe's place and still
   hers.
2. **The step first, then the mark.** Both come in one message. The step
   plays at once; the scar waits 120 ms from `startedAt` and springs open in
   100 ms, not G's 300: it is what she did on arriving. The two Prisons differ
   by one link and the hairline, 33% and 66%, and in nothing else.
3. **Shadow Fang waits, then bites.** Worn, the tooth points away: a blade
   not yet turned. No tether to where she stood: the frame does not keep the
   place, and showing the foe where she will be gives away more than the
   skill's text does. Any end, a strip included, is the same: the tooth turns
   and is driven in, 300 ms, and the Deep Wound cue is the renderer's. Her
   return is the same step the other way and needs a hook (gap 1).
4. **A no-payoff signet lands nothing.** The cast plays, the band is let go,
   and no brand appears. `emptyTarget` could draw a failed brand; it would
   look like one that worked. This is F's rule.
5. **Her two own are places, not effects.** The hand sits at her right
   shoulder, the one place E and G left free, and opens while an off-hand or
   dual is in her hands. A lead leaves it closed, since a lead still pays.
   Paradox binds the daggers for its fixed 10 s; the bar's locks stay the
   bar's (F gap 2), and the cord is how a foe sees it.
6. **Reads apart and the stack**, and 7. **floors and load**: below.

## Reads apart

Row 10.

- **The fourteen scars**: a link has a hole; the tooth is the only wide,
  solid tip that points out. Scorpion Wire is a line with a barb.
- **Consume Corpse's step**: soft shade, rising smoke, violet, tufts at the
  landing. Steel's is hard halves sheared along the way she went.
- **Augury of Death's point** always faces in; the tooth faces out until it
  fires.
- **Corruption's veins** are the Assassin's only red that runs inward; a
  steal's drop hangs on the foe.
- **Eight landings**: the shells turn with the way she came; the scars are
  screen-fixed. Landing from below, she covers the scars while she stands
  there.

## The stack

Row 11. Slots are G's eleven in catalog order, then Shadow Prison, Shadow
Fang and Dark Prison, four shown at most, so none of G's moves. Three
Assassins stepping to one foe make three cuts, three landings and three
scars; one Assassin casting all three steps once, since from beside the foe
she no longer moves far enough. Eight steps in one second are eight pairs of
small shapes for 250 ms, with no lines across the field. On her, the cords,
hones, haste and hand each keep their own place. The bar line (#5883): the
shells (r+7.5) and the hand stay inside r+8; the links and the tooth hang
below the body.

## Floors

Row 12. Heavenly ground and wet sand: the charcoal carries the step and the
scars. Training Ground and the hall: the charcoal sinks, and the grey rim
draws the shape with the steel cut the brightest line on the ground.

## Reduced motion

Row 13. The step is two stills held 250 ms, no slip and no closing. The scar
is whole at once, with no delay. The band is shut from the start of the cast;
the brands, beads and drops are single stills. The hand and the cords are
states and change at once; the faster cast's streaks are not drawn.

## For the renderer

Checked against `origin/main` `56cada89ac` on 2026-12-25. None of the nine
has a signature.

- **The step: an `ImpactArt` on the three hex ids.** `takes` returns
  `strike.stepped`, so Fang's end message, which carries the Deep Wound under
  the same id, keeps the generic marks. `emptyTarget` is set. Paints `step`
  only, nothing on the hit; `stepBounds` covers `from`. The step is its own
  export, for I and G2.
- **The scars: G1's `onBody` on three more status ids.** `scarsOf` takes H's
  order (`SCAR_ORDER`). The landing is from `startedAt` + 120 ms over 100 ms
  while `renewedAt` is null, whole after that.
- **Fang's end: the scar's `OnBodyEnd`, 300 ms.** Played on every end;
  `spentBy` is not read. A dead body plays none (`arena-scene.ts:6244`).
- **The signets: `cast` and `impact` on the four ids.** `cast` reads the
  beat's `progress`; the band sits on the main dagger, behind `hand`. Toxic
  Shock and Corruption land when the hit has `damage`; a hit already proves
  the Poison or the dual. Shadows shows four shadows when `firstCondition` is
  `blind` (gap 3). Sadist's lands on the caster's own hit, `healedFor` over 0.
- **Empty Palm: an `onBody` on `way-of-the-empty-palm`.** Open while
  `castSkillId` names a skill whose `attack.chain.role` is `off-hand` or
  `dual`. Needs F2's `paintPalm` (#5964).
- **Paradox: an `onBody` on `deadly-paradox`.** Bound until `startedAt` +
  10 s, then loose. Streaks while `castSkillId` names an Assassin skill. The
  daggers are placed from `facing`, as `weapon-mark-geometry.ts` places them;
  `tip` gives only one.

### Gaps, named

1. **`shadow-stepped-back` is unread by the renderer.** Fang's return, and
   board I's returning skills, need it to set `stepped`, and a flag for a
   strike that only steps its caster and hits nobody. A render change, in H1.
2. **No `from` after the cast.** `OnBodyFrame` cannot say where she will
   return to. Accepted (decision 3).
3. **`ImpactHit` holds one condition.** A Blind foe with an earlier condition
   shows two shadows, not four. A `conditions` list is a render card.
4. **No event for a free cost or a faster recharge.** Accepted: the hand
   reads her cast instead.
5. **A no-payoff signet is silent.** Accepted (decision 4).
6. **`worn` names no source**, G gap 5. Accepted.

### Slice cut

Lane `area:render-4`, after G3 (#5993), three slices:

- **H1, the step and the three hexes (3)**, rows 1 to 3: the step's export,
  the three tips, Fang's end and the return (gap 1).
- **H2, the four signets (4)**, rows 4 to 7: the band, the brand and what
  each draws out.
- **H3, her two own (2)**, rows 8 and 9.

When H1 ships, G2's two payoffs (#5992) take the step in one line each.

## Out of scope

Any `.ts` under `apps/web/src/render`; any catalogue, status or wire change;
the halo; G's eleven beyond their mark; Shadow Arts (I, J) and no attribute
(K) beyond inheriting the step; the status icons; the combat log.
