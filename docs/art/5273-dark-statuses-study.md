# Blood Magic hexes and takes: signature study (Necromancer slice 2)

The second Necromancer slice of the signature visuals epic (#5273): the
Blood Magic skills that put a mark on a foe or take from it without a
strike. Seven hexes (Life Siphon, Life Transfer, Soul Leech, Spoil
Victor, Mark of Fury, Mark of Subversion, Blood Bond), five takes (Strip
Enchantment, Jaundiced Gaze, Vampiric Spirit, Blood Drinker, Oppressive
Gaze) and Barbed Signet. The thirteen of the rest of Blood Magic, the
sacrifices, orders, wells and the self signets, are the next board. The
board is `5273-dark-statuses-study.png`, drawn by
`scripts/assets/5273-dark-statuses-study.mjs` on
`dark-status-vocab.mjs`, which builds the marks on the Dark vocabulary
of the first Necromancer slice (`dark-study-vocab.mjs`, #5332's smoke,
droplet, life thread and pulse).

Four beats per skill: the cast as the mark forms (400 ms), the mark
worn (or the take), the bite or the trigger (or the arrival) and the
end beat (or the aftermath, or the miss), where reduced motion is also
described. Then the kit on the two pale floors and on Training Ground
grass without and with the lit rim, the marks at 2.4x beside one
another, a 4v4 at game zoom, the stack, and the reduced-motion stills.
Bodies are r 14 u at 1.4 px per unit with the renderer's bands drawn
in: the brass enchantment ring at r+2.5..r+4, the health bar at
r+8..r+12, the violet hex halo over it, the cast bar at r+15..r+19.

## Family language

Dark is taking (#5332): things are drawn out of the victim toward the
caster, smoke curls down and pools, blood is dark, cool and small. This
board adds four things.

**The Dark hex is a leech.** A smoke parasite whose head sits on the
right shoulder slot (the hex's place since Rodgort's Mark) with a
maroon bead in it, and whose body, four thinning segments, curls down
the outside of the right flank from the slot to the waist, hugging the
rim at 1.12 r. Under the body a smoke pool, 1.6 r wide, whose sides and
a 3 u crescent show past the rim. Holy's hex is a brand, a symbol;
Dark's is a thing attached. The renderer's violet halo stays the read
of "hexed"; the leech says Dark, and a second mark at a second place
says which hex.

**Two lights.** Anything drawn on the body is lit along its upper edge
with the pale violet `#8d74a8`, always: the body is dark on every
floor and smoke on it is invisible otherwise, which is what #5332's
claws did. Anything on the ground (the pool, the bond, the leech off
the rim) takes that rim only on dark floors, #5289's rule. Row 14
shows both halves of it.

**The bite.** Every hex that takes answers the same way: the mark
pulses once and three beads are drawn out of the chest along a short
lit thread into it, 300 ms. The mark's shape says which hex bit. The
bite stays on the hexed body; nothing is ever drawn from the hex's
caster, who may be across the map and whom `onBody` does not know.

**The end sinks.** A worn mark ends by sliding down the flank into its
pool, which spreads thin and goes, 600 ms. Smoke never rises; where
Holy's motes leave upward, Dark's leech goes down.

Red and blue stay the body rings. Green, Lifebane's and Wallow's
sickness, appears twice: Jaundiced Gaze's stolen ring and the bead it
leaves on the caster's hand, and the Poison cue Oppressive Gaze hands
off to. Brass is only the renderer's enchantment ring, torn by Strip
Enchantment and pulled green by Jaundiced Gaze.

## The seven hexes

**Life Siphon** (row 1). Cast 1 s: smoke at the hand; the pool starts
and the leech grows from the slot, 400 ms. Worn (12 to 22 s): the leech,
and the siphon, three beads drawn along a short lit thread from the
chest into the leech's head, one pass per 1.5 s. Later the pool is
fuller. The caster's regeneration is the caster's own and nothing is
drawn on it. End: the leech slides down, the last beads with it.

**Life Transfer** (row 2, elite). The same, on the target and on every
adjacent foe at once, the leech a third larger and the siphon doubled,
two beads abreast; the elite gold edge at r+5 for the first second.
Worn 6 to 11 s. Every leech slides down together.

**Soul Leech** (row 3, elite). The leech grows with a maw: three deep
fangs on the head's lower edge and a pale glint between them. Worn
(10 s) it waits with its mouth shut. Bites when the foe casts: the head
pulses and the three beads are drawn from the chest into it.

**Spoil Victor** (row 4, elite). The leech, and a smoke collar round
the neck, 1.1 r wide, lit along its top, a maroon knot at its front.
Worn 3 to 13 s. Bites when the foe strikes someone with less health:
the collar tightens, narrower and thicker, the knot pulses, two beads
are squeezed down and three drawn from the chest.

**Mark of Fury** (row 5). The leech, and an open smoke ring on the
chest, 5.5 u, lit on its upper left, a bead at its top: a target drawn
on the foe for its attackers. Worn 5 s. An ally's hit is the renderer's
own hit and the ring does not change: the mark takes nothing and has no
message. End: the ring breaks into three arcs that fall as the leech
slides down, and the Cracked Armor cue takes the body from there.

**Mark of Subversion** (row 6). Cast 2 s. The leech, and three smoke
loops wound round the off hand, the casting hand, lit along their
tops, with a deep knot. Worn 6 s. Bites when the foe casts on its own
ally and the spell fails: the cast bar empties, the bound hand pulses
dark and drops two beads, three more are drawn from the chest into the
knot.

**Blood Bond** (row 7). A leech on the target and on each adjacent
foe, and the bond: a low smoke tendril along the ground from pool to
pool with a bead sliding along it. Worn 3 to 10 s. When an ally hits a
bonded foe a bead runs along the ground from the foe's pool to the
ally's feet and a lit maroon pulse beats there, 250 ms: the bite in
reverse, out of the pool and given. When a bonded foe dies its pool
empties along the ground toward every adjacent ally.

## The takes

**Strip Enchantment** (row 8). Cast 1 s. The tear (200 ms): the brass
ring splits into two arcs that lift off the body, each wrapped in
smoke, beads falling between them. Because something was stripped, a
life thread runs from the chest to the caster's hand and the pulse
beats there. The miss: nothing to strip, the smoke at the hand curls
down and pools, no tear and no thread; a strip that found nothing
always looks the same.

**Jaundiced Gaze** (row 9). The 2.2 u gaze beam from the eyes to the
chest, and the brass ring is pulled off the body onto the beam and
slides toward the eyes, shrinking and going green as it comes. Then
the caster wears a green bead on the casting hand with two green wisps
hanging off it, 1 to 16 s, beside its own brass ring: the next
enchantment comes cheaper. The only green a friend wears.

**Vampiric Spirit** (row 10, elite). The elite edge is on the caster,
since the enchantment lands there. A life thread from the foe's chest
to the hand, #5332's. At the arrival three of its beads do not vanish:
they fall into a flat orbit round the caster's chest, each trailing a
lit wisp, one lap per 3 s, for 10 s. At the end they sink into the
chest.

**Blood Drinker** (row 11). Cast 2 s, the longest Blood cast, so the
smoke at the hand is heavier and pools before the spell lands. The
thread runs not to the hand but to the mouth, the face's lower edge
toward the foe, and the pulse beats there. If the caster was above 90%
health it bleeds after: the Bleeding cue's drops off its bottom edge
for 6 s, the one Blood take whose cost comes after.

**Oppressive Gaze** (row 12). The gaze beam, and a smoke slab forms
over the target and over each adjacent foe and comes down, lit along
its top. The press: the slabs land on the shoulders and squirt smoke
down the flanks, a small violet-black burst at each chest. Not a maw
(Ravenous Gaze), not a thread: a weight. The foe that already carried a
condition now also carries Poison and Weakness, the condition cues'
job; the clean foe took only the damage.

**Barbed Signet** (row 13). No cast smoke, a signet is not a spell: the
dark palm and the sacrifice, five of the caster's own droplets falling
from the hand. The barbs fly: deep violet-black hooked spikes streak
low from the hand to the target and to each adjacent foe, 250 ms, and
stick in the flanks, three in the target and two in each neighbour,
each lit along its back, a drip from each wound. They dissolve to smoke
curling down off the wounds and the Bleeding cue carries on. Not
Wallow's stake: small, several, in the flanks.

## Reads apart

Row 15. The seven hexes share one leech and one pool and differ by
their second mark, each at its own height: the siphon from chest to
slot, the maw on the head, the collar at the neck, the ring on the
chest, the binding on the off hand, the bond on the ground, and Life
Transfer's larger leech on a group. The friend's marks: Vampiric
Spirit's beads orbit, Jaundiced Gaze's bead is green, the Bleeding
cue's drops fall. The 4v4 at game zoom (1 px per unit) still finds the
hexed from across the field by pool and halo.

## The stack

Row 16's first panel: Life Siphon, Spoil Victor and Mark of Fury on one
body at 2.4x. One leech and one pool serve all three; the siphon, the
collar and the ring sit at three heights; the bar at r+8 is clear.

## Floors

**Pale floors** (row 14): heavenly ground `#e8dfc8` and wet sand
`#878472`, no rim. Violet-black on the palest floors is the easy case:
smoke, beads, barbs and pools all read, and the green bead and the
brass ring hold their own.

**Dark floors**: Training Ground grass `#353926`. Without the rim the
leeches and the bond sink into the floor and the barbs go; only the
beads, the lit on-body marks and the halos hold. With the rim
`#8d74a8`, a pale stroke along each ground shape's upper left, the
leech, the pool, the bond and the barbs come back. The hall flagstone
behaves as the grass.

## Reduced motion

One still per mark for its whole life: no siphon pass, no orbit, no
bead on the bond. The cast and the end are fades of the worn frame. The
bite is the pulse and the three beads standing between chest and mark
for 300 ms. A take is its thread standing with the droplets in place,
Strip's arcs held off the body, then all of it fades. The end is the
leech half slid and the pool half gone, as one fading frame.

## For the renderer

- The seven hexes are `onBody`; the hex's bite is an `impact` keyed on
  the hex's own skill id, as the Holy board's judgement beat is
  (#5352): `caster` on that frame is the hex's caster, not the wearer,
  so nothing is drawn from it; the bite is drawn on `at`, the wearer.
  Mark of Fury has no message of its own and no bite. Blood Bond's
  gift is an `impact` on the healed ally.
- The five takes are `cast` plus `impact` at the target: Strip's tear
  and thread, Jaundiced Gaze's ring on the beam, Oppressive Gaze's
  press on `hits`, Blood Drinker's thread to the mouth. Vampiric
  Spirit, Jaundiced Gaze and Blood Drinker's self-Bleeding add an
  `onBody` on the caster (the orbit, the green bead; the cue is the
  cues'). Barbed Signet is `cast` plus `impact`; its Bleeding is the
  cue's.
- Nothing above r+6; the leech's body hugs the rim at 1.12 r and its
  head sits in the slot. The pool is `paintUnder`, everything else
  `paintOver`.
- On-body marks are lit along their upper edge always; ground marks
  take the rim only on dark floors, as `dark-strikes.ts` already does
  for #5332's smoke.

## Out of scope

The thirteen other Blood Magic skills (Blood Ritual, Dark Bond, Well of
Blood, Well of Power, Offering of Blood, Blood is Power, the Orders,
Blood Renewal, Dark Fury, Awaken the Blood, Demonic Flesh, Cultist's
Fervor, Signet of Agony, Signet of Suffering), the next board; Death
Magic, Curses and Soul Reaping; the Cracked Armor, Poison, Weakness
and Bleeding cues themselves; mechanics and sound.
