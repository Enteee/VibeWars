import type { Catalog } from "../../en.js";
import shell from "./ui/shell.js";
import audio from "./ui/audio.js";
import builds from "./ui/builds.js";
import teams from "./ui/teams.js";
import lobby from "./ui/lobby.js";
import match from "./ui/match.js";
import results from "./ui/results.js";
import training from "./ui/training.js";

/* Glossary (one translation each, used consistently): Energy = 에너지, Adrenaline = 아드레날린, Health = 체력, hex = 저주, enchantment = 인챈트, condition = 상태이상, spell = 주문, attack = 공격, elite = 정예, recharge = 재충전, skill = 스킬, profession = 직업, party = 파티, foe = 적, pet = 펫, minion = 미니언, spirit = 정령, morale boost = 사기 상승 */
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
