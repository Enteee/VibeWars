# Trailer storyboard (#4627)

One row per shot, in cut order (`timeline()` in `assemble.mjs`). Every
shot starts in the action: a builder shot at its first move, a map shot
at its event (`window.__capture`), never after a fixed sleep. The capture
is deterministic (ADR-0065): bots and page randomness are seeded, so a map
scene reaches its event the same way every run, and fails on the first
run that does not.

All cuts are 16x9. On a map the camera follows the
player, so the action is at the centre. The editor's attributes and skill
bar sit in the middle of its page.

The builder, team and Matches scenes are frame-stepped from their first
recorded frame (#4006), like the map scenes: a busy host cannot stretch
their moves past the shot.

| #   | Shot    | The viewer sees                                                                                        | Source                                                                               | Length        | Caption                             |
| --- | ------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ | ------------- | ----------------------------------- |
| 0   | cold    | Black only. "You have been summoned" fades in and out, then "Pick up your weapon", then fade to shot 1 | rendered by `assemble`                                                               | 5 s           | the two lines                       |
| 1   | build   | The Character Builder in action: skills dragged into the bar, Strength raised, a Monk secondary        | `editor`: Playwright drives the builder, one move per 600 ms                         | 5 s           | Build your character                |
| 2   | team    | The Team Builder: four saved characters dropped into a new 4v4 team's slots, one by one                | `team`                                                                               | 4 s           | Build your Team                     |
| 3   | rush    | Back on a map: one character runs from the spawn toward the fight, the camera on them. On Ember Pits   | `fight`, from the player's first move to the player's own first `damage` (the clash) | up to 4.5 s   | none                                |
| 4   | legacy  | The battle: the cut lands on the first clash, and the music goes full on its next bar                  | `fight`, from the clash picked; the player acts throughout                           | 3 s           | and your legacy                     |
| 5   | montage | The interrupt, slow-mo at the hit, then the four action shots (`cast`, `gate`, `heal`, `ramp`)         | `fight`, `act-*`                                                                     | 6 s + 4 x 2 s | none                                |
| 6   | friends | More battle, no lobby                                                                                  | `fight`, after the interrupt; the player acts throughout                             | 4 s           | Play with friends.                  |
| 7   | climb   | The Matches page scrolling slowly down a long list of the player's matches                             | `matches`: 50 seeded records of the current type (`climb.mjs`)                       | 5 s           | … and raise to the top              |
| 8   | end     | End card                                                                                               | rendered by `assemble`                                                               | 10 s          | VibeWars, enteee.github.io/VibeWars |

In every shot cut from `fight` after the run-in (`legacy`, the interrupt, `friends`) the
player hits, casts or heals at least every 2 s of game time, slow motion not counted
(#4791). `fightPlan` searches the take for the first clash and interrupt that hold this;
`rush` stays the lone run-in up to the player's first own hit, whichever clash is picked. A take with
none fails.

## Music

One song, `last-stand`, from the first black frame to the last (#4699,
Q279). Its intensity follows the story: 0 on the cold open, 1 on `build`
and `team`, 2 on `rush`, 3 from `legacy` through `climb` (Q282), 0 on the
end card. A level changes on the first bar's downbeat at or after its
shot's cut (`musicPlan` in `plan.mjs`); when two land on one bar, the later
shot's wins.

The `song` scene records the song four times, each take pinned at one
level by `window.__musicPin` (`?capture` only), in a match on a map that
plays it. A strudel track plays the same from its first cycle every time,
so the takes line up from where the song starts in each. The host's
report of its first beat is only near it (a tenth of a second off and
more), so each take is put on the first one by the sine heartbeat every
level plays, and that one on the heartbeat's bar. A take that drifts by
more than 20 ms within itself has the set shot again. The cut starts a bar
into the song, after its switch's fade-in, and takes each part from its
level's take at the same song time, crossfading into it over the beat
before the downbeat (equal power; the switch into "Build your character"
fades in over two bars, `FADE_BARS`), so the song never jumps and the new
level is full on the bar (`musicParts`). The whole bed is normalised once,
two-pass linear, so level 0 stays quieter than 3, and fades out over the
end card's last 2 s.

Each take's length is measured by decoding it, never from the container's
`format=duration`, which a `MediaRecorder` webm leaves `N/A`. A take
shorter than its part plus one bar throws. That check passing on `NaN`
is what left the v0.14.0 cut's last 14.6 s silent: its audio ran 29.7 s
of a 44.3 s video.

## Decisions

Operator, Q192 (#3982):

1. Pressure plates, not levers. Broken Tower has them (#4079); the `gate` shot uses the west plate.
2. Four 2.0 s action shots.

Operator, Q267-Q274 and the 20:21 addendum (#4627):

1. The cut tells build, team, legacy, raise: the cold open's raise, "Your build is the game.",
   "Read the cast. Break it.", the lobby (`friends` scene), the `ranked` scene and "Earn the look. Never
   the advantage." are gone, and so is "Free. Open. Fun." on the end card.
2. Before shot 1, black only: "You have been summoned" (fades), then "Pick up your weapon", then the
   transition into the Character Builder.
3. The builders are shown in action, things moving, no paste-and-wait.
4. Shot 2's caption is "Build your Team".
5. One hero runs to the fight in calm music; the music picks up with "and your legacy" at the first clash
   (one song since #4699: it goes to level 3 on the first bar of that shot).
6. "Play with friends." runs over battle footage, not a lobby.
7. The Matches list scrolls under "… and raise to the top".
8. The music is whole: no silent tail.
9. No toast, tooltip or countdown in a kept shot (Q274); which other on-screen text the operator meant is
   still open, and the PR lists what each shot shows.

Operator, Q279 and Q282 (#4699):

1. One song, `last-stand`, for the whole trailer, its intensity following the story (the table under Music).
2. `climb` plays at 3, not 0 (Q282).
3. The end card is held 10 s; the music stays at 0 under it and fades out over its last 2 s.
4. The fight is shot on Ember Pits, where the two teams face each other directly; the `act-*` shots keep their maps.
