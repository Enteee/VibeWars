import type { Catalog } from "../../en.js";
import shell from "./ui/shell.js";
import audio from "./ui/audio.js";
import builds from "./ui/builds.js";
import teams from "./ui/teams.js";
import lobby from "./ui/lobby.js";
import match from "./ui/match.js";
import results from "./ui/results.js";
import training from "./ui/training.js";

/* Glossary (one translation each, used consistently): Energy = 能量, Adrenaline = 肾上腺素, Health = 生命, hex = 咒术, enchantment = 附魔, condition = 异常状态, spell = 法术, attack = 攻击, elite = 精英, recharge = 冷却, skill = 技能, profession = 职业, party = 小队, team = 队伍, foe = 敌人, pet = 宠物, minion = 仆从, spirit = 灵体, morale boost = 士气提升, build = 配置, match = 对局, lobby = 大厅, relay = 中继 */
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
