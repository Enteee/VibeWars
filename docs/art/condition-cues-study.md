# Condition cues on the body (#4661)

Study: `4661-condition-cues.png`, regenerate with
`node scripts/assets/condition-cues-study.mjs docs/art` (needs inkscape). One row
per cue, three moments of its loop at game size (1 unit = 1 px, left) and at 3x
(right), on the 14-unit team circle. The existing burning, bleeding and poison
cues stay; the cap of two cues per body and the priority order stay.

Rules every cue holds: it moves (shape and motion tell them apart, not only
colour); nothing leaves `r + 8`, so it never covers the health bar or target
ring; marks are small, 1-3 units, readable at the Close zoom (640).

| Cue           | Look                                                                                 | Colour                           | Reduced motion               |
| ------------- | ------------------------------------------------------------------------------------ | -------------------------------- | ---------------------------- |
| Disease       | four filled motes drift off the flanks, sideways and up, fading over ~1.2 s          | olive-brown `#8a7a2e`, `#6f6a28` | two motes, frozen mid-drift  |
| Blind         | dark smoke wisp (three fading blobs, pale edge) circling the head, one turn / 1.6 s  | `#14141f`, edge `#7d7d99`        | wisp frozen at the right     |
| Weakness      | the weapon glows dim grey, three grey flakes fall from it, one per ~0.4 s            | `#5a606a`, flakes `#aab0b8`      | dim weapon only, no flakes   |
| Cracked armor | a white crack line grows and flashes on the body every ~1.5 s, gone in 0.75 s        | `#f4f8ff`                        | faint static crack           |
| Deep wound    | a dark-red pulse at the body's centre, ~2 beats a second; core brightens at the peak | `#7a1018`, core `#c4242f`        | steady mid-size disc         |
| Crippled      | three tan dust scuffs kicked up at the feet, trailing opposite to the move direction | `#c9b48a`                        | none (only shown moving)     |
| Dazed         | two pale four-point sparks circling above the head, one turn / 1.2 s                 | `#fff3b0`                        | sparks frozen, one each side |

Distinctions that matter in a fight: disease (solid, dull, sideways) versus
poison (hollow, bright, rising); deep wound (dark, centre, pulsing) versus
bleeding (red drops at the bottom edge); crippled (dust, only while moving)
versus everything else (always on).

Open for the approver: cracked armor and deep wound sit inside the body, so
they can clash with a pale team colour (the glint is white, the pulse dark red,
both read on the blue shown; the implementation checks all team colours).
