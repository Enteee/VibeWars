import type { Catalog } from "../../en.js";
import shell from "./ui/shell.js";
import audio from "./ui/audio.js";
import builds from "./ui/builds.js";
import teams from "./ui/teams.js";
import lobby from "./ui/lobby.js";
import match from "./ui/match.js";
import results from "./ui/results.js";
import training from "./ui/training.js";

/* Glossary (one translation each, used consistently): Energy = Energia, Adrenaline = Adrenalina, Health = Salute, hex = maleficio, enchantment = incantamento, condition = condizione, spell = incantesimo, attack = attacco, elite = élite, recharge = ricarica, skill = abilità, signet = sigillo, shout = grido, chant = canto, stance = posizione, party = gruppo, team = squadra, pet = animale */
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
