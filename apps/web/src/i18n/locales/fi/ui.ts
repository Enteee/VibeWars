import type { Catalog } from "../../en.js";
import shell from "./ui/shell.js";
import audio from "./ui/audio.js";
import builds from "./ui/builds.js";
import teams from "./ui/teams.js";
import lobby from "./ui/lobby.js";
import match from "./ui/match.js";
import results from "./ui/results.js";
import training from "./ui/training.js";

/* Glossary (one translation each, used consistently): Energy = Energia, Adrenaline = Adrenaliini, Health = Terveys, hex = Kirous, enchantment = Lumous, condition = Vaiva, spell = Loitsu, attack = Hyökkäys, elite = Eliitti, recharge = Lataus, skill = Taito, profession = Ammatti, party = Ryhmä, foe = Vihollinen, pet = Lemmikki, minion = Kätyri, spirit = Henki, morale boost = Moraalinnousu */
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
