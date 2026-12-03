# Trailer storyboard (#4627)

One row per shot, in cut order (`timeline()` in `assemble.mjs`). Every
shot starts in the action: a builder shot at its first move, a map shot
at its event (`window.__capture`), never after a fixed sleep. Bots are
random, so each map scene retries on its event and fails loudly after its
tries.

All cuts: 16x9 and the 9x16 centre crop. On a map the camera follows the
player, so the action is at the centre. The editor's attributes and skill
bar sit in the middle of its page; the team and Matches shots move the
9x16 crop onto their slots and list (`focus` in `timeline()`).

The builder, team and Matches scenes are frame-stepped from their first
recorded frame (#4006), like the map scenes: a busy host cannot stretch
their moves past the shot.

| #   | Shot    | The viewer sees                                                                                         | Source                                                                           | Length        | Caption                             |
| --- | ------- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------- | ----------------------------------- |
| 0   | cold    | Black only. "You have been summoned" fades in and out, then "Pick up your weapons", then fade to shot 1 | rendered by `assemble`                                                           | 5 s           | the two lines                       |
| 1   | build   | The Character Builder in action: skills dragged into the bar, Strength raised, a Monk secondary         | `editor`: Playwright drives the builder, one move per 600 ms                     | 5 s           | Build your character                |
| 2   | team    | The Team Builder: four saved characters dropped into a new 4v4 team's slots, one by one                 | `team`                                                                           | 4 s           | Build your Team                     |
| 3   | rush    | Back on a map: one character runs from the spawn toward the fight, the camera on them. Calm music       | `fight`, from the player's first move to the first `damage` within 400 u of them | up to 4.5 s   | none                                |
| 4   | legacy  | The battle: the cut lands on the first clash, and the music picks up on that frame                      | `fight`, from that `damage`                                                      | 3 s           | and your legacy                     |
| 5   | montage | The interrupt, slow-mo at the hit, then the four action shots (`cast`, `gate`, `heal`, `ramp`)          | `fight`, `act-*`                                                                 | 6 s + 4 x 2 s | none                                |
| 6   | friends | More battle, no lobby                                                                                   | `fight`, after the interrupt                                                     | 4 s           | Play with friends.                  |
| 7   | climb   | The Matches page scrolling slowly down a long list of the player's matches                              | `matches`: 50 seeded records of the current type (`climb.mjs`)                   | 5 s           | … and raise together to the top     |
| 8   | end     | End card                                                                                                | rendered by `assemble`                                                           | 4 s           | VibeWars, enteee.github.io/VibeWars |

## Music

The calm part (shots 0-3) is the menu's song, a take of the menu left
idle (`menu-music`). The battle part is the fight's music (`fightMusic`).
They crossfade over 0.3 s centred on the `legacy` cut, and the battle
take is offset so one of its beats falls on that frame (`musicPlan` in
`plan.mjs`).

Each take's length is measured by decoding it, never from the container's
`format=duration`, which a `MediaRecorder` webm leaves `N/A`. A take
shorter than its part plus one beat throws. That check passing on `NaN`
is what left the v0.14.0 cut's last 14.6 s silent: its audio ran 29.7 s
of a 44.3 s video.

## Decisions

Operator, Q192 (#3982):

1. Pressure plates, not levers. Broken Tower has them (#4079); the `gate` shot uses the west plate.
2. Four 2.0 s action shots.

Operator, Q267-Q274 and the 20:21 addendum (#4627):

1. The cut tells build, team, legacy, raise together: the cold open's raise, "Your build is the game.",
   "Read the cast. Break it.", the lobby (`friends` scene), the `ranked` scene and "Earn the look. Never
   the advantage." are gone, and so is "Free. Open. Fun." on the end card.
2. Before shot 1, black only: "You have been summoned" (fades), then "Pick up your weapons", then the
   transition into the Character Builder.
3. The builders are shown in action, things moving, no paste-and-wait.
4. Shot 2's caption is "Build your Team".
5. One hero runs to the fight in calm music; the music picks up with "and your legacy" at the first clash.
6. "Play with friends." runs over battle footage, not a lobby.
7. The Matches list scrolls under "… and raise together to the top".
8. The music is whole: no silent tail.
9. No toast, tooltip or countdown in a kept shot (Q274); which other on-screen text the operator meant is
   still open, and the PR lists what each shot shows.
