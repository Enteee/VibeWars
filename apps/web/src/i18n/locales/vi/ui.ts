import type { Catalog } from "../../en.js";
import shell from "./ui/shell.js";
import audio from "./ui/audio.js";
import builds from "./ui/builds.js";
import teams from "./ui/teams.js";
import lobby from "./ui/lobby.js";
import match from "./ui/match.js";
import results from "./ui/results.js";
import training from "./ui/training.js";

/* Glossary (one translation each, used consistently): Energy = Năng lượng, Adrenaline = Adrenaline, Health = Máu, hex = Nguyền, enchantment = Phù phép, condition = Dị trạng, spell = Phép, attack = Tấn công, elite = Tinh anh, recharge = Hồi chiêu, skill = Kỹ năng, profession = Lớp, party = Tổ đội, foe = Địch, pet = Thú cưng, minion = Thuộc hạ, spirit = Linh thể, morale boost = Tăng sĩ khí */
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
