# Holy: Smiting Prayers strikes, shot and areas: signature study (#5331)

Monk slice 1 of the signature skill visuals ([#5273](https://github.com/Enteee/VibeWars/issues/5273),
[ADR-0070](../adr/0070-signature-skill-visuals.md)) and the first **Holy**
family board: the twelve Smiting Prayers strikes, the one shot and the
three areas. Row 0 is the family language. Each skill then has a row of
four beats: cast, the instant or the travel, impact, and the bonus, the
pulse or the end beat. Row 13 puts the kit on the three palest shipped
floors without and with the warm edge, because white-gold on pale stone
is this family's risk. Row 14 puts it on the two darkest floors, with an
overlap and a 4v4 at game zoom. Row 15 puts an elite caster's #5274 sigil
beside Symbol of Wrath and Kirin's Wrath to prove they read apart. The
board shares `skill-signature-study-lib.mjs` with the Elementalist boards;
the Holy shapes are in `holy-study-vocab.mjs` so the later Holy boards
(Smiting hexes and enchantments, Healing, Protection, Divine Favor) draw
the same light.

![Holy smiting study](5273-holy-smiting-study.png)

`node scripts/assets/5273-holy-smiting-study.mjs` regenerates the board.
1.4 px per unit, bodies of radius 14 (`ACTOR_RADIUS`), caster left in the
friend blue ring, target right in the foe red ring, adjacent foes 40 units
off. Every shape is a flat fill, a polyline or a stepped-alpha disc, which
is all `SignaturePainter` has.

## Family language

Holy is **judgement from above**: light that strikes down onto a point,
never up from the ground like Fire or Earth. It is clean and bright: no
soot, no dust, no debris, and nothing lies on the ground afterwards but a
fading ring or symbol. Smiting is the Monk's damage, so it is harder and
sharper than a heal glow: narrow shafts, hard edges, crisp rings.

| Role       | Hex       | Where                                                             |
| ---------- | --------- | ----------------------------------------------------------------- |
| core       | `#fffaf0` | the white heart of every shaft, flash, spike and palm             |
| light      | `#ffe9b0` | the shaft body, the ring, the lit spike                           |
| gold       | `#e8c060` | the shaft's outer step, the symbol's lines, the dim spike         |
| edge       | `#a87a2a` | the warm outline on every shaft, ring, spike, bar and symbol line |
| mote       | `#ffd978` | the 1-unit motes and the mote thread                              |
| glow       | `#f0d890` | the ground under a column                                         |
| jade       | `#b9e3c4` | Stonesoul Strike's tint, in the burst rays only                   |
| jade deep  | `#6fae86` | the edge of those rays                                            |
| elite gold | `#d4a72c` | #5274's sigil, on the board for comparison only                   |

Red and blue are never used. The jade is a tint in six short strokes,
never a fill, so it does not read as Water.

## The ray

`holyRay(p, w, h, k, a)` is the family's one shape. It lands on a feet
point `p`, `w` units wide at the bottom and `h` tall, widening a quarter
toward the top. It is four stacked tapered polygons: the edge at the full
width, gold at 0.78, light at 0.5, the white core at 0.22. Each is cut
into three vertical segments of alpha 1, 0.6 and 0.28, so the shaft fades
upward and reads as falling from above. At the bottom lie a landing flash
(an edged white ellipse on the ground) and a short white flare up the
shaft. `k` is the beat: 0.15 is the first thin line, 1 the full shaft,
and above 1 the shaft dims toward 2. Sizes in the slice: 3 to 4 units for
the small rays, 6 for a plain strike, 10 for Word of Censure's heavy ray,
14 by 45 for Bane Signet's hammer blow, 12 for Ray of Judgment's column
and 18 for Signet of Judgment's pillar.

The **warm edge** is what carries the family on pale floors. On the
heavenly ground `#e8dfc8` an edgeless ray, ring or symbol is the floor's
own value and vanishes (row 13, first panel); with the edge as the outer
step everything reads, and it still reads as light rather than as brown
because the edge is never more than a quarter of the width (second
panel). On dark floors the edge is invisible and costs nothing.

## The rest of the kit

- `flashRing(p, r, a)`: the crisp ring at a landing, a ground ellipse (ry
  half rx) with the edge outside and the white inside. 14 units for a
  strike, 40 for Signet of Judgment's adjacent reach.
- `shockRing(b, r, a)`: a round ring at body height, the push of Banish
  (15 to 24 units, 48 on a summoned target) and the blow of Bane Signet.
- `holyMotes(p, n, R, rnd, k, a)`: 1-unit gold motes drifting up and
  fading, `k` the beat.
- `moteThread(a, b, n, rnd, k)`: motes strung on a shallow arc from the
  target to the caster's hand, Castigation's energy return.
- `pinFlash(d, a)`: a white burst with four short rays over a fallen
  body, for every `knocked` hit.
- `spear(p, d, len, rnd)` and `splinters(p, n, R, rnd, a)`: Spear of
  Light's 20-unit shaft with its tail and shed motes, and the nine light
  slivers it shatters into. The spear has no sprite row.
- `runeLine(b, len, a)`: Word of Censure's 16-unit straight bar with end
  ticks, 7 units over the head. A bar, not a ring, and it sits between
  the head and the name so it covers neither.
- `palmFlash(b, n, R, rnd, k, tint)`: Holy Strike's flash at the chest
  with six rays bursting sideways; Stonesoul Strike passes the jade tint.
- `symbol(c, r, flare, a)`: Symbol of Wrath's square and cross on the
  ground at the target's spot, seen at a slant.
- `pillar(c, w, h, glowR, rnd, throb, a)`: a steady column with the
  ground glowing under it; `throb` adds the inner brighter shaft and the
  white sparks at the base.
- `spikeFence(c, R, n, sweep, a)`: Kirin's Wrath's ring of short light
  spikes round the caster's spot, lit in a sweep.
- `eliteSigil(b)`: #5274's sigil as the renderer draws it at full reach,
  for comparison only.

## The twelve

Units are game units, times are what the captions show.

1. **Smite**. A 6-unit ray onto the feet with a 14-unit flash ring, 150
   ms, then the shaft fades upward over 250 ms. On `damage === 2` a second
   3.5-unit ray lands 5 units to the side 80 ms later while the first is
   dimming: a double strike.
2. **Banish**. The ray, and a 15-unit shock ring at body height that
   expands to 24 units and fades over 250 ms: the target is pushed out of
   its body. On a summoned target the ring is twice the size with a second
   fainter ring behind it.
3. **Spear of Light** (projectile). A 20-unit slim spear with a 12-unit
   tail and six motes shed behind it; on the chest it shatters into nine
   light splinters flung to 18 units, 150 ms. On the bonus a short 4-unit
   ray drops on the spot as the splinters fade. Its `SKILL_SPRITE` row
   goes.
4. **Word of Censure** (elite). A heavy 10-unit ray and a 16-unit flash
   ring, then the rune line stamped over the head as the shaft dims, alone
   for 600 ms. One look: the recharge is not read.
5. **Bane Signet**. A hammer blow: a 14 by 45 shaft, a 12-unit flash ring
   and a 20-unit shock ring, no dust. On `knocked` the ring is 30 units
   and the pin flash holds the fallen body.
6. **Castigation Signet**. The plain ray. On `energy`, ten motes leave the
   target on an arc toward the caster over 300 ms and the hand lights for
   100 ms when they arrive.
7. **Signet of Judgment** (elite). An 18-unit pillar with a 22-unit
   ground glow and a flash ring out to the adjacent radius, 120 ms; each
   other hit gets a 3.5-unit ray, each `knocked` body a pin flash. All of
   it fades upward over 300 ms. The biggest strike of the slice, and still
   no shake.
8. **Holy Strike** (touch). A palm flash at the chest with six rays
   bursting sideways to 18 units at body height, 150 ms, nothing on the
   ground. On `damage === 2` a 5-unit ray from above joins it.
9. **Stonesoul Strike** (touch). Holy Strike's code with the burst rays
   tinted pale jade on a deeper jade edge; the core stays white.
10. **Symbol of Wrath** (groundPulse). A 16-unit square and cross etched
    on the ground at the target's spot for 5 s. Each pulse the lines flare
    with a white core, a 3-unit ray drops on the centre and six motes rise,
    200 ms. In the last second it fades to nothing. It never moves with the
    target.
11. **Ray of Judgment** (elite, groundPulse). A steady 12-unit column onto
    the spot with the ground glowing out to 20 units under it for 5 s.
    Each pulse a brighter throb down the column and eight white-hot sparks
    at the base, 250 ms. In the last second the column thins and fades
    upward. Burning is the condition's own look.
12. **Kirin's Wrath** (groundPulse). Sixteen 10-unit light spikes on a
    40-unit ring round the caster's spot for 5 s. Each pulse a sweep round
    the ring lights them in turn to 18 units with a white core, 300 ms.

## Apart from the elite sigil

Holy never draws under the caster: that is the #5274 sigil's place. The
sigil is a doubled gold ring with a diamond at each quarter, round, at
1.5 radii, gone in 600 ms. Symbol of Wrath lies at the **target's** spot
and is a square and a cross, edged, for 5 s. Kirin's Wrath is centred on
the caster but is a 40-unit ring of standing spikes, not a flat disc. Row
15 shows each pair on the same panel, on the study floor and on the
heavenly ground.

## Apart from a heal

A heal is a soft wide glow round an ally with no edge and no shaft. A
smite is a narrow shaft with a hard edge onto a foe (row 0, last panel).
The later Healing and Protection boards get their own vocabulary; nothing
in this one is soft.

## Pale floors

The heavenly ground `#e8dfc8`, snow `#7d8a8e` and wet sand `#878472` (row
13). The edge rule above is the whole answer: with it, every shape reads
on all three; without it, only the shock ring's body-height line survives
on the heavenly ground.

## Dark floors

Training Ground grass `#353926` and the hall flagstone `#3a3834` (row
14). Light on dark is this family's easy case. No rim is needed anywhere.

## Reduced motion

Still frames: each skill's still is its impact beat with the full shaft
standing (no fall, no fade upward), the flash ring at full size, no
motes, no mote thread flow (the motes stand on the arc), no spear flight
(the spear at the midpoint), no sweep (all of Kirin's spikes lit), no
throb (the column with its ground glow). The symbol stands at its resting
line width.

## Out of scope

Monk slice 2 (Smite Hex, Smite Condition, Signet of Mystic Wrath, Signet
of Rage, the Scourges, Defender's Zeal, Judge's Insight, Holy Wrath,
Balthazar's Aura, Spirit and Pendulum, Judge's Intervention, Reversal of
Damage, Shield of Judgment, Zealot's Fire, Retribution, Strength of
Honor), Healing, Protection and Divine Favor, the Burning condition look,
mechanics and sound.
