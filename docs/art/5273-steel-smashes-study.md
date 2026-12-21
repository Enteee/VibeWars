# Hammer Mastery, the smashes on the fallen and the plain blows: signature study (Warrior slice, board G)

Part of #5273. Board G closes the Warrior's Hammer Mastery line with
its eleven smashes on the fallen and plain blows: Mighty Blow, Crushing
Blow, Staggering Blow, Fierce Blow, Overbearing Smash, Belly Smash,
Forceful Blow, Auspicious Blow, Pulverizing Smash, Renewing Smash and
Mokele Smash. It is chained on board F (the knockdowns and adjacent
smashes, [`5273-steel-hammers-study.md`](5273-steel-hammers-study.md)),
which sits on E (the crits and sweeps,
[`5273-steel-sweeps-study.md`](5273-steel-sweeps-study.md)), D (the
wound chain, [`5273-steel-bleeds-study.md`](5273-steel-bleeds-study.md))
and the Strength boards A (the blows,
[`5273-steel-blows-study.md`](5273-steel-blows-study.md)), B (the
stances, [`5273-steel-stances-study.md`](5273-steel-stances-study.md))
and C (the signets and shouts,
[`5273-steel-signets-study.md`](5273-steel-signets-study.md)), and
keeps their format. The board is
[`5273-steel-smashes-study.png`](5273-steel-smashes-study.png), drawn
by `scripts/assets/5273-steel-smashes-study.mjs` from
`scripts/assets/steel-smash-vocab.mjs`, which builds on F's
`steel-hammer-vocab.mjs` and through it on E's `steel-sweep-vocab.mjs`,
D's `steel-axe-vocab.mjs` and A's `steel-study-vocab.mjs`. This doc
holds the reasoning and the renderer notes.

The family's job here: **the payoff of a body already on the floor.**
Nothing on this board knocks down. Five of the eleven pay off only on a
foe the renderer already draws lying, and no field on the hit says the
foe was down. So G draws no fall and no "was down" mark: it drives F's
smash down onto the renderer's lying pose, puts the print on the lying
body's near side, and lets **the payoff** say what the blow was for.
The payoffs are marks the earlier boards already own, each keyed on a
field the hit or the frame already carries: F's smash and print and
F's dulling (`applied` holds `weakness`); A's wound (the gash, `applied`
holds `deep-wound`) and A's glint (the frame's `energy`); E's crit mark
(`critical`) and E's breaker (`removedIds` holds a stance). G adds two
grammars and one mark of its own: **the smash on the fallen** (F's
trail aimed at the lying pose, the print at 0.9 on its near side),
**the dust** (Belly Smash's low tan cloud from the fallen body to each
blinded neighbour, drawn from the hits) and **the ringing** (the Dazed
going on: three pale sparks thrown off the print along the blow). The
plain blows are F's smash and print on a standing foe and nothing else.
Every look sits on top of what the renderer already draws for a hammer
attack, and none of it is repainted:

- the hammer's weapon pose, held back and up on the wind-up and down
  on the strike, and its impact shake (`weapon-pose.ts`);
- the gold star on every struck body of an attack skill
  (`body-impacts.ts`);
- the lying pose, the body on the floor as an ellipse along its
  `facing`, no head, for as long as `knockdownRemaining` says
  (`lying-pose.ts`, #545): every smash on the fallen lands on it;
- the crit tint and slide (`combat-feedback.ts`);
- the condition cues: the Weakness dull weapon, the Deep Wound stain,
  the Dazed sparks circling the head, the Blind smoke at the eyes
  (`body-conditions.ts`);
- the stance ring and its own end fade (board B), on the Warrior and
  on a foe whose stance Forceful Blow ends;
- the floats, the Energy float included.

**Slices.** The eleven split in two, by grammar rather than board
order, both after 1F2 (#5554), which lands the smash vocabulary they
stand on. Slice 1 is the standing blows, rows 1, 3, 4, 7, 8 and 11:
Mighty Blow, Staggering Blow, Fierce Blow, Forceful Blow, Auspicious
Blow, Mokele Smash. It needs nothing new beyond F's smash and the
marks A, E and F already ship. Slice 2 is the smashes on the fallen,
rows 2, 5, 6, 9 and 10: Crushing Blow, Overbearing Smash, Belly Smash,
Pulverizing Smash, Renewing Smash. It lands the smash on the fallen,
the ringing and the dust.

## Family language

Board A's colours, D's and E's reuse and F's two greys stand. G adds
one hex, the dust's dark underside; the two smoke greys are the
renderer's Blind cue copied in for context, and ship nowhere.

| Role       | Hex       | Where                                                          |
| ---------- | --------- | -------------------------------------------------------------- |
| iron       | `#4a4e58` | F's smash, outer line and blunt end; the head-print's slab     |
| iron dark  | `#262a31` | the slab's outline and corner cracks                           |
| steel      | `#c4ccd6` | the smash's second line and fill                               |
| edge       | `#eef3f9` | the smash's lit outer edge, the slab's lit top                 |
| gold       | `#ffd23d` | the renderer's attack star, under every print                  |
| elite      | `#d4a72c` | A's elite hairline on Forceful Blow's smash                    |
| wound      | `#c4242f` | A's gash, now at the print: the Deep Wound going on            |
| dull       | `#7a8088` | D's Weakness greys, F's dulling flake cores                    |
| flake      | `#aab0b8` | D's Weakness greys, F's dulling flakes                         |
| flash      | `#fffbe8` | E's crit mark, at the print on a critted hit                   |
| stance     | `#dfe7f1` | B's pale ring; E's breaker pieces thrown off Forceful Blow     |
| energy     | `#79c0ff` | A's glint at the Warrior's hand: the Energy back               |
| ringing    | `#fff3b0` | the renderer's Dazed colour, the three sparks off the print    |
| dust       | `#c9b48a` | D's cripple tan, the puffs of Belly Smash's dust               |
| dust shade | `#5c5346` | new: the puffs' dark underside, what keeps tan on a pale floor |

The four G marks, in the places the earlier boards left free:

- **The smash on the fallen.** F's trail, the level run and the hook,
  aimed at the lying pose's near side instead of a standing chest's
  rim; the print at 0.9 of the standing slab there, over the renderer's
  star. No stamp, no fall under the body: it was already down, and
  nothing on the frame says so. The read is the payoff on it.
- **The wound.** A's gash, unchanged in shape and colour, moved onto
  the print: the dark-red bite runs along the blow through the slab's
  line, its upper lip lit, over the renderer's stain. On a lying body
  its "up" is the lying axis. One Deep Wound look per weapon line
  (decision 3).
- **The ringing.** Three sparks in the renderer's Dazed colour thrown
  off the print along the blow and past the body, each smaller and
  fainter than the last, a lit tail behind each, gone in 300 ms.
  Thrown in a line where the renderer's Dazed cue circles the head.
  Each is a thin sliver along the throw, never the cue's four-point
  star: on a fallen Dazed foe both show at once, in one colour, so
  the shape is what tells the strike that rang from the daze (#5574).
- **The dust.** From the lying body's floor edge, one low chain of
  four puffs in D's cripple tan with a dark underside to each blinded
  neighbour's feet, growing and thinning toward it, never above its
  knee. Flat on the floor where the renderer's Blind smoke is dark and
  sits at the eyes, and tan and soft where F's quake is a dark iron
  line between fallen bodies.

### Beside boards A to F

F owns the smash, the print and the dulling; G changes none of them,
only where the smash lands (the lying pose) and what sits on the print
after. A owns the fall: G never draws it, because nothing here knocks
down, and a F knockdown beside a G smash on the fallen is told apart at
game zoom by exactly that: F's ends in A's ring and ticks under the
body, G's lands on a body already down with nothing under it. A's gash
and glint and E's crit mark and breaker come over unchanged and keep
the places A and E gave them: the gash along the blow, the glint at
the Warrior's hand, the crit mark at the print, the breaker pieces on
the far side. The renderer's cues are what every G mark hands over to:
the wound to the stain, the ringing to the circling sparks, the dust
to the smoke, F's dulling to the dull weapon.

## The eleven

Rows 1 to 11, each the wind-up, the smash, the close-up at 2.4x and
the other case. Costs, times and numbers are the catalog's at rank 12
(`catalog/warrior.ts`). All eleven are hammer attacks in melee, 0 s
unless said, `target: "single-enemy"`, no knockdown, no `onBlocked`,
no `onCritical`. An attack's cast hook never draws, so every row is
impact-only and the wind-up is the renderer's hammer pose.

1. **Mighty Blow** (7 adrenaline): +34. The plain smash, the hammer's
   baseline: F's trail at 7 u under the Warrior's bar, the hook onto
   the near rim, the slab on the gold star, A's stamp under the feet.
   Identical to Hammer Bash's smash without its fall; the read is "a
   hammer hit" and the bar says how hard. The +34 is the float's and
   never makes the trail heavier (decision 4). Crit: E's mark at the
   print. The adrenaline has no event: cut.
2. **Crushing Blow** (5 Energy, 10 s): +16; on a knocked-down foe,
   Deep Wound 17 s. The smash on the fallen with the wound: the trail
   aimed at the lying pose's near side, the print at 0.9 there, A's
   gash through the slab's line, from `applied` holding `deep-wound`,
   which it does only when the foe was down. "Was down" is nowhere on
   the frame; the wound is the whole read. On a standing foe the
   condition fails on the server, no `applied`, the plain smash, and
   nothing says why, as F's conditional smashes. The 17 s: cut.
3. **Staggering Blow** (4 adrenaline): Weakness 17 s, no bonus. F's
   smash and print, then F's dulling: three dull flakes thrown off the
   foe's weapon hand along the blow, from `applied` holding `weakness`;
   the renderer's dull weapon follows on its own. Already Weak, the
   refresh still sends `status-applied` and the dulling plays again
   over the dull weapon. Immune: none, the plain smash. The 17 s: cut.
4. **Fierce Blow** (6 adrenaline): +17; on a foe with Weakness, Deep
   Wound 6.6 s. The smash and print, and A's gash at the print on a
   standing chest, from `applied` holding `deep-wound`, which it does
   only when the foe was Weak. The foe's dull weapon before the hit is
   the player's tell that the cash-in is live; the client could read
   the foe's `worn` and does not: the wound is the read. Fierce Blow
   adds no Weakness, so the dulling does not play. Without Weakness:
   the plain smash.
5. **Overbearing Smash** (5 Energy, 20 s): +16; on a knocked-down foe,
   Dazed 6.6 s. The smash on the fallen with the ringing, from
   `applied` holding `dazed`, only ever on a fallen foe. The sparks
   leave the slab in a line along the blow, not up; the renderer's
   Dazed cue follows and circles the head. Standing: the plain smash.
   A fallen foe immune to Dazed sends no `status-applied` and gets the
   smash on the fallen with no ringing: nothing says why (accepted).
6. **Belly Smash** (5 Energy, 1 s, 10 s): on a knocked-down foe, Blind
   6.2 s on the foes adjacent to it, not on it. The 1 s wind-up is the
   renderer's cast bar over the Warrior and the hammer held back; the
   cast hook draws nothing, one second or none (`cast-beats.ts:65`).
   Then the smash on the fallen and the dust: from the lying body's
   floor edge, a chain of puffs to each neighbour whose hit carries
   `applied` `blind` and `targeted` false; the renderer's smoke circles
   each neighbour's head on its own. Standing target: no splash, no
   neighbour hits, the plain smash, the neighbours untouched. The
   splash leaves the message's `area` undefined, so the frame's `radius`
   is a body's and never the splash's: no flash and no ring sized by
   `AREA_ADJACENT`. The 6.2 s: cut.
7. **Forceful Blow** (elite, 5 adrenaline): +26, ends the target's
   stance, Weakness 17 s, unblockable. The board's only elite: the 7 u
   smash with A's gold hairline on its outer edge; E's breaker, three
   arcs of the pale ring thrown off along the blow on the far side,
   from `removedIds` holding a stance; F's dulling off the hand from
   `applied` `weakness`. Three payoffs, three places: trail, far side,
   hand. The stance ring's fade is the renderer's. No stance worn:
   `removedIds` is empty, no pieces, the elite smash and the dulling
   alone. The unblockability is not on the frame and there is no ring
   to notch: cut.
8. **Auspicious Blow** (5 adrenaline): +17 and gain 3.6 Energy;
   unblockable on a foe with Weakness. The smash and print, and A's
   glint: the blue four-point star at the Warrior's weapon hand with
   two motes going into the chest, from the frame's `energy`. The
   amount is the renderer's float; the glint never counts. The glint is
   caster-drawn, so the row sets `casterBounds`. Weak foe, Warrior at
   full Energy: the blow goes through (not on the frame, cut) and
   `gainEnergy` sends no event at full, so no glint, the plain smash.
9. **Pulverizing Smash** (4 adrenaline): on a knocked-down foe,
   Weakness and Deep Wound 17 s. The smash on the fallen with both
   payoffs from one hit: A's gash at the print and F's flakes off the
   hand beside it, each where its own board put it. No bonus: the
   float is the base hit and the two payoffs are the blow. Deep Wound
   immune, Weakness landing: only the flakes; both immune: the smash on
   the fallen alone. Crit on the fallen: E's mark at the 0.9 print.
10. **Renewing Smash** (5 Energy, 30 s): +17; on a knocked-down foe,
    gain 3 Energy and recharge at once. The smash on the fallen and
    A's glint at the Warrior's hand, from the frame's `energy`: the
    Energy back is the only on-the-fallen read this skill has. The
    instant recharge sends nothing ("nothing lands on anyone",
    `effects.ts:3232-3236`); the bar shows it: cut. The same glint as
    Auspicious Blow's, and the lying body under it tells the two
    apart. Standing: the plain smash. Fallen foe, Warrior full: no
    `energy-gain`, the smash on the fallen with no glint.
11. **Mokele Smash** (5 Energy, 12 s): +17 and gain two strikes of
    adrenaline. F's smash and print, nothing else: `adrenaline-gained`
    is dropped on the wire (`wire.ts:481-483`) and the +17 is the
    float's. The second plain blow, told from Mighty Blow by the bar
    and the float alone (decision 4). On a foe already down from an
    ally's knockdown the plain smash comes down low onto the lying body
    with the print at 0.9, as F's Hammer Bash does; no payoff, so
    nothing says the body was down: the plain blows have no fallen
    case.

## Reads apart

Row 0 at game zoom and 1 px/unit, row 13 at 1 px/unit, and the
close-ups.

- **F's knockdown from G's smash on the fallen.** F's ends in A's
  fall under the body, the ring and three ticks; G's has no fall and a
  payoff on the body. At game zoom the floor under the foe is the tell.
- **The wound from the renderer's stain.** The gash is a cut with a
  lit lip running along the blow; the stain is a flat dark pool on the
  body. The gash plays 300 ms and hands over to the stain.
- **The ringing from the renderer's Dazed cue.** Thrown in a line along
  the blow, past the body, each spark smaller; the cue circles the
  head for as long as the Dazed lasts.
- **The dust from the renderer's Blind smoke and from F's quake.** The
  dust lies between two bodies, tan, soft, growing toward the
  neighbour; the smoke is dark and circles a head; the quake is one
  dark iron line with a pale rim between two fallen bodies. The dust
  reaches only standing neighbours, the quake only knocked ones.
- **The two plain blows.** Mighty Blow and Mokele Smash share every
  shape with each other and with F's smash; the bar and the float tell
  them. That is the decision, not a gap (decision 4).
- **The two glints.** Auspicious Blow's on a standing foe, Renewing
  Smash's on a lying one; one shape, the Energy back.
- **The three cash-ins on Weakness.** Fierce Blow needs it and pays
  the wound; Auspicious Blow needs it and shows nothing for it; Forceful
  Blow and Staggering Blow give it. The dull weapon on the foe before
  the hit is the renderer's, and the only one of these the frame shows.

## The stack

Row 13, panel 2: a Pulverizing Smash on a foe lying from an ally's
knockdown, already Deep Wounded and Bleeding (the renderer's stain and
drop), crit (E's mark at the print under the renderer's tint and
slide), the Warrior in a Strength stance (B's pale ring on the
Warrior). The gash lands along the blow through the slab, the flakes
leave the hand beside it, the mark sits at the print: three payoffs on
one lying body, each in its own place, none hiding the stain or the
drop. Beside it a Belly Smash: dust to two of three neighbours; the
third, already Blind, is not adjacent and gets no puff, because its
hit is not on the frame. Panel 3 is the 4v4 at game zoom, a Crushing
Blow at the left and a Belly Smash at the right: each mark stays inside
its own pair, and the dust reaches only bodies the hits name.

## Floors

Row 12: the kit (a plain smash, a smash on the fallen with the wound,
the dust to one neighbour, the ringing) on the palest and darkest
shipped floors.

- **Heavenly act tone** (the palest): the iron-dark slab and the
  trail's outline carry the smash; the gash's dark red carries the
  wound; the dust's dark underside is what keeps tan puffs on a pale
  floor; the ringing's sparks sit on their lit tails, not on the floor.
- **Coast wet sand**, the risk floor for the dust: tan on tan. The
  underside `#5c5346` and the puffs' growth toward the neighbour carry
  it; the slab's lit top edge sits between the two greys, as on F.
- **Training Ground grass**: every mark reads by its lit edge, the
  trail's, the slab's top, the gash's lip, the sparks. The dust is the
  lightest thing on the floor and reads as a cloud, not a stain.
- **The hall** (the darkest): the dust and the sparks are the brightest
  things in the panel after the renderer's star; the gash's red holds
  against the dark lying pose by its lit lip.

## Reduced motion

Row 13, panel 4: one frame held 300 ms, no travel, no fade, as on
boards A to F. The smash is a trail and a print; the wound a cut on
the slab; the ringing three sparks past the body; the dust a chain of
puffs between two bodies. None of it depends on movement to read, and
nothing is thrown or runs when motion is reduced. Nothing shakes of
ours; the renderer's shake and slide are the renderer's.

## For the renderer

Checked against `origin/main` on 2026-12-20:

- `packages/game-core/src/skills/effects.ts`, `skills/types.ts`,
  `skills/catalog/warrior.ts` and `match/simulation.ts`;
- `packages/game-session/src/wire.ts`;
- `apps/web/src/render/combat-feedback.ts`, `skill-signatures.ts`,
  `cast-beats.ts`, `body-conditions.ts`, `body-impacts.ts`,
  `weapon-pose.ts`, `lying-pose.ts`, `steel-blows.ts` and
  `signatures/warrior.ts`.

- **No new wire and no render-only field.** Every look keys on a field
  the hit or the frame already carries:
  - `applied` on the hit, filled from `status-applied` on that body
    (`combat-feedback.ts:488-491`): `deep-wound` for the wound
    (Crushing, Fierce, Pulverizing), `weakness` for F's dulling
    (Staggering, Forceful, Pulverizing), `dazed` for the ringing
    (Overbearing), `blind` on each neighbour for the dust (Belly);
  - `removedIds` on the hit holding a stance id for E's breaker
    (Forceful Blow removes one stance, `catalog/warrior.ts:4973`);
  - the frame's `energy`, the caster's `energy-gain`
    (`combat-feedback.ts:410`), for A's glint (Auspicious, Renewing);
  - `critical` per hit for E's mark, under the renderer's tint and
    slide;
  - `targeted` false on Belly Smash's neighbours, to tell them from the
    target.
- **"Was down" is on no field, and is cut.** The five on-the-fallen
  conditions are `target-knocked-down` on the server; the hit carries
  no "already down", and 1F1 (#5553) found the same. The client has it
  only in the snapshot's `knockdownRemaining`, which `strikeInSnapshot`
  reads for the caster alone, into `casterDown` (#5503,
  `combat-feedback.ts:542`). A render-only `targetDown` on the hit, read
  the same way, is the precedent's shape and would need no wire change;
  it is not asked for. Each payoff lands only on a fallen foe, so the
  payoff is the read, and the smash's aim follows the lying body by
  geometry, as F's already does for a foe that cannot fall again. A
  smash on the fallen whose payoff failed (immune, or the Warrior at
  full Energy) lands with no payoff and nothing says why: accepted.
- **An attack's cast hook never draws.** `castGlow` returns nothing for
  an attack (`cast-beats.ts:65`), Belly Smash's 1 s included: the
  wind-up is the renderer's cast bar and hammer pose.
- **The art sits on the hammer pose and shake** (`weapon-pose.ts`), the
  gold star (`body-impacts.ts`) and the crit tint and slide, as F's.
- **The lying pose is the body on the floor** (`lying-pose.ts`, #545):
  an ellipse along the body's `facing` on its centre, no head, drawn
  for as long as `knockdownRemaining` says. The smash on the fallen
  aims the hook at its near side and puts the print at 0.9 there; the
  gash on it takes the lying axis as its "up". Nothing of ours is
  under it.
- **Belly Smash's neighbours are hits with nothing but a status.** A
  `status-applied` on a body other than the caster makes a hit of its
  own (`combat-feedback.ts:400-402`) with no `damage` and no `knocked`,
  so `struck` (`steel-blows.ts:148`, keeps `damage > 0` or `knocked`)
  drops them: **the dust must read `frame.hits` itself**, each hit with
  `applied` holding `blind` and `targeted` false, and draw from the
  target's `at` to that hit's `at`. A neighbour already Blind gets the
  refresh's `status-applied` and its puff; an immune one gets none. The
  splash is `AREA_ADJACENT` on the server and leaves the message's
  `area` undefined, so the frame's `radius` is `ACTOR_RADIUS`, a body's
  (`arena-scene.ts:5220`): no flash, no ring sized by it, and the dust's bounds
  are the hits' own positions, so the art declares `hitBounds`.
- **A blocked or missed attack makes no hit.** None of the eleven has
  `onBlocked`, so no impact plays and no row sets `emptyTarget`.
- **The conditions are the server's.** "Was down", "was weak" (Fierce
  Blow, Auspicious Blow's unblockability) and Forceful Blow's
  unblockability are not on the frame; no "went through" look exists
  and none is drawn. The wound, the glint and the pieces draw only from
  what the hit says happened.
- **The adrenaline is on no event.** Every adrenaline cost and Mokele
  Smash's gain are dropped on the wire (`wire.ts:481-483`): cut.
- **Renewing Smash's instant recharge** is `recharge-faster` on the
  caster, which sends nothing (`effects.ts:3232-3236`); the skill bar
  shows it: cut.
- **Nothing reaches r+8 over any body**, the health bar line, in any
  direction, the Warrior due north of the foe included (#5549). Row 14
  asks it the hard way with each body's line dashed: F's clamp keeps
  the smash's run beside the Warrior's bar column and the hook in only
  above the band, on a lying foe too; the dust runs on the floor from
  the lying body's edge to each neighbour's feet, half a body out, and
  a puff that would lie under a bar steps out to the band's side; E's
  breaker pieces keep E's 0.15 upward cap and pass beside the foe's
  bar; the ringing's last spark stops 16 u out from a print 14 u under
  the centre, short of a line 21 u over it.
- **Caster-drawn art needs `casterBounds`** (`skill-signatures.ts:438`,
  #5403): every row draws the trail's heel at the Warrior, so each sets
  it; Auspicious and Renewing draw the glint there too.
- **Where the art sits.** Eleven entries in `signatures/warrior.ts` on
  top of `steelBlowSignature`, as F's: the smash and print for all; the
  wound, the dulling, the ringing, the breaker and the glint as per-hit
  and per-frame adds keyed as above; the dust as an impact that walks
  `frame.hits`.
- **Cuts (decision 5):** "was down", "was weak", the unblockability,
  the instant recharge, the adrenaline, the Energy amount, the bonus
  damage and every seconds value. No new field asked for.

## Decisions

1. **No fall and no "was down" mark.** G draws nothing under a lying
   body; the smash on the fallen is F's smash aimed at the lying pose,
   and the payoff on it is the read. A render-only `targetDown` is
   named as the alternative and not asked for.
2. **The dust is a floor cloud from the hits.** Belly Smash draws a
   low chain of tan puffs from the lying target to each blinded
   neighbour the frame names, nothing rising above a knee, no ring
   sized by the splash's radius, apart from the renderer's Blind smoke
   and from F's quake.
3. **One wound look per weapon line: A's gash at the print.** Crushing
   Blow, Fierce Blow and Pulverizing Smash reuse A's gash, moved onto
   the slab, never D's opener and never a new cut; on the fallen its
   "up" is the lying axis.
4. **All plain weight from the skill id**, and only Forceful Blow's
   elite hairline. Mighty Blow's +34 never makes it heavy, and the two
   plain blows share every shape; the bar and the float tell them.
5. **Cut:** "was down", "was weak", the unblockability, the instant
   recharge, the adrenaline, the Energy amount, the bonus damage and
   the seconds. No new field asked for.
6. **The ringing is thrown, not circled.** The Dazed going on is three
   sparks off the print along the blow, 300 ms, in the renderer's Dazed
   colour, so the mark hands over to the circling cue without
   repeating it.

## Open points for the architect

- **The fallen foe:** cut, as above (recommended), or a render-only
  `targetDown` on the hit from the target's `knockdownRemaining`, the
  shape of `casterDown` (#5503), which would let the smash on the
  fallen show without a payoff. Its own developer's card if wanted.
- **The slice cut:** G1 the standing blows (6), G2 the smashes on the
  fallen (5), as above.

## Out of scope

- Board F (#5545, slices #5553, #5554); Strength boards A, B and C;
  Axe boards D and E (#5507, #5527); the other Warrior lines
  (Swordsmanship, Tactics, no attribute).
- The renderer's own pieces: the weapon pose and hammer shake, attack
  star, lying pose, crit tint and slide, condition cues, stance ring
  and fade, lock layer and floats.
- Study "intent", sound, mechanics and game code.
