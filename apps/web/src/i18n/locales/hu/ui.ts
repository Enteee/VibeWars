import type { Catalog } from "../../en.js";
import shell from "./ui/shell.js";
import audio from "./ui/audio.js";
import builds from "./ui/builds.js";
import teams from "./ui/teams.js";
import lobby from "./ui/lobby.js";
import match from "./ui/match.js";
import results from "./ui/results.js";
import training from "./ui/training.js";

/* Glossary (one translation each, used consistently): Energy = Energia, Adrenaline = Adrenalin, Health = Életerő, hex = Átok, enchantment = Bűbáj, condition = Kór, spell = Varázslat, attack = Támadás, elite = Elit, recharge = Újratöltés, skill = Készség, profession = Kaszt, party = Osztag, foe = Ellenség, pet = Társállat, minion = Szolga, spirit = Szellem, morale boost = Morálnövelés */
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
