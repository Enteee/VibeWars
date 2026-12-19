# Strength, the signets, shouts and skills: signature study (Warrior slice, board C)

Part of #5273. Board C closes the Warrior's Strength line: the twelve
skills that are neither blows nor stances, Dolyak Signet, Endure Pain,
Rage of the Ntouka, Signet of Strength, "You Will Die!", "I Will
Survive!", Signet of Stamina, Lion's Comfort, Warrior's Cunning, "I Will
Avenge You!", Flourish and "I Meant to Do That!". It stacks on board A
([`5273-steel-blows-study.md`](5273-steel-blows-study.md), the blows) and
board B ([`5273-steel-stances-study.md`](5273-steel-stances-study.md),
the stances). The board is
[`5273-steel-signets-study.png`](5273-steel-signets-study.png), drawn by
`scripts/assets/5273-steel-signets-study.mjs` from
`scripts/assets/steel-signet-vocab.mjs`, which chains on board B's
`steel-stance-vocab.mjs` and board A's `steel-study-vocab.mjs`; the doc is
the reasoning and the renderer notes.

The family's job: the four timed self-buffs read as Strength's worn
steel, quieter than a stance and apart from it, since a stance can be
worn over each. The two endless signets read as a charge held in the
weapon that breaks on the hit that spends it. The four shouts read as
steel voiced on top of the renderer's shout ring, never a second ring.
Lion's Comfort and Flourish read as a breath taken: one heal, one reload.
Every look sits on top of what the renderer already draws: the stance
band (`body-rings.ts`), the shout ring and chevron (`shout-marks.ts`),
the lock layer's panes at the hand slot (`skill-locks.ts`), the cast bar,
the knockdown pose, the health bar and the floats. None of those is
repainted.

## Family language

Board A put Steel at the chest and behind the foe, board B at the band's
back, front and diagonals. This board adds four places, and each one says
what kind of skill it is:

- **The buckle** is worn: every worn buff and worn shout hangs one small
  emblem on the band's low arc, screen-down whatever the facing, on the
  rim where the band runs (r+0.1..r+2.6), slots 0.36 rad apart, side by
  side in the order taken. A stance's marks start at r+2.5 and point out,
  so the two never cross; the buckle is smaller and lower, so a worn buff
  never reads as a stance. A new one joins the row's end, and the row
  closes up as one runs out.
- **The seal** is a signet held in the weapon: a square steel seal,
  gold-rimmed, the blade's edge lit from guard to tip. Strength's sits at
  0.62 of the blade, Stamina's at its guard (0.2) with a red core. It
  breaks on the hit that spends it.
- **The voice** is a shout: three short steel wedges flung off the band
  along the facing, r+4..r+20, inside the renderer's pale shout ring and
  under its chevron. A shout's own steel, never a second ring.
- **The breath** is drawn in: a dashed steel ring drawn round the body
  over the cast, from r+9 to r+4.5, firming as the bar fills. Lion's
  Comfort lets it go into the rim; Flourish turns it into one sweep of the
  blade at r+6.

| Role       | Hex       | Where                                                            |
| ---------- | --------- | ---------------------------------------------------------------- |
| steel      | `#c4ccd6` | the emblems, the seals, the wedges, the breath                   |
| edge       | `#eef3f9` | the lit blade, the wedges' leading edge, Cunning's point         |
| iron       | `#4a4e58` | every outline                                                    |
| iron dark  | `#262a31` | Dolyak's block, Ntouka's horn                                    |
| wound      | `#c4242f` | Endure Pain's and Stamina's cores, You Will Die's cut            |
| energy     | `#79c0ff` | board A's glint (Flourish's reload)                              |
| brass      | `#e3b341` | Strength's seal rim                                              |
| elite gold | `#d4a72c` | the elite's hairline (Ntouka, Cunning, Flourish)                 |
| spark      | `#fff6d6` | the stamp and the break                                          |
| shout      | `#9fdcff` | the renderer's shout ring and chevron, drawn here, never painted |
| pale steel | `#dfe7f1` | the renderer's stance band, drawn here, never painted            |

Common beats:

- **Taken, no cast**: the emblem appears at once with board B's pale ring
  leaving the rim, 150 ms, from the status's `startedAt`.
- **A signet's cast**: the seal pressed into the blade over the cast
  bar, from twice its size to its own, firming with the bar
  (`CastFrame.beat`). At the release it stamps: a four-point spark where it
  lands.
- **Run out or stripped**: the emblem fades with its slot, 300 ms.
- **The break**, when a hit ended a signet: the seal is thrown off along
  the facing with board B's six-point spark where it sat, 250 ms.

Adrenaline is not on the client's frame: the snapshot has none and
`adrenaline-gained` is dropped by `wireEvent`. Every adrenaline beat on
this board is cut, and board A's rule holds: weight, never a meter.

## The twelve

Rows 1 to 12, each taken or cast, worn, the payoff or the end, and the
other case. Numbers are the catalog's at rank 12.

1. **Dolyak Signet** (signet, 20 s): for 18 s, +34 armor, no knockdown,
   75% slower. No cast (0 s), so taken is the plain taking ring. The
   emblem is an iron-dark block with a yoke bar across it: the weight
   that keeps the Warrior up, the buckle's heaviest and darkest. Worn on
   the move, nothing more: the slow walk is the body's own (`moving` at
   0.25 speed). The stopped knockdown is cut (below). Under Flail, the drag
   trails behind and the block hangs low; the plain fade at the end.
2. **Endure Pain** (5e, 30 s): +258 Health for 16 s. The emblem is a
   steel boss with a red core: more to lose before it is gone. Defy
   Pain's plate (board B) says "armour" and rides the diagonals; the boss
   sits on the buckle. The +258 is the renderer's health bar, its maximum
   rising and falling back at the end; no look reads it.
3. **Rage of the Ntouka** (elite, 5e, 15 s): gain 6 adrenaline; for 8 s
   each adrenal skill recharges 3 s longer. The emblem is a horn,
   iron-dark, lit on its curve, gold-haired for the elite. The gain is
   cut. Worn: the horn holds still. An adrenal skill used: a short iron
   hook flicks over the horn, 200 ms, read from its trigger's own
   `recharge-lengthened` on the bearer (below). A non-adrenal skill: no
   event, nothing.
4. **Signet of Strength** (signet, 1 s cast, 45 s): the next 13 attacks
   deal +5. The cast is the press and stamp up the blade. Worn: the seal
   at 0.62 of the blade, the edge lit. It holds one state: the count is
   not on the wire. The 13th attack spends it: the break, from
   `endedBySwing` for a plain swing or `spentBy` for an attack skill.
   Every other attack draws nothing of ours; the +5 is in the float. The
   status is endless (`endsAt: null`), so there is no run-out fade.
5. **Signet of Stamina** (signet, 0.25 s cast, 20 s): +250 maximum
   Health, ending on the first hit. The same press, so quick it is the
   stamp, at the guard. Worn: the seal at the guard with a red core. The
   first hit breaks it (`endedBySwing` or `spentBy`); a miss leaves it.
   Both signets at once sit apart on one weapon, Strength up the blade,
   Stamina at the guard, and the lock layer's pane sits at the other hand.
6. **Warrior's Cunning** (elite, 10e, 60 s): for 9.8 s melee attacks
   cannot be blocked. The emblem is a slim steel point through a broken
   iron bar: past the block. The point turns with `facing`, the bar stays
   square to the rim: the only emblem that moves, as the only one that is
   about where the blows go. A swing at a blocking foe lands; the
   renderer's block never plays (no `attack-blocked` arrives), and nothing
   of ours draws on the hit. Under Tiger Stance the claws stand at the
   band's front and the point at the buckle, apart.
7. **"You Will Die!"** (shout, 5e, 15 s): 3 adrenaline if the foe is
   under 90%. The shout: the renderer's ring and chevron, and inside the
   ring the voice flung toward the target, 300 ms. The mark: a steel wedge
   stood in the targeted foe's chest, point in, a red cut across it,
   400 ms; the foe is the hit with `targeted`. It fades with the chevron.
   A foe over 90% gets the same mark (open point 1, below).
8. **"I Will Survive!"** (shout, 5e, 30 s): +3 regeneration per condition,
   for 9.8 s. The shout, then the stitches on the buckle: one steel
   staple per condition the body wears, counted from `worn`, at most
   three. A condition cured, a stitch less, at once. With none, the status
   is still worn and one empty staple outline holds the slot: nothing to
   mend. The regeneration pips are the renderer's; the stitches say why.
9. **"I Will Avenge You!"** (shout, 5e, 45 s): per dead ally, 10 s of +6
   regeneration and 25% faster attacks. The shout, and from the band a
   thin steel thread to each dead ally within compass range, lit where it
   meets the body, 400 ms. Worn: two crossed blades on the buckle with
   the shout's voice tick, the same blades for one ally or four; the look
   never scales. No ally dead: no status, no threads, no blades; the
   renderer's ring and chevron and our voice play alone.
10. **"I Meant to Do That!"** (shout, 5e, 8 s, usable while down): 5
    adrenaline if knocked down. Down: the shout's ring and chevron, and
    the rise: two steel chevrons standing off the floor under the lying
    Warrior, pointing up, climbing a little and going, 400 ms. Keyed on
    the render-only `casterDown` (below). The lying pose is the
    renderer's, untouched. Standing: only the voice and one small chevron
    at the band's front. At game zoom the rise is the brightest thing on
    a fallen body. The adrenaline is cut.
11. **Lion's Comfort** (4 adrenaline, 1 s cast): signets disabled 12 s;
    healed for 98; 2 adrenaline. The cast is the breath in, the dashed
    ring from r+9 to r+4.5 firming with the bar. The heal lets it go into
    the rim, 300 ms, under the renderer's green float, from the hit's
    `healed` at the caster. The signets disabled are the lock layer's grey
    pane, its own; a worn Signet of Strength keeps its seal, as a
    disabled signet is not ended. At full health, the same breath out:
    `healed` counts the heal event, not the Health it gave.
12. **Flourish** (elite, 5e, 1 s cast, 8 s): attack skills recharged; 6
    Energy per one. The same breath in. The release: the blade's lit edge
    carried once round the body at r+6, from the facing back to it, with
    a gold hairline behind the head, 300 ms. With an attack skill
    recharging, board A's glint at the hand as the sweep closes, from
    `energy`; the recharges send no event, so the glint is all of it.
    None recharging: no Energy, no `energy`, the sweep alone.

## Reads apart

At 1 px/unit (row 14, first panel): the buckle low on the rim, the seal
on the blade, a stance's stride behind the band, a Mesmer charm on its
top. Four places, so a worn buff never reads as a stance and a signet
never as either. Within the buckle the six emblems differ by silhouette
(block, boss, horn, point, staples, blades) and Cunning alone turns.

Apart from board A: a blow is at the chest for one frame; the voice is
flung from the band and gone in 300 ms. Apart from board B: the spend's
spark is shared, but board B's leaves the band bare, the break leaves the
blade bare.

## The stack

Four worn, both seals and Frenzy's teeth, enchanted and hexed (row 14,
second panel, 2.6x): the buckle stays at r+0.1..r+2.6, under the brass
ring (r+2.5..r+4) and the hex halo; the brass stays whole over it. The
seals ride the blade, so nothing reaches the health bar (r+8..r+12
above) at any facing. With six emblems the row spans 1.8 rad of the low
arc, still clear of board B's stride at the back and teeth at the front.
The cast bar and the lock layer's panes are untouched.

## Floors

Row 13, the kit (the worn row, both seals, the voice, the rise) on the
palest and darkest shipped floors.

- **Heavenly ground** `#e8dfc8`: pale steel is the family's risk. The
  iron outlines carry the seals and the wedges; Dolyak's block and the
  horn are the darkest marks and read best; the boss's red holds.
- **Wet sand** `#878472`: the iron outline is the mark, the steel a fill.
  The stitches read by their iron under-stroke; the boss's red is the
  warmest thing on the panel.
- **Training Ground grass** `#353926`: the steel and the lit edges carry
  everything; the iron-dark block sinks a little and its steel bar draws
  it (the dark-decals rule, #5273 QA).
- **The hall** `#3a3834`: the darkest floor and the family's best. The
  seals and the wedges are the brightest steel on the panel; the horn
  needs its lit curve here, and has it.

## Reduced motion

The emblems and the seals are stills. The press, the breath and the
sweep are cut to their last frame held 300 ms; the break is one frame,
its spark; the voice is one still fan; the threads draw whole. The
taking ring is cut. Nothing shakes the camera or the body.

## Slices

The twelve split in two, along the grammar they need:

- **C1, worn and signets** (6): Dolyak Signet, Endure Pain, Rage of the
  Ntouka, Warrior's Cunning, Signet of Strength, Signet of Stamina. It
  builds the buckle and the seal and reads `endedBySwing`, which board B
  already adds. Ntouka's hook needs the `recharge-lengthened` reader;
  if that is more than C1 should carry, the hook is cut and the horn
  stands alone.
- **C2, shouts and breaths** (6): "You Will Die!", "I Will Survive!",
  "I Will Avenge You!", "I Meant to Do That!", Lion's Comfort and
  Flourish. It builds the voice and the breath, and adds `casterDown` and
  the fallen-allies read. It follows C1, as I Will Survive and I Will
  Avenge You hang on C1's buckle. Tactics (board L) and the no-attribute
  shouts (board M) inherit the voice from it.

## For the renderer

Checked against `origin/main` `packages/game-core/src/skills/statuses/warrior.ts`,
`effects.ts` and `simulation.ts`, `packages/game-session/src/wire.ts`,
`apps/web/src/render/combat-feedback.ts`, `skill-signatures.ts`,
`shout-marks.ts`, `skill-locks.ts` and `signatures/warrior.ts` on
2026-12-19.

- **The worn buffs and worn shouts are `onBody` for their own status**
  (`dolyak-signet`, `endure-pain`, `rage-of-the-ntouka`,
  `warriors-cunning`, `i-will-survive`, `i-will-avenge-you`), keyed on
  `statusId`, `paintOver`, under the bars. The buckle's slot order is the
  order of `startedAt` among the body's buckle statuses, so one emblem's
  slot is known from the frame alone. Cunning's point keys on `facing`.
  The taking ring keys on `startedAt` (150 ms).
- **The seals are `onBody` too** (`signet-of-strength`,
  `signet-of-stamina`), placed on the weapon pose's blade. Both are
  endless (`endsAt: null`). Their end is an `end` beat: `endedBySwing`
  (a plain swing's `cause: "weapon"` message, as board B adds it) or
  `spentBy` (an attack skill's message) plays the break; anything else
  (a strip) is the fade.
- **A signet's cast** keys on `CastFrame.beat`; the stamp is the cast's
  last frame. Lion's Comfort's and Flourish's breath is the same beat.
- **The shouts sit on the shout ring.** `shoutMarksFor` already draws the
  ring (r to `AREA_EARSHOT / 2`, 300 ms) and the chevron (1 s, its foot
  at r+14) for every shout; the voice is our `impact` at the caster, in
  the ring's colour family but steel, and never draws a ring of its own.
  You Will Die's mark is the `impact` on the hit with `targeted`.
- **I Will Survive's stitches** count the condition ids in
  `OnBodyFrame.worn`, capped at three, drawing the empty staple at zero.
  A count of states the frame carries, not an amount.
- **Lion's Comfort's heal** plays from the hit's `healed` at the caster
  (`onCaster`). Its `skill-disabled` events are already the lock layer's,
  drawn as the default `lock` pane on the caster; this board adds
  nothing there and does not end the seals.
- **Flourish's glint** keys on `ImpactFrame.energy`. `gainEnergy` pushes
  no event for 0 and `recharge-others` sends none, so with nothing
  recharging the sweep plays alone.
- **Three render-only reads, no wire change:**
  - `ImpactFrame.casterDown: boolean`, read once from the caster's
    `knockdownRemaining > 0` in the snapshot as the strike is added, as
    `enchantments` is read. Knockdown lasts 2 s or more, so the read is
    sure. I Meant to Do That's rise.
  - `ImpactFrame.fallen: readonly Point[]`, the feet of the caster's dead
    allies within compass range, read once from the snapshot (`dead`,
    `team`, position) as `castCorpses` reads corpses. I Will Avenge You's
    threads; the server applies the status from the same rule, and the
    look draws threads only when the status arrived.
  - A `recharge-lengthened` reader: the trigger message under
    `warrior.rage-of-the-ntouka` reaches the client (kept by `wireEvent`)
    with no `skill-used` and no hit, so no impact plays today. A small
    reader, as `skill-locks.ts` reads `skill-disabled`, hands the bearer
    a 200 ms hook. Nothing in `render/` reads the event yet.
- **Cut, with the reason:** every adrenaline gain (Ntouka, You Will Die,
  Lion's Comfort, I Meant to Do That: not on the frame, dropped by
  `wireEvent`); Signet of Strength's count (`attacksMadeLeft` is not on
  the wire: a status goes out as id and times); Dolyak's stopped
  knockdown (a prevented knockdown returns with no event, and Dolyak is
  not spent by it: a new event would be a wire change); You Will Die's
  90% condition (a snapshot read near 90% can disagree with the server's
  tick, and the only thing it gates is the cut adrenaline); the armor,
  the max Health, the +5, the regeneration and the Energy amounts (the
  catalog's, not the frame's; Endure Pain's and Stamina's Health is the
  health bar's own maximum).
- Reduced motion: the taking ring is cut; the press, breath and sweep
  are their last frame held 300 ms; the break one frame; the voice one
  still fan.

## Out of scope

Strength boards A (the blows, #5441) and B (the stances, #5448); the
other Warrior lines (Axe, Hammer, Swordsmanship, Tactics, no attribute);
the renderer's shout ring and chevron, lock layer, band, streaks,
knockdown pose, health bar and floats themselves; sound, mechanics and
game code.
