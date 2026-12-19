# Arcane mischief: the no-attribute skills (Mesmer slice, board B)

Study for #5273, Mesmer board B, the no-attribute skills: Epidemic,
Hypochondria, Mirror of Disenchantment, Lyssa's Balance, Signet of
Disenchantment, Expel Hexes, Web of Disruption and Signet of Midnight.
The board is `5273-arcane-mischief-study.png`, made by
`scripts/assets/5273-arcane-mischief-study.mjs` from
`scripts/assets/arcane-mischief-vocab.mjs`, which stacks on Fast
Casting board A's `arcane-tempo-vocab.mjs` and through it on the whole
arcane line: the steals board's discharge and lift, the misstep board's
fever thread, the hex board's pane at the slot, the interrupts board's
seal, the mantras board's hoop. It is the second board of the
no-attribute and Fast Casting pair, and the opposite of its twin:
almost everything here reaches the frame.

The family's job here: **the Mesmer making mischief with what is
already on bodies.** Conditions move between foes, enchantments come
off, hexes come off an ally, a hex interrupts twice, and two heads go
dark at once. Nothing is invented for the skills themselves. Each row
is the renderer's cues doing something they did not do before: a bead
leaving a head, a brass ring cracking, a pane shattering toward the
hand. Every mark is keyed on a field the client has, `applied`,
`removed`, `removedHexes`, `removalHits`, `interrupted`, `casterLost`,
and every beat that would need more is named and cut in [For the
renderer](#for-the-renderer).

## Family language, continued

Row 0, four panels.

- **The bead.** A condition on the move: a disc in `body-conditions`'
  own cue colour for that condition (flames, drops, bubbles, wound,
  dust, smoke, spark, mote, flake, crack) inside the family's plum rim,
  with one glass glint. It is the cue between heads. Beads ride threads
  the first part of the way and are gone before the thread fades.
  Below it in the panel, the cue they stand in for: beads at the
  head's LEFT flank, one per condition, where the renderer draws its
  conditions. The hex slot is on the right. Nothing on this board puts
  a condition anywhere else.
- **Out and in.** The two moves between heads, at 1.6x. The spread
  (Epidemic): short threads from the target's head to the ADJACENT
  foes, beads riding OUT, the adjacent ring flat under the target
  once. The gather (Hypochondria): threads from the foes IN THE AREA to
  the target's head, beads riding IN, the sources' cues going out.
  Same bead, opposite direction, two reaches. Neither thread has the
  Mesmer at an end: the hand ring and the cast thread are the
  renderer's and end at the target.
- **Three ways a brass ring comes off.** Left, the DISCHARGE from the
  steals board: the ring cracks, shards drop straight to dust, nothing
  is paid. That is every strip on this board, Mirror, Lyssa's and the
  Signet's target alike. Middle, the steals' LIFT, with motes riding
  back to the Mesmer: the pay, which no skill here has, drawn to say
  what the strips are not. Right, Air of Disenchantment's BREAK:
  pieces flung, a pane forming. The three are told apart by where the
  pieces go: down, back, out.
- **The web and the dark seal.** The web is the hex board's pane at the
  slot with six pink hairlines and two arcs across them, ending toward
  the hand (Web of Disruption). The dark seal is the interrupts board's
  square seal at the chest gone night, with the elite's gold rim and a
  dim glint (Signet of Midnight). Gold at the feet is the renderer's
  elite mark.

## The eight

Four beats each, over the renderer's bodies, rings, halo and bars, at
study zoom. Numbers are the catalog's, `catalog/mesmer.ts`, not the
wiki's: several differ.

### Epidemic (row 1)

Spell, 5 Energy, 1/4 s cast, 5 s recharge: copy the target's
conditions, with their time left, to every adjacent foe.

- **Cast.** The hand ring and the thread to the TARGET'S HEAD, where
  its conditions live as the renderer's cues. Nothing on the target
  changes: it keeps everything.
- **The spread.** From the target's head a short thread to each
  ADJACENT foe's head, the Mesmer at neither end, the conditions riding
  OUT as beads in their own colours, and the adjacent ring flat under
  the target once. Short threads, beads not sheets: not Extend
  Conditions.
- **The landing.** Each adjacent foe is its own hit with `applied`
  naming the copied conditions, in the cast's frame; the renderer's
  cues light on it. The target is unchanged. The ring is gone. Nothing
  of ours stays: the cues are `body-conditions`' from here.
- **The other case.** A target with no conditions. Nothing is applied
  anywhere, no foe is a hit, the target is the one hit (`emptyTarget`)
  with nothing on it: the thread arrives and that is all. No ring, no
  beads. The art keys on `applied` on the adjacent hits, never on the
  cast.

### Hypochondria (row 2)

Spell, 5 Energy, 1/4 s cast, 7 s recharge: every condition on every
foe in the area moves onto the target.

- **Cast.** The thread to the TARGET'S HEAD, the target clean, three
  foes in the area wearing conditions. The reach is in the area,
  109 u, the family's widest ring but Mirror's.
- **The gather.** From each source's head a thread to the target's
  head, the beads riding IN, the in-the-area ring flat under the
  target once, and the sources' cues already going out: a condition
  moved, not copied. Inward is the whole difference from Epidemic.
- **The landing.** The target is the hit with `applied` naming every
  condition that arrived; the renderer's cues light on it, stacked.
  Each source is a hit only with `removalHits`, carrying `removed`:
  the cues going out are `body-conditions`' own, which draws the
  snapshot.
- **The other case.** No foe in the area has a condition. Nothing
  moves, nothing is applied; the target is the one hit (`emptyTarget`)
  with nothing on it and the quarter-second cast alone plays. No ring:
  the ring keys on `applied` on the target, not on the cast.

### Mirror of Disenchantment (row 3)

Spell, 10 Energy, 1 s cast, 20 s recharge: the target loses an
enchantment, and so does every foe wearing the same one.

- **Cast.** The thread to the RING'S POINT nearest the Mesmer, which
  lights: a thread ending on the ring is a strip, the steals board's
  grammar. The target wears one enchantment, a foe beside it none.
- **The break.** The discharge. The ring cracks and its shards drop
  straight down to dust at the feet, nothing riding back, nothing
  forming in the crack: the Mesmer is paid nothing. The frame does not
  say which enchantment went; the brass is the renderer's generic
  ring.
- **The mirror.** The same frame, anywhere on the map: every foe
  wearing the SAME enchantment is its own hit (`removalHits`) and its
  ring discharges; no thread, no ground ring, nothing from the Mesmer.
  A foe wearing a different one is no hit and keeps its ring. Same
  mark, more bodies.
- **The other case.** A target with no enchantment. Nothing is removed,
  so the splash does nothing: the far foes keep their rings, and the
  one-second cast arrives on an empty hit (`emptyTarget`). The "same"
  read is cut: the wire names the status, the hit does not.

### Lyssa's Balance (row 4)

Spell, 5 Energy, 1 s cast, 15 s recharge: if you wear no more
enchantments than the target, it loses one.

- **Cast.** The thread to the ring's point, and riding it the
  BALANCE: a level glass beam with two tiny pink pans. It never tips.
  The Mesmer wears nothing, the target one enchantment. The beam is
  the only thing that says which strip this is.
- **The break.** The discharge, the ring cracking and dropping to dust,
  the beam fading where the thread met the ring. Nothing paid, nothing
  riding back. At study zoom it is Mirror's break on one body; the
  beam before it was the tell.
- **Equal counts still break.** The Mesmer wears one, the target wears
  one, and "no more than" holds. The catalog's `count-at-most`, not the
  wiki's equaliser: there is no Energy in this skill in this build, and
  nothing is drawn as a comparison. One ring standing, one gone.
- **The other case.** The Mesmer wears more than the target. Nothing on
  the wire but `skill-used`: the hit (`emptyTarget`) has `removed` 0
  and the target's `enchantments` count; the caster's is not sent. The
  thread arrives, the beam fades, nothing breaks. Drawing the
  comparison is intent: cut.

### Signet of Disenchantment (row 5)

Signet, 0 Energy, 1 s cast, 15 s recharge: lose all your Energy; the
target loses an enchantment.

- **Cast.** The SEAL at the chest (a signet: no hand ring, no Energy)
  and the thread from the seal to the ring's point. The target wears
  one enchantment. The seal is the interrupts board's; nothing new at
  the Mesmer yet.
- **The spend.** The Mesmer's own Energy, every point: motes off its
  OWN head dropping straight down. Nothing rides the thread, nothing
  goes to anyone. Keyed on the frame's `casterLost` (a boolean, no
  amount) at `frame.caster`, under `casterBounds` (#5403).
- **The break.** The discharge on the target, the ring cracking and
  dropping to dust, while the spent motes settle as dust at the
  Mesmer's feet. Two bodies, two piles of dust, nothing between them.
  The newest enchantment is the one that goes; the frame does not say
  which.
- **The other case.** A target with no enchantment. The Energy is lost
  all the same (`casterLost` whenever the Mesmer had a point to lose):
  the spend plays, nothing breaks at the target. At zero Energy already
  there is no event and no spend: seal and thread alone.

### Expel Hexes (row 6)

Elite spell, 5 Energy, 1 s cast, 8 s recharge: up to two hexes come
off an ally.

- **Cast.** The elite's gold at the Mesmer's feet (the renderer's,
  #5274), the thread to the ALLY'S SLOT, where two panes hang under the
  renderer's violet halo. A thread to an ally: the steals board's mend,
  blue body, same slot.
- **The mend.** Both panes lift off the slot and break, the shards
  falling to dust at the feet, the halo going out. No copy rides back,
  no motes form in the crack: nothing is taken and nothing is paid. Two
  panes because `removedHexes` is 2: the one count on the hit.
- **On yourself.** The hit is `frame.caster`, as the steals board found
  for Revealed Hex. The lift at the Mesmer's own slot, no thread at all
  (the shortest there is), gold at the feet. The art must not assume
  the hit and the caster differ.
- **One hex.** `removedHexes` is 1, one pane lifts and breaks. None:
  the ally is the hit (`emptyTarget`, or `removalHits` with nothing
  counted) and the cast alone plays. Inspired Hex's mend is this with a
  pane riding back to the hand slot; this board sends nothing back.

### Web of Disruption (row 7)

Hex, 10 Energy, 1/4 s cast, 15 s recharge: interrupt the target; 10 s
hexed, and when the hex ends it is interrupted again.

- **Cast.** The thread to the SLOT and the pane forming there with the
  WEB on it; the foe was casting, so the SNAP at its hand
  (`interrupted` on the hit). On a foe not casting the pane forms and
  no snap (`interrupt-missed` is no hit). `applied` either way.
- **Worn.** 10 s: the webbed pane at the slot under the renderer's
  halo. Whole, not cocked: it does not spring on anything the foe
  does; its one trigger is its own end. Nothing else of ours is on the
  body.
- **The end, the foe casting.** The pane shatters TOWARD THE HAND,
  shards flying from the slot to the hand point, and the snap there.
  Its own entry under the hex's id, the Mesmer as source, fired at the
  bearer on expiry, early removal and death alike. Nothing from the
  Mesmer.
- **The end, the foe idle.** The trigger finds nothing to interrupt,
  logs `interrupt-missed`, no hit, no frame: nothing plays. The pane
  goes as every hex pane goes, dissolving to dust at the feet, off the
  snapshot. The webbed end shows only when a cast was cut.

### Signet of Midnight (row 8)

Elite signet, 0 Energy, 2 s cast, 10 s recharge: touch; you and the
foe are Blinded for 15 s.

- **Cast.** Two seconds at TOUCH reach, the elite's gold at the feet:
  the seal at the chest going from glass to NIGHT over the cast, the
  gold rim on it. A long signet, and the one on the Mesmer boards with
  no thread leaving it while it casts.
- **The touch.** A short dark thread, hand to the foe's head, and both
  heads go dark in one frame: the DARKEN, a night disc blooming over
  each head. The foe's is the hit (`applied` blind); the Mesmer's is
  drawn at `frame.caster` under `casterBounds`.
- **Worn, 15 s.** Blind is `body-conditions`' cue, the wisp circling
  each head at HEAD_LIFT (drawn here as a stand-in), on the foe and on
  the Mesmer alike. Nothing of this board stays; the seal is gone with
  the cast. Two wisps where one skill was cast is the read.
- **A Blind from elsewhere.** One wisp, on one body, no seal and no
  darken; the Mesmer clear. The darken and the dark seal are the only
  marks that say Midnight. After the frame, the wisps are anyone's.

## Floors

Row 9: the kit (a spread landing, a webbed foe, a discharge, a Mesmer
blinded) on the palest and darkest shipped floors.

- **heavenly ground `#e8dfc8`.** The beads hold by their plum rims,
  not their colours: the dust and flake beads are near the floor's
  value. The web's pink and the adjacent ring read; the discharge's
  brass is the weak mark and leans on its dust.
- **wet sand `#878472`.** The weak floor for brass and for the crippled
  bead; both keep a plum rim for it. The wisp's smoke is the darkest
  thing on the panel and reads at once; the web's pink is the family's
  usual contrast.
- **Training Ground grass `#353926`.** The poisoned bead is nearest the
  floor and is the one bead that needs its rim; the burning and
  bleeding beads carry. The night of the wisp reads on green as a hole,
  which is right for a Blind.
- **the hall `#3a3834`.** The darkest floor: glass on near-black at its
  best, and the one floor where the WISP needs its pale lead blob; the
  smoke trail alone would vanish. The beads read whole; the discharge's
  shards read whole.

## Reads apart

Row 10, four panels.

- **Three moves between heads at game zoom.** Epidemic's spread
  (beads, short threads to the adjacent foes, the ring), Extend
  Conditions' stretch (glass sheets, longer threads), Fevered Dreams'
  fever (a pink gain per thread, a pane on the bearer). Beads, sheets,
  pink: three travellers, one per board.
- **Four strips at 1.6x.** The DISCHARGE (Mirror, Lyssa's, the Signet's
  target: shards drop, nothing back); the SPEND (the Signet's Mesmer,
  its own motes dropping); Air's BREAK (pieces flung, a pane forming);
  the steals' LIFT with its pay riding back. Only the last pays.
- **The stack at 2.4x.** The web at the slot with a second pane fanned
  behind it, two cues at the left flank, the wisp circling the head,
  brass at the feet, the halo over the bar. Left is conditions, right
  is hexes, the head is Blind's: three places, nothing shared.
- **The 4v4 at game zoom.** A Mesmer casting Epidemic on a burning,
  bleeding foe with two adjacent (beads out), a webbed foe who is also
  blind, a blinded ally, a discharge on an ally's ring (Mirror from
  off-panel). The ring and the dark heads read at game zoom; the beads
  need not.

## Reduced motion

Threads are one frame, not a travel. Beads sit at the receiving head
for the thread's frame and vanish; nothing rides. Shards do not fall:
the ring or pane goes out and the dust appears at the feet. The spend
is the motes gone and the dust there. The darken is a cut to night,
not a bloom. The webbed end is the pane gone and the snap at the hand.
The balance beam shows for the cast's frame and does not fade.

## For the renderer

The wire facts the board stands on, and every beat cut for lack of
data. Nothing here is a code change in this PR.

- **Epidemic.** Each adjacent foe is its own hit with `applied` naming
  the copied conditions, in the cast's frame; the target is a hit with
  nothing. The threads out draw only to hits with `applied`. An empty
  target leaves one empty hit (`emptyTarget`): cast only.
- **Hypochondria.** The target's hit carries `applied` for everything
  that arrived; each source is in `removalHits` with `removed`. Both
  ends are on the frame, so the threads in are drawn, from the
  `removalHits` bodies to the target. The sources' cues going out are
  `body-conditions`' own `status-removed` draw: not duplicated.
- **Mirror of Disenchantment.** Each foe stripped is in `removalHits`
  with `removed`; a foe without that enchantment is not a hit; the
  splash has no ring (infinite radius). The hit does not name the
  enchantment taken: the "same" read is **cut**; the generic brass
  discharge on every hit is what is drawn.
- **Lyssa's Balance.** `count-at-most`: no Energy, one removal when the
  caster's count is at most the target's. A failed comparison leaves an
  empty hit with `removed` 0; the caster's count is not sent. The
  comparison is intent: **cut**. The beam is the cast's tell only.
- **Signet of Disenchantment.** The self-drain is on the frame as
  `casterLost` (boolean) at `frame.caster`; the motes drop under
  `casterBounds` (#5403). At zero Energy there is no `casterLost` and
  no spend: not drawn. No amount is drawn.
- **Expel Hexes.** The ally is the hit with `removedHexes` (0 to 2);
  cast on yourself the hit is `frame.caster`, as Revealed Hex. The
  pane count is the only count used, and it is a count of marks, not
  an amount.
- **Web of Disruption.** `interrupted` is on the target's hit only when
  a skill was running; `applied` is there either way. The end's
  interrupt arrives as its own frame under the hex's id with the
  Mesmer as caster, on expiry, early removal and death. With nothing
  to interrupt it logs `interrupt-missed` and no frame arrives: the
  webbed end plays only on a cut cast. No render-only field needed.
- **Signet of Midnight.** The foe's Blind is `applied` on its hit; the
  Mesmer's comes from `caster-gains-status` and is a `status-applied`
  that `body-conditions` draws. The darken on the Mesmer is drawn at
  `frame.caster` under `casterBounds` in the cast's frame, keyed on
  the foe's `applied`, not on the caster's status. No render-only
  field needed.

Nothing on this board needs a render-only field. Two beats are cut:
Mirror's "same enchantment" and Lyssa's comparison.

## Slices

One developer card, the eight of this board. The three no-attribute
copies, Echo, Arcane Echo and Arcane Mimicry, shipped with Fast
Casting board A in 6A (#5476), charms and echo end included, so 6B is
not the eleven board A guessed:

- **6B, the no-attribute Mesmer skills (8):** Epidemic, Hypochondria,
  Mirror of Disenchantment, Lyssa's Balance, Signet of Disenchantment,
  Expel Hexes, Web of Disruption, Signet of Midnight. The bead and the
  two moves, the balance beam, the spend, the web with its two ends,
  the dark seal and the darken, plus the brass discharge on every
  `removalHits` body.

## Out of scope

Fast Casting board A, #5469 (the tempo skills and the copies). The
Domination, Illusion and Inspiration boards (shipped). Ritualist. The
renderer's own halo, cast bar, bars, condition cues and floats, drawn
here only to put the marks in place. Game code.
