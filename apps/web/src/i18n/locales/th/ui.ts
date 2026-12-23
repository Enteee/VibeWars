import type { Catalog } from "../../en.js";
import shell from "./ui/shell.js";
import audio from "./ui/audio.js";
import builds from "./ui/builds.js";
import teams from "./ui/teams.js";
import lobby from "./ui/lobby.js";
import match from "./ui/match.js";
import results from "./ui/results.js";
import training from "./ui/training.js";

/* Glossary (one translation each, used consistently): Energy = พลังงาน, Adrenaline = อะดรีนาลีน, Health = พลังชีวิต, hex = คำสาป, enchantment = มนตร์เสริม, condition = สภาวะผิดปกติ, spell = เวท, attack = โจมตี, elite = อีลิท, recharge = คูลดาวน์, skill = สกิล, profession = อาชีพ, party = ปาร์ตี้, foe = ศัตรู, pet = สัตว์เลี้ยง, minion = มินเนียน, spirit = วิญญาณ, morale boost = บูสต์ขวัญกำลังใจ */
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
