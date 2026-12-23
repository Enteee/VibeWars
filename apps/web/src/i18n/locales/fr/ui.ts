import type { Catalog } from "../../en.js";
import shell from "./ui/shell.js";
import audio from "./ui/audio.js";
import builds from "./ui/builds.js";
import teams from "./ui/teams.js";
import lobby from "./ui/lobby.js";
import match from "./ui/match.js";
import results from "./ui/results.js";
import training from "./ui/training.js";

/* Glossary (one translation each, used consistently): Energy = énergie, Adrenaline = adrénaline, Health = santé, hex = maléfice, enchantment = enchantement, condition = altération, spell = sort, attack = attaque, elite = élite, recharge = recharge, skill = compétence, signet = sceau, shout = cri, stance = posture, ward = protection, minion = serviteur, pet = familier, party = groupe, lobby = salon, host = hôte, relay = relais, queue = file, shrine = sanctuaire, morale boost = bonus de moral */
export default {
  ...shell,
  ...audio,
  ...builds,
  ...teams,
  ...lobby,
  ...match,
  ...results,
  ...training,
} satisfies Catalog;
