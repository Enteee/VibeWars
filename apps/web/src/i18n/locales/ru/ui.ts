import type { Catalog } from "../../en.js";
import shell from "./ui/shell.js";
import audio from "./ui/audio.js";
import builds from "./ui/builds.js";
import teams from "./ui/teams.js";
import lobby from "./ui/lobby.js";
import match from "./ui/match.js";
import results from "./ui/results.js";
import training from "./ui/training.js";

/* Glossary (one translation each, used consistently): Energy = энергия, Adrenaline = адреналин, Health = здоровье, hex = порча, enchantment = зачарование, condition = состояние, spell = заклинание, attack = атака, elite = элитный, recharge = перезарядка. Also: relay = релей, build = билд, attribute = характеристика, morale = мораль, shrine = святилище, Heroes' Ascent = Путь героев, Hosted Game = Своя игра. */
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
