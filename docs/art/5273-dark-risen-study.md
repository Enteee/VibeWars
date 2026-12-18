# Death Magic, the risen: signature study (Necromancer slice 4, board A)

The fourth Necromancer slice of the signature visuals epic (#5273), board
A of three: the fourteen Death Magic skills that make, keep, feed or
spend a minion. Animate Bone Horror, Animate Bone Minions, Animate Bone
Fiend, Animate Vampiric Horror, Animate Shambling Horror and Animate
Flesh Golem raise a figure from a corpse; Aura of the Lich raises one
from every corpse in earshot; Blood of the Master, Verata's Sacrifice,
Infuse Condition, Order of Undeath and Jagged Bones keep or arm the
figures the master has; Taste of Death and Feast for the Dead spend one.
Board B is the corpse and the price (Soul Feast, Consume Corpse,
Necrotic Traversal, Putrid Explosion, the two Death wells, Putrid Flesh,
Verata's Gaze and Aura, Malign Intervention, Death Nova, Putrid Bile,
Dark Aura); board C is the chill and the disease, the rest of the
forty-two. The Curses boards are `5273-dark-curses-study.md` (A),
`5273-dark-casting-study.md` (B), `5273-dark-rot-study.md` (C) and
`5273-dark-wells-study.md` (D); the Blood boards begin at
`5273-dark-blood-study.md`.

Board A on one sheet: `scripts/assets/5273-dark-risen-study.mjs` draws
`5273-dark-risen-study.png` (1076 by 6362, 2.23 MiB) with the kit in
`scripts/assets/dark-risen-vocab.mjs`, which extends the Dark kits with
the call, the rise, the seven figure kinds, the vanish, the golem's
corpse, the rot, the threads both ways, the mend, the crown, the band,
the stub, the spurs, the Order's price and the fiend's dart. Every
number on the board is the catalog's
(`packages/game-core/src/skills/catalog/necromancer.ts`,
`statuses/necromancer.ts`, `minions.ts`), not the wiki's; where they
differ the caption says which. A family row, then fourteen rows of four
beats, cast or the call, the rise or the land, standing or worn or the
beat, end or 1.9x; then three extra rows: the floors, the reads-apart
panels with a 4v4 at game zoom, and the cap, the stack, reduced motion
and the masterless minion. The study is at 1.4 px per unit; the master
stands left as the friend, the corpse in the middle where the rise
happens, a foe right.

![Dark risen study](5273-dark-risen-study.png)

## Family language, continued

Dark is the body's cost (#5332): smoke, maroon, the droplet, the life
thread, the pale pulse. Blood gave the well a heart and the enchantment
its tear; Curses hung the leech, put the gag at the mouth, smothered the
conditions on and dug the four mouths. Death Magic's first board is the
one Dark board where the mark is not on a body but **is** a body, and it
adds four rules:

- **A minion is a figure, not a body.** The renderer draws a creature as
  a stacked figure on its team plate; the study keeps that and gives the
  figure a silhouette per kind: bone minion, three ribs, the smallest;
  bone horror, four ribs; fiend, a back spike; vampiric, a glow on the
  ribs; shambling, a stoop with one arm down; jagged, spurs at the
  shoulders; flesh golem, flesh with two seams and a fist each side, the
  widest and tallest. Kinds are told by silhouette, never by colour:
  bone (`#d8d0bc`) and flesh (`#b9a58f`) are visual-style §15's and read
  the same on every team plate. Heights run 15 to 27 u on a 14 u body.
- **The call is the cast.** Every animate is cast the same way: a smoke
  tendril from the master's hand along the ground to the corpse the
  skill picks, the nearest fresh one in spell range, and a dark pulse
  where it arrives. The call runs 70% of the way in the cast's first
  0.7 s; with no fresh corpse in range the skill does not cast and the
  call is never drawn. A player watching the master sees one call for
  every animate and learns the skill from what rises, not from the cast.
- **The rise and the vanish are smoke that curls down.** A figure comes
  up through smoke that curls down off it and pools, bone splinters
  flying up and falling, 400 ms, and the corpse takes the renderer's
  exploited ink as the call lands. A minion dies the same way backward:
  it folds into smoke that curls down and pools, 500 ms, the plate and
  the bar fading with it, and nothing is left to exploit (ADR-0035). The
  flesh golem is the one exception and leaves a flesh mass on its team
  ring. Smoke that curls **down** is the risen's; the Curses' smoke
  rises.
- **The thread tethers master and minion.** Life flowing minion to
  master (Taste of Death, the vampiric bite's share) is Blood's life
  thread, droplets bunched at the ribs and streaked at the hand; master
  to minion (Blood of the Master) is the same thread reversed, the
  droplets leaving the hand and bunching at the ribs. The direction of
  the streaks is the tell. Conditions travel the other thread, board C's
  plague thread with cue motes riding its smoke, minion to master for
  Verata's Sacrifice and master to minion for Infuse Condition.

The master wears three marks of its own, all inside r+6 and in three
places that never overlap: the **crown** (Aura of the Lich) on the top
rim, two bone horns flanking the stack badge, leaning outward, with
smoke curling between them under the badge's lower edge (#5435: a
middle point sat under the badge and never showed); the **band**
(Order of Undeath) across the chest, a dark bar with one maroon bead at
its middle; the **stub** (Infuse Condition) off the cue slot, a short
smoke thread with a pale bead at its tip, pointing at the closest
minion. The crown and the band are not enchantments and share the brass
ring with nothing; the stub is one and sits on the ring where the
renderer draws it.

## The fourteen

1. **Animate Bone Horror**. 1 s cast, 5 energy, 5 s recharge. The call,
   the rise, and the horror is its own mark: a four-rib bone figure on
   the master's team plate with its own bar. The rot begins at once, one
   smoke drip off the ribs onto the plate for the first pip lost and one
   more every 20 s; the bar is the read and the drips say why it sinks.
   A master at rank 12 holds eight (cap 2 + rank/2). The end beat is
   every minion's: the vanish, 500 ms, no corpse.
2. **Animate Bone Minions**. 10 energy, 5 s. The same call; two figures
   from one corpse, one beat behind the other (the second starts at
   150 ms), the smoke shared between them. Both are the smallest figure,
   three ribs, each with its own bar, each counting one toward the cap.
   The 1.9x panel is the size tell: a minion beside a horror, three ribs
   to four, two thirds the height, the same bone.
3. **Animate Bone Fiend**. 15 energy, 5 s. At 70% of the rise the back
   spike is the first thing clear of the smoke, a bone line slanting up
   and back with a knob at its tip. The fiend stands back and shoots
   every 1.86 s, range 260 u: a bone dart with a thin smoke trail, the
   one ranged minion. Its hit is the renderer's piercing number; the dart
   is the fiend's own art. The spike leaves the ribs at shoulder height
   and reaches above the skull, the figure's only line above a skull.
4. **Animate Vampiric Horror**. 10 energy, 15 s. The rise is wet: maroon
   droplets flung up with the splinters and the glow on the ribs from
   60%. The bite: the horror hits the foe (the renderer's number), a
   maroon bead at the wound, and the master gains what it dealt, the life
   thread running from the horror's ribs to the master's hand, 300 ms.
   The glow is dark red (`#7a1f2b`) over the middle ribs with a lit core,
   the only colour on a bone figure. It is not the renderer's red: a
   foe's plate is wider and flat, the glow small and round on bone.
5. **Animate Shambling Horror**. 10 energy, 25 s. The rise is stooped:
   the ribs lean as they come up and one arm hangs, the same 400 ms. The
   death is the row's beat: the shambling horror folds into smoke and the
   jagged horror rises out of the same smoke in the same place, no corpse
   between them, two figures in one frame, the old one fading as the new
   one climbs; the plate never goes. The jagged horror's hit leaves
   Bleeding, board C's red clot at the hem; the spurs say "this one
   bleeds you" before it swings.
6. **Animate Flesh Golem (elite)**. 10 energy, 30 s, one per master: a
   second cast with a golem standing fails before the call. The rise is
   the widest and tallest, a flesh mass pushing up through a mound of
   smoke, the seams and the fists the first things clear. Standing: two
   stitched seams, a fist each side, a small head. Its blow is the
   biggest on the board (slashing, 50 to 74), the renderer's number. The
   end is the one corpse a minion leaves: a flesh mass on its team ring,
   fresh for up to three exploits at rank 12, exploitable by anyone.
7. **Aura of the Lich (elite)**. 2 s cast, 15 energy, 45 s. Every fresh
   corpse in earshot is called at once, friend's and foe's alike, each by
   its own tendril: three calls from one hand is the frame that says
   Lich, not the sigil. On the land every corpse goes dark and a horror
   rises from each in the same 400 ms, while the crown grows in over the
   master and the brass ring arrives with an elite's gold first second.
   Worn 37 s: the crown. The +1 Death Magic is a number the client has;
   the crown says the master is at rank. With no corpse the enchantment
   comes alone. Against Lingering Curse's pall at 1.9x: the crown is bone
   points over smoke and points up, the pall is smoke alone and sits on a
   foe.
8. **Blood of the Master**. 1 s cast, 5 energy, 2 s. A sacrifice spell:
   Blood's droplets already falling from the hand on the cast. The give:
   a life thread from the hand to every minion's ribs at once, the thread
   reversed, a dark pulse on each as it arrives, the heal over each; one
   heal event per minion, no range. The price lands after the threads:
   5% plus 2% per minion, droplets off the hand, the renderer's number in
   Blood's maroon; three minions cost 11%, eight cost 21%.
9. **Verata's Sacrifice**. 2 s cast, 10 energy, 60 s. The long cast with
   the largest price on the board, 15%, falling the whole way. On the
   land every condition on every minion runs to the master along board
   C's plague thread, cue motes riding the smoke from the ribs to the
   master's cue slot. Worn 9 s on each minion: the **mend**, two pale
   maroon arcs rising round the ribs, the +10 health regeneration. With
   three minions or fewer the 60 s is wiped on the cast; nothing to
   draw, the bar says it.
10. **Infuse Condition**. 1 s cast, 5 energy, 20 s, 51 s on the master.
    Cast on the self: smoke at the hand and the stub forming off the cue
    slot. Worn: the stub, pointing at the closest minion and turning when
    the closest changes. The beat: a foe's Poison lands on the master and
    does not stay; the cue slides out along the stub and onto the closest
    minion's ribs on board C's thread, 300 ms, and the clot appears on
    the horror while the master's slot stays empty. Against the leech at
    1.9x: the stub leaves the slot outward and ends in a bead, the leech
    hangs in it. One points away, one feeds in.
11. **Order of Undeath (elite)**. 1 s cast, 10 energy, 5 s. Cast on the
    self: the band drawing across the chest at half width, an elite's
    gold first second and no brass ring, since it is not an enchantment.
    Worn 5 s: the band, its bead the price waiting. The beat: a minion
    hits for its blow plus 13, the hit gets a dark edge (deep disc, pale
    core) and one droplet falls off the master's chest, 2%, maroon. Eight
    minions swinging is eight droplets in three seconds. The band sits
    below the chest point, bowed down and lit along its upper edge.
12. **Jagged Bones (elite)**. 1 s cast, 5 energy, 10 s, 60 s on a
    minion. The one enchantment on the board cast on a figure, not a
    body: smoke from the master's hand to the horror. Worn: bone spurs
    grow at the minion's shoulders, pale, the jagged horror's own cue put
    on a horror in advance; the brass ring sits where the renderer draws
    it on a creature, the spurs are what the player reads. The end:
    the horror dies and a jagged horror climbs out of its smoke in the
    same place, Shambling Horror's beat under the master's choice; the
    spurs stay through it, they were the promise.
13. **Taste of Death**. 0.25 s cast, 5 energy, no recharge, up to 340
    stolen from one of your minions. A quarter-second gather at the hand
    toward the minion; the thread is the skill. The feed: the **thick**
    life thread, Blood's touch version, from the minion's ribs to the
    master's hand, droplets bunched at the ribs and streaked at the hand,
    the number over the master, the minion's bar dropping by it. A
    minion emptied by it folds into smoke with the last droplets still
    arriving. Thick is wider, shorter and denser than the thin thread and
    is only ever this skill.
14. **Feast for the Dead**. 0.25 s cast, 5 energy, 10 s. The gather
    toward the minion that will be spent. The collapse: the spent minion
    folds into smoke, and that smoke does not pool but runs along the
    ground as low tendrils to every other minion, 400 ms, a lit rim on
    each; a pulse at each plate and the heal over it. Smoke that travels
    along the ground is this one thing; the rise's smoke pools, the
    vanish's pools, Feast's runs. At game zoom the tendrils read at
    14 px: two dark lines from a fading figure to two standing ones.

## Reads apart

Row 16 draws the kinds at 1.9x, four to a panel: minion, horror, fiend,
golem, height and width first (three ribs, four ribs, four ribs and a
spike, a flesh mass), then the one cue each: the fiend's spike is the
only line above a skull, the golem the only one that is not bone. The
second panel is the three horror variants beside the plain horror: glow
on the ribs, a lean with an arm down, spurs at the shoulders. Three
horrors told apart by one mark each, as the worn board tells statuses.
The third panel puts the master's marks beside their Curses look-alikes
at 1.9x: the crown against the pall (bone horns over smoke, on the
master, against smoke alone on a foe's upper rim), the stub against the
leech (off the cue slot outward, ending in a bead, against hanging in
the slot), the band alone across the chest. None is a Curses shape. The
fourth panel is a 4v4 at game zoom, 1 px per unit, four minions in the
middle: a master wearing crown and band calls a fifth from a corpse
while the fiend's dart is in the air. At 14 px the figures are the read:
a Death build is visible across the hall by its crowd of bone.

## The stack

Row 17's second panel is the master at 2.4x wearing crown, band and stub
with the brass ring. Top rim, chest, cue slot: three places, no overlap,
all inside r+6. Beside it the cap at rank 12 at game zoom: eight minions
and a master under the Order, eight bars, each rotting with its age (one
to three drips), the ninth cast failing before the call. The count is
the player's to keep; the crowd of bone shows it.

## Floors

Row 15 draws the kit at game zoom on Heavenly Court marble, Isle wet
sand, Training Ground grass without the rim and with it. Bone is near
the marble's value, so a figure is read there by its dark gaps and its
team plate, not by the bone; the smoke pool under a rise is a shadow and
the call's tendril reads as one. The crown's horns vanish into pale and
its smoke carries it. On sand the same; flesh sits closer to the sand
than bone does, and the golem's seams and plate hold it; the thread's
maroon is the strongest mark on a pale floor. On grass without the rim
bone and flesh read better than on marble, but the smoke pool, the call
and the ground tendrils sink into the grass and the rot drips go. The
dark-floor rule (#5289) gives the pool its upper arc, the call and the
threads an edge in the pale violet and the drips their back. The figures
do not change: bone is lit already. Dark floors turn the rim on;
nothing else moves.

## Reduced motion

The rise is held at its mid frame, the figure half up, the smoke pooled,
no splinters, for its 400 ms and then cut to the standing figure; the
vanish the same backward. The call and the threads are drawn whole and
held; the rot drips stand; the mend's arcs, the crown's smoke and the
band's bead are fixed at their mid frame. Nothing on this board needs
the motion to read.

No caster in view: a minion is a body in the snapshot and needs no
master to be drawn; the rise plays where the corpse is. The call, the
threads and the master's marks need the master and are the master's
problem; a minion whose master is off-screen stands, rots and vanishes
on its own, and a thread to a master off-screen runs off the edge as the
life thread does.

The masterless minion (Verata's Gaze, Malign Intervention, Verata's
Aura's end; board B) is the same figure on a foe's plate, foe to
everyone, with no master's marks and no thread, since it answers to
nobody.

## For the renderer

- A summon is a new body in the snapshot with an owner; there is no
  appear event today. The rise plays on the renderer's first sight of an
  owned body, at that body's position, keyed on the kind, with the
  renderer's plate under it; the call plays on the cast message as every
  signature does, from the caster's hand to the corpse the skill will
  pick. Until the sim says which corpse, the call ends at the nearest
  fresh corpse in spell range as the client sees it, which is the same
  rule the sim uses.
- The vanish has its events. A minion destroyed by its own skill plays
  on `creature-destroyed` with the minion as target: Feast for the Dead
  and Putrid Flesh send it from the effect, and the sim sends it when a
  status that destroys its bearer on expiry runs out (today only the
  Ritualist's spirits carry one; no Death Magic minion does). A minion
  killed by damage or by the rot sends a plain `death`, the Shambling
  Horror's end among them, with the Jagged Horror's rise beside it. The
  vanish plays on either, at the body's position with its kind; a body
  leaving the snapshot without one is the fallback, on the last known
  position. Minions leave no corpse (ADR-0035); the
  flesh golem's is a corpse like any other (`leavesCorpses`), drawn by
  the renderer's corpse art with the exploited flag darkening it
  (`EXPLOITED_CORPSE_COLOUR`, #466). The golem's corpse wants the flesh
  silhouette, which is this board's; the exploited ink is the renderer's.
- The master's threads are the renderer's events as they are: Blood of
  the Master is a heal event on each minion with the caster paying;
  Feast for the Dead is the same heals with no price (its cost is 5
  energy, nothing off the master's hand); Taste of Death is life-stolen.
  The vampiric bite's share is a plain heal on the owner, sent by the
  Vampiric Horror's `owner-gains-damage-dealt` on-hit, which is a weapon
  kind and never on the wire; the feed is drawn from the hitting
  minion's ribs to the owner's hand on that heal, joined client-side to
  the hit in the same tick. Blood of the Master's sacrifice is a
  sacrifice event and arrives as `casterPaid` on the cast (#5383), so
  the droplets off the hand have their number.
- Verata's Sacrifice's gathering is the sim's transfer-conditions from
  minions, one per condition, on board C's plague thread; Infuse
  Condition's redirect is `redirectsConditionsToMinion`, drawn as the
  status-applied on the minion with the cue sliding out of the master's
  slot along the stub. The stub's direction is the client's closest
  minion, re-read each frame. Verata's recharge wipe is
  `recharge-faster` at fraction 1 when three or fewer minions stand; it
  draws nothing.
- The rot is the sim's: -1 pip at once and -1 more every 20 s; the drips
  count is the minion's degeneration pips, read from the body, nothing
  on the wire. The cap is 2 + rank/2; a cast over it fails before the
  cast message and draws nothing.
- The Shambling Horror's death and Jagged Bones' end are one body
  leaving and another arriving at the same position in one tick; the
  renderer plays the vanish and the rise together there, and nothing
  extra is needed.
- The crown, the band and the stub are worn marks grown in at the
  status-applied on the master, with their ids; the Order's dark edge is
  on the minion's hit, keyed on the Order's status on the hitter; the
  Order's price is a `health-loss` event on the master per hit, not a
  sacrifice, so it never reaches `casterPaid`: the droplet keys on the
  health-loss on the master, with its amount, or plays without a number.
- The figures, the plates, the bars, the exploited ink, the brass ring,
  the gold edge and the condition cues are the renderer's; the plague
  thread and the clot are board C's; the life thread and the droplet
  Blood's. The seven silhouettes, the call, the rise, the vanish, the
  rot, the mend, the crown, the band, the stub, the spurs, the dart and
  Feast's ground tendrils are this board's.

## Out of scope

Board B's corpse skills and the two Death wells, board C's chill and
disease, Soul Reaping, the renderer's creature figure and plate
themselves, the appear and destroy events themselves, mechanics and
sound.
