# ADR-0063: Combat particles are one client pool, drawn in the bands' graphics

## Status

Accepted (2026-12-04). Issue #4659, the spike of epic #3974 (combat particles). Builds on ADR-0051 (layers and character bands) and ADR-0008 (no `any`).

## Context

Combat effects were hand-drawn vector shapes, redrawn each frame from a short list (`body-impacts.ts`, `cast-beats.ts`, `combat-feedback.ts`). The only particles were the ambient ones of the weather and the water (`atmosphere.ts`, `water-fx.ts`), each with a store of its own. Epic #3974 adds particles to casting, conditions, heals and enchantments; this spike lays the layer they share and proves it on one effect: a skill that hurts a body throws 6 to 10 sparks off it, twice as many on a critical hit.

What it has to hold: an 8v8 team fight, a hit landing on some body every frame, with no frame time lost; no allocation per frame; the same sparks for the same seed, so a test can pin them; bodies on another band of a layered map (ADR-0051) drawn with their band; nothing under reduced motion.

## Decision

**One pool, `CombatParticles`** (`apps/web/src/render/combat-particles.ts`), owned by the arena scene, of `COMBAT_PARTICLE_CAP = 384` slots made once. `emit` writes a burst into the slots after the last one written, so a full pool reuses the oldest particle thrown, alive or not; nothing is allocated after the scene starts. A particle stores where it started, its direction, reach and lifetime; its place is worked out from its age each frame (it flies out easing off, drops a little, shrinks to half and fades, slowly at first; 4 to 6 px at birth, its core a square half its size lightened 70 % to white so it reads over a body), never integrated, so a slow frame moves it as two quick ones would. A burst's angles, reaches, sizes and lifetimes come from mulberry32 seeded by the scene's throw counter. Each kind's motion is a row of `PARTICLE_LOOK`; a later card adds a kind and its row, and an emitter call where its effect starts.

**An effect only emits.** `impactsFor` marks an impact `sparks: "hit" | "critical" | "none"` (damage marked critical makes it critical; a condition alone, a hex alone or help throws none), and `emitImpactSparks` throws them in the impact's colour, the skill type's where the palette has one (`docs/art/3191-skill-visuals.md`). The scene throws them as it merges the frame's new impacts, from the body's edge where it is drawn now, and not at all for a body outside the camera's view.

**One place draws them, into the bands' graphics.** `drawCombatParticles` draws every live particle as a small filled square into the `marks` graphics of the band of the body it came off, after that band's impacts: over the bodies, under their health bars and floating text, and a particle of a body on another band is drawn, and hidden, with that band, as its rings are.

**Purely the client's look.** Nothing goes to `game-core`, the simulation or the wire: the particles react to combat messages the client already receives.

## Measured

`pnpm bench:render --crowd`, the 8v8 bench scene `creature-crowd` (16 bodies, 24 creatures), 1280×720, one hit on one of its bodies every frame and every fourth a critical one (`?sparks`): at 60 fps, about 200 sparks alive, half the cap. Local run under `company heavy` (software GL, shared machine), p50 of `BENCH_SECONDS`:

| crowd (8v8)                        | frames | p50 ms | p95 ms | p50 / no sparks |
| ---------------------------------- | ------ | ------ | ------ | --------------- |
| no sparks (discs)                  | 11     | 516.7  | 602.0  | 1.00            |
| sparks, one `Graphics` per band    | 11     | 515.4  | 543.9  | 1.00            |
| sparks, `ParticleEmitter` per band | 11     | 513.2  | 575.9  | 0.99            |

The machine draws this scene at about two frames a second, bound by fill (the figures alone, without sparks, measured 567.5 ms), so the frame says only that neither means costs anything that shows next to the scene itself: both are within the run's noise. What the pool costs in JS was measured in Node: at the cap, all 384 alive, a frame's `step`, a 40-spark `emit` and a visit of every particle with a `fillStyle` and a `fillRect` each takes 25 µs, about 0.15 % of a 60 fps frame. The crowd case now also prints each row's update and render JS (`?frametiming`), so a runner whose frames are not fill-bound shows the difference there. What failed: the frame alone, on this machine, cannot tell the two means apart, and at two frames a second each frame's sparks die before the next, so the pool never filled in the browser; the full pool was measured in Node.

## Alternatives

- **Phaser's `ParticleEmitter` on a baked 4 px texture**, one per band at its `marks` depth, `explode` on a hit, tinted per burst. Measured above. It owns its own simulation, so the seeded, age-derived motion and the cap shared across effects would be Phaser's, not ours, and a burst can no longer be tested in Node. It also adds a display object per band for every kind of effect that wants its own texture or blend. It would win only where thousands of particles live at once, which the cap rules out.
- **A store per effect**, as the weather's and the water's: each later card would repeat the pool, the cap and the draw, and nothing would bound them together.
- **Particles in `game-core`**: they decide nothing, and the simulation must not spend a tick on looks.

## Consequences

- The cap bounds the cost: at 384, a team fight's worst at 60 fps uses about half the pool, and the casting, condition and heal cards share the rest. When the pool is full, the oldest spark goes early, a loss nobody sees in a fight.
- Reduced motion throws nothing; the vector impacts stay, frozen as before.
- A later effect adds a `ParticleKind`, its `PARTICLE_LOOK` row and one `emit` call. If one ever wants a soft or additive look a filled square cannot give, the drawing means is reconsidered here, with numbers.
