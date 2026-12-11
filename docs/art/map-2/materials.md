# Map 2.0 materials: the seven families, and the biomes as combinations (#4927)

Epic #4915 §8.1 and §7. A Map 2.0 surface names a **material**, and the
material says how the surface is built: its tones, how it is cut, how its
edges are lit, how it wears. The library is
`apps/web/src/render/environment/materials/library.ts` (`MATERIALS`), the
biomes `biomes.ts` (`BIOME_DEFINITIONS`, `ACT_DEFINITIONS`), the shape of a
material `material.ts`. This page is the art direction those files follow:
what a family _is_, and what each biome is made of. The world's look itself
is [`../visual-style.md`](../visual-style.md); the study the families came
from is [`research.md`](research.md).

![Every material as a swatch, by family, then the biomes as rows](materials-sheet.png)

`scripts/assets/4927-materials-sheet.mjs` draws the sheet from the library
itself, so it cannot drift from the code; `--table` prints the tables below.
Re-run it in the PR that changes a value.

## How a material is defined

A material is a row of data, never a code path (`material.ts`):

| Property              | What it is                                                                                                                           |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `family`, `pattern`   | What it is made of, and how it is cut: which drawer lays it (`slabs`, `fieldstone`, `logs`, `patches`, `trodden`, `ripples`).        |
| `base`, `secondary`   | Its body, and the shades its pieces are dealt in. What lies under a character is only ever these.                                    |
| `highlight`, `shadow` | Its sunward edges and lighter patches; its shaded edges, darker marks and faces' feet. Marks, never areas.                           |
| `seam`, `face`        | The joint between its pieces and the bed under them; a raised plane's side.                                                          |
| `roughness`           | How far a piece's mottles move from its tone.                                                                                        |
| `edge`                | The north-west edge lit and the south-east shaded, by share and width; `lip` lights a raised top along its front only, or all round. |
| `wear`                | The share of pieces with a crack, a chipped corner, moss in a seam, a warm cast; `specks` per small highlight.                       |
| `detailScale`         | Its pieces' size against the study's.                                                                                                |
| `lighting`            | `sheen` lightens its highlights, `rise` lifts its top per level it stands up (0 for a surface that lies flat).                       |

Every tone is the family's helper's derivation from the one `base` unless the
material says otherwise; a material overrides the few numbers that make it
itself. Adding a material is one row; adding a biome is one row of material
names. Neither adds code.

## The seven families

The helpers in `library.ts` are the rules. A material of a family may
override them, and the override is the exception the comment on it explains.

1. **Stone** (`stone()`): slabs in running bond or fieldstone courses, four
   shades dealt around the base (base, +7 %, −10 %, +13 % toward the light
   and the shade), a seam at −55 %, the north-west edge lit 24 % and the
   south-east shaded 30 %, 1.1 wide. Cracks on 35 % of pieces, chips on 30 %,
   moss in 30 % of seams, a warm cast on 12 %, a speck on 60 %. Sheen 0.55.
   Walls (`WALL_EDGE`, `WALL_WEAR`) have the sharper lit edge and less moss;
   deck stone (`DECK_EDGE`, `DECK_WEAR`) is paler, larger, less worn, with a
   lip all the way round so its top reads raised (#4950).
2. **Dirt** (`dirt()`): trodden ground in two low-contrast shades (+8 %,
   −10 %), a soft edge (10 % / 12 %, 0.8 wide) so it reads as ground and not
   plates, no cracks or chips, pebbles and dark marks as specks on half the
   pieces. Matte. Sand, silt, ash, gravel, mud and leaf litter are dirt.
3. **Grass** (`grass()`): olive patches with tufts, feathered edges, no seam,
   no wear. A plant's hue sits near 70°, never nature's green (110°). Moss,
   scrub, reed, vine and lichen are grass: a biome's plant cover, whatever
   grows there.
4. **Water** (explicit rows): three depth bands, shallow, mid and deep, from
   the map-wide `SHARED` water family, ripple highlights and a wet seam at the
   shore, a lip all round, `rise` 0. Motion itself is #4931. `shallow-water`
   is a ford, `deep-water` the open pool; both relate to their shore the same
   way (research.md element 3).
   A water row with `glow: true` (#5149) keeps that shore and lip in its
   lit plane and lifts only its surface to an unlit plane: opaque sheets
   stepped from `shallow` toward `SHARED.glow` (`#88b8d6`, hue 203, the
   Help family's clear-water end) under a packed net of `glowCell`
   (`#a6cbe2`) caustics. Both tones sit under the spring zone's in
   luminance and chroma and a hand's width from the friend blue, so a
   glow pool reads as scenery, never as a heal. Hollow Deep only.
5. **Lava** (explicit rows): cooled crust plates with the heat showing only
   in the seam (`lava-crust`, `ember-crust`), or a hot sheet with blazing
   seams (`molten-lava`). Danger orange stays the hazard's: the crusts are
   near-black umbers, and `molten-lava` is the one material allowed the
   molten hues, on the zone a player must already read as lava.
6. **Wood** (`wood()`): boards side by side with a dark seam, grain and a
   knot now and then, a lit top edge. Planks are the lighter, smaller pieces
   (`detailScale` 0.8); logs are the darkest and warmest (base pulled 30 %
   toward the shared earth) with a lip all round. Each biome has a timber:
   oak, charred, frost, driftwood, cave, bog (#5120: oak black with the
   ford's water, its lit tones held to the floor rule).
7. **Snow** (`snow()`): pale patches that vary in light, never in umber, a
   sheen on the lit side. Mid-grey, so friend blue keeps its contrast on it;
   the shadow is pulled toward a cold grey, not the shared shadow.
   `river-ice` is snow cut as cracked plates; `slush` is snow trodden to
   meltwater over dirty ground.

| Family | Materials | Patterns                 | Body Δ (max) | Roughness | Cracks   | Specks   |
| ------ | --------- | ------------------------ | ------------ | --------- | -------- | -------- |
| stone  | 34        | slabs, fieldstone        | 0.12         | 0.05–0.12 | 0.1–0.5  | 0.5–0.6  |
| dirt   | 15        | trodden, patches         | 0.18         | 0.05–0.06 | 0–0.35   | 0.2–1    |
| grass  | 10        | patches                  | 0.16         | 0.04–0.06 | 0        | 0.2      |
| water  | 2         | ripples                  | 0.18         | 0.03–0.04 | 0        | 0.5–0.8  |
| lava   | 3         | slabs                    | 0.22         | 0.06–0.08 | 0.35–0.6 | 0.12–0.6 |
| wood   | 11        | logs                     | 0.08         | 0.06      | 0.2–0.35 | 0.1–0.3  |
| snow   | 4         | patches, plates, trodden | 0.18         | 0.03–0.06 | 0–0.7    | 0.2–0.6  |

## What lies under a character (§9)

The ground under a fight must not compete with the figures, the telegraphs
or the team colours (research.md, Readability). The rule, per material:

- **The body is low contrast.** Only `base` and `secondary` cover area.
  Between the lightest and the darkest of them the WCAG contrast ratio stays
  at or under 2:1, below the 3:1 a signal needs, so nothing under a figure
  reads as one. The library's test (#4927) holds every material to it; the
  one exempt is `molten-lava`, whose glow is the hazard's own signal. The
  number Δ on the sheet is the same spread as a plain luminance difference
  (Rec. 709, 0..1): stone and wood sit at or under 0.12, the soft covers at
  or under 0.22.
- **Highlights and shadows are marks.** `highlight`, `shadow` and `seam`
  may be far from the body, because they draw edges, specks, cracks and
  joints: a hairline or a 3-unit mark, never a plate (research.md rule 1).
- **No team or hazard hue.** No material's body sits near friend blue
  (200°), foe red (5°) or danger orange; the one exception, `molten-lava`,
  is the hazard itself. Plants are olive at about 70°.
- **Snow and pale stone are pale, never white.** `packed-snow`,
  `river-ice`, `wind-frost` and `shell-lime` sit between 0.5 and 0.75 luminance
  so friend blue and ink outlines keep their contrast on them; `heavenly-marble` is the lightest
  floor there is, and its decks are the darker plane (visual-style §1b).

## The biomes as combinations

A biome is a row of material names, its legacy palette (`BIOME_TONES`) and
its legacy bake (`bake`), never a renderer of its own. The concept's examples
map onto ours: gothic fortress is `hall`, volcanic is `volcanic`, overgrown
temple is `jungle`, frozen fortress is `snow`. `looks()` fills the deck,
stair and paving looks from the biome's deck stone and timber, and a row
overrides only the looks that differ. A look a biome has no material for
throws (`unknown`), never guesses.

| Biome    | ground         | wall             | deck               | stairs             | dirt paving  | plank         | log           | drift       |
| -------- | -------------- | ---------------- | ------------------ | ------------------ | ------------ | ------------- | ------------- | ----------- |
| hall     | hall-flagstone | hall-ashlar      | hall-deck-stone    | hall-deck-stone    | hall-earth   | oak-plank     | oak-log       | packed-snow |
| heights  | weathered-slab | hall-ashlar      | hall-deck-stone    | hall-deck-stone    | gravel       | oak-plank     | oak-log       | packed-snow |
| wilds    | meadow         | mossy-wall-stone | hall-deck-stone    | hall-deck-stone    | hall-earth   | oak-plank     | oak-log       | packed-snow |
| desert   | desert-sand    | sandstone-ashlar | sandstone-deck     | sandstone-deck     | desert-earth | oak-plank     | oak-log       | packed-snow |
| volcanic | lava-crust     | basalt-wall      | basalt-deck        | basalt-deck        | cinder-earth | charred-plank | charred-log   | packed-snow |
| snow     | river-ice      | frost-granite    | frosted-deck-stone | frosted-deck-stone | slush        | frost-plank   | frost-log     | packed-snow |
| marsh    | marsh-silt     | bog-stone        | hall-deck-stone    | hall-deck-stone    | silt-earth   | bog-plank     | bog-log       | packed-snow |
| jungle   | jungle-floor   | fieldstone       | terrace-stone      | stair-stone        | camp-dirt    | oak-plank     | log-timber    | packed-snow |
| coast    | wet-sand       | sea-rock         | shell-lime         | shell-lime         | coast-earth  | driftwood     | driftwood-log | packed-snow |
| cavern   | slate-floor    | slate-wall       | slate-deck         | slate-deck         | cave-silt    | cave-plank    | cave-log      | packed-snow |

The deck column is the `platform` look; `tower`, `wall-walk`, `terrace`,
`bridge-stone`, `ledge`, `ruin`, `arch`, `plinth` and `gallery` are the same
stone, `pier` the same plank, and `lava` paving is `lava-crust` everywhere.
Two rows override `ruin`: jungle's is `ruin-stone`, and volcanic's is
`basalt-ruin`, the deck stone taken toward the rock and laid as a broken
pavement, slabs half the deck's size, scorched and chipped, so Scarred Earth's
hulks read as wrecks beside its intact great deck (#5125).
Jungle is the proof of concept's (#4925) and keeps its hand-tuned rows.

**Ascent acts** lay their own ground and wall over the biome, and may name
their own pavings; a stone paving an act does not name is laid in the act's
deck, as its stairs are (#5120). Everything else stays the biome's (#3618):

| Act        | ground           | wall            | paving                                                 |
| ---------- | ---------------- | --------------- | ------------------------------------------------------ |
| volcanic   | act-basalt-floor | basalt-wall     |                                                        |
| underworld | underworld-slate | underworld-wall | underworld-earth, underworld-flags, underworld-cobbles |
| heavenly   | heavenly-marble  | heavenly-wall   |                                                        |

An act also has one deck stone for every stone deck and stair its biome
builds (`deck`), and may lay a deck look or a paving in its own cut on
top of that (`decks`, `paving`): the underworld piles a `ruin` deck as
`underworld-cairn` (#5129) and treads a `dirt` paving as
`underworld-earth` (#5104); its `terrace` and `ledge` decks and all its
stairs stay `underworld-deck`.

## The legacy tile, and what its fields became

The baked floor tile (#4309) still bakes from each biome's `bake` row, which
moved into `BIOME_DEFINITIONS` unchanged so the tile stays byte-identical.
Its fields are the material's, in the old shape:

| Legacy slot field (`MaterialShape`)   | Material property                                   |
| ------------------------------------- | --------------------------------------------------- |
| `pattern` (voronoi, courses, …)       | `pattern`                                           |
| `tone`                                | the spread of `secondary` around `base`             |
| `mortar`                              | `edge.width`, in `seam`                             |
| `bevel`, `bevelWidth`                 | `edge.lit`, `edge.shade`, `edge.width`              |
| `grime`                               | `roughness`                                         |
| `cracks`, `moss`                      | `wear.cracks`, `wear.moss`                          |
| `pebbles`                             | `wear.specks`                                       |
| `ripple`                              | pattern `ripples`, `lighting.sheen`                 |
| `lift`                                | none: the material's own `base` is already mid-grey |
| `scale`                               | `detailScale`                                       |
| palette `base`, `alt`, `dark`, `moss` | `base`, `secondary[1]`, `seam`, `SHARED.moss`       |

When the env2 floor component draws every map (#4933, #4934), the `bake` rows
and `BIOME_TONES` go with the legacy renderer. Until then there is one place
a biome's surface is defined, and this is it.
