# Smiting Prayers hexes and enchantments: signature study (Monk slice 2)

The second Monk slice of the signature visuals epic (#5273): the twelve
Smiting Prayers skills that are not a strike, a shot or a ground area.
Two removals (Smite Hex, Smite Condition), three hexes (Scourge Healing,
Scourge Sacrifice, Scourge Enchantment), four timed enchantments
(Balthazar's Aura, Shield of Judgment, Reversal of Damage, Zealot's
Fire) and three maintained ones (Balthazar's Spirit, Retribution,
Strength of Honor). Each is worn on a body in the middle of a fight,
and eight of them answer something the other side does. The board is
`5273-holy-statuses-study.png`, drawn by
`scripts/assets/5273-holy-statuses-study.mjs` on
`holy-status-vocab.mjs`, which builds the marks on the Holy vocabulary
of the first Monk slice (`holy-study-vocab.mjs`, #5331's ray, flash
ring, motes and symbol).

Four beats per skill: the cast as the mark forms (400 ms), the mark
worn (or the lift, for the removals), the trigger (or the burst) and
the end beat (or the miss), where reduced motion is also described.
Then the kit on the four palest floors without and with the warm edge,
the two darkest floors with the classic smite stack at 2.4x and a 4v4
at game zoom, and a row that sets the three Scourge brands, the three
kept marks and the two fire-wheels side by side. Bodies are r 14 u at
1.4 px per unit with the renderer's bands drawn in: the brass
enchantment ring at r+2.5..r+4, the health bar at r+8..r+12, the
violet hex halo over it, the cast bar at r+15..r+19.

## Family language

Holy is light that judges. #5331 set the kit: a vertical gold ray with
a white heart that lands on a target's feet, a flash ring on the
ground, 1 u motes, no smoke and no embers. This board adds four things.

**The Holy hex is a brand.** A gold symbol in the right shoulder slot
(the hex's place since Rodgort's Mark on the Fire board) over a 0.9 r
stain under the feet. The renderer's violet halo over the health bar
stays the read of "hexed"; the brand says which hex. Gold on a foe's
red ring is the family colour, not a friend colour: the brand is
small, edged, and never a ring round the body.

**Timed against kept.** A timed enchantment forms, is worn and has an
end beat with motes leaving upward. A maintained one has no end in
sight, so it rides the renderer's upkeep mote on the brass ring, one
lap per 4 s, and when dropped the mote goes first. The player tells a
Retribution from a Balthazar's Aura by the mote before the shape.

**The judgement beat.** Every reactive mark answers a hit the same
way: it flares white and a thin 3.5 u ray lands on the offender's
feet. Only the mark's shape says which skill judged, so the shapes are
kept far apart (below). The ray is thinner than a strike's (Smite's is
6 u) because this is a reaction, not a cast; Shield of Judgment's is
the exception, a 6 u ray with a shock ring, because it knocks down.

**Five places on a body**, nothing past r+6: the feet ellipse (the
wheels), the rim (thorns), the shoulders (the shield arc), the chest
(the pane, the flames), the weapon hand (the disc). The hex slot is
the sixth, and only a hex uses it. So a body wearing three still reads
as three, and the health bar at r+8 is never touched.

**The only ember tint in Holy** is Zealot's Fire, whose damage is fire.
The only violet is the renderer's hex colour. Red and blue stay the
body rings.

## The twelve

**Smite Hex** (row 1). Cast 1 s, the Holy cast light at the hand. The
ally's hex is drawn as a violet pane in the hex slot. The lift (120 ms):
a 3.5 u ray comes down on the pane and it rises half a radius off the
shoulder, the halo still standing. The burst: the pane shatters to
violet shards in a white flash, the halo drops, a flash ring sweeps
from the ally's feet to 109 u and every foe inside takes a 3.5 u ray.
The miss: nothing to remove, so no burst and no rays, a dim palm flash
on the ally and four motes, 300 ms.

**Smite Condition** (row 2). The same cast. The condition is the
grey-brown smudge the condition cues already use, curling off the
ally's left shoulder. The lift has no ray: a white flash eats the
smudge from below as it rises, because what is burnt off is not
shattered. The burst: the smudge is gone to six motes, a low wide flash
ring runs out along the ground to 109 u trailing motes, and each foe
inside is stung by a 3 u ray. The miss is Smite Hex's miss, so a cleanse
that found nothing always looks the same.

**Scourge Healing** (row 3). Cast 1 s: the stain grows under the foe's
feet and the glyph grows from the slot's centre, 400 ms; the halo lands
with the hex. Worn (30 s): a cross barred by a diagonal, 0.6 r, gold
with the edge, over the stain: a plus struck through, the heal denied.
Bites: the foe is healed (its healer's soft glow round it), the glyph
flares white, a 3.5 u ray lands on the healer, and a mote thread from
the brand to the healer says why. End beat (600 ms): glyph and stain
fade, six motes leave upward off the body, the halo goes with the hex.

**Scourge Sacrifice** (row 4). The same stain; the brand is a
drop-point with two bars over it: "twice". Worn 8 to 20 s. The adjacent
foe wears nothing: the hex is on one body. Bites: a foe adjacent to the
target sacrifices (its own cast) and two edged ground rings pulse out
from its feet, 16 and 26 u, 250 ms: twice the cost. The brand flares. No
ray, since there is no Holy damage. End beat as Scourge Healing's.

**Scourge Enchantment** (row 5). The brand is a brass ring pierced from
above by a gold spike: the enchantment ring, judged. The ring is the
renderer's brass so the read is literal. Bites: a foe enchants the
target (its brass ring appears) and the spike's point goes white; the
3.5 u ray lands on the enchanter, the thread ties brand to offender.
End beat: the brass ring the target gained stays, the brand fades. The
three Scourges share cast, stain and end; only the glyph and the bite
differ, and row 15 shows the three glyphs at 2.4x.

**Balthazar's Aura** (row 6). Cast 2 s: the tongues grow out from the
feet ellipse and the 40 u reach ring draws itself on the ground. Worn
(8 s): a wheel of twelve flat gold tongues lying on the ground round
the feet, out to 1.4 r, the rear ones behind the body; the reach ring
thin at 0.3. Pulse (each second, 300 ms): the ring brightens to 0.8,
the tongues stretch to 1.55 r and go pale, every foe inside 40 u takes
a 3 u ray; a foe outside takes nothing. End beat: tongues shrink back
into the feet, the ring thins out, eight motes leave.

**Balthazar's Spirit** (row 7, maintained). Cast 2 s: a mote thread
from the maintainer's hand to the ally (the tie, drawn only at the
cast) and three small flames light at the heart. Worn: three flames at
the chest, 0.2 r tall, gold with a white core, a tight triangle; the
upkeep mote rides the brass ring. The ally takes damage: the flames
leap half again and three motes shoot up the body, stopping at r+6; the
upkeep mote is unmoved. Dropped (600 ms): the flames gutter to 0.4,
four motes leave, the upkeep mote goes first.

**Shield of Judgment** (row 8, elite). Cast 1 s: the middle pane forms
first, then its neighbours; #5274's elite gold edge at r+5 for the first
second. Worn (8 to 20 s): five panes of light across the shoulders,
0.72 to 1.0 r, gold with the edge and a white heart line, the middle
one tallest: a shield held up. Struck: the arc whites out with a flash
at r+5; a 6 u ray and an 18 u shock ring land on the attacker, who is
knocked down. End beat: the panes thin and fade, outer ones first,
eight motes leave.

**Reversal of Damage** (row 9). Cast 0.25 s: one mirror pane forms
before the chest. Worn (8 s): a thin gold rhombus held before the
chest, 0.9 r wide, 0.5 r tall, with a white glint line: a mirror, and
the one Smiting mark that is a single pane, because it is consumed.
The hit it turns: the source's spell lands and the pane whites out; the
3.5 u ray falls on the source, the thread runs from the mirror to it.
Consumed (400 ms): the pane bursts into five splinters flying out and
fading; the brass ring drops with the enchantment.

**Zealot's Fire** (row 10, on self). Cast 1 s: the cast light rises
from the caster's hand and five flames light on the front of the feet
ellipse. Worn (60 s): the brazier, five upright flames the caster
stands among, ember at the base, gold, white tip, edged, under the
body. Bites: the caster casts on an ally (a heal glow) and the flames
leap; at the ally's spot an ember-edged 40 u ring flashes and each foe
adjacent to the ally takes an ember-tinted 3 u ray. End beat: the
flames gutter to 0.4, five motes leave.

**Retribution** (row 11, maintained). Cast 2 s: the tie thread, and
eight thorns rise from the body's rim. Worn: eight gold thorns standing
out from 1.04 r to r+5, edged, white tips; the upkeep mote on the ring.
A crown of thorns worn outward. Struck: the thorn nearest the attacker
goes white and grows a hair; a 3 u ray lands on the attacker (a third
of the damage, so the thin ray). Dropped: the thorns sink back into the
rim, six motes leave.

**Strength of Honor** (row 12, maintained). Cast 1 s: the tie thread,
and the weapon hand lights. Worn: an edged gold disc on the right hand,
0.3 r, three 1 u motes rising off it no higher than the shoulder; the
upkeep mote. The only mark on a hand, as Stone Striker's dust is, and
not dust. A melee hit: the hand whites out and throws its motes; a
white pin and a 10 u flash ring on the foe where the blow lands. No
ray: the bonus damage is the ally's blow, not a judgement. Dropped: the
hand dims to 0.4, its motes leave.

## Reads apart

Row 15. The three Scourge brands at 2.4x: a plus struck through, a
brass ring pierced by a spike, a drop-point with two bars; one stain
under all three. The three kept marks at 2.4x: flames at the heart,
thorns on the rim, a lit hand; the same upkeep mote on all three, at
three points of its lap. The two fire-wheels beside Kirin's fence
from #5331: Balthazar's Aura is flat tongues round the feet with a 40 u
ring, Zealot's brazier is upright ember flames in front of the feet
with no ring, Kirin's is a 40 u fence of standing spikes.

## The stack

Row 14's third panel is the classic smite stack at 2.4x: Shield of
Judgment on the shoulders, Retribution on the rim, Strength of Honor on
the hand, Balthazar's Spirit at the chest, one upkeep mote. Four places,
four shapes, and the bar at r+8 is clear. The 4v4 at game zoom (1 px
per unit) puts the stack on a warrior, an aura on a monk, the brazier
on the smiter and two Scourges on the far side, one biting its
enchanter: each still names itself at that size.

## Floors

**Pale floors** (row 13): heavenly ground `#e8dfc8`, snow `#7d8a8e`,
wet sand `#878472`. Without the warm edge on heavenly ground the
thorns, the brand, the wheel and the ray are the floor's own value and
only the shield's heart lines and the violet halo hold. With the edge
`#a87a2a`, the outer step of every pane, thorn, tongue, glyph and ray,
all of it reads, and the brass ring still reads as the ring. Snow is
the closest floor to the gold's value; the edge and the white hearts
carry the marks there and on wet sand. The edge is #5331's rule for the
whole family and costs nothing on dark floors, where it is invisible.

**Dark floors** (row 14): Training Ground grass `#353926` and the hall
flagstone `#3a3834`. Light on dark is this family's easy case; the kit
is drawn there without a change.

## Reduced motion

One still per mark for its whole life: no lap, no pulse, no leap, no
gutter. The cast and the end are fades. The trigger is the worn frame
with the mark lit and the ray standing, no fall and no flight: Shield
of Judgment's strike is the arc lit, the 6 u ray standing with no fall,
the shock ring at full size, no motes (row 15, last panel). Scourge
Sacrifice's two rings stand at full size for the frame; Reversal's
splinters stand at rest.

## For the renderer

- The twelve are `onBody`; Smite Hex and Smite Condition are `cast`
  plus `impact` at the ally (the lift and the burst, or the miss when
  `hits` is empty). Zealot's Fire's bite and Scourge Sacrifice's rings
  are `impact` at the ally's or the sacrificer's spot. No new wire
  field: timing from `startedAt` and `endsAt`, the maintained three
  from `endsAt === null`, which is also what puts the upkeep mote on.
- The judgement beat (the flare and the thin ray on the offender) is a
  reaction to another body's act. `onBody` sees no offender. If the
  sim already emits the enchantment's damage as an impact, the ray is
  an `impact` with `caster` set to the judged body; if it does not, the
  beat needs a hook and that is the architect's call, not this board's.
  The marks read without it; the beat is what makes them feel reactive.
- The hex brand sits in the right shoulder slot over a 0.9 r stain,
  under the body ring and the violet halo, which the renderer keeps.
- Marks are edged polylines, flat fills and stepped-alpha discs on the
  Holy gold with the `#a87a2a` edge on every pale floor. Nothing above
  r+6, nothing on a dead body.

## Out of scope

Smite, Bane Signet, Holy Strike and the other strikes, shots and areas
(#5331); Protection and Healing Prayers; the healer's glow and the
enchanter's brass ring that the bites react to, which are the
renderer's existing cues; mechanics and sound.
