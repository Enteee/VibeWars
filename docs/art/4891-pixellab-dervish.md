# #4891: Pixellab pipeline for stacked figures, Dervish first

A prototype study. Nothing in the game changes. Art follows
[visual-style.md](visual-style.md) §4. Sheet:
[4891-pixellab-dervish-sheet.png](4891-pixellab-dervish-sheet.png); at game size:
[4891-pixellab-dervish-match.png](4891-pixellab-dervish-match.png) (3x, left to
right: current Warrior, current Dervish, new Dervish ally, new Dervish foe, current
Dervish foe, on a Default-zoom map floor).

## Recommendation

**Neither route as it stands.** Route A (Pixellab rotations) works and is cheap, but
what it draws is a **side-on character** (20° view, 8 headings), not our top-down
stacked figure: no head disc, no robe-as-skirt in the team colour, a scythe wider than
the 44 px frame. It reads as a different game next to our Warrior. Route B (slices) is
not possible. If the operator wants Pixellab characters, the honest change is to
_replace_ stacked bodies with Pixellab sprites (new ADR for ADR-0057), not to feed the
stacker. Recolour (team colour) works.

## Steps and calls

1. **Template.** `node scripts/assets/4891-pixellab-dervish-study.mjs dervish` draws
   the game's own `stackSlices("stand")` through `stackLayers`: 44x75 frames, scale
   1.5, feet y=63, the 9 baked headings (buckets 4..12; 4 = faces the viewer), ally
   `#59c2ff` and foe `#ff7b72`. The weapon is a flat mark in game, so the template has
   no scythe. `template-dervish-*.png` (and `template-warrior-*.png`, the same script
   with `warrior`).
2. **Prompt** (from `hub wiki get Dervish`: scythe-wielding holy warrior of Elona;
   robe for faith, bracers for combat, hood for humility; "bow their heads in combat";
   §4 body rules):
   > Dervish, scythe-wielding holy warrior of Elona, bowed hooded head, ankle-length
   > bright blue (#59c2ff) robe with tan sash, dark leather bracers, holding a long
   > curved scythe in both hands. Grim gothic, 1px near-black #08080a outline, dark
   > shading at the feet to full colour at the hood.
3. **Route A.** Two tries, `create_character` (no seed exists on this tool):
   - **A1, template as reference** (`mode=v3`, `reference_image_base64` =
     `template-dervish-ally-4.png`, 44x75, view low top-down, the prompt without
     "bowed"/"#" details). 1 generation, 78 s. id `58551562-f83d-4f7b-a91d-6349823b0126`,
     raw in `A/`. Result: **faithful to the reference** (v3 keeps it as drawn): the 8
     rotations are our own figure again, **no hood, no scythe**. Useful only to
     re-rotate a design we already have. Our top-down figure rotates plausibly.
   - **A2, text only** (`mode=v3`, size 80, view low top-down, outline "single color
     black outline"). 2 generations, 105 s. id `afdef1f7-4ad7-412c-9c2c-5866fcd3404f`,
     raw in `A2/`. Result: a real Dervish; **hood, scythe, sash and bracers all read**
     at 56 px tall. 8 headings in 45° steps = 5 of our 9 baked (4, 6, 8, 10, 12); the
     odd buckets repeat a neighbour (the sheet does that), so turning would step in
     45°, and the 16-heading mirror trick works (W is the mirror of E). Findings
     against §4: a 20° side-on view not top-down; outline is dark but not `#08080a`
     everywhere; soft anti-aliased shading; no dark-to-light feet-to-top ramp; the
     scythe blade reaches past the 44 px frame (clipped in a bake unless the frame
     widens); no profession glyph disc fits, since there is no head disc.
   - **A3, high top-down** (operator request; same as A2 but `view=high top-down`, no
     outline hint). 2 generations, 103 s. id `c0a4eac9-0f92-4370-b791-ab1194313831`,
     south-west preview in `A3/` (2x). Result: **does not fix the perspective.** Still a
     3/4 figure seen nearly side-on, head and feet far apart, no visible shoulders/top of
     head; the view option shifts it only slightly. Hood, scythe and sash read as in A2.
   - **A4, pro and standard, high top-down** (same prompt). pro 96 px, 15 generations, 107 s, id `efcae9ae-fdb3-48b5-9d9c-a5f39dbe98c2`; standard 64 px, 1 generation, 41 s, id `cf48f73d-789c-4045-843a-d6201e8cda16`; south-west previews in `A4/`. **pro is the better top-down**: a big hooded head and a shorter body, closer to our chibi proportions than v3, hood, scythe, sash and bracers still read, and it takes a palette (`palette`, `max_colors`) so #08080a and the blue could be forced. Costs 15 generations against v3's 2. **standard** is cheap but crude: the scythe is a few pixels and the robe a flat blue slab.
   - **A5, standard + oblique** (operator request; same prompt, `view=oblique`, 4 directions, size 80 on a 112 canvas). 1 generation, 33 s, id `ddbd12db-1da0-4410-82cc-c6e4f950ffcc`; south and east previews in `A5/`. **Worse than A2.** It is a true from-above view, but the body is drawn as a diagonal streak: head, torso and scythe in one slanted line, no standing silhouette, the robe a blue smear. Hood and scythe barely read; at game size it is not recognisable as a Dervish. Only 4 headings (max, 128 px). A2 stays the better route.
4. **Route B.** One try, `create_image_pixflux` 48x48, no_background, view high
   top-down, "top-down horizontal cross-section slice of a hooded robed warrior at chest
   height... single layer of a voxel stack" (1 generation, 12 s,
   job `208818a8-922f-4997-bced-e1ac4aed85f7`, `B/slice-try.png`). It drew a whole
   standing hooded figure, not a slice. No tool takes a height or a plane; asking
   several times would give several unrelated figures. **Not possible.**
5. **Team colour.** One generation, recoloured by script: blue-dominant, coloured
   pixels get hue 4° (foe), lightness and saturation kept (`rehue` in
   `scripts/assets/4891-pixellab-dervish-sheet.mjs`; ally is as generated). It holds in
   every heading (the sheet) and leaves skin, leather and steel alone, but the Pixellab
   robe is a dark steel blue, not `#59c2ff`: the team colour is quieter than ours.
   Two generations would give a closer match, but a recolour is cheaper and
   consistent.

`node scripts/assets/4891-pixellab-dervish-sheet.mjs A2` rebuilds the sheet and
match shot from `A2/`. To redo this for another profession: run the study with its
id, `hub wiki get <Profession>`, change the prompt's profession lines, generate into a
new folder, pass that folder to the sheet script.

## Cost

Pixellab MCP calls here: 9 (2 `create_character`, 1 `create_image_pixflux`, 2
`get_character`, 3 `wait_for_jobs`, 1 `get_balance`), 3 generations of 5000; wall
time about 12 min, most of it waiting on jobs. 16 rotation downloads and one image by
`curl` (not MCP calls). Per further profession on route A2: about 5 calls (create,
wait, get, adjust prompt once, get) and 2 generations, 5 to 8 min; nine professions
about 45 calls and 18 generations, under one hour's limit. Walk and cast poses would
be `animate_character` per heading set (cost not measured here) and are out of scope.

## Raw outputs

`docs/art/4891-pixellab-dervish/`: `A/` (route A1), `A2/` (route A2), `B/` (route B),
`template-*`, `frames-A2-*` (the placed 9 frames), `anim/` (the 45 animation frames). Total bytes: see the PR.

## Animations (operator addition)

Route A, so A2 (the text-made Dervish, `afdef1f7-…`), **south-west only**, with
`animate_character(mode="pixminimax", frame_count=8, directions=["south-west"])`: 1
generation each, about 45 to 80 s, a 112x112 canvas, 9 frames (the reference as frame 0
plus 8). No seed exists. Raw frames: `anim/<W1|W2|S1|S2|S3>/0..8.png`. Placed on the game
frame (44x75, feet y=63, same scale as the sheet) by
`node scripts/assets/4891-pixellab-dervish-anim.mjs`: sheet
[4891-pixellab-dervish-anim.png](4891-pixellab-dervish-anim.png), loop (all five at
game size on a map floor, 2x, 8 fps) [4891-pixellab-dervish-anim.webp](4891-pixellab-dervish-anim.webp).
Ally on W1 and S1, foe (hue recolour) on W2, S2, S3.

Prompts (`action_description`, one call each; calls here: 5 `animate_character`, 1
`wait_for_jobs` pair, 1 `get_character`):

- **W1** (`37a79c74-7bdb-4421-82c6-9f5e5fadaf30`): prompt "holds the scythe two-handed, blade up behind the head, calm breathing idle, bowed hooded head, slight sway of the robe". **Usable as-is** as a stand, but nearly still: a faint sway, no visible breath..
- **W2** (`283c6b0e-694a-4c35-b78e-e21463b366ca`): prompt "swings the scythe in a wide horizontal arc in front of the body, striking sweep from right to left, then recovers". **Usable, needs touch-up.** Reads as a swing: wind-up, arc, follow-through; the blade stretches and warps mid-swing (frames 3 to 5) and the arc is not "in front" but to the side. The scythe reaches 10 px past the 44 px frame.
- **S1** (`97ce9a2e-d21b-4bc7-9d13-2767028de78e`): prompt "casts a wind spell: raises both arms, a whirl of wind spirals around the body, robe billowing". **Usable as a body pose; the effect would be dropped.** Arms up and robe flare read well; the cyan wind rings round the body duplicate the VFX layer (#4661) and would be removed. Reaches 7 px out.
- **S2** (`8add0742-17df-4944-a752-ac709c87d74a`): prompt "casts an earth blessing on self: kneels slightly, hands open low, sand gathers at the hands and feet and rises round it". **Needs touch-up.** The kneel and open hands read; the effect is gold spikes growing to twice the figure's height, not sand, and hides the body in the last 3 frames (VFX duplicate, dropped). The scythe lowers to the ground, 10 px out.
- **S3** (`df716c0a-098f-42c2-b2b6-4735a3163d42`): prompt "transforms into a god-form: the body lifts off the ground, arms spread wide, flares with golden divine light". **Not usable.** The figure stands unchanged for 7 frames, then jumps to an orange silhouette and a burst in the last two: no lift and no build-up. Retry with `end_frame` (a god-form pose) or `skeleton-v3` `power_up`/`leap`; the glow is VFX and would be dropped in game.

Frame overhang: W1 7 px, S1 7 px, W2 10 px, S2 10 px, S3 13 px, past the 44 px
frame, mostly the scythe blade; the figure itself fits. An atlas frame of about 64 px
wide (+10 px each side) would hold them all, as ours is 44 (a heavy build 54).

Effects that duplicate `combat-particles` and would be dropped in game: S1's wind rings,
S2's sand spikes, S3's burst and orange glow. What stays in the body: arms up (S1),
kneel (S2), lift (S3, not delivered).

Estimate, all 9 baked headings: the 5 animations come from one prompt each in
`south-west`; the other headings go in with `animation_group_id` and need a prompt per
heading (`direction_prompts`, 8 keys), so 5 animations x 5 baked directions (the
mirror gives W-side and E-side) = 25 further calls (1 generation each, pixminimax), plus
retries: about 40 calls and 25 generations, and 40 to 60 minutes of job time, inside
the hour's 120 calls. For ten professions: about 400 calls, 4 hours of the limit.

## Walk, all 8 headings (A2)

Operator chose A2 (v3, text). One `animate_character` call on A2 (`afdef1f7-…`),
**template mode** `walking` (6 frames, all 8 headings, 1 generation per heading = 8,
about 90 s, group `e4667196-d891-4f97-a0a3-c4b21c5cfa6a`). Frames (80x80) in
`4891-pixellab-dervish/walk/<heading>/0..5.png`. Every heading is its own drawing, so
no mirroring is needed. Preview: all 8 headings walked round a plain floor, 12 fps
loop, 2x: [4891-pixellab-dervish-walk.webp](4891-pixellab-dervish-walk.webp); the 48
frames as a sheet (one row per heading: S, SE, E, NE, N, NW, W, SW):
[4891-pixellab-dervish-walk-sheet.png](4891-pixellab-dervish-walk-sheet.png).
Made by `scripts/assets/4891-pixellab-dervish-walk.mjs`. The floor is a stand-in, not a
game map.

Findings: the gait reads in every heading and the robe, hood and sash hold; the colours
stay put. But the figure is **not consistent between headings**: the scythe is held
differently in each (over the shoulder, trailing, blade up or down), the face shows
differently, and the 6-frame cycle is subtle (small leg swing, near-still upper body),
so at 56 px tall it reads as a glide. The view is still side-on, per the A2 findings.
Template walk did not follow our prompt (no "bowed" head). Fix per heading with `v3` +
`direction_prompts` if the scythe pose must hold.

## On a real map

[4891-pixellab-dervish-map-walk.webp](4891-pixellab-dervish-map-walk.webp) (still:
[4891-pixellab-dervish-map-walk.png](4891-pixellab-dervish-map-walk.png)): the A2 walk
on **Arena Crossroads' plaza**, 1:1 on the real renderer's picture of the map
(`map-shot.mjs`, full lighting), a soft shadow under the feet, looping an eight-leg
circuit through every heading (S, SE, E, NE, N, NW, W, SW; 12 fps, 12 s, shown 2x).
`scripts/assets/4891-pixellab-dervish-map-walk.mjs` makes it.

What it is not: the sprite is pasted over a still of the map, not drawn by the
game, so it takes no light, goes behind no wall and has no stack depth. The real test
is the atlas override described above. It does show the figure at game scale on our
floor: the saturated blue reads clearly on the dark stone, and the scythe tip swings
well outside the figure.

## Isometric map parts and skill icons (A6)

**Map.** `create_tiles_pro`, isometric, 32 px, view angle 30 (2:1), six numbered tiles
(cobble, mossy grass, wall block, raised deck, dirt, water), 10 generations, 71 s, group
`7398ab8e-9440-4f91-924a-efe9f2cb660d` (16 tiles: the model fills the sheet, we used
five). Then `create_map` with that tile group (free) and one `place_map_tiles` call
(free; `view_map` does not draw tile layers, so
`scripts/assets/4891-pixellab-iso-plaza.mjs` draws the same 12x12 grid):
[4891-pixellab-iso-plaza.png](4891-pixellab-iso-plaza.png) (9 KB; tiles in
`4891-pixellab-dervish/A6/tiles/`). Findings: the tiles are good looking, dark and
readable, and the paint tool makes a plaza, path, water and two decks in minutes. But
(1) it is **2:1 isometric**: a different projection from our top-down map renderer
(ADR-0060 floors are drawn from above), so these cannot mix with our map or the sprite
stacks, (2) the tiles are thin slabs: the "tall wall block" came out as another floor,
so walls and cliffs need a building kit (`create_building_kit`), (3) each tile is
drawn alone, so edges do not blend (grass to cobble is a hard step) unless a tileset
(`tile_feature="tileset"`) is used, (4) a 32 px tile is half the width of our
Dervish's 56 px figure, so they are not at one scale either.

**Skill icons.** `create_ui_asset` (10 generations, 344x192) with three labelled
rounded-rect pieces: whirlwind, sand shards, golden sun (for Mystic Twister, Sand
Shards, Avatar of Balthazar):
[A6/skill-icons.png](4891-pixellab-dervish/A6/skill-icons.png) (13 KB; `update_ui_asset
split=True` would cut the three 109 px icons). Findings: **good**: each is a bold,
distinct pictogram (cyan spiral, gold spikes, gold winged sun) with a dark navy frame, and
they read at a glance; the labels steered the content well. Not our style: the frame is
a bevelled navy tile, not our icon frame, and the art is soft-shaded and ~109 px, so
at our 32 to 48 px icon size they need `reduce`/redraw. Palette can be forced
(`palette`), and `style_image_base64` of one of our icons would match the house look.

### Skill icons v2 (amendment 2b)

Prompts follow `hub wiki get`: Mystic Twister (spell, cold damage to nearby foes),
Sand Shards (flash enchantment, scythe hits spray earth damage), Avatar of Balthazar
(elite form, holy/fire). `create_ui_asset`, 344x192, one call, 10 generations, 61 s,
id `97f3ae05-a97a-4ce5-8981-3564f40b31bc`, three labelled `rounded_rect` pieces
(`icon mystic twister` and so on) and a description naming each pictogram: icy cyan
whirlwind with a figure in the eye; a scythe slash with earth shards; a fiery winged
figure with a halo. Result: `4891-pixellab-dervish/A6/skill-icons.png` (the sheet;
the first try, a generic spiral, sun and shards, was replaced). Comparison with our
badge and elite frame laid on, at the bar's 48 px and 2x, and in a bar with five current
icons: [4891-pixellab-skill-icons.png](4891-pixellab-skill-icons.png), made by
`scripts/assets/4891-pixellab-skill-icons.mjs`.

Findings: **Mystic Twister usable**, **Avatar of Balthazar usable** (the one that reads
best: a figure, flames and a halo, clear at 48 px), **Sand Shards touch-up** (at 48 px
it is a dark disc with a pale crescent; the earth shards vanish). The three tell
apart at a glance by colour alone: cyan, brown, orange. They do **not fit our
bar**: ours are flat 2-colour glyphs on a profession tile, theirs are 109 px painted
scenes with soft shading and a metal frame, so on the bar they are 5 flat tiles and 3
paintings; they are also dull until 2x, and the detail is lost at 48 px (the figure in
the twister is one dark pixel blob). To fit, give a `style_image` of one of our icons,
a `palette`, and ask for fewer features; or keep our glyph system and use Pixellab only
for a hero or tooltip art.

Cost: 10 generations a sheet of three (the panel price is flat to 256x256, so a
344x192 panel holds 3 icons). About 1,000 icons at 3 per sheet is 334 calls and
3,340 generations, or 1,000 calls and 10,000 generations one by one, plus roughly 1
re-roll in 3 (not measured: 2 sheets made here, 1 replaced). A wider panel (688x384 is
25 generations) holds about 12, which is 2.1 generations an icon; at the hour's
call limit that is about 85 sheets an hour. Time: 60 s a sheet.

## A7, operator's wording retry (top-down wording, Pro Flash)

Prompt: "Dervish, scythe-wielding holy warrior, viewed from directly above, 3D
rendered, tiny feet, large hooded head and broad shoulders foreshortened, bright
blue (#59c2ff) robe with tan sash, long curved scythe held in both hands", `view=high
top-down`. Sheet: [4891-pixellab-dervish-a7.png](4891-pixellab-dervish-a7.png), top
row Pro Flash, bottom row v3.

- **A7a, `create_character_pro_flash`** 64x64, 8 directions, 6 generations, 90 s, id
  `616d2911-d3ae-4069-a193-0a2ec7a0f52a`, raw in `A7flash/`. **Best so far for our
  proportions**: big hooded head, tiny feet, robe in a bright blue that is near
  `#59c2ff` (A2 was dark steel), tan sash, scythe reads. Still a 3/4 view (face and
  front visible), not a view from above; the back views (N, NE, NW) do show hood top
  and shoulders and are close to our top-down figure. Chibi style makes it quieter at
  small size than A2.
- **A7b, `create_character` v3** 80 px, 2 generations, 105 s, id
  `d23cac63-7ae6-43f9-ab9f-9b79590af125`, raw in `A7v3/`. Prompt wording changed
  nothing: same side-on realistic figure as A2/A3, robe dark again, scythe held low.
  Wording does not steer the camera; view option and mode do.

Verdict: if Pixellab characters are wanted, Pro Flash at 64x64 with a chibi big-head
prompt is the route to continue with (animate via `animate_character`, recolour by
script for the foe). True top-down still not reachable.

## Map parts M1-M3 (A8)

[4891-pixellab-map-parts.png](4891-pixellab-map-parts.png) (100 KB; pairs, today
left, Pixellab right: floor 3x3, deck, brazier; raw in `4891-pixellab-dervish/M/`).
"Today" is a crop of `map-shot.mjs hall-of-heroes-king` (full lighting; no desert map
has a deck and a brazier, so these are the stone floor, a plinth stair and a brazier
glow of that map, not the desert biome's own bake), so the pairs compare technique,
not palette. 3 Pixellab calls, 12 s of waiting each, 10 + 0 + 0 generations plus the
two map objects (not priced in the receipt).

- **M1 floor**, `create_tiles_pro` square_topdown 32 px, `tile_view=top-down`,
  `outline_mode=segmentation` (no grid), "seamless desert sand ground..." and "cracked
  sandstone"; id `ddb1d767-b6fa-452c-8b55-7a370ea48006` (16 tiles, we kept 0). Truly
  top-down and a warm sand that matches the desert. **Touch-up**: a wavy dune pattern
  with a clear repeat at 3x3 and a few stray coloured pixels on the top edge; grain is
  smaller than our one feature per 30 units, and it is flat lit (no light direction).
  Our bake is richer; this is usable as a base for a per-biome tile if the repeat is
  hidden by noise.
- **M2 deck + stair**, `create_map_object` basic, 340x220, `view=high top-down`; id
  `8d28dc74-e26e-4760-9c7a-54b646424e30`. **Unusable as is**: it drew a **2:1
  isometric** block, the same projection problem as A6, with a lit coursed side face
  and a stair that read well, but a diamond footprint inside a 340x220 canvas cannot
  sit on our top-down plinth and has no 2.5D lift. Light is top-left as asked, outline
  is dark, deck top reads apart from the sides.
- **M3 brazier**, `create_map_object` 48x64, `high top-down`; id
  `48025699-124c-4d5c-b0dc-e50ad093014e`. **Usable** (touch-up for the flame): a clear
  dark bowl on a pedestal, a bright flame. Pedestal is seen side-on, so it stands taller
  than our flat brazier; the flame would be dropped in-game for the `brazier-` light
  and particles.

Whole-biome estimate: M1 10 generations a terrain, M3 about 10 a prop; decks need a
top-down way Pixellab does not have, so those stay baked by us.
