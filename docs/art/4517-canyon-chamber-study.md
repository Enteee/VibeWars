# Canyon chamber study (#4525, for #4517)

Mock: `4517-canyon-chamber-mock.png` (1560×760, 70 KB): the six elements, one panel each.
Regenerate with `node scripts/assets/4525-canyon-chamber-study.mjs docs/art` (needs inkscape and
imagemagick for the 128-colour squeeze). The mock is a guide for the implementation cards, not
coordinates. Tiles are 32 u; a body is 12×46 px at zoom 1 (H). Costs are estimates.

## 1. Drawbridge in a wall

- **Look:** a stone wall with a ditch gap, a windlass lintel with two iron wheels. Oak planks with
  two iron bands `#7a4e26` / `#2a2a30` (the `GATE_DOOR_LOOK` family, so it is a gate).
- **Raised:** the leaf stands upright in the opening, chains taut up to the wheels, the ditch dark
  below it. It reads as a bridge pulled up because the chains and the open ditch show. Blocks
  (`blocks: all`).
- **Lowered:** the leaf lies across the ditch as a plank deck, planks run along the walking
  direction, chains slack, a warm lit top edge. Walkable.
- **Transition 0.8 s:** the leaf folds on its hinge, chains pay out, one dust puff. Reduced
  motion: swap frames.
- **Footprint:** 5×2 tiles (gap 150 u wide, ditch 2 tiles deep). **Layer:** wall pass (raised leaf),
  ground pass (deck, ditch). **Light:** none of its own; the deck takes the map's light.
- **Cost:** ~6 KB atlas (two leaf frames + 3 fold frames), 0 lights.

## 2. High-ground target

- A round bullseye (cream, red, cream, red) on an oak post with a crossbar, rope `#c9a26a` running
  from it to the bridge's counterweight stone on the chain. The rope is the proof it belongs to the
  bridge.
- **Idle:** target upright, rope taut. **Hit:** target spins 25° with a ✕-free pale-gold flash,
  rope goes slack (dashed), the weight drops; the bridge lowers.
- **Footprint:** 1×1 tile on the ledge, 1.3 H tall. Reachable by line of sight only from the
  ledge: the wall below hides it. **Layer:** wall pass. **Light:** none.
- **Cost:** ~3 KB atlas (idle, hit flash), 0 lights.

## 3. Holy chamber and fallen soldiers

- A room 8×6 tiles: warm sandstone floor `#6a5a44`, back and side walls in the canyon rock, two
  pale-gold light shafts from the roof (`#fff1cc` at 0.2) and a soft gold floor pool. Quiet: no
  motes beyond slow gold dust. The shrine (#4385 plinth, gold vessel) stands at the back centre;
  a ghost spot (pale green, the ritualist ghost language) beside it.
- **Fallen soldiers:** a new decor kind `fallen-body`, 4 variants: lying left, lying right, curled,
  sword beside. Each 40×10 px, flat, a low dark outline, faded tunic in non-signal tones (brown `#6b5f52`, grey `#4f5358`,
  dull `#5a4d42`), never friend blue or foe red (reserved for live bodies). Told apart from a
  knocked-down figure (#4286) by being darker, flatter (10 px tall, no upright limbs), with no
  bars, name, outline halo or team mark. No blood. Stacked 8–10 on the floor, overlap allowed, ground pass.
- **Light:** one warm light `#ffcc4d`, 0.6, no flicker, radius 260 u, at the room centre.
- **Cost:** ~5 KB atlas (4 variants), 1 light.

## 4. Back door, switch, portal

- **Back door:** pale stone `#c9b98f` with a gold inlay cross and ring `#ffcc4d` in a stone frame.
  Not oak, not iron: a different family from the drawbridge, so the two never confuse.
- **Open:** the slab sinks (0.5 s), the doorway is dark, the portal shows behind it in the existing
  teleport look (blue swirl `#6fa0ff`, bright core). **Footprint:** 2×1 tile, wall pass.
- **Switch:** the existing lever (stone base, wooden arm, brass knob); a gold dotted trail from it
  to the door shows the link while the door is shut, fades once open.
- **Cost:** ~4 KB atlas (door shut, door open), 0 new lights (portal glow is its own).

## 5. Divine favor on a body

- A **ground ring**: a thin gold ellipse line `#ffcc4d`, 2.5 px, 30 u wide, no fill (gold stays on thin lines
  beside the warm danger pair), with a dashed pale-gold inner ring; plus a 2 px gold body rim at 0.6. Same family as the ranger stag (#4430).
- It sits under the feet and around the silhouette; the enchantment icons above the head and the
  team pip are untouched. Greyscale: the ring is the lightest low-contrast thing at the feet; the
  rim is a 2 px line, not a fill, so team colour stays readable.
- **Motion:** pulses at 3 s, ±10 %. Reduced motion: steady. The tutor gets the same ring.
- **Draw layer:** under the body, over the ground. **Cost:** 0 atlas (vector), 0 lights.

## 6. Lava in the tunnel

- A **standing** molten zone (`ZONE_LOOK.molten`: hot core `#ffd23d`, body `#ff5a1f`, crust
  `#b8401a`, cracks) filling the tunnel floor. It does damage while inside, as every molten zone.
  Only the crust texture drifts west to east and the cracks pulse at 1 s, so it reads as flowing.
  No `ZonePath`, no rules or schema change (a standing zone cannot carry a path).
- **From the tunnel layer:** the loudest warm thing, edge `#ffd23d`. **From the upper layer:** the
  tunnel is hidden (#4402), so danger shows as a warm glow on the roof opening and the stair holes.
- **Light:** the standard molten light (`0xff9040`, 0.9, flicker 0.35) at the zone centroid, static
  (zone lights are cached and do not move). It takes one of the 8 render slots shared with portal
  lights.
- **Cost:** 0 atlas (existing painter), 1 render slot.

## Totals

~18 KB atlas. `tutorial-canyon` authors 16 map lights; the chamber light makes 17 of 24
(`MAX_MAP_LIGHTS`). The lava glow and the back-door portal take 2 of the 8 render slots.

## Open for the OK

- `fallen-body` as a new decor kind is the one schema addition; the rest reuse existing looks.
- The drawbridge footprint (5×2 tiles) is a guess at the canyon's wall gap; the implementation
  card sets it to the real gap.
