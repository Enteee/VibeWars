# Deck materials and stairs (#4713)

Study: `4713-deck-stairs.png`, regenerate with
`node scripts/assets/deck-stairs-study.mjs docs/art` (needs inkscape). Top: the
stone deck as it is today, then the five materials that draw flat today, each
on coast, desert and snow, at play zoom (2x in the png). Bottom: per biome a
stone stair, a wood stair, a descending stair mouth and a pit for comparison.

## Deck materials

Tones come from the map's biome (`BIOME_TONES`, #3618); every top is lighter
than the ground beside it, so walkable reads at a glance: a luma floor of ground + 40 (of 255) is enforced per biome, the body lifted toward white until it clears it. On snow this makes log and roof tile pale and warm-grey, told apart from stone by their pattern, rim and front face, never by being darker. A lit NW rim, a dark
front face and a cast shadow SE, as the stone deck has.

- **Plank** (pier, bridge-plank, gallery): horizontal boards, alternate boards
  a shade apart, a dark seam with a lit under-edge, one butt joint with two
  nails per board. Body: wood mixed toward stone, lightened.
- **Log** (bridge-log): round logs side by side, each with a lit stripe on top
  and a dark groove between. Body: wood mixed with earth; the darkest and
  warmest deck, so a log bridge never reads as stone.
- **Roof tile** (rooftop): overlapping rows of scalloped tiles, every other row
  offset, a lit lip per tile. Body: earth and stone with a faint clay warmth
  (a quarter toward `#8a5a3a`; nothing near the foe red).
- **Packed earth** (terrace): mottled lighter and darker patches, pebbles, a
  few hairline cracks. Body: earth mixed toward stone.
- **Snow** (drift): near white, tinted four percent toward the biome stone,
  soft cool shade patches `#a9bccb`, brighter crests, a few glints.

## Stairs

- Tread material follows the deck led to: stone (pale, one tone) or wood (two
  plank seams per tread).
- Each tread has a lit top edge and a darker riser; a rising flight darkens a
  little with each step.

## Descending stair mouth

A stair that goes down to layer 0 is a hole, not a mat: a near-black opening
(`#07080b`) cut into the ground with a black outline, a lit rim on the NW edge
in the ground's own tone (the pit-lip cue, #2973), a cast shadow on the SE
side. Treads inside fade into the dark toward the lower end, over five steps.
Against the pit it differs by the visible treads; against a deck it is darker
and sunk, never lit on top.

Readability rule: a deck is always lighter than ground; a hole is always
darker than ground. The mouth keeps the pit's tone family but shows steps, so
"go down here" reads as a stair, not a trap.
