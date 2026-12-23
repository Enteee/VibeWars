import type { Catalog } from "../../en.js";
import shell from "./ui/shell.js";
import audio from "./ui/audio.js";
import builds from "./ui/builds.js";
import teams from "./ui/teams.js";
import lobby from "./ui/lobby.js";
import match from "./ui/match.js";
import results from "./ui/results.js";
import training from "./ui/training.js";

/* Glossary (one translation each, used consistently): Energy = エナジー, Adrenaline = アドレナリン, Health = ヘルス, hex = 呪い, enchantment = エンチャント, condition = 状態異常, spell = スペル, attack = 攻撃, elite = エリート, recharge = リチャージ, skill = スキル, profession = 職業, party = パーティー, foe = 敵, pet = ペット, minion = ミニオン, spirit = スピリット, morale boost = モラルブースト, attribute = 属性, shrine = 祠, relic = レリック */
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
