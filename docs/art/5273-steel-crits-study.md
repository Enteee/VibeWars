# Steel crits study: Critical Strikes board D, the crit attacks and the touches

DRAFT (#5918): decisions and facts only. The board, the script and the
vocab are still to be made; this page is then rewritten in board C's
headings (`5273-steel-offhands-study.md`).

## Facts read in the code

- **Any critical may give her Energy in the same message.**
  `landedCritical` (`weapon-attack.ts:411-420`) pushes the attribute's
  Energy plus Critical Eye's 1 as one `energy-gain`. So
  `ImpactFrame.energy` on Black Lotus Strike proves a hex only when the hit
  is not `critical`, and Critical Strike's own Energy cannot be told from it.
- **The shipped daggers already flash a critical**: `critFlash` in
  `steel-daggers.ts` paints E's flash at the landing on every struck hit
  with `critical`. The renderer's gold star and slide stay under it.
- `ImpactHit.critical` is one boolean over the message: on a dual it does
  not say which blade, or whether both.
- `damage` counts blows: 2 on a dual is both landed.
- Unsuspecting Strike's +63 is inside the one `damage` event. No field.
- `chain-mark` pushes no event (`effects.ts:3212`).
- `critical-eye` is a `skill-effect`, worn 30 s; `OnBodyFrame` has no
  field for a critical its bearer lands.

## Decisions

1. **The crit: the run-through.** On `critical`, A's shadow comes out of
   the foe's far side: a charcoal sliver from r+1 to r+8 along the
   thrust's line, rimmed as A's shadow. Ground art, no star, no gold, cut
   at any band. E's flash stays as shipped.
2. **Black Lotus Strike**: A's lead; the glint on `energy`, which claims
   only that she got Energy. No hex eye.
3. **Unsuspecting Strike**: A's lead alone. The heavy blow has no field:
   cut, the float is the tell.
4. **Malicious Strike**: the main hand's thrust and shadow, no notch and
   no latch; the run-through when it crits.
5. **Twisting Fangs**: B's dual, D's opener on `deep-wound`. The Bleeding
   is the renderer's cue.
6. **Critical Strike**: B's dual; with `damage` 2 the run-through forks,
   one sliver per blade, since both blows are forced to crit. The glint on
   `energy`.
7. **Shattering Assault** (elite): B's dual with the gold hairline. The
   strip is the renderer's motes.
8. **Palm Strike** (elite): C's bolt with the hairline and no thrust, an
   open palm in place of the blade; the palm held at the hand for the
   0.75 s cast. F's palms take the palm without the bolt unless they mark.
9. **Critical Eye**: C's eye worn at the "mine" position, constant. No
   beat on a later critical: no field carries it.

## Slices

- D1: the six dagger attacks. D2: Critical Eye and Palm Strike.
- Lane `area:render-4`.
