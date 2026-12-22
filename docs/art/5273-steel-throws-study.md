# Steel throws study: Spear Mastery board B, the throws and their riders

Study for #5273's Paragon slice, board B: the twelve Spear Mastery attacks
that are not board A's wounds. It is the second Paragon board and stacks
on board A (`5273-steel-spears-study.md`, the wounds) as Assassin B stacked
on Assassin A: it takes A's javelin, smear, bite, standing spear and band
rules unchanged and adds only what the riders need. It is a study: a doc,
a board and the script that regenerates both; nothing here is in the game
yet (`apps/web/src/render/signatures/paragon.ts` is an empty table, and
`steel-spears.ts`, which slice 1A opens, is not on `origin/main`).

- Board: `5273-steel-throws-study.png` (1076 x 6292, 1868 KB), drawn by
  `scripts/assets/5273-steel-throws-study.mjs` at 2 px/unit (bodies
  28 px), with game-zoom panels at 1 px/unit.
- Kit: `scripts/assets/steel-throw-vocab.mjs`, stacked on A's
  `steel-spear-vocab.mjs` (and through it the Warrior's whole kit, with
  E's breaker) and holding Ranger A's `steel-arrow-vocab.mjs`, Ranger B's
  `steel-interrupt-vocab.mjs` and Ranger C's `steel-volley-vocab.mjs` for
  what it borrows. It changes nothing it borrows.
- Skills: `packages/game-core/src/skills/catalog/paragon.ts`, line
  numbers from `origin/main` `b9f061013c` (the issue's, unchanged from
  A's).

The epic's Steel line is "white steel, motion blur, … dervish sand". A
spent it on the flight and the wound. B spends nothing new: every rider
is a payoff on A's bite or a change to A's flight, and it is drawn only
when the frame really says it happened.

## Family language

**The one idea: the rider rides A's bite.** A spear attack with a rider
is A's throw with one more thing, and that thing is keyed on one real
field. Where the field is empty the look is A's. Where no field exists
the look is A's and the study says so. Four beats, A's three and one
more:

1. **The flight** is A's: the javelin's shaft behind the sprite's head,
   the 30 u smear, the gold on the head's and the smear's spines. Two
   riders change it: **the element head** (Spear of Lightning, Blazing
   Spear) tints the blade, waist to tip, in the element's own colour and
   runs the smear's two long edges in it, the gold spine kept; **the long
   smear** (Mighty Throw) is A's smear at three times its length, 90 u,
   never trailing past the hand it left, with Ranger C's call ahead to
   the aim point.
2. **The land** is A's bite: the renderer's gold star, two heavy chips,
   the 2 u iron dot and the 22 u standing spear, clamped under every
   body's r+8 line in its column. B adds no new land.
3. **The payoff** rides the bite, one per real field:
   - **the entry spark** (lightning): five short sparks in Air's pale over
     Air's glow thrown back from the entry along the flight, and a 3 u
     pale star on A's iron dot;
   - **the brand** (Blazing): Ranger A's three tongues at the entry, keyed
     on `burned`, handing over to the renderer's Burning cue;
   - **the daze** (Stunning): Ranger B's three stars in `#fff3b0` from the
     entry up to the head, keyed on `applied` holding `dazed`;
   - **the spear pin** (Disrupting): Ranger B's pin at the near hand, the
     spark and the two ticks, with A's standing spear through the hand
     in place of the arrow's vaned shaft, keyed on `interrupted`;
   - **the breaker** (Wild Throw): Warrior E's three arcs of the foe's
     pale ring thrown off along the flight, keyed on `removedIds` holding
     a stance;
   - **the holy splash** (Holy Spear): a steel **spoke** from the struck
     spirit's chest to each splashed foe's chest and **the holy feet**, a
     low white flash in Holy's white inside Holy's warm edge under each,
     keyed on the splash hits existing.
4. **Nothing**, said plainly, where the frame has nothing: Harrier's
   Toss, Unblockable Throw, Wearying Spear's price, Spear of Redemption's
   miss and Swift Javelin's cause. The bar names the skill.

**The gold's one place holds** (A's decision 1): the head's spine and the
smear's spine in the air, nowhere else. The element tints go beside it,
on the blade and the smear's edges, never on the spine; Holy's white goes
under the splashed feet, never the Paragon gold. Nothing new is mixed:
the lightning is the Air study's pale `#e9e2ff` and glow `#a77bff`, the
fire is the renderer's flame `#ffa657` and tip `#ffe890` (Ranger A's
`ARROW.flame`, the Burning cue's own), the feet are the Holy study's
core `#fffaf0`, light `#ffe9b0` and edge `#a87a2a`.

**Timing.** The flight beats live with the sprite. The bite is A's
0.35 s and its 300 ms fade; every payoff 400 ms, then the renderer's
cues (Dazed, Burning, the stance ring's fade, the Weakness cue) are the
read. The long smear and the call live with the sprite and die with it.

**No cast art.** Harrier's Toss, Mighty Throw and Unblockable Throw have
a 1 s activation and Disrupting Throw 1/2 s; `castGlow` stays silent for
attack skills and the scene stops before the signature cast (A's gaps).
The renderer's throw pose is the wind-up. Cut here as A cut it.

## Beside boards A and the Rangers'

- **Board A, the wounds**: everything here lands on A's bite, and A's
  clamp, clip and timing are taken as they are. B's smear clip uses the
  same geometry under its own ids, because a board that draws two kits
  (study zoom and game zoom) must not share a clip id between them.
- **Ranger A, the arrows**: the brand, unchanged, on a heavy standing
  spear without vanes instead of a hot-ended arrow shaft; the lesson that
  unblockable has no tell.
- **Ranger B, the interrupts**: the pin and the daze. The spear pin keeps
  the pin's spark, ticks and chest star and swaps the arrow's shaft for
  A's standing spear; the daze keeps its three stars and starts them at
  the entry instead of a pinned hand.
- **Ranger C, the volleys**: the call, unchanged, ahead of the long smear;
  the rule that a flight promises no conditional (Forked Arrow's), which
  keeps the ghost off Swift Javelin.
- **Warrior E, the sweeps**: the breaker, unchanged, off a standing spear
  at range instead of an axe chop at melee.
- **The Air and Holy studies**: colours only. Never Air's bolt, sky strike
  or javelin of light; never Holy's ray from above, its motes or its
  symbol. The read apart is drawn in rows 4 and 12.

## The twelve

Rows 1 to 12 of the board. For each: the land or the flight, the other
case, the stack or the read apart, and game zoom.

1. **Wild Throw** (`paragon.wild-throw`, `:7`; 7 adrenaline). +17,
   unblockable, the foe's stance ends. `impact`: A's bite, and **the
   breaker** when `removedIds` holds an id whose category is `stance`
   (`heldStance`, `steel-sweeps.ts:221`, by category never by name). A
   foe in no stance gets A's bite alone. Unblockable has no tell; the
   disabling of non-spear attacks is not implemented (#469). Beside
   Whirling Axe, the breaker's source (row 1, panel 3).
2. **Stunning Strike** (`paragon.stunning-strike`, `:274`, elite; 8
   adrenaline). +42, Dazed 8.8 s if the foe has a condition. `impact`:
   A's bite with the elite hairline, and **the daze** when `applied`
   holds `dazed`; `projectile`: A's javelin with the hairline on the
   smear. "Has a condition" is the server's; a clean foe gets the
   hairline bite alone. 400 ms, then the renderer's Dazed sparks.
3. **Harrier's Toss** (`paragon.harriers-toss`, `:332`; 10 energy, 1 s,
   10 s). +17, and +33 more if the foe is moving. `impact`: A's bite.
   "Moving" is the server's and the bonus is in the one damage packet;
   the float carries it. The running and the still foe are drawn side by
   side to say they are the same look.
4. **Spear of Lightning** (`paragon.spear-of-lightning`, `:1662`; 5
   energy, 6 s). +18, lightning damage, 25% penetration. `projectile`:
   **the element head** in Air's pale with the smear edged in Air's
   glow, for the skill id (no `damageType` is on any frame field);
   `impact`: A's bite and **the entry spark**. Beside Air's javelin of
   light and A's plain javelin (row 4, panel 3): the spear keeps its wood
   shaft, iron outline and gold spine; only the blade and the smear's
   edges are violet.
5. **Blazing Spear** (`paragon.blazing-spear`, `:1794`; 6 adrenaline).
   +21, Burning 2.6 s. `projectile`: the element head in the renderer's
   flame; `impact`: A's bite and **the brand** when `burned` is on the
   hit. `burnSeconds` is an amount and sizes nothing. 400 ms, then the
   Burning cue. Beside Ranger A's Burning Arrow (row 5, panel 3).
6. **Mighty Throw** (`paragon.mighty-throw`, `:1846`; 4 adrenaline, 1 s,
   1 s). +34, the spear at x3. `projectile`: **the long smear**, 90 u,
   cut at the hand it left and at every band, with Ranger C's **call**
   ahead to `to`. The speed is real: the multiplier is applied at release
   (`simulation.ts:9880`) and `flightSeconds` is a third. Beside A's
   smear and Called Shot (row 6, panel 3); the band with an ally between
   (panel 4).
7. **Unblockable Throw** (`paragon.unblockable-throw`, `:1890`; 6
   adrenaline, 1 s, 1 s). +34, unblockable. `projectile` and `impact`:
   A's, plain. The honest tell is what does not happen: the sprite never
   stops short and fades. Row 7, panel 3 is a blocked plain throw, the
   panel this skill never shows.
8. **Wearying Spear** (`paragon.wearying-spear`, `:1934`; 3 adrenaline).
   +34; on a hit the Paragon is Weakened 5 s. `impact`: A's bite. The
   price is `weakness` in `casterApplied` and is cut as a look: the
   renderer's Weakness cue on the Paragon is the tell (Warrior A's
   precedent). A miss runs no effect and leaves no Weakness.
9. **Disrupting Throw** (`paragon.disrupting-throw`, `:2031`; 5 energy,
   1/2 s, 10 s). Interrupts if the foe has a condition. `impact`: **the
   spear pin** when `interrupted` is on the hit, A's bite at the chest
   otherwise. `interrupt-missed` never sets `interrupted` and never
   reaches the strike. Beside Ranger B's pin and Warrior A's parry (row
   9, panel 3).
10. **Swift Javelin** (`paragon.swift-javelin`, `:2137`; 5 energy, 10 s).
    +17; x2 and unblockable while the Paragon is enchanted. `projectile`
    and `impact`: A's. The speed is real but its cause is on no field;
    no ghost (decision 3). The enchanted and the plain throw are drawn
    side by side to say they are the same look.
11. **Spear of Redemption** (`paragon.spear-of-redemption`, `:2239`; 3
    adrenaline). +17; if it fails to hit, the Paragon loses one
    condition. `impact`: A's bite on a hit. The miss pushes a caster
    `status-removed` that makes no hit and reaches no frame field;
    nothing of ours, the renderer's condition cue leaving the Paragon is
    the tell (decision 5).
12. **Holy Spear** (`paragon.holy-spear`, `:2336`; 4 adrenaline). +17;
    if the foe is summoned, all nearby foes take 75 holy and burn 3 s.
    `impact`: A's bite on the `targeted` hit, and **the holy splash**: a
    spoke to each non-targeted hit and the holy feet under it. The target
    is never splashed (`includesCentre` unset, `effects.ts:1778`). A foe
    that is not summoned gets A's bite alone. `hitBounds` for the
    splashed bodies. The band: a splashed foe due north of the target
    (row 12, panel 4).

## Decisions on the open points

1. **Element heads and the gold: as recommended.** The element on the
   blade (waist to tip) and the smear's two long edges, the gold spine
   kept on both; the land's payoff in the element's family, the entry
   spark for lightning and Ranger A's brand for fire. The alternative, a
   whole head in the element's colour, was weighed and dropped: it
   erases the gold's one place and the lightning head stops reading as a
   spear beside Air's javelin of light (row 4, panel 3). The tints are
   the Air study's and the renderer's flame, not new hexes.
2. **Disrupting's interrupt: the pin, with A's standing spear as its
   shaft.** A thrown weapon pinning a hand is nearer the truth than a
   blade crossing one, and the pin and the standing spear do not collide:
   the standing spear is the pin's shaft, moved from the chest to the
   hand, with A's clamp. Over 360 facings at 77 u it shows whole on
   207, shortened on 96 and cut on
   57 (A's chest entry: 190, 54, 116); at 40 u whole on
   176, shortened on 87, cut on 97
   (A's: 152, 38, 170). The hand is on the foe's near side, so the shaft
   clears a band more often than A's does. The parry stays Warrior A's.
3. **Swift Javelin's x2: no ghost, as recommended.** The ghost on Quick
   Shot is a fixed x2 and promises nothing conditional; on Swift Javelin
   it would promise an enchantment the frame does not name (Forked
   Arrow's rule). The sprite's shorter flight is the only honest sign.
   Measuring speed against `from` and `to` is a client heuristic and is
   not done. Row 10, panel 3 draws the ghost only to show what is not
   built.
4. **Holy Spear's splash: a Steel spoke and Holy's white at the feet, as
   recommended, with the ray cut down to a flash.** A ray from above at
   each splashed foe would cross that foe's own bar band and read as
   Smiting's; the feet are a low flash, an ellipse in Holy's light inside
   Holy's warm edge with a white core and three ticks that stop under the
   body's middle, so by construction nothing of it reaches any r+8. The
   spokes are Steel hairlines, clipped at every band. Never the Paragon
   gold on either.
5. **Wearying's price and Redemption's miss: both cut, as recommended.**
   The Weakness cue on the Paragon is the price's tell; the failed throw
   has no hit and no frame field. Each is named in § Gaps.
6. **Harrier's and Unblockable: A's bite, plain, as recommended.** No
   tell for "moving" or "unblockable". Drawn with their other case so the
   sameness is on the board, not implied.
7. **Mighty Throw: the long smear and the call, keyed on the skill id.**
   The speed is real in `flightSeconds` and `to` is on the frame; the
   smear's length is the skill's constant, as A's 30 u is, not computed
   from the frame. It is cut where it would trail past the throw hand
   and at every band.
8. **Cut, with no tell:** the four activations (no cast art), the
   adrenaline and energy costs, the recharges, every amount and the five
   server tests ("moving", "has a condition" twice, "enchanted",
   "summoned") as such.

## Reads apart

- **The element heads against the gold spine** (row 4, panel 3; row 5,
  panel 1): the spine is 0.9 u of gold along the head's axis; the tint is
  the blade's fill either side of it and the smear's two edges. Hue
  separates violet and orange from the gold; place separates the gold
  from both. At 1 px/u the smear's edges carry the read in flight.
- **Spear of Lightning against Air's javelin of light** (row 4, panel 3):
  wood shaft, iron outline, gold spine and a steel head with a violet
  blade, against a shaft that is all light with current along it and no
  wood. Against Air's land: five sparks at the entry, never a bolt, a sky
  strike or sparks at the feet.
- **Blazing Spear against Burning Arrow** (row 5, panel 3): the same
  three tongues, on a 2.4 u standing spear without vanes against a 1.6 u
  hot-ended arrow shaft. Against Fire: on the body, never a pool or a
  scorch on the ground.
- **The breaker against Whirling Axe** (row 1, panel 3): the same three
  arcs, off a standing spear at range against an axe chop at melee.
- **The daze against Concussion Shot** (row 2, panel 4): the same three
  stars, from the entry against from a pinned hand with a vaned shaft.
- **The spear pin against Ranger B's pin and Warrior A's parry** (row 9,
  panel 3): the same spark and ticks at the hand; a heavy shaft without
  vanes against a vaned one; nothing crossed, against two blades.
- **The long smear against A's and Called Shot's** (row 6, panel 3): 90 u
  against 30; 4.4 u wide, gold-spined and behind a wood shaft against the
  arrow's narrower, white-spined, vaned x3 smear with the same call.
- **The holy feet against Smiting and the Paragon gold** (row 12): Holy's
  white and warm edge, low at the feet, with Steel spokes; never a ray,
  never motes, never gold. Row 14 shows them on heavenly ground, where
  white on cream is the closest call on the board.
- **A plain spear throw**: the renderer's bare head, the gold star, no
  shaft, no smear, no rider.

## The stack

- **Stunning Strike with and without a condition** (row 2, panels 1 and
  2): the hairline bite with the daze, or the hairline bite alone.
- **Disrupting Throw on a casting and an idle foe** (row 9, panels 1 and
  2): the spear pin at the hand, or A's bite at the chest.
- **Holy Spear on a spirit with three foes near** (row 12, panels 1, 3
  and 4): three spokes and three feet; 400 ms on, the Burning cue on each
  splashed foe; one splashed foe due north, its spoke cut at the target's
  r+8 with every line dashed. On a foe that is not summoned (panel 2):
  A's bite alone.
- **Swift Javelin enchanted and not** (row 10, panels 1 and 2): one look.
- **Harrier's Toss on a running and a still foe** (row 3): one look, two
  floats.
- **Mighty Throw with an ally between** (row 6, panel 4): the long smear
  cut at the ally's band.
- **A blocked or missed throw** (rows 7, 8 and 11): no hit, nothing of
  ours; the sprite and its smear stop and fade in 0.12 s (A's rule).
- **Several Paragons, several foes**: per message and per hit, never per
  foe. Two Holy Spears on two spirits are two sets of spokes, each from
  its own target, each on its own clock.

## Floors

Row 14 puts the two element flights, the spark and the holy splash on
the two palest and the two darkest shipped floors.

- **Heavenly ground** (`#e8dfc8`), the pale risk: the holy feet are white
  on cream and hold only by Holy's warm edge, the closest call on the
  board; the violet blade reads by the iron outline, the orange by hue;
  the spokes are the darkest lines on the panel.
- **Wet sand** (`#878472`): the violet and the orange both sit two steps
  off the sand; the feet are the brightest thing on the floor and the
  warm edge keeps them from floating; the gold spine holds as on A.
- **Training Ground grass** (`#353926`): the spark's violet is the one
  cool note and reads first at the land; the brand's orange the warm
  one; the feet are white on dark green and read at once.
- **The hall** (`#3a3834`): every tint reads brightest; the risk turns
  round, the violet edge on the smear could pass for Air's, and the wood
  shaft, the gold spine and the iron outline are what say spear.

Sandstone Steps is not drawn: the holy feet's cream is its risk, and it
behaves as heavenly ground does, held by the warm edge.

## Reduced motion

One frame held 300 ms, no travel of ours (row 15). The element flight
and the long smear are drawn as a still around the sprite wherever the
renderer puts it, at full length from the first frame. The spark's five
sparks and the brand's three tongues stand at full reach at once. The
pin's spark sits on the hand with the standing spear at its clamped
length; the daze's three stars are in place with no rise; the breaker's
pieces rest where they would land. Every spoke is drawn whole and every
flash at full width at once. Then the renderer's cues under their own
reduced-motion rule. The sprite's flight is the renderer's and keeps its
own rule.

## For the renderer

Checked against `origin/main` `b9f061013c` on 2026-12-22:
`packages/game-core/src/match/simulation.ts`,
`packages/game-core/src/skills/effects.ts`, `weapon-attack.ts`,
`packages/game-session/src/match-host.ts`,
`apps/web/src/render/combat-feedback.ts`, `skill-signatures.ts`,
`steel-sweeps.ts` and `arena-scene.ts`.

- **Wild Throw's stance removal is in the landing message, confirmed.**
  The skill's effect is `remove-status` with `category: "stance"`
  (`paragon.ts:50`); its `status-removed` is tallied per target
  (`combat-feedback.ts:412-418`) and lands as `removed` and
  `removedIds` on the body's hit (`:476-485`), on a body that already
  has a hit from the damage. The client knows the category:
  `findStatusDefinition(id)?.category`, imported at
  `combat-feedback.ts:4`, and Warrior E's `heldStance`
  (`steel-sweeps.ts:221-223`) already tests it "by its category, never
  its name". The breaker reuses it.
- **`interrupt-missed` never sets `interrupted`, confirmed.**
  `interrupted` is set only for `interrupted` and `attack-interrupted`
  events (`combat-feedback.ts:431-433`); `interrupt-missed` is filtered
  out of attack results (`weapon-attack.ts:1162`, `simulation.ts:3492`)
  and would reach only guard beats (`combat-feedback.ts:776`), never the
  strike. An idle foe: A's bite.
- **Holy Spear's splash excludes the target, confirmed.** The splash
  leaves out the centre unless `includesCentre` is true
  (`effects.ts:1778`) and Holy Spear does not set it
  (`paragon.ts:2383-2397`). Each splashed foe takes damage and Burning
  (`effects.ts:2995-3013`) and becomes its own hit with `damage` at
  least 1 and `burned` (`combat-feedback.ts:420-422`), `burning` in
  `applied`; only the `skill-used` target is `targeted`
  (`:470-473`). The skill has no `area` (`paragon.ts:2351`) and the
  frame's `radius` is one body's, so the splashed bodies need
  `hitBounds` (`skill-signatures.ts:458-462`), as Death Blossom did.
- **Wearying Spear's Weakness reaches `casterApplied` only on a hit,
  confirmed.** `caster-gains-status` (`paragon.ts:1976`) runs with the
  hit's effects; `combat-feedback.ts:384-386` and `:533` carry it to
  `casterApplied`. A caster-only `status-applied` makes no hit
  (`:426`). One caveat for the developer: if `weakness` ever gets an
  `onBody` look, the `marked` branch (`:423`) would make a hit on the
  caster; nothing here reads it.
- **Spear of Redemption's miss makes no frame, confirmed.** A miss runs
  `onFailedToHit` (`simulation.ts:9914`, pushed at `:10148` and
  `:10285`), so the caster gets a `status-removed`. That event makes no
  hit unless the art sets `removalHits`, and no frame field holds caster
  removals; with zero hits the strike plays only through `playsAtCaster`
  (`combat-feedback.ts:235-242`), which needs `onCaster`, `energyOnly`,
  `lengthenOnly` or `casterLostOnly`. None fits; nothing draws it, and
  the study adds nothing.
- **`flightSeconds` carries x3 and x2, confirmed.** The multiplier is
  applied at release with its `when` test (`simulation.ts:9880-9885`);
  flight time is distance over speed (`:10042`); it reaches the client
  through `match-host.ts:1654` and `match-view.ts:678` and becomes
  `ProjectileFrame.flightSeconds` at `arena-scene.ts:6051`. The smear's
  length is still the skill's constant: the look keys on the id, not on
  a speed computed from the frame.
- **No damage type on the frame, confirmed.** Neither `ImpactHit` nor
  `ImpactFrame` has a `damageType`; the element heads are drawn for the
  skill id. `burnSeconds` exists (`skill-signatures.ts:381`) and Blazing
  Spear sets `burned` and `burnSeconds` (`combat-feedback.ts:420-422`).
- **`dazed` reaches `applied`, confirmed** (`combat-feedback.ts:510-514`).
  There is no `elite` field on the frame or the signature; the hairline
  is the skill's constant, as Cruel Spear's was on A.
- **No hit on a blocked, missed, dodged or obstructed throw**: A's rule,
  unchanged (`combat-feedback.ts:488-495`, #5499).
- **Hooks per skill id**, from what `signatureStrikeOf` already builds.
  No wire field, no game-core change. Nothing draws at the hand, so no
  `casterBounds`; every bite sets its bounds round the hit as A's does,
  and Holy Spear sets `hitBounds`.
  - `paragon.wild-throw`: `projectile` (A's); `impact`: A's bite, the
    breaker when `removedIds` holds a stance-category id.
  - `paragon.stunning-strike`: `projectile` with the hairline; `impact`:
    A's bite with the hairline, the daze on `applied` holding `dazed`.
  - `paragon.harriers-toss`, `paragon.unblockable-throw`,
    `paragon.wearying-spear`, `paragon.swift-javelin`,
    `paragon.spear-of-redemption`: `projectile` and `impact`, A's.
  - `paragon.spear-of-lightning`: `projectile`: the element head and
    edged smear in Air's pale and glow; `impact`: A's bite, the entry
    spark.
  - `paragon.blazing-spear`: `projectile`: the element head and edged
    smear in the flame colours; `impact`: A's bite, the brand on
    `burned`.
  - `paragon.mighty-throw`: `projectile`: the long smear, cut at the
    hand and at bands, A's javelin, the call to `to`; `impact`: A's bite.
  - `paragon.disrupting-throw`: `projectile` (A's); `impact`: the spear
    pin on `interrupted`, A's bite otherwise.
  - `paragon.holy-spear`: `projectile` (A's); `impact`: A's bite on the
    `targeted` hit; for each other hit, a spoke from the targeted hit's
    chest and the holy feet; `hitBounds`.
- **Timing**: A's for the flight and the bite; each payoff 400 ms, then
  the renderer's cue; the call and the long smear with the sprite.
- **The band**: A's clamp on every standing spear, the pin's included;
  A's clip on every smear, the long one included; the spokes clipped at
  every band; the feet under every body's centre by construction. The
  renderer tests the bodies it has: `hits` and `casterFeet`.

### Gaps, named

Each needs data the client lacks. None is added; each is cut or is a
developer's card.

- **Moving, has a condition (twice), enchanted, summoned**: the five
  riders' tests. Read only through `applied`, `interrupted` and the
  splash hits existing. Never from the snapshot, and no flag is added to
  the wire.
- **Unblockable**: no event and no field, on Wild Throw, Unblockable
  Throw and Swift Javelin. Cut as a look.
- **The damage type**: lightning and holy are on no field; the element
  heads and the holy feet are drawn for the skill id and the splash hits.
- **The caster's miss**: Spear of Redemption's `status-removed` on the
  caster reaches no frame field. Cut; a developer who wants a mark here
  needs a frame change and this study does not make it.
- **The amounts**: +17, +18, +21, +33, +34, +42, 8.8 s, 2.6 s, 3 s, 5 s,
  75, 25%. The floats carry the damage; nothing of ours is sized by any
  of them.
- **Adrenaline**: no event. Seven of the twelve cost it; nothing draws
  for it.
- **The activations**: no cast art, as A.
- **Wild Throw's disabling of non-spear attacks**: not implemented
  (#469); nothing pretends it is.

### Slice cut

- **Slice 1B, the throws and their riders** (rows 1 to 12): one
  `projectile` and one `impact` per skill id, extending 1A's
  `steel-spears.ts` with the element head and edged smear, the entry
  spark, the long smear and the call, the spear pin, and the spoke and
  the holy feet; the brand, the daze, the breaker and the call borrowed
  from Ranger A's, Ranger B's, Warrior E's and Ranger C's modules as
  those cards landed them. Everything it keys on (`attackSkillId`,
  `damage`, `burned`, `applied`, `interrupted`, `removedIds`,
  `targeted`, `casterFeet`, `at`, `tall`, `to`) is on `ProjectileFrame`,
  `ImpactFrame` and `ImpactHit` today. **One slice of twelve**, under
  the epic's ~12, lane `area:render-2`, serial after Paragon 1A
  (#5734). Seven of the twelve are A's look with a new table row and
  cost the slice little; the split into "the riders and the flights" was
  weighed and dropped, since the flights (Lightning, Blazing, Mighty) are
  three of the five rows that add anything and would leave either half
  thin.

## The Paragon board plan

Unchanged from A (`5273-steel-spears-study.md`, § The Paragon board
plan): Spear Mastery A (7) and B (12), this board, both now studied;
Command C (13) and D (6); Leadership E (9) and F (13); Motivation G (11)
and H (9); no attribute I (4). The count holds: 19 Spear Mastery attacks
less A's 7 is B's 12. What C to I take from B: the element head as the
way a Steel head carries a non-Steel damage type without leaving the
family; the holy feet as the way a splash lands in another family's
colour under the Steel rule (low, no ray, the warm edge); the spear pin
for any later interrupt off a thrown spear.

## Open points

1. **The element tint at 1 px/u.** The blade's tint is a 2 px fill
   beside the 1 px gold spine; the study promises the read in flight by
   the smear's edges, not by the head. The developer confirms in the
   browser; if the edges are lost, they can widen to 1.2 u before any
   new hex is mixed.
2. **The holy feet on heavenly ground.** White on cream, held by the
   warm edge (row 14, panel 1). If the developer finds them lost in the
   browser, the edge can thicken to 1.2 u; the colour stays Holy's.
3. **The long smear's start.** It is cut at the throw hand on the first
   frames, so a Mighty Throw at point-blank range shows a short smear; the
   developer may let it grow for 80 ms instead of cutting, if the cut
   reads as a pop in play. The clip does not depend on it.
4. **The spear pin's standing spear.** It keeps A's 0.35 s and A's clamp;
   if 1A lengthens the life to 0.5 s (A's open point 3), the pin's
   follows.

## Out of scope

- Boards C to I and their slices; any change to board A's look. If 1A
  lands with a change to A's look, slice 1B reconciles; the study does
  not wait on it.
- The renderer's own pieces: the Paragon figure, the throw pose and the
  spear's return, the head sprite and its ground line, the orange skill
  arc, the gold star, the crit tint and slide, the condition cues
  (Dazed, Burning, Weakness, the stance ring's fade), the floats and the
  combat-log readout.
- Any game-core or wire change: a damage-type, "unblockable", "moving",
  "enchanted" or "summoned" flag on any event, `ImpactHit` or
  `ImpactFrame`; a caster-removal field; Wild Throw's unimplemented
  disabling (#469).
- The Dervish, the last Steel profession; elite cinematics (#5274);
  sound.
