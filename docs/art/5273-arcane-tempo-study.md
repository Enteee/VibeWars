# Arcane tempo: the tempo skills and the copies (Mesmer slice 6, Fast Casting, board A)

Study for #5273, Mesmer slice 6, Fast Casting, board A: Mantra of
Recovery, Symbolic Posture, Symbolic Celerity, Persistence of Memory,
Keystone Signet, Psychic Instability, Power Return, Stolen Speed,
Arcane Languor, and the three no-attribute copies, Echo, Arcane Echo
and Arcane Mimicry, joined by Symbols of Inspiration because they are
the same kind of moment: a skill on the bar becomes another skill. The
board is `5273-arcane-tempo-study.png`, made by
`scripts/assets/5273-arcane-tempo-study.mjs` from
`scripts/assets/arcane-tempo-vocab.mjs`, which stacks on Inspiration
board D's `arcane-economy-vocab.mjs` and the interrupts board's
`arcane-lock-vocab.mjs`, and through them on the mantras board's hoop
and seal, board B's pane and sheet, board A's mote and gain and the
hex board's pane at the slot. It is the family's first board about
**time**: cast speed, recharge and borrowed skills. Almost none of that
reaches the frame, so the study is mostly about what is left to draw,
and most of it is a worn status with a charm that says which.

The family's job here: **a charm at the hoop's top for a tempo worn,
one glyph for time, and nothing invented for the speed itself.** Fast
Casting's speed and recharge change only the owner's bar and the
server's timers. No field on the body frame or in any event says a
cast was quick or a recharge was cut, and comparing a `CastBeat`'s
`seconds` with the catalog's cast time is an amount the epic forbids.
So a tempo skill is seen by anyone but its owner only as its worn
status: the mantras board's hoop for a stance, the renderer's brass
ring for an enchantment, with a charm at the top that says which one.
The pay of the four self-buffs is cut, and the board says so in every
row rather than drawing a speed it cannot know. What does have data is
loud: Psychic Instability's knockdowns (`knocked` on every hit),
Keystone Signet's later strikes (their own entry under its id), the
tempo hexes' landings (`applied`), and Power Return's refund once a
one-line client join is added. Numbers are the catalog's at rank 12
(`packages/game-core/src/skills/catalog/mesmer.ts`), rounded; where
the game differs from the wiki, the game wins (Stolen Speed splashes
the adjacent foes at the landing, Psychic Instability fails half its
casts below Fast Casting 5, #5315).

Floors: board A's four. Marks were checked on heavenly ground, wet
sand, Training Ground grass and the hall (row 14).

Grouped by moment kind, as the card asked:

- **worn self-tempo** (the charms): Mantra of Recovery, Symbolic
  Posture, Symbolic Celerity, Persistence of Memory, Keystone Signet;
- **interrupts with a payoff**: Psychic Instability, Power Return, and
  Keystone's later strikes;
- **tempo hexes**: Stolen Speed, Arcane Languor;
- **copies**: Echo, Arcane Echo, Arcane Mimicry, Symbols of
  Inspiration.

## Family language, continued

Row 0. Four marks are new; everything else is reuse.

- **The charm.** A small glass mark at the hoop's top, where board C's
  lozenge hangs (r+1.25 to r+8 u, centred a little above the ring).
  It is the only place a tempo self-buff shows, because the status is
  the only thing on the wire. A stance's charm sits on the hoop
  (Recovery, Posture); an enchantment's sits on the brass ring
  (Celerity, Memory, Keystone, Echo, Arcane Echo); the crown sits on
  the hoop with no ring under it (Symbols). Eight charms, eight
  silhouettes before colour: the dial (a glass ring, one pink hand),
  the seal dial (the signet mark with a hand over it), the quick seal
  (a small seal with two pink speed ticks), the rebound (a ring with
  a pink jag caught inside), the keystone (gold, five pips in an arc),
  the echo charm (a pane with its ghost behind it), Arcane Echo's
  (the same with a plum mote in the front pane), the crown (a
  gold-edged pane with the foe's team dot).
- **The dial** is the family's time glyph: a glass ring and one pink
  hand. The hand drifts round with the status's time (`endsAt` on the
  snapshot, which every client has). It says "this Mesmer's spells
  come back sooner" and nothing more, because nothing more is known.
- **The slow and the languor** are the hex board's pane at the slot
  with a tempo glyph: the slow is a sheet with a longer sheet beside
  it (casts take twice as long), the languor a mote under a lid (each
  spell lowers the ceiling). The slow is the only glyph made of
  sheets, which the family already reads as time; the languor is the
  only glyph with a line over a mote. Both are `applied` on the hit,
  elite gold on the pane's edge as on every elite hex of the family,
  and neither pays a visible beat, because neither has one on the
  wire.
- **The shock** is the one loud frame on the board: Psychic
  Instability's interrupt (the interrupts board's snap at the hand)
  with the target and the adjacent foes down, and a pink ground ring
  thrown from the target to the adjacent reach (`RANGE_MELEE`, 40 u
  on a 14 u body), a plum echo ring inside it. Every body down is a
  hit with `knocked`; the ring joins them so three falls read as one
  event, not three.
- **The burst** is Keystone's later strike: the gold ground ring from
  the target and the interrupts board's snap on every adjacent foe.
- **The refund** is board A's gain given away: two motes into the
  foe's head instead of the Mesmer's.

Reused as is, and from where: the seal, the thread, the lock and the
snap from the interrupts board; the hoop from the mantras board; the
mote and the gain from board A; the held pane and the sheet from board
B; the pane at the slot and the crack from the hex board; the brass
ring, the gold rim, the halo, the lying pose and the floats from the
renderer; the elite's gold edge flashing at r+5 (#5274) as the statuses
board drew it.

## The thirteen

Each row is four beats: the cast, the worn or the land, the pay, the
end or the other case. "CUT" in a caption means the beat has no data
on the wire and is not drawn.

### Mantra of Recovery (row 1)

Elite stance, 5 Energy, no cast, 15 s recharge; 17 s, your spells
recharge a third faster. The cast is the hoop forming over the
shoulders (the renderer's stance band, keyed on the status) and the
dial coming last at its top, hand straight up; elite gold at the feet.
Worn: the dial on the hoop for 17 s, the hand drifting round with the
status's time, which every client has on the snapshot. The pay, which
is none of ours: a spell cast under it recharges a third faster on the
owner's bar, and that is all that happens. No event, no field, nothing
to key on: the pay is CUT and the worn dial carries the skill alone.
The end: the hoop and the dial fade with the status at 17 s, or early
when another stance is taken, the same way. Nothing cracks, nothing
pays: a mantra that only bent time leaves nothing when the time is up.

### Symbolic Posture (row 2)

Stance, 10 Energy, no cast, 20 s recharge; 17 s, your next signet
recharges 68% faster. The cast is the hoop with the seal dial at its
top, a small seal (the family's signet mark) with the dial's hand over
it: one use, one signet, the charm is a promise about the next seal.
Worn: up to 17 s waiting for a signet, the hand drifting as on the
dial. A Mesmer wearing it and not casting signets is wasting it, and
the board does not say so: the charm is the status, not advice. The
pay: a signet cast under it. The seal at the chest is the renderer's
cast bar's; the charm lights as the status ends with the use, keyed on
the status's end, which the snapshot shows in the same frame as the
cast. The faster recharge is the owner's bar's and is CUT. The other
way: 17 s with no signet cast, the hoop fades with nothing lit; a
stance taken over it ends it the same way. Either way the charm never
flashed, and a Posture that paid and one that did not look different
only in that one frame.

### Symbolic Celerity (row 3)

Enchantment, 15 Energy, 1 s, 30 s recharge; 55 s, your signets use
Fast Casting instead of their own attribute. The cast is the family's
glow at the hand and the brass ring closing as the quick seal forms
over it: a small seal with two pink speed ticks beside it. Enchantment
cast, enchantment ring, nothing new under the charm. Worn: 55 s, the
longest status on the board, the quick seal on the brass ring and
nothing else. The enchantment changes which attribute a signet reads,
a number inside the server; no tick, no drift, there is nothing to
count. The pay: a signet cast under it, the renderer's seal at the
chest, looking exactly as it would without Celerity. `borrowsAttribute`
sends no event and the charm cannot light: CUT, and a Celerity signet
and a plain one are the same frame. The end: 55 s, or a strip. The
brass ring and the quick seal fade together; a stripped enchantment is
the steal board's discharge if the stripper has a look, and the ring
simply gone otherwise.

### Persistence of Memory (row 4)

Enchantment, 5 Energy, 1 s, 20 s recharge; 17 s, when a foe interrupts
a spell of yours, that spell recharges at once. The cast is the brass
ring closing with the rebound at its top: a small ring with the snap's
pink jag caught inside it, the interrupts board's mark kept, meaning
"an interrupt is expected here". Worn: 17 s. A Mesmer wearing the
rebound is one a foe should think twice about interrupting, and the
charm is the only tell for that foe. The pay: a foe's interrupt lands.
The snap at the Mesmer's hand is the interrupter's, from `interrupted`
on the Mesmer as that strike's hit, and the spell comes back at once on
the owner's bar. The recharge reset has no event and is CUT; the
rebound does not light, because there is nothing to light it from. The
other case: the trigger is `bearer-interrupted` while casting a spell.
A signet or a swing interrupted gives the same snap and nothing back,
and the frame cannot tell the two apart. The charm stays as it was; the
status does not end on use.

### Keystone Signet (row 5)

Elite signet, no cost, 1 s, 15 s recharge; your other signets recharge,
and for 20 s your next five signets at a foe strike every adjacent foe
(51 damage, interrupt). The cast is a one-second signet, the seal at
the chest, elite gold, and the keystone forming on the brass ring: a
gold seal with five pips in an arc over it. The other signets
recharging is `recharge-others`, owner's bar only, no event: CUT.
Worn: 20 s, the keystone at the charm point with no ring under it (a
signet's effect is neither stance nor enchantment: the charm hangs
alone). The pips are five and stay five: the snapshot has the status's
time, not its count. The pay, the burst: a later signet at a foe. The
strike arrives as its own entry under Keystone's id, the Mesmer as
caster, from the status's `nextSkill`: the gold ground ring from the
target and the snap on every adjacent foe, each a hit with `damage`;
`interrupted` rides only the hit on a foe who was casting or swinging,
the others log `interrupt-missed`. The burst keys on `damage` on more
than one hit, never on the interrupt. The 51 is the renderer's float.
The end: the fifth
use. The last burst plays and the status goes (`status-expired` with
it); the keystone's pips scatter as three motes and the charm is gone.
A fifth burst and a first look the same but for that: the count was
never on the frame.

### Psychic Instability (row 6)

Elite spell, 5 Energy, 1/4 s, 20 s recharge; interrupt; if it
interrupts, the target and all adjacent foes are knocked down 3 s. The
cast is a quarter second at a casting foe, the family's cast at the
hand. Below Fast Casting 5 it fails half the time (#5315):
`spell-failed` on the caster, no target hit. The cast is all that shows
for that case, by design. The land: the interrupts board's snap at the
foe's hand (`interrupted` on the hit) and the foe down (`knocked`, the
renderer's lying pose). The shock starts here: a pink ground ring at
the target's feet, the first frame. The pay: the ring travels to the
adjacent reach as every adjacent foe falls, each its own hit with
`knocked` in the same entry. The ring is ours; the bodies down are the
renderer's. It keys on `knocked`, not on what was interrupted: whether
a swing falls is the catalog's business, and a swing it interrupts
knocks no one down, so nothing of ours plays. The other case: the cast
fails. The server logs `spell-failed` on the caster and no hit exists,
so no snap, no shock, no fall. The renderer floats what it floats;
nothing of ours plays on a failure, exactly as the epic asks.

### Power Return (row 7)

Spell, 5 Energy, 1/4 s, 7 s recharge; interrupt a spell or chant; if
it does, the foe gains 6 Energy. The cast is a quarter second at a
casting foe: the cheapest interrupt the Mesmer has, and the one that
gives something back, the board's one payoff that lands on the other
team as a gift. The land: the snap at the foe's hand, `interrupted` on
the hit. Up to here Power Return is any interrupt on the interrupts
board, and it should be: the snap is the family's interrupt and no
skill gets a second one. The pay, the refund: two motes into the FOE's
head, board A's gain given away. It is `energy-gain` on the target in
the same entry, and the client drops it today: the combat-feedback
join keeps `energy-gain` only when the target is the caster, and
`ImpactHit` carries `energyLost` and no gain. WANTED: `energyGained`
on the hit, a client-side join and no wire change. The other case: the
foe was swinging, not casting. `only: spell-or-chant` makes that
`interrupt-missed`: no hit, no snap, no refund, and the renderer floats
the miss. Until the join exists the refund is CUT and the row ends at
the snap.

### Stolen Speed (row 8)

Elite hex, 5 Energy, 1 s, 12 s recharge; 8.2 s on the target and all
adjacent foes: their spells cast twice as slow, yours half as slow. The
cast is a one-second hex at a foe, the family's hex cast. Three foes
stand adjacent; the splash is decided on the server at the landing,
and the cast does not know yet who it will catch. The land: the slow
pane at the slot on the target (lit, the first frame) and on every
adjacent foe, forming. The splash's `status-applied` events sit in the
same entry, so each slowed foe is its own hit with `applied`: three
panes, three hits, one strike, and each foe can be told apart. Worn,
both halves: a slowed foe casts twice as slow and the Mesmer twice as
fast. Neither shows: the cast bar is the renderer's, runs at the real
speed, and no field says why. The pane is the whole tell for the foe;
the Mesmer's half is CUT, and nothing is worn on the caster. The end:
8.2 s, the panes crack and go, each on its own clock (they were applied
together, so they go together). A hex removed early is the cleanse's
look. Nothing pays at the end: the time was the pay.

### Arcane Languor (row 9)

Elite hex, 10 Energy, 2 s, 15 s recharge; 8.2 s, each spell the foe
casts adds 10 overcast. The cast is two seconds at a foe, the family's
long hex cast, the slowest cast on the board for the hex that taxes the
foe's own casting; the irony is the catalog's. The land: the languor
pane at the slot, lit, a mote under a lid, the ceiling lowered.
`applied` on the hit, one foe, no splash. The elite's gold edge on the
pane as on every elite hex of the family. The pay: the foe casts a
spell under it and loses 10 of their ceiling. `overcast` is on the wire
for every body, but it has no event, and a rise in it is an amount the
art may not read. The tax is CUT: the pane sits on a casting foe and
nothing lights. The end: 8.2 s, the pane cracks. If a tell were ever
wanted, it is a render-only tick the client could derive (overcast rose
on a frame while this hex was worn), and this board does not ask for
it: the foe's own HUD already shows the ceiling.

### Echo (row 10)

Elite enchantment, 5 Energy, 1 s, 10 s recharge; 30 s, the next skill
you use becomes a copy on Echo's slot for 20 s, and Echo ends. The cast
is a one-second self enchantment: the brass ring closes and the echo
charm forms, a pane with its ghost behind it, elite gold at the feet.
The charm says "the next skill is doubled", which is the one thing
about Echo another player can use. Worn: up to 30 s, the ring and the
charm, nothing else. A Mesmer who casts nothing under Echo wastes an
elite, and a foe who sees the charm knows the next cast is the one that
matters. The pay: the next skill used. Echo ends on the use
(`endsWhenBearerUsesSkill`), so the charm lights and goes with the ring
in the same frame as that skill's cast. The status's end is on the
snapshot; that is the whole key. What was copied is not. The end, the
copy: 20 s on the owner's bar slot (`cast.override`, `echo-strip.ts`),
with no event and no wire field for anyone else. Nothing in the world:
the held pane is drawn here only to say where the copy lives. The ring
is already gone.

### Arcane Echo (row 11)

Enchantment, 15 Energy, 2 s, 20 s recharge; 20 s, the next SPELL you
cast becomes a copy on its slot for 20 s, and Arcane Echo ends. The
cast is two seconds, the long self enchantment, and the echo charm
with a plum mote in the front pane: spells only. Not elite: no gold at
the feet, and the family does not fake one. Worn: 20 s. The mote in the
pane is the only difference from Echo at study zoom, and at game zoom
there is none: the two are told apart by the gold at the feet, which is
the renderer's, as the sweeps are told apart by the bar. The pay: the
next spell. The charm lights and goes with the ring as the spell is
cast; the copy is the owner's bar's, as for Echo. The ring's end is the
snapshot's. The light is not: the end by use is logged as its own entry
(`#endOnUseSkill`, `#logEnded`), cause `skill`, `skillId` the skill
just used, with a `status-expired` event for `arcane-echo`, and the
client ignores `status-expired` today but for the two spent reversals
(`SPENT_REVERSALS`, #5394). The other case: a signet or an attack used
first. The status ends on any skill use (`endsWhenBearerUsesSkill`) and
copies nothing, since `spellsOnly`. The charm goes out without
lighting: the one frame where Arcane Echo and Echo differ in what they
show. WANTED: the second client-side join of this board, the spent
reversals' shape: read the `status-expired` entry for `arcane-echo`
(and `echo`), take its `skillId`'s kind from the catalog, lit on a
spell, dark on anything else, and dark on a timeout, which has no skill
entry at all. No wire change. Until it lands the charm goes out the one
way, lit, as Echo's does, and the two cases are not told apart.

### Arcane Mimicry (row 12)

Spell, 15 Energy, 2 s, 60 s recharge; copy an ally's elite onto this
slot for 20 s. Nothing but the cast. The cast is two seconds at an
ally, the family's cast at the hand toward a blue body. The one skill
on the board aimed at a friend, and the cast is the whole of what the
world sees. The land: `copy-elite` goes through `standIn` and pushes no
event. The entry has `skill-used` and nothing else, so no hit. An
`emptyTarget` impact would play on the ally whether or not an elite was
copied, and the epic forbids a look the frame cannot back: CUT. The
pay: 20 s of the ally's elite on the Mesmer's slot, visible on the
owner's bar alone. The held pane (board B's) is drawn here to say where
it lives; nothing in the world draws it, and the ally's own elite goes
on as before. The other case: the ally has no elite. The cast plays the
same, the server copies nothing, and no client can tell: another reason
the land is cut rather than guessed. A row that is one beat long, on
purpose.

### Symbols of Inspiration (row 13)

Elite skill, 5 Energy, 1 s, 10 s recharge; copy the foe's elite for
33 s; for 33 s your elites use Fast Casting. The cast is one second at
a foe, a skill, not a spell: the cast at the hand toward a foe with
gold at the feet. The copy is taken at the landing and nobody but the
Mesmer sees it taken: `copy-elite` has no event. Worn: the crown forms
at the charm point, a gold-edged pane with the foe's team dot, no ring
under it. That is the `status-applied` on the caster, a real field: it
says Symbols was used, not that an elite was copied, and the status
lands whether or not the foe had one. The pay: 33 s with the foe's
elite on the slot (the owner's bar) and the Mesmer's elites cast from
Fast Casting, a number inside the server. The held pane says where the
copy lives; the crown is the only mark of ours in the world. The end: a
copied elite cast under the crown. The renderer's gold edge flashes at
the feet (#5274's elite tell) and the family adds nothing: Symbols'
speed is invisible by design. The crown fades at 33 s with nothing to
pay.

## Reads apart

Row 15. The eight charms at 3.6x, left to right, top then bottom: the
dial (Recovery), the seal dial (Posture), the quick seal (Celerity),
the rebound (Memory); the keystone, the echo charm, Arcane Echo's with
the mote, the crown (Symbols). Ring, seal, ticks, jag, pips, ghost,
mote, gold: eight silhouettes before colour, and two colours (pink for
time, gold for an elite's or a signet's) before any detail.

- **The four self-buffs from the mantras board's hoops.** The hoop is
  the same; the charm is the difference. Board C's mantras hang a
  lozenge with the mantra's glyph; this board's charms are round (the
  dial, the rebound) or seals (the seal dial, the quick seal), never a
  lozenge, so a Mesmer in a mantra and one in Recovery read apart at
  the charm's silhouette before its content.
- **Psychic Instability from the interrupts board's snaps, and from
  Power Return.** Every interrupt is the snap at the hand; Psychic
  Instability is the snap plus bodies down plus the pink ground ring,
  and the ring is the only ground ring in the family that is pink.
  Power Return is the snap plus two motes into the foe's head; no
  other interrupt puts motes on the foe. Where the join is missing
  (today) Power Return is a plain snap, and that is honest: the
  world saw a plain interrupt.
- **Stolen Speed and Arcane Languor from the hex board's panes and
  from Power Leech.** The pane is the hex board's; the glyph is the
  tell. The slow's two sheets are the only sheets on a pane; the
  languor's lid over a mote is the only line over a mote. Power
  Leech's pane carries a mote and a thread, no lid, and its pay is a
  leak the tempo hexes never have.
- **The copies from board B's held pane.** The held pane is board B's
  and means the same thing: a skill on someone's bar. Here it is
  drawn only in the pay panels to say where the copy lives; in the
  world the copies show a charm (Echo, Arcane Echo, the crown) or
  nothing (Mimicry). The held pane is never in the world on this
  board.
- **The two glyphs beside board D's four**, at 3.6x: the slow, the
  languor, and Ether Lord, Ether Phantom, Spirit of Failure, Spirit
  Shackles. Six panes, six interiors, two gold edges (the two elites).

## The stack

Row 15, third panel, at 2.4x: a Mesmer in Mantra of Recovery (the dial
on the hoop), enchanted with Persistence of Memory (the rebound beside
it: two charms share the top, and the second sits where board C's
lozenge would), hexed with Ether Lord (board D's pane at the slot),
with a lock at the hand slot, brass and gold at the feet and the halo
over the bar. Nothing of ours reaches the bars, the halo or the cast
bar. The order from the body out: the renderer's rings, the hoop, the
charms at the top; the pane at the slot; the lock at the hand. Two
charms is the most a body wears at once in practice (a stance and an
enchantment); a third (Keystone over Celerity over Posture) would sit
left of the first, and the board does not draw it.

## Floors

Row 14. The kit (the dial worn, a slow pane, the shock with its snap, a
keystone burst) on the four shipped floors.

- **Heavenly ground**, the palest: the pink hand and the pink ring are
  the family's warm note and hold on white; the plum dial face and the
  pane's plum edge carry the glass. The gold burst ring is nearest the
  floor's value and leans on the snaps beside it.
- **Wet sand**, the weak floor for gold: the burst ring sinks and the
  snaps do the work; the shock's pink reads, the dial's hand is the
  smallest pink mark and still reads at study zoom, a glint at game
  zoom.
- **Training Ground grass**: pink on green is the family's usual
  contrast and the shock ring is the loud thing, as it should be once
  in twenty seconds. The dial and the pane are quiet and meant to be.
- **The hall**, the darkest: glass on near-black at its best. The shock
  ring and the gold burst are unmistakable, the charms' glass rims read
  whole, and the slow's two sheets are the smallest things on the
  panel and still two.

At game zoom (row 15, fourth panel, 1 px/unit, a 4v4) the ring and the
bodies down read; the charms are glints and need not: the hoop and the
brass do the work of saying "something is worn", and the charm is for
the player who looks.

## Reduced motion

- The dial's hand does not drift; it points at the status's start and
  stays. The charms do not light on the pay; they fade out with their
  ring.
- The shock ring does not travel: it appears at the adjacent reach for
  one frame at half alpha and fades. The burst's gold ring likewise.
- The refund's motes do not rise: two motes appear at the foe's head
  and fade.
- The panes crack as on the hex board's reduced-motion row: one frame
  of the crack, then gone.
- Nothing on this board flashes more than once per event, and the
  shock is the only full-screen-adjacent mark; it is a ground ring and
  never a fill.

## For the renderer

Checked against `origin/main` `packages/game-core/src/skills/effects.ts`,
`packages/game-core/src/skills/catalog/mesmer.ts`,
`packages/game-core/src/skills/statuses/mesmer.ts`,
`packages/game-session/src/wire.ts`,
`apps/web/src/render/combat-feedback.ts`, `attack-clock.ts`,
`skill-signatures.ts` and `apps/web/src/ui/echo-strip.ts` on
2026-12-19.

- **Cast speed and recharge are not on the frame, for anyone.** Faster
  or slower casting, recharge cuts, Persistence of Memory's instant
  recharge, Keystone Signet's `recharge-others` and Symbols' attribute
  swap change only the owner's bar and the server's timers. `CastBeat`
  carries a cast's `seconds` and nothing that says why; comparing it
  with the catalog is an amount. Every such beat is CUT: Recovery's,
  Posture's and Celerity's pay, Memory's reset, Keystone's recharge,
  Stolen Speed's caster half, Symbols' speed. The four self-buffs read
  only from their `applied` status at cast and `endsAt` on the
  snapshot for the dial's drift.
- **Overcast does not pay.** `overcast` is on every body frame, so a
  rise could be derived, but there is no event and a rise is an
  amount. Arcane Languor's tax is CUT; the hex reads only as applied,
  and this board asks for no render-only tick.
- **Stolen Speed's splash is per hit.** The adjacent `status-applied`
  events land in the same entry as the target's, each as its own hit
  with `applied`, so each slowed foe gets its own pane from the same
  join the hex board uses.
- **Psychic Instability keys on `knocked`.** `interrupted` and
  `knocked` are on the target's hit; each adjacent knockdown is its
  own hit with `knocked` in the same entry. A swing it interrupts has
  `interrupted` and no `knocked`, and nothing of ours plays. The
  low-Fast-Casting failure (#5315) is `spell-failed` on the caster with
  no hit; nothing plays. The shock ring is a client-side join over the
  `knocked` hits of one entry, from the target's point: no new field.
- **Power Return needs one client-side join.** The foe's `energy-gain`
  is in the entry, but `combat-feedback.ts` keeps `energy-gain` only
  when the target is the caster, and `ImpactHit` has `energyLost` and
  no gain. WANTED: `energyGained` on the hit, filled from the entry's
  `energy-gain` events on the hit's target, so the refund can key on
  "gained, yes or no" (the motes are two, never the amount). No wire
  change. Until then the refund is CUT and Power Return is a plain
  snap.
- **Keystone's strikes are their own entry.** The later strikes
  splash under `skillId: "mesmer.keystone-signet"` from the status's
  `nextSkill`, with the Mesmer as caster and `damage` on each adjacent
  hit; `interrupted` is per foe, only on one who was casting or
  swinging, the rest log `interrupt-missed` (effects.ts). The burst
  keys on `damage` on more than one hit under that id, not on the
  interrupt; its ring is at the target's point (the hit whose body was
  aimed at), and the caster point is the Mesmer's `casterBounds`
  (#5403) for nothing here: no caster-drawn art on this board.
- **The copies push no event.** `copy-elite` goes through `standIn`;
  the echo copy is `cast.override` on the owner's bar
  (`echo-strip.ts`). No viewer but the owner sees anything beyond the
  cast; Mimicry's land and pay are CUT outright. What is left: the cast
  (all four), the worn charm with its end on the snapshot (Echo,
  Arcane Echo), and the crown from `status-applied` on the caster
  (Symbols). Arcane Echo's "ends without a copy" case is the same
  snapshot end as its pay. What tells them apart is not in the spell's
  entry: the end by use is a separate `status-expired` entry under the
  ending skill's id (`#logEnded`), and combat-feedback counts only
  `status-removed` and the two spent reversals' `status-expired`
  (#5394). WANTED: read that entry for `arcane-echo` and `echo` as the
  reversals are read, and take its `skillId`'s kind from the catalog:
  spell lit, anything else dark, timeout (no entry) dark. Until then
  the charm goes out lit either way.
- **No new wire fields.** The board asks for two client-side joins
  (`energyGained` on `ImpactHit`; the echo end's `status-expired`
  entry read for its skill's kind) and nothing on the wire.

## Slices

Thirteen skills is one over the epic's twelve, and most of the
thirteen are one mark each. Recommended cut for the developer cards:

- **6A, Fast Casting, the tempo marks (10):** Mantra of Recovery,
  Symbolic Posture, Symbolic Celerity, Persistence of Memory, Keystone
  Signet, Psychic Instability, Power Return, Stolen Speed, Arcane
  Languor, Symbols of Inspiration. Eight charms (the crown among
  them), two panes, the shock, the burst, the refund with its join.
- **6B, the no-attribute Mesmer skills (11):** board B's eight plus
  Echo, Arcane Echo and Arcane Mimicry, which are two charms and a
  cast, with the echo end's join, and belong with the rest of the
  no-attribute line.

The study boards stay as cut: this board keeps the copies, because
Symbols is their twin and the four read apart best drawn together.

## Out of scope

Board B, #5470 (the no-attribute spreads, strips, cleanse, web and
blind). The Domination, Illusion and Inspiration boards (shipped, and
5D #5466 in flight). The renderer's own halo, cast bar, bars and
floats, drawn here only to put the marks in place. Game code, including
the two client-side joins this board asks for.
