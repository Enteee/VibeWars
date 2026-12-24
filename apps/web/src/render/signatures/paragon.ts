/** The Paragon's signature looks (#5330): one table per profession, see skill-signatures.ts. */

import type { SignatureTable } from "../skill-signatures.js";
import { CAUTERY_SIGNET } from "../spirit-heals.js";
import {
  BARBED_SPEAR,
  BLAZING_SPEAR,
  CHEST_THUMPER,
  CRUEL_SPEAR,
  DISRUPTING_THROW,
  HARRIERS_TOSS,
  HOLY_SPEAR,
  MAIMING_SPEAR,
  MERCILESS_SPEAR,
  MIGHTY_THROW,
  SLAYERS_SPEAR,
  SPEAR_OF_LIGHTNING,
  SPEAR_OF_REDEMPTION,
  STUNNING_STRIKE,
  SWIFT_JAVELIN,
  UNBLOCKABLE_THROW,
  VICIOUS_ATTACK,
  WEARYING_SPEAR,
  WILD_THROW,
} from "../steel-spears.js";

export const PARAGON_SIGNATURES: SignatureTable = {
  // Spear Mastery board A, the wounds (#5734).
  "paragon.barbed-spear": BARBED_SPEAR,
  "paragon.maiming-spear": MAIMING_SPEAR,
  "paragon.cruel-spear": CRUEL_SPEAR,
  "paragon.merciless-spear": MERCILESS_SPEAR,
  "paragon.slayers-spear": SLAYERS_SPEAR,
  "paragon.chest-thumper": CHEST_THUMPER,
  "paragon.vicious-attack": VICIOUS_ATTACK,
  // Spear Mastery board B, the throws (#5756).
  "paragon.wild-throw": WILD_THROW,
  "paragon.stunning-strike": STUNNING_STRIKE,
  "paragon.harriers-toss": HARRIERS_TOSS,
  "paragon.spear-of-lightning": SPEAR_OF_LIGHTNING,
  "paragon.blazing-spear": BLAZING_SPEAR,
  "paragon.mighty-throw": MIGHTY_THROW,
  "paragon.unblockable-throw": UNBLOCKABLE_THROW,
  "paragon.wearying-spear": WEARYING_SPEAR,
  "paragon.disrupting-throw": DISRUPTING_THROW,
  "paragon.swift-javelin": SWIFT_JAVELIN,
  "paragon.spear-of-redemption": SPEAR_OF_REDEMPTION,
  "paragon.holy-spear": HOLY_SPEAR,
  // The sear, from Restoration board E, the costly hands (#5619).
  "paragon.cautery-signet": CAUTERY_SIGNET,
};
