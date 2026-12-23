import type { Catalog } from "../../en.js";
import shell from "./ui/shell.js";
import audio from "./ui/audio.js";
import builds from "./ui/builds.js";
import teams from "./ui/teams.js";
import lobby from "./ui/lobby.js";
import match from "./ui/match.js";
import results from "./ui/results.js";
import training from "./ui/training.js";

/* Glossary (one translation each, used consistently): Energy = Energie, Adrenaline = Adrenalin, Health = Leben, hex = Verhexung, enchantment = Verzauberung, condition = Zustand, spell = Zauber, attack = Angriff, elite = Elite, recharge = Aufladung, skill = Skill, profession = Klasse, party = Gruppe, foe = Gegner, pet = Tiergefährte, minion = Diener, spirit = Geist, morale boost = Moralschub */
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
