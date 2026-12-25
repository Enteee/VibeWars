# Steel ways study: Shadow Arts board J, the stances and the Ways

**DRAFT: the board is not drawn yet.** Facts below are checked against
`origin/main` `53951fb8ff` (2026-12-25); the looks are decided, not rendered.

Part of epic #5273, the Assassin slice: the tenth Assassin board. It settles
the other twelve of Shadow Arts, all worn on her: five stances (Dash, Dark
Escape, Shadow of Haste, Unseen Fury, Smoke Powder Defense) and seven
enchantments (Shadow Refuge, Shroud of Distress, Feigned Neutrality, Way of
Perfection, Way of the Fox, Way of the Lotus, and the elite Shadow Form).

## Checked first

- **Ends by her own act are `status-expired`, not `status-removed`**, in the
  act's own message: Dark Escape and Feigned Neutrality on a hit
  (`weapon-attack.ts:1255`), Feigned Neutrality on a skill use
  (`simulation.ts:6695`). So `spentBy` (a skill) and `endedBySwing` (a swing)
  both tell them from a time end.
- **Way of the Fox counts attacks, not hits**: the fifth attack ends it, hit,
  miss or block, with `status-expired` in that attack's message
  (`weapon-attack.ts:1196`, `status.ts:4627`).
- **Smoke Powder Defense and Way of the Lotus** fire in a message of their own,
  under their own skill id, with the payload and her `status-expired`
  (`triggers.ts:675`). `spentBy` is their own id.
- **Shadow Refuge and Shadow Form** fire at any end, a strip included, in a
  message under their own id (`triggers.ts:405`): a heal on her or no message;
  a `health-loss` on her, or no message at 41 Health or less
  (`effects.ts:2423`). A dead body plays no end.
- **Shadow Form's refusal** is `spell-failed` on the foe, in a message whose
  source is her and whose skill is `assassin.shadow-form`
  (`simulation.ts:6479-6490`). It applies nothing to her, so it moves her
  `firedAt` (`guard-beats.ts`, `FiredBeats`): no new hook. Only a spell with a
  chosen target fails so, checked as the cast finishes.
- **A miss against Shadow Form** is `attack-missed` on her: `guardBeat.kind`
  `missed`. The beat names no attacker.
- **Shadow of Haste's return** is `shadow-stepped-back` on her under its own
  id, with no hit and no `skill-used` (`simulation.ts:10511`), at any end but
  death. H1 (#6008) makes it set `stepped` and lets such a strike play.
- **`OnBodyFrame` has no health**, so Shroud of Distress cannot tell from the
  frame whether it is live.

## Decisions

1. **Stances wear the Warrior's marks with their shadow behind them.** Under
   each mark lies the same mark in charcoal with the grey rim, set back 1.2 u,
   and behind a stride A's shadow lines trail in place of nothing. Dash: the
   stride, lines longest. Dark Escape: the stride and two charcoal plates at
   the flanks (half damage). Shadow of Haste: the stride and H's cut, small,
   on the band's back: she is tied to a place. Unseen Fury: the teeth over I's
   grey smear (blind foes cannot block). Smoke Powder Defense: two charcoal
   plates with powder grains on them.
2. **The shade**, one shape for the six plain enchantments: a charcoal lens,
   7.5 u long, grey-rimmed, 4.6 u off the rim, where E's hone is a bright edge.
   Crits sit on her right, shadows on her left, past D's eye: 1.15, 1.65 and
   2.15 rad left of the bottom. Three at most; the third place is G's haste's,
   so with Siphon Speed worn there are two. Fixed; nothing slides.
3. **The sign on the shade, in steel**: Shadow Refuge two stitches (I's heal);
   Feigned Neutrality two stitches under an iron lid (armour); Way of
   Perfection a four-point star (the critical); Way of the Fox a point driven
   outward through it (nothing stops it); Way of the Lotus two short edges
   with an Energy bead between (the dual that pays); Shroud of Distress bare,
   with a steel outer edge while it is live.
4. **Shroud of Distress asks for one frame field**, `health` (0..1, what the
   bar draws): under half, the edge lights. A block flares it on `guardBeat`,
   as Critical Defenses.
5. **Shadow Form is ground art**: an eight-bladed star of shadow under her,
   to r+12, valleys at r+5, grey rim, gold hairline. Bold at game zoom, and it
   leaves the rim to the hones and shades. Refused spell (`firedAt`): all eight
   edges light, 300 ms, and H's shells snap shut on her. Miss (`guardBeat`):
   four edges, 250 ms, no shells. The end: the star draws in and H's cut
   crosses her, its seam wound red only when her own hit has `healthLost`.
6. **One spend for all twelve: the cut.** A mark ended by `spentBy` or
   `endedBySwing` is cut in two and its halves slip apart, steel on the cut,
   250 ms, as her shadow is when she steps. The Warrior throws; she cuts. A
   time end, a strip or a replacement is the plain fade, 300 ms.
7. **Ends that pay**, each an `ImpactArt` on its own message: Shadow Refuge
   I's stitches on `healedFor`; Way of the Lotus A's glint (`energyOnly`);
   Smoke Powder Defense I's burst round her and the smear on each blinded
   foe, the burst played from the end beat when nobody was blinded; Shadow of
   Haste H's step, the cut where she fought and the shells where she started.
8. **Silent by design.** Perfection's heal rides the attack's message (the
   float is the renderer's); Unseen Fury's unblockable hit has no tell; Fox
   shows no count, as the wire carries none.
9. **No mark at the return point**: no frame field says where it is (H gap 2).

## Slice cut

Lane `area:render-4`, after I3: **J1** the five stances (5); **J2** the six
shades (6) and the `health` field; **J3** Shadow Form (1).
