# Curses, the attack curses: signature study (Necromancer slice 3, board A)

The third Necromancer slice of the signature visuals epic (#5273), board
A of four: the twelve Curses that punish, slow or spoil attacking.
Faintheartedness, Shadow of Fear, Meekness and Reckless Haste slow or
spoil the swing; Price of Failure, Insidious Parasite, Spiteful Spirit,
Mark of Pain, Barbs and Defile Defenses answer a deed with a snap; Rigor
Mortis takes the block away; Order of Apostasy is the one enchantment, an
order whose price the party pays. The casting curses, the rot and the
conditions, and the wells and strips are boards B, C and D, on their own
branches. The board is `5273-dark-curses-study.png`, drawn by
`scripts/assets/5273-dark-curses-study.mjs` on `dark-curse-vocab.mjs`,
which builds on the Blood hex board's `dark-status-vocab.mjs` (the slot
leech, the pool, the droplet, the pennant) and the first Necromancer
slice's `dark-study-vocab.mjs` (#5332's smoke, droplet, life thread and
pulse).

Four beats per skill: the cast as the mark forms (400 ms), the mark worn,
the trigger or the deed it slows, and the end beat or the aftermath, where
reduced motion is also described. Then the kit on the two pale floors and
on Training Ground grass without and with the lit rim, every mark at 1.9x
beside its neighbours, a 4v4 at game zoom, the stack, the snap beside
Blood's bite, the reduced-motion stills and the no-caster case. Bodies are
r 14 u at 1.4 px per unit with the renderer's bands drawn in: the brass
enchantment ring at r+2.5..r+4, the health bar at r+8..r+12, the violet
hex halo over it, the cast bar at r+15..r+19. Nothing a mark draws goes
past r+6. The study's foes face left, so the striking hand is the left
hand and the shield hand the right.

![Dark curses study](5273-dark-curses-study.png)

`node scripts/assets/5273-dark-curses-study.mjs` regenerates the board.

## Family language, continued

Dark is the body's cost (#5332): smoke, maroon, the droplet, the life
thread, the pale pulse. The Blood hex board hangs a **leech** at the hex
slot of every Dark hex, with its maroon bead, and sets a **pool** of smoke
at the feet. This board keeps both and adds the rule of the Curses:

- **A curse waits on the limb of the deed it punishes.** The leech at the
  slot says Dark hex, as on every Blood hex; the curse's own mark sits
  where the deed happens. The swing is the **striking hand** (the hand
  toward the body's facing): the weight, the shadow hand, the tether, the
  smear, the hook and the hand leech all hang there. The block is the
  **shield hand**: rigor's bars run down that arm, the pane is held up in
  that hand. The body's own hurt is the **chest**: the sigil is burnt
  there. A mark that watches another body, the spirit, perches on the
  **other shoulder**, the mirror of the slot. Where a mark sits tells what
  it waits for before anything moves.
- **The answer is the snap, inward.** Blood's bite draws out: beads leave
  the chest and travel to the leech, the caster's gain. A curse's trigger
  is the foe's own deed turning on it, so the mark flashes lit, three deep
  cracks drive from it into the body and a dark pulse runs inside the rim,
  300 ms. Nothing leaves the body and nothing comes from the caster, ever.
  Row 15 puts the bite beside the snap at the same size: a spectator tells
  taking from punishing by direction.
- **Pale is the spirit's and speed's.** The pale pulse of #5332 is the
  only light tone in Dark. Here it is Spiteful Spirit's hooded wisp (the
  one pale mark a foe wears: spite is not blood) and Reckless Haste's three
  ghosts of the striking hand, because the smear is about speed, not
  blood. Every other mark is deep smoke with a lit upper edge.
- **The miss is the study's, not the renderer's.** Price of Failure and
  Reckless Haste make swings go wide, and the renderer is never told of a
  miss: it sees damage or nothing. The dashed ring that stands for a swing
  gone wide is drawn on the board only. In game the smear alone carries
  Reckless Haste, and Price of Failure's snap carries its miss, because
  its trigger is a message.
- **Lit edges and the rim.** Each mark is deep smoke lit along its upper
  edge, so it holds on the hall flagstone and the pale floors alike. The
  pools and the ground disc take the lit rim on dark floors only, the
  dark-floor rule of #5289; nothing else changes with the floor.

## The twelve

Numbers are the catalog's at rank 12 (`statuses/necromancer.ts`); times
are the captions'.

1. **Faintheartedness**. Attacks 50% slower, -3 health regeneration, 4 to
   15 s. The weight: a smoke lump on a short cord dragging the striking
   hand to the hip. The slow swing is the weight's doing, the degeneration
   pips are the renderer's. No trigger, no message, the mark only. End:
   the leech slides down into the pool, the weight drops off the hand and
   goes with it, the hand comes back up as it fades.
2. **Shadow of Fear**. Attacks 50% slower, on the target and every
   adjacent foe, 5 to 25 s. The shadow hand: four deep fingers closed over
   the striking hand from above, a smoke palm behind. Something else is
   holding the weapon arm. Reads apart from the weight (which hangs below)
   and the hook (one barb, above). End on each body its own: the fingers
   loosen and lift, the leech sinks, the pool thins.
3. **Meekness**. Attacks 50% slower on the target and every nearby foe,
   with a sacrifice first, 5 to 25 s. Board B's rule for the price: three
   droplets fall from the casting hand (17% of max health), then the smoke
   goes out. The tether: a sagging smoke cord from the striking hand down
   to a stake in the ground before the body, the stake a deep wedge lit
   along one side on a small ground disc. The hand cannot be raised. End:
   the stake comes loose and sinks, the cord slackens and goes down with
   the leech.
4. **Reckless Haste**. Attacks 25% faster and half of them miss, 6 to
   10 s. The smear: three pale ghosts of the striking hand trailing it
   along a short arc, forward and up, each with a deep core, cycling once
   per 0.8 s, at 0.42, 0.32 and 0.22 alpha. Fast, and not where it means
   to be. The misses are the study's dashed rings; in game the smear alone
   carries it. End: the ghosts catch up with the hand and go.
5. **Price of Failure**. A quarter of the swings miss, and a miss costs 37
   damage, 30 s. The hook: a J of smoke hanging above the striking hand,
   its one barb pointing down at the hand, waiting. The snap: the swing
   goes wide (the study's dashed ring) and the hook shuts on the hand,
   three cracks into the body, the dark pulse inside the rim, the
   renderer's number. Aftermath: the hook opens again over the hand, the
   cracks fade, the pool is a little fuller. End: the hook and the leech
   sink together.
6. **Insidious Parasite**. Whenever the foe hits with an attack, the
   caster steals 39, 5 to 13 s, ending if the caster dies. The hand leech:
   a small smoke head on the striking hand with a maroon bead, three
   segments up the arm toward the chest, lit on the body. The one curse
   that takes, so Blood's bite answers: the foe hits (the ally's white
   pin), both leeches pulse, three beads leave the chest for the hand
   leech, and a life thread runs to the caster's hand only when the caster
   is a hit in view. End: both leeches slide down into the pool, the hand
   leech last.
7. **Spiteful Spirit** (elite). Whenever the foe attacks or uses a skill,
   39 shadow damage to it and every adjacent ally of it, 10 to 22 s. The
   spirit: a hunched pale wisp on the other shoulder under a deep hood,
   two maroon beads for eyes, a thin tail curling down to the rim. The
   only pale mark a foe wears. The trigger: the spirit lets go, the snap
   drives into the bearer and a shard flies to each adjacent ally of the
   foe, its own hit and shadow each; pins where they land. An attack skill
   is both, so two triggers and the beat plays twice, 150 ms apart.
   Aftermath: the shards gone, a dark pulse fading in each struck body,
   smoke settling on each adjacent, the spirit hunched back. When the
   bearer's own 39 is blocked or absorbed, the bearer is no hit: the
   spirit stays hunched, no snap on the bearer, and the shards run from
   the first struck ally to the others instead.
8. **Mark of Pain**. Whenever the foe takes physical damage, 34 shadow
   damage to every adjacent foe of it, never the bearer, 30 s. The sigil:
   a deep ring on the chest, five spokes out to 0.62 r, each lit along
   its upper edge. A mark, not a thing: it does nothing to the wearer and
   everything to whoever stands beside it. The trigger: the physical hit
   lands (the ally's white pin) and the snap drives into each adjacent
   foe, three cracks and the dark pulse inside its rim, each its own hit.
   Nothing flies and the sigil does not move: the bearer takes none of
   the mark's damage and is not in the trigger's frame, so the mark has
   no beat of its own, and the sigil worn beside the snapping bodies is
   what says why they snapped. With no one adjacent, nothing plays.
   Aftermath: a dark pulse fading and smoke settling on each adjacent.
9. **Barbs**. Physical damage taken +4 to +14, 30 s. Three deep hooks set
   into the rim, lit along their shafts, a drop under each: the body is
   pierced, every blow goes deeper. The cast is the one departure: the
   smoke goes out and the three barbs fly with it from the caster's hand
   (Barbed Signet's arc, #5332) and set into the rim as the pool and the
   leech form. Worn only, like rigor: a hit lands (the ally's pin) and
   nothing of the mark changes, the extra is inside the renderer's number
   on that hit. The barbs are the tell before the hit, not after it. End:
   the barbs loosen and fall with the leech into the pool, the drops last.
10. **Rigor Mortis**. Cannot block, 8 to 17 s. Rigor: three straight deep
    bars across the shield arm from shoulder to hand, lit along their
    tops, a lit crack across each, the hand a stiff lit ring. Everything
    else in Dark curls; rigor is the one straight thing. No trigger: a
    blow that would have been blocked lands (the pin at the shield side),
    another skill's hit, and nothing of the mark changes. End: the bars
    slide down one by one and sink with the leech.
11. **Defile Defenses**. The next time the foe blocks, 102 damage, and the
    hex ends, 5 to 17 s. The pane: a dark slab held up at the shield hand,
    lit along its top, a lit crack across it, waiting for the one block.
    Apart from rigor (bars, nothing held) by being the one flat thing. The
    snap: the foe blocks (the study's dashed ring at the shield side) and
    the pane shatters inward: five shards fly to the chest, the snap
    drives in after them, the biggest number on the board. End at once:
    the shatter and the sink are one beat, the last shards land as the
    leech slides down and the pool thins.
12. **Order of Apostasy** (elite). A self enchantment, 5 s: whenever a
    party member hits a foe with physical damage, one enchantment is torn
    off that foe, and if it was a Monk enchantment the caster pays 4% of
    max health per enchantment. The cast is board B's order: the smoke
    curls down off the casting hand to the caster's own feet, the pennant
    lets down from the hand, and no foe is touched. The pennant carries
    Apostasy's token at its tip: a torn brass arc round a pale pulse, the
    enchantment ring broken. The brass ring and the gold elite edge are
    the caster's; nothing is worn on the party, since an order is called,
    not worn. The beat: a party member hits a foe (the pin) and the foe's
    brass ring tears in two over the hit and sinks in smoke, Strip
    Enchantment's tear reused, one enchantment and one tear whoever hit.
    Aftermath: the foe's ring is gone; if a Monk enchantment went, one
    droplet falls from the casting hand per enchantment, the price
    returning late. Five seconds; it ends with the pennant simply gone.

## Reads apart

Row 14 draws every mark at 1.9x, four to a panel, on the same body in the
same place. The striking-hand marks differ by where they are relative to
the hand and by what they do to it: the weight hangs below, the shadow
hand closes from above, the tether runs from the hand to the ground, the
smear trails it, the hook is one barb above, the hand leech is a head on
the hand with segments up the arm. The spirit is pale and on the other
shoulder, the sigil is on the chest, the barbs are on the rim, rigor is
bars across the shield arm, the pane is a slab held in the shield hand.
Apostasy's pennant with its torn brass token is drawn on a hexed body for
the comparison only; in game it hangs from the caster. The 4v4 at game
zoom (1 px per unit) sets Spiteful Spirit off on the front foe, shards
reaching two neighbours; a hook, a sigil with barbs, the Apostasy pennant
on a friend. At this size the leech says Dark hex and the snap and the
shards carry the trigger.

## The stack

Price of Failure, Barbs, Mark of Pain and Spiteful Spirit on one body at
2.4x: one leech, one pool (the hex slot is shared), each curse at its own
place. The cheapest second mark is the one that moved to a new limb,
which is why the rule puts them there.

## Floors

Row 13: Heavenly Court marble, Isle wet sand, Training Ground grass
without the rim and with it. Deep and smoke carry on the pale floors
without a rim; the pools and the stake's ground disc read as shadow. The
pale spirit is the one mark that fights a pale floor, and its deep hood is
why it has one. Marks on the body (hook, bars, sigil, barbs, pane) are lit
along their upper edge on every floor, since the body is dark everywhere.
On the Training Ground without the rim the pools and the stake's disc
merge with the ground and the leeches' tails vanish past the rim,
as #5289 found for soot; with the rim (`rimOn`, the dark-floor rule)
the pools, the leeches and the stake edged in the pale violet, the kit
reads. Nothing else changes.

## Reduced motion

The worn marks hold as stills, and every snap or shatter is its mid frame
held for the 300 ms: no cracks growing, no shards flying, no pulse
running. The smear's ghosts stand still. The end beat is the worn frame
until the status leaves the snapshot. Nothing on this board needs motion
to be told from its neighbours; the places and the silhouettes carry it.

## For the renderer

- The twelve marks are `onBody`, `paintOver`, keyed on the status id, at
  the slots the vocabulary names: the striking hand (-0.95 r, +0.1 r
  toward the facing), the shield hand (its mirror), the chest (0, -0.15 r)
  and the other shoulder (-1.05 r, -0.95 r). The striking hand follows
  the facing the renderer already has. The tether's stake
  and the pools are the `paintGround` exceptions, inside r+6.
- A snap is an `impact` on the bearer, keyed on the curse's own skill id.
  Every trigger goes out as a combat message under that id with the
  Necromancer as its caster (`skillId` on the status trigger,
  `triggers.ts`): Price of Failure on `bearer-fails-to-hit`, Spiteful
  Spirit on `bearer-attacks` and `bearer-uses-skill` (both for an attack
  skill, so two impacts), Insidious Parasite on `bearer-hits`, Mark of
  Pain on `bearer-takes-physical-damage`, Defile Defenses on
  `bearer-blocks`. The 300 ms snap and the aftermath are the impact's; the
  worn mark itself does not change.
- The cast shares the key. The Necromancer's cast message (`skill-used`
  plus the `status-applied` of the hex) goes out under the same skill id,
  and `signatureStrikeOf` (`combat-feedback.ts`) makes it a hit with
  `marked` set, since `onBodyOf` finds the fresh hex. That hit draws
  nothing from the impact: the cast is the `CastArt` and the mark forming
  is the `onBody`'s first frames. A snap is a hit with `damage >= 1`, as
  #5364's smiting board reads `judged()`; Insidious Parasite's steal is a
  damage event on the bearer and a heal on the caster, so the same rule
  holds there.
- Spiteful Spirit's splash hits are the same message's other hits: the
  snap on each struck body and a shard from the frame's `at` to each.
  `at` is the first hit's feet, the bearer while the bearer's own 39
  lands; blocked or absorbed, the bearer is no hit, the spirit stays
  hunched and the shards run from the first struck ally. Mark of Pain's
  bearer is not in its frame at all: the trigger splashes only the
  adjacent foes (`statuses/necromancer.ts`), so the bearer has no event
  and is no hit, `at` is a struck ally's feet and `caster` is the
  Necromancer's hand. So the mark has no beat of its own: the snap plays
  on each struck body, nothing flies, the sigil does not move, and a Mark
  of Pain with no one adjacent sends a message with no events and no hit,
  so nothing plays. Any origin for a shard would be a render-only field
  the message does not carry today, and the board does not ask for one.
- Insidious Parasite is the only taking curse and plays Blood's bite from
  the Blood hex board: the beads go chest to hand leech, and the life
  thread to the caster is drawn only when the caster is a hit in the same
  message (the `life-steal` heal), so a caster out of view draws nothing.
  Every other curse on this board never draws from the caster to begin
  with: the no-caster panel in row 15 is the whole board's rule.
- Barbs and Rigor Mortis are worn only and read nothing. Barbs' extra is
  inside another skill's damage number, and nothing could paint on it: a
  plain attack is not `cause: "skill"` and has no signature impact,
  `ImpactHit.damage` is a count with no damage type, and an impact keyed
  on another skill cannot see what its hit wears, since the frame carries
  no statuses. A landed blow is another skill's hit; the barbs and the
  bars stay as they are.
- Defile Defenses' end is its own trigger (`endsWhenTriggered`): the
  shatter impact and the `OnBodyEnd` of the status play as one beat,
  shards still landing as the leech sinks. Insidious Parasite's end on the
  caster's death (`endsOnSourceDeath`) is the plain end beat.
- Order of Apostasy is an `onBody` on the caster, the pennant from board
  B with the token at its tip; nothing is worn on the party. The tear is
  an `impact` on the struck foe under `necromancer.order-of-apostasy`
  (the `onAttackHit` effect's `skillId`), Strip Enchantment's tear with
  the foe's brass ring breaking over the hit, whoever hit. That message
  holds a `status-removed` on the foe and the caster's `health-loss`, and
  `signatureStrikeOf` counts neither today, so the impact is dropped
  before it paints. It needs the render-only `ImpactHit.removed` the Holy
  boards ask for (#5365, #5366), a count of the body's `status-removed`
  events, and `health-loss` mapped onto the caster's hit the same way;
  the tear is `removed > 0` on the foe, and the droplets are the caster's
  hit, one per Monk enchantment removed, playing late as board B's price
  does. Until those two fields exist, nothing plays and the pennant is
  the whole look.
- Reckless Haste's and Price of Failure's misses are never on the wire.
  The smear is a worn mark, cycling on the match clock; Price of Failure's
  snap is the trigger's message. No dashed ring is drawn in game.
- The leech, the pool, the hex halo, the brass ring and the bars are the
  Blood hex board's and the renderer's as they are; no art here replaces
  them. Bounds: the body's radius plus 6 u.

## Out of scope

Boards B, C and D of this slice (the casting curses, the rot and the
conditions, the wells and strips), Death Magic and Soul Reaping, the
renderer's hex halo, brass ring and health bar, the leech and the pool
themselves, mechanics and sound.
