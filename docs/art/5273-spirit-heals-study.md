# Restoration, the heals: signature study (Ritualist slice, board E)

The fifth Ritualist slice of the signature visuals epic (#5273), board
E of the ten the Ritualist plan cuts: the eight hand heals of
Restoration Magic left after boards C and D, and the two Ritualist
skills with no attribute. Mend Body and Soul, Spirit Light, Wielder's
Boon, Mending Grip, Flesh of My Flesh, Spirit Transfer, Soothing
Memories and Ghostmirror Light heal (or raise) an ally from the
Ritualist's own hand; Draw Spirit moves an allied spirit to the
caster's side; Cautery Signet burns the party's conditions off at the
caster's own cost. With boards C (12) and D (12) these are the 32
Restoration Magic skills in the catalog. The board sets the
**hand-heal language**: the hand cast with no urn (board D's cast fills
the off hand and shuts a lid), the spout from the reaching hand to the
ground as the tell against board C's thread from a spirit's feet and
board D's settle from nowhere, the run low along the floor to the ally,
and board C's mend unchanged as the climb. Round it, one helper each,
lit only when the message names it.

Board E on one sheet: `scripts/assets/5273-spirit-heals-study.mjs` draws
`5273-spirit-heals-study.png` (1076 by 6678, 2.91 MiB) with the kit in
`scripts/assets/spirit-heal-vocab.mjs`, which imports board D's
`spirit-ash-vocab.mjs` (and through it board C's
`spirit-mend-vocab.mjs`, board B's `spirit-weapon-vocab.mjs` and board
A's `spirit-study-vocab.mjs`: the `SPIRIT` palette, `flake`, `ashDrift`,
`ashGather`, the spirits, `handOf` and `hand`, `mend`, `cleanse`,
`stealBack`, `take`, `settle`, `heldAshes`, `condense`, `pactRaise`) and
adds on top: `BAR`, `CAST_CORE`, `BOON_RISE`, `footOf`, `castHand`,
`boonHand`, `spout`, `handCast`, `handRun`, `price`, `boonLight`,
`gripCleanse`, `mirrorRun`, `drain`, `standUp`, `sear` and `necroHeal`.
The one change to an earlier kit is additive: board C's `mendThread`
takes `fromOut` (where the trail starts) and `climb` (false leaves the
mend off), and the hand run, the mirror and the drain are drawn with it,
not beside it. Nothing recolours a board A to D look. Rows 0 to 10 are
the family and the ten skills at 1.4 px per unit, four beats each (the
cast; the land and the run; the climb and the payoff; the helper lit, or
not); row 11 is the floors, rows 12 and 13 the reads-apart rows, row 14
the full-Health row, row 15 the stack and row 16 the reduced-motion
stills. Numbers are the catalog's at rank 12
(`packages/game-core/src/skills/catalog/ritualist.ts`,
`statuses/ritualist.ts`), checked on `origin/main`.

![Spirit heals study](5273-spirit-heals-study.png)

## Family language

Board A: Spirit is binding, a dead thing pinned to the ground by iron.
Board B: its power laid on a living body by a chain to the hand, and
an urn in the off hand. Board C: the dead thing mends, and the mend
climbs. Board D: the ashes are carried and spent. Board E adds one
idea: **the Ritualist's own heal is board C's mend sent from the hand.**

**The cast** (`handCast`): ash rises from the ground into the reaching
hand, in a half ring under it, and a core point forms in the palm. No
urn condenses and no lid shuts; the hand stays a hand. The reaching
hand is `castHand`, board A's `handOf` held no higher than 18 u over
the body centre, so the 3.2 u core point stays 0.8 u under the bar
line at r+8 whichever way the caster faces.

**The spout** (`spout`): on the land the ash spills off the hand in a
pale fall to the ground at the caster's foot, 1.1 radii out toward the
ally, and stays for the whole run. It is the one mark that says this
heal came from a hand and not from a spirit's feet (board C) or from
nowhere (board D).

**The run** (`handRun`, on board C's `mendThread`): board C's trail
started at the caster's foot instead of a spirit's. A dark line 1.6 u
wide along the floor from the caster's foot to the ally's, flakes on it,
the core head at the front where it has arrived. Both ends are one
message's: the caster's hand by `casterBounds`, the ally the heal hit.

**The climb**: board C's `mend` unchanged. Ash gathers inward at the
ally's feet and a core thread climbs the hem to the chest, where it
settles and three flakes fall. The Monk's heal falls from above; the
Ritualist's rises off the ground, the family's direction.

**The helpers, lit only when the message names them.** The price
(`price`, a `sacrifice`): board D's take read at the caster's hem, the
ground darkened in an 18 by 6 u ring, three flakes leaning into the run.
The boon light (`boonLight`, two heals on one hit): the climb forks from
the chest to the weapon hand and the core lights on the cuff. The grip
cleanse (`gripCleanse`, a removal on a bearer): one condition drops off
the weapon hand as two falling flakes, where board C's cleanse lifts two
off the shoulders. The mirror (`mirrorRun`, a second heal hit on the
caster): a second run back along the ground, 3 u beside the first, and
the mend climbs the caster. The drain (`drain`, a health-loss on a
spirit): the take at the spirit's feet, the run from there to the ally,
the climb, no spout. The arrival (`standUp`, a moved spirit as a hit;
board A's `arrive` condenses one from above): the spirit stands up out
of ash gathering at its new spot, no stake and nothing from the air. The
sear (`sear`, `burned` on the caster's hit): dark flakes close in on the
chest in a ring 9 u wide closing to 2.5 and char there.

**Scale.** Bodies 14 u. The spout 17.34 u hand to foot facing right,
the trail 1.6 u wide, the climb hem to chest, the price's ring 18 by
6 u, the boon's fork 26.18 u, the lid light 4 u, the grip's drop and
the cleanse two flakes of 1.4 u each. Nothing of the kit reaches r+8:
the worst margin is the cast point's, 0.8 u (§ Reads apart).

**Colour.** The `SPIRIT` palette as shipped: ash `#8a9088` on flakes,
trails and the spout's fall; ash dark `#4c524d` on the trail, the
price's ring and the sear's char; ash pale `#c9cfc4` on the spout's
line and the dark-floor rims; green `#76c96f` and the core `#eaffe4`,
the renderer's, on the cast's point, the trail's head, the climb and
the boon's fork. No new hue: violet and gold are only read apart from.

## The ten

Numbers at rank 12. Every heal is type `spell`, target `single-ally`,
except where the row says: Flesh of My Flesh takes a dead ally,
Ghostmirror Light another ally, Draw Spirit an allied spirit, Cautery
Signet the caster.

| Row | Skill                            | Cost, cast, recharge | The run                                                   | The helper lit, or not                                                         |
| --- | -------------------------------- | -------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------ |
| 1   | Mend Body and Soul               | 5, 0.75 s, 3 s       | the hand run; heal 96                                     | board C's cleanse on the ally per `removed`; the counted spirits are never lit |
| 2   | Spirit Light                     | 5, 1 s, 4 s          | the hand run; heal 156                                    | the price at the caster's hem when `casterPaid`; with a spirit near, nothing   |
| 3   | Wielder's Boon                   | 5, 0.25 s, 4 s       | the hand run; heal 51, and 63 more on a bearer            | the boon light at the weapon hand on `healed` 2; capped away, the plain climb  |
| 4   | Mending Grip                     | 5, 1 s, 4 s          | the hand run; heal 78                                     | the grip cleanse off the weapon hand on `removed`; no weapon spell, nothing    |
| 5   | Flesh of My Flesh                | 5, 4 s, 6 s          | the hand run to a corpse, with the price; the ally stands | the price always (half the caster's current Health); the raise in the climb    |
| 6   | Spirit Transfer                  | 10, 0.25 s, 5 s      | the drain: spirit to ally, no spout; heal 205             | the take at the spirit's feet (it loses 41); no spirit near, nothing at all    |
| 7   | Soothing Memories                | 5, 0.75 s, 4 s       | the hand run; heal 82                                     | board D's lid lit with a flake off the held urn on `energy` (+3); else nothing |
| 8   | Ghostmirror Light                | 5, 1 s, 3 s          | the hand run to another ally; heal 75                     | the mirror back to the caster on a caster `healed` hit (75); else nothing      |
| 9   | Draw Spirit (no attribute)       | 5, 0.25 s, 5 s       | none: the spirit snaps beside the caster                  | the arrival where it stands now, with `emptyTarget`; nothing at the old spot   |
| 10  | Cautery Signet (elite, no attr.) | signet, 2 s, 15 s    | none: board C's cleanse at every cleared body, any range  | the sear at the caster's chest on `burned`; nothing removed, nothing plays     |

Row by row:

- **Mend Body and Soul** (row 1): the cast (5 energy, 0.75 s, 3 s
  recharge): ash rises into the reaching hand and the core point forms
  in the palm, the cast hook on the caster's cast message, nothing on
  the ally yet. The land: the spout, the run along the floor with the
  trail's head at the front; one impact hook on the cast message with
  `casterBounds` (the hand) and the ally as the heal hit (`healed` 1);
  the float is the renderer's. The climb: the mend settles at the chest;
  two spirits stand in earshot of the ally, so the sim takes two
  conditions off it, but which spirits counted is not on the wire and a
  client earshot check is the sim's logic copied: the spirits are never
  lit. The payoff: a condition off is a `status-removed` on the ally,
  counted on its heal hit (`removed` above 0), and board C's cleanse
  plays there, two flakes off the shoulders. Ally at full Health with a
  condition: only removals, so the art sets `removalHits` and the
  cleanse plays on that hit. No spirit near: the heal alone. At full
  Health with a condition: the removal hit alone (`removed` 1,
  `healed` 0), the trail and the cleanse, no climb (§ At full Health).
- **Spirit Light** (row 2): the cast (5 energy, 1 s, 4 s recharge), no
  spirit in earshot of the caster. The land with the price: a
  `sacrifice` on the caster puts `casterPaid` above 0 and the price
  plays at the caster with `casterBounds`, board D's take read at the
  hem, three flakes leaning into the run, never sized by the amount; the
  spout and the price share the caster's frame. The climb: the mend at
  the ally, the price scattered behind. This is the board's one real
  spirit read: `casterPaid` is 0 exactly when a spirit of any team stood
  in earshot of the caster, so the price's absence says a spirit helped,
  without lighting one. Ally at full Health: no heal hit, and
  `playsAtCaster` ignores `casterPaid`, so without `emptyTarget` nothing
  plays, the price included; the art sets it, and the price and the run
  play without the climb (§ At full Health). The payoff with a spirit
  near: no sacrifice, no price, the heal alone, the spirit not lit. At
  game zoom the two cases are told by the take's 18 u ring at the
  caster, the strongest mark the board adds.
- **Wielder's Boon** (row 3): the cast (5 energy, 0.25 s, 4 s recharge).
  The land as every heal's; the bearer's cuff is board B's `onBody`,
  worn already. The boon: two heal events on one hit (`healed` 2) and
  the climb forks, a core thread from the chest to the weapon hand, the
  core lit on the cuff, three flakes rising off it. The fork is 26 u
  long and reads at game zoom; the lit cuff is the close read, and
  nothing of it sits over the chest. The cap: the first heal fills the
  bar and the second is capped to nothing, so `healed` is 1 and the boon
  reads as a plain heal. Accepted (recommended): a web-only
  wears-a-weapon-spell flag on `ImpactHit` would be the developer's and
  would light a boon that healed nothing. At full Health: no hit;
  `emptyTarget` names the ally, the trail runs and stops, no climb, no
  fork (§ At full Health).
- **Mending Grip** (row 4): the cast (5 energy, 1 s, 4 s recharge), the
  ally a bearer with a condition. The land as every heal's. The grip:
  `removed` above 0 on the hit and the condition leaves off the weapon
  hand, not the shoulders: two flakes fall outward and down from the
  cuff and a dark point on the hand fades. Board C's cleanse lifts off
  the shoulders (row 1); Mending Grip drops off the hand. Full Health
  with a condition: `removalHits`, the drop alone. No weapon spell, or
  one with no condition to take: `removed` 0 and the plain climb; a
  bearer with no condition looks the same as anyone else, and that is
  right, nothing happened beyond the heal. The "wears a weapon spell"
  read has no event; the cuff on the body is the player's tell. At full
  Health: the removal hit if the cuff had a condition to lose (the
  trail, the drop, no climb), else `emptyTarget` and the trail alone.
- **Flesh of My Flesh** (row 5): the cast (5 energy, 4 s, 6 s recharge),
  the hand reaching for the corpse; the long bar is the tell while it
  casts. The price: the sacrifice (`casterPaid`) plays at the caster's
  hem with `casterBounds`, the take's ring and the flakes leaning into
  the run, and the spout leaves the hand as for any heal. Price and
  raise are one message: no join. While the caster is invulnerable there
  is no sacrifice and the raise plays alone. The run goes to the corpse
  at spell range (the raise is a hit past bounds: `hitBounds`); the
  raise is the hand heal sent to a corpse, the same spout, the same
  trail, where the pact's, Lively's and the Monk's raises come from a
  chain, an urn and the sky (row 12). The raise: a `resurrected` makes a
  `raised` hit on the ally where its corpse lay (at corpse, nothing
  teleports), and the body stands up inside the climb as the mend
  settles; the Health it stands with and the 17% Energy are the bars'
  and the pips'. At game zoom this is the one run on the board that ends
  at a dead body.
- **Spirit Transfer** (row 6): the cast (10 energy, 0.25 s, 5 s
  recharge), a spirit in earshot of the caster. The drain: the land
  carries a health-loss on the spirit (`healthLost` 1) and a heal on the
  ally (`targeted`); the spirit is picked as the hit with `healthLost`
  that is not `targeted`, never by `damage`. The take plays at its feet,
  the ash off its hem, the ground darkened. No spout: the caster's hand
  gave nothing here. The run leaves the spirit's feet for the ally's;
  both are hits of one message, so the run may join them (`hitBounds`).
  It is board C's thread turned on a spirit that pays: the mender's
  thread (row 0) has no take at its start. A foe's spirit drained looks
  the same, which is true; a spirit the drain kills gets board A's
  crumble. The climb at the ally, the spirit's bar down 41. No spirit
  near: no events at all, nothing plays. Ally at full Health: the spirit
  still pays and no heal lands; the art sets `emptyTarget`, so the take
  plays at the spirit and the run goes to the named ally without the
  climb (§ At full Health). Apart from board C's steal back (foe to
  bearer) and D's leech (foe to spirit) by its source, a spirit, and its
  end, an ally.
- **Soothing Memories** (row 7): the cast (5 energy, 0.75 s, 4 s
  recharge); the urn in the off hand is board D's held look, the
  ritual's own. The land with the urn held: the run leaves the reaching
  hand as always and the held urn is untouched by the cast and the run;
  the two hands do two things, and that is the row's read, the heal is
  the reaching hand's, the memory the held one's. The urn beat: an
  energy-gain on the caster sets `energy` on the frame, and board D's
  lid lights for the frame with a flake off it, at the caster
  (`casterBounds`). It keys on the event, not on the held status: at
  full Energy the gain sends nothing and nothing plays. Accepted. No
  item held: no `energy`, the plain climb; Soothing Memories is then
  told from Spirit Light only by the price's absence (and that is also
  Spirit Light with a spirit near). At game zoom the lid's light is 4 u,
  a close read only; the float carries it. At full Health: the `energy`
  flag still sets while the caster holds an item, the lid lights, the
  trail runs, no climb; the urn is kept, since the sim drops ashes only
  on an item-spell cast (§ At full Health).
- **Ghostmirror Light** (row 8): the cast (5 energy, 1 s, 3 s recharge);
  the target is another ally, never the caster itself. The land as every
  heal's. The mirror: when a spirit stood in earshot of the caster and
  the caster was hurt, the message carries a second heal hit, on the
  caster. A second run leaves the ally's feet beside the first, back
  along the ground to the caster, and the mend climbs the caster: two
  bodies, one message, the join is allowed, and the spirit is not lit.
  No spirit near, or a spirit near and the caster at full Health: one
  hit, the plain climb. Accepted: the mirror is the caster's heal, not
  the spirit's presence. At game zoom the return trail is the longest
  mark on the board and reads across the arena. The other ally at full
  Health: `emptyTarget` names it, the trail runs there without a climb,
  and the caster's own heal hit carries the mirror (§ At full Health).
- **Draw Spirit** (row 9, no attribute): the cast (5 energy, 0.25 s, 5 s
  recharge), the reaching hand at the far spirit. The `skill-used`
  targets the spirit, so `onCaster` is false; the cast hook still plays
  at the caster. The snap: the sim moves the spirit beside the caster
  (`stepBeside`) and sends a `teleported`, which the renderer does not
  read; the scene draws the snapshot position straight, so the body
  jumps, and where it came from is not on the frame. Cut (recommended):
  nothing at the old spot, no trail; a web-only moved-from read would be
  the developer's, as `step` was. The arrival: with `emptyTarget` the
  spirit is a hit where it stands now, and it stands up out of ash
  gathering at its feet, short and thin at first. No stake (board A's
  bind drives one in on the cast) and nothing falls from the air
  (Lively's condense): the ground gives it back. The one spirit on the
  board that is lit, because the message names it. Standing: board A's
  spirit as it was, its kind, mark, bar and timer unchanged and running,
  two radii (28 u) beside the caster, where the sim's `#stepBeside` puts
  it (onto the caster with no line of sight to that spot). Cast on a
  spirit already beside the caster: the same snap to the same place and
  the same arrival.
- **Cautery Signet** (row 10, elite, no attribute): the cast (no cost, 2
  s, 15 s recharge): a signet, so no Energy; the hand still gathers, the
  family's cast. The `skill-used` targets the caster (`onCaster` true),
  which matters at the end: with no hits, `playsAtCaster` plays the
  impact on the caster alone. The cleanse: every `status-removed` is a
  hit only with `removalHits`, and at any range (`hitBounds`); board C's
  cleanse plays at each body that lost something, two flakes off the
  shoulders, and no thread goes to the far party members, the signet
  reaches them as Kaolai's drop does, by message, not by ash. The sear:
  the caster's hit carries `burned`, and the conditions it took off the
  party close in on its chest as dark flakes and char there, a dark
  smudge growing under them. Never sized by `burnSeconds`; the flames
  themselves are the renderer's Burning, and it is apart from a Fire
  Magic burn (orange, flame) by being ash gone black. Nothing to remove,
  on anyone: no `status-removed`, no Burning (the sim sends none at
  zero), no hits, and `playsAtCaster` offers the caster alone. Decided:
  nothing plays; the cast already showed the gather, a dry spark would
  say something happened when nothing did, and the signet's recharge is
  the player's cost of a miss.

## Reads apart

**Three sources, one climb** (row 0, panel 3): board E's hand run, the
spout off the caster and the trail from its foot; board C's thread,
from a mender's feet, no spout, the spirit the source; board D's
settle, no trail at all, the ash piles at the feet and one stub stands.
At game zoom the three are told by where the ash starts, never by hue.

**The r+8 check** (row 0, panel 0, and the script's measure): the
kit's rising marks (the cast's core point on the clamped hand, the
boon light's flakes on the clamped weapon hand, the sear's first ring)
are measured against the bar line over eight facings at 1 px per unit,
board C's mend at its last frame beside them for the record, and a
crossing by a mark of this board fails the render. The script prints
`r+8: worst cast point 0.8 u under at 225 deg; unclamped hand would be
10.2 u over at 270 deg; board C's mend crown 0.2 u over at its last
frame`. The clamps act at the three upward facings (the raw hand would
cross by 6.69 u at 225 and 315 degrees); the mend's crown is board
C's, a finding for #5570 (§ For the renderer).

**The eight heals at game zoom** (row 12, panel 0, at 1 px per unit):
the eight are one heal: spout (17.34 u), trail, climb. Tells that
read: the price's ring at the caster (18 u: Spirit Light, Flesh of My
Flesh), a run from a spirit (Spirit Transfer) or to a corpse (Flesh),
the return trail (Ghostmirror), the fork (26.18 u). The drop, the lid
light and the cleanse (1.4 to 4 u) are close reads; Mend Body and
Soul, Mending Grip and Soothing Memories share the look, floats tell.

**Three professions' heals** (row 12, panel 1): the Ritualist's rises
off the ground, the spout, the trail, the climb from the hem, grey ash
and a green core; the Necromancer's goes through the air, violet,
caster's hand to the ally's chest in an arc (the Blood boards'); the
Monk's falls from above, gold, no ground at all (#5371, #5383).
Direction and ground tell them apart before hue does.

**Four raises** (row 12, panel 2): Lively's condense, the urn tipped
where it fell and its ash fanning to the dead, who stands out of ash
gathering on the spot, no caster mark; the pact's, a chain out of the
ground beside the ally, the link locked at the chest; the Monk's, gold
from above; Flesh of My Flesh, the hand run to a corpse with the price
at the caster's hem, the one raise that visibly costs the caster.

**Five drains** (row 12, panel 3, source above, taker below): board C's
steal back, foe to bearer along the ground; board D's bite, the barb lit
over the attacker's weapon hand and flakes off it to the holder; board
D's leech, foe to the spirit that shot it, the hook lit at its hand;
board E's drain, the take at a spirit's feet, the run to an ally, the
climb; the Necromancer's steal, through the air, violet, foe to caster.
Spirit Transfer is the one whose source is a spirit and whose end is a
heal.

**Three cleanses** (row 13, panel 0): board C's cleanse, two flakes off
the shoulders wherever a removal hit lands (Mend Body and Soul,
Cautery's party); the grip cleanse, one flake off the weapon hand where
the cuff sits (Mending Grip); the sear, the conditions coming in and
charring at the chest with a smudge under them (Cautery, on the caster).
The seat tells them apart: shoulders, hand, chest.

**Cautery at game zoom** (row 13, panel 1, at 1 px per unit): the one
cleanse with no run. Flakes lift off every cleared body at any range,
nothing joins them, and the char sits on the caster; Mend Body and
Soul's cleanse arrives on the run's heels and reads as the heal's. The
sear's ring is 9 u closing to 2.5; the smudge under it is the lasting
read, the ring the beat.

**Three arrivals** (row 13, panel 2): board A's bind, chains from the
caster's hand, the stake driven, the spirit condensing from above onto
them; Draw Spirit's stand-up, no hand, no stake, nothing from the air,
ash gathering at the new spot and the spirit rising out of it, short and
thin at first; Lively's condense, a player from the air with the tipped
urn beside it. Where it comes from says which: above with chains, below,
above with an urn.

**The arrivals at game zoom** (row 13, panel 3, at 1 px per unit): the
bound and the drawn spirit stand the same once settled (the lower row);
the difference is the second they arrive (the upper row): chains and a
stake under the bound one, bare gathered ash under the drawn one, 28 u
from its caster, two radii, where `#stepBeside` puts it. Lively's is a
player, not a spirit: its body, bar and fade-in are the renderer's, the
urn and the ash board D's.

## At full Health

A heal that finds its ally at full Health applies nothing and sends no
`heal` event (`applyHeal` returns before the push), so the ally is not a
hit unless something else landed on it. Row 14 settles the family's
rule: **the hand gives, the trail runs, and only a body that took
something climbs.** Every hand heal sets `emptyTarget`, so the frame
always names the ally and the spout and the trail run to its feet; the
climb keys on `healed` above 0 and stays off.

**Mend Body and Soul** (row 14, panel 0): an ally at full Health with a
condition and a spirit near. The removal still lands, and with
`removalHits` the ally is a hit (`removed` 1, `healed` 0): the trail
runs, board C's cleanse lifts off the shoulders, nothing climbs.

**Wielder's Boon** (row 14, panel 1): a bearer at full Health. No heal,
no event, no hit; without `emptyTarget` nothing would play and the cast
would look like a misfire. Named, the trail runs to the bearer's feet
and stops: no climb, no fork, the cuff unlit, because the bonus is a
heal and there was none.

**Soothing Memories** (row 14, panel 2): an ally at full Health while
the caster holds Kaolai's urn. The energy gain still fires, `energy` is
set on the frame and the lid lights at the caster by `casterBounds`; the
trail runs, nothing climbs. The urn is kept: the sim drops held ashes
only on an item-spell cast, and Soothing Memories is a spell. At full
Energy nothing lights and the trail runs alone.

**Ghostmirror Light** (row 14, panel 3): the other ally at full Health,
a spirit near, the caster hurt. The ally's hit is missing and
`emptyTarget` names it, so the trail runs there without a climb; the
caster's heal is the message's one real hit, and the mirror turns back
and climbs the caster. Spirit Light and Spirit Transfer at full Health
are rows 2 and 6: the price or the take, then the run without the climb.

## The stack

**Three heals, one ally, one second** (row 15, panel 0): a mender's
thread (board C), board D's settle and the hand run land on one ally
within a second. Each is its own message and art, and they share the
climb: three threads up one torso would tangle, so the mend is drawn
once per hit and the three show as three arrivals at the feet (thread
head, pile, spout run); floats tell the amounts, the art the sources.

**Wielder's Boon on a bearer** (row 15, panel 1): the cuff is board
B's `onBody` and lights on its own wear beats; the boon's fork ends on
the same cuff and lights it again. One light, two reasons, and the
fork tells which. Nothing is moved: the cuff keeps its seat on the
hand, the fork comes to it.

**Soothing Memories with the urn held** (row 15, panel 2): the off
hand keeps Kaolai's urn through the cast and the run, the reaching
hand does the heal. The urn beat (the lid lit, a flake off it) is the
one time the two hands share a frame, and the frame still reads: the
heal is at the ally, the memory at the hip. The held look's seat clamp
(board D) keeps the lid under the bar.

**Cautery while the caster wears a weapon spell** (row 15, panel 3):
the cuff sits on the weapon hand, low; the sear sits at the chest;
board C's cleanse lifts off the shoulders. Three marks on one body, no
two on the same seat. The weapon spell is not a condition and stays;
the cuff is untouched.

## Floors

Row 11, the kit (a hand run with its price, a drain from a spirit, a
sear) on the palest and darkest shipped floors, rimmed on the dark two.

**Heavenly ground `#e8dfc8`:** the ash is darker than the floor, the
spout and the run read as grey on pale stone, and the price's dark
ring is the board's strongest mark here. The sear's smudge reads black
on the pale body. The core stub is the one light thing.

**Wet sand `#878472`:** the risk, as on every Spirit board. The flakes
share the sand's value, so the run is carried by its dark trail and
its count and the spout by its pale line; the price's ring is darker
than the sand and holds. The mend's core and the sear's smudge carry
the climb and the burn.

**Training Ground grass `#353926`:** every flake takes the pale rim,
the spout and the run included, and the climb reads as a bright thread
on the dark body. The price's dark ring is lost in the grass and its
lifted flakes carry it; the sear's smudge is lost too, and the char
flakes are rimmed (the family's rule).

**The hall `#3a3834`:** rimmed ash against near-black reads from
across the arena. The dark trail of the run vanishes and the rimmed
flakes draw the line; the drain's take at the spirit is its flakes
alone. Nothing on the board depends on a dark mark on a dark floor.

## Reduced motion

Row 14: every beat is its last frame; nothing spills, runs or chars.

**The hand run:** the spout laid whole from hand to ground, the trail
whole with its head at the ally's feet, the mend settled at the chest,
drawn once for the art's life, then gone. The flakes do not fall; the
three at the ally's feet are drawn where they land.

**The price:** the take's dark ring at the hem and its flakes drawn
scattered, no lift. Beside the laid run it still says the heal cost
something, which is the read; Spirit Light with a spirit near shows
the same still without the ring.

**Draw Spirit:** the spirit standing beside the caster at full height
with the gather drawn settled at its feet, for the art's life. It
never rises; it is there, and the snap is the sim's and happens either
way.

**Cautery:** the cleanse's two flakes drawn lifted at each cleared
body, the sear's smudge and char drawn closed at the chest. The
Burning status over it is the renderer's own reduced-motion rule;
nothing removed means nothing, as in motion.

## For the renderer

Checked against `origin/main` game-core,
`packages/game-session/src/wire.ts` (which carries `heal`, `sacrifice`,
`health-loss`, `energy-gain` and `teleported`) and, in
`apps/web/src/render/`, `combat-feedback.ts`, `skill-signatures.ts` and
`arena-scene.ts` (hooks `cast`, `impact`, `onBody`). Every helper keys
on a frame field, never on time or on an amount, and the study adds no
wire field.

**The cast** is the `cast` hook on the heal's cast message: `handCast`
at the caster, the hand clamped as the kit's `castHand`. The
`skill-used` on the message carries `onCaster`: false for the eight
heals and Draw Spirit (the target is the ally or the spirit), true for
Cautery Signet, the one case where `playsAtCaster` would offer the
caster to an impact with no hits; the cast art plays at the caster
regardless.

**The run is `impact` art on one message:** the heal hit on the ally
(`healed`) is the end of the trail and the start of the climb, and the
caster's hand is found by `casterBounds` (#5403), which resolves the
caster even at full Health. Both ends are the one message's, so the
spout, the trail and the climb are one join the wire allows; the
ally's `hitBounds` places the climb, at spell range too (Flesh of My
Flesh's corpse, Cautery's party).

**The helpers, by hit field:** the price keys on the `sacrifice` event,
`casterPaid` above 0 on the frame, drawn at the caster by `casterBounds`
(Spirit Light, Flesh of My Flesh); the boon light on `healed` 2 on the
ally's hit (Wielder's Boon); the grip cleanse and board C's cleanse on
`removed` above 0, a hit only with `removalHits` set on the art, so Mend
Body and Soul, Mending Grip and Cautery Signet set it; the lid light on
the strike's `energy` flag, one per message and not a hit, drawn at the
caster by `casterBounds` (Soothing Memories); the mirror on a second
`healed` hit whose body is the caster (Ghostmirror Light); the raise on
the `raised` hit where the corpse lay (Flesh of My Flesh); the sear on
`burned` on the caster's own hit (Cautery Signet). Nothing reads an
amount: not the 17%, not the 41, not `burnSeconds`.

**The drain's two hits:** Spirit Transfer's message carries a
health-loss on the spirit and a heal on the ally. The spirit is the
hit with `healthLost` that is not `targeted`; the art never reads
`damage` for it. A spirit is a creature and creature hits resolve like
actors', so the take and the run's start land at its body with no new
path. With the ally at full Health the heal hit is missing, the take
plays alone and the run is cut.

**Empty targets:** Spirit Light at full Health has a `sacrifice` and no
heal hit, and `playsAtCaster` does not look at `casterPaid`, so without
`emptyTarget` nothing plays, the price included. The art sets
`emptyTarget` on every hand heal, so the frame always names the ally:
the trail runs to it, and the climb keys on `healed` above 0 (§ At full
Health). Draw Spirit has no heal and no damage: `emptyTarget` makes the
spirit the hit where it stands now, and the arrival plays there.

**Teleports snap.** The sim moves the body (`#stepBeside`, two radii
out) and the renderer (`liftActors` in `arena-scene.ts`) does not read
the `teleported` message, so Draw Spirit's old spot shows nothing and
the body is drawn at its new position. The board cuts any trail; a
web-only moved-from read is the developer's.

**Cut, with no event behind them:** Mend Body and Soul's counted
spirits, Spirit Light's and Ghostmirror's helping spirit (the price's
absence and the mirror's presence say it), the "wears a weapon spell"
of Wielder's Boon and Mending Grip (the cuff is the tell), Soothing
Memories' held item (the `energy` hit is the beat), Spirit Transfer's
earshot, Draw Spirit's old spot, Cautery's dry cast.

**Soothing Memories keeps its urn.** The sim drops held ashes on a cast
only when the skill is an `item-spell` (`simulation.ts`); Soothing
Memories is a `spell`, so the held look stays through the cast and the
lid light plays on it. Its `caster-holds-item` condition is checked by
game-core and arrives as the `energy` flag, nothing more.

**A finding for #5570:** the script measures board C's `mend` at its
last frame and prints `board C's mend crown 0.2 u over at its last
frame`: the crown (18 u up plus the 2.8 u disc and its 1.4 u flake)
tops r+8 by 0.2 u. Board E does not change `mend`; the web vocab's
`mend` should settle its crown 0.2 u lower when #5570 builds it.

## Slices

The board cuts in two by what the developer touches:

- **E1, the six plain hand heals** (Mend Body and Soul, Spirit Light,
  Wielder's Boon, Mending Grip, Soothing Memories, Ghostmirror Light):
  the hand cast, the hand run (the spout, the trail, board C's mend as
  the climb), the price, the boon light, the grip cleanse with
  `removalHits`, the mirror, `emptyTarget` on every hand heal and the
  climb keyed on `healed` above 0 (§ At full Health). Lane: the heal
  `cast` and `impact` arts, after #5556 (`heldUrn` in the web vocab, for
  Soothing Memories' lit lid) and #5570 (`mend` there).
- **E2, Flesh of My Flesh, Spirit Transfer, Draw Spirit and Cautery
  Signet:** the run to a corpse and the raise inside the climb, the
  drain from a spirit with its two hits, the arrival (`standUp`) with
  `emptyTarget` on a creature, the sear with `removalHits` and board C's
  cleanse at any range. Lane: the same arts plus the creature hit path,
  after E1.

## Out of scope

Boards A (the twelve binding rituals, #5478, shipped by #5511 and
by #5512), B (the Communing weapon spells, #5514, slices #5555
and #5556), C (the Restoration spirits and weapon spells, #5559,
slices #5570 and #5571) and D (the Restoration items, the pact and the
leech, #5575, slices #5603 and #5604), whose kits this board imports as
they are. The rest of the Ritualist, by the plan's cut, which this
study keeps: Channeling boards F (the spirits), G (the strikes) and H
(the rest, its "Was" items among them); Spawning Power boards I (the
enchantments and Weapon of Renewal) and J (the rest, its "Was" items
among them). Elite cinematics, mechanics, sound, intent and game code:
the signature hooks, `removalHits` and `emptyTarget` on the arts, the
hand clamps in the web vocab, the mend crown's 0.2 u, a moved-from
read and any wire field are the developer's, on their own cards.
