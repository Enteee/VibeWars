import type { Catalog } from "../../en.js";
import shell from "./ui/shell.js";
import audio from "./ui/audio.js";
import builds from "./ui/builds.js";
import teams from "./ui/teams.js";
import lobby from "./ui/lobby.js";
import match from "./ui/match.js";
import results from "./ui/results.js";
import training from "./ui/training.js";

/* Glossary (one translation each, used consistently): Energy = Energie, Adrenaline = Adrenalină, Health = Viață, hex = blestem, enchantment = farmec, condition = afecțiune, spell = vrajă, attack = atac, elite = elită, recharge = reîncărcare, skill = abilitate, profession = clasă, party = grup, foe = inamic, pet = animal, minion = slujitor, spirit = spirit, shrine = sanctuar, relay = releu, morale boost = impuls de moral, off-hand = mână secundară, build = build */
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
