/** The Dervish's signature looks (#5330): one table per profession, see skill-signatures.ts. */

import { EARTH_PRAYERS_SIGNATURES } from "../earth-prayers.js";
import { EARTH_VOWS_SIGNATURES } from "../earth-vows.js";
import { HOLY_AVATARS_SIGNATURES } from "../holy-avatars.js";
import { HOLY_PIOUS_SIGNATURES } from "../holy-pious.js";
import { HOLY_ZEALS_SIGNATURES } from "../holy-zeals.js";
import type { SignatureTable } from "../skill-signatures.js";
import { STEEL_SCYTHES_SIGNATURES } from "../steel-scythes.js";
import { WIND_COLD_SIGNATURES } from "../wind-cold.js";
import { WIND_PRAYERS_SIGNATURES } from "../wind-prayers.js";

export const DERVISH_SIGNATURES: SignatureTable = {
  ...STEEL_SCYTHES_SIGNATURES,
  ...EARTH_PRAYERS_SIGNATURES,
  ...EARTH_VOWS_SIGNATURES,
  ...WIND_PRAYERS_SIGNATURES,
  ...WIND_COLD_SIGNATURES,
  ...HOLY_ZEALS_SIGNATURES,
  ...HOLY_AVATARS_SIGNATURES,
  ...HOLY_PIOUS_SIGNATURES,
};
