# Meteor Shower signature study (#5272)

The first signature skill look (ADR-0070). This page is the asset
study the renderer is built from; the type language it sits on is
[3191-skill-visuals.md](3191-skill-visuals.md), the palette and light
are [visual-style.md](visual-style.md) §1 and §2.

![Meteor Shower study](5272-meteor-study.png)

`node scripts/assets/5272-meteor-study.mjs` regenerates the board.
Row 1 is the parts, row 2 one strike at 2 px per unit, row 3 the same
beats at the 1080p game zoom with a friend and a foe in the area.

## What the renderer draws

Everything is flat fills, polygons and stepped alpha rings: no blur,
no gradients, so Phaser's graphics paint the same pixels. `R` is the
area radius, 40 units. Times are relative to the strike.

| Piece     | Shape                                                                                                                                                                                                                                                  | Colour                                                                                      | When                                     |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- | ---------------------------------------- |
| Telegraph | 6 stacked discs at r, 0.86 r … 0.3 r, each alpha 0.10 (centre ≈ 0.5). r grows 0.3 R → 1.0 R, linear.                                                                                                                                                   | `#000000`                                                                                   | −1.0 s → 0, pulses 2 and 3 only          |
| Rock      | 8-point blob, radius 7 u, dark edge 0.7 u; lit north-west facet; two hot cracks on the trailing side; glow disc 1.6× at alpha 0.22.                                                                                                                    | body `#3a2b22`, facet `#6e5a4b`, edge `#1c1410`, cracks `#ff8a3d` `#ffd23d`, glow `#ff9040` | falls from the upper left, lands at 0    |
| Trail     | Two wedges back along the fall: outer 3–7 rock radii at alpha 0.5, inner 70 % at alpha 0.75; 4 embers fading.                                                                                                                                          | outer `#ff8a3d`, inner and embers `#ffd23d`                                                 | with the rock; longer as it speeds up    |
| Streak    | The trail alone, 55 u long, ending at the strike point.                                                                                                                                                                                                | as the trail                                                                                | pulse 1 only, ≤ 0.15 s before 0          |
| Flash     | Discs 1.3 R / 1.0 R / 0.62 R / 0.32 R at alpha 0.4 / 0.65 / 0.85 / 0.95, and a 1 u ring at 1.3 R; all × (1 − t/0.15).                                                                                                                                  | `#ff8a3d`, `#ffd23d`, `#ffe890`, `#ffffff`, ring `#ffd23d`                                  | 0 → 0.15 s                               |
| Debris    | 8–12 chunks, 2–5 u, 6-point blobs with a lit facet; every third has an ember edge and spot. Ground point moves 0.22 R → 0.8–1.3 R; height a parabola peaking ≈ 0.3 R. Shadow disc at the ground point, offset south-east by 0.35 × height, alpha 0.35. | as the rock; shadow `#000000`                                                               | 0 → 0.6 s                                |
| Scorch    | Three jittered blobs 1.05 R / 0.8 R / 0.5 R, alpha 0.3 each (centre ≈ 0.66); 7 radial cracks 0.9 u from 0.08 R to 0.93 R; the inner third of each crack glows for 1 s after a strike.                                                                  | `#140e0a`, cracks `#090604`, ember `#8a3c18`                                                | first strike → area end, then fade 1.5 s |
| Pool      | As today, dimmed to 65 % under the scorch.                                                                                                                                                                                                             | `#ff9640`                                                                                   | unchanged                                |

Camera shake at the strike: about 140 ms, intensity ≤ 0.003, once per
frame, only when the point is in view and reduced motion is off.

## Readability (row 3)

- The telegraph, scorch and flash are ground art: under bodies, health
  bars, hazards and the dashed harm edge. The friend ring and foe ring
  stay the loudest things in the area at the 1080p zoom.
- Debris chunks are particles like the hit sparks: at most 5 u, over
  bodies for 0.6 s. Nothing else crosses a body.
- Reduced motion: the shadow is full-size for the whole second, there
  is no rock, trail or debris, one flash frame at the strike, and the
  scorch as normal.
- No red or blue anywhere: the rock is cold brown, the fire is the §1
  danger pair, the scorch is near-black.

## Light

One sun from the north-west. The rock arrives from the upper left along
the light, its lit facet faces the sun, and every shadow on the board,
the telegraph's offset-free disc aside, falls south-east. The telegraph
is centred on the strike because it is the rock's shadow at the moment
it lands, not where the rock is now.
