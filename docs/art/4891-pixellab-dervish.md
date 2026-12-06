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
`template-*`, `frames-A2-*` (the placed 9 frames). Total bytes: see the PR.
