import type { Catalog } from "../../en.js";
import shell from "./ui/shell.js";
import audio from "./ui/audio.js";
import builds from "./ui/builds.js";
import teams from "./ui/teams.js";
import lobby from "./ui/lobby.js";
import match from "./ui/match.js";
import results from "./ui/results.js";
import training from "./ui/training.js";

/* Glossary (one translation each, used consistently): Energy = انرژی, Adrenaline = آدرنالین, Health = سلامتی, hex = نفرین, enchantment = افسون, condition = عارضه, spell = طلسم, attack = حمله, elite = نخبه, recharge = شارژ, skill = مهارت, profession = حرفه, party = گروه, foe = دشمن, pet = همدم, minion = نوکر, spirit = روح, morale boost = تقویت روحیه */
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
