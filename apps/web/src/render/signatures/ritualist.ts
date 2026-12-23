/** The Ritualist's signature looks (#5330): one table per profession, see skill-signatures.ts. */

import type { SignatureTable } from "../skill-signatures.js";
import { ashItem } from "../spirit-ashes.js";
import { BINDING_RITUAL, SPIRIT_BIND } from "../spirit-bindings.js";
import {
  ARMOR_OF_UNFEELING,
  BINDING_CHAINS,
  DULLED_WEAPON,
  MIGHTY_WAS_VORIZUN,
  SIGNET_OF_GHOSTLY_MIGHT,
} from "../spirit-hexes.js";
import { AGONY_PINCH, SPIRIT_GATHER } from "../spirit-channel.js";
import {
  BOON_PAYOFF,
  GIFT_PAYOFF,
  giftEnchantment,
  GROWTH_SHARDS,
  HAND_GATHER,
  REMEDY_CLEANSE,
} from "../spirit-gifts.js";
import { guardSpell } from "../spirit-guards.js";
import {
  CAUTERY_SIGNET,
  DRAW_SPIRIT,
  FLESH_OF_MY_FLESH,
  HAND_CAST,
  handHeal,
  SPIRIT_TRANSFER,
} from "../spirit-heals.js";
import { MEND_PULSE } from "../spirit-menders.js";
import { DEATH_PACT, SPIRITLEECH } from "../spirit-pacts.js";
import {
  CARETAKER_STRIKE,
  CLAMOR_SPREAD,
  LAMENTATION,
  PAINFUL_BOND,
  RENEWING_SURGE,
} from "../spirit-rest.js";
import { OFFERING_OF_SPIRIT, restItem } from "../spirit-rest-ashes.js";
import { riderSpell } from "../spirit-riders.js";
import {
  CONSUME_SOUL,
  FEAST_OF_SOULS,
  LEE_SA_DROP,
  LORD_PRICE,
  LORD_WORN,
  RECLAIM_ESSENCE,
  RUPTURE_SOUL,
  SPIRIT_TAKE_CAST,
  SPIRIT_TAKEN,
  SPIRIT_TO_FLESH,
} from "../spirit-spends.js";
import {
  BOON_STRIKE,
  HAND_STRIKE,
  RAGE_PULSE,
  RAGE_RING,
  RIFT_SHARDS,
  SPIRIT_RIFT,
  SPIRIT_SIPHON,
} from "../spirit-strikes.js";
import { WEAPON_LAY, weaponSpell } from "../spirit-weapons.js";

export const RITUALIST_SIGNATURES: SignatureTable = {
  // Communing board A, the holders (#5511): the bind; the spirit's looks are keyed on its body.
  "ritualist.shelter": BINDING_RITUAL,
  "ritualist.union": BINDING_RITUAL,
  "ritualist.displacement": BINDING_RITUAL,
  "ritualist.earthbind": BINDING_RITUAL,
  "ritualist.soothing": BINDING_RITUAL,
  // The shooters and Restoration (#5512): the bind; the lands and the burst read their messages.
  "ritualist.pain": BINDING_RITUAL,
  "ritualist.anguish": BINDING_RITUAL,
  "ritualist.shadowsong": BINDING_RITUAL,
  "ritualist.dissonance": BINDING_RITUAL,
  "ritualist.disenchantment": BINDING_RITUAL,
  "ritualist.wanderlust": BINDING_RITUAL,
  "ritualist.restoration": BINDING_RITUAL,
  // Communing board B, the weapon spells (#5555): the lay, the cuff and band on the bearer, the shed.
  "ritualist.brutal-weapon": weaponSpell("brutal"),
  "ritualist.ghostly-weapon": weaponSpell("ghostly"),
  "ritualist.guided-weapon": weaponSpell("guided"),
  "ritualist.sundering-weapon": weaponSpell("sundering"),
  "ritualist.vital-weapon": weaponSpell("vital"),
  "ritualist.weapon-of-quickening": weaponSpell("quickening"),
  // The hexes and the odd ones (#5556): each at its own seat, on the same kit.
  "ritualist.binding-chains": BINDING_CHAINS,
  "ritualist.dulled-weapon": DULLED_WEAPON,
  "ritualist.armor-of-unfeeling": ARMOR_OF_UNFEELING,
  "ritualist.mighty-was-vorizun": MIGHTY_WAS_VORIZUN,
  "ritualist.signet-of-ghostly-might": SIGNET_OF_GHOSTLY_MIGHT,
  // Restoration board C, the menders (#5570): the bind; the two that heal one ally at a time thread
  // their pulse along the ground, Life's rain reads its own message.
  "ritualist.recuperation": BINDING_RITUAL,
  "ritualist.life": BINDING_RITUAL,
  "ritualist.preservation": { cast: SPIRIT_BIND, impact: MEND_PULSE },
  "ritualist.rejuvenation": { cast: SPIRIT_BIND, impact: MEND_PULSE },
  "ritualist.recovery": BINDING_RITUAL,
  // Restoration board C, the weapon spells (#5571): board B's lay, the guard across the blade, the
  // shed; the steal backs and Shadow's blind read their messages.
  "ritualist.weapon-of-warding": guardSpell("warding"),
  "ritualist.spirit-light-weapon": guardSpell("light"),
  "ritualist.weapon-of-remedy": guardSpell("remedy"),
  "ritualist.vengeful-weapon": guardSpell("vengeful"),
  "ritualist.xinraes-weapon": guardSpell("xinrae"),
  "ritualist.resilient-weapon": guardSpell("resilient"),
  "ritualist.weapon-of-shadow": guardSpell("shadow"),
  // Restoration board D, the paying ashes (#5603): the urn in the off hand, told by lid and tag; the
  // drop tips it unlit and its message pays at the bodies it hit.
  "ritualist.protective-was-kaolai": ashItem("kaolai"),
  "ritualist.generous-was-tsungrai": ashItem("tsungrai"),
  "ritualist.defiant-was-xinrae": ashItem("xinrae"),
  "ritualist.blind-was-mingson": ashItem("mingson"),
  "ritualist.pure-was-li-ming": ashItem("liming"),
  "ritualist.resilient-was-xiko": ashItem("xiko"),
  "ritualist.lively-was-naomei": ashItem("naomei"),
  // Restoration board D, the held ashes and the odd two (#5604): three urns whose drop pays nothing,
  // Khanhei's bite at each attacker; the pact's chain and link on the ally, the leech's hook on a spirit.
  "ritualist.tranquil-was-tanasen": ashItem("tanasen"),
  "ritualist.vengeful-was-khanhei": ashItem("khanhei"),
  "ritualist.vocal-was-sogolon": ashItem("sogolon"),
  "ritualist.death-pact-signet": DEATH_PACT,
  "ritualist.spiritleech-aura": SPIRITLEECH,
  // Restoration board E, the hand heals (#5618): the spout off the hand, the run along the floor, the
  // climb where a heal landed; one helper each, keyed on a frame field.
  "ritualist.mend-body-and-soul": handHeal("mend-body-and-soul"),
  "ritualist.spirit-light": handHeal("spirit-light"),
  "ritualist.wielders-boon": handHeal("wielders-boon"),
  "ritualist.mending-grip": handHeal("mending-grip"),
  "ritualist.soothing-memories": handHeal("soothing-memories"),
  "ritualist.ghostmirror-light": handHeal("ghostmirror-light"),
  // Restoration board E, the costly hands (#5619): the raise, the drain, the arrival and the sear.
  "ritualist.flesh-of-my-flesh": FLESH_OF_MY_FLESH,
  "ritualist.spirit-transfer": SPIRIT_TRANSFER,
  "ritualist.draw-spirit": DRAW_SPIRIT,
  "ritualist.cautery-signet": CAUTERY_SIGNET,
  // Channeling board F, the spirits (#5635): Gaze of Fury lays its chain along the facing to the
  // spirit it turns, the three binds; Agony pinches each foe a pulse hurt, the signet gathers ash
  // into its caster's hand on Energy. The shots, the burst and the turn read their messages.
  "ritualist.gaze-of-fury": { cast: WEAPON_LAY },
  "ritualist.bloodsong": BINDING_RITUAL,
  "ritualist.destruction": BINDING_RITUAL,
  "ritualist.agony": { cast: SPIRIT_BIND, impact: AGONY_PINCH },
  "ritualist.signet-of-spirits": { impact: SPIRIT_GATHER },
  // Channeling board F, the weapon spells (#5636): board B's lay (Aggression's wrap round its own
  // wrist), one plain band, the two-link cuff and the tag; Splinter's shards, the two cuts and the
  // nightmare steal read the riders' messages.
  "ritualist.weapon-of-aggression": riderSpell("aggression"),
  "ritualist.splinter-weapon": riderSpell("splinter"),
  "ritualist.warmongers-weapon": riderSpell("warmongers"),
  "ritualist.wailing-weapon": riderSpell("wailing"),
  "ritualist.nightmare-weapon": riderSpell("nightmare"),
  "ritualist.weapon-of-fury": riderSpell("fury"),
  // Channeling board G, the hand strikes (#5646): the Ritualist throws the shard herself, the
  // release at the hand and the shard in the foe; Essence Strike's gather on Energy, Gaze from
  // Beyond's band on Blind. Spirit Burn's Burning is the renderer's; the other two have no payoff.
  "ritualist.spirit-burn": { cast: HAND_CAST, impact: HAND_STRIKE },
  "ritualist.essence-strike": { cast: HAND_CAST, impact: HAND_STRIKE },
  "ritualist.gaze-from-beyond": { cast: HAND_CAST, impact: HAND_STRIKE },
  "ritualist.channeled-strike": { cast: HAND_CAST, impact: HAND_STRIKE },
  "ritualist.wielders-strike": { cast: HAND_CAST, impact: HAND_STRIKE },
  // Channeling board G, past the foe (#5647): Boon's climb at each spirit it healed; the rift in the
  // ground, its shards out of the lens from the burst message; the rage ring at the bearer's hem,
  // its shards from the ring on each pulse; the siphon's take at a spirit and its run to the hand.
  "ritualist.spirit-boon-strike": { cast: HAND_CAST, impact: BOON_STRIKE },
  "ritualist.spirit-rift": { cast: HAND_CAST, groundPulse: SPIRIT_RIFT, impact: RIFT_SHARDS },
  "ritualist.ancestors-rage": { cast: HAND_CAST, onBody: RAGE_RING, impact: RAGE_PULSE },
  "ritualist.spirit-siphon": { cast: HAND_CAST, impact: SPIRIT_SIPHON },
  // Channeling board H, the hexes and the hand strikes (#5660): board B's pin at a seat each, the
  // yoke, the drag and the tap, each hex's payoff on its own iron; Clamor's spread out of the struck
  // foe and Caretaker's climb at the caster on board G's hand strike.
  "ritualist.painful-bond": PAINFUL_BOND,
  "ritualist.lamentation": LAMENTATION,
  "ritualist.renewing-surge": RENEWING_SURGE,
  "ritualist.clamor-of-souls": { cast: HAND_CAST, impact: CLAMOR_SPREAD },
  "ritualist.caretakers-charge": { cast: HAND_CAST, impact: CARETAKER_STRIKE },
  // Channeling board H, the ashes and the offering (#5661): the mallet, the crescent and the blade on
  // board D's urn, its cast, hold and unlit drop; the drop message's shard in each foe hurt and board
  // A's pin at each foe knocked. Offering's gather on Energy and its price on the Health it paid.
  "ritualist.grasping-was-kuurong": restItem("kuurong"),
  "ritualist.cruel-was-daoshen": restItem("daoshen"),
  "ritualist.destructive-was-glaive": restItem("glaive"),
  "ritualist.offering-of-spirit": OFFERING_OF_SPIRIT,
  // Spawning Power board I, the shell and the quiet ones (#5671): the forming onto the shoulders,
  // the beaded shell and the half shell on board B's dome, the tag row, the armed state, the shed;
  // Channeling's gather on Energy.
  "ritualist.spirit-channeling": { ...giftEnchantment("channeling"), impact: SPIRIT_GATHER },
  "ritualist.sight-beyond-sight": giftEnchantment("sight"),
  "ritualist.ghostly-haste": giftEnchantment("haste"),
  "ritualist.spirits-strength": giftEnchantment("strength"),
  "ritualist.renewing-memories": giftEnchantment("memories"),
  // Spawning Power board I, the creation triggers and the spirit (#5672): the split shell, each
  // paying on its trigger's own message at its hits: Boon's climb and gather, Growth's upright
  // shards, Gift's climb and counted cleanse. Empowerment is board A's aura spirit.
  "ritualist.boon-of-creation": { ...giftEnchantment("boon"), impact: BOON_PAYOFF },
  "ritualist.explosive-growth": { ...giftEnchantment("explosive"), impact: GROWTH_SHARDS },
  "ritualist.spirits-gift": { ...giftEnchantment("gift"), impact: GIFT_PAYOFF },
  "ritualist.empowerment": BINDING_RITUAL,
  // Spawning Power board I, the weapon-spell hands (#5673): Renewal is board C's guard with the
  // return, its gather at the bearer's hand on its rider; Zeal's gather at her hand and Remedy's
  // counted cleanse on the ally, each on its trigger's own message, under the half shell.
  "ritualist.weapon-of-renewal": guardSpell("renewal"),
  "ritualist.wielders-zeal": { ...giftEnchantment("zeal"), impact: HAND_GATHER },
  "ritualist.wielders-remedy": { ...giftEnchantment("remedy"), impact: REMEDY_CLEANSE },
  // Spawning Power board J, the spent spirits (#5681): board E's hand cast, then one spend at the
  // spirit the message destroyed last, level and out under its wind, and each payoff at its hits:
  // Rupture's shards thrown from the spend and its band, the climbs, Consume's take, Reclaim's gather.
  "ritualist.rupture-soul": { cast: HAND_CAST, impact: RUPTURE_SOUL },
  "ritualist.spirit-to-flesh": { cast: HAND_CAST, impact: SPIRIT_TO_FLESH },
  "ritualist.feast-of-souls": { cast: HAND_CAST, impact: FEAST_OF_SOULS },
  "ritualist.reclaim-essence": { cast: HAND_CAST, impact: RECLAIM_ESSENCE },
  "ritualist.consume-soul": { cast: HAND_CAST, impact: CONSUME_SOUL },
  // Spawning Power board J, the signets and the lords (#5678): Creation's gather on Energy; Binding's
  // lay, then the chain snapped taut to the spirit it took, a stake at its feet, and the price;
  // Doom's plain strike; the lords' iron at the casting hand, the lead and the twist, laid or dropped.
  "ritualist.signet-of-creation": { impact: SPIRIT_GATHER },
  "ritualist.signet-of-binding": { cast: SPIRIT_TAKE_CAST, impact: SPIRIT_TAKEN },
  "ritualist.doom": { cast: HAND_CAST, impact: HAND_STRIKE },
  "ritualist.ritual-lord": { onBody: LORD_WORN, impact: LORD_PRICE },
  "ritualist.soul-twisting": { onBody: LORD_WORN },
  // Spawning Power board J, the last ashes (#5679): 7D1's urn with the pip, the tuning fork and the
  // crossed stakes; Lee Sa's drop gathers at the holder's hand on its own message's Energy.
  "ritualist.energetic-was-lee-sa": { ...ashItem("leesa"), impact: LEE_SA_DROP },
  "ritualist.attuned-was-songkai": ashItem("songkai"),
  "ritualist.anguished-was-lingwah": ashItem("lingwah"),
};
