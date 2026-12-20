/** The Ritualist's signature looks (#5330): one table per profession, see skill-signatures.ts. */

import type { SignatureTable } from "../skill-signatures.js";
import { BINDING_RITUAL } from "../spirit-bindings.js";

export const RITUALIST_SIGNATURES: SignatureTable = {
  // Communing board A, the holders (#5511): the bind; the spirit's looks are keyed on its body.
  "ritualist.shelter": BINDING_RITUAL,
  "ritualist.union": BINDING_RITUAL,
  "ritualist.displacement": BINDING_RITUAL,
  "ritualist.earthbind": BINDING_RITUAL,
  "ritualist.soothing": BINDING_RITUAL,
};
