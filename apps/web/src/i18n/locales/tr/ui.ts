import type { Catalog } from "../../en.js";
import shell from "./ui/shell.js";
import audio from "./ui/audio.js";
import builds from "./ui/builds.js";
import teams from "./ui/teams.js";
import lobby from "./ui/lobby.js";
import match from "./ui/match.js";
import results from "./ui/results.js";
import training from "./ui/training.js";

/* Glossary (one translation each, used consistently): Energy = Enerji, Adrenaline = Adrenalin, Health = Can, hex = Lanet, enchantment = Tılsım, condition = Rahatsızlık, spell = Büyü, attack = Saldırı, elite = Elit, recharge = Dolum, skill = Beceri, profession = Meslek, party = Grup, foe = Düşman, pet = Yoldaş, minion = Uşak, spirit = Ruh, morale boost = Moral Artışı */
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
