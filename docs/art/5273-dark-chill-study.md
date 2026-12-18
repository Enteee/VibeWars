# Death Magic, the chill and the disease: signature study (Necromancer slice 4, board C)

The fourth Necromancer slice of the signature visuals epic (#5273), board
C of three, the last: the fifteen Death Magic skills that are neither a
risen thing nor a spent one. Deathly Chill, Bitter Chill, Fetid Ground,
Toxic Chill, Vile Miasma and Deathly Swarm are the chill, cold damage
with a test; Vile Touch and Discord are the plain hits; Taste of Pain is
the thread that takes nothing; Rotting Flesh, Contagion, Tainted Flesh,
Virulence and Withering Aura are the disease and the conditions; Rising
Bile is the hex that pays at its end. Board A is the risen
(`5273-dark-risen-study.md`), board B the corpse and the price
(`5273-dark-corpse-study.md`); this board reuses their figures, threads,
runs and clots. With it the forty-two Death Magic skills are drawn.

Board C on one sheet: `scripts/assets/5273-dark-chill-study.mjs` draws
`5273-dark-chill-study.png` (1076 by 6709, 2.53 MiB) with the kit in
`scripts/assets/dark-chill-vocab.mjs`, which extends the corpse kit with
the rime star and its echo, the cold motes and the splash, the miasma,
the gorge, the pox, the taint, the cuff, the discord and the vile palm.
Every number on the board is the catalog's
(`packages/game-core/src/skills/catalog/necromancer.ts`,
`statuses/necromancer.ts`, `statuses/common.ts`, `distances.ts`), not
the wiki's; where they differ the caption says which. A family row, then
fifteen rows of four beats, cast or the hit, the test or the spread,
worn or the beat, end or failed or 1.9x; then three extra rows: the
floors, the reads-apart panels with a 4v4 at game zoom, and the two
stacks, reduced motion and the body that cannot catch it. The study is
at 1.4 px per unit; the panels that need the area (109 u) at 1.

![Dark chill study](5273-dark-chill-study.png)

## Family language, continued

Dark is the body's cost (#5332): smoke, maroon, the droplet, the life
thread, the pale pulse. Board A made the minion a figure and the thread
the tether; board B spent the corpse four ways and put the hearts on it.
This board adds the cold and the contagion, and four rules:

- **Cold is smoke that stiffens.** A Dark cold hit is the rime star: a
  deep smoke blot at the chest with six straight pale spines out of it,
  white at the tips, still and symmetric where the body burst (a Blood
  or Curses strike) is jagged and tumbling. Cold is told by shape, not
  colour: the Dark palette's pale pulse and the crack's white, never
  Water's blue. Every chill on this board lands the same star; Deathly
  Chill's second hit is the echo, the same star deeper and a step behind.
- **The test is told by where the cue lands.** Every chill tests the
  body first (above or below half Health, knocked down, hexed or
  enchanted, carrying a condition) and the passed test is a condition's
  clot landing after the star, in that condition's cue colour, never a
  second colour on the star. A failed test is the star alone, or, where
  the skill does nothing without it, the cast smoke falling off the
  hand. A player reads the star as "cold" and the clot as "and it took".
- **Disease walks.** A diseased body infects every living body of its
  species within 40 u each tick, for its remaining whole seconds, and
  the board shows the infection as board B's run: smoke along the ground
  from body to body that clings as Disease's clot. Minions and ghosts
  are never fleshy to the walk, the Flesh Golem too: every minion is
  `undead` to `speciesOf` and players are `human`, so no run ever
  crosses between them. A minion can wear Disease from a direct cast
  (Rotting Flesh) and pass it only to other undead within 40 u.
  Tainted Flesh's bearer refuses it: the run reaches the taint and stops.
- **The hex pays at its end.** Rising Bile wears nothing but the gorge,
  a band that climbs with the seconds held, the one worn mark on a Dark
  body that grows instead of fading, and bursts out to 109 u when the
  hex ends. Vile Miasma, the other hex here, pays every second instead,
  and wears the haze over its pool.

Five worn marks, each in a place no other Dark mark uses, all inside
r+6: the **pox** (Contagion), three deep pocks with an olive core and a
lit upper edge on each shoulder, the carrier's skin; the **taint**
(Tainted Flesh), an olive crescent inside the lower rim from eight
o'clock to four with a thin line of the disease cue along its inside,
the disease held in the skin and going no further; the **cuff**
(Withering Aura), a grey smoke ring round the weapon wrist with three
flakes of the weak cue's grey hanging off it, the withering carried in
the hand that strikes; on a hexed body the **miasma** (Vile Miasma),
three flat olive-grey wisps lying over the hex pool, lit on top with
the disease cue's olive, and the **gorge** (Rising Bile), a bile band up
the left flank from the pool, green-edged, with bubbles once it is past
the ribs. The knuckle (board B) sits behind the heels under the pool,
below both.

## The fifteen

1. **Rotting Flesh**. 3 s cast, 15 energy, 3 s recharge. No star: it
   does no damage. The cast smoke, then Disease's clot collapsing at the
   chest and the renderer's disease cue starting, 22 s at rank 12 (the
   wiki's 10..25 is the range; the catalog scales to twelve), -4 pips.
   Then the walk: each tick every living body of the same species within
   40 u catches it for the bearer's remaining whole seconds, once per
   outbreak, by the run. A minion beside it catches nothing, the Flesh
   Golem included.
2. **Contagion (elite)**. 1 s self enchantment, 5 energy, 10 s recharge,
   60 s. Worn: the pox. The moment the bearer gains a condition, the
   plague thread (Curses, slice 3 board C) leaves the pox for every foe
   within 109 u, riding the gained cue's motes, and the cue lands on
   each; the bearer pays 6% of max Health, flat (the wiki's 10..5% by
   rank is not the catalog's), two maroon droplets off the hand with the
   float. The bearer keeps the condition too.
3. **Deathly Chill**. 1 s, 10 energy, 5 s recharge. The star, 41 cold
   (5..41). Above 50% Health, read before the cold lands: the echo 100
   ms after, 41 shadow, a second float. Below half: the star alone.
4. **Taste of Pain**. 1/4 s, 5 energy, 10 s recharge. Below 50%: the
   taste, Blood's life thread from the foe's belly to the hand with no
   droplet at its start and no float over the foe, a deep bead where it
   begins; +126 (30..126) at the hand. Above half: the smoke falls off
   the hand, nothing else; energy and recharge are still spent.
5. **Fetid Ground**. 3/4 s, 5 energy, 10 s recharge. The star, 55 cold
   (15..55). On a knocked-down foe: the star drawn on the fallen ellipse
   and Poison's clot landing on it, 17 s (5..17). No other Death skill
   poisons a body on the ground.
6. **Toxic Chill (elite)**. 1 s, 5 energy, 5 s recharge. The star, 63
   cold (15..63), the biggest chill with a rider (Deathly Swarm's 78 is
   the biggest plain). Hexed or enchanted: Poison's
   clot after it, 22 s (10..22). The board draws both the pool and the
   brass ring so a reviewer sees them read the same here.
7. **Bitter Chill**. 1 s, 5 energy, 10 s recharge. The star, 51 cold
   (15..51). If the foe had more Health than the caster, read before the
   hit, the recharge is instant: `recharge-faster` is silent on the wire
   and the body shows nothing; the board draws a pale pulse at the hand
   as its own stand-in and asks for no body art. The skill bar's icon
   lighting again is the whole tell, as for every instant recharge.
8. **Vile Touch**. A skill, touch range (40 u), 3/4 s, 10 energy, 2 s
   recharge. The vile palm: Blood's dark palm flash at the chest with a
   bile bruise ring round it, 56 damage (20..56), no element, no star.
   Against Vampiric Touch: the ring and the missing thread are the
   difference; a thread means the toucher healed.
9. **Virulence (elite)**. 1 s, 5 energy, 15 s recharge. On a foe with a
   condition, read once before anything lands: the plague thread from
   the hand carrying three cue colours at once, olive, green and grey,
   then three clots fanned on the chest, Disease left, Poison middle,
   Weakness right, 12.6 s each (3..12.6). Worn: the renderer's three
   cues on one body. No condition: nothing.
10. **Deathly Swarm**. 2 s, 10 energy, 6 s recharge. The one Death
    projectile: the cold motes, seven pale beads in a loose cloud over a
    deep three-disc trail, at 420 u/s from the hand to the foe's chest,
    dodgeable. The land: the star on the struck foe, 78 cold (30..78),
    and the splash, three beads strung from its chest to each of two
    more foes within 109 u, landing as a smaller star on each. Missed:
    the cloud flies on and thins; no star, no floats, no splash.
11. **Discord (elite)**. 2 s, 5 energy, 2 s recharge. A condition AND a
    hex or an enchantment, the PvP wording, both read at the hit: the
    discord, two half rings round the chest that do not meet, the hex's
    violet left and the condition's cue right, sliding out of phase, a
    white split growing between them, a small body burst at its centre:
    94 damage (30..94), no element, the biggest single Death hit; only
    Rising Bile's 100 at the full 20 s floats higher. The right
    half takes whichever condition the renderer finds first. Hex alone:
    the smoke falls off the hand.
12. **Tainted Flesh (elite)**. 1 s self cast, 5 energy, no recharge,
    39 s (20..39, the catalog's 39.2 rounded), every ally within 109 u,
    the caster too: the taint
    growing on each. Immune to Disease: the walk's run and Rotting
    Flesh's clot alike reach the taint and never collapse. A foe's melee
    attack that hits the bearer sends the run back along the ground to
    the attacker, clinging as Disease's clot, 12.6 s (3..12.6); a shot,
    a miss or a spell wakes nothing.
13. **Vile Miasma**. 1 s, 10 energy, 15 s recharge. The star, 54 cold
    (10..54), whatever the test says. On a foe with a condition, read at
    the hit: the hex, the renderer's pool, leech and halo with the
    miasma over the pool, -4 pips (1..4.2) for a flat 10 s, the one
    Death hex of fixed length. No condition: no hex at all; the catalog
    applies none, so there is nothing to draw.
14. **Rising Bile**. 1 s, 10 energy, 20 s recharge, a 20 s hex. Worn:
    the gorge, climbing 1/20 of the body's height per second held. It
    ignores reapplication: a second cast's smoke slides off and resets
    nothing. At its end, however it ends: a bile ring out to 109 u round
    the bearer with a body burst at its centre, and the bearer and every
    foe inside take 5 per whole second held (1..5; the catalog's comment
    says 1..6, the number is 5), 100 after the full 20 s, one float each.
15. **Withering Aura**. 1 s on an ally, 5 energy, 3 s recharge, 17 s
    (5..17). Worn: the cuff. The ally's melee hits land Weakness's clot
    on the foe's weapon wrist, 17 s at the caster's rank whatever the
    ally's own; the cuff's flakes fall at each hit. Against the
    renderer's weak cue: the giver wears the ring, the taker the blob.

## Reads apart

Row 17. The three stars at 1.9x: the rime star (straight pale spines,
white tips, a still blot), the star with its echo behind it, the body
burst (jagged, tumbling). Cold is the straight one. The five worn marks
at 1.9x on two bodies: pox, taint and cuff on one enchanted body,
miasma and gorge on one hexed body, nothing sharing a place. The three
threads at 1.9x: the taste from a standing foe's belly with no droplet
at its start, the corpse feed from a fallen body, the plague thread
from the hand with three cues; told apart by their start. And a 4v4 at
game zoom on Training Ground with a Deathly Chill landing, a diseased
foe infecting a neighbour, a miasma and a gorge on two hexed foes, a
pox bearer, a tainted ally, a cuffed ally and a swarm in flight: every
mark still tells which skill.

## The stacks

Row 18. The hex stack at 2.4x: Vile Miasma and Rising Bile on one body
with the renderer's halo, leech and pool; the miasma lies over the
pool, the gorge climbs the flank, the knuckle (board B) would sit
behind the heels under both. The enchantment stack at 2.4x: Contagion's
pox, Tainted Flesh's taint and Withering Aura's cuff on one body with
the brass ring and the elite's gold; Dark Aura's sheath and Verata's
beads (board B) sit on the ring, outside all three.

## Floors

Row 16. The kit at game zoom on the study's floor, wet sand, the
Heavenly floor and Training Ground with the lit rim (slice 3 board C,
QA #5343). The deep smoke and the olive marks hold on the pale floors
by their deep edges; the ground smoke and the miasma get the rim's lit
edge on dark floors; the star's white tips need none.

## Reduced motion

Row 18, panel 3. The star is drawn at full spines with no grow and no
flake; the swarm is a pale line from hand to chest held 300 ms; the run
is an olive line between the bodies; the clots are their final blot;
the gorge is drawn at its held height with no climb. Nothing drifts,
swells or tumbles, and every mark is still its shape.

## For the renderer

What the client has today, and what each signature keys on. Nothing new
on the wire.

- **The star** is a damage event with the cold type from one of the six
  chill ids; the echo is the second damage event Deathly Chill sends,
  its shadow type from the same skill id. Both resolve in the same
  tick; the 100 ms is the renderer's delay on the second float.
- **The clot after a star** is the condition's gain on the struck body
  in the same tick as the hit (Fetid Ground, Toxic Chill: Poison;
  Virulence: three gains at once). The cue that follows is
  `body-conditions.ts` as it is.
- **The walk** is the `status-spread` event `#spreadStatuses()` sends,
  `fromId` the diseased body and `targetId` the one that caught it, with
  the `statusId`: the run plays from the one to the other, both
  positions in the snapshot, as `combat-readouts.ts` already reads it.
  Nothing is sent when the target carries the Disease already. A gain
  refused by `immuneTo` sends nothing today; the "run that stops" wants
  the refused gain on the wire, a proposal like board B's refused flag,
  and until then the taint alone says why nothing landed.
- **Contagion's spread** is `spread-gained-condition`: one gain per foe
  in 109 u in the tick the bearer gains, plus a sacrifice event on the
  bearer. The threads are the client's join of the bearer's gain and the
  foes' gains in the same tick.
- **Tainted Flesh's run back** is the attacker's Disease gain in the
  tick of its melee hit on a tainted body (`bearer-hit-by-attack`,
  `source-on-offender`).
- **The taste** is a heal event on the caster from Taste of Pain's id;
  the thread is the client's join with the cast target. The failed test
  sends nothing, and nothing is drawn; a caster at full Health gets no
  heal event either, so the thread needs the heal, not the hit.
- **Bitter Chill's recharge** is `recharge-faster`, silent; the bar's
  icon is the tell. No body art.
- **The swarm** is a projectile at 420 u/s, flown as an arrow is; the
  splash is the two extra damage events in the landing tick.
- **The gorge** reads the hex's held seconds from the status's start on
  the body; the end burst is the `ends` trigger's damage events on the
  bearer and the foes in 109 u in one tick.
- **The miasma** is the `vile-miasma` status on the body; the pips are
  the renderer's degeneration.
- **The discord's right half** takes the first condition in the struck
  body's status list at the hit.

## Out of scope

Boards A and B's skills, Soul Reaping, the renderer's cues, pool,
leech, halo, plates and bars themselves, the refused-gain event itself,
mechanics and sound.
