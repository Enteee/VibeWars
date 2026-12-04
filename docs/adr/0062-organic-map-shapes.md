# ADR-0062: Organic map shapes are map data, and the bots path on a nav copy

## Status

Accepted (2026-11-28). Issue #4303, following the organic-edges study (`docs/art/organic-edges-study.md`, #4251, PR 4256; operator approval Q212: gameplay shapes follow the organic outline). Builds on ADR-0006 (map format) and ADR-0016 (no backwards compatibility). Amended by #4369: keep-outs, the map-level fit and mirror mode.

## Context

Water, zones and the map's edge were straight-edged boxes. The study roughened them with coves, points and ragged rims, and the operator chose that the gameplay shapes follow the drawn outline: a player walks, slows, takes zone damage and sees bots path along exactly the shore they see.

A roughened shape has a corner every 30 to 40 units, so hundreds per map. Every corner of a polygon the bots path round is a node of their visibility graph, whose build grows with the square of its nodes, against a budget of `MAX_NAV_NODES` nodes a map (#2544), 660 since #4539.

## Decision

**A roughened shape is map data.** `pnpm maps:roughen <map>` (`packages/game-maps/src/tools/roughen-map.ts`) runs `roughenPolygon` (`packages/game-maps/src/roughen.ts`) once and writes the result into `map.json`: deep and shallow water, zones and the `bounds`, a `rect` bounds becoming an `outline` with `cliff` beyond it. The simulation, the nav build, the bots and the renderer read the map as before: one shape, one truth, and the content hash and the wire change only in size. Nothing roughens a gameplay shape at run time. The tool refuses a map that already looks roughened, so a later change is a hand edit of the polygon. Teleport entries, gates, walls and decks are never roughened, nor anything below ground on a pit's floor, which its lip would hide.

The algorithm is the study's: subdivide by `L`, displace along normals by `A` times three octaves of FNV-1a value noise (the coarse one seeded by map and kind, so a shallow drifts with its deep water, the fine ones by map and element), nothing moved within 60 units of a spawn, objective, lever or gate, full strength at 120, then pin and validate with up to three halvings of `A`. It is deterministic and gives integer coordinates. A ground outline's corners must be whole units, in the schema and on the wire, so all 512 fit the welcome. The study's script imports it, so study and game cannot drift.

**What a shape keeps clear of (#4369).** A drop-off's whole stretch and a ramp's corners are keep-outs too, so a landing stays standable and no shape swings across a stair. Water may not overlap a ramp, gate, breakable wall or start line on its layer, and a border it shares with one stays put. The edge must hold every ground zone and water and every ramp, and the corners where one meets it are keep-outs. A long edge is cut into longer segments, `edgeSegment`, so it never passes `MAX_OUTLINE_POINTS`. Then the map as a whole must pass the schema, the node budget and the harmful-zone corners. If it does not, the tool keeps elements as authored, one at a time, each time the one whose new shape costs the most. A dense map such as Mosslit Cairns keeps its edge and two pools, and roughens the rest.

**Pits are roughened (#4703).** A pit's footprint may be a polygon: simple, whole-unit corners, at most `MAX_OUTLINE_POINTS`, and x-monotone, so every north-south line crosses its rim twice and the far wall and floor draw down from its north rim to the south rim under it. `pnpm maps:roughen <map> --pits` roughens a map's pits alone, moving their rims only north or south, with the keep-outs above and nothing else on the ground swallowed. A pit a tunnel runs into keeps its rect, and the schema refuses a polygon pit any tunnel touches: a tunnel's mouth is cut in a rect wall. Tunnels and pit floors are still never roughened. Tutorial Canyon's two gorges are the first. The bots path round its rim's nav copy, grown outward; collision keeps the full polygon.

**Mirror mode (#4369).** `pnpm maps:roughen <map> --mirror` is for a map every team of which has the same ground. It finds the turn by a third, or for two teams a half turn or a mirror, about the map's middle that takes every water, zone and the edge onto one of its kind. A shape that is an earlier one's image becomes that image of its roughened outline. A shape that maps onto itself, such as the edge, is roughened once and each point is set to its first image's image, moving only as far as keeps every image on the map. The Hall of Heroes maps are roughened so, and every team's edges are the same.

**The bots path on a nav copy.** `navCopy(polygon, { tolerance: 12, grow })` in game-core simplifies a polygon by Douglas-Peucker at 12 units, then offsets each side by as far as the corners it dropped strayed from it (at most 12), so a stretch of shore the roughening pinned, such as at a stair's foot, keeps its gap: outward for what a route avoids (deep water, harmful and other cost zones, teleport entries), inward for the walkable outline. The copy only ever over-covers what to avoid, so a bot stays out of the real shape and may keep up to 12 units more margin than it needs. A copy too small to keep three corners becomes the polygon's convex hull. Only a roughened shape gets a copy: one with more than 16 corners and a mean side of at most 80 units. A shape drawn by hand, such as a deck, a stair or a round mire, is its own copy, so authored maps path exactly as before.

`buildLayeredNavGraph` takes deep water as polygons and uses the nav copy of every polygon whose corners become graph nodes. Collision, slowdown, zone damage and sight keep the full polygon. game-core takes points, never map elements.

**The limits.** `MAX_WATER_POINTS` is 144 a body or zone, `MAX_OUTLINE_POINTS` (and the wire's) 512. The stored total of harmful-zone and teleport-entry corners is capped at `MAX_HARMFUL_ZONE_STORED_POINTS` = 416, and `MAX_HARMFUL_ZONE_POINTS` = 64 now counts their nav copies, so the bots' budget is unchanged. `harmfulNavCopies` takes them at the finest tolerance of 12, 16, 24 and 32 units whose copies fit 64 together; the schema refuses a map still over at 32. A coarser copy only covers more. A ground outline's nav copy may keep `MAX_OUTLINE_NAV_POINTS` = 128 corners.

**The node budget moved once (#4539).** `MAX_NAV_NODES` went from 600 to 660 so that Cinder Sanctum (648 nodes) and Scarred Earth (644) could roughen their edges too. Measured interleaved on one machine, 8v8 host p95 rose 8% on Cinder Sanctum (15.2 to 16.5 ms) and 6% on Scarred Earth (15.0 to 15.9 ms), and the finder build at most 1.3× (Cinder Sanctum, 11.5 to 14 ms). A raise is measured like this, against +10% p95 and 2× build, and never past 800.

## Considered

- **Roughening at run time from the authored shapes, behind an `organic` flag.** Rejected: every consumer (sim, nav, bots, renderer, editor) must call it identically, forever, and a flag that selects between two shapes is a code path per shape.
- **Raising `MAX_HARMFUL_ZONE_POINTS` as it is.** Rejected: the visibility graph grows with the square of its nodes, and a roughened map would blow the node budget.

## Consequences

- On a point-symmetric map roughened without `--mirror`, the two sides are no longer mirror copies: each element has its own seed (operator's decision). The per-map balance bench watches the swing. A map whose bench tips, as the halls' did (#4305), is roughened with `--mirror`.
- In the game: [Ember Pits](../art/organic-edges-ember-pits.webp), [Moss Vale](../art/organic-edges-moss-vale.webp), [Blackwater Ford](../art/organic-edges-blackwater-ford.webp).
- A roughened map's water, zones and edge are edited by hand, point by point.
- Decor that a new shoreline puts in deep water, or a new edge puts off the floor, is deleted by the tool and listed.
- The edge looks (feather, rim chunks, paving stones) are render-only and come in #4304; the other maps are #4305 to #4307.
