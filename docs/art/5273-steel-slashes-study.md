# Swordsmanship, the sword slashes: signature study (Warrior slice, board I)

Part of #5273. Board I closes the Warrior's Swordsmanship line with the
eleven sword skills whose hit carries no condition: Galrath Slash,
Silverwing Slash, Pure Strike, Jaizhenju Strike, Final Thrust, Standing
Slash, Steelfang Slash, Dragon Slash, Savage Slash, Sun and Moon Slash
and Hundred Blades. It is chained on board H (the sword bleeds,
[`5273-steel-swords-study.md`](5273-steel-swords-study.md)), G (the
smashes on the fallen,
[`5273-steel-smashes-study.md`](5273-steel-smashes-study.md)), F (the
knockdowns, [`5273-steel-hammers-study.md`](5273-steel-hammers-study.md)),
E (the crits and sweeps,
[`5273-steel-sweeps-study.md`](5273-steel-sweeps-study.md)), D (the
wound chain, [`5273-steel-bleeds-study.md`](5273-steel-bleeds-study.md))
and the Strength boards A (the blows,
[`5273-steel-blows-study.md`](5273-steel-blows-study.md)), B (the
stances, [`5273-steel-stances-study.md`](5273-steel-stances-study.md))
and C (the signets and shouts,
[`5273-steel-signets-study.md`](5273-steel-signets-study.md)), and
keeps their format. The board is
[`5273-steel-slashes-study.png`](5273-steel-slashes-study.png), drawn by
`scripts/assets/5273-steel-slashes-study.mjs` from
`scripts/assets/steel-slash-vocab.mjs`, which builds on H's
`steel-sword-vocab.mjs` and through it on G's, F's, E's, D's and A's
vocabularies; C's `steel-signet-vocab.mjs` gives the rim band the blade
ring rides in. This doc holds the reasoning and the renderer notes.

**The split.** `catalog/warrior.ts` has 19 skills with
`attributeId: "warrior.swordsmanship"`, matching #5493's plan of "H
Sword bleeds 8; I Sword slashes 11". H took the eight that lay or pay
off a condition. I is the other eleven: no hit among them carries a
condition, and none has a signature yet (`signatures/warrior.ts` ends
with the axe rows).

The family's job here: **the clean cut.** These eleven leave nothing on
the body; the stroke is the whole read. I adds no wound and no mark on
the foe, only what the stroke itself does:

- **the twin pass** (Sun and Moon Slash, `damage` counting two): H's
  slash, then a second blade crossing back the other way through the
  body from the far waist to the near shoulder, with A's bite at 0.8
  at the far rim where it went in. The two make an X across the chest;
- **the blade ring** (Hundred Blades worn): six small steel teeth on
  the Warrior's own rim, inside C's rim band, all leaning the same way
  round, the top sector left free. They close in from 6 u outside the
  rim on the cast and stay for the 15 s;
- **the splash cut** (each foe Hundred Blades' splash hits): one short
  thin blade across the foe's near rim, aimed from the Warrior and
  flattened toward level, with no lead-in, no bite and no stamp, light
  enough to repeat every swing.

Everything else is reused unchanged: H's slash (one thin lit stroke,
level at chest height, from r+9 before the near rim to r+13 past the
far side, with its lead-in from the hand), A's bite, stamp, parry and
elite hairline, and E's crit mark. Every look sits on top of what the
renderer already draws for a sword attack, and none of it is repainted:

- the sword's weapon pose, "a cut: the blade cocks back and out, then
  sweeps across the front to the left" (`weapon-pose.ts:123-128`);
- the gold star on every struck body of an attack skill
  (`body-impacts.ts`);
- `struckTwice` on a plain swing's `doubleStrike`
  (`combat-feedback.ts:684-686`), which no skill here sets;
- the crit tint and slide (`combat-feedback.ts`);
- the stance ring and its fade (board B), on the Warrior and on a foe;
- Hundred Blades' status icon (`status-icons.ts:97`);
- the floats.

**Slices.** The eleven split six and five, as the card suggests. Slice
1 is rows 1 to 4, **the plain slashes**: Galrath Slash and Silverwing
Slash (one signature), Pure Strike and Jaizhenju Strike (one
signature), Final Thrust and Standing Slash. It adds no new mark: H's
slash, A's bite and stamp, E's crit mark. Slice 2 is rows 5 to 9,
**the strokes that do something**: Steelfang Slash, Dragon Slash,
Savage Slash, Sun and Moon Slash and Hundred Blades. It lands the twin
pass, the blade ring and the splash cut, and sets A's hairline and
parry on the slash. Both need H1 (#5588) on `origin/main` first, since
it ships the slash. Steelfang Slash is drawn as a plain slash and could
move to slice 1 (seven and four); see the open points.

## Family language

Row 0: at game zoom, the plain slash, the twin pass, the cut-short and
the blade ring with its splash; then each new idea at study zoom and
the close-up.

- **The clean cut** is H's slash with A's bite at 0.8 on its line and
  A's stamp at 1 under the feet. No vein, no mark on the body: when the
  impact ends, nothing of the blow stays. A board I slash and a board H
  slash differ by the vein alone, and that is the point.
- **The twin pass** is drawn only when the hit's `damage` counts two.
  The return goes in at the far rim, r+9 out and low, crosses the body
  from the far waist to the near shoulder, 18 u, about 20 degrees off
  H's level slash so the X still reads at 1 px/unit (row 11), crosses
  it a little past the centre, and runs out
  past the near rim toward the Warrior to r+11, cut short at the
  Warrior's band or a neighbour's. One bite on each rim, one stamp: one
  blow's weight. Its iron, steel and edge are H's; the stroke is 3 u at
  its widest against H's 3.2.
- **The blade ring** is six teeth, each a small blade with its root on
  the rim band's inner edge and its point leaning clockwise round the
  rim on screen, lit along its outer edge, at r-4.5 to r-0.5. The top
  sector is left free, as C's worn steel leaves it, so the bar and the
  icon above stay clean. It is not tied to facing: the splash goes
  every way.
- **The splash cut** is 14 u long and at most 2.2 u wide, through the
  foe's near rim at the chest, aimed from the Warrior but held within
  0.45 rad of level, the needle inside the disc. It has no lead-in,
  because the Warrior's blade is already drawn into the target, and no
  bite or stamp, because it repeats every swing for 15 s.

I ships no new hex. The strokes and teeth are A's steel `#c4ccd6`, edge
`#eef3f9` and iron `#4a4e58`; the parry's spark is A's `#fff6d6`, the
crit mark E's `#fffbe8`, the hairline A's `#d4a72c`.

### Beside boards A to H

- **Against H's slash with the vein:** the same stroke; only H draws the
  red line on the body. A clean cut never reads as a bleed (row 11).
- **The twin pass against E's crit chop and A's edge:** two thin
  lines crossed about 20 degrees apart on the body, where E's Triple Chop is three
  steep short fans and A's edge one wide fan round the Warrior.
- **The blade ring against C's worn steel and B's stance band:** many
  separate teeth all round, inside the rim, where C's yoke is one arc
  at the back, C's sliver one segment at the front, B's stance band a
  ring outside the rim, and the renderer's enchantment ring brass.
- **The splash cut against E's sweeps and the renderer's area rings:**
  one short stroke on each foe, nothing between the bodies and nothing
  on the floor, where E's carry is a lower thin arc from the target on
  to the next foe and E's fan opens one chop across the neighbours over
  the renderer's area flash.
- **The cut-short against E's axe interrupt:** the slash running
  through with A's parry, two blades crossed at the foe's hand and a
  spark at the cross; E's Disrupting Chop is the chop with what fell
  from the hand and no crossed blade. The stroke under each tells sword
  from axe.

## The eleven

Rows 1 to 9, each the wind-up, the slash, the close-up at 2.4x and the
other case. Costs, times and numbers are the catalog's at rank 12
(`catalog/warrior.ts`). The ten attacks are sword attacks in melee,
`target: "single-enemy"`, `area: undefined`, no knockdown, no
`onCritical`, no `onBlocked`, no condition. An attack's cast hook never
draws (`cast-beats.ts:65-66`), so those rows are impact-only and the
wind-up is the renderer's sword pose. Hundred Blades is a self skill
with a cast, an on-body and an impact.

1. **Galrath Slash and Silverwing Slash** (7 adrenaline, `:981`,
   `:2979`): +32. Twins, one signature, as `PENETRATING` serves its
   pair (`signatures/warrior.ts:126-127`). The clean cut. The +32 is
   the float's; the slash stays thin (decision 6). Crit: E's mark at the
   slash's bite. An invulnerable foe makes no hit (`struck`,
   `steel-blows.ts:148-150`): no slash at all.
2. **Pure Strike and Jaizhenju Strike** (5 Energy, 8 s, `:831`,
   `:2003`): +24; unblockable if the Warrior is in no stance. Twins, one
   signature. The clean cut. Unblocked through a foe's blocking stance
   it is a plain hit; "no stance" is the server's check
   (`unblockableNow`, `weapon-attack.ts:467-476`). The Warrior in a
   stance and the foe blocking: no `damage`, so no hit and nothing of
   ours; the renderer's block float. A blocked attack draws nothing on
   this board.
3. **Final Thrust** (8 adrenaline, loses all, `:934`): +33, doubled on a
   foe below half Health. The clean cut, not a thrust: the renderer's
   sword pose has only the cut, and a stab would read as A's bite
   alone. Below half is the server's (`target-health-below 0.5`,
   `effects.ts:3361`) and only in the float. The adrenaline cost and
   its loss (`losesAllAdrenaline`, `:944`) have no event: cut.
4. **Standing Slash** (6 adrenaline, `:4569`): +17, +17 more in a
   stance. The clean cut in both. "In a stance" is the server's
   (`caster-has stance`, `effects.ts:3387`); the Warrior's stance ring
   is the renderer's, on screen the whole time, and the lead-in leaves
   the hand inside the ring without touching it.
5. **Steelfang Slash** (7 adrenaline, 1 s, `:3068`): +25; on a
   knocked-down foe, 1 to 4.2 strikes of adrenaline. The clean cut,
   on a standing foe and on a fallen one (the renderer's lying pose).
   "Was knocked down" (`effects.ts:3446`) is not `knocked`, which is
   only "this strike knocked it" (`combat-feedback.ts:403-404`); the
   adrenaline it gains is dropped on the wire (`wire.ts:481-483`). Cut;
   nothing says why.
6. **Dragon Slash** (elite, 7 adrenaline, `:1096`): +34 and 1 to 4.2
   strikes of adrenaline. The clean cut with A's gold hairline inside
   the blade, the lit edge from the heel to past the far rim: the
   elite's only tell. The +34 never makes it heavy, no wider blade and
   no second stamp (decision 6). The adrenaline gain: cut.
7. **Savage Slash** (5 Energy, 0.5 s, 10 s, `:1023`): interrupts; +32
   if the action was a spell. The clean cut with A's parry: the hit's
   `interrupted` (`combat-feedback.ts:405-407`) adds the foe's blade
   knocked wide and ours across it, a spark at the cross, at the foe's
   hand; the slash runs on through. A foe doing nothing gets no
   `interrupted` (`interruptCast` returns early with no cast,
   `effects.ts:1227-1250`), so it gets the plain clean cut, as does a
   guarded or uninterruptible foe. "Was a spell" (`effects.ts:3398`)
   and the cut skill's id are not on the frame, as Ranger board B
   decided (`5273-steel-interrupts-study.md:235-238`).
8. **Sun and Moon Slash** (8 adrenaline, `:2405`): two strikes,
   unblockable (`strikes: 2`, `unblockable: true`, `:2421-2428`). The
   twin pass on `damage` 2: both strikes go in one message
   (`weapon-attack.ts:1700-1701`, logged once at
   `simulation.ts:6510-6521`), so one impact sees both `damage` events
   (`combat-feedback.ts:361-364`). One strike landing (`damage` 1): the
   plain clean cut. The strokes are not tinted: warm would read as the
   elite's gold (open point 3). "Unblockable" is static from the id, on
   no field, and needs none: a block makes no hit. `critical` is one per
   hit, so E's mark sits at the first bite and marks the hit, not a
   stroke.
9. **Hundred Blades** (elite, 5 Energy, 20 s, `:1069`): 15 s status
   `hundred-blades` (`:1093`); at every sword attack, hit or not, the
   adjacent foes take 26 (`statuses/warrior.ts:184-205`). The use is
   not an attack, so the renderer's cast glow draws
   (`cast-beats.ts:65-66`; the board does not draw it) and the teeth close in from 6 u outside the
   rim over about 300 ms; then the blade ring is worn while the status
   holds. Each sword attack's splash comes as its own message
   (`#logFired`, `simulation.ts:7212-7225`, fired at `:6557` for skills
   and `:9736`, `:9759` for plain swings) with `skillId:
"warrior.hundred-blades"` and one hit per foe it reached: the
   splash cut on each, the attack's own target included, which shows two floats (the attack's and the splash's 26). A blocked
   swing still fires it, so the target gets its cut under the block
   float; a swing with no foe adjacent makes no hit and draws nothing.
   The 26 never scales it.

## Reads apart

Row 11, the five new reads against their neighbours. First the pair a
player will confuse: Sun and Moon with one strike landing (the clean
cut) against both (the X), at 1 px/unit and the same geometry. Then the
clean cut against H's slash with the vein; the blade ring against
C's yoke and sliver and B's stance band at 2x; the splash cuts against
E's carry and E's fan over the area flash at 1 px/unit; the cut-short
against E's axe interrupt. In each pair the stroke under the mark
already tells the weapon; the mark tells the skill.

## The stack

Row 12. A Sun and Moon crit on a foe already wearing H's vein and the
renderer's Bleeding drop, with Hundred Blades worn on the Warrior and
its splash landing on that foe and a second one the same frame; below,
a Savage Slash cutting a cast short. The order on one body, front to
back: the splash cut (its own message, the same frame) on the near rim,
the twin pass's X over the vein, the bites on the rims, E's mark on the
first bite, A's stamp under the feet. The splash cut sits on the near
rim and the X's middle past the centre, so the two never share a point.
None hides another. Beside it, the 4v4 at game zoom: every run-out stops
short of a neighbour's bar band, and each splash cut stays on its own
foe.

## Floors

Row 10, the kit (a clean cut, the twin pass, the cut-short, the blade
ring with its splash) on the palest and darkest shipped floors: the
Heavenly act tone, coast wet sand, Training Ground grass and the hall.
Every stroke and tooth carries its iron outline, so on the pale floor
the blades read by their iron edges; on the dark ones by the lit top
line and the steel face. The teeth hold against the Warrior's own dark
body by their lit outer edges. Nothing is coloured: board I is all
steel, and the parry's spark is the brightest thing after the
renderer's star.

## Reduced motion

Row 12: one frame held 300 ms, as on boards A to H. The twin pass is
two crossed lines, the cut-short a slash and a crossed pair at the
hand, the splash a short line per foe, the teeth already in place with
no closing in. None of it needs movement to read.

## For the renderer

Checked against `origin/main` (4977e0ac58) on 2026-12-20:

- `packages/game-core/src/skills/effects.ts`, `skills/types.ts`,
  `skills/weapon-attack.ts`, `skills/status.ts`, `skills/triggers.ts`,
  `skills/statuses/warrior.ts`, `skills/catalog/warrior.ts` and
  `match/simulation.ts`;
- `packages/game-session/src/wire.ts`;
- `apps/web/src/render/combat-feedback.ts`, `skill-signatures.ts`,
  `cast-beats.ts`, `body-conditions.ts`, `body-impacts.ts`,
  `weapon-pose.ts`, `steel-blows.ts` and `signatures/warrior.ts`.

- **No new wire and no render-only field.** Every look keys on a field
  the hit or the frame already carries:
  - `damage` on the hit as the count of its `damage` events
    (`combat-feedback.ts:361-364`): 2 draws the twin pass (Sun and
    Moon Slash);
  - `interrupted` on the hit for A's parry (Savage Slash);
  - `critical` per hit for E's mark at the slash's bite, under the
    renderer's tint and slide;
  - `onCaster` and `onBody` for Hundred Blades' cast and worn ring,
    and the splash message's hits for the splash cuts.
- **"Not in a stance", "in a stance", "below half", "knocked down" and
  "was a spell" are on no field, and are cut.** Pure Strike and
  Jaizhenju Strike (`weapon-attack.ts:467-476`), Standing Slash
  (`effects.ts:3387`), Final Thrust (`:3361`), Steelfang Slash
  (`:3446`) and Savage Slash's bonus (`:3398`) gate on the server; the
  hit carries only the damage. Each row is the clean cut and nothing
  says why, as on boards D, G and H. The snapshot holds the foe's
  Health and the Warrior's stance, but a Health threshold is an amount
  and the stance ring already shows; no render-only field is asked for.
- **The adrenaline is on no event.** Eight of the ten costs, Final
  Thrust's loss, Dragon Slash's and Steelfang Slash's gains:
  `adrenaline-gained` is dropped on the wire (`wire.ts:481-483`). Cut.
- **Sun and Moon's strikes share one message.** The strike loop
  (`weapon-attack.ts:1700-1701`) pushes both strikes' events into one
  list, logged once (`simulation.ts:6510-6521`). Key the twin pass on
  `damage` being 2. A strike that misses or is blocked adds no `damage`,
  so the hit counts 1 and draws the plain slash.
- **Hundred Blades' splash has no `area` and no target.** Its trigger
  sets no `logsArea` (`statuses/warrior.ts:184-205`); `triggers.ts:689-694`
  returns no area without it, so the message carries none and plays at
  the first creature hit. It has no `skill-used`, so no hit is
  `targeted`. Key the splash cut on the hits alone, one per hit, aimed
  from the Warrior via `casterBounds`; no ring on the floor. A floor
  ring at the Warrior's feet would need `logsArea` on the trigger: that
  is a developer's card, not this study's.
- **Hundred Blades' use makes a hit on the Warrior.** If the signature
  has an `onBody`, the use's `status-applied` on the Warrior sets
  `marked` and makes a hit there (`combat-feedback.ts:397-399`, a branch
  with no caster exclusion, unlike the one after it). The impact must
  skip the hit whose id is the caster's, or the Warrior gets a splash
  cut on its own body.
- **The splash fires on every sword attack** for 15 s, plain swings
  and skills alike (`simulation.ts:6557`, `:9736`, `:9759`), so it lands
  in the same frame as another slash's impact, the renderer's swing
  flash or `struckTwice`. It is drawn light (no lead-in, bite or stamp)
  and on the near rim, so it keeps its own place beside a board H or I
  slash on the same foe.
- **An invulnerable foe draws no slash.** No `damage`, no hit, so
  `struck` is empty (`steel-blows.ts:148-150`): no slash, no twin pass,
  no parry, no splash cut.
- **An attack's cast hook never draws** (`cast-beats.ts:65-66`); Hundred
  Blades is the one row with a cast, under the renderer's cast glow.
- **The art sits on the sword pose** (`weapon-pose.ts:123-128`), the
  gold star (`body-impacts.ts`) and the crit tint and slide. The slash
  and the twin pass are drawn at the strike, after the pose has swept
  across the front. The blade ring sits inside the rim and under the
  status icon (`status-icons.ts:97`), never in the top sector.
- **Nothing reaches r+8 over any body**, the health bar line, in any
  direction (#5549). Row 13 asks it the hard way with each body's line
  dashed: the Warrior due north of the foe for Sun and Moon, Savage
  Slash and Dragon Slash with Hundred Blades worn, and Hundred Blades at
  1 px/unit with eight foes adjacent, one on every side. Row 14 has the
  Warrior due south at melee range, where its own band lies across the
  foe's lower body. Every stroke runs at chest height, held out of
  every bar band (r+8 up 16 u, the bar's half width either side) as
  H's slash is; the return's run-out toward the Warrior stops short of
  the Warrior's band and any neighbour's; the splash cut steps down to
  the waist, then the knee, when its chest line would cross one; A's
  parry sits at the foe's hand, beside the body, under its bar and cast
  bar. The blade ring lies inside the rim and never in the top sector.
- **Caster-drawn art needs `casterBounds`** (`skill-signatures.ts:438`,
  #5403): every attack row draws the lead-in from the Warrior's hand,
  and the splash cuts are aimed from the Warrior, so each sets it.
- **Where the art sits.** Nine entries in `signatures/warrior.ts` after
  H's rows, on top of `steelBlowSignature` and H's slash: Galrath and
  Silverwing Slash sharing one, Pure Strike and Jaizhenju Strike sharing
  one, then Final Thrust, Standing Slash, Steelfang Slash, Dragon Slash
  (hairline), Savage Slash (parry on `interrupted`), Sun and Moon Slash
  (twin pass on `damage` 2) and Hundred Blades (cast, `onBody`, splash
  cut per non-caster hit).
- **Cuts (decision 6):** the stance, Health and fallen gates, "was a
  spell", the cut skill's id, unblockable, the adrenaline, the bonus
  damage and every seconds value. No new field asked for.

## Decisions

1. **The clean cut.** Every plain row is H's slash unchanged with A's
   bite and stamp; I adds no mark on the foe, so a board I slash never
   reads as a bleed.
2. **The hidden conditions are cut.** "In / not in a stance", "below
   half", "knocked down" and "was a spell"; no render-only field.
3. **Sun and Moon:** the twin pass on `damage` 2, nothing for
   "unblockable", no sun and moon tint.
4. **Hundred Blades:** a cast at the Warrior, the blade ring for 15 s,
   one splash cut per splashed hit aimed from the Warrior; no floor
   ring; the Warrior's own hit skipped; the 26 never scales it.
5. **Twins share a signature:** Galrath/Silverwing, Pure
   Strike/Jaizhenju Strike.
6. **Weights.** All plain weight from the skill id, A's stamp at 1 and
   A's bite at 0.8, except the elite hairline on Dragon Slash and
   Hundred Blades' cast. No bonus makes a slash heavy.

## Open points for the architect

- **The slice cut:** I1 rows 1 to 4 (the six plain slashes, four
  signatures), I2 rows 5 to 9 (Steelfang, Dragon, Savage, Sun and Moon,
  Hundred Blades), as the card suggests (recommended). Steelfang Slash
  draws only the clean cut, so it could move to I1 at seven and four;
  the card's split keeps the knocked-down gate with the other strokes
  whose names promise more.
- **The sun and moon tint** (open point 3 of the card): not taken
  (recommended). A warm stroke reads as A's elite gold and a pale one
  as the edge; the X already tells two blades.

## Out of scope

- Boards A to H and their slices (#5451, #5485, #5490, #5502, #5503,
  #5524, #5525, #5538, #5539, #5549, #5553, #5554, #5573, #5574, #5588,
  #5589).
- Tactics boards J to L and no attribute M (#5493's plan).
- `logsArea` on Hundred Blades or any other game-core change.
- The renderer's own pieces: the weapon pose, attack star,
  `struckTwice`, lying pose, crit tint and slide, condition cues,
  stance ring and fade, status icons, lock layer and floats.
- Study "intent" and adrenaline beats, sound, mechanics and game code.
