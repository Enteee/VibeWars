/** The Necromancer's signature looks (#5330): one table per profession, see skill-signatures.ts. */

import { DARK_CASTING_SIGNATURES } from "../dark-casting.js";
import { DARK_CHILLS_SIGNATURES } from "../dark-chills.js";
import { DARK_CORPSE_SIGNATURES } from "../dark-corpse.js";
import { DARK_CURSES_SIGNATURES } from "../dark-curses.js";
import { DARK_GIFTS_SIGNATURES } from "../dark-gifts.js";
import { DARK_RISEN_SIGNATURES } from "../dark-risen.js";
import { DARK_ROT_SIGNATURES } from "../dark-rot.js";
import { DARK_SOULS_SIGNATURES } from "../dark-souls.js";
import { DARK_STATUSES_SIGNATURES } from "../dark-statuses.js";
import { DARK_STEALS_SIGNATURES } from "../dark-steals.js";
import { DARK_THREADS_SIGNATURES } from "../dark-threads.js";
import { DARK_VERATA_SIGNATURES } from "../dark-verata.js";
import { DARK_WELLS_SIGNATURES } from "../dark-wells.js";
import type { SignatureTable } from "../skill-signatures.js";

export const NECROMANCER_SIGNATURES: SignatureTable = {
  ...DARK_STEALS_SIGNATURES,
  ...DARK_SOULS_SIGNATURES,
  ...DARK_STATUSES_SIGNATURES,
  ...DARK_GIFTS_SIGNATURES,
  ...DARK_CURSES_SIGNATURES,
  ...DARK_CASTING_SIGNATURES,
  ...DARK_ROT_SIGNATURES,
  ...DARK_WELLS_SIGNATURES,
  ...DARK_RISEN_SIGNATURES,
  ...DARK_THREADS_SIGNATURES,
  ...DARK_CORPSE_SIGNATURES,
  ...DARK_CHILLS_SIGNATURES,
  ...DARK_VERATA_SIGNATURES,
};
