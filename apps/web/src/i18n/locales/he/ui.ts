import type { Catalog } from "../../en.js";
import shell from "./ui/shell.js";
import audio from "./ui/audio.js";
import builds from "./ui/builds.js";
import teams from "./ui/teams.js";
import lobby from "./ui/lobby.js";
import match from "./ui/match.js";
import results from "./ui/results.js";
import training from "./ui/training.js";

/* Glossary (one translation each, used consistently): Energy = אנרגיה, Adrenaline = אדרנלין, Health = חיים, hex = קללה, enchantment = הקסם, condition = פגע, spell = לחש, attack = התקפה, elite = עילית, recharge = טעינה, skill = מיומנות, profession = מקצוע, party = חבורה, foe = אויב, pet = חיית לוויה, minion = משרת, spirit = רוח, morale boost = חיזוק מורל */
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
