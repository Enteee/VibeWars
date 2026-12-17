# Holy: Healing Prayers direct heals: signature study (Monk slice 3, board A)

The third Monk slice of the signature skill visuals
([#5273](https://github.com/Enteee/VibeWars/issues/5273),
[ADR-0070](../adr/0070-signature-skill-visuals.md)), board A of three: the
thirteen Healing Prayers skills that heal one target now. Board B will be
the worn enchantments (Healing Breeze, Mending, Vigorous Spirit and the
rest), board C the party heals, the ground areas, the signets and the
resurrections. Row 0 is what this board adds to the Holy family language
of the [smiting](5273-holy-smiting-study.md) and
[statuses](5273-holy-statuses-study.md) boards. Each skill then has a row
of four beats: the cast, the land, the settle, and the case that tells the
skill apart, or its miss. Row 14 puts the kit on the three palest shipped
floors, row 15 on the hall flagstone with the close-up, a 4v4 at game zoom
and the reduced-motion stills, and row 16 proves the four lights, the two
threads, the three mouths and hands, and the kiss beside a brand read
apart.

![Holy healing study](5273-holy-healing-study.png)

`node scripts/assets/5273-holy-healing-study.mjs` regenerates the board.
1.4 px per unit, bodies of radius 14 (`ACTOR_RADIUS`), Monk left in the
friend blue ring, ally right in the same ring: both bodies are friends on
this board, which is the first thing a heal's look has to survive. The
renderer's bands are drawn in: brass ring at r+2.5..r+4, health bar at
r+8..r+12, cast bar at r+15..r+19. The shapes are in `holy-mend-vocab.mjs`
on top of `holy-status-vocab.mjs` and `holy-study-vocab.mjs`, so the later
Holy boards draw the same light.

## Family language, continued

Smiting light **strikes**: a hard-edged shaft onto the feet with a crisp
ring on the ground. Healing light **pours**: the same gold from the same
sky, but soft, wider than it is bright, and it lands on the **chest**, not
the feet, because it goes into the body. Nothing rings the ground; the warm
edge `#a87a2a` that steps every Smiting shape is kept off the pour on
purpose. At game zoom, edged reads as damage and soft reads as help.

- **The pour** (row 0, first panel). Three soft bands, core `#fffaf0`
  inside light `#ffe9b0`, 44 units tall, no edge, with the brass ring and
  the health bar drawn over it: the pour is sky, like the ray, and may
  stand above the bar.
- **The ladder** (second panel). The pour's width is the heal's size: 7
  units at 70 health, 14 units at 150 and over, straight between. Orison
  70, Whisper 88, Healing Light 104 and Heal Other 151 are 7, 8.6, 10 and
  14 units wide. Only the width changes, so a bigger heal is a wider light
  at any zoom.
- **Where the light goes** (third panel). A bloom of 7 units at the heart,
  gold motes `#ffd978` rising along the skin (the renderer's heal-rise in
  this family's colour), and a pool `#f0d890` under the feet with no edge.
  Nothing is worn past r+6 afterwards: a heal leaves no mark.
- **The two hands** (fourth panel). The cast glow on the weapon hand is
  every cast's start and the only place the warm edge appears. The banked
  hand is a dark disc with a gold rim `#e8c060` in the weapon-hand place,
  the mark of a Monk whose own heals a skill disabled; its rim thins as the
  time runs out.

## The thirteen

Numbers are the catalog's, times are what the captions show. A heal is
0.6 s on the target.

1. **Orison of Healing**. The plain pour, 7 units, 1 s cast. The baseline
   every other row varies.
2. **Word of Healing** (elite). Two soft arcs ripple from the Monk's
   mouth during the cast; the land is an 8-unit pour with the word's two
   arcs at full. When the bonus lands (the ally under half health; a
   second heal in the catalog) the word goes to three arcs with a white
   outer ring and the pour is the ladder's top, 14 units, for 179: a foe
   reads who said it and how much it was worth.
3. **Dwayna's Kiss**. The ally's ring lights white as one and six motes
   rise off it to the chest: the light comes up from what the ally wears,
   not down from the sky. Then the pour, sized to the total (two marks,
   126, 12 units; a clean ally, 56, 7 units). The marks stay, nothing is
   removed, and nothing is lit per mark: the renderer sees the heal's
   amount at an impact and no statuses, so the width is the count.
4. **Heal Other**. The ladder's top, 14 units, ten motes, the biggest
   bloom. The hand glow always points away from the Monk, who cannot be the
   target. Beside an Orison on the next ally the width is the only
   difference, and the crowd row proves it is enough.
5. **Cure Hex**. The hex's violet mark rises out of its slot as a pane,
   as in Smite Hex, and the halo is gone; the pane shatters upward and the
   pour comes down through the shards, 8.6 units for 86. Removal first, heal
   second. The miss: no hex, the sky brightens a touch over the ally, and
   nothing comes down.
6. **Words of Comfort**. Words again, then no column: the light wraps the
   ally's shoulders as one soft arc, a shawl, with the pool under the feet.
   On a conditioned ally a second white arc lies inside the first. The
   shawl fades upward; the condition stays.
7. **Healing Whisper**. No sky. Seven motes on a thread from the Monk's
   hand to the ally's ear and a white point where they arrive, a 5-unit
   bloom and no column. Its 1 s recharge means two threads in flight never
   read as a spike. The dashed half-range ring is the study's; the game
   shows none.
8. **Jamei's Gaze**. A bright point forms over the Monk's head, the eye.
   The same 14-unit light as Heal Other comes down at a slant from the eye
   to the ally's chest, not from the sky overhead. Where the light comes
   from is the only difference between the two 151s.
9. **Glimmer of Light** (elite). A four-point star at the chest, white
   heart, gold arms 9 units, no pour, no pool, fading 0.15 s later with four
   motes. Two glints in two seconds is how the elite is played, and two
   stars read as two heals.
10. **Healing Light** (elite). A 10-unit pour, and if the ally was
    enchanted three motes leave the chest on a thread back to the Monk's
    hand: the Smiting board's energy thread, same motes, same count. The
    thread is the whole tell, and it points at the Monk.
11. **Ethereal Light**. The pour at a third of its light with a wavering
    dashed outline and motes drifting inside it: a column you can see
    through. Interrupted (the strikes board's snap on the Monk), the column
    never reaches the chest and comes apart into motes drifting sideways
    and down, with no pool.
12. **Gift of Health**. The light gathers into a bright bundle on the
    Monk's palm with its own motes before it is given, then a 12-unit pour
    on the ally. The settle also prices the Monk: the banked hand appears
    where the cast glow was, for a fixed 6 s from the land. It is the same mark for Light of
    Deliverance and Healing Burst on board C.
13. **Healing Touch**. Touch range, so the ally is adjacent. No sky, no
    thread: a flash where the palm meets the shoulder with motes thrown off
    it, and an 8-unit bloom, one size up from Orison's, because the doubled
    Divine Favor is in it. Out of reach the cast bar starts and the Monk
    walks; the skill fires only on contact.

## Apart from each other

Row 16 at 2.4x. The pour is soft bands onto the chest, help. The glint is
a star at the chest, fast help. The ray is hard steps onto the feet, edged,
harm. The two threads go opposite ways: a whisper from hand to ear with
seven motes, Healing Light's return from chest to hand with three. Word of
Healing's arcs, Words of Comfort's two arcs (the banked hand beside them is
an earlier Gift's), and Gift of Health's bundle on the palm are three
different mouths and hands. The kiss lights the ally's ring white and lifts
motes off it, the brand in its slot untouched; the statuses board's Scourge
beside it is the same brand, unlit and still.

## Pale floors

The heavenly ground `#e8dfc8`, snow `#7d8a8e` and wet sand `#878472` (row
14). The pour has no edge by design, and on the heavenly ground it is the
floor's value: the white heart of the shaft, the bloom and the glint's star
carry, the pool vanishes. On snow the grey-blue floor warms the gold and
the pool is faint but there; on wet sand the pour's bands still step
against the floor and the pool is the first to go. The banked hand's dark
disc holds on every floor.

## Dark floors

Training Ground grass `#353926` and the hall flagstone `#3a3834` (row 15).
Light on dark is this family's easy case: every band of the pour and the
whole pool read.

## Reduced motion

Still frames: a heal is its land frame, the full pour standing on the
chest with the bloom and the pool, no motes and no fade; it stays for the
heal's 0.6 s, then cuts. The glint is its star at full, the whisper its
thread with the motes standing on it, the touch its flash.

## For the renderer

- A heal is `cast` plus `impact`, keyed on the skill id at the ally;
  `caster` on the frame is the Monk's hand. Nothing here is `onBody` and
  nothing is worn past the settle, so no snapshot status is read.
- Three render-only fields on `ImpactHit`, all from events the combat
  message already carries and `signatureStrikeOf` in `combat-feedback.ts`
  drops today (no wire change): `healed` becomes a count of the body's
  `heal` events, as `damage` is a count of its damage events (two for a
  bonus heal); `healedFor` is their summed `amount`; `removed` is a count
  of its `status-removed` events. Art that tests `healed: true` today
  reads `healed > 0`. With them, the `skill-used` event's target becomes
  a hit with nothing on it, so a heal that did nothing still has a body to
  draw on.
- A heal that applied nothing sends no heal event: `applyHeal` returns
  before the event on a full-health or dead ally. Orison, Heal Other, the
  Kiss and the rest then show the cast and a faint pour on the skill-used
  hit (`healed === 0`): the ladder's bottom width, 7 u, at a third of its
  light, no bloom, no motes, no pool. The light came and found nothing to
  fill. Without that hit they show the cast alone.
- The ladder is `healedFor`, per hit: 7 u at 70, 14 u at 150 and over,
  straight between. It reads what the heal did, not what the skill was
  worth: a big heal on a nearly full ally pours thin, on purpose. The
  width is the health that moved.
- Word of Healing's bonus is a second heal event in the catalog (`if
target-health-below 0.5`): `healed === 2` is the three arcs and the
  white ring, and the width follows `healedFor` on its own. The art never
  reads the ally's health.
- Words of Comfort's conditioned ally is the same shape (`if target-has
condition`, a second heal): `healed === 2` is the inner white arc. The
  art never reads the ally's statuses. If the first heal
  tops the ally off, the bonus applies nothing, there is no second event
  and the inner arc does not show: rare, and accepted. Word of Healing's
  three arcs go the same way.
- Cure Hex: `removed >= 1` is the pane and the shards, `healed >= 1` the
  pour that follows; a hex taken off a full-health ally is the pane
  without the pour. The miss is the skill-used hit with `removed === 0`:
  the sky brightens, nothing comes down. The pane is the generic violet brand,
  not the hex that rose; the halo going is the status row's own doing.
- Dwayna's Kiss is fixed art: the ring at r + 3.25 u lit white and six
  motes off it to the chest, then the ladder's pour. Nothing is lit per
  mark, because the frame sees no statuses; the count is in the width.
- The banked hand is Gift of Health's own `impact` art, drawn at `caster`
  for a fixed 6 s from the land (the catalog's `disable-own-skills`,
  `seconds: { flat: 6 }`), the rim thinning with the frame's `age`; its
  `life` is 6 s for the hand alone, and it goes when `caster` is
  `undefined`. No disable event is read and no other player's recharges
  are needed. Words of Comfort never banks a hand: row 16's is an earlier
  Gift's, in the beat for the comparison only. Board C's Light of
  Deliverance and Healing Burst reuse the mark with their own flat seconds.
- Healing Light's thread is `ImpactFrame.energy`, the caster's gain.
  Ethereal Light's interrupt is the cast art's (the strikes board's snap
  on the Monk); the impact never plays.
- The pour and the motes are `paintAir`, the pool `paintGround`; nothing
  worn past r+6; bounds reach 44 u above the chest for the pour and 40 u
  for the miss's brightening.

## Out of scope

Boards B and C of this slice (the worn Healing Prayers enchantments; the
party heals, ground areas, signets and resurrections), Protection and
Divine Favor, the renderer's green heal number, mechanics and sound.
