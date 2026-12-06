# 4902: Pixellab map rebuild study (arena-crossroads) — WIP

Work in progress: the generation calls are done and the raw outputs are in
`docs/art/4902-pixellab-map/`. The write-up (feasibility table, prompts,
four-point comparison, recommendation, cost) and the compare PNG are still
to come. State for whoever continues (asset-designer):

- Mask + cells + edit_map ops: `scripts/assets/4902-pixellab-map-study.mjs`
  (`mask`, `ops`, `overlay`). 1 px = 4 units; cell = 28 units (a body),
  so a 32 px tile is the game's own scale at 720p.
- Game baseline: `company heavy node scripts/assets/map-shot.mjs
arena-crossroads /tmp/ac`; overview 1600×1091 (0.3636 px/unit); the
  centre camera cell is `grid-2-2` (camera at 2617,1472).
- Pixellab Map Workshop map `0116b453-137a-4e07-b1ed-db834885f7a0`
  (32 px cells, 158×108, 7 pro tilesets chained off one ground base tile,
  4 map objects placed 9 times). Renders: `map-workshop-overview.png`,
  `map-workshop-cell-2-2.png` (cells x 73..113, y 41..63 = camera cell 2-2).
- Other tries: `pro-512-screenshot-and-mask-refs.png` (create_image_pro,
  refs = overview + mask, 25 gen), `pixflux-img2img-{300,150,50}` and
  `pixflux-mask-init-150.png` (1 gen each), `image-to-pixelart-*`
  (1 gen each), `room-square-topdown.png` (create_room, 20 gen),
  `isometric-tile.png` (1 gen), `tileset-*.png` (7 × 15 gen),
  `obj-*.png` (create_map_object, basic mode).

## Findings so far (to be written up)

- Only Map Workshop (`create_map` + `edit_map` from the cell grid) follows
  our layout exactly: every cell lands where map.json has it, quantised to
  28 units. Costs: terrain art once (15 gen per pro tileset), painting free.
- Wang limits hit: a 3-terrain corner and a 1-row step in a raised bank have
  no tile (drawn black: 24 tiles on the full map); pairs without their own
  tileset meet with a hard edge (155 tiles). The ragged forest outline had
  to be straightened. Layer lift is one tile (28 units) not our 56.
- Perspective: pro tilesets at transition 1.0 draw a south face under the
  raised top — the same 2.5D reading as ours. `create_room` top-down also
  shows the back wall's face. `create_image_pro` drifted to a low top-down /
  oblique look (gabled roofs, side-view belfry); `image_to_pixelart` only
  posterises our render; img2img keeps the layout at strength ≥150 and
  loses it at 50 (an isometric village); the mask as init image is ignored.
- Input that helped most: the screenshot as `style_image_url` for the
  tilesets (palette and mood match), and the cell grid from the mask for
  layout. The text description alone (pro, pixflux 50) gives a nice but
  wrong town.
