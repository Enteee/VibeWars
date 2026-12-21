/** The Ritualist's signature looks (#5330): one table per profession, see skill-signatures.ts. */

import type { SignatureTable } from "../skill-signatures.js";
import { BINDING_RITUAL } from "../spirit-bindings.js";
import {
  ARMOR_OF_UNFEELING,
  BINDING_CHAINS,
  DULLED_WEAPON,
  MIGHTY_WAS_VORIZUN,
  SIGNET_OF_GHOSTLY_MIGHT,
} from "../spirit-hexes.js";
import { weaponSpell } from "../spirit-weapons.js";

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
};
