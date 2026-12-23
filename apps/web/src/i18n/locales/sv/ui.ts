import type { Catalog } from "../../en.js";
import shell from "./ui/shell.js";
import audio from "./ui/audio.js";
import builds from "./ui/builds.js";
import teams from "./ui/teams.js";
import lobby from "./ui/lobby.js";
import match from "./ui/match.js";
import results from "./ui/results.js";
import training from "./ui/training.js";

/* Glossary (one translation each, used consistently): Energy = Energi, Adrenaline = Adrenalin, Health = Hälsa, hex = Förbannelse, enchantment = Förtrollning, condition = Åkomma, spell = Besvärjelse, attack = Attack, elite = Elit, recharge = Återladdning, skill = Förmåga, profession = Yrke, party = Grupp, foe = Fiende, pet = Husdjur, minion = Hantlangare, spirit = Ande, morale boost = Moralhöjning */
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
