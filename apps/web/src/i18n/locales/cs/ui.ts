import type { Catalog } from "../../en.js";
import shell from "./ui/shell.js";
import audio from "./ui/audio.js";
import builds from "./ui/builds.js";
import teams from "./ui/teams.js";
import lobby from "./ui/lobby.js";
import match from "./ui/match.js";
import results from "./ui/results.js";
import training from "./ui/training.js";

/* Glossary (one translation each, used consistently): Energy = energie, Adrenaline = adrenalin, Health = zdraví, hex = prokletí, enchantment = očarování, condition = stav, spell = kouzlo, attack = útok, elite = elitní, recharge = obnova, skill = dovednost, profession = povolání, party = skupina, foe = nepřítel, pet = zvíře, minion = přisluhovač, spirit = duch, morale boost = zvýšení morálky, armor = brnění, build = build, relay = relay */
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
