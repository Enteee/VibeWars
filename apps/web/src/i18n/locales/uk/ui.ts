import type { Catalog } from "../../en.js";
import shell from "./ui/shell.js";
import audio from "./ui/audio.js";
import builds from "./ui/builds.js";
import teams from "./ui/teams.js";
import lobby from "./ui/lobby.js";
import match from "./ui/match.js";
import results from "./ui/results.js";
import training from "./ui/training.js";

/* Glossary (one translation each, used consistently): Energy = енергія, Adrenaline = адреналін, Health = здоров'я, hex = прокляття, enchantment = зачарування, condition = стан, spell = закляття, attack = атака, elite = елітне, recharge = перезарядка, skill = вміння, build = білд, relay = ретранслятор, party = загін, pet = вихованець, minion = посіпака */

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
