# ADR-0061: Characters draw over the map; a covered one is a silhouette, never cut

## Status

Accepted (2026-11-28). Issue #4323, operator request: _a character must never be partly hidden by map elements_. Partly supersedes ADR-0051 and ADR-0057 where they put a body's figure in its layer's depth band, under that layer's structures.

## Context

ADR-0051 gives every layer one depth band, and a body drew in its layer's band: under a deck of the next layer, over its own floor. The renderer had no y-sort, so ramps (`+5.5`), tunnel covers and decks (`+4.9…5.57`) and walls, rock cover included (`+2`), drew over every body of their band wherever they overlapped it on screen.

As a flat disc this rarely showed: the disc stayed on the floor. The stacked figure of ADR-0057 is tall, and it is drawn at `y - rise`. Its upper part overlaps the ramp or wall art north of it, and that art cut it off even when its feet stood in front.

## Decision

**A character's standing parts draw over every map structure.** Its figure, symbol badge, glyph, marks and health bar draw from `CHARACTER_TOP = 60` (`render/render-order.ts`), two per band. That is over everything a four-layer map can hold (the highest, a layer-4 breakable, is at 42.1) and under the weather, the hidden outlines and the effects. Characters still cover each other as before: a higher layer over a lower one, then the figure nearer the bottom of the screen (`FIGURE_DEPTH_SPAN`).

**A body's ground parts stay in its layer.** Its disc or ring and the figure's ground shadow keep `band * 10 + 1`. The floor art still reads as above or below it, and a deck still covers the disc of whoever is under it.

**A covered character is a silhouette, not cut.** Where a structure covers the figure's feet point (`hiddenAt`), the whole figure frame is filled with its team colour (`Phaser.TintModes.FILL`) at `COVERED_SILHOUETTE_ALPHA = 0.8` (operator, Q225). Its badge and bar draw normally. Feet in front of a structure mean the figure is drawn in full. A tunnel the viewer stands in is cut away for them (`seenFrom`), so a body in the same tunnel is drawn in full. The team-colour hidden outline of the ring and weapon mark stays. The hidden-glyph image is gone: the glyph is never covered now.

A map of one layer looks as it did: nothing occludes there, and characters were already in front of its walls.

## Considered and rejected

- **Y-sorting every structure piece against the figures.** A layer's structures are baked into one Graphics, and one Graphics has one depth: per-piece depths would mean a game object per wall, ramp and cover. A wall would still cut the head off a figure standing just north of it.
- **An x-ray copy of each figure, masked by the occluder polygons.** It would keep the figure under the structure and show the covered part as a silhouette. It needs a stencil mask per band, rebuilt every frame as bodies move, which is too costly at 8v8.
- **Tracing the figure's covered silhouette as an outline,** as the ring is traced. The figure is a baked image with no line path to trace.

## Consequences

- No structure ever cuts a character. "Under" reads by the team-colour silhouette and by the disc staying beneath the deck.
- Smoke and steam plumes, tall decor and overhangs draw under the figures too. Their fade over bodies is now harmless rather than needed.
- The pick order is unchanged: clicks still go by the body's depth.
