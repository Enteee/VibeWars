import type { Catalog } from "../../en.js";
import shell from "./ui/shell.js";
import audio from "./ui/audio.js";
import builds from "./ui/builds.js";
import teams from "./ui/teams.js";
import lobby from "./ui/lobby.js";
import match from "./ui/match.js";
import results from "./ui/results.js";
import training from "./ui/training.js";

/* Glossary (one translation each, used consistently): Energy = Energi, Adrenaline = Adrenalin, Health = Liv, hex = Forbandelse, enchantment = Fortryllelse, condition = Tilstand, spell = Besværgelse, attack = Angreb, elite = Elite, recharge = Genopladning, skill = Evne, profession = Klasse, party = Gruppe, foe = Fjende, pet = Kæledyr, minion = Undersåt, spirit = Ånd, morale boost = Moralløft */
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
