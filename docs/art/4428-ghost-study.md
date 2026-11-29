# Ritualist spirits as deceased human ghosts (#4428)

Study for the operator's pick. Today a spirit is a green cone on a stone
base (`creature-shape.ts`, `spiritWisp`), and reads as a blob, not a ghost.
All three variants below share what must not change:

- **Palette:** the Ritual row's green `#76c96f` to near-white `#eaffe4`, so a spirit still reads as
  the Ritualist's. Dark `#101418` outline, 1.4 px.
- **Size:** 0.9 body heights (the spirit's size today), hem floating 5 px over its ground shadow.
- **Team:** a 1.6 px team-colour rim outside the outline, plus the ground ring. Friend blue
  `#59c2ff`, foe red `#ff7b72`. Colour never carries it alone: the silhouette differs from every
  body and from the other creature looks.
- **Stack:** the same stacked-slice look as the companions (#4170, ADR-0057), 11 slices, one
  heading each, no new atlas class. Reduced motion: no bob.
- **Kinds:** spirit kinds stay told apart by the look icon and range ring, as today.

![the three variants](4428-ghost-study.png)

## A: Sheet

The classic shrouded sheet: a dome head, a scalloped hem, two hollow eyes and an open mouth,
stub arms. The most readable "ghost" in one glance, and the cheapest to bake (a column that
widens down). It is not human: it could be any ghost, and it is the cliché.

## B: Half-figure

A person: a head with hair, shoulders, a reaching arm, and legs that dissolve into a tail of
mist. The one that most says "deceased human". The widest silhouette (the arm), and the arm
slices need a heading-dependent cut, so it costs the most to bake.

## C: Mourner

A hooded, robed figure with a void face and two glowing eyes, long sleeves and a green flame held
in its hands. The most distinct at 1x (the dark face and the lit chest are the only high-contrast
parts) and the best fit with the gothic set. It reads as a wraith more than as a particular dead
person.

## Recommendation

**C** for distinctness at true size and a bake as cheap as A; **B** if "human" matters more than
"ghost". Mock and script: `scripts/assets/ghost-study.mjs docs/art` (needs inkscape).
