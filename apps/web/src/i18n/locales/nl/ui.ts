import type { Catalog } from "../../en.js";
import shell from "./ui/shell.js";
import audio from "./ui/audio.js";
import builds from "./ui/builds.js";
import teams from "./ui/teams.js";
import lobby from "./ui/lobby.js";
import match from "./ui/match.js";
import results from "./ui/results.js";
import training from "./ui/training.js";

/* Glossary (one translation each, used consistently): Energy = Energie, Adrenaline = Adrenaline, Health = Gezondheid, hex = vloek, enchantment = betovering, condition = conditie, spell = spreuk, attack = aanval, elite = elite, recharge = opladen, skill = skill, profession = klasse, party = groep, foe = vijand, pet = pet, minion = dienaar, spirit = geest, morale boost = moraalboost, armor = pantser, off-hand = nevenhand, queue = wachtrij. Mode names stay English like the game names: Random Arena, Team Arena, Heroes' Ascent. */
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
