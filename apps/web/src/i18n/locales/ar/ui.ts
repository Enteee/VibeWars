import type { Catalog } from "../../en.js";
import shell from "./ui/shell.js";
import audio from "./ui/audio.js";
import builds from "./ui/builds.js";
import teams from "./ui/teams.js";
import lobby from "./ui/lobby.js";
import match from "./ui/match.js";
import results from "./ui/results.js";
import training from "./ui/training.js";

/* Glossary (one translation each, used consistently): Energy = طاقة, Adrenaline = أدرينالين, Health = صحة, hex = لعنة, enchantment = طلسم, condition = علّة, spell = تعويذة, attack = هجوم, elite = نخبوية, recharge = إعادة الشحن, skill = مهارة, profession = مهنة, party = فرقة, foe = عدو, pet = رفيق, minion = تابع, spirit = روح, morale boost = رفع المعنويات */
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
