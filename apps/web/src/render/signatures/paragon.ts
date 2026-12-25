/** The Paragon's signature looks (#5330): one table per profession, see skill-signatures.ts. */

import type { SignatureTable } from "../skill-signatures.js";
import { CAUTERY_SIGNET } from "../spirit-heals.js";
import { STEEL_CHANTS_SIGNATURES } from "../steel-chants.js";
import { STEEL_COMMANDS_SIGNATURES } from "../steel-commands.js";
import { STEEL_ECHOES_SIGNATURES } from "../steel-echoes.js";
import { STEEL_FINALES_SIGNATURES } from "../steel-finales.js";
import { STEEL_LEADERSHIP_SIGNATURES } from "../steel-leadership.js";
import { STEEL_MOTIVATION_SIGNATURES } from "../steel-motivation.js";
import { STEEL_REMEDIES_SIGNATURES } from "../steel-remedies.js";
import { STEEL_SPEARS_SIGNATURES } from "../steel-spears.js";

export const PARAGON_SIGNATURES: SignatureTable = {
  ...STEEL_SPEARS_SIGNATURES,
  // Command, the earshot orders (1C1, #5889), the conditional and the adrenal (1C2, #5890), the directed four and the self shout (1C3, #5892): the bark with the spine, the call, the command plate, the glint.
  ...STEEL_COMMANDS_SIGNATURES,
  // Command, the anthems (1D1, #5923): the held word, the pair, the anthem plate; the refrain (1D2, #5924): the held arc, the call, the edge and its pulse.
  ...STEEL_CHANTS_SIGNATURES,
  // Leadership, the chants (1E1, #5937): Command's held word and pair, the crest on the anthem plate; the echoes (1E2, #5938): the held arc, the call, the echo arc, the embers.
  ...STEEL_ECHOES_SIGNATURES,
  // Leadership, the signets, the tests and the leader's own (1F2, #5933): the clasp, the raised line, the jaws, the gathering, the temper.
  ...STEEL_LEADERSHIP_SIGNATURES,
  // Motivation, the Restorations (1G1, #5974): Command's held word and pair, the cup on the anthem plate, the bead taken, the breath with its gold line; the Zeals and Energizing Chorus (1G2, #5975): the glint; the Purifications and Song of Power (1G3, #5976): the wipe, the swell.
  ...STEEL_MOTIVATION_SIGNATURES,
  // Motivation, the echoes (1H1, #5983): the held arc, the call, Leadership's echo arc with the chants' bead on it, and their breath, wipe and glint as answers; the signet, the shouts and the skills (1H2, #5984): the clasp, the breath per hit, the elite order and call, the cup on one spine, the gathering with the glint.
  ...STEEL_FINALES_SIGNATURES,
  // No attribute, the two chants (1I1, #5989): Command's held word and pair, Motivation's cup and its bead taken, the cut link.
  ...STEEL_REMEDIES_SIGNATURES,
  // The sear, from Restoration board E, the costly hands (#5619).
  "paragon.cautery-signet": CAUTERY_SIGNET,
};
