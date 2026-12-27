# The promo video (#3811)

A trailer of some 50 s, 16:9, cut from captures of the game itself. CI
builds it (`trailer.yml`). The cut is a **release asset**, never committed (`out/promo/` is
ignored): `vibewars-trailer-16x9.mp4`.

## Re-shoot

Local runs are only for previews: the published cuts come from `trailer.yml`.

```sh
company heavy pnpm run promo:capture     # scenes -> out/promo/capture/
company heavy pnpm run promo:assemble    # cuts   -> out/promo/
```

`promo:capture --scene fight` shoots one scene (`fight`, `editor`,
`song`, `team`, `matches`, `act-<name>`). The cut is
[`storyboard.md`](storyboard.md). It builds the client with the broadcast
transport and the splash off, as `readme:shots` does, and needs the
workspace packages built (`pnpm -r --filter "./packages/**" run build`).

- **Stepped frames (#4006).** The action and fight scenes open with
  `?capture=step` (`apps/web/src/capture-clock.ts`): game time moves only
  when the script calls `window.__captureStep(1)`, which advances the host
  by 1/20 s (the sim tick, so no frame repeats) and draws one frame; the script then screenshots the viewport
  into ffmpeg (`image2pipe`, 20 fps VP9; assemble blends it up to 30). The video is smooth however slow
  the host renders (software GL: 3 to 8 fps). `walk` and the waits count
  frames; event times are virtual. The lobby runs in real time with the
  clock pumped, and the video starts at the match canvas. The editor,
  team and matches scenes set their menus up in real time and are stepped
  from their first recorded frame, so their moves keep the shot's pace on
  any host. A key pressed between two steps applies on the next host tick.
  `window.__captureMatchTick()` says which sim tick the hosted match is
  on, and whether it is `waiting`, in its `countdown` or the `match`
  (`null` outside one). With `VITE_VIBEWARS_LOBBY_SEED` set, the match is
  seeded from it, and under `?capture=step` its countdown does not wait
  for a first drawn frame, so the same lobby gives the same match on every
  run (#4866).
- **Events.** `?capture` makes the match view list its combat events on
  `window.__capture` (`apps/web/src/capture-events.ts`); the cut slows and
  centres on the interrupt, the rez and the ward from it. The flag does
  nothing else. Nothing is retried (ADR-0065): the fight and the action shots are seeded
  and stepped, so they work every time or never.
- **The fight driver** (`actInFight`, `actions.mjs`) holds its target while it is a living
  foe in spell range, since a new target restarts the swing, and casts only what is in
  range. Damage the player takes is not its `own` event (#6118).
- **Determinism.** `determinism.mjs` is an init script in every scene: `Math.random`,
  `crypto.getRandomValues` and `crypto.randomUUID` are one generator seeded from the
  scene name, and in a stepped scene `Date.now` and `performance.now` read the
  capture clock, which starts at a fixed `?capture-at`. Waits count stepped frames,
  never wall time; one `HANG_MS` per scene is the only wall clock, a deadlock catcher.
  `pnpm run promo:check` (`company heavy` locally) shoots the fight and one action shot
  twice, the second with the CPU throttled 4x, and compares every PNG frame's hash. The
  song takes are the exception: audio, in real time, so they are shot again (`SONG_TRIES`)
  when their alignment disagrees. A failed run keeps `out/promo/failure/` (the page, the
  step, the console log).
- **Music.** Playwright records no sound. An init script, in every frame
  including the sandboxed music host, tees the music bus into a
  `MediaRecorder`, no game code involved. The `song` scene takes
  `last-stand` four times in real time (audio cannot be stepped), each in
  a match of its own on The Warden's Gallery with the intensity pinned at
  one level by `window.__musicPin`, which exists only under `?capture`
  (`music-<level>.flac`, decoded from the recorder's webm, whose
  timestamps jitter too much to seek by). A second init script notes each
  track the host reports playing: the last must be `last-stand`, and
  where it is first heard is near where the song starts in that take. A
  third drops every sting the game sends the host (#4830): a take is a
  match, and a bot rezzing a teammate played `resurrected`'s harp into it,
  heard over the end card. The
  takes are put on one downbeat by the sine heartbeat every level plays,
  correlated in its narrow band (`heartbeat.mjs`, `alignTakes`), and that
  is where the song starts (`song.json`). A take whose lag moves by more
  than 20 ms between the halves of the window (a recorder that dropped
  audio) has the set shot again. `assemble` cuts between the takes on bar downbeats at the same
  song time, crossfading over a beat, and normalises the whole bed once
  (see `storyboard.md`). A take's length is decoded, never read from the
  recorder's webm header (`N/A` there); one too short for its part plus a bar
  fails the cut.
- **Captions** are `captions.json`, English only, drawn by ffmpeg in the
  game's fonts (#4862), vendored in `fonts/` with their OFL texts so every
  machine draws the same: Cinzel for the captions, in the wordmark's blue
  (#59c2ff); Alegreya Sans for the end card's address; the name is the
  wordmark, Cinzel Decorative Bold spaced 0.08 em, blue "Vibe" and red
  "Wars", set a letter at a time by the font's own widths
  (`font-metrics.mjs`). They are not `t()` strings.
- **Fixture.** Every scene starts in a fresh browser context: no real
  player's data.

## Where it lives

Every published `v0.N.0` release carries the cuts, starting with `v0.12.0`.
`.github/workflows/trailer.yml` builds and uploads them when the release is
published, replacing same-named assets; it never creates or edits a release.
It builds the commit it runs from (a release event: the tag; a hand run: the branch you pick, normally main), and `tag` only names the release the cuts go to. Re-run it by hand with the `tag` input, which is also how a release older than `scripts/promo` gets its cuts. To prove a capture fix on a branch without touching any release, tick `dry_run`: it builds, keeps the artifact 3 days and attaches nothing. The files appear some minutes after
the release, so the URL 404s until then:

`https://github.com/Enteee/VibeWars/releases/download/<tag>/vibewars-trailer-16x9.mp4`

The game's Help > Trailer page (#3835) is pinned to one release's 16:9 cut,
**v0.18.0** (#4987), not `releases/latest`: a release whose trailer job
failed would break it, and the length and size it states would drift. Its
length, size and poster (`apps/web/public/promo/trailer-poster.webp`) are
read from that file by hand. To move to a newer cut, change the URL,
`TRAILER_SECONDS` and `TRAILER_MB` in `apps/web/src/ui/trailer-section.ts`,
the URL in `e2e/help.spec.ts`, and the poster, together.

## Playwright's video encoder

`recordVideo` looks for its own ffmpeg at
`~/.cache/ms-playwright/ffmpeg-1011/ffmpeg-linux`. Where Playwright's
download is not available, point it at the devenv's ffmpeg (it has libvpx):

```sh
mkdir -p ~/.cache/ms-playwright/ffmpeg-1011
ln -sf "$(command -v ffmpeg)" ~/.cache/ms-playwright/ffmpeg-1011/ffmpeg-linux
```
