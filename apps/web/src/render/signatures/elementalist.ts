/** The Elementalist's signature looks (#5330): one table per profession, see skill-signatures.ts. */

import { AIR_AREAS_SIGNATURES } from "../air-areas.js";
import { AIR_STATUSES_SIGNATURES } from "../air-statuses.js";
import { AIR_STRIKES_SIGNATURES } from "../air-strikes.js";
import { EARTH_AREAS_SIGNATURES } from "../earth-areas.js";
import { EARTH_STATUSES_SIGNATURES } from "../earth-statuses.js";
import { EARTH_STRIKES_SIGNATURES } from "../earth-strikes.js";
import { EARTH_WARDS_SIGNATURES } from "../earth-wards.js";
import { ETHER_SIGNATURES_SIGNATURES } from "../ether-signatures.js";
import { FIRE_AREAS_SIGNATURES } from "../fire-areas.js";
import { FIRE_SIGNATURES_SIGNATURES } from "../fire-signatures.js";
import { FIRE_STATUSES_SIGNATURES } from "../fire-statuses.js";
import { METEOR_SHOWER_SIGNATURES } from "../meteor-shower.js";
import type { SignatureTable } from "../skill-signatures.js";
import { WATER_AREAS_SIGNATURES } from "../water-areas.js";
import { WATER_STATUSES_SIGNATURES } from "../water-statuses.js";
import { WATER_STRIKES_SIGNATURES } from "../water-strikes.js";

export const ELEMENTALIST_SIGNATURES: SignatureTable = {
  ...METEOR_SHOWER_SIGNATURES,
  ...FIRE_SIGNATURES_SIGNATURES,
  ...FIRE_AREAS_SIGNATURES,
  ...FIRE_STATUSES_SIGNATURES,
  ...AIR_STRIKES_SIGNATURES,
  ...AIR_AREAS_SIGNATURES,
  ...AIR_STATUSES_SIGNATURES,
  ...WATER_STRIKES_SIGNATURES,
  ...WATER_AREAS_SIGNATURES,
  ...WATER_STATUSES_SIGNATURES,
  ...EARTH_STRIKES_SIGNATURES,
  ...EARTH_AREAS_SIGNATURES,
  ...EARTH_WARDS_SIGNATURES,
  ...EARTH_STATUSES_SIGNATURES,
  ...ETHER_SIGNATURES_SIGNATURES,
};
