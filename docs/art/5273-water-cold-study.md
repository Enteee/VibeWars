# Wind Prayers, board I: the cold and the mending (#5999)

Board: `5273-water-cold-study.png`, drawn by
`scripts/assets/5273-water-cold-study.mjs` with
`scripts/assets/water-cold-vocab.mjs`, on board H's `water-wind-vocab.mjs`.
Values at rank 12.

## Family language

**The ruling (Q352, operator, 2026-12-25): Wind Prayers are the Water
family.** Board H (`5273-water-winds-study.md`) says what that is on a
Dervish: a wind of mist with a teal shade, a collar on the shoulders, and no
facets except where a hit deals cold. This board adds what the wind carries.

- **The cold bites the collar.** Each worn cold does one thing to H's band.
  There is never a second collar.
- **The cold rides out on a closed ring** with ice standing on it, and lands
  as three shards stuck in the near rim, H's from Whirling Charge.
- **The cold melts to mend.** A heal is meltwater: a body fills from the feet
  with clear water, a white wave on top, and drains.

## The eleven

| skill                     | worn                              | at the cast                                                                         | later                                                            |
| ------------------------- | --------------------------------- | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Grenth's Aura             | five dark fangs under the collar  | a ring to 40 u, its fangs pointing home; a dark thread back from each foe, 300 ms   | a scythe hit: the same thread, no ring. The end: unwinds         |
| Grenth's Fingers          | two white icicles down each flank | the ice ring to 81 u, shards in each foe                                            | the end: a ribbon to each nearby foe, a dark mote per condition  |
| Rending Aura              | two cuts through the collar       | the same ring and shards                                                            | a downed foe stripped: the sliver. The end: ribbons, a split rim |
| Mystic Twister            | none                              | three arms of mist with ice in them, a third of a turn, 250 ms to 81 u; shards      | none                                                             |
| Winds of Disenchantment   | none                              | the grains, then the ice ring, shards, and a sliver off each foe that lost one      | none                                                             |
| Test of Faith             | none                              | a fan of five shards in the near rim; a sliver off, or a rime cap on a bare foe     | none                                                             |
| Natural Healing           | none                              | the waterline to over the chest: 300 ms up, 250 held, 300 down                      | none                                                             |
| Pious Restoration         | none                              | the waterline, the grains if one was spent, a dark drop run off the hip for the hex | none                                                             |
| Mystic Healing            | none                              | the waterline to the waist and two ripples, on her and each enchanted ally          | none                                                             |
| Dwayna's Touch            | none                              | water from her hand to the ally's near shoulder, 150 ms, then the ally's waterline  | none                                                             |
| Signet of Pious Restraint | none                              | a rime cuff round both ankles, 300 ms, and the grains if one was spent              | none                                                             |

## Decisions on the open points

1. **A Water heal is meltwater.** It has a surface and it fills upward. The
   line stands at one height per skill, so it never tells an amount. Mystic
   Healing is smaller, to the waist, and two ripples under every healed body
   say it was one cast; nothing travels between them. An ally with no
   enchantment shows nothing. Dwayna's Touch uses the hand: the water crosses
   the short gap from it, and her own body stays dry.
2. **The spend by a spell is B's ring of grains**, unchanged: a prayer paid
   looks the same whoever asks for it. What it bought is Water's: the ice
   ring, the washed-off hex. With nothing to spend there are no grains, and
   Winds of Disenchantment is only a low puff at her feet. The signet's faster
   recharge has no event and no mark; the skill bar shows it.
3. **A cast is a closed ring, an end is straight ribbons**, the rule of boards
   C and H, so the two are never confused under one id. Grenth's Aura takes,
   so its ring's fangs point inward and it leaves threads, not shards. Cracked
   Armor, Crippled, Dazed and the moved conditions keep their own looks.
4. **The three worn colds** each have a sign: dark fangs, white icicles, cuts.
   They can all be worn at once, so none share. Rending Aura's strip is Scythe
   Mastery's sliver alone; the attack skill's signature is the impact.
5. **Adrenaline has no mark**, the bar shows the cost. The doubled Twister has
   none either: an amount never drives a look, and the brass ring already says
   she is enchanted.
6. **The stack**: one collar, each sign in its place (§ The stack).

## For the renderer

Read at `c0fd6ebf5b`. The worn signs join H's collar through its one owner.

| what                             | hook     | keys on                                                                                          |
| -------------------------------- | -------- | ------------------------------------------------------------------------------------------------ |
| the three signs, their unwinding | `onBody` | `worn`, `startedAt`, and an `end`                                                                |
| the cast of the three            | `impact` | `casterApplied` holds the status id, at the cast only                                            |
| Grenth's Aura, a scythe hit      | `impact` | `casterApplied` empty, a hit with `damage`                                                       |
| Grenth's Fingers, the end        | `impact` | `casterRemoved` for the motes, each hit's `applied` for where they land                          |
| Rending Aura, the strip          | `impact` | a hit's `removedEnchantments`; needs `removalHits`                                               |
| Rending Aura, the end            | `impact` | a hit's `applied` holds `cracked-armor`                                                          |
| Mystic Twister                   | `impact` | the message's area; shards on a hit's `damage`                                                   |
| Winds of Disenchantment          | `impact` | `casterRemoved` for grains and ring, `damage` and `removedEnchantments` per hit; empty, the puff |
| Test of Faith                    | `impact` | `damage`; `removedEnchantments` for the sliver, `applied` holds `dazed` for the cap              |
| the heals                        | `impact` | a hit's `healed`                                                                                 |
| Pious Restoration                | `impact` | also `casterRemoved`, and her own hit's `removedHexes`; needs `removalHits`                      |
| the signet                       | `impact` | a hit's `applied` holds `crippled`; `casterRemoved` for the grains                               |

- **A steal is the foe's `damage`**, not `healthLost` (`signatureStrikeOf`,
  `combat-feedback.ts:397`), with a `heal` on her. At full Health she gets no
  heal event, so draw the thread on the foe's hit alone.
- **The riders are messages of their own** (`applyRiders`,
  `weapon-attack.ts:1002`): Grenth's Aura's steal and Rending Aura's strip are
  not on the swing's hit. A strip alone makes no hit unless the art sets
  `removalHits`.
- **She can be a hit of her own message**: `marked` once her status has a look
  (`combat-feedback.ts:435`), or `healed` by a steal. Threads, shards and
  ribbons skip the caster.
- **Only Mystic Twister has a `skill.area`.** The other rings draw from
  `casterFeet`, at `AREA_ADJACENT` for Grenth's Aura and `AREA_NEARBY` for the
  rest, and `bounds` covers them. With no foe near, the ring plays alone.
- **A heal at full Health sends no event** (`effects.ts:708`), so no water is
  drawn. Pious Restoration at full Health still shows the grains and the drop,
  which is why it needs `removalHits`.
- **Dwayna's Touch** counts the enchantments on **her** (`on: "caster"` in the
  catalogue). A hit's `enchantments` is the target's own count: do not use it.
  With none on her there is no heal and no event.
- **Grenth's Fingers' end** (`transfer-conditions-to-area`, `effects.ts:2658`)
  is a `status-removed` on her and a `status-applied` on each nearby foe per
  condition. With no foe near or no condition on her there is no message.
- **Winds of Disenchantment with nothing to spend** hits nobody. It is cast on
  herself, so `playsAtCaster` plays it at her.

Slices, lane `area:render-5`, after H's: **I1** the three worn colds with
their casts, answers and ends, and the three cold spells (6); **I2** the
waterline, the four heals and the signet (5).

### Gaps, named

None is wanted as a wire change. The signet's faster recharge has no event,
and the skill bar shows it. Whose enchantments Dwayna's Touch counted is not
on the message, and nothing here draws the count.

## Beside boards

- **Wind Prayers H** (`5273-water-winds-study.md`): the collar, the ribbons,
  the motes and the shard.
- **Water strikes** (`5273-water-strikes-study.md`): the Elementalist's ice.
- **Scythes** (`5273-steel-scythes-study.md`, `5273-steel-releases-study.md`):
  the sliver and the ring of grains.
- **Heals**: `5273-holy-healing-study.md`, `5273-spirit-heals-study.md`.

## The Wind Prayers board plan

I's row in H's plan is confirmed: eleven, none moved. With H's thirteen, Wind
Prayers is complete.

## Reads apart

- **Three heals** (row 10): Water fills from the feet and has a surface. Holy
  pours from the sky and has no edge. The Ritualist's climbs too, but as dark
  ash gathering in to a thread at the chest.
- **From the Elementalist's ice**: that bursts on the body and flies out. Hers
  is stuck in the side she stands on, pointing in.
- **From Holy's flash on the same body** (Mysticism board E, #5986, not merged
  yet): a ring with ice standing on it against light with no edge.
- **A D/Mo**: the Healing Prayers lamp keeps the heart side and burns above
  the water.
- **At game zoom** icicles, waterline, shards and cuff read at once. The fangs
  and the cuts need a look, and the icons name them.

## The stack

Row 11. The signs belong to the collar and stay put at all eight facings; only
H's talon and tail turn. Earth's hem keeps the south, and nothing reaches the
bar line (r+8). With three colds and four winds at once the fangs are lost
first, on Piety's fold. When Winds of Disenchantment spends one, its sign
leaves the collar and the rest stay; if it was Rending Aura, its own ribbons
follow the ring. The rings and the Twister's arms lie on the ground, under
every body.

## Floors

Row 12. River ice is the risk, white on ice: the teal line holds the ring and
the ripples. On wet sand the ripples are the palest mark. On grass and in the
hall everything is at full strength. Marks on a body do not meet the floor.

**Load** (row 13): in an 8v8 with three Dervishes casting at once, a ring and
two twisters lie under the bodies and are gone in 400 ms. Shards on one foe do
not add up.

## Reduced motion

The ring stands whole at its reach for 150 ms and the shards are in at once.
The Twister stands at full reach, not turning. An end is one still frame of
the loose collar with the motes already at each foe's rim, 300 ms, and no
ribbons. A heal stands full for 400 ms and is gone. A steal is its thread,
whole, and the washed-off hex one low drop.

## Out of scope

Any `.ts` under `apps/web/src/render`; catalogue, status or wire changes; H's
winds; the looks of Cracked Armor, Dazed and Crippled; the brass ring; the
Scythe, Earth and Mysticism boards. Player docs: none, an art study.
