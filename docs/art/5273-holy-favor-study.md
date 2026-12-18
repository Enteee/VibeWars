# Holy: Divine Favor, the favor, the heals, the boons and the watch: signature study (Monk slice 5, board A)

The fifth Monk slice of the signature skill visuals
([#5273](https://github.com/Enteee/VibeWars/issues/5273),
[ADR-0070](../adr/0070-signature-skill-visuals.md)), board A of two: the
favor itself, the Monk's primary attribute's second heal on every spell that
lands on an ally, and the twelve Divine Favor skills that heal or carry heals:
the two party heals, the two cleaning heals, the signet, the four boons, the
two watches and Divine Intervention, with Unyielding Aura's rise. Board B is
[the vows and the strips](5273-holy-vow-study.md) (Divine Spirit, Blessed Aura, Holy Haste, Scribe's
Insight, Blessed Signet, Spell Shield, Spell Breaker, Contemplation of Purity,
Release Enchantments, Withdraw Hexes, Deny Hexes, Peace and Harmony). Row 0 is
what this board adds to the Holy family language of the
[smiting](5273-holy-smiting-study.md), [statuses](5273-holy-statuses-study.md),
[healing](5273-holy-healing-study.md), [worn](5273-holy-worn-study.md),
[party](5273-holy-party-study.md), [guard](5273-holy-guard-study.md),
[bond](5273-holy-bond-study.md) and [cleanse](5273-holy-cleanse-study.md)
boards. Each skill then has a row of four beats: the cast, the worn look or
the target, the beat where the skill does its work, and the end or the case
that tells the skill apart. Row 13 puts the kit on the three palest shipped
floors and the Training Ground grass, row 14 proves the brow marks against the
shawl's point, the lamp and the guard, the three Holy heals on one chest and a
4v4 at game zoom, and row 15 is the cases: a body in trouble at 2.4x, the
favor on reduced motion, the land with no caster in view, and the body after
the ends.

![Holy favor study](5273-holy-favor-study.png)

`node scripts/assets/5273-holy-favor-study.mjs` regenerates the board. 1.4 px
per unit, bodies of radius 14 (`ACTOR_RADIUS`), Monk left in the friend blue
ring, the ally beside it in the same ring, a foe in the enemy red ring. The
renderer's bands are drawn in: brass ring at r+2.5..r+4, health bar at
r+8..r+12, cast bar at r+15..r+19, the renderer's violet hex arc over the bar
on a hexed body. Every worn mark stays inside r+6. The shapes are in
`holy-favor-vocab.mjs` on top of `holy-cleanse-vocab.mjs` (and under it the
bond, guard, worn, healing and status boards) and beside `holy-party-vocab.mjs`
(the spill, the rain source, the vigil and the rise), so every Monk board draws
the same light. Numbers are the catalog's at rank 12 (`catalog/monk.ts`,
`statuses/monk.ts`); the favor is `divineFavorHeal(12)` = 38
(`primary-attributes.ts`).

## Family language, continued

Divine Favor is devotion, worn in the mind, so **every mark of it sits at the
brow**: the top of the body inside the rim, at (0, −0.64 r). It is the one
place on the body no other Holy mark uses. The lamps keep the heart side, the
hands and the condition smudges the shoulders, the guards the top rim outside
the skin, the armor band the inside of the rim, the cradle and the keel the
feet, the hand lamps the weapon hand. Spotless Mind's 1 u white point is the
shawl's and goes under a seal. Soft is help, edged is harm, as on every Holy
board: nothing here has an edge.

- **The favor.** Every Monk spell that lands on an ally brings a heal
  of its own after the spell's, 38 at rank 12 before the bearer's healing
  modifiers. It is never a pour: a white-hearted point falls from under r+6,
  over the brass ring, down the centre line onto the brow, about 300 ms in the
  air with a short trail of `#ffd978` motes, and opens a soft flash there,
  0.16 r growing to 0.34 r and gone. The spell's pour stays on the chest,
  so a spell heal is two lights in two places and a signet heal is one. The
  favor has its own number.
- **The seal.** A Divine Favor enchantment worn: a 0.18 r soft gold disc
  (`#ffe9b0`) with a white heart and a `#f0d890` halo, at the brow, nothing
  else. Spell Breaker and the vows of board B wear it plain.
- **The boon.** The seal with two 1.4 u rays down from (±0.13 r, −0.54 r) to
  (±0.4 r, −0.34 r), toward the shoulders: a Monk whose spells carry more. When
  the boon pays, the rays flare out to the hands at ±0.82 r for the beat and
  settle back. Boon Signet, Divine Boon, Healer's Boon and Smiter's Boon all
  wear it; they tell apart by what the beat does and by the renderer's bands,
  not by the mark.
- **The eye.** The seal under a gold lid (`#e8c060`), a 0.22 r arc 1.6 u wide
  from 200° to 340° round it: a watch kept on an ally that pays at its end.
  When the watch ends the lid drops flat over the seal in one stroke and fades
  with the seal over 400 ms. Watchful Healing, Watchful Spirit, Divine
  Intervention and Unyielding Aura wear it.
- **The end bloom.** What a watch or a boon pays is a heal that did not come
  from the sky, so it is the worn board's bloom on the chest with no pour: 4 u
  plus 1 u per 18 health, capped at 14 u, with the settle. Three Holy heals,
  three places: the pour from above is a spell's own heal, the bloom without a
  pour is a boon's or a watch's, the flash at the brow is the favor.
- **The blaze.** Divine Intervention's fatal blow turned: a 0.45 r white flash
  at the brow with six soft rays to 0.63 r, no edge, no ring, no shards. It is
  the only big thing that ever happens at the brow, and it happens once.

## The twelve

**Signet of Devotion** (2 s cast, no energy, 5 s; 100 at 12 on one ally). A
signet's cast is the same gathering glow as a spell's; the difference comes at
the land. Nothing is worn before and nothing after. The land is the healing
board's pour, 9.6 u by the ladder, the bloom, the settle, the pool, and no
drop onto the brow: the favor is a spell's and a signet is not a spell. One
number. The case puts an Orison on the next ally for contrast: the pour at 7
u, then the favor falling onto the brow a beat after with its own number. Two
lights say spell; one light says signet.

**Divine Healing** (1 s, 5 energy, 12 s; 51 at 12 on the Monk and every ally
in earshot). Cast on the Monk's own body: the glow on the raised hand with no
target to lean toward. The reach is earshot, 350 u in game, past any panel;
the study's ring stands at 118 u. The land is the party board's spill, light
running out along the floor from the Monk's feet, each body it crosses
blooming 6.8 u with the settle, no pour anywhere. The favor's drop lands on the
Monk alone: the Monk is the primary target, and the Monk counts as an ally.
The case is the Monk alone in earshot: the spill runs out over empty ground
and only the Monk blooms, with the favor onto the Monk's own brow. Two numbers
on one body, one of them the favor's.

**Heaven's Delight** (1 s, 5 energy, 12 s; 51 at 12 on the Monk and every
ally in earshot). The catalog gives the two the same numbers; the board gives
them two lands. In the last quarter of the cast the party board's rain source
gathers 46 u over the Monk's head and the first thin bands lean toward every
chest in earshot. The land pours from that one point onto everyone, fanned,
each with bloom, settle and pool by the ladder; 51 is the ladder's floor, 7 u.
Four pours at one instant is what no single heal does. The favor's drop lands
on the Monk alone. The case is Divine Healing at the same frame: its light
runs along the floor and blooms without pours; the Delight's falls from one
point and pours. Same numbers, two skies.

**Blessed Light** (elite; 0.75 s, 5 energy, 5 s; 98 at 12 on one ally, one
condition and one hex off). The cast on an ally wearing one condition (the
statuses board's smudge on the left shoulder) and one hex pane in the right
shoulder slot under the violet arc; nothing on the body says which will go,
because any will. The land is everything at once: the pour at 9.5 u, the
cleanse board's wipe lifting the smudge to grey motes under the palm's stroke,
the hex pane lifting off ungilded, the violet arc still over the bar this
frame, and the favor's drop onto the brow. Two numbers. After, the body is
plain and nothing is worn; the sigil stays on the Monk. An elite Orison that
also cleans.

**Boon Signet** (elite; 1 s, no energy, 6 s; 68 at 12 on one ally, then 84 on
the next other ally the Monk's Healing or Protection spell lands on). The
land is a signet's: the pour at 7 u and no favor. On the Monk the boon lights
at the brow. It has no clock; it waits. The beat is an Orison on a second
ally: the spell's pour at 7 u, the boon's 84 as a bloom on the same chest, 8.7
u, no second pour, and the favor's drop after. The rays flare out to the hands
and the boon goes with the cast. Three numbers, three lights. The case: a
spell on the Monk's own body does not spend it. Orison on the Monk pours, the
favor lands on the Monk's brow, and the boon stays lit and unflared beside it.
Only a spell on another ally pays it out.

**Divine Boon** (0.25 s, 5 energy, 10 s; maintained, 51 at 12 on the ally of
every Protection or Divine Favor spell, 1 energy each). A flick of a cast on
the Monk's own body. Worn: the boon at the brow, with the renderer's upkeep
mote at the upper left and the banked hand in the weapon-hand place, as every
maintained enchantment on the bond board. The beat is a Protection or Divine
Favor spell on an ally, here Spell Breaker from board B: the ally's own light
is the seal; the boon's 51 opens as a bloom on the chest, 6.8 u, no pour, with
the favor's drop, and the rays flare to the hands. The Monk's one energy is
the client's number, nothing on the body. The end, dropped or the energy gone
(`upkeep-lost`): the seal dims and the rays thin over 400 ms, four motes
leaving upward inside r+6, the upkeep mote and the banked hand gone with it.
The ally's seal is its own and stays.

**Healer's Boon** (elite; 0.25 s, 5 energy, 10 s; 46 s at 12: Healing Prayers
spells in half the time and half again as big). The same flick of a cast as
Divine Boon's; the sigil is the one difference before the land. Worn: the same
boon, not maintained, no upkeep mote and no banked hand, the sigil round the
Monk. The beat: an Orison, 70 made 105 by the boon, the pour 10 u wide by the
ladder instead of 7, landed in half the cast, the bar running twice as fast.
The favor's drop is 38 still: the half again is the spell's and not the
favor's (`sparesDivineFavor`). The rays flare on every Healing spell. The case
puts Orison plain on one ally and under the boon on the next: the ladder does
the telling, a bigger heal is a wider light at any zoom, and nothing else
about the two lands differs.

**Smiter's Boon** (0.25 s, 25 energy, 90 s; 4 s at any rank: the favor
doubled for Smiting Prayers spells). The board's heaviest cost, for four
seconds, with the same flick of a cast. Worn: the boon at the brow for 4 s,
not maintained. The beat is a Smiting spell on an ally, Strength of Honor:
the statuses board's honor on the hand, the brass ring, and the favor doubled,
two drops side by side onto the brow, 76 at 12, one number. The boon's only
work is the favor's size. The case is a smite on a foe, the Smiting board's 6
u ray onto the feet: the favor is for allies, the boon does not flare and no
drop falls. A Monk who smites foes bought four seconds of nothing.

**Watchful Healing** (1 s, 5 energy, 10 s; 10 s of +3.4 regeneration at 12,
102 at 12 if it ends early). Nothing lands on the chest at the cast: this spell
heals later, or never. Worn: the eye at the brow with the lid open, the worn
board's breath for the regeneration, half the pips in motes and two parked
along the skin, the brass ring. The beat is an early end, by a strip or a
replacement (`status-removed`, not expired): the lid drops flat and the end
bloom opens on the chest, 9.7 u with the settle. The watch paid because it was
cut short. The case is the 10 s running out (`status-expired`): the lid closes
on nothing, no bloom, no number, the breath stops. A watch is a promise about
its end.

**Watchful Spirit** (1 s, 15 energy, 5 s; maintained, +2 regeneration, 150
at 12 at any end). The costliest watch, because it is kept. Worn: the eye,
one parked mote for the regeneration, the upkeep mote at the ally's upper left
and the Monk's banked hand. The beat is any end at all, dropped, stripped or
the energy gone: the lid drops and the end bloom opens, 12.3 u, the board's
biggest end. A watch that always pays, which is how it differs from Watchful
Healing's. The case is two watches kept: two eyes, two upkeep motes, two in
the Monk's hand. When the Monk's energy fails both close in one frame, two
blooms at once, and the Monk's hand opens.

**Divine Intervention** (0.25 s, 5 energy, 30 s; 10 s: the one blow that
would kill is turned, 197 at 12). A flick of a cast toward the ally; nothing
shows what it is for until the blow. Worn: the eye alone, no breath, no
upkeep. Blows that leave the ally alive pass through it untouched, no flare,
no number of its own. The beat is a blow that would kill. It is dropped whole,
no damage and no number for it; the eye blazes at the brow and the end bloom
opens at the ladder's top, capped at 14 u; the eye is spent with it
(`status-expired`). The case is 10 s passing with no fatal blow: the lid
closes on nothing. Only the killing blow is turned; a hundred that leave one
health are not.

**Unyielding Aura** (elite; 3 s, 5 energy, 15 s; maintained: a dead ally
rises at full health and energy, and dies when it ends). The cast is the party
board's vigil from the Monk's palm over the corpse, motes falling on the fallen
and the pool gathering for the whole cast; under rank 5 it fails half the time
and the vigil just stops. The rise is the party board's land, the 14 u soft
column standing on the corpse, the body upright inside it with its bar full:
100% health and 100% energy, the only rise on any Holy board that is whole.
Worn: the eye on the risen, maintained, the upkeep mote and the banked hand.
This eye is the aura: while it is kept the body stands. The end, dropped,
stripped or the energy gone: the lid closes and the body falls where it
stands, a death with no death penalty and a corpse already spent
(`exploitsCorpseOnDeath`). The one watch whose close is a death; nothing
heals, nothing blooms, and the lid is the last to go.

## Apart from each other

Row 14 at 1.9x. The stacks: Spotless Mind's shawl with its 1 u white point at
the brow under a watch's eye, the seal covering the point while the shawl still
tells Spotless and the eye tells the watch; a heart-side lamp beside a seal,
two places; a 50% guard on the top rim over an eye, the lid 2 u inside the
skin and the guard 1 u outside it. The two drops at 2.4x: the bond board's
held drop, a point in a gold halo at the end of a Reversal's hook curled
in from the top rim, sits still; the favor's falling point, white heart and
mote trail, is on its way down the centre line to the brow. One is worn, the
other is 300 ms in the air. The three Holy heals, 100 each, on three chests:
the pour from the sky, 9.6 u wide, a spell's own; the bloom with no pour,
9.6 u across, a boon's or a watch's; the favor's flash at the brow, the
heal of its own every Monk spell brings. The 4v4 at game zoom: the Monk's
boon flaring as a spell lands, an ally under the favor's flash, one sealed
with a parked mote, one closing a watch with the big bloom, a foe under a 6
u smite ray. At r 14 px the seal is a 2.5 px dot and the lid a 1.6 px arc:
the brow reads as lit or not, and the bloom and the breath carry the rest.

Row 15 at 2.4x, a body in trouble, all at once: hexed, two conditions on the
left shoulder, a half guard on the top rim, a part-filled lamp at the heart
side, the eye at the brow with its breath, and the favor landing. Every Holy
mark has its own place and none sits on another; the brow was the last place
free, and this board takes it. The lamp at a full fill is a 0.22 r white disc
at (−0.5 r, −0.5 r) and leans on the first smudge slot at (−0.55 r, −0.75 r),
which is the worn board's and the cleanse board's business, not this one's.

## Floors

Row 13: the Monk's boon paying, an eye with the favor landing, a seal with a
breath and a watch closing, on the heavenly ground, snow, wet sand and the
Training Ground grass. The heavenly ground is the hard case: every mark here
sits on the dark body, not the floor, so the brow marks carry; the blooms and
the favor's flash are the ones to check, and their white hearts do it, and
the lid's deeper gold separates from the body's rim. On snow the seal, boon
and eye are read against the body and do not change; the end bloom's light
edge is nearest the floor's value and the white heart carries it. On wet sand
the floor is nearly the light's hue; the favor's falling point over the ring
is the one mark that crosses the floor, and its white heart is why it has one.
On the grass everything carries; the one thing to check is the lid against the
brass ring when a body is enchanted, 2 u of skin between them at 1.4x, 1.4 px
at game zoom.

## Reduced motion

Still frames. The favor has no falling point: the flash stands at the brow at
its fullest while the pour stands at full, one frame. The boon's rays stand
out at full without the flare's travel. A watch closes in one step, lid flat
and the end bloom at full, no 400 ms fade. The blaze stands for its frame with
the bloom. The rise is the corpse gone and the body standing in the column.
Nothing moves, everything is said.

## For the renderer

- **The favor is its own `heal` event in the same message.**
  `resolveSkillEffects`
  (`skills/effects.ts`) applies `divineFavorBonusHeal` (`primary-attributes.ts`)
  to `targets[0]` only, after the spell's own effects, through `applyHeal`. The
  gate is `skill.profession === "monk"`, `isSpell(skill.type)` and an ally
  target; the Monk's own body counts. A secondary profession's spell cast by a
  Monk brings none, and signets are not spells (`skills/types.ts`), so Signet
  of Devotion and Boon Signet bring none. The `heal` event carries no
  `skillId`, only `targetId` and `amount`, so the client's impact join
  (`combat-feedback.ts`) counts: the favor is the heal on `targets[0]` after
  the spell's own heal(s) on it, as many as the catalog lists for that skill;
  with none of its own (Smiter's Boon, Watchful Spirit, Divine Intervention, a
  boon cast on an ally) the one heal on the primary _is_ the favor. The pour,
  where there is one, is the spell's by the healing ladder; the favor is the
  drop and the flash with its own number. That number is 38 at rank 12 as the
  base: `applyHeal` multiplies it by `healingMultiplierOf(target)` (a Deep
  Wound or a healing debuff on the bearer shrinks it) and clamps it to the
  missing health. **A favor that finds nothing to heal sends no event**:
  `applyHeal` drops a heal whose applied amount is 0, so a spell that tops the
  target off, or lands on a body already full, draws no drop and no number.
  The renderer must not invent one. On a party heal only the primary target,
  the Monk, gets it.
- **Smiter's Boon doubles the amount, not the count.** `smiters-boon`
  (`statuses/monk.ts`) sets `divineFavorDoubledFor: "monk.smiting-prayers"`;
  `favorDoubledFor` in `effects.ts` applies it. The favor heal is still one
  event with one number, so the two drops are the client's join: a favor heal
  from a caster who wears `smiters-boon` in the client's status view, which
  the worn boon is already drawn from.
- **Healer's Boon spares the favor.** `healMultiplier: 1.5` with
  `sparesDivineFavor: true`: the spell's heal grows, the favor does not. The
  pour widens by the ladder on its own.
- **The boons pay with trigger heals under their own skillId.** Boon Signet's
  trigger (`targets: "other-ally"`, `atTwelve: 84`, `skillId: "monk.boon-signet"`)
  and Divine Boon's (`atTwelve: 51`, with an `energy-loss` of 1 on the Monk)
  heal the spell's target. The bloom with no pour is drawn on that heal, and
  the boon's flare on the Monk is the client's join: a trigger heal under a
  boon's skillId whose caster wears the boon flares it. Boon Signet's boon
  ends in the same tick (`status-removed` on the Monk).
- **A watch pays at its end, and the end has three names.** Watchful Healing's
  trigger is `on: "ends-early"`, true when the status change is not
  `expired` (`skills/triggers.ts`); Watchful Spirit's is `on: "ends"`. The
  client sees `status-removed` (a strip, a replacement, a drop) or
  `status-expired` (the clock), and for a maintained enchantment the Monk
  cannot pay, `upkeep-lost` with the `statusId`, one per dropped status,
  newest first (`match/simulation.ts`), which `combat-feedback.ts` does not
  handle yet. All three close the lid; the end bloom is the trigger heal that
  follows under the watch's skillId, and its absence on `status-expired` is
  Watchful Healing's whole tell. Nothing but the bloom is drawn on
  `upkeep-lost` beyond what `status-removed` would draw.
- **Divine Intervention's blow never arrives.** `negateFatal` in `effects.ts`
  drops the damage whole: no `damage` event, no float. It ends the status and
  pushes `status-expired`, then the trigger heal, 197.2 at 12, under
  `monk.divine-intervention`. The blaze is drawn on a `status-expired` for
  `divine-intervention` that arrives in the same message as a heal under that
  skillId; a `status-expired` alone is the lid closing on nothing.
- **Unyielding Aura's end is a death.** `killsBearerOnEnd`,
  `exploitsCorpseOnDeath` and `noDeathPenalty` on the status; `#dieWithStatus`
  in the simulation emits `death`. The lid closes and the renderer's own death
  follows; the corpse is marked exploited, so no rise can use it. Nothing
  heals.
- **Divine Healing and Heaven's Delight are the same on the wire.** Both are
  `target: "self"` with `radius: AREA_EARSHOT` and 51 at 12; the catalog does
  not separate them. The spill and the rain are the art's choice by skillId,
  as the party board's.
- **Sizes.** Seal 0.18 r at (0, −0.64 r); lid 0.22 r round it, 1.6 u, 200° to
  340°; boon rays from (±0.13 r, −0.54 r) to (±0.4 r, −0.34 r), 1.4 u, flared
  to ±0.82 r; the favor from r+5.5 u onto the brow, 300 ms, flash 0.16 r to
  0.34 r; blaze 0.45 r with six rays to 0.63 r; end bloom 4 u + 1 u per 18
  health, capped at 14 u; pours by the healing board's ladder, 7 u at 70 to 14
  u at 150. Palette: core `#fffaf0` (hearts, the favor's point, the blaze),
  light `#ffe9b0` (seal, rays, flash), gold `#e8c060` (the lid), glow
  `#f0d890` (the seal's halo), mote `#ffd978` (the favor's trail), no edge
  anywhere.

## Out of scope

Board B (the vows and the strips), the renderer's enchantment ring and upkeep
mote themselves, the healing ladder's numbers, the party board's spill and
rain, the death animation, mechanics.
