import type { Catalog } from "../../en.js";
import shell from "./ui/shell.js";
import audio from "./ui/audio.js";
import builds from "./ui/builds.js";
import teams from "./ui/teams.js";
import lobby from "./ui/lobby.js";
import match from "./ui/match.js";
import results from "./ui/results.js";
import training from "./ui/training.js";

/* Glossary (one translation each, used consistently): Energy = Energi, Adrenaline = Adrenalin, Health = Darah, hex = Kutukan, enchantment = Berkah, condition = Kondisi, spell = Mantra, attack = Serangan, elite = Elite, recharge = Cooldown, skill = Skill, profession = Profesi, party = Party, foe = Musuh, pet = Pet, minion = Minion, spirit = Roh, morale boost = Dorongan Moral */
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
