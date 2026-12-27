# Holy: the zeals: signature study (Dervish, Mysticism board E)

Part of [#5273](https://github.com/Enteee/VibeWars/issues/5273), the
epic on signature skill visuals by element family, under
[ADR-0070](../adr/0070-signature-skill-visuals.md). Mysticism is the
Holy family (Q352, the operator, 2026-12-25). This is the first Holy
board on a Dervish: the nine Mysticism enchantments that burst around
her at the cast or pay her back in energy and health, worn and ending.
It says what Holy's light is when a Dervish wears it, beside the Monk's
brand and lamp (`5273-holy-worn-study.md`) and the Paragon's "light with
no outline, worn round the body" (`5273-steel-motivation-study.md:150`),
and writes the Mysticism board plan. Row 0 is the mark itself; rows 1 to
9 one skill each (the cast or the burst, worn at 3.4x, what it gives or
how it ends, the same at game zoom); rows 10 to 13 the stack, the spend,
what reads apart and the load; rows 14 and 15 four floors.

![Holy zeal study](5273-holy-zeal-study.png)

`node scripts/assets/5273-holy-zeal-study.mjs` regenerates the board.
1.4 px per unit, bodies of radius 14 (`ACTOR_RADIUS`), close-ups 3.4x,
game zoom 1 px per unit with bars. Every mark is
`scripts/assets/holy-zeal-vocab.mjs`, stacked on `holy-worn-vocab.mjs`
(the lamp, the answer, the breath; under it `holy-mend-vocab.mjs` and
`holy-status-vocab.mjs` for the places, the ray, the rings and the
beats, and `holy-study-vocab.mjs`) and on `steel-release-vocab.mjs` over
`steel-scythe-vocab.mjs` for the scythe and the grains. Earth's crust and
dust ring in rows 10, 12 and 13 are `earth-status-vocab.mjs`'s, standing
in for board C's Dust Cloak, which is not drawn yet. Nothing is copied.

## Family language, on a Dervish

Holy's kit is the light that judges: a vertical gold ray with a white
heart that lands on a target's feet, a flash ring on the ground, 1 u
motes, no smoke and no embers (`5273-holy-statuses-study.md:28-33`).
Smiting strikes and Healing pours (`5273-holy-healing-study.md:30`). Worn
on a Monk, a Smiting enchantment is a brand, edged gold in the hex slot,
harm worn; a Healing enchantment is a lamp, a soft light with a white
heart `#fffaf0` in light `#ffe9b0` at the heart side, no edge. Soft is
help, edged is harm (`5273-holy-worn-study.md:28-34`). Divine Favor sits
at the brow (`5273-holy-favor-study.md:42`), the guard arc on the top rim
(`5273-holy-guard-study.md:33`), and Burning is the condition's own look
(`5273-holy-smiting-study.md:147`).

A Dervish's Holy keeps all of that and adds one thing: **the wash**,
light with no outline worn round the body. The rim is lit from inside,
r-3.5 to r, Holy's light `#ffe9b0` fading inward to nothing, 0.36 at the
rim. No heart, because a heart is a lamp; no edge, because an edge is
harm; nothing past the rim, so it sits under the brass ring at r+2.5 and
under Earth's crust, and leaves the Monk's places (heart side, hex slot,
brow, top rim, both shoulders, the front of the feet, the weapon hand)
to the Monk. A Monk's Holy is held in a place; a Dervish's is worn all
round. On it, in the lower half of the rim where nothing else lives, a
small soft gold **tell** says which zeal: made of four pieces, the
tongue (harm goes out), the bead (energy comes back), the bar (health
comes back) and the hollow (something removed).

The palette is the Holy family's and adds nothing: light `#ffe9b0`,
gold `#e8c060`, elite gold `#d4a72c`, core `#fffaf0` (the flared tell),
mote `#ffd978`, the warm edge `#a87a2a` on the rings only. Brass
`#e8c27a` is the renderer's ring; violet is the renderer's hex halo;
nothing here is either.

## Beside boards

- **Earth, board C (#5982, in progress) and D.** Earth on the same
  Dervish is matter crusted on and still, below r+6
  (`5273-earth-statuses-study.md`): plates on the shoulders, chest and
  nape, slivers out to r+6, a dust ring on the ground. The wash is light
  under the crust; the tells sit on the lower inside of the rim, where
  the plates (0.6 r at the shoulders, 0.42 r south at the chest) do not
  reach. Row 12 puts Holy's burst ring and Earth's dust ring in one
  second: a line of light that is gone in 0.3 s against grains that
  settle and stay.
- **Steel, boards A and B.** The scythe's sand grains are A's
  (`5273-steel-scythes-study.md:26-27`); B's release is the spend ring,
  fourteen grains leaving the Dervish, matte, no wash
  (`5273-steel-releases-study.md:33-36, 80-84`), drawn on
  `ImpactFrame.casterRemoved`. When a scythe ends a zeal, the zeal simply
  ends under the ring (B's Decision 7) and its payoff plays in the next
  message. Row 11.
- **The Monk's worn board.** A D/Mo wears a lamp at the heart side and a
  wash round the rim at once; they share no pixel and no shape. The
  answer bloom on the chest is borrowed as it is, sized by the heal.
- **The Paragon's Motivation board.** Its line on a Dervish's prayers
  ("light with no outline, worn round the body, against a plate of iron
  on the rim", `5273-steel-motivation-study.md:150`) is confirmed: the
  wash is that light; the Paragon's iron is outside the rim and the wash
  inside it.

## The nine

`packages/game-core/src/skills/catalog/dervish.ts` (C:) and
`skills/statuses/dervish.ts` (S:), `origin/main` `9ed3591bb6`
(2026-12-25), rank-12 values. "Flash" is a 0 s cast. Every one targets
herself at spell range with no attack; every status is an enchantment on
her (none is a form: `category: "form"` is the Avatars', S:394-514).

| Skill (catalog)                      | Cost, cast, recharge; worn                        | What fires, and what reaches the client                                                                                                                                                                                     | Slot, tell                      |
| ------------------------------------ | ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| Heart of Holy Flame (C:781, S:261)   | 10e, flash, 10 s; 30 s, `attackDamageType "holy"` | cast: 25 holy on nearby foes (81 u) in the cast's message; `ends`: Burning 4 s on nearby foes, `status-applied` per foe under this id                                                                                       | 1, a tongue                     |
| Balthazar's Rage (C:817, S:285)      | 10e, flash, 10 s; 20 s                            | cast: Burning 2.6 s nearby; `ends`: 1.8 strikes of adrenaline if a foe is in earshot, and `adrenaline-gained` is dropped at the wire (`game-session/src/wire.ts:482-484`)                                                   | 0, two tongues                  |
| Zealous Renewal (C:1405, S:602)      | 5e, flash, 10 s; 21 s, `energyPips -1`            | cast: 25 holy nearby; `bearer-hits`: +1 energy, a message of its own under this id (`skills/triggers.ts:325`, `#logFired`), `energy` set on it; `ends-early`: +4 energy under this id                                       | 2, a tongue and a bead          |
| Mystic Corruption (C:2307, S:916)    | 5e, flash, 10 s; 20 s                             | cast: Disease on adjacent foes (40 u), 10.4 s if she was enchanted, 5.2 s if not (C:2330-2364, two branches); `ends`: Disease removed from everyone in earshot, her included, a `status-removed` per cured body (S:920-930) | 3, a hollow                     |
| Pious Renewal (C:2498, S:369), elite | 5e, flash, 8 s; 8 s                               | cast: the status only (C:2513); `ends`: `recharge-reset` (an effect, no event), +4 energy, +24 health (`heal`, `received: "gain"`) in one message under this id (S:373-383)                                                 | 4, a bead and a bar, elite gold |
| Eremite's Zeal (C:2163, S:827)       | 5e, 0.25 s, 15 s; 10 s                            | cast: 2.6 energy per foe in earshot (350 u), at most 8, in the cast's message (C:2181-2187); `ends`: the same (S:831-839)                                                                                                   | 6, two beads                    |
| Meditation (C:2375, S:942)           | 10e, 0.25 s, 15 s, `losesAllAdrenaline`; 20 s     | `bearer-loses-enchantment`: +3.4 energy, a message under this id (S:946-951); its own end pays nothing (S:940-941)                                                                                                          | 8, a hollow and a bead          |
| Arcane Zeal (C:1992, S:769), elite   | 10e, 1 s, 5 s; 10 s                               | `bearer-casts-spell`: 2 energy per enchantment on her, at most 6 (S:773-781)                                                                                                                                                | 7, a bead, elite gold           |
| Mystic Vigor (C:2010, S:793)         | 5e, 0.25 s, 15 s; 20 s                            | `bearer-hits`: 13 health per enchantment, at most 25, a `heal` on herself in a message of its own under this id (`triggers.ts:325`); `healed`, `healedFor` on her own hit (`combat-feedback.ts:418-421`)                    | 5, a bar                        |

Every one begins with `status-applied` on her under its id (the duration
on the wire, `wire.ts:382-389`) and ends with `status-expired` or
`status-removed` (`wire.ts:413-415`). The wire keeps the energy and heal
amounts (`wire.ts:369-381`); the client flattens energy to a flag
(`combat-feedback.ts:446-453`) and keeps `healedFor`. A worn trigger
(`bearer-hits`, `bearer-casts-spell`, `bearer-loses-enchantment`, an end)
fires through `skills/triggers.ts:325` and `#logFired` logs it under the
status's own skill id, never inside the swing's or the spell's message.
Her own `status-applied` makes her a `marked` hit of every cast
(`combat-feedback.ts:433-435`). `adrenaline-gained` and `effect-skipped`
never leave the server.

## The Mysticism board plan

Confirmed as the issue proposed, by `attributeId` and kind; 27 = 9 + 9 +
9, the catalog's 27 top-level `dervish.mysticism` entries (C:148 to
C:2505) in catalog order: mystic-sweep, heart-of-fury, pious-haste,
heart-of-holy-flame, balthazars-rage, the five avatars, banishing-strike,
pious-fury, zealous-renewal, aura-slicer, rending-touch,
watchful-intervention, faithful-intervention, arcane-zeal, mystic-vigor,
extend-enchantments, imbue-health, intimidating-aura, eremites-zeal,
vow-of-silence, mystic-corruption, meditation, pious-renewal.

- **E, the zeals (9)**, this board: Heart of Holy Flame, Balthazar's
  Rage, Zealous Renewal, Mystic Corruption, Pious Renewal, Eremite's
  Zeal, Meditation, Arcane Zeal, Mystic Vigor.
- **F, the avatars and the vigils (9)**: Avatar of Melandru, Dwayna,
  Balthazar, Grenth, Lyssa (the forms: the renderer's generic `formed`
  cue, `arena-snapshot.ts:192-195`, `FORM_SCALE 1.35` at `:1045`, nothing
  per avatar yet), Vow of Silence, Intimidating Aura, Faithful
  Intervention, Watchful Intervention.
- **G, the steel, the touches and the stances (9)**: Mystic Sweep,
  Banishing Strike, Aura Slicer (Steel with Holy's accent, as A and B
  draw a scythe), Rending Touch, Imbue Health, Heart of Fury, Pious
  Haste, Pious Fury, Extend Enchantments.
- **No attribute (1)**: Enchanted Haste (C:762, `attributeId` undefined)
  joins the last Dervish board, as board C said.

What later boards take from E: the wash and the slot rule for every
Mysticism enchantment worn (F's vigils take slots too, or a place of
their own, F decides); the end beat, the light going out upward; the
burst (ray on her, ring to the reach) for any flash that strikes
around her; the spend under B's ring with the payoff in its own message.

## Decisions on the open points

1. **A Dervish's Holy: the wash and the tell.** A Mysticism enchantment
   is light with no outline worn round the body: the rim lit from inside,
   r-3.5 to r, `#ffe9b0` fading inward, 0.36 at the rim, under the brass
   ring, under the crust, clear of every Monk place. Each zeal lays its
   own wash and the washes sum (one 0.36, three 0.74 at the rim, never a
   line): how many she wears reads as brightness, with no count drawn.
   Which she wears is the tell: a soft gold mark, 2.6 u at most along
   the rim, in a slot 2.2 u inside the rim, nine slots at 22.5 degrees
   from the right (0) over the bottom (4) to the left (8), 4.6 u apart,
   fixed in view coordinates like the Assassin's hex slots and the
   Monk's places. Four pieces: the tongue (a flame licking out to 0.2 u
   short of the rim: harm goes out, now or at the end), the bead (energy
   back), the bar (health back), the hollow (a light with a hole: a
   removal). Harm and help in one skill are one tell of two pieces:
   Zealous Renewal is a tongue and a bead. Slot order is chosen so that a
   two-piece tell never neighbours another (two, one, two, one, ...):
   Balthazar's Rage (two tongues), Heart of Holy Flame (tongue), Zealous
   Renewal (tongue, bead), Mystic Corruption (hollow), Pious Renewal
   (bead, bar), Mystic Vigor (bar), Eremite's Zeal (two beads), Arcane
   Zeal (bead), Meditation (hollow, bead). Pieces of one tell are 1.8 u
   apart; neighbouring tells keep at least 1.0 u between pieces. **Which
   may share a look:** the two elites never stack, so they alone wear
   elite gold `#d4a72c`, and Arcane Zeal's single bead is told from
   Eremite's two and from Pious Renewal's bead-and-bar by count and
   company, never by tone against each other. Every other pair can
   stack and so differs in pieces. The scythe's haft lies over whichever
   slot it crosses (facing right, slots 0 to 2); a tell under a haft is
   a tell behind a weapon, as a brand behind a staff, and the wash still
   says Holy.
2. **The flash light.** Four of the nine burst at the cast. The burst is
   Holy's own judgement with her as the target: the ray lands on HER
   feet, 3.5 u wide as every judgement (`judge`), and the flash ring runs
   from her feet out to the reach, `nearby` 81 u or `adjacent` 40 u
   (`distances.ts:18-20`), in 0.3 s. No ray on the foes: what they take
   is their own look, the damage float, the Burning or Disease cue.
   Mystic Corruption's ring is visibly half the others'. Pious Renewal is
   a flash with nothing to strike and gets no ray and no ring: a ray is
   a light that lands on something. Apart from C's dust ring on the same
   body in the same second: Holy's ring is one thin line of light, gold
   over the warm edge, from a ray, gone in 0.3 s; Earth's is ochre
   grains on the ground that settle and stay. Nothing of Holy touches
   the ground but the ring; nothing of Earth leaves it. The ray and the
   ring play whether or not a foe is in reach: she is the target, the ray
   lands on her, and the cast is the one cue a flash gives. Only Pious
   Renewal, which never strikes anyone, has none. She is also a `marked`
   hit of her own cast (`combat-feedback.ts:433-435`), so anything drawn
   per hit skips `hit.marked`; the ray and the ring are drawn from
   `casterFeet`, never from a hit.
3. **The ends that give.** The end beat on her is the light going out
   upward, Holy's way: the wash fades over 0.6 s, the tell rises a
   quarter radius and fades, and nothing leaves it. Never pieces falling
   (that is Earth), and never motes: motes mean energy back, a plain end
   pays none, so Meditation or Zealous Renewal running out never looks
   paid. Energy back (Pious Renewal, Eremite's Zeal,
   Zealous Renewal's early end) is three motes off the tell, whatever the
   amount, because `energyGained` and `ImpactFrame.energy` are flags and
   the Mesmer's rule holds (`arcane-tempo.ts:21`). Health back (Pious
   Renewal) is the Monk's answer bloom on her chest, 4 u and a unit per
   18 health (`healedFor` is on the wire): 5.3 u for 24. The cure
   (Mystic Corruption) is Holy's own removal beat on each cured body, the
   smudge burning off the shoulder (`smudgeLift` with `burn`), one per
   `status-removed` in the end's message, nothing on a body with none.
   An end that strikes (Heart of Holy Flame's Burning) runs the burst
   ring out once more, from the rim this time, with no ray: the cast has
   the ray, the end does not, and the ray alone tells them apart: a B
   scythe can spend Heart of Holy Flame the second after its cast, so
   timing never may. **Balthazar's Rage's end shows the light
   alone**: the plain end beat as every zeal's, no motes, because there
   was no energy on the wire and motes mean energy. A field carrying the bearer's
   adrenaline would be a game-core card; this board does not ask for it,
   because the bar's own adrenaline fill is the only true cue and stays
   the renderer's.
4. **The engines.** Meditation (another enchantment ends on her), Arcane
   Zeal (she casts a spell) and Mystic Vigor (she lands a hit) each pay
   in a message under their own id. The answer is the tell flared: halo
   swollen to 2.5x, core white `#fffaf0`, 0.4 s, in its own slot, plus
   what was paid: three motes for energy (Meditation, Arcane Zeal), the
   answer bloom for health (Mystic Vigor, 4.7 u for 13 to 5.4 u for 25).
   No amount is shown; the wash's brightness already says how many
   enchantments she wears. Mystic Vigor's bloom is at her chest and the
   swing's steel at the foe, the scythe's reap between them: nothing
   overlaps. Meditation flares beside the ending zeal's own end beat in
   its own slot; it never reads the other zeal's frame, and needs not,
   because its own message is the trigger. A Dervish healing herself and
   a Monk's lamp answering look the same at the chest and differ at the
   rim: a flared point low on the rim is a zeal, a flared lamp upper
   left is Healing Prayers.
5. **The spend.** A B scythe, Signet of Pious Light, Pious Haste or
   Pious Fury ending a zeal early: the spending skill's message carries
   her `status-removed` (a spend is a `remove-status`) and
   `ImpactFrame.casterRemoved` holds the id (`skill-signatures.ts:396`):
   B's release plays, fourteen grains leaving her. The zeal's own
   `OnBodyEnd` must decline (releases Decision 7: a worn mark simply ends
   under the ring), and **`spentBy` cannot tell it to**: `SpentEnds` reads
   only `status-expired` (`guard-beats.ts:183-207`), so on a spend
   `spentBy` stays null and the light would go out under B's ring. The
   decline keys on **`OnBodyFrame.releasedBy`**, the render-side field
   board C names (`5273-earth-dust-study.md`, § For the renderer and §
   Gaps): the skill of a message whose caster is the body and which
   removed the status. C1 (#5994) adds it; E1 reads it. A strip by a foe
   is the same `status-removed`, told apart by whose message it is: the
   foe's skill removed it, `releasedBy` stays null, no grains, the plain
   end beat. The payoff is a later message under the zeal's own id (Pious
   Renewal's energy and health, Eremite's energy, Zealous Renewal's
   `ends-early` energy) and its impact plays as when the zeal ran out:
   motes, bloom. Two messages, two beats: grains, then the payoff.
   Whether a strip's end pays is the sim's business; the art follows the
   messages. Confirmed: `OnBodyEnd` is played from the last worn frame
   once the status drops out of the snapshot (`skill-signatures.ts:666-669`),
   so the frame it gets carries `releasedBy`, and declining is one check.
6. **Reads apart and the stack.** Row 10 and row 13: Pious Renewal,
   Heart of Holy Flame, Mystic Vigor and the crust on one Dervish (one
   wash at 0.74, three tells in slots 4, 1, 5, plates over the wash and
   clear of the slots, the brass ring outside); a D/Mo with a lamp at the
   heart side and a wash round the rim; Zealous Renewal beside Heart of
   Holy Flame beside Balthazar's Rage, five tongues and a bead along the
   lower right. Eight facings: the wash and the slots do not turn, only
   the scythe does (row 12). The bar line and r+8 (#5883, #5652): nothing
   of a zeal leaves the rim but the motes (gone by r+4) and the rings on
   the ground; the bloom is on the chest; nothing enters the band over
   the bar (row 12, panel 3).
7. **Floors and load.** Rows 14 and 15. A figure in play has no disc
   under her: only the half-black shadow off to her lower right
   (`paintFigureGround`, `body-painter.ts:147`; centre 0.24 r, 0.21 r,
   half-axes 0.95 r, 0.70 r) and the sprite. So slots 6 to 8 lie on bare
   floor and slot 5 on the shadow's edge, and no tell may count on the
   body's dark. Every tell sits in a seat instead: the body's dark
   carried under it, black at 0.8 out to the piece's edge and feathered
   0.9 u past it, which vanishes into a disc or a shadow and carries the
   piece on a bare floor. Against its seat the gold reads 8.0 on the
   heavenly cream and the elite's gold 6.1 (bare: 1.3 and 1.7), and 9.5
   and 7.3 on snow. The wash is not seated: on a pale floor it goes
   wherever no sprite or shadow covers it, and the seated tells and the
   ring's warm edge `#a87a2a` say "Holy" there, as every Holy ring does.
   An 8v8 with three
   Dervishes recasting Pious Renewal every 8 s: per cycle a wash arriving
   (one gradient fill), an end beat (a fading fill, a moving tell), three
   motes and a bloom; Mystic Vigor on a scythe at 1.33 swings a second
   is a flare and a bloom per hit, the dearest thing here, and still one
   bloom. Nothing on the ground persists. Reduced motion is Holy's: the
   wash laid whole, the burst ring at rest at its reach for 0.3 s, the
   end dimming in place with no rise, the flare a still
   white core, the bloom at full size.

## Reads apart

- **From the renderer's brass ring**: the ring is outside the rim at
  r+2.5; the wash is inside it and fades inward. One says enchanted, the
  other says Holy.
- **From a Monk's lamp**: a lamp is a disc with a white heart at the
  heart side; the wash has no heart and no disc.
- **From a Monk's brand**: a brand is edged, outside the rim, upper
  right; a tell is soft, inside the rim, lower half.
- **From Earth's crust and dust**: matter over light; the crust is matte
  ochre on the lit rim; the dust ring is grains that stay while Holy's
  ring is a line that goes.
- **From the hex halo**: violet, outside the foe's rim; nothing of a zeal
  is violet or outside a rim.
- **Among the nine**: by pieces (tongue, bead, bar, hollow), count (one
  or two) and tone (elite gold on the two that never stack), and by slot
  when a build wears several.
- **The cast from the end under one id**: a ray means she cast; a ring
  with no ray means it ended.
- **An end from an engine**: an end takes the wash with it; an engine's
  answer leaves it.

## The stack

A Dervish wears at most a handful of these at once, in fixed slots, so
the ladder never crowds: slots are 4.6 u apart and pieces of
neighbouring tells keep 1.0 u between them (the pitch at 22.5 degrees
on a radius of 11.8 u is 4.63 u; a two-piece tell spans 1.8 u plus a
piece, at most 3.6 u). Washes sum but never reach a line: at nine, 0.98
at the rim, still a gradient with no edge. The crust's plates sit at
0.6 r on the shoulders and 0.42 r south, above the slot ring at 0.84 r;
the lamp at the heart side (0.71 r, upper left) is 4 u from slot 8; the
brow seal is above the top of the rim's inside, where there is no slot.

## Floors

Rows 14 and 15. Grass, hall, snow, heavenly: the kit (the stack worn, a
flash cast, an end with its payoff) and the ladder, row 15 drawn on the
ground a figure really has: no disc, the shadow ellipse lower right, a
stand-in sprite over the slots under it. Nothing in play is on the
body's own dark. The tells carry by their seats (Decision 7), the rings
and motes by Holy's warm edge, already proven on the pale floors by the
statuses and healing boards. The wash is the one thing a pale floor
takes: it shows on the shadow and faintly on snow's grey, and off the
sprite it is gone on the heavenly cream (row 14's last panel). That is
accepted rather than fixed: the wash is the worn state's colour, never a
zeal's only tell, and every zeal keeps its seated slot piece.

## Reduced motion

The wash laid whole at the cast, no growing in. The burst ring at rest
at its full reach for 0.3 s, no run; the ray as the statuses board draws
it still. The tell lit at once. The end dims in place, wash and tell
fading together, no rise; energy motes stand still at the tell. An end
that strikes shows its ring
at rest at the reach. An engine's flare is a still white core for 0.4 s.
The bloom opens at full size. Floats, cues and bars are the renderer's
and already still.

## For the renderer

All of E keys on what `origin/main` `9ed3591bb6` already sends. Hooks
and fields, `apps/web/src/render/skill-signatures.ts`:

- **The nine are `onBody`**, keyed on the enchantment's status id, each
  with an `end` (`OnBodyArt.end`, `:651`; `OnBodyEnd`, `:664-669`, 0.6 s).
  The frame (`OnBodyFrame`, `:537`) gives `worn` (`:575`), `startedAt`
  (`:558`) for the arrival (0.3 s: the wash grows in from the rim, the
  tell lights at 0.6), `endsAt` (`:559`) unused (no mark counts down),
  `renewedAt` (`:607`) unused (none of the nine renews silently),
  `moving` and `facing` (`:549, :554`) unused (the wash and the slots do
  not turn), `releasedBy` (board C's render-side field, § Gaps; not `spentBy`,
  `:615`, which a spend never sets): when set the `end` returns at once,
  else it plays the light going out. Each zeal paints its own wash; the
  compositor sums them. The wash is a radial gradient from r-3.5 (alpha 0) to r (0.36), light `#ffe9b0`; the tell is drawn with no line caps
  that matter (the bar is a 2.6 u round-capped stroke, the tongue a
  filled path, the bead and the hollow circles).
- **The cast burst is `impact`** under the four flash ids
  (`heart-of-holy-flame`, `balthazars-rage`, `zealous-renewal`,
  `mystic-corruption`): drawn when `casterApplied` (`ImpactFrame`,
  `:392`) holds the id: that is the cast's message and no other (the
  ends carry no `casterApplied`), so every later message under the id
  declines. The ray at `casterFeet` (`:378`), the ring from it to the
  reach, 81 u or 40 u by id, both whether or not a foe is in reach
  (Decision 2). She is herself a hit of the cast, `marked`
  (`combat-feedback.ts:433-435`), so with no foe near `hits` is her
  alone; nothing here is drawn per hit, and anything that ever is skips
  `hit.marked`. Pious Renewal has no cast art.
- **The end payoffs are `impact`** under the zeal's id, drawn on the end's
  message: Heart of Holy Flame when the hits carry `applied` holding
  `burning` and `casterApplied` does not hold the id (the ring, no ray);
  Mystic Corruption when a hit's `removedIds` holds `disease` (the smudge
  burning off each such body), which needs the art to set
  **`removalHits: true`** (#5374): the cure only removes statuses, and
  without it the message makes no hit and `removedIds` is read off an
  empty list; Pious Renewal, Eremite's Zeal and Zealous
  Renewal when `energy` is set (three motes at the slot's point on the
  caster), which needs **`energyOnly: true`** (`ImpactArt`, `:490`;
  `playsAtCaster`, `combat-feedback.ts:244-248`): an energy-only message
  has no hits and no `skill-used`, and without the opt-in it never plays.
  Pious Renewal's end has her heal as a hit and sets it all the same; Pious Renewal's bloom from
  her own `healedFor`. The impact needs the caster's slot point: the
  slot angle is a constant per id and the caster's radius is the
  body's, so `casterFeet` and `ACTOR_RADIUS` suffice (the slot is 2.2 u
  inside the rim, feet are 0.85 r below the centre). Balthazar's Rage
  has no end art beyond `OnBodyEnd`.
- **The engines are `impact`** under their own id, each a message of its
  own fired by the worn trigger (`skills/triggers.ts:325`, logged by
  `#logFired`), never inside the swing's or the spell's message: `energy`
  set, with `energyOnly` (Meditation, Arcane Zeal, Zealous Renewal's +1),
  or `healed` on the caster's own hit (Mystic Vigor). Nothing hooks the
  attack's message. The flare is the tell redrawn
  with `flare` 1 for 0.4 s; the motes and the bloom as above.
- **The spend** needs board C's `releasedBy`: `casterRemoved` (`:396`) is
  B's ring, `releasedBy` the decline (Decision 5). `spentBy` stays null on
  a spend and is never read here.
- **Declines through `takes`**: every message under a zeal's id that
  carries neither `casterApplied` with the id, nor `energy`, nor
  `healed` on the caster, nor a hit with `applied` or `removedIds`. Her
  own `marked` hit from the cast counts for none of these.
  A strip (`status-removed` by a foe's skill) arrives under the foe's
  skill id and never reaches a zeal's hooks; the body's `end` plays.

### Gaps, named

Each but the last needs data the client lacks. None is added here; one,
`releasedBy`, is C1's.

- **`releasedBy`** (`OnBodyFrame`, render-side, no wire change): the
  skill of the message whose caster is the body and which removed the
  status. Named by board C, added by C1 (#5994), read by every zeal's
  `end` to decline under B's ring. Not on `main` at `56cada89ac`.

- **Balthazar's Rage's adrenaline**: `adrenaline-gained` is dropped at
  the wire (`wire.ts:482-484`). The end shows the light alone. A wire
  field for the bearer's adrenaline would be a game-core card; not asked
  for by this board.
- **Pious Renewal's recharge reset**: `recharge-reset` is an effect, not
  an event (`effects.ts:3198`); the skill bar is its cue. Nothing drawn.
- **Counts per enchantment or per foe** (Arcane Zeal, Mystic Vigor,
  Eremite's Zeal): amounts, flattened to a flag or carried as
  `healedFor`; the art shows three motes or a bloom by health, never a
  count.
- **Which enchantment ended for Meditation**: not in Meditation's
  message, and not needed: the ending zeal plays its own end beat.
- **Whether a strip's end paid**: the sim decides; the payoff is its own
  message when it does.
- **The wash on pale floors**: not data, a read. Off the sprite and the
  shadow the wash is 1.0 to 1.3 against cream, snow and sand, and no
  edge may be added ("no edge" is this study's rule). It goes; the
  seated tells and the ring carry "Holy" there (§ Floors).

### Slice cut

Lane `area:render-5`, after C's and D's slices, two slices:

- **E1, the mark and the four flashes with their ends** (rows 0 to 5):
  the wash, the slot ring and the four pieces as one `holy-zeals.ts`
  vocabulary; `onBody` with `end` for all nine ids (the worn art is the
  same code with a per-id tell table, so E1 lays all nine marks); the
  cast burst for the four flash ids; the end ring for Heart of Holy
  Flame, the cures for Mystic Corruption, Pious Renewal's motes and
  bloom, Zealous Renewal's early-end motes; `energyOnly` on the energy
  payoffs, `removalHits` on the cure. Everything it keys on
  (`casterApplied`, `casterFeet`, `energy`, `healedFor`, `applied`,
  `removedIds`) is on the frames today but `releasedBy`, which is C1's
  (#5994): E1 goes after C1.
- **E2, the engines and the payoffs** (rows 6 to 9): Eremite's Zeal's
  cast and end motes, Meditation's and Arcane Zeal's flare and motes,
  Zealous Renewal's +1 motes, Mystic Vigor's flare and bloom on her own
  `healed`, each in its own message. After E1.

## Out of scope

Any `.ts` under `apps/web/src/render`; any catalogue, status or wire
change; F (the avatars and the vigils) and G (the steel, the touches and
the stances) beyond the plan's counts; the avatar transformation itself
(F's study); Earth Prayers (C, D) and the Dust Cloak the crust stands in
for; Scythe Mastery (A, B) and B's release beyond calling it; the
Burning and Disease condition looks and cues; the brass ring, the
upkeep mote, the bars and the floats.
