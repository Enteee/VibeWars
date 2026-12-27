/** Profession-less skills' signature looks (#5330): one table per profession, see skill-signatures.ts. */

import { COMMON_SIGNET_SIGNATURES } from "../common-signet.js";
import type { SignatureTable } from "../skill-signatures.js";

export const COMMON_SIGNATURES: SignatureTable = { ...COMMON_SIGNET_SIGNATURES };
