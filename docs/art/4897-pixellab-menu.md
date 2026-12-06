# #4897: main menu with Pixellab pixel graphics

Art case study. Nothing in the game changes. Compare:
[4897-pixellab-menu-compare.png](4897-pixellab-menu-compare.png) (top: today's menu
and the mock-up at 1280x720, scaled; bottom: a 360 px mobile mock-up with the Play
button in en, de, ru and ar). Full-size mock-up:
[4897-pixellab-menu-mock.png](4897-pixellab-menu-mock.png). Raw outputs:
`4897-pixellab-menu/` (654 KB with the baseline shot; the Pixellab outputs alone are
~150 KB). `scripts/assets/4897-pixellab-menu-compare.sh` rebuilds both pictures.

**Baseline.** `pnpm run readme:shots` (its `readme-menu.png`, `today-menu.png`).

## Recommendation

**Adopt the backdrop, the logo and the frame kit; keep the live DOM.** Pixellab drew
a Hall of Heroes backdrop and a wordmark that look better than the live arena (a
dark, empty stone floor), and the frame kit is a good 9-sliceable frame. Three
conditions: a scrim under the text (the mock-up uses 40% `#08080a`; WCAG AA must be
measured in the real client), button text stays DOM text (the kit baked "PLAY" in;
we paint it out), and the backdrop is a looped, still image, not live.

## Assets

All no GW1 art as input; prompts use only GW1 _words_ ("Hall of Heroes").

1. **Backdrop, Hall of Heroes** (`backdrop-hall.png`): **usable**. `create_image_pro`
   384x216, `no_background=false`, 15 generations, 120 s, id
   `084b0334-c31d-406d-818b-997f9d2a9ca1`. Prompt: "grand gothic Hall of Heroes
   interior seen from above at a slight angle, huge dark stone hall, a central raised
   octagonal plinth with glowing steps, braziers along the walls, statues, near-black
   navy palette with warm gold light, empty left side for a UI, no text". It shows
   at 4x with `image-rendering: pixelated`, cropped to 16:9. The left stays dark as
   asked; it is **isometric 2:1**, a different projection from the game, which is
   fine for a menu. 62 KB png, **24 KB** lossless webp.
2. **Backdrop, battlefield** (`backdrop-battlefield.png`): **usable, second choice**.
   Same call, 15 generations, id `899310a7-e8d9-4b87-b786-d1b1d87f71f6`, a scorched
   ruined arena with embers and torches. Reads well, but is darker and busier; the
   hall has more warm light to anchor the menu. 62 KB png, 26 KB webp.
3. **Logo** (`logo.png`): **usable, touch-up**. `create_image_pro_flash` 256x64, 9
   generations (provisional), 120 s. Prompt: "pixel art game logo wordmark reading
   VibeWars, chunky gothic serif capital letters, cold steel blue with a warm gold
   edge highlight, crossed swords between the words, near-black outline". It spelled
   VibeWars right on the first try, with crossed swords as the separator; "Vibe X
   Wars" reads as two words, so the touch-up is a hand-closed gap. It is a brand
   image, so baked text is allowed. 11 KB png, **4 KB** webp. Compare with
   `4837-logo-study.png`.
4. **Frame, Play button, panel** (`kit.png`): **frame usable, button touch-up**.
   `create_ui_asset` 344x192, elements button, button, panel, 10 generations, id
   `efb3de4a-2186-4175-9432-03bd4e38e903`. Prompt: "dark gothic pixel art UI kit: a
   wide Play button, a rail entry button, and a panel frame with iron corners and thin
   gold trim, near-black navy fill, 1px near-black outline, no text". It drew only
   **one** button and one panel (not two buttons), and **baked "PLAY" into the
   button** despite "no text"; the script paints it out and writes live text. The
   panel 9-slices well with a 16 px border (it stretches to the card width in the
   mock-up with no warp); the iron corners and gold inner trim are on our palette.
   The states (hover, active, locked) are not made: `create_ui_states` costs 10 more
   generations for a 2-state, 1-element grid. 13 KB png, 5 KB webp.
5. **Characters**: not made. The mock-up keeps today's figures on the cards; the
   #4891 Dervish (Pro Flash, `616d2911-...`) would be reused, not regenerated.

## Findings

- **Long labels and RTL.** The button is 9-sliced and live text sits on it:
  "Zufälliges Gefecht starten" (de) and "Начать случайный бой" (ru) fit at 300 px; the
  ar test is unshaped here (ImageMagick), so it shows only that the frame is
  symmetric. The real DOM shapes and mirrors it.
- **Contrast.** The hall's brightest areas are the gold stairs and braziers, away from
  the cards; the cards stay opaque, so their text is unaffected. Text drawn straight
  over the backdrop (the "Team size" label, the rail) needs the scrim.
- **Motion.** The live arena loses its motion. A still can drift: scale 4x, translate
  a few px over 60 s, plus a 2-frame brazier flicker overlay (Pixellab `animate_object`
  on the brazier, ~10 generations) is feasible; both are CSS-only.
- **Narrow viewport.** The mobile mock crops the hall to its centre; the logo and
  buttons fit in 360 px with room to spare.

## Cost

This study: 49 generations (15 + 15 + 9 + 10), 4 calls. To finish: the button states
and the rail-entry kit (about 20 generations), a brazier flicker (10), a mobile crop
of the backdrop. In dev cards: **3**. (1) backdrop and logo as the menu's background
and header (scrim, parallax, `image-rendering`); (2) the 9-slice frames and buttons
into `menu.ts`/`rail.ts` css; (3) the long-label, RTL and contrast checks, with the
asset budget (about 60 KB shipped for backdrop, logo and kit as webp).
