/** The Ritualist's signature looks (#5330): one table per profession, see skill-signatures.ts. */

import type { SignatureTable } from "../skill-signatures.js";
import { SPIRIT_ASHES_SIGNATURES } from "../spirit-ashes.js";
import { SPIRIT_BINDINGS_SIGNATURES } from "../spirit-bindings.js";
import { SPIRIT_CHANNEL_SIGNATURES } from "../spirit-channel.js";
import { SPIRIT_GIFTS_SIGNATURES } from "../spirit-gifts.js";
import { SPIRIT_GUARDS_SIGNATURES } from "../spirit-guards.js";
import { SPIRIT_HEALS_SIGNATURES } from "../spirit-heals.js";
import { SPIRIT_HEXES_SIGNATURES } from "../spirit-hexes.js";
import { SPIRIT_MENDERS_SIGNATURES } from "../spirit-menders.js";
import { SPIRIT_PACTS_SIGNATURES } from "../spirit-pacts.js";
import { SPIRIT_REST_ASHES_SIGNATURES } from "../spirit-rest-ashes.js";
import { SPIRIT_REST_SIGNATURES } from "../spirit-rest.js";
import { SPIRIT_RIDERS_SIGNATURES } from "../spirit-riders.js";
import { SPIRIT_SPENDS_SIGNATURES } from "../spirit-spends.js";
import { SPIRIT_STRIKES_SIGNATURES } from "../spirit-strikes.js";
import { SPIRIT_WEAPONS_SIGNATURES } from "../spirit-weapons.js";

export const RITUALIST_SIGNATURES: SignatureTable = {
  ...SPIRIT_BINDINGS_SIGNATURES,
  ...SPIRIT_WEAPONS_SIGNATURES,
  ...SPIRIT_HEXES_SIGNATURES,
  ...SPIRIT_MENDERS_SIGNATURES,
  ...SPIRIT_GUARDS_SIGNATURES,
  ...SPIRIT_ASHES_SIGNATURES,
  ...SPIRIT_PACTS_SIGNATURES,
  ...SPIRIT_HEALS_SIGNATURES,
  ...SPIRIT_CHANNEL_SIGNATURES,
  ...SPIRIT_RIDERS_SIGNATURES,
  ...SPIRIT_STRIKES_SIGNATURES,
  ...SPIRIT_REST_SIGNATURES,
  ...SPIRIT_REST_ASHES_SIGNATURES,
  ...SPIRIT_GIFTS_SIGNATURES,
  ...SPIRIT_SPENDS_SIGNATURES,
};
