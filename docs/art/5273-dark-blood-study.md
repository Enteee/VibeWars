# Dark: Blood Magic life-steal and strikes: signature study (#5332)

Necromancer slice 1 of the signature skill visuals ([#5273](https://github.com/Enteee/VibeWars/issues/5273),
[ADR-0070](../adr/0070-signature-skill-visuals.md)) and the first **Dark**
family board: the twelve Blood Magic life-steals and strikes. Row 0 is the
family language. Each skill then has a row of four beats: cast, the reach
(the gaze, the hand, the swarm, the lash), the take or the impact, and the
arrival or the aftermath. Row 13 puts the kit on the two darkest shipped
floors without and with the lit rim, because violet-black on a dark floor
is this family's risk. Row 14 puts it on two pale floors and shows the
no-caster case. Row 15 puts every drop of blood next to the foe ring, three
threads at one hand, a reduced-motion still and a 4v4 at game zoom. The
board shares `skill-signature-study-lib.mjs` with the Elementalist and Monk
boards; the Dark shapes are in `dark-study-vocab.mjs` so the later Dark
boards (Blood enchantments and wells, Death Magic, Curses, Soul Reaping)
draw the same smoke.

![Dark blood study](5273-dark-blood-study.png)

`node scripts/assets/5273-dark-blood-study.mjs` regenerates the board.
1.4 px per unit, bodies of radius 14 (`ACTOR_RADIUS`), caster left in the
friend blue ring, target right in the foe red ring, adjacent foes 40 units
off, touch targets adjacent to the caster. Every shape is a flat fill, a
polyline or a stepped-alpha disc, which is all `SignaturePainter` has.

## Family language

Dark is **taking**: things are drawn out of the victim and pulled toward
the caster, against Holy's light from above and Fire's burst outward. Its
smoke curls down and pools; nothing rises. Its blood is dark, cool and
small, and always wrapped in smoke.

| Role        | Hex       | Where                                                             |
| ----------- | --------- | ----------------------------------------------------------------- |
| smoke       | `#4a3660` | the body of every tendril, curl, pool, slash, stake, wing and maw |
| deep        | `#1e1626` | the violet-black core under all of it, a claw, a fang, a shard    |
| rim         | `#8d74a8` | the lit edge on the dark floors (the #5289 rule)                  |
| maroon      | `#6e1a2c` | the droplet, the drip, the thread's blood                         |
| maroon deep | `#3d0e18` | the droplet's shadow half and the drip's shadow                   |
| maroon lit  | `#a04458` | the one-pixel light on a droplet                                  |
| green       | `#8fae4f` | Lifebane's smoke at the base, Wallow's cracks, a fleck            |
| green deep  | `#4d6b2a` | its shadow                                                        |
| pulse       | `#b9a0d8` | the beat at the hand, the gaze's heart, Touch of Agony's cracks   |
| foe         | `#ff7b72` | `FOE_COLOUR`, on the board for comparison only                    |

Blue is never used. Red is the risk: the foe ring is a bright coral, 2
units wide, round every foe. Blood Magic's blood is a dark wine maroon in
1 to 1.5-unit droplets, short drips and the thread's beads, never a pool,
a flash or an area. Row 0 (third panel) and row 15 (first panel) put the
two side by side: dark and cool against bright and warm, discs against a
28-unit ring.

## The life thread

`lifeThread(from, to, rnd, { k, thick, rimmed, a })` is the family's one
shape, the visual for every steal. It is a wavering smoke tendril from the
body to the caster's hand: the deep core wide and soft, the violet smoke
over it, a thin deep line in its middle, a lit rim on dark floors. It sags
a little in the middle, as smoke hangs. Inside it ride eight maroon
droplets, bunched near the body and spaced out and streaked near the hand,
because the thread accelerates as it arrives. When it does, `darkPulse`
beats once at the hand: a smoke disc with a pale violet ring. `k` is how
far it has got; `thick` is the touch version, shorter and 4 units wide
with nine droplets. Vampiric Gaze and Ravenous Gaze run their threads to
the **eyes**; Unholy Feast runs its three to the caster's centre and ends
them in one 12-unit pulse.

When `ImpactFrame.caster` is `undefined`, there is no thread: Vampiric
Touch draws the hand and its smoke, Ravenous Gaze the maw, and nothing
runs back (row 14). Both come from the **west** (screen left), a fixed
side. The frame then has no caster, no `casterFeet` and no memory of
where the caster stood, and the painter must not invent one; a side
from the seed would do as well, but fixed is simpler and the case is
rare.

## Smoke and its rim

`darkSmoke(p, n, floorY, rnd, k, rimmed, a)`: `n` curls that wander
downward from a point, thinning, into a pool on the ground that grows with
`k`. `smokePool` is the pool alone. On Training Ground grass `#353926`
and the hall flagstone `#3a3834` the smoke and the pools are the floor's
own value (row 13, first panel); the lit violet rim on the tendril, the
slash, the curls and the pools brings them back (second panel) and they
still read as smoke, not as outline. On the pale floors the rim is not
drawn: it would only grey the smoke.

## The rest of the kit

- `droplet(p, r, d, v, a)`: the maroon bead with its shadow half and its
  light, streaked along `d` by its speed `v`. `dropSpray` scatters them,
  `drips` runs them down from a wound.
- `gazeBeam(from, to, w, a)`: the 2.2-unit violet-black beam from the eyes
  to the chest with a pale violet heart.
- `clawHand(b, from, k)`: the shadow hand on the chest, five claws closing
  with `k`, each claw lit along its back so it reads on the dark body.
- `fangMarks(b, from, rnd, k)`: two fang pairs at the neck and the shoulder
  facing the caster, drips running with `k`.
- `bat(p, d, r, flap, a)` and `swarm(from, to, n, t, rnd, a)`: the
  scalloped-wing shape and a cloud of them at fraction `t` of the way.
- `lash(c, t, rnd, k, rimmed)`: a tendril from the caster's feet
  (`ImpactFrame.casterFeet`; `.caster` is the hand) to a foe,
  hanging low, with a hooked tip.
- `maw(from, to, R, rnd, a)`: the gaze widened into a jagged cone round the
  target, teeth on its rim.
- `slash(b, from, rnd, k, rimmed)`: the blade-shaped crescent across the
  body, smoke curling down off its lower end.
- `stake(b, rnd, k)`: the downward spike over the head, driven in with
  `k`, green smoke at its base.
- `burst(p, R, rnd, a)`: the violet-black jagged burst with dark shards.
- `cracks(b, col, n, rnd, k, a)`: branching lines spreading from the chest.
- `darkPalm(b, k)` and `sacrifice(h, n, rnd, k)`: the palm flash and the
  droplets falling from the caster's own hand.

## The twelve

Units are game units, times are what the captions show.

1. **Vampiric Gaze**. The gaze beam from the eyes to the chest, 100 ms,
   then it dims and the thread runs back along it to the eyes, 300 ms,
   and the pulse beats once.
2. **Vampiric Touch** (touch). The clawed hand lands open on the chest, 80
   ms, closes, and the short thick thread pulls back to the hand, 250 ms;
   smoke curls down off the chest after.
3. **Vampiric Bite** (touch). Two fang pairs flash at the neck and the
   shoulder, drips run 8 units, and the short thick thread pulls back.
   Fangs, not a hand.
4. **Vampiric Swarm**. One cloud of four bats per hit flits from the hand,
   200 ms; each breaks on its body and sends its own thread back. One hit
   paints one thread, three paint three.
5. **Unholy Feast**. Smoke pools at the caster's feet (`casterFeet`); three low tendrils
   lash out and hook the bodies, 150 ms; the threads run back along them
   to the caster's centre and arrive at once in a single 12-unit pulse.
6. **Ravenous Gaze** (elite). The gaze widens into a 44-unit jagged maw
   round the target, 150 ms, then every hit's thread runs back to the
   eyes at once. The biggest of the slice; the maw is what sets it apart
   from Vampiric Gaze.
7. **Shadow Strike**. The blade-shaped smoke slash across the body, 150
   ms, smoke pooling under it after. One look, no thread: the conditional
   steal is not read.
8. **Lifebane Strike**. The stake stands over the head, 60 ms, and is
   driven down into the body with green smoke at its base, 150 ms. A
   vertical stab, not a slash.
9. **Blood of the Aggressor**. Seven droplets burst off the target first,
   100 ms, then the thread runs back. Weakness is the condition's own look.
10. **Dark Pact**. Three droplets fall from the caster's own hand; a thin
    thread leaves the hand toward the foe and strikes as an 11-unit
    violet-black burst. No pulse at the caster: the direction is the read.
11. **Touch of Agony** (touch). The dark palm flash on the chest with
    droplets falling from the caster's hand, then six violet cracks spread
    over the body, 200 ms, and fade.
12. **Wallow's Bite** (touch). Touch of Agony's code with a green heart and
    green cracks.

## Reduced motion

Still frames: a straight static thread with its droplets standing and the
pulse at full size (row 15, third panel), the gaze beam at full length,
the hand closed, the fangs with their drips run, the swarm standing at the
midpoint of its flight with one flap, the lashes hooked, the maw open, the
slash and the stake complete, the cracks spread, the burst at full size,
the smoke as a pool with no curls.

## Out of scope

Necromancer slice 2 (Blood Ritual, Dark Bond, Well of Blood and Well of
Power, Barbed Signet, Offering of Blood, Blood is Power, the Orders, Life
Siphon, Strip Enchantment, Signet of Agony and of Suffering, Blood Renewal,
Dark Fury, Awaken the Blood, Soul Leech, Jaundiced Gaze, Vampiric Spirit,
Mark of Fury and of Subversion, Spoil Victor, Life Transfer, Demonic Flesh,
Blood Bond, Cultist's Fervor, Blood Drinker, Oppressive Gaze), Death Magic,
Curses and Soul Reaping, the Weakness condition look, mechanics and sound.
