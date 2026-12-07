# Map Rendering 2.0: how a card is judged

Epic #4915 replaces how maps are drawn, one stage at a time, on one proof
of concept map: **Jungle Ruins**. Every card of the epic is judged here,
against the renderer it replaces, with the same shots of the same place at
the same moment (#4923). The world's look itself still follows
[`../visual-style.md`](../visual-style.md).

## The shots

`scripts/assets/map-shot.mjs` draws a map as the player sees it. Wrap it in
`company heavy`. For this epic:

```sh
# The baseline: the fight, and the same place without it, at every zoom
node scripts/assets/map-shot.mjs jungle-ruins out --combat --zoom all
node scripts/assets/map-shot.mjs jungle-ruins out --at <x>,<y> --zoom all  # the point the fight printed

# Both renderers, side by side, legacy left
node scripts/assets/map-shot.mjs jungle-ruins out --combat --zoom all --compare

# Stage 8's rule: what a player who asks for reduced motion sees
node scripts/assets/map-shot.mjs jungle-ruins out --combat --zoom all --reduced-motion
```

- **Zoom** is the camera's own three steps, the only ones a player has:
  `close` (460 world units tall), `near` (640, where every match starts)
  and `wide` (860). Nothing is shot closer or wider than a player can see.
- **Combat** is a bot match on the map, its own rules and objectives, a
  warrior, ranger, elementalist and monk a side on starter builds, seeded
  by the map's id. It is played from `--tick` (400 = 20 s without it) to
  the first tick where, within the close camera's view of the fight, a
  shot is in the air, a telegraph (a ward or a cast) is up and an
  objective stands. The shot centres on the two closest foes, and the
  tool prints the tick and what is in frame. With none before the match
  ends, or in the two minutes after `--tick`, it stops with an error
  rather than shoot a frame the rubric can't use. The figures and held items are
  baked before the first frame is stepped, so the same tick always draws
  the same frame, and a shot before a change compares with one after it.
- **Renderer**: `legacy` is today's. `env2` is the epic's, from #4925, built and
  judged on Jungle Ruins; its verdict is [`poc/verdict.md`](poc/verdict.md).

The legacy shots of Jungle Ruins are in [`baseline/jungle-ruins/`](baseline/jungle-ruins/):
each zoom with the fight, `jungle-ruins-combat-<zoom>.png`, and without it,
`jungle-ruins-<zoom>-at-2709-1370.png`. The fight is at tick 592, on the
Storm Beacon's deck. They were shot after #4900's drop-off lips. Shoot
them again, with the same commands, when a change outside this epic
changes how Jungle Ruins looks.

A component's own evidence goes in [`components/`](components/): the
close compare at the element's spot, 800 px wide, and a 2x crop of each
case the component tells apart, named `<component>-<case>-2x.png`. The
stairs (#4926) are shot at `--at 2709,1370`, the Storm Beacon's west and
south flights.

## The rubric

A card that changes how the map looks answers every question below in its
PR, each with one of **worse**, **same** or **better** and one line of
evidence: the shot, and where in it to look. A **worse** in gameplay
readability fails the card, however much better it looks. The questions are
§13 of the epic's.

### Visual quality

1. Do floors look like materials rather than flat colour regions?
2. Do walls have convincing thickness and depth?
3. Are edges and transitions more natural?
4. Does the environment feel like a coherent location?
5. Are decorative components more visually convincing?
6. Does the map have a stronger identity?
7. Does the art style remain consistent?

### Gameplay readability

1. Are characters still easy to identify?
2. Are projectiles and telegraphs clearly visible?
3. Are objectives easy to recognise?
4. Is the map still readable at normal gameplay zoom?
5. Are elevation changes understandable?
6. Does visual decoration avoid confusing gameplay geometry?

### Technical quality

1. Is the rendering deterministic?
2. Are existing gameplay systems unchanged?
3. Is static rendering efficient?
4. Is dynamic rendering bounded?
5. Is memory usage acceptable?
6. Does the renderer work with the existing map format?
7. Can new components and materials be added without modifying the core
   renderer?

### Maintainability

1. Can visual components be authored independently?
2. Can materials be reused?
3. Can a new biome be added without a new renderer?
4. Can map designers control visual composition?
5. Are rendering responsibilities separated clearly?

## Readability rules

§9 of the epic, quoted. They outrank every visual gain.

> **Characters remain the priority.** Characters must remain easy to
> identify against all map materials. The renderer should avoid:
> excessively bright floor details; high-contrast patterns directly
> underneath characters; similar colours between characters and nearby
> surfaces; tall decorative elements that obscure combat; excessive
> environmental animation.
>
> **Gameplay effects remain visible.** Skill telegraphs, ground effects,
> projectiles, objectives and important indicators must retain their
> existing visual priority. The map should provide atmosphere, not compete
> with the combat.
>
> **Decoration remains non-gameplay data.** Decorative components must not
> accidentally affect: collision; navigation; line of sight; target
> selection; movement; combat. If something should block movement or
> sight, it must be represented by the appropriate gameplay geometry.
>
> **Zoom-level readability.** Details should scale sensibly with camera
> zoom. At a normal gameplay zoom, the map should look rich but readable.
> At a more distant zoom, small details should simplify or disappear. At
> close zoom, the player should see more surface character. The system
> should use detail levels rather than simply scaling every visual element
> equally.

And Stage 8's: the existing reduced-motion behaviour is respected, so the
`--reduced-motion` shots move no more than the legacy renderer's do.
