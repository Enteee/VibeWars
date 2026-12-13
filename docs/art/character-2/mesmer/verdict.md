# Character 2.0, Phase 6.5: the verdict on the live Mesmer

The Mesmer built from components (#5088,
`apps/web/src/render/character/definitions/mesmer.ts`), the third
wand-and-focus caster and the courtier among them, scored against today's
stacked Mesmer in [`../baseline/`](../baseline/), with the rubric from
[`../README.md`](../README.md).

```sh
company heavy node scripts/assets/character-sheet.mjs mesmer,mesmer/necromancer+cape,mesmer+staff docs/art/character-2/mesmer
company heavy node scripts/assets/character-sheet.mjs mesmer+sword docs/art/character-2/mesmer
company heavy node scripts/assets/character-sheet.mjs mesmer,necromancer,monk out/casters && cp out/casters/compare.png docs/art/character-2/mesmer/casters.png
```

| Image                                                  | What it shows                                                         |
| ------------------------------------------------------ | --------------------------------------------------------------------- |
| [`before-after.png`](before-after.png)                 | Today's Mesmer (`baseline/mesmer/four.png`) above the live one        |
| [`mesmer/`](mesmer/)                                   | The live Mesmer's full sheet: wand and focus baked in                 |
| [`mesmer-necromancer-cape/`](mesmer-necromancer-cape/) | With a Necromancer secondary and a cape over the coat                 |
| [`mesmer-staff/`](mesmer-staff/)                       | Holding a staff upright in the wand hand (the `mark` path)            |
| [`mesmer-sword/`](mesmer-sword/)                       | A sword in the wand hand, the focus kept                              |
| [`casters.png`](casters.png)                           | The three casters' four views side by side: Mesmer, Necromancer, Monk |
| [`compare.png`](compare.png)                           | The first three runs' four views side by side                         |

## The shape

A tall, slim, straight-backed figure flared at its edges, the opposite
of both the Monk's soft column and the Necromancer's hunch: square
shoulders of 0.5 radii (`MESMER_MEASURE.shoulder`), padded by the
sleeves' puffs, over a cinched waist of 0.28, the second narrowest on
the roster, and a fitted long coat whose split tails flare to 0.54 at
the knee and swing apart at each stride. Under the tails, fitted pale
hose and slim pointed shoes in a narrow stance. The coat is a mid
amethyst (`#5a3a8e`), jewel-toned where the Necromancer is plum-black,
with lilac slashes in the puffed upper sleeves, gold buttons down the
front, a cummerbund, lapels and the tails' lining in the team's colour,
so the side shows from front, side and back. Ivory gloves with gold
cuffs on tight forearms. A high, stiff, pale-lined collar stands behind
the head up to the jaw and frames it from every heading. The head is
carried high: swept-back black hair over a pale half-mask across the
eyes, GW1's Mesmer headgear, drawn as a light band on a tan face, with a
line of shadow under its edge so it reads at game zoom; the legacy hat
does not come back. The signature loadout bakes in: the library's wand
in the right hand and the focus in the left, lit in the rose-violet of
its magic. The attack pair is the flourish held: `attack-a` sweeps the
wand up in a high arc with the off-hand open; `attack-b` snaps it out
straight to the side, the body turning after it and the tails flaring.
The frame stays 68 × 88: the tightest margins are 2.1 px on the right at
the snap (attack-b) at h135 and 2.7 px on the left at the sweep
(attack-a) at h000, with the outline's pixel counted.

## The rubric

| Category    | What we want                                | Score       | Evidence                                                                                                                                                                                                                                                                                                                                                                          |
| ----------- | ------------------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Silhouette  | Recognisable and distinctive                | much better | `before-after.png`, `mesmer/silhouette.png`: a high-carried head in a stiff collar over puffed shoulders, a pinched waist and split tails that flare at the knee over slim legs, with the wand out to one side; today's is the same rounded token as every other profession under a hat                                                                                           |
| Anatomy     | Natural body proportions                    | better      | `before-after.png`: square shoulders, a waist, two pointed shoes in a narrow stance under the tails, and arms that bend at the elbow to hold the wand up, instead of stacked ovals in one colour                                                                                                                                                                                  |
| Clothing    | Believable construction and folds           | much better | `mesmer/four.png`: the slashed puffs, the buttoned front, the cummerbund, the gold glove cuffs, the collar standing behind the head and the tails parting over the hose; `mesmer-necromancer-cape/four.png`: the cape hangs over the coat and under the collar, and the tails and their gold hem show below the cape's hem from behind                                            |
| Equipment   | Properly integrated with the body           | better      | `mesmer/four.png`: the wand stays in the right hand and the focus in the left through every heading; `mesmer-staff/four.png`: the staff upright in the same hand; `mesmer-sword/four.png`: the sword in the wand hand with the focus kept                                                                                                                                         |
| Materials   | Clear visual separation                     | better      | `mesmer/zoom-dark.png`: on the Hollow Deep's slate the amethyst coat parts from the floor by chroma, and the ivory gloves, the pale collar lining, the gold cuffs and the rose focus carry the edge; `zoom-light.png`: on the light floor the dark coat and hair are the read                                                                                                     |
| Direction   | Consistent across all headings              | same        | `mesmer/sheet.png`: turns smoothly through the 16 headings; the wand hand stays on the same side at mirrored headings (#4916), the collar frames the head from every side and the tails stay split                                                                                                                                                                                |
| Animation   | Components move naturally                   | better      | `mesmer/sheet.png`: the stride swings the arms and the tails after the legs; the cast raises the wand in a bent arm with the off-hand open; the sweep-and-snap pair (#4920) turns the body after the wand and flares the tails, the third caster attack that is not a swing                                                                                                       |
| Readability | Clear at actual game zoom                   | better      | `mesmer/zoom-light.png`, `zoom-dark.png`: a tall, flared, jewel-purple figure with a pale collar reads as a Mesmer beside the Warrior at game zoom; `casters.png`: the three casters part at a glance, white bell, black spikes, purple flare; the team shows in the cummerbund and lapels from the front and in the tails' lining and the drape over the back from behind        |
| Performance | Within the existing rendering budget        | same        | One baked texture drawn like a stack frame; #4917's bench stays within its ceilings in CI                                                                                                                                                                                                                                                                                         |
| Reusability | Components can support multiple professions | same        | The wand and the focus come from the library (`components/held.ts`, their third user) and the worn cape from `garments.ts`; `mesmer.ts` draws only its own coat, tails, collar, puffs, gloves, hose, shoes, hair and mask. Nothing moved into the library: the gloves, the shoes and the collar have no second user yet, and the Ranger's and Warrior's coats are cut differently |

## Overall

Much better on silhouette and clothing, which weigh most: the third
caster is built to part from the first two before the badge or the wand
is found, tall and flared where the Monk is soft and the Necromancer is
hunched, and jewel-purple where they are white and black;
`casters.png` is the check. The risk was the mask: a pale band on a
pale face vanishes at game zoom, so the skin is a light tan and the
mask's lower edge throws a line of shadow on the cheeks, and the
1� crops of the pose loop (`scripts/assets/4920-attack-poses.mjs`)
show the band. The badge covers the head at game zoom in the sheets, as
it does for every profession, so the mask is a character-card and
Team-Selection read first and a combat read second; the silhouette does
the combat work. The legacy hat does not come back: it hid the one
piece of headgear GW1 gives the Mesmer. The team reads smaller than
today's full tint, as with the Monk and the Necromancer, and the
cummerbund, the lapels, the tails' lining and the drape over the back
carry it from every side. No part moved into the library this time: the
Mesmer takes the wand, the focus and the cape from it and brings nothing
a second profession wants yet.
