# Death Magic, the corpse and the price: signature study (Necromancer slice 4, board B)

The fourth Necromancer slice of the signature visuals epic (#5273), board
B of three: the thirteen Death Magic skills that spend something. Soul
Feast, Consume Corpse, Necrotic Traversal and Putrid Explosion spend a
corpse; Well of Suffering and Well of the Profane open one as a mouth;
Putrid Flesh and Death Nova spend a minion; Verata's Gaze and Verata's
Aura take a foe's; Malign Intervention and Putrid Bile wait on a foe's
death; Dark Aura spends the bearer's blood twice. Board A is the risen
(`5273-dark-risen-study.md`), the figures, the call, the rise, the
vanish and the threads this board reuses. Board C is the chill and the
disease, the rest of the forty-two.

Board B on one sheet: `scripts/assets/5273-dark-corpse-study.mjs` draws
`5273-dark-corpse-study.png` (1076 by 6015, 2.40 MiB) with the kit in
`scripts/assets/dark-corpse-vocab.mjs`, which extends the risen kit with
the two Death hearts, the corpse feed, the step, the corpse burst, the
gaze and the eye, the aura beads, the knuckle, the charge and the nova,
the bile and the sheath with its flare. Every number on the board is the
catalog's (`packages/game-core/src/skills/catalog/necromancer.ts`,
`statuses/necromancer.ts`, `distances.ts`), not the wiki's; where they
differ the caption says which. A family row, then thirteen rows of four
beats, cast or the corpse, the land or inside, worn or the beat or the
price, end or 1.9x; then three extra rows: the floors, the reads-apart
panels with a 4v4 at game zoom, and the stack, the master's three rings,
reduced motion and the masterless minion. The study is at 1.4 px per
unit, the wells at 0.8 as every well board was: a well is 218 u across
(`AREA_IN_THE_AREA`, 109 u, is its radius).

![Dark corpse study](5273-dark-corpse-study.png)

## Family language, continued

Dark is the body's cost (#5332): smoke, maroon, the droplet, the life
thread, the pale pulse. Board A made the minion a figure, the call the
cast of every animate, the rise and the vanish smoke that curls down,
and the thread the tether between master and minion. This board spends
what board A made, and adds four rules:

- **A corpse is spent four ways, and every way leaves the exploited
  ink.** By thread: Soul Feast's life thread rises off the fallen body
  to the hand. By step: Consume Corpse and Necrotic Traversal burn it as
  fuel wherever it lies, and the caster goes somewhere else. By burst:
  Putrid Explosion blows it outward. By mouth: the two wells open a heart
  on it. The ink is the renderer's (`EXPLOITED_CORPSE_COLOUR`, #466); the
  four signatures say which skill took it.
- **A step is an afterimage and a letting go.** A shadow step leaves a
  deep body-shaped shade where the caster stood, fading as smoke lets go
  of it and rises, and at the landing smoke that was wrapped round the
  body letting go outward, six tufts, 300 ms. No pool and no tendril: a
  step leaves nothing on the ground. The vanish's smoke curls down and
  pools; a step's rises and is gone. A body that went somewhere, against
  a body that ended.
- **A Death heart carries the rot or the ring.** The Curses' deep dome
  with a tell, one place, one tell each. Suffering's tell is the rot's
  drips running down off the dome onto the pool, a maroon seep at each
  end: health leaving. The Profane's is a tarnished brass ring lying flat
  round the dome, broken into three arcs with smoke eating each gap, half
  sunk: the enchantment that will not close here. The Death hearts are
  told from the Curses' by what sits on the dome, never by colour.
- **The eye is Verata's word.** A minion that answers to a Necromancer by
  gaze or aura wears a pale violet bead on its skull with a deep socket.
  A masterless minion wears nothing and stands on a plate nobody shares:
  team -1 is foe to everyone, and the renderer draws it so.

Four worn marks, each in a place no other Dark mark uses, all inside
r+6: the **knuckle** (Malign Intervention), two bone points pushing up
out of the hex pool behind the heels, the horror waiting under the body,
the only bone on a hexed body; the **bile** (Putrid Bile), olive drips
down from the mouth's corners with a deep green shadow, the rot's drips
moved to the mouth; the **charge** (Death Nova), a Poison-green swelling
at a minion's ribs or an ally's chest, deep-rimmed, the one green worn
mark on a Dark body; the **sheath** (Dark Aura), a smoke band hugging
the body between the rim and the brass ring, lit along its upper arc,
three maroon flecks in it. On the master, Verata's Aura is **beads**
riding the brass ring, one per bound minion, up to three drawn: on the
ring, not the rim, and moving, so never a crown.

## The thirteen

1. **Soul Feast**. 1 s cast, 10 energy, no recharge. Smoke gathering at
   the hand, not the call: nothing rises. The skill picks the nearest
   fresh corpse of either team in spell range (420 u), no line of sight
   needed; with none it does not cast. The corpse goes to the exploited
   ink and the life thread leaves it, from the fallen body to the hand,
   droplets bunched at the body and streaked at the hand; +234 over the
   caster as the last droplets land. The thread is Blood's; its start on
   a fallen body is this skill. Taste of Death's starts at a standing
   figure's ribs, the vampiric bite's at the horror's: the three threads
   are told apart by their start.
2. **Consume Corpse**. 1 s cast, 5 energy, no recharge, no aftercast.
   The corpse is a random one in spell range, so the smoke gathers at the
   hand with no target in it; with no corpse the cast is refused before
   any payment (`no-corpse`, the rule Soul Feast has): no energy, no
   fizzle, nothing drawn. The step, 300 ms: the
   afterimage and the landing, the caster standing on the corpse, which
   flips to the exploited ink under their feet; +85 health in the
   renderer's green and +17 energy in its blue.
3. **Necrotic Traversal**. 0.75 s cast, 5 energy, no recharge, on a foe.
   The smoke toward the target, and a random corpse in spell range
   pulses dark: it is the fuel, wherever it lies. The step lands beside
   the target, and the Poison is smothered on at once, board C's clot
   with green motes on the target's flank and on every foe nearby
   (81 u), 17 s; the caster wears their own clot, ochre, Diseased 6 s.
   With no corpse the price is 22% of the caster's own health, Blood's
   droplets off the off hand through the cast; the step and the
   smothering follow the same. One cast, two conditions, two bodies,
   told by the clot's colour.
4. **Putrid Explosion**. 1 s cast, 10 energy, 5 s, on a foe. The corpse
   nearest the target pulses, not the one nearest the caster. The burst,
   400 ms: a dark burst on the fallen body, bone splinters flung flat
   along the ground to the nearby ring with a deep-and-smoke ring
   running out with them, the corpse to the exploited ink under it; 101
   typeless on every foe inside (the catalog's 24 to 101 at rank 12; the
   wiki's 120 is not the game's). The rise's splinters fly up and fall
   round one figure; the burst's fly flat and outward. Both are bone off
   a corpse; the direction says whether something stood up or blew up.
5. **Well of Suffering**. 1 s cast, 10 energy, 10 s, 26 s. The caster on
   the smoke, the renderer's violet pool (#4054) rising on the nearest
   corpse within spell range, the heart growing in on the fallen body.
   Every foe inside takes -5 pips, the heaviest degeneration a Dark well
   deals: the drain runs maroon droplets from each foe's feet to the
   heart, and the heart's own drips run down off it. Health leaving,
   twice told. No corpse: the well under the caster, 66% of their own
   health, the heart at their feet.
6. **Well of the Profane**. 3 s cast, 25 energy, 10 s, 17.6 s; below
   Death Magic 5 the cast fails half the time, the renderer's fizzle, the
   pool never starts. Foes inside cannot gain enchantments: a friend
   casts one on a foe in the well and the brass ring that starts to form
   breaks at once, two arcs lifting off in smoke, the wells kit's shatter
   at its first frame. No drain: the Profane takes nothing, it forbids.
   The wiki's "stripped of all enchantments" is in the catalog too:
   gaining the well's status removes every enchantment worn, so a foe
   walking in loses their rings at once, the same shatter once per ring.
   No corpse: under the caster, 66%, and the sunk ring at
   their own feet says they cannot be enchanted either.
7. **Putrid Flesh**. 0.25 s cast, 10 energy, no recharge, on your own
   minion. The quarter-second gather at the hand toward it. The minion
   folds into smoke and the smoke runs along the ground to every foe
   nearby, Feast for the Dead's tendrils turned on the enemy, 400 ms;
   where each arrives it clings to the flank as board C's clot with ochre
   motes, Diseased 13 s. No corpse, no damage. Feast's tendrils end at a
   friend's plate with a pulse and a heal; Putrid Flesh's end at a foe's
   flank with a clot.
8. **Verata's Gaze**. 1 s cast, 5 energy, 5 s, on a foe's minion; fails
   half the time below Death Magic 5, and the beam that fails never
   leaves the eyes. The Dark gaze, Blood's violet-black beam with a pale
   heart, from the caster's eyes to the minion's skull. On a minion with
   a master: it goes masterless, the eye opens and closes in the same
   300 ms, the plate stays a foe's. On a masterless minion: it is yours,
   the eye opens and stays, the plate flips to the caster's team, +76.
   Two casts to take an owned minion, one to take a stray; the eye
   staying is the difference.
9. **Verata's Aura**. 0.75 s cast, 15 energy, 30 s, 264 s, sacrifice
   33%; fails half the time below Death Magic 5, price and all. The big
   price falling the whole way and the gaze fanning to every foe minion
   in the area at once, one beam each. Every beam opens an eye, every
   plate flips, and the brass ring arrives on the caster with the aura
   beads riding it, one per minion bound. A recast binds any new foe
   minion in the area and refreshes them all. At the end, the ring
   removed or the caster dead or 264 s: the beads fall off the ring as
   smoke, the eyes close, and every bound minion goes masterless in one
   frame, where it stands.
10. **Malign Intervention**. 1 s cast, 10 energy, 5 s, hex 17 s. The
    renderer's hex look, halo, leech and pool, and the knuckle starting
    out of the pool behind the heels, growing over the hex's life, never
    clearing the knee. A heal on the hexed foe lands at 80%: the
    renderer's number is the smaller one, nothing is drawn on the
    thread. On death the rise plays on the fallen body at once, a bone
    horror on nobody's plate, masterless: the only rise over a corpse
    that stays fresh. The horror does not use it, and the body lies there
    for the next corpse skill. Against the leech at 1.9x: the leech hangs
    in the cue slot and says blood is going; the knuckle is bone on the
    pool and says a minion is coming.
11. **Death Nova**. 2 s cast, 5 energy, no recharge, on an ally for 30 s,
    almost always a minion. The charge swells at its ribs through the
    cast and pulses slowly inside the brass ring; on a player ally it
    sits at the chest. It says "this one goes off". On death: the vanish,
    and over it the nova, a green-tinged smoke ring running out to
    adjacent (40 u) with Poison motes on it, 85 typeless on each foe
    inside and board C's clot on their flank, Poisoned 15 s, 400 ms.
    Against the vampiric glow at 1.9x: green at the ribs goes off, dark
    red across the ribs feeds the master, and nothing else on a minion
    has a colour.
12. **Putrid Bile**. 1 s cast, 10 energy, 12 s, hex 21 s, -3 pips. The
    hex look and the bile at the mouth's corners, swelling over the hex's
    life. On death the bile bursts out of the fallen body: a deep green
    ring and smoke running out to nearby, no splinters since nothing
    stood up, 73 typeless on every foe inside; the corpse stays fresh.
    Against the gag at 1.9x: the gag is a band across the jaw, the bile
    two drips down from its corners, green; same height on the face,
    told by across against down and by the colour.
13. **Dark Aura**. 1 s cast, 10 energy, 10 s, on an ally for 30 s. The
    sheath forms round the bearer inside where the brass ring will be,
    and stays there, lit along its upper arc, three maroon flecks in it:
    the blood that will be spent is already outside the skin. The beat:
    the bearer sacrifices and the sheath leaps out to adjacent as a dark
    ring with maroon droplets, 300 ms, 41 shadow on each foe inside. The
    caster loses 17, which is not a sacrifice: one deep droplet off the
    chest, no maroon, so no second Aura fires. The sheath is the one Dark
    worn mark that is a ring and not a thing at a place.

## Reads apart

Row 15 draws four hearts at 1.9x, Silence, Ruin, Suffering, the
Profane: one dome, one place, one tell each, slit, cracks, drips, sunk
ring. Then four bursts: the corpse burst (bone splinters flat, a smoke
ring), the nova (green ring, Poison motes), the bile burst (deep green
ring, no splinters), the sheath's flare (dark ring, maroon droplets),
told by colour and by what rides the ring. Then the step's two halves
beside the vanish and the rise: the step's smoke rises and leaves
nothing; the vanish's and the rise's curl down and pool. The fourth
panel is a 4v4 at game zoom, 1 px per unit: a Well of Suffering under
the right half with two foes draining, a caster landing by Necrotic
Traversal with the Poison clot on the foe, a charged horror, a foe under
Bile and Intervention. At 14 px the heart, the ring and the green carry
it.

## The stack

Row 16: Malign Intervention and Putrid Bile on one foe at 2.4x with the
renderer's halo, leech and pool: the bile at the mouth, the knuckle on
the pool behind the heels, the leech in the slot, three places, no
overlap. Beside it the master at 2.4x wearing Aura of the Lich's crown
on the rim, Verata's beads on the brass ring and Dark Aura's sheath
between rim and ring: three rings at three radii and the crown above
them; board A's band and stub fit beside without touching.

## Floors

Row 14 draws the kit at game zoom on Heavenly Court marble, Isle wet
sand, Training Ground grass without the rim and with it. On marble the
hearts, the bile and the knuckle are deep or green on pale and hold, the
step's afterimage is a shadow and reads, the thread's maroon is the
strongest mark; the charge's green nears the marble's warmth and its
deep rim keeps it. On sand the same; the sheath's smoke is the softest
mark on a pale floor and its lit arc is what reads, and the eye's pale
bead needs its deep socket. On grass without the rim the thread's smoke,
the step's smoke and the landing tufts sink in, the knuckle's pool goes
and the bone points float; the charge and the bile keep, being green on
green only in hue. The dark-floor rule (#5289) gives the thread, the
tufts and the afterimage an edge in the pale violet and the pool its
upper arc. The hearts carry their own lit edge on every floor. Dark
floors flip `rimOn`; nothing else moves.

## Reduced motion

The step is its two halves held at mid frame, the afterimage at half
fade and the landing tufts half gone, for 300 ms and then cut. A burst
is held at its half ring and cut. The aura beads, the heart's drips, the
charge's pulse and the bile stand. Nothing on this board needs the
motion to read.

No caster in view: a corpse's thread runs to a hand off-screen as the
life thread does; a step's afterimage plays where the caster was and the
landing where they are, and either may be out of view alone. A well is
the ground's. The gaze needs both ends and is the caster's problem; the
eye is the minion's and needs no master in view. The charge, the bile
and the knuckle are worn and need nobody.

## For the renderer

- The exploited flip is the corpse's flag in the snapshot; every corpse
  skill on this board is drawn on the cast message plus that flip. Soul
  Feast's thread is the heal event on the caster (`steal-from-corpse`
  gains, it does not steal), drawn from the position of the corpse that
  flipped in the same tick; Consume Corpse's heal and energy are the heal and
  energy events; both corpses are the sim's pick, which the client
  learns from the flag flipping.
- A shadow step is the `shadow-stepped` event, `targetId` the body that
  moved and `toId` where it landed, sent by Consume Corpse and Necrotic
  Traversal alike. The afterimage plays at the body's position before
  the event and the landing at its position after, keyed on the event
  (the cape already starts over on the jump, `art-direction.md`). Necrotic
  Traversal's Poison and Disease are the status-applied events with the
  clot on them (board C); its price is a `sacrifice` event and arrives
  as `casterPaid` (#5383).
- Putrid Explosion's burst plays at the corpse that flipped, keyed on the
  skill's damage message; the splinters' reach is `AREA_NEARBY`. The
  wells are the renderer's area (#4054) with the heart as their
  signature drawn over the corpse, as the Curses wells were; Suffering's
  drain is per foe from gaining to losing `well-of-suffering`; the
  Profane's shatter plays on the enchantments stripped as a foe gains
  `well-of-the-profane`, their status-removed events in that tick. An
  enchantment cast on a foe already inside is rejected before payment
  (`invalid-target-unenchantable`) and sends nothing: the ring simply
  never appears. Two proposals, not wire today: a render-only
  refused flag on the status-applied, or a `cannot-gain-enchantment`
  float, would give the shatter its cue; until then the Profane shows
  only the heart.
- Putrid Flesh is `destroy-target-minion` after the status-applied on
  each foe nearby: the vanish on its `creature-destroyed` event, the
  ground tendrils from its last position to each foe that gained the
  Disease in that tick, the clot on them.
- Verata's Gaze is `gaze-minion`: an owned minion goes to team -1
  (`MASTERLESS_TEAM`, `makeMasterless`), a masterless one to the
  caster's team (`takeControl`) with a heal event. The wire carries only
  `ownerId` on a creature; the bond `takeControl` sets stays in the sim.
  So the eye is the client's memory: a body the renderer first saw with
  one owner and now sees with another wears it, for as long as it
  stands. Verata's Aura's binding is `bindsCreatures` on the status and
  `breakBonds` when it goes: the beads are one per creature whose owner
  became the bearer while the aura is worn, the same memory, and the end
  is the status ending. Should the renderer want the truth instead, a
  `boundBy` on the creature snapshot is the proposal.
- Malign Intervention's horror is `riseMasterless` at the bearer's
  position on its death, a new body on team -1 with no corpse consumed:
  the rise plays on first sight of it (board A), over a corpse that
  keeps its fresh ink. Death Nova's and Putrid Bile's death damage are
  the status's on-death damage messages at the bearer's position; the
  nova and the bile burst key on them, the Poison on its status-applied.
- Dark Aura's flare keys on the bearer's `sacrifice` event with the
  status worn; the 41 is the damage message per adjacent foe; the
  caster's 17 is a `health-loss` event on the caster (the `lose-health`
  effect), not a sacrifice, drawn
  as the deep droplet and nothing more.
- The figures, the plates, the bars, the exploited ink, the halo, the
  leech, the pool, the brass ring and the condition cues are the
  renderer's; the clot is board C's; the life thread, the gaze beam and
  the droplet Blood's; the shatter the wells kit's; the call, the rise,
  the vanish and the ground smoke board A's. The two hearts, the corpse
  feed's start, the step, the corpse burst, the eye, the beads, the
  knuckle, the charge and the nova, the bile and its burst, the sheath
  and its flare are this board's.

## Out of scope

Board A's risen and board C's chill and disease, Soul Reaping, the
renderer's well pool and wisps, the step itself (the body's jump), the
refused-enchantment cue itself, mechanics and sound.
