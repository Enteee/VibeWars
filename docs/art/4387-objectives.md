# Objectives study (#4387)

Mock: `4387-objectives-mock.png` (800×604): every state on a hall floor, three teams. Regenerate
with `node scripts/assets/4387-objectives-study.mjs docs/art` (needs inkscape). It is a guide for
`flag-art.ts`, `altar-art.ts` and `rez-shrine-art.ts`, not coordinates. It reuses the
[#4385 shrine language](4385-shrine.md): the biome's stone with a lit top and a darker right face,
the `#101418` outline, team shapes ● your side ◆ foe ▲ third, a glow disc (0.22 fill, 0.6 edge),
a 2 s breath (±15 %), a 0.6 s burst ring, all static under reduced motion. Original look.

## Flag

A banner on an iron pole, **1.2 body heights** (55 px), cloth in the real team colour with the
team's shape on it, a gold finial. Footprint ≤ 12 u.

- **Home:** upright over the team glow disc; the cloth tip sways ±4 px (static when still).
- **Carried:** drawn small on the carrier's back, with a team-colour ring under the carrier.
- **Dropped:** tilted ~60° on the ground inside a pulsing ring in its own colour ("pick me up").

## Relic

A stone reliquary (an urn, not a flag), 0.5 body heights, with a faceted gem on top. Neutral at
home: unlit grey gem, faint stone disc. The gem takes the carrier's colour (shape not needed on a
12 u object; the carrier's ring carries it). Carried and dropped as the flag.

## Flag stand

A low stone drum (14 px) with an iron pole and **two sockets**. Empty: sockets unlit. Held: sockets
and the glow disc in the holder's colour, plus the #4385 arc (5 px, clockwise from the top, dark
backing) filling toward `STAND_HOLD_SECONDS`. At full the arc stays and the burst ring fires once.
Footprint ≤ 18 u.

## Altar

A broad stone dais (16 px) with an inset top slab. Neutral: slab unlit grey. Held: slab lit in the
holder's colour with a specular streak, the holder's shape on the dais front, the glow disc under
it; the burst fires when the holder changes. Footprint ≤ 24 u.

## Resurrection shrine

A small team shrine: stone drum, team-colour crystal, the team's shape on the front. It keeps the
`SHRINE_RADIUS` ground circle as a tinted disc and ring. Footprint 15 u (≤ 0.45 × 40 u). When bodies
resurrect there the burst ring fires once per snapshot, in the team's colour.

## Readability

- Each piece is told apart by silhouette first: banner (tall, flat), urn (squat, gem), pole on
  a drum (stand), wide drum with a lit slab (altar), crystal (resurrection shrine).
- Colour is never alone: shape on flag cloth, altar front and rez shrine; the arc carries the stand.
- No new strings.

## Open for the OK

- The relic gem has no shape; the carrier's ring and the colour carry the team. Say if you want a
  shape engraved on the urn's front.
