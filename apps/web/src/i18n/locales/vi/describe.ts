import type { DescribeWords } from "@vibewars/game-core";
import { AREA_EARSHOT as EARSHOT, EN_WORDS } from "@vibewars/game-core";

import game from "./game.js";

type DamageType = Parameters<DescribeWords["typeWord"]>[0];
type Category = Parameters<DescribeWords["aCategory"]>[0];
type Weapon = keyof DescribeWords["neededWeapon"];
type SkillType = keyof DescribeWords["typeText"];

/* Glossary, as ui.ts: Năng lượng, Adrenaline, Máu, nguyền, phù phép, dị trạng, phép, tấn công,
   Tinh anh, hồi chiêu, kỹ năng, tổ đội, địch, thú cưng, thuộc hạ, linh thể. */

/** Sentence-start words of this file: always lowered mid-sentence. */
const STARTERS = new Set(
  (
    "Nếu Khi Gây Bạn Mỗi Với Trong Sau Hồi Mọi Tất Các Mục Địch Đồng Kỹ Phép Chỉ Lần Cứ Hút Cướp " +
    "Nhận Mất Trừ Gỡ Chuyển Ngắt Đánh Dịch Hồi Triệu Đặt Tạo Đánh Phá Tiêu Khai Chiếm Biến Tính " +
    "Không Cho Rút Thú Thuộc Linh Người Kẻ Nó Thi Tự Bay Bắn Bị Cả Toàn Một Hai Lấy Đổi Cân Đưa"
  ).split(" "),
);

function capitalize(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

/** Lower the first letter mid-sentence, unless the line opens on a name ("Hỏa Cầu") or a glossary term. */
function lowerFirst(text: string): string {
  const [first = "", second = ""] = text.split(" ", 2);
  if (/^(Năng|Máu|Adrenaline|Tinh)/.test(first) || first.startsWith('"')) {
    return text;
  }
  if (!STARTERS.has(first) && /^\p{Lu}/u.test(first) && /^\p{Lu}/u.test(second)) {
    return text;
  }
  return `${text.charAt(0).toLowerCase()}${text.slice(1)}`;
}

/** Whole seconds stay bare; fractions take the Vietnamese decimal comma. */
function seconds(value: number): string {
  return Number.isInteger(value)
    ? `${String(value)} giây`
    : `${value.toFixed(1).replace(".", ",")} giây`;
}

/** Pairs an English-keyed radius table with its Vietnamese wording, on the same radii. */
function keyed(
  english: ReadonlyMap<number, string>,
  vietnamese: Readonly<Record<string, string>>,
): ReadonlyMap<number, string> {
  return new Map([...english].map(([radius, word]) => [radius, vietnamese[word] ?? word]));
}

const AREA_TEXT = keyed(EN_WORDS.areaText, {
  adjacent: "kề bên",
  nearby: "gần đó",
  "in the area": "trong khu vực",
  "in earshot": "trong tầm tiếng nói",
  "in compass range": "trong tầm la bàn",
});

/** The same radii, said of something near "bạn". */
const AREA_OF_YOU = keyed(EN_WORDS.areaText, {
  adjacent: "kề bên bạn",
  nearby: "gần bạn",
  "in the area": "trong khu vực quanh bạn",
  "in earshot": "trong tầm tiếng nói của bạn",
  "in compass range": "trong tầm la bàn của bạn",
});

const AREA_AROUND_TARGET = keyed(EN_WORDS.areaAroundTarget, {
  "adjacent to it": "kề bên nó",
  "nearby it": "gần nó",
  "in the area around it": "trong khu vực quanh nó",
  "in earshot of it": "trong tầm tiếng nói của nó",
});

const AREA_AROUND_CREATED = keyed(EN_WORDS.areaAroundCreated, {
  "adjacent to that creature": "kề bên sinh vật đó",
  "near that creature": "gần sinh vật đó",
  "in earshot of that creature": "trong tầm tiếng nói của sinh vật đó",
});

function areaOr(radius: number, fallback: string): string {
  return AREA_TEXT.get(radius) ?? `trong phạm vi ${fallback}`;
}

function ofYou(radius: number, fallback: string): string {
  return AREA_OF_YOU.get(radius) ?? `trong phạm vi ${fallback} quanh bạn`;
}

const CATEGORY_NAME: Record<Category, string> = {
  condition: "dị trạng",
  hex: "nguyền",
  enchantment: "phù phép",
  stance: "thế",
  preparation: "chuẩn bị",
  glyph: "ấn chú",
  shout: "hiệu lệnh",
  chant: "thánh ca",
  echo: "vang vọng",
  "weapon-spell": "phép vũ khí",
  item: "vật phẩm",
  form: "hình thái",
  "skill-effect": "hiệu ứng kỹ năng",
  environment: "hiệu ứng môi trường",
};

function category(category: Category): string {
  return CATEGORY_NAME[category];
}

function aCategory(which: Category): string {
  return `một ${category(which)}`;
}

/** Vietnamese nouns do not change for the plural: "3 nguyền", "mọi nguyền". */
function categoryNoun(_count: number | "all", which: Category): string {
  return category(which);
}

const SKILL_WORD: Record<SkillType, string> = {
  attack: "đòn tấn công",
  spell: "phép",
  enchantment: "phù phép",
  hex: "nguyền",
  signet: "ấn ký",
  shout: "hiệu lệnh",
  stance: "thế",
  preparation: "chuẩn bị",
  glyph: "ấn chú",
  chant: "thánh ca",
  echo: "vang vọng",
  "weapon-spell": "phép vũ khí",
  "nature-ritual": "nghi thức tự nhiên",
  "binding-ritual": "nghi thức trói buộc",
  ward: "kết giới",
  well: "giếng",
  "item-spell": "phép vật phẩm",
  trap: "bẫy",
  "pet-attack": "đòn tấn công của thú cưng",
  form: "hình thái",
  skill: "kỹ năng",
};

const TYPE_TEXT: Record<SkillType, string> = {
  attack: "Tấn công.",
  spell: "Phép.",
  enchantment: "Phù phép.",
  hex: "Nguyền.",
  signet: "Ấn ký.",
  shout: "Hiệu lệnh.",
  stance: "Thế.",
  preparation: "Chuẩn bị.",
  glyph: "Ấn chú.",
  chant: "Thánh ca.",
  echo: "Vang vọng.",
  "weapon-spell": "Phép vũ khí.",
  "nature-ritual": "Nghi thức tự nhiên.",
  "binding-ritual": "Nghi thức trói buộc.",
  ward: "Kết giới.",
  well: "Giếng.",
  "item-spell": "Phép vật phẩm.",
  trap: "Bẫy.",
  "pet-attack": "Thú cưng tấn công.",
  form: "Hình thái.",
  skill: "Kỹ năng.",
};

function typeName(type: SkillType): string {
  return SKILL_WORD[type];
}

/** Ids describe.ts hands over untranslated, inside otherwise Vietnamese text. */
const RAW_WORD: Readonly<Record<string, string>> = {
  ...SKILL_WORD,
  ...CATEGORY_NAME,
  "weapon spell": "phép vũ khí",
  "nature ritual": "nghi thức tự nhiên",
  "binding ritual": "nghi thức trói buộc",
  "item spell": "phép vật phẩm",
  "pet attack": "đòn tấn công của thú cưng",
  "skill effect": "hiệu ứng kỹ năng",
  minion: "thuộc hạ",
  spirit: "linh thể",
  lead: "mở đầu",
  "off-hand": "tay phụ",
  dual: "song thủ",
  melee: "cận chiến",
  projectile: "đạn",
  primary: "chính",
  elemental: "nguyên tố",
  elite: "Tinh anh",
};

const RAW_ID =
  /\b(?:weapon[- ]spell|nature[- ]ritual|binding[- ]ritual|item[- ]spell|pet[- ]attack|skill[- ]effect|off-hand|[a-z]+)\b/g;

function ids(text: string): string {
  return text.replace(RAW_ID, (word) => RAW_WORD[word] ?? word);
}

function spaced(word: string): string {
  return RAW_WORD[word] ?? word.replaceAll("-", " ");
}

const NEEDED_WEAPON: Record<Weapon, string> = {
  axe: "rìu",
  sword: "kiếm",
  hammer: "búa",
  daggers: "dao găm",
  scythe: "lưỡi hái",
  spear: "giáo",
  bow: "cung",
  melee: "vũ khí cận chiến",
};

/** A weapon class after "đòn tấn công": "đòn tấn công bằng rìu". */
const WEAPON_WORD: Record<Weapon, string> = {
  axe: "bằng rìu",
  sword: "bằng kiếm",
  hammer: "bằng búa",
  daggers: "bằng dao găm",
  scythe: "bằng lưỡi hái",
  spear: "bằng giáo",
  bow: "bằng cung",
  melee: "cận chiến",
};

function wielding(weapon: Weapon | undefined): string {
  return weapon === undefined ? "" : ` khi cầm ${NEEDED_WEAPON[weapon]}`;
}

function attacksWith(weapon: Weapon | undefined): string {
  return weapon === undefined ? "đòn tấn công" : `đòn tấn công ${WEAPON_WORD[weapon]}`;
}

function attackSkillsWith(weapon: Weapon | undefined): string {
  return weapon === undefined ? "kỹ năng tấn công" : `kỹ năng tấn công ${WEAPON_WORD[weapon]}`;
}

const DAMAGE_AFTER: Record<DamageType, string> = {
  slashing: " chém",
  piercing: " xuyên",
  blunt: " dập",
  fire: " lửa",
  cold: " băng giá",
  lightning: " sét",
  earth: " đất",
  chaos: " hỗn mang",
  dark: " hắc ám",
  holy: " thánh",
  shadow: " bóng tối",
  typeless: "",
};

function typeWord(type: DamageType): string {
  return DAMAGE_AFTER[type];
}

function damage(amount: string, type: DamageType): string {
  return `${amount} sát thương${typeWord(type)}`;
}

function damageKind(type: DamageType | "elemental" | "physical"): string {
  return type === "elemental"
    ? "sát thương nguyên tố"
    : type === "physical"
      ? "sát thương vật lý"
      : `sát thương${typeWord(type)}`;
}

/** A damage kind that reached a sentence as its id, with or without its space: " fire". */
function kindWord(kind: string): string {
  const raw = kind.trim();
  return raw in DAMAGE_AFTER ? DAMAGE_AFTER[raw as DamageType] : kind;
}

function share(fraction: number): string {
  return fraction === 0.5 ? "một nửa" : `${String(Math.round(fraction * 100))}%`;
}

function damageTaken(multiplier: number): string {
  if (multiplier === 2) {
    return "gấp đôi";
  }
  if (multiplier === 0.5) {
    return "một nửa";
  }
  return `${String(Math.round(multiplier * 100))}%`;
}

/** The "if" wrappers, on the Vietnamese sentences this file makes. */
function requiresWording(text: string): string {
  return text.replace(/^Nếu /, "Chỉ khi ");
}

function requirementWording(text: string): string {
  return text.startsWith("Nếu ")
    ? `chỉ ${lowerFirst(text).replace(/^nếu /, "khi ")}`
    : lowerFirst(text);
}

function requirementLine(text: string): string {
  return lowerFirst(text).replace(/\.$/, "");
}

function joinConditions(texts: readonly string[], empty: string, link: string): string {
  const [first, ...rest] = texts;
  return [first ?? empty, ...rest.map((text) => text.replace(/^Nếu /, ""))].join(link);
}

function negatedText(text: string): string {
  const rules: readonly (readonly [RegExp, (...match: string[]) => string])[] = [
    [/^Nếu (mục tiêu|nó|bạn) không /, (_, who = "") => `Nếu ${who} `],
    [/^Nếu (mục tiêu|nó|bạn) đang /, (_, who = "") => `Nếu ${who} không `],
    [/^Nếu (mục tiêu|nó|bạn) bị /, (_, who = "") => `Nếu ${who} không bị `],
    [/^Nếu (mục tiêu|nó|bạn) là /, (_, who = "") => `Nếu ${who} không phải là `],
    [/^Nếu (mục tiêu|nó|bạn) có ít hơn /, (_, who = "") => `Nếu ${who} có ít nhất `],
    [/^Nếu (mục tiêu|nó|bạn) có /, (_, who = "") => `Nếu ${who} không có `],
    [/^Nếu (mục tiêu|nó|bạn) /, (_, who = "") => `Nếu ${who} không `],
  ];
  for (const [pattern, replacement] of rules) {
    if (pattern.test(text)) {
      return text.replace(pattern, replacement);
    }
  }
  return `Trừ khi ${lowerFirst(text.replace(/^Nếu /, ""))}`;
}

/** Said of "bạn" rather than "mục tiêu". */
function yourCondition(text: string): string {
  return text.replace(/^Nếu mục tiêu /, "Nếu bạn ");
}

function ifItWording(text: string): string {
  return text.replace(/^Nếu mục tiêu/, "Nếu nó");
}

/** A condition on "mục tiêu" turned into a relative clause on those reached. */
function onlyIfWording(text: string): string {
  return lowerFirst(text)
    .replace(/^nếu mục tiêu /, "")
    .replaceAll(" hoặc mục tiêu ", " hoặc ")
    .replaceAll(" và mục tiêu ", " và ");
}

const TRIGGER_WHEN: DescribeWords["triggerWhen"] = {
  "bearer-casts-spell": "thi triển một phép",
  "bearer-attacks": "tấn công",
  "bearer-attack-begins": "tấn công",
  "bearer-uses-skill": "dùng một kỹ năng",
  "bearer-applies-hex": "gây một nguyền",
  "bearer-hits": "đánh trúng bằng một đòn tấn công",
  "bearer-fails-to-hit": "đánh trượt",
  "bearer-takes-physical-damage": "chịu sát thương vật lý",
  "bearer-takes-elemental-damage": "chịu sát thương nguyên tố",
  "bearer-takes-damage": "chịu sát thương",
  "bearer-takes-damage-from-foe": "chịu sát thương hoặc bị hút Máu từ địch",
  "bearer-health-drops-below": "bị sát thương làm Máu tụt dưới một ngưỡng",
  "bearer-fatal-damage-negated": "được miễn một đòn sát thương chí tử",
  "bearer-hit-by-attack": "bị đòn tấn công của địch đánh trúng",
  "bearer-targeted-by-foe": "bị phép hoặc đòn tấn công của địch nhắm vào",
  "bearer-healed-by-skill": "được một kỹ năng hồi máu",
  "bearer-blocks-melee": "đỡ một đòn cận chiến",
  "bearer-blocks-projectile": "đỡ một đòn bắn",
  "bearer-blocks": "đỡ đòn",
  "bearer-interrupted": "bị ngắt",
  "bearer-knocked-down": "bị đánh ngã",
  "bearer-sacrifices-health": "hiến tế Máu",
  "bearer-knockdown-prevented": "thoát một lần bị đánh ngã",
  "bearer-gains-hex-or-enchantment": "nhận một nguyền hoặc phù phép",
  "bearer-gains-enchantment": "nhận một phù phép",
  "bearer-loses-enchantment": "mất một phù phép",
  "bearer-loses-condition": "mất một dị trạng",
  "bearer-creates-creature": "tạo ra một sinh vật",
  "bearer-gains-condition": "nhận một dị trạng mới",
  "bearer-chant-or-shout-ends": "có một thánh ca hoặc hiệu lệnh kết thúc trên nó",
  "bearer-energy-empty": "cạn Năng lượng",
  "bearer-energy-drops-empty": "tụt xuống 0 Năng lượng",
  "source-targets-bearer": "bị kỹ năng của bạn nhắm vào",
  "source-bearer-apart": "ở xa bạn",
  "bearer-dies": "chết",
  ends: "kết thúc",
  "ends-early": "kết thúc sớm",
  expires: "hết hạn",
};

/** A third-person phrase said to its holder: Vietnamese verbs keep their form, only "nó" becomes "bạn". */
function secondPerson(phrase: string): string {
  return phrase
    .replace(/ của nó\b/g, " của bạn")
    .replace(/ trên nó$/, " trên bạn")
    .replace(/ lên nó$/, " lên bạn");
}

const ARROWS_WHEN: DescribeWords["arrowsWhen"] = {
  "bearer-hits": "trúng đích",
  "bearer-fails-to-hit": "trượt",
};

const NEXT_SKILL = "lần tới khi nó dùng một kỹ năng";
const YOUR_NEXT_SKILL = "lần tới khi bạn dùng một kỹ năng";
const DROPPED = "hiệu ứng khi thả xuống";

const SPLASH_SIDE: DescribeWords["splashSide"] = {
  foes: "địch",
  "foe-creatures": "sinh vật địch",
  "foe-minions": "thuộc hạ của địch",
  allies: "đồng minh",
  "non-spirit-allies": "đồng minh không phải linh thể",
  party: "thành viên tổ đội",
  "own-spirits": "linh thể của bạn",
  "own-minions": "thuộc hạ khác của bạn",
  "allied-minions": "thuộc hạ đồng minh",
};

const AREA_WHO: DescribeWords["areaWho"] = {
  enemies: "Địch",
  allies: "Đồng minh",
  all: "Mọi người",
};

const AURA_WHO: DescribeWords["auraWho"] = {
  all: "Sinh vật không phải linh thể",
  allies: "Đồng minh không phải linh thể",
  foes: "Địch không phải linh thể",
};

const TARGET_TEXT: DescribeWords["targetText"] = {
  self: "Bản thân",
  "single-enemy": "Một địch",
  "single-ally": "Một đồng minh",
  "single-other-ally": "Một đồng minh khác",
  "single-any": "Một mục tiêu bất kỳ",
  "single-dead-ally": "Một đồng minh đã chết",
  "allied-spirit": "Một linh thể đồng minh",
  "enemy-spirit": "Một linh thể địch",
  "enemy-minion": "Một thuộc hạ của địch",
  "own-minion": "Một thuộc hạ của bạn",
  "allied-minion": "Một thuộc hạ đồng minh",
  "allied-summoned-creature": "Một sinh vật triệu hồi đồng minh",
  "single-ally-not-spirit": "Một đồng minh, không phải linh thể",
  companion: "Thú cưng của bạn",
  "living-companion": "Thú cưng còn sống của bạn",
};

function chainRole(role: string): string {
  return RAW_WORD[role] ?? role;
}

function who(selfOnly: boolean): string {
  return selfOnly ? "bạn" : "nó";
}

/** A status's typed armor, "+30 nguyên_tố giáp" as describe.ts joins it, in Vietnamese order. */
const kindedArmor = (text: string): string =>
  text.replace(/^(\S+) (.+) giáp$/, (_, amount: string, kind: string) => {
    const words = kind
      .split(" ")
      .map((word) => (word in DAMAGE_AFTER ? DAMAGE_AFTER[word as DamageType].trim() : word));
    return `${amount} giáp chống sát thương ${words.join(" ")}`;
  });

/** "của bạn nguyền" as countAll joins it: the owner after the noun. */
function counted(text: string): { readonly noun: string; readonly owner: string | undefined } {
  const match = /^(bạn|mục tiêu)\u2063 (.*)$/.exec(text);
  return match === null
    ? { noun: text, owner: undefined }
    : { noun: match[2] ?? "", owner: match[1] };
}

function countedNoun(text: string): string {
  const { noun, owner } = counted(text);
  return owner === undefined ? `số ${noun}` : `số ${noun} của ${owner}`;
}

/** A creature a skill makes that is not named after it: a minion, a pet. */
const CREATURE: Readonly<Record<string, string>> = {
  "Bone Fiend": "Ác Quỷ Xương",
  "Bone Horror": "Quái Xương",
  "Bone Minion": "Thuộc Hạ Xương",
  "Flesh Golem": "Golem Thịt",
  Fury: "Linh Thể Cuồng Nộ",
  "Jagged Horror": "Quái Lởm Chởm",
  "Shambling Horror": "Quái Lê Bước",
  "Vampiric Horror": "Quái Hút Máu",
  Wolf: "Sói",
};

function creature(name: string): string {
  return CREATURE[name] ?? name;
}

const PROFESSIONS: readonly string[] = Object.values(game.professions);

/** Whose a skill is: "của Tử Linh Sư", "thuộc Phép Lửa", "của Tử Linh Sư thuộc Phép Lửa". */
function ownerPhrase(owners: string): string {
  const text = owners.trim();
  if (text === "") {
    return "";
  }
  const profession = PROFESSIONS.find((name) => text === name || text.startsWith(`${name} `));
  const scope = (rest: string): string =>
    rest === "elemental"
      ? "nguyên tố"
      : rest === "primary"
        ? "của thuộc tính chính"
        : `thuộc ${ids(rest)}`;
  if (profession === undefined) {
    return scope(text);
  }
  const rest = text.slice(profession.length).trim();
  return rest === "" ? profession : `${profession} ${scope(rest)}`;
}

/** A skill noun with the owners describe.ts put before it, in Vietnamese order. */
function ownedNoun(text: string, heads: readonly string[]): string {
  const head = [...heads]
    .sort((a, b) => b.length - a.length)
    .find((word) => text === word || text.endsWith(` ${word}`));
  if (head === undefined) {
    return text;
  }
  const owners = text.slice(0, text.length - head.length).trim();
  return owners === "" ? head : `${head} ${ownerPhrase(owners)}`;
}

const SPELL_WORDS = ["phép", ...Object.values(SKILL_WORD)];

const COUNTED_HEADS = [
  ...SPELL_WORDS,
  ...Object.values(WEAPON_WORD).map((word) => `đòn tấn công ${word}`),
];

/** What a count counts, an attribute describe.ts put first ("Thuần Thú kỹ năng") said after. */
function counter(text: string): string {
  return ownedNoun(ids(text), COUNTED_HEADS);
}

/** "không phải nguyền Tinh anh adrenaline Huyễn Sư phù phép kỹ năng", as joined, said in Vietnamese order. */
function skillWords(text: string): string {
  let rest = text.trim();
  const tail: string[] = [];
  let nonText = "";
  if (rest.startsWith("không phải ")) {
    const word = [...Object.values(SKILL_WORD)]
      .sort((a, b) => b.length - a.length)
      .find((candidate) => rest.startsWith(`không phải ${candidate}`));
    if (word !== undefined) {
      nonText = `không phải ${word}`;
      rest = rest.slice(nonText.length).trim();
    }
  }
  for (const word of ["Tinh anh", "dùng Adrenaline"]) {
    if (rest.startsWith(`${word} `)) {
      tail.push(word);
      rest = rest.slice(word.length).trim();
    }
  }
  if (nonText !== "") {
    tail.push(nonText);
  }
  rest = rest.replace(/ ?kỹ năng$/, "");
  const type = [...Object.values(SKILL_WORD)]
    .sort((a, b) => b.length - a.length)
    .find((word) => rest === word || rest.endsWith(` ${word}`));
  const owners = type === undefined ? rest : rest.slice(0, rest.length - type.length).trim();
  return [
    type === undefined ? "kỹ năng" : `kỹ năng ${type.replace(/^đòn /, "")}`,
    ...tail,
    ...(owners === "" ? [] : [ownerPhrase(owners)]),
  ].join(" ");
}

/** Own-skill modifiers (describe.ts joins them in English order), put in Vietnamese order. */
function tidy(text: string): string {
  return text.replace(
    /\u2063W(bạn|mục tiêu)(?:\u2063N([^\u2063]*)\u2063E)? (\u2063R )?([^\u2063]*?)\u2063K([^\u2063]*)\u2063/g,
    (
      _,
      whose: string,
      uses: string | undefined,
      half: string | undefined,
      owners: string,
      kind: string,
    ) =>
      [
        uses === undefined || uses === "1" ? "" : `${uses} `,
        kind,
        half === undefined ? "" : " tầm nửa",
        owners.trim() === "" ? "" : ` ${ownerPhrase(owners)}`,
        uses === undefined ? "" : " kế tiếp",
        ` của ${whose}`,
      ].join(""),
  );
}

export default {
  capitalize,
  lowerAll: lowerFirst,
  spaced,
  typeName,
  typeFirstWord: (type) => SKILL_WORD[type],
  blockAnswerWording: (text) => text.replace(/^lần tới khi (?:bạn|nó) đỡ một /, "nếu đó là "),
  loseWording: (text, fromSource, bearerIsFoe) =>
    text
      .replace(/^[Mm]ục tiêu mất/, fromSource ? "bạn mất" : bearerIsFoe ? "nó mất" : "mất")
      .replace(/Năng lượng nó có/, "Năng lượng bạn có"),
  bearerWording: (text, bearerIsCaster) =>
    text
      .replace(/^[Mm]ục tiêu nhận/, "nó nhận")
      .replace(/^[Mm]ục tiêu mất/, bearerIsCaster ? "bạn mất" : "nó mất"),
  ifItWording,
  gainWording: (text) => lowerFirst(text).replace(/^hồi /, ""),
  loseTargetWording: (text) => lowerFirst(text).replace(/^mục tiêu mất/, "mất"),
  stealsWording: (text) => lowerFirst(text),
  returnedWording: (text) => lowerFirst(text).replace(/^hồi sinh mục tiêu/, "được hồi sinh"),
  yourMinionsWording: (text) => text.replace(/^Thuộc hạ khác của bạn/, "Thuộc hạ của bạn"),
  onlyIfWording,
  splashOnlyClause: (condition) => (condition === "" ? "" : ` mà ${condition}`),
  eachOfWording: (reached, condition) =>
    condition === "" ? reached : `mỗi kẻ trong số ${reached} mà ${condition}`,
  requiresWording,
  requirementWording,
  requirementLine,
  anyOfWording: (texts) => joinConditions(texts, "Không bao giờ", " hoặc "),
  allOfWording: (texts) => joinConditions(texts, "Luôn luôn", " và "),
  seconds,
  blockedAttacks: { all: "đòn tấn công", melee: "đòn cận chiến", projectile: "đòn bắn" },
  blockedAttack: { all: "đòn tấn công", melee: "đòn cận chiến", projectile: "đòn bắn" },
  damageTaken,
  triggerWhen: TRIGGER_WHEN,
  secondPerson,
  arrowsWhen: ARROWS_WHEN,
  chantOrShoutEnds: "mỗi khi một thánh ca hoặc hiệu lệnh kết thúc trên nó",
  energyEmpty: "nếu Năng lượng của nó về 0",
  dropped: DROPPED,
  targetsWords: { ally: "một đồng minh", "other-ally": "một đồng minh khác", foe: "một địch" },
  nextSkill: NEXT_SKILL,
  yourNextSkill: YOUR_NEXT_SKILL,
  creates: "mỗi khi bạn tạo ra một sinh vật",
  areaAroundCreated: AREA_AROUND_CREATED,
  nextSkillKind: {
    "attack-skill": ["kỹ năng tấn công", "kỹ năng tấn công"],
    spell: ["phép", "phép"],
    hex: ["nguyền", "nguyền"],
    signet: ["ấn ký", "ấn ký"],
    "signet-at-foe": ["ấn ký nhắm vào địch", "ấn ký nhắm vào địch"],
    "shout-or-chant": ["hiệu lệnh hoặc thánh ca", "hiệu lệnh hoặc thánh ca"],
    any: ["kỹ năng", "kỹ năng"],
  },
  lowerFirst,
  aCategory,
  negatedText,
  yourCondition,
  typeWord,
  splashSide: SPLASH_SIDE,
  auraWho: AURA_WHO,
  groundAnchorText: {
    caster: "tại vị trí của bạn",
    corpse: "tại vị trí của nó",
    target: "tại vị trí mục tiêu của bạn",
  },
  share,
  categoryNoun,
  weaponText: {
    axe: "Đòn tấn công bằng rìu",
    sword: "Đòn tấn công bằng kiếm",
    hammer: "Đòn tấn công bằng búa",
    daggers: "Đòn tấn công bằng dao găm",
    scythe: "Đòn tấn công bằng lưỡi hái",
    spear: "Đòn tấn công bằng giáo",
    bow: "Đòn tấn công bằng cung",
    melee: "Đòn tấn công cận chiến",
  },
  chainRoleText: {
    lead: "Đòn mở đầu.",
    "off-hand": "Đòn tay phụ.",
    dual: "Đòn song thủ.",
  },
  followsText: {
    lead: "Phải theo sau một đòn mở đầu.",
    "off-hand": "Phải theo sau một đòn tay phụ.",
    dual: "Phải theo sau một đòn song thủ.",
  },
  neededWeapon: NEEDED_WEAPON,
  weaponWord: WEAPON_WORD,
  typeText: TYPE_TEXT,
  areaText: AREA_TEXT,
  areaAroundTarget: AREA_AROUND_TARGET,
  targetText: TARGET_TEXT,
  areaWho: AREA_WHO,
  s: () => " giây",
  onTarget: () => "trên mục tiêu",
  composedLastsAtBase: (p) => (p.lasts === p.at ? p.base : `${seconds(p.lasts)} (${p.base})`),
  attributes: (p) => `thuộc tính ${p.name}`,
  attributes2: () => "thuộc tính",
  attributePrimaryS: (p) =>
    p.scope === "primary" ? "thuộc tính chính" : `thuộc tính ${ids(p.scope)}`,
  setTo: (p) => `${p.scope} đặt về ${p.rank}`,
  allAttributes: () => "mọi thuộc tính",
  toAllAllAttributes: (p) => `${p.amount} cho ${p.value}`,
  renewedWheneverAChantOrShoutEnds: (p) =>
    `được làm mới mỗi khi một thánh ca hoặc hiệu lệnh kết thúc trên ${who(p.selfOnly)}`,
  renewedWheneverYouCastItCastsA: (p) =>
    `được làm mới mỗi khi ${who(p.selfOnly)} thi triển một phép`,
  reappliedWheneverYouCastItCastsA: (p) =>
    `được áp lại mỗi khi ${who(p.selfOnly)} thi triển một phép lên địch`,
  renewedWheneverYouTakeItTakesElemental: (p) =>
    `được làm mới mỗi khi ${who(p.selfOnly)} chịu sát thương nguyên tố`,
  renewedWheneverAnEnchantmentOnYouIt: (p) =>
    `được làm mới mỗi khi một phù phép trên ${who(p.selfOnly)} kết thúc`,
  gainAdrenalineFasterSlower: (p) =>
    `nhận Adrenaline ${p.faster > 0 ? "nhanh" : "chậm"} hơn ${p.shown}`,
  onTheBearerExpireFaster: (p) => `${p.what} trên người mang hết hạn nhanh hơn ${p.stat}`,
  enchantmentsAndStances: () => "phù phép và thế",
  enchantments: () => "phù phép",
  stances: () => "thế",
  yourAttacksAgainstItHaveCriticalChance: (p) =>
    `đòn tấn công của bạn lên nó có ${p.criticalChanceBonus}% tỉ lệ chí mạng`,
  armorAgainstYourAttacksWhileItHas: (p) =>
    `${p.armorModifier} giáp trước đòn tấn công của bạn${p.onlyWhileNoOtherHex ? " khi nó không có nguyền nào khác" : ""}`,
  youTheBearer: (p) => (p.selfOnly ? "bạn" : "người mang"),
  endsIfYouEndsIfTheBearer: (p) =>
    p.selfOnly
      ? `kết thúc nếu bạn ${secondPerson(p.phrase)}`
      : `kết thúc nếu người mang ${p.phrase}`,
  healthDegeneration: (p) => `−${p.healthPips} suy giảm Máu`,
  healthRegeneration: (p) => `+${p.healthPips} hồi phục Máu`,
  healthRegenerationForEachEnchantmentOnYou: (p) =>
    `+${p.pips} hồi phục Máu cho mỗi phù phép trên bạn (tối đa ${p.max})`,
  energyDegeneration: (p) => `−${p.energyPips} suy giảm Năng lượng`,
  energyRegeneration: (p) => `+${p.energyPips} hồi phục Năng lượng`,
  healthLostPerSkill: (p) => `−${p.amount} Máu cho mỗi kỹ năng đã dùng`,
  healthRegenerationForEachConditionOnYou: (p) =>
    `${p.healthPipsPerCondition} hồi phục Máu cho mỗi dị trạng trên bạn`,
  health: () => "Máu",
  hex: () => "nguyền",
  energy: () => "Năng lượng",
  condition: () => "dị trạng",
  regenerationForEachOnYou: (p) => `${p.pips} hồi phục ${p.what} cho mỗi ${p.each} trên bạn`,
  armorWhileWielding: (p) => `${p.sign}${p.armorModifier} giáp${wielding(p.weapon)}`,
  armorWhileNotMoving: (p) => `${p.armorWhileStill} giáp khi đứng yên`,
  healthPerSecondWhileMoving: (p) => `${p.healthPerSecondWhileMoving} Máu mỗi giây khi di chuyển`,
  healthPerSecond: (p) => `+${p.healthPerSecond} Máu mỗi giây`,
  healthPerSecondMoreInEarshotOf: (p) =>
    `thêm +${p.healthPerSecondNearSpirit} Máu mỗi giây khi ở trong tầm tiếng nói của một linh thể`,
  spellsCastInEarshotOfASpirit: (p) =>
    `phép thi triển trong tầm tiếng nói của một linh thể hồi chiêu nhanh hơn ${p.faster}%`,
  chanceToDoubleStrikeWhileWielding: (p) => `+${p.chance}% tỉ lệ đánh hai lần${wielding(p.weapon)}`,
  armorNotBelow: (p) => `−${p.amount} giáp (không dưới ${p.floor})`,
  movesAtSpeed: (p) => `di chuyển với ${p.speed}% tốc độ`,
  movesAtSpeedWhileEnchanted: (p) => `di chuyển với ${p.speed}% tốc độ khi được phù phép`,
  speedBoostsHaveNoEffect: () => "hiệu ứng tăng tốc không có tác dụng",
  cannotGainAdrenaline: () => "không thể nhận Adrenaline",
  whenThisEndsYouReturnToWhere: () => "khi hiệu ứng này kết thúc, bạn trở về chỗ đã thi triển nó",
  whenThisEndsYouShadowStepTo: (p) =>
    `khi hiệu ứng này kết thúc, bạn Ảnh Bộ tới đồng minh mà bạn đã thi triển lên, và mọi kỹ năng của bạn bị vô hiệu trong ${p.seconds} giây`,
  ofAttacksMiss: (p) => `${p.attackMissChance}% đòn tấn công đánh trượt`,
  maximumHealthAtMost: (p) => `−${p.fraction}% Máu tối đa (tối đa ${p.cap})`,
  maximumHealth: (p) => `+${p.maxHealthBonus} Máu tối đa`,
  maximumHealthPerEnchantment: (p) =>
    `+${p.maxHealthBonusPerEnchantment} Máu tối đa cho mỗi phù phép`,
  maximumEnergy: (p) => `+${p.maxEnergyBonus} Năng lượng tối đa`,
  maximumHealthPerPointOfMaximumEnergy: (p) =>
    `+${p.per} Máu tối đa cho mỗi điểm Năng lượng tối đa`,
  yourMinionsDealDamage: (p) => `thuộc hạ của bạn gây ${p.minionDamageBonus} sát thương`,
  loseMaximumHealthEachTimeAMinion: (p) =>
    `mất ${p.minionHitHealthLossPercent}% Máu tối đa mỗi lần một thuộc hạ của bạn đánh trúng`,
  conditionsYouWouldReceiveGoToYour: () =>
    "dị trạng lẽ ra bạn nhận sẽ chuyển sang thuộc hạ gần bạn nhất",
  healing: (p) => `${p.more ? "+" : "−"}${p.change} lượng hồi máu`,
  weaponDamage: (p) => `${p.change}% sát thương vũ khí`,
  dealsDamage: (p) => `gây ${p.more ? "+" : "−"}${p.change} sát thương`,
  noDeathPenalty: () => "không bị phạt khi chết",
  whenTheBearerDiesSoDoesIts: () => "khi người mang chết, người thi triển cũng chết theo",
  alliesYouResurrectReturnWithHealthAnd: (p) =>
    `đồng minh bạn hồi sinh trở lại với +${p.health} Máu và +${p.energy} Năng lượng`,
  youDieTheBearerDiesWhenIt: (p) =>
    `${p.selfOnly ? "bạn chết" : "người mang chết"} khi hiệu ứng kết thúc`,
  leavesAnExploitedCorpse: () => "để lại một cái xác đã bị khai thác",
  takeFromPhysicalDamage: (p) => `chịu ${p.sign}${p.amount} từ sát thương vật lý`,
  elementalDamageTakenIsDamage: (p) =>
    `sát thương nguyên tố phải chịu trở thành ${damageKind(p.elementalDamageTakenAs)}`,
  physicalDamageTakenIsDamage: (p) =>
    `sát thương vật lý phải chịu trở thành ${damageKind(p.physicalDamageTakenAs)}`,
  physicalDamageDealtIsDamage: (p) =>
    `sát thương vật lý gây ra trở thành ${damageKind(p.physicalDamageDealtAs)}`,
  elementalDamageDealtIsDamage: (p) =>
    `sát thương nguyên tố gây ra trở thành ${damageKind(p.elementalDamageDealtAs)}`,
  takeFromSpiritsAttacks: (p) => `chịu ${p.damageFromSpiritAttacks} từ đòn tấn công của linh thể`,
  attacksAttacksDealDamage: (p) => `${attacksWith(p.weapon)} gây ${damageKind(p.attackDamageType)}`,
  attacksHaveArmorPenetration: (p) => `đòn tấn công xuyên ${p.attackArmorPenetration}% giáp`,
  attacksAttacksDealLessMoreDamage: (p) =>
    `${attacksWith(p.weapon)} gây ${p.delta < 0 ? "ít" : "nhiều"} hơn ${p.amount} sát thương`,
  and: () => " và ",
  immuneToAnd: (p) => `miễn nhiễm với ${p.names}`,
  setOnFire: () => "bị đốt cháy",
  or: () => " hoặc ",
  cannotBeOr: (p) => `không thể bị ${p.names}`,
  attacksFromAttacks: (p) =>
    `${p.adrenalineGain}${p.adrenalineGainFasterFrom === "attacks" ? " từ đòn tấn công" : ""}`,
  yourEliteEliteSkillSUse: (p) =>
    `${p.skillType === "elite" ? "kỹ năng Tinh anh" : ids(p.skillType)} của bạn dùng ${p.name}`,
  uses: (p) => (p.skillType === "elite" ? "kỹ năng Tinh anh" : ids(p.skillType)),
  sUse: (p) => `${p.uses} ${p.skillType === "elite" ? "kỹ năng Tinh anh" : ids(p.skillType)}`,
  yourNext: (p) => `${p.next} kế tiếp của bạn dùng ${p.name}`,
  spellsTakeAsLongToCast: (p) => `phép tốn thời gian thi triển gấp ${p.castTimeMultiplier}`,
  skillsButAttacksTakeAsLongTo: (p) =>
    `kỹ năng, trừ đòn tấn công, tốn thời gian kích hoạt gấp ${p.skillActivationMultiplier}`,
  spellsAreInterruptedByAttacks: () => "phép bị đòn tấn công làm ngắt",
  slowerFaster: (p) => (p.attackDurationMultiplier > 1 ? "chậm hơn" : "nhanh hơn"),
  attacksWhileWielding: (p) => `tấn công ${p.way} ${p.change}%${wielding(p.weapon)}`,
  conditionsYouApplyLastLongerWhileWielding: (p) =>
    `dị trạng bạn gây kéo dài thêm ${p.longer}%${wielding(p.weapon)}`,
  enchantmentsYouMaintainCostTheUpkeep: (p) =>
    `phù phép bạn duy trì tốn phí duy trì gấp ${p.upkeepMultiplier}`,
  spellsThatCauseOvercastCauseMoreAs: (p) =>
    `phép gây Quá tải gây thêm ${p.overcastSurcharge} khi thi triển xong`,
  arrowsMoveAsFast: (p) => `mũi tên bay nhanh gấp ${p.projectileSpeedMultiplier}`,
  cannotCastSpells: () => "không thể thi triển phép",
  cannotAttack: () => "không thể tấn công",
  cannotUseResurrectionSkills: () => "không thể dùng kỹ năng hồi sinh",
  cannotBeTheTargetOfEnemySpells: (p) =>
    p.whileCasting
      ? "không thể bị phép của địch nhắm vào khi đang thi triển phép"
      : "không thể bị phép của địch nhắm vào",
  cannotBeTheTargetOfSpells: () => "không thể bị phép nhắm vào",
  hostileSpellsTargetingYouFail: () => "phép thù địch nhắm vào bạn đều thất bại",
  attacksAgainstYouMiss: () => "đòn tấn công nhắm vào bạn đều trượt",
  strippedOfAllEnchantmentsAndCannotBe: () => "bị lột mọi phù phép và không thể được phù phép",
  cannotBeTheTargetOfEnchantments: () => "không thể bị phù phép nhắm vào",
  cannotUseShoutsOrChants: () => "không thể dùng hiệu lệnh hay thánh ca",
  cannotUseSignets: () => "không thể dùng ấn ký",
  cannotBlockItsCasterSAttacks: () => "không thể đỡ đòn tấn công của người thi triển",
  cannotBeBlockedByBlindedFoes: () => "không thể bị địch đang Mù Lòa đỡ",
  cannotBlock: () => "không thể đỡ đòn",
  renewedForSecondsIfMovingAsIt: (p) =>
    `được làm mới thêm ${p.renewsWhileMoving} giây nếu đang di chuyển lúc sắp kết thúc`,
  cannotBeKnockedDown: () => "không thể bị đánh ngã",
  cannotBeKnockedDownByAFoe: () => "không thể bị địch đánh ngã",
  endsIfItPreventsAKnockdown: () => "kết thúc nếu nó ngăn được một lần bị đánh ngã",
  youDoNotSufferExtraDamageFrom: () => "bạn không chịu thêm sát thương từ đòn chí mạng",
  cannotLandCriticalHits: () => "không thể đánh chí mạng",
  immuneToCriticalHits: () => "miễn nhiễm với đòn chí mạng",
  spellsHaveDoubleTheDivineFavorBonus: (p) =>
    `phép ${p.attribute} được gấp đôi phần thưởng Ân Sủng Thần Linh`,
  attackSkillAttackSkills: (p) =>
    p.attackSkillsOnly === true
      ? "kỹ năng tấn công"
      : { all: "đòn tấn công", melee: "đòn cận chiến", projectile: "đòn bắn" }[p.against],
  whileBelowHealth: (p) => ` khi Máu dưới ${p.blockBelowHealth}%`,
  whileUnderOr: (p) => ` khi đang mang ${p.value}`,
  fromFoesUnderOr: (p) => ` từ địch đang mang ${p.value}`,
  whileAttacking: (p) => (p.blockWhileAttacking ? " khi đang tấn công" : ""),
  blocksTheNextChanceToBlock: (p) =>
    p.once
      ? `đỡ ${p.what} kế tiếp${p.attacker}${p.below}${p.under}${p.attacking}`
      : `${p.chance}% tỉ lệ đỡ ${p.what}${p.attacker}${p.below}${p.under}${p.attacking}`,
  within: (p) => areaOr(p.radius, p.radius2),
  alliesTo: (p) => `đồng minh ${p.around} ${p.bearer}: ${p.status}`,
  whileWielding: (p) => ` khi cầm ${NEEDED_WEAPON[p.weapon]}`,
  whileHoldingAWeaponOtherThan: (p) => ` khi cầm vũ khí không phải ${NEEDED_WEAPON[p.not]}`,
  againstFoesThatAreNotMoving: (p) =>
    p.criticalChanceBonusVersus === undefined ? "" : " trước địch đang đứng yên",
  criticalChance: (p) => `${p.chance}% tỉ lệ chí mạng${p.holding}${p.versus}`,
  gainEnergyPerCriticalHit: (p) => `nhận ${p.energyPerCritical} Năng lượng mỗi đòn chí mạng`,
  wheneverYouSuccessfullyLandACriticalHit: (p) =>
    `mỗi khi bạn đánh chí mạng thành công, bạn nhận ${p.healthPerCritical} Máu`,
  refreshesEveryTimeYouLandACritical: () => "được làm mới mỗi khi bạn đánh chí mạng",
  theNextTimeYouLandACritical: (p) =>
    p.endsWhenFired ? "lần tới khi bạn đánh chí mạng" : "mỗi khi bạn đánh chí mạng",
  with: (p) =>
    p.weapon === undefined ? p.critical : `${p.critical} bằng ${NEEDED_WEAPON[p.weapon]}`,
  removeStatusFromYourTarget: (p) =>
    p.kind === "remove-status"
      ? `${p.when}: ${lowerFirst(p.text)} khỏi mục tiêu của bạn`
      : `${p.when}: ${lowerFirst(p.text)}`,
  ifOneIsRemovedYouLoseEnergy: (p) =>
    `nếu một trong số đó bị gỡ, bạn mất ${p.energyIfRemoved} Năng lượng hoặc hiệu ứng kết thúc`,
  endsAfterIncomingAttackS: (p) => `kết thúc sau ${p.endsAfterAttacks} đòn tấn công nhận vào`,
  endsAfterYourNextAttackSHit: (p) =>
    p.endsAfterAttackCount2 === 1
      ? "kết thúc sau đòn tấn công kế tiếp của bạn, dù trúng, trượt hay bị đỡ"
      : `kết thúc sau ${p.endsAfterAttackCount} đòn tấn công kế tiếp của bạn, dù trúng, trượt hay bị đỡ`,
  noEffectWhileUnderOr: (p) => `không có tác dụng khi đang mang ${p.suppressedWhileUnder}`,
  yourNextAttackSCannotBeBlocked: (p) =>
    p.unblockableAttacks2 === 1
      ? "đòn tấn công kế tiếp của bạn không thể bị đỡ"
      : `${p.unblockableAttacks} đòn tấn công kế tiếp của bạn không thể bị đỡ`,
  attacksCannotBeBlocked: (p) => `${attacksWith(p.weapon)} không thể bị đỡ`,
  whileYouWieldAnAWeapon: (p) => `khi bạn cầm vũ khí gây ${damageKind(p.weaponDamage)}, ${p.hit}`,
  forEachEnchantmentRemovedSCasterLoses: (p) =>
    `với mỗi phù phép của ${p.name} bị gỡ, người thi triển ${p.name2} mất ${p.percentOfMax}% Máu tối đa`,
  with2: (p) => (p.weapon === undefined ? "" : ` bằng ${NEEDED_WEAPON[p.weapon]}`),
  endsAfterHitS: (p) => `kết thúc sau ${p.count} đòn trúng${p.how}`,
  spellSpells: (p) => (p.one ? "phép" : `${p.count} phép`),
  yourNextCostsCostLessEnergy: (p) =>
    `${p.one ? "phép" : p.next} kế tiếp của bạn tốn ít hơn ${p.costReduction} Năng lượng`,
  yourNextRechargesRechargeFaster: (p) =>
    `${p.one ? "phép" : p.next} kế tiếp của bạn hồi chiêu nhanh hơn ${p.rechargeFaster}%`,
  forYourNext: (p) => `cho ${p.next} kế tiếp của bạn`,
  theirProjectilesMoveAsFast: (p) => `đạn của chúng bay nhanh gấp ${p.projectileSpeedMultiplier}`,
  noOvercast: () => "không Quá tải",
  spreadsToAdjacentCombatants: () => "lây sang các chiến binh kề bên",
  nextAttackSkillDamage: (p) =>
    `kỹ năng tấn công kế tiếp: ${lowerFirst(p.condition)}: +${p.more} sát thương`,
  attacks: () => "tấn công",
  makesAMeleeAttack: () => "thực hiện một đòn cận chiến",
  moves: () => "di chuyển",
  takesDamage: (p) => `chịu ${p.damageTakenMultiplier} sát thương`,
  takesDamageFromTheNextAttack: (p) =>
    `chịu ${damageTaken(p.attackDamageTakenMultiplier)} sát thương từ đòn tấn công kế tiếp`,
  damageTaken2: (p) => `−${p.damageReduction} sát thương phải chịu`,
  damageTakenPerRankOfAtMost: (p) =>
    `−${p.now} sát thương phải chịu (${p.perRank} mỗi cấp ${p.attribute}, tối đa ${p.max})`,
  damageTakenMoreEachHit: (p) => `−${p.step} sát thương phải chịu, thêm ${p.step} mỗi đòn trúng`,
  theNextHitDealsLessDamage: (p) =>
    `đòn trúng kế tiếp gây ít hơn ${p.nextDamageReduction} sát thương`,
  damageTakenWhileCastingS: (p) =>
    `−${p.amount} sát thương phải chịu khi đang thi triển ${SKILL_WORD[p.skillType]}`,
  lessDamage: (p) => `ít hơn ${p.value}% ${damageKind(p.type)}`,
  lessDamageFromFoesWithAHex: (p) =>
    `ít hơn ${p.fraction}% sát thương từ địch mang nguyền của ${p.name}`,
  lessDamageFromFoesSufferingFrom: (p) =>
    `ít hơn ${p.fraction}% sát thương từ địch đang chịu ${p.name}`,
  damageTakenFromFoesWithLessHealth: (p) =>
    `−${p.damageReductionFromWeakerFoe} sát thương phải chịu từ địch có ít Máu hơn`,
  damageTakenFromFoesWithACondition: (p) =>
    `−${p.damageReductionFromConditionedFoe} sát thương phải chịu từ địch mang dị trạng`,
  lessDamageFromSpells: (p) => `ít hơn ${p.less}% sát thương từ phép`,
  damageOverInASecondIsHealed: (p) => `sát thương vượt quá ${p.cap} trong một giây được hồi lại`,
  physicalItsPhysicalDamageTheDamageIt: (p) =>
    p.from === "physical" ? "sát thương vật lý của nó" : "sát thương nó chịu từ đòn tấn công",
  whichTakesLessOfIt: (p) => `, người đó chịu ít hơn ${p.reduction}`,
  goesToItsCaster: (p) => `${share(p.fraction)} ${p.hits} chuyển sang người thi triển${p.less}`,
  theDamageYouTakeGoesToYour: (p) =>
    `${share(p.redirectsDamageToMinion)} sát thương bạn chịu chuyển sang thuộc hạ gần bạn nhất`,
  damageFromASingleHitIsCapped: (p) =>
    `sát thương từ một đòn trúng bị giới hạn ở ${p.maxDamageFractionPerHit}% Máu tối đa`,
  eachHitItCapsCostsTheCaster: (p) =>
    `mỗi đòn bị giới hạn khiến người thi triển tốn ${p.casterEnergyPerReduction} Năng lượng, và hiệu ứng kết thúc khi người thi triển không trả nổi`,
  damageFromASingleAttackIsCapped: (p) =>
    `sát thương từ một đòn tấn công bị giới hạn ở ${p.attackDamageCapFraction}% Máu tối đa`,
  lifeStolen: (p) => `−${p.lifeStealReduction} Máu bị hút`,
  yourHealthSacrificesAreLarger: (p) => `lượng Máu bạn hiến tế lớn hơn ${p.sacrificeMultiplier}%`,
  knockdownsLastAtLeastS: (p) => `bị đánh ngã kéo dài ít nhất ${p.knockdownMinSeconds} giây`,
  itsSpiritLosesHealthEachTime: (p) => `linh thể của nó mất ${p.sourceLosesHealth} Máu mỗi lần`,
  reappliedAsItWouldEndWhileYou: (p) =>
    `được áp lại lúc sắp kết thúc nếu ${who(p.selfOnly)} còn một nguyền khác`,
  chantsAndShoutsLastLongerOnIt: (p) => `thánh ca và hiệu lệnh trên nó kéo dài thêm ${p.longer}%`,
  attacksDealLessMoreDamage: (p) =>
    `đòn tấn công gây ${p.attackDamageDelta2 < 0 ? "ít" : "nhiều"} hơn ${p.attackDamageDelta} sát thương`,
  movesFaster: (p) => `di chuyển nhanh hơn ${p.moveSpeedMultiplier}%`,
  healthRegenerationDegeneration: (p) =>
    `${p.healthPips} ${p.healthPips2 > 0 ? "hồi phục" : "suy giảm"} Máu`,
  armor: (p) => `${p.armorModifier} giáp`,
  attacksFaster: (p) => `tấn công nhanh hơn ${p.value}%`,
  aOr: (p) => `một ${ids(p.categories)}`,
  listComma: () => ", ",
  whileUnderOr2: (p) => `khi đang mang ${p.under}: ${p.gains}`,
  once: () => "một lần",
  times: (p) => `${p.stat} lần`,
  endsAfterItTakesEffect: (p) => `kết thúc sau khi phát huy tác dụng ${p.times}`,
  theNextHexFailsAndItsCaster: (p) =>
    `nguyền kế tiếp thất bại, và người thi triển nó chịu ${p.damage} sát thương`,
  theNextSpellItCastsAtFoe: (p) =>
    `phép kế tiếp nó thi triển lên ${p.on === "foe-targeted" ? "một địch" : "một đồng minh"} thất bại: ${p.what}`,
  theNextTouchSkillsUsedAgainstYou: (p) =>
    `${p.failsFoeTouchSkills} kỹ năng chạm kế tiếp dùng lên bạn thất bại`,
  foesWithinFoes: (p) =>
    p.area === undefined ? `địch trong phạm vi ${p.radius}` : `địch ${p.area}`,
  moreEachSecond: (p) => `, thêm ${p.growth} mỗi giây`,
  eachSecondItAndTakeDamage: (p) =>
    `mỗi giây, ${p.hitsBearer ? "nó và " : ""}${p.foes} chịu ${p.damage} sát thương${kindWord(p.kind)}${p.more}`,
  second: () => "giây",
  seconds2: (p) => `${p.every} giây`,
  everySecondSeconds: (p) => `mỗi ${p.value}: ${p.what}`,
  itsSpiritLosesHealthForEachOne: (p) => `linh thể của nó mất ${p.amount} Máu cho mỗi kẻ bị thương`,
  itsSpiritLosesHealthForEachOne2: (p) =>
    `linh thể của nó mất ${p.amount} Máu cho mỗi kẻ được hồi máu`,
  everyAttack: () => "mọi đòn tấn công",
  theNextAttack: () => "đòn tấn công kế tiếp",
  theNextAttacks: (p) => `${p.times} đòn tấn công kế tiếp`,
  typelessAsDamage: (p) => (p.type === "typeless" ? "" : ` dưới dạng ${damageKind(p.type)}`),
  ofTheDamageOfThatHitIt: (p) =>
    `${p.share}% sát thương của ${p.attacks} đánh trúng nó dội ngược về kẻ tấn công${p.kind}, tối đa ${p.max}`,
  eachAttackItLandsHasAChance: (p) =>
    `mỗi đòn tấn công nó đánh trúng có ${p.chance}% tỉ lệ gây sát thương lên chính nó thay vào đó, tối đa ${p.max}`,
  theNextDamageOrLifeStealHeals: (p) =>
    `sát thương hoặc hút Máu kế tiếp hồi lại đúng lượng đó thay vào đó, tối đa ${p.reversesNextDamage}`,
  theNextDamageIsNegatedAndIts: (p) =>
    `sát thương kế tiếp bị vô hiệu và nguồn gây ra nó chịu lượng đó thay vào đó, tối đa ${p.cap}`,
  meleeAttacksNeitherHitNorFailTo: (p) =>
    `đòn cận chiến không trúng cũng không trượt, mà mỗi đòn gây ${p.damage} sát thương thay vào đó`,
  allDamageHealsForThatMuchInstead: (p) =>
    `mọi sát thương hồi lại đúng lượng đó thay vào đó, tối đa ${p.cap} mỗi đòn`,
  theNextDamageOrLifeStealThat: (p) =>
    `sát thương hoặc hút Máu kế tiếp lẽ ra giết ${who(p.selfOnly)} bị vô hiệu`,
  whenOneAllySIsSpentIt: () =>
    "khi hiệu ứng của một đồng minh cạn, nó kết thúc trên mọi người khác",
  gainMoreStrikeStrikesOfAdrenalinePer: (p) =>
    `nhận thêm ${p.extraStrikesPerHit} đòn Adrenaline mỗi đòn trúng`,
  skillsRechargeFaster: (p) => `kỹ năng hồi chiêu nhanh hơn ${p.skillRechargeFaster}%`,
  skillsCostMoreLessEnergy: (p) =>
    `kỹ năng tốn ${p.change2 > 0 ? "nhiều" : "ít"} hơn ${p.change}% Năng lượng`,
  spellsAndBindingRitualsRechargeFaster: (p) =>
    `phép và nghi thức trói buộc hồi chiêu nhanh hơn ${p.faster}%`,
  spellsRechargeFaster: (p) => `phép hồi chiêu nhanh hơn ${p.spellRechargeFaster}%`,
  bindingRitualsRechargeFaster: (p) => `nghi thức trói buộc hồi chiêu nhanh hơn ${p.faster}%`,
  enchantmentsRechargeFaster: (p) => `phù phép của ${p.name} hồi chiêu nhanh hơn ${p.faster}%`,
  hexTheTargetSYour: (p) => (p.category === "hex" ? "\u2063Wmục tiêu" : "\u2063Wbạn"),
  skillsHaveArmorPenetration: (p) => `kỹ năng của ${p.name} xuyên ${p.pierce}% giáp`,
  yourTheBearerSSkillsCannotBe: (p) =>
    `kỹ năng của ${p.selfOnly ? "bạn" : "người mang"} không thể bị ngắt`,
  theNextTimeYouWouldBeInterrupted: () => "lần tới khi bạn lẽ ra bị ngắt, bạn không bị",
  youCannotBeInterruptedEachTimeYou: (p) =>
    `bạn không thể bị ngắt; mỗi lần lẽ ra bị ngắt, bạn mất ${p.amount} Năng lượng hoặc hiệu ứng này kết thúc`,
  youCannotBeInterruptedEachTimeYou2: (p) =>
    `bạn không thể bị ngắt; mỗi lần lẽ ra bị ngắt, bạn mất 1 phù phép của ${p.profession} hoặc hiệu ứng này kết thúc`,
  conditionsOnExpireFaster: (p) => `dị trạng trên ${p.bearer} hết hạn nhanh hơn ${p.faster}`,
  hexesOnExpireFaster: (p) => `nguyền trên ${p.bearer} hết hạn nhanh hơn ${p.faster}%`,
  theNextHexOnLastsLonger: (p) =>
    `nguyền ${ids(p.of)} kế tiếp trên ${p.bearer} kéo dài thêm ${p.longer}`,
  hexesCastOnTakeAsLongTo: (p) =>
    `nguyền thi triển lên ${p.bearer} tốn thời gian thi triển gấp ${p.times}`,
  otherAlliesSpellsOnTakeAsLong: (p) =>
    `phép của các đồng minh khác lên ${p.bearer} tốn thời gian thi triển gấp ${p.times}`,
  yourSpellsOnTakeAsLongTo: (p) =>
    `phép của bạn lên ${p.bearer} tốn thời gian thi triển gấp ${p.times}`,
  enchantmentsCastOnCostLessEnergyMinimum: (p) =>
    `phù phép thi triển lên ${p.bearer} tốn ít hơn ${p.less} Năng lượng, tối thiểu 1`,
  hitsWithAnAttack: () => "đánh trúng bằng một đòn tấn công",
  failsToHit: () => "đánh trượt",
  hitsWithAnAttackSkill: () => "đánh trúng bằng một kỹ năng tấn công",
  skillEffectEndsIfYouUseA: (p) =>
    p.selfOnly || p.category === "skill-effect"
      ? "kết thúc nếu bạn dùng một kỹ năng"
      : "kết thúc nếu người mang dùng một kỹ năng",
  endsIfYouUseAnAdrenalSkill: () => "kết thúc nếu bạn dùng một kỹ năng dùng Adrenaline",
  endsIfYouUseANonAdrenal: () => "kết thúc nếu bạn dùng một kỹ năng không dùng Adrenaline",
  endsIfYouUseANonSkill: (p) => `kết thúc nếu bạn dùng một kỹ năng không phải ${ids(p.kind)}`,
  endsIfYouUseAnAttackSkill: () => "kết thúc nếu bạn dùng một kỹ năng tấn công",
  endsIfYouUseASkillOn: () => "kết thúc nếu bạn dùng một kỹ năng lên nó",
  endsIfYouUseASkillThat: (p) =>
    `kết thúc nếu bạn dùng một kỹ năng không phải ${p.NEXT_SKILL_KIND}`,
  hexHexedEnchanted: (p) => (p.category === "hex" ? "bị nguyền" : "được phù phép"),
  becomesOr: (p) => `trở nên ${p.gained}`,
  theBearerIsDestroyedWhenItExpires: () => "người mang bị tiêu diệt khi hiệu ứng hết hạn",
  theMinionsYouItTookBecomeMasterless: (p) =>
    `thuộc hạ mà ${who(p.selfOnly)} đã chiếm trở thành vô chủ khi hiệu ứng kết thúc`,
  whenTheBearerDiesRisesWhereIt: (p) =>
    p.masterless === true
      ? `khi người mang chết, ${p.stands} trỗi dậy tại chỗ nó ngã xuống, không có chủ`
      : `khi nó chết, ${p.stands} đứng dậy thế chỗ nó`,
  composedKindBoundWhenOn: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.on],
  endsIfItEndsIfYou: (p) =>
    p.onFoe ? `kết thúc nếu nó ${p.when}` : `kết thúc nếu bạn ${secondPerson(p.when)}`,
  all: (p) =>
    p.once && p.against === "all"
      ? p.text.replace(/^lần tới khi (?:bạn|nó) đỡ một /, "nếu đó là ")
      : p.text,
  whileHoldingAnItem: (p) =>
    tidy(p.onlyWhileHoldingItem && !p.holdingSaid ? `${p.stats} khi cầm vật phẩm` : p.stats),
  composedIndexText: (p) => tidy(p.index === 0 ? p.text : capitalize(p.text)),
  listSentence: () => ". ",
  physicalAttacks: (p) =>
    p.weapon !== undefined
      ? attacksWith(p.weapon)
      : p.physicalOnly
        ? "đòn tấn công vật lý"
        : "đòn tấn công",
  attackSkillsPhysicalAttacks: (p) => (p.attackSkillsOnly ? attackSkillsWith(p.weapon) : p.value),
  foesYourHitGetFor: (p) =>
    `địch bị ${p.attacks} của bạn đánh trúng chịu ${p.statusName} trong ${p.durationSeconds}`,
  foesYourHitTake: (p) => `địch bị ${p.attacks} của bạn đánh trúng chịu ${p.riderDamage}`,
  foesYourHitLose: (p) =>
    `địch bị ${p.attacks} của bạn đánh trúng mất ${p.count} ${categoryNoun(p.count2, p.category)}`,
  andSoDoFoesAdjacentToThem: (p) => `${p.pop}, và địch kề bên chúng cũng vậy`,
  stealUpToHealth: (p) => `${p.attacks} hút tối đa ${p.amount} Máu`,
  yourPetSAttacksHealYouFor: (p) => `đòn tấn công của thú cưng hồi cho bạn ${p.amount} Máu`,
  yourInterruptFoesTheyHit: (p) => `${p.attacks} của bạn ngắt địch mà chúng đánh trúng`,
  your: (p) => `${p.attacks} của bạn: ${lowerFirst(p.text)}`,
  attackSkillsPhysicalAttacks2: (p) =>
    p.attackSkillsOnly
      ? attackSkillsWith(p.weapon)
      : p.weapon === undefined
        ? "đòn tấn công vật lý"
        : attacksWith(p.weapon),
  foesThatBlockYourGetFor: (p) =>
    `địch đỡ ${p.attacks} của bạn chịu ${p.statusName} trong ${p.durationSeconds}`,
  foesThatBlockYour: (p) => `địch đỡ ${p.attacks} của bạn: ${lowerFirst(p.text)}`,
  damage: (p) => damage(p.amount, p.type),
  physical: () => "vật lý",
  elemental: () => "nguyên tố",
  armor2: () => "giáp",
  listSpace: () => " ",
  listColon: () => ": ",
  fullStop: () => ".",
  againstProjectileAttacks: (p) =>
    p.projectile ? `${kindedArmor(p.text)} trước đòn bắn` : kindedArmor(p.text),
  thatAllyIsHealedFor: (p) => `đồng minh đó được hồi ${p.amount} Máu`,
  youLoseItsCasterLoses: (p) => (p.bearerIsCaster ? "bạn mất" : "người thi triển nó mất"),
  energy2: (p) => `${p.who} ${p.amount} Năng lượng`,
  orSpell: (p) => `phép ${ownerPhrase(p.value.split(" hoặc ").map(ids).join(" hoặc "))}`,
  wheneverYouCastItCastsAnA: (p) =>
    `mỗi khi ${who(p.bearerIsCaster)} thi triển một ${p.spell} lên một đồng minh, ${p.value}`,
  composedKindBoundWhenEvent: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.event],
  youOrItOr: (p) => (p.bearerIsCaster ? `bạn ${p.phrases}` : `nó ${p.phrases2}`),
  whenItOrOrAtOnce: (p) =>
    p.length === 0 ? p.death : `khi nó ${p.others}, hoặc ngay lập tức ${p.death}`,
  whenItOr: (p) => `khi nó ${p.on}`,
  composedBearerIsCaster: (p) => (p.bearerIsCaster ? YOUR_NEXT_SKILL : NEXT_SKILL),
  theNextTime: (p) => `lần tới khi ${p.doer}`,
  composedEventWhenOf: (p) => ARROWS_WHEN[p.event] ?? p.whenOf,
  wheneverYourArrowsOr: (p) => `mỗi khi mũi tên của bạn ${p.on}`,
  wheneverOnACreatureWithLessHealth: (p) =>
    `mỗi khi ${p.doer}${p.victimHasLessHealth === undefined ? "" : " lên một sinh vật có ít Máu hơn"}`,
  and2: () => ", và ",
  andAnd: (p) => (p.when === undefined ? p.each : `${p.when}: ${p.each}`),
  youItAnd: (p) => `${p.when}: ${who(p.bearerIsCaster)} và ${p.answer}`,
  youAndAllPartyMembersAreHealed: (p) =>
    `${DROPPED}: bạn và mọi thành viên tổ đội được hồi ${p.healed} Máu`,
  composedWhat: (p) => `${DROPPED}: ${p.what}`,
  meleeHitsWithAMeleeAttackHits: (p) =>
    p.weapon === "melee"
      ? "đánh trúng bằng một đòn cận chiến"
      : `đánh trúng bằng ${NEEDED_WEAPON[p.weapon]}`,
  meleeIsHitByAFoeS: (p) =>
    p.weapon === "melee"
      ? "bị đòn cận chiến của địch đánh trúng"
      : `bị đòn tấn công bằng ${NEEDED_WEAPON[p.weapon]} của địch đánh trúng`,
  with3: (p) => `${TRIGGER_WHEN[p.event]} bằng ${NEEDED_WEAPON[p.weapon]}`,
  youGainEnergy: (p) => `bạn nhận ${p.amount} Năng lượng`,
  allYourSkillsAreRecharged: () => "mọi kỹ năng của bạn được hồi chiêu",
  yourPartyIsHealedFor: (p) => `tổ đội của bạn được hồi ${p.amount} Máu`,
  takeDamage: (p) => `${lowerFirst(p.upTo)} chịu ${damage(p.amount, p.type)}`,
  areHealedFor: (p) => `${lowerFirst(p.upTo)} được hồi ${p.amount} Máu`,
  composedUpToText: (p) => `${lowerFirst(p.upTo)}: ${lowerFirst(p.text)}`,
  ifTargetFoeDiesWhileHexedWith: (p) =>
    p.bearerIsFoe
      ? "nếu địch mục tiêu chết khi đang mang nguyền này"
      : "nếu một đồng minh chết khi đang mang phù phép này",
  and3: (p) => `${p.who}, ${p.flatMap}`,
  hasASpellInterrupted: () => "bị ngắt một phép",
  isStruckForDamageWhileUsingA: (p) =>
    `bị trúng ${damageKind(p.damageType)} khi đang dùng một kỹ năng`,
  takesDamageFromAFoe: (p) => `chịu ${damageKind(p.damageType)} từ một địch`,
  takesMoreThanDamageFromAFoe: (p) => `chịu hơn ${p.minDamage} sát thương từ một địch`,
  hasItsHealthDroppedBelowByDamage: (p) => `bị sát thương làm Máu tụt dưới ${p.healthBelow}%`,
  isMoreThanFromYou: (p) => `cách bạn hơn ${p.apartBeyond}`,
  hitsWithAAttack: (p) => `đánh trúng bằng một đòn ${chainRole(p.chainRole)}`,
  isHitByAnAttackAAttack: (p) =>
    `bị ${p.role === undefined ? "một đòn tấn công" : `một đòn ${chainRole(p.role)}`} của người thi triển đánh trúng`,
  blocksAAttack: (p) => (p.blocked === "melee" ? "đỡ một đòn cận chiến" : "đỡ một đòn bắn"),
  losesAEnchantment: (p) => `mất một phù phép của ${p.name}`,
  hex2: (p) => (p.scopeAdjective === "" ? "nguyền" : `nguyền ${ownerPhrase(p.scopeAdjective)}`),
  appliesAnAToAFoe: (p) => `gây một ${p.words} lên một địch`,
  spell: (p) => (p.type === undefined ? "phép" : typeName(p.type)),
  onAllyAnAllyAFoe: (p) => ` lên ${p.targets === "ally" ? "một đồng minh" : "một địch"}`,
  castsAnA: (p) => `thi triển một ${ownedNoun(p.words, SPELL_WORDS)}${p.on}`,
  non: (p) => `không phải ${SKILL_WORD[p.notType]}`,
  elite: () => "Tinh anh",
  adrenal: () => "dùng Adrenaline",
  skill: () => "kỹ năng",
  isTargetedByYour: (p) => `bị ${skillWords(p.words)} của bạn nhắm vào`,
  on: (p) =>
    p.targets === undefined
      ? ""
      : ` lên ${{ ally: "một đồng minh", "other-ally": "một đồng minh khác", foe: "một địch" }[p.targets]}`,
  usesAnA: (p) => `dùng một ${skillWords(p.words)}${p.on}`,
  health2: (p) => `${p.amount} Máu`,
  energy3: (p) => `${p.amount} Năng lượng`,
  takeDamage2: (p) => `chịu ${damage(p.amount, p.type)}`,
  loseAllAllS: (p) => `mất ${p.value === "all" ? "mọi" : p.value} ${category(p.category)}`,
  all2: (p) => `tất cả ${p.side}`,
  upTo: (p) => `tối đa ${p.maxTargets} ${p.side}`,
  withinOfThatCreature: (p) =>
    AREA_AROUND_CREATED.get(p.radius) ?? `trong phạm vi ${p.radius2} quanh sinh vật đó`,
  gain: (p) => `nhận ${p.answer}`,
  youGain: (p) => `${p.when}: ${p.gains ? `bạn nhận ${p.answers}` : p.answers}`,
  onIt: () => "trên nó",
  damageOnIt: (p) => `${p.value}${damage(p.amount, p.type)} ${p.perCount}`,
  composedWhenWhat: (p) => `${p.when}: ${p.what}`,
  itsAdjacentAllies: () => "đồng minh kề bên nó",
  itsAlliesWithin: (p) => `đồng minh của nó ${p.area ?? `trong phạm vi ${p.radius}`}`,
  itsAdjacentAlliesItsAlliesWithin: (p) =>
    !p.bearerIsFoe ? `${lowerFirst(p.foesWithin)}${p.only}` : p.value,
  bearerBlocksMeleeMeleeProjectile: (p) => (p.on === "bearer-blocks-melee" ? "cận chiến" : "bắn"),
  whenYouBlockYouAndAlliesAre: (p) =>
    `khi bạn đỡ đòn, bạn và đồng minh ${p.area} được hồi ${p.amount} Máu`,
  eachBlockCostsYouEnergyOrThis: (p) =>
    `mỗi lần đỡ đòn tốn của bạn ${p.amount} Năng lượng, nếu không hiệu ứng này kết thúc`,
  youGainEnergyForEachSuccessfulAttack: (p) =>
    `bạn nhận ${p.amount} Năng lượng cho mỗi đòn ${p.kind} đỡ được`,
  wheneverYouBlockAAttackThisWay: (p) =>
    `mỗi khi bạn đỡ một đòn ${p.kind} theo cách này, kẻ tấn công chịu ${damage(p.amount, p.type)}`,
  withinOfYouFoes: (p) =>
    `địch ${AREA_TEXT.get(p.radius) ?? `trong phạm vi ${p.radius2} quanh bạn`}`,
  ifYouBlockAAttackSufferFrom: (p) =>
    `nếu bạn đỡ một đòn ${p.kind}, ${p.foes} chịu ${p.statusName} trong ${p.resolveMagnitudeAtRanks} giây`,
  ifYouBlockAAttack: (p) => `nếu bạn đỡ một đòn ${p.kind}, ${p.foes}: ${lowerFirst(p.text)}`,
  stealsHealthFromThatFoe: (p) => `hút ${p.amount} Máu từ địch đó`,
  loses: (p) => `mất ${p.count} ${categoryNoun(p.count2, p.category)}`,
  itTakesDamage: (p) => `nó chịu ${damage(p.amount, p.type)}`,
  takeDamage3: (p) => `${p.splashed} chịu ${damage(p.amount, p.type)}`,
  thatAttackIsInterruptedAndAnd: (p) => `${p.when}, đòn tấn công đó bị ngắt và ${p.hurt}`,
  itIsInterruptedAndYouLoseEnergy: (p) =>
    `${p.when}, nó bị ngắt và bạn mất ${p.amount} Năng lượng, nếu không hiệu ứng này kết thúc`,
  ofThatSkillSBaseEnergyCost: (p) => `${p.share} chi phí Năng lượng gốc của kỹ năng đó`,
  energy4: (p) => `${p.amount} Năng lượng`,
  youAreHealedAreHealedIsHealed: (p) =>
    p.bearerIsCaster && p.length === 0
      ? "bạn được hồi"
      : p.bearerIsCaster
        ? "được hồi"
        : "được hồi",
  forOfThatSkillSEnergyCost: (p) => `${p.healed} ${p.share} chi phí Năng lượng của kỹ năng đó`,
  forWord: (p) => `${p.healed} ${p.amount} Máu`,
  plus: () => " cộng ",
  youGainGainsPlus: (p) => `${p.bearerIsCaster ? "bạn nhận" : "nhận"} ${p.gains}`,
  theNearestOf: (p) => `kẻ gần nhất trong số ${p.splashed}`,
  upTo2: (p) => `tối đa ${p.maxTargets} ${p.splashed}`,
  itAndLoseEnergy: (p) => `nó và ${p.others} mất ${p.amount} Năng lượng`,
  bearerFoesFoesOtherFoes: (p) => (p.to === "bearer-foes" ? "địch" : "địch khác"),
  inTheAreaSufferItToo: (p) => `${p.who} trong khu vực cũng chịu nó`,
  ifASpellItThatSkill: (p) => (p.spellsOnly ? "nếu là phép, nó" : "kỹ năng đó"),
  takesThisSkillSSlotForSeconds: (p) =>
    `${p.which} chiếm ô của kỹ năng này trong ${p.seconds} giây`,
  youEnterTheSameStance: () => "bạn vào cùng thế đó",
  youLoseEnergyOrThisEnds: (p) => `bạn mất ${p.amount} Năng lượng, nếu không hiệu ứng này kết thúc`,
  thatAttackIsInterrupted: (p) => `${p.when}, đòn tấn công đó bị ngắt`,
  takes: (p) => `chịu ${p.dealt} ${p.when}`,
  bearerFatalDamageNegatedAnd: (p) =>
    p.on === "bearer-fatal-damage-negated" ? "và" : `${p.when},`,
  theFoeWhoDealtItTakesDamage: (p) => `${p.then} địch gây ra nó chịu ${damage(p.amount, p.type)}`,
  thatAttackerIsHealedFor: (p) => `${p.when}, kẻ tấn công đó được hồi ${p.amount} Máu`,
  bearerGainsEnchantmentEnchantmentHexOrEnchantment: (p) =>
    p.on === "bearer-gains-enchantment" ? "phù phép" : "nguyền hoặc phù phép",
  theCasterOfThatTakesDamage: (p) =>
    `${p.when}, người thi triển ${p.gained} đó chịu ${damage(p.amount, p.type)}`,
  theHealerTakesDamage: (p) => `${p.when}, người hồi máu chịu ${damage(p.amount, p.type)}`,
  ofThatTarget: (p) => `${lowerFirst(p.upTo)} của mục tiêu đó ${p.what}${p.paid}`,
  healsItsCasterFor: (p) => `hồi cho người thi triển ${p.amount} Máu ${p.when}`,
  itsCasterGainsEnergy: (p) => `người thi triển nó nhận ${p.amount} Năng lượng ${p.when}`,
  theNextSkillYouUseItUses: (p) =>
    `kỹ năng kế tiếp ${who(p.bearerIsCaster)} dùng hồi chiêu lâu hơn ${p.seconds} giây`,
  itsCasterStealsHealth: (p) => `người thi triển nó hút ${p.amount} Máu ${p.when}`,
  theNearestOfTakes: (p) => `kẻ gần nhất trong số ${p.allies} chịu`,
  take: (p) => `${p.allies} chịu`,
  upToTake: (p) => `tối đa ${p.maxTargets} ${p.allies} chịu`,
  composedAlliesText: (p) => `${p.allies}: ${lowerFirst(p.text)}`,
  onAFoe: (p) => `${p.when} lên một địch`,
  adjacentToYou: () => "kề bên bạn",
  withinAroundYou: (p) => `${p.area ?? `trong phạm vi ${p.radius}`} quanh bạn`,
  otherAdjacentToYouWithinAroundYou: (p) =>
    `${SPLASH_SIDE[p.hits].replace(/ của bạn$/, "").replace(/ khác$/, "")}${p.includesCentre === true ? "" : " khác"} ${p.value}`,
  takeDamage4: (p) => `${p.yours}, ${p.reached} chịu ${damage(p.amount, p.type)}`,
  composedYoursReachedText: (p) => `${p.yours}, ${p.reached}: ${lowerFirst(p.text)}`,
  composedBearerIsCasterSaid: (p) =>
    p.bearerIsCaster ? yourCondition(p.said) : ifItWording(p.said),
  composedWhenConditionText: (p) => `${p.when}, ${p.condition}: ${lowerFirst(p.text)}`,
  bearer: (p) => lowerFirst(p.target === "bearer" ? p.bearer : p.text),
  nextAttackSkill: (p) => `kỹ năng tấn công kế tiếp: ${p.statusName} ${p.durationSeconds}`,
  nextAttackSkill2: (p) => `kỹ năng tấn công kế tiếp: ${lowerFirst(p.text)}`,
  skillTargetAroundItsTarget: (p) => (p.at === "skill-target" ? " (quanh mục tiêu của nó)" : ""),
  withYourNext: (p) => `với ${p.next} kế tiếp của bạn${p.around}: ${lowerFirst(p.text)}`,
  costsCostEnergy: (p) => `tốn ${p.energyBase} Năng lượng`,
  costsCostLessEnergy: (p) => `tốn ít hơn ${p.energyPercentOff} Năng lượng`,
  costsCostLessEnergyMinimum: (p) =>
    `tốn ít hơn ${p.energyDiscount} Năng lượng (tối thiểu ${p.energyFloor})`,
  costsCostMoreEnergy: (p) => `tốn thêm ${p.energySurcharge} Năng lượng`,
  castsCastInstantly: () => "thi triển tức thì",
  castsCastFaster: (p) => `thi triển nhanh hơn ${p.activationMultiplier}`,
  takesTakeAsLongToCast: (p) => `tốn thời gian thi triển gấp ${p.activationMultiplier}`,
  castsCastFaster2: (p) => `thi triển nhanh hơn ${p.activationSecondsLess}`,
  rechargesRechargeFaster: (p) => `hồi chiêu nhanh hơn ${p.rechargeFaster}`,
  rechargesRechargeSlower: (p) => `hồi chiêu chậm hơn ${p.rechargeSlower}`,
  lastsLastLongerShorter: (p) =>
    `kéo dài ${p.durationMultiplier2 > 1 ? "lâu" : "ngắn"} hơn ${p.durationMultiplier}`,
  healsHealLessMoreNotTheDivine: (p) =>
    `hồi máu ${p.healMultiplier < 1 ? "ít" : "nhiều"} hơn ${p.value}${p.sparesDivineFavor ? ", trừ phần thưởng Ân Sủng Thần Linh" : ""}`,
  isAreNotEasilyInterrupted: () => "không dễ bị ngắt",
  overcastYouBy: (p) => `khiến bạn Quá tải ${p.overcastPerUse}`,
  andAttack: (p) => `đòn ${ids(p.chainRoles)}`,
  attackSkillSkill: (p) =>
    p.weapon !== undefined
      ? `kỹ năng tấn công ${WEAPON_WORD[p.weapon]}`
      : p.type === undefined
        ? "kỹ năng"
        : SKILL_WORD[p.type],
  hexHexesS: (p) => `\u2063K${p.kind}\u2063`,
  thatTargetsAFoeThatTargetA: () => "nhắm vào địch",
  thatTargetsYouThatTargetYou: () => "nhắm vào bạn",
  halfRanged: () => "\u2063R",
  notFlashEnchantments: (p) => (p.notFlash ? " (trừ phù phép chớp nhoáng)" : ""),
  whileHoldingAnItem2: (p) => (p.whileHoldingItem ? "khi cầm vật phẩm, " : ""),
  nextNext: (p) => `${p.whose}\u2063N${p.one ? "1" : p.uses}\u2063E`,
  cannotBeInterrupted: () => "không thể bị ngắt",
  cannotBeBlocked: () => "không thể bị đỡ",
  costsLessEnergy: (p) => `tốn ít hơn ${p.energyDiscount} Năng lượng`,
  castsInstantly: () => "thi triển tức thì",
  rechargesInstantly: () => "hồi chiêu tức thì",
  s2: (p) => `${p.value} giây`,
  takesSLongerToRecharge: (p) => `hồi chiêu lâu hơn ${p.extraRechargeSeconds}`,
  yourNextAnd: (p) => `${p.NEXT_SKILL_KIND} kế tiếp của bạn ${p.does}`,
  youLoseAllEnergyAsItIs: () => "bạn mất toàn bộ Năng lượng khi thi triển nó",
  youGainOfItsEnergyCost: (p) => `bạn nhận lại ${p.energyGainOfCost} chi phí Năng lượng của nó`,
  itRechargesFaster: (p) => `nó hồi chiêu nhanh hơn ${p.fraction}%`,
  rechargesInstantly2: (p) => `${p.name} hồi chiêu tức thì`,
  forYourNextSkill: () => "cho kỹ năng kế tiếp của bạn",
  ifItIsAAnd: (p) => `nếu đó là ${p.kind}, ${p.does}`,
  suffer: (p) => `chịu ${p.sufferedWhat}`,
  forWord2: (p) => `${p.statusName} trong ${p.durationSeconds} (${p.status})`,
  a: (p) => `một ${category(p.category)} ${ownerPhrase(p.owners)}`,
  ifItInterruptsASkill: () => "Nếu nó ngắt một kỹ năng",
  ifThatActionWasASpell: () => "Nếu hành động đó là một phép",
  ifThatActionWasAnAttack: () => "Nếu hành động đó là một đòn tấn công",
  ifItKillsTheTarget: () => "Nếu nó giết mục tiêu",
  ifItResurrects: () => "Nếu nó hồi sinh được",
  ifASpiritDiedInThisWay: () => "Nếu một linh thể chết theo cách này",
  ifWasRemoved: (p) => `Nếu ${aCategory(p.category)} đã bị gỡ`,
  ifItRemoves: (p) => `Nếu nó gỡ được ${aCategory(p.category)}`,
  ifTargetIsBelowHealth: (p) => `Nếu mục tiêu dưới ${p.fraction}% Máu`,
  ifTargetIsAboveHealth: (p) => `Nếu mục tiêu trên ${p.fraction}% Máu`,
  ifYouHaveLessThanHealth: (p) => `Nếu bạn có ít hơn ${p.fraction}% Máu`,
  ifYouHaveLessHealthThanYour: () => "Nếu bạn có ít Máu hơn thú cưng của bạn",
  ifYourPetHasLessHealthThan: () => "Nếu thú cưng của bạn có ít Máu hơn bạn",
  ifItFollowsOffHandAnOff: (p) => `Nếu nó theo sau một đòn ${chainRole(p.role)}`,
  ifTargetHas: (p) => `Nếu mục tiêu có ${p.filteredCategory}`,
  ifTargetHasOr: (p) => `Nếu mục tiêu có ${p.categories}`,
  ifYouHave: (p) => `Nếu bạn có ${aCategory(p.category)}`,
  ifYouHaveA: (p) => `Nếu bạn có một ${category(p.category)} của ${p.name}`,
  other: (p) => (p.excluding === undefined ? "" : "khác "),
  ifYouHaveNo: (p) =>
    `Nếu bạn không có ${category(p.category)}${p.other === "" ? "" : " nào khác"}`,
  ifYouHaveNo2: (p) =>
    `Nếu bạn không có ${category(p.category)}${p.other === "" ? "" : " nào khác"} của ${p.name}`,
  ifTargetIsCastingASpellOr: (p) =>
    p.orChant === true
      ? "Nếu mục tiêu đang thi triển một phép hoặc thánh ca"
      : "Nếu mục tiêu đang thi triển một phép",
  ifTargetIsUsingASkill: () => "Nếu mục tiêu đang dùng một kỹ năng",
  ifTargetHasNoOtherHex: (p) => `Nếu mục tiêu không có nguyền nào khác của ${p.name}`,
  ifTargetIsNotAdjacentToAny: () => "Nếu mục tiêu không kề bên đồng minh nào",
  ifTargetIsNotNearAnyAllies: () => "Nếu mục tiêu không ở gần đồng minh nào",
  ifTargetHasNoAlliesWithin: (p) => `Nếu mục tiêu không có đồng minh nào trong phạm vi ${p.radius}`,
  ifTargetIsNearAnyOfYour: () => "Nếu mục tiêu ở gần một đồng minh bất kỳ của bạn",
  ifAnyOfYourAlliesIsWithin: (p) =>
    `Nếu một đồng minh bất kỳ của bạn ở trong phạm vi ${p.radius} quanh mục tiêu`,
  ifTargetIsWithinEarshot: () => "Nếu mục tiêu ở trong tầm tiếng nói",
  ifTargetIsWithinOfYou: (p) => `Nếu mục tiêu ở trong phạm vi ${p.radius} quanh bạn`,
  ifTargetIsNotMoving: () => "Nếu mục tiêu không di chuyển",
  ifTargetIsKnockedDown: () => "Nếu mục tiêu bị đánh ngã",
  ifTargetIsMoving: () => "Nếu mục tiêu đang di chuyển",
  ifTargetIsAFoe: () => "Nếu mục tiêu là một địch",
  ifTargetIsMovingFasterThanNormal: () => "Nếu mục tiêu đang di chuyển nhanh hơn bình thường",
  ifAnyFoeIsKnockedDownIf: (p) =>
    p.knockedDown === true ? `Nếu có địch ${p.where} bị đánh ngã` : `Nếu có địch ở ${p.where}`,
  ifYouHitOrMoreFoes: (p) => `Nếu bạn đánh trúng từ ${p.atLeast} địch trở lên`,
  ifNumberOrMore: (p) => {
    const { noun, owner } = counted(p.countAll);
    return owner === undefined
      ? `Nếu số ${noun} từ ${p.atLeast} trở lên`
      : `Nếu ${owner} có từ ${p.atLeast} ${noun} trở lên`;
  },
  ifAreNoMoreThan: (p) =>
    `Nếu ${countedNoun(p.countAll)} không nhiều hơn ${countedNoun(p.countAll2)}`,
  ifTargetHas2: (p) => `Nếu mục tiêu có ${p.statusName}`,
  ifTargetDoesNotHave: (p) => `Nếu mục tiêu không có ${p.statusName}`,
  ifYouHaveMoreEnergyThanTarget: () => "Nếu bạn có nhiều Năng lượng hơn mục tiêu",
  ifYouHaveLessThanEnergy: (p) => `Nếu bạn có ít hơn ${p.amount} Năng lượng`,
  ifYouAreOvercast: () => "Nếu bạn đang Quá tải",
  ifYouWield: (p) => `Nếu bạn cầm ${NEEDED_WEAPON[p.weapon]}`,
  ifYouHoldAShield: () => "Nếu bạn cầm khiên",
  ifYouAreHoldingAnItem: () => "Nếu bạn đang cầm vật phẩm",
  ifTargetHasLessHealthThanYou: () => "Nếu mục tiêu có ít Máu hơn bạn",
  ifTargetHasMoreHealthThanYou: () => "Nếu mục tiêu có nhiều Máu hơn bạn",
  ifTargetIsAttacking: () => "Nếu mục tiêu đang tấn công",
  ifTargetIsNotAttacking: () => "Nếu mục tiêu không tấn công",
  ifTargetIsCastingASpellOr2: () => "Nếu mục tiêu đang thi triển phép hoặc đang tấn công",
  ifTargetIsASummonedCreature: () => "Nếu mục tiêu là một sinh vật triệu hồi",
  ifNoSpiritIsWithinOfYou: (p) => `Nếu không có linh thể nào ${ofYou(p.radius, p.radius2)}`,
  ifASpiritIsWithinOfYou: (p) => `Nếu có linh thể ${ofYou(p.radius, p.radius2)}`,
  ifYouControlOrFewerS: (p) => `Nếu bạn điều khiển không quá ${p.count} ${ids(p.creature)}`,
  ifASpiritOrACorpseIs: (p) => `Nếu có linh thể hoặc xác ${ofYou(p.radius, p.radius2)}`,
  ifAnAllyIsDeadWithin: (p) => `Nếu có đồng minh đã chết ${areaOr(p.radius, p.radius2)}`,
  ifTargetIsNearACorpseOr: () => "Nếu mục tiêu ở gần một cái xác hoặc thú cưng của nó đã chết",
  ifTargetIsWithinOfACorpse: (p) =>
    `Nếu mục tiêu ở trong phạm vi ${p.radius} quanh một cái xác hoặc thú cưng của nó đã chết`,
  composedType: (p) => (p.type === undefined ? "" : typeWord(p.type)),
  healthForEachAllyMax: (p) => `, +${p.amount} Máu cho mỗi đồng minh ${p.area} (tối đa ${p.max})`,
  allPartyMembers: () => "Mọi thành viên tổ đội",
  allItsPartyMembers: () => "Mọi thành viên tổ đội của nó",
  allAlliedMinions: () => "Mọi thuộc hạ đồng minh",
  yourOtherMinions: () => "Thuộc hạ khác của bạn",
  within2: (p) => `${p.Who} ${p.area ?? `trong phạm vi ${p.radius}`}`,
  adjacent: (p) => capitalize(`${p.who} kề bên`),
  nearby: (p) => capitalize(`${p.who} gần đó`),
  within3: (p) => `${p.Who} ${p.area ?? `trong phạm vi ${p.radius}`}`,
  loseThatSame: (p) => `mất chính ${category(p.category)} đó`,
  loseAllAll: (p) => `mất mọi ${category(p.category)}`,
  onThem: () => "trên chúng",
  loseOneForEachOnThem: (p) => `mất một ${category(p.category)} cho mỗi ${p.countEach}`,
  lose: (p) => `mất ${p.count} ${categoryNoun(p.count2, p.category)}`,
  enchantmentAnA: () => "một",
  with4: (p) => (p.onlyBearing === undefined ? "" : ` đang mang ${category(p.onlyBearing)}`),
  usingSkills: (p) => (p.onlyUsing === undefined ? "" : ` đang dùng ${typeName(p.onlyUsing)}`),
  dead: (p) => (p.dead === true ? `${capitalize(p.living)} đã chết` : p.living),
  targetAndCasterAroundYouCasterAround: (p) =>
    `${p.includesCentre === true ? `Mục tiêu và ${lowerFirst(p.reached)}` : p.reached}${p.around === "caster" ? " quanh bạn" : ""}${p.alsoAround === "caster" ? " quanh mục tiêu và bạn" : ""}${p.bearing}${p.using}${p.onlyIf}`,
  upTo3: (p) => `Tối đa ${p.maxTargets} ${lowerFirst(p.who)}`,
  inItsRange: () => "trong tầm của nó",
  inTheArea: () => "trong khu vực",
  foes: () => "địch",
  allEveryoneYouAndAlliesAllies: (p) =>
    p.affects === "all" ? "mọi người" : p.includesCaster ? "bạn và đồng minh" : "đồng minh",
  enemiesFoesAllEveryoneYouAndAllies: (p) => `${p.value} ${areaOr(p.radius, p.radius2)}`,
  whenSprung: () => "khi bẫy sập",
  after: (p) => `sau ${seconds(p.delaySeconds)}`,
  everyFor: (p) => `mỗi ${seconds(p.everySeconds)} trong ${seconds(p.count)}`,
  whenItEnds: (p) => `Khi nó kết thúc, ${p.whom}: `,
  springsByItselfAsItsTimeRuns: () => "Tự sập khi hết thời gian",
  composedWhoText: (p) => `${capitalize(p.who)}: ${lowerFirst(p.text)}`,
  composedEndingText: (p) => `${p.ending}${lowerFirst(p.text)}`,
  composedConditionText: (p) => `${p.condition}: ${lowerFirst(p.text)}`,
  itsAttacksDealDamage: (p) => `Đòn tấn công của nó gây ${p.magnitude} sát thương`,
  thisSpiritLosesHealth: (p) => `linh thể này mất ${p.magnitude} Máu`,
  composedCondition: (p) => `${lowerFirst(p.condition)}: `,
  itsAttacks: (p) => `Đòn tấn công của nó: ${p.when}${p.what}`,
  health3: (p) => `${p.health} Máu`,
  health4: (p) => `${p.health} Máu (${p.health2})`,
  level: (p) => `cấp ${p.marked}, `,
  lastsSeconds: (p) => `, kéo dài ${p.durationSeconds} giây`,
  composedCountNameLevelTextHealthTextLasts: (p) =>
    `${p.count} ${creature(p.name)} (${p.levelText}${p.healthText}${p.lasts})`,
  itsAttacksDealDamage2: (p) => `Đòn tấn công của nó gây ${p.value} sát thương`,
  onlyOneAtATimeANew: () => "Mỗi lúc chỉ một: cái mới giết cái cũ",
  leavesCorpseCorpsesWhenItDies: (p) => `Để lại ${p.corpses} cái xác khi chết`,
  whenItDiesStandsUpInIts: (p) => `Khi nó chết, ${p.text} đứng dậy thế chỗ nó`,
  listSemicolon: () => "; ",
  inItsRange2: (p) => AREA_TEXT.get(p.radius) ?? "trong tầm của nó",
  composedAffectsWhere: (p) => `${lowerFirst(AURA_WHO[p.affects])} ${p.where}`,
  whenItDiesUnderHealthBeginFor: (p) =>
    `Khi nó chết, ${p.who} dưới ${p.below} Máu bắt đầu chịu ${p.statusName} trong ${p.duration} giây`,
  whenItDiesDeadPartyMembersAre: (p) =>
    `Khi nó chết, thành viên tổ đội đã chết ${p.where} được hồi sinh với ${p.health}% Máu và 0 Năng lượng`,
  damageTakeDamageAreHealedForHealth: (p) =>
    p.effect === "damage" ? `chịu ${p.amount} sát thương` : `được hồi ${p.amount} Máu`,
  max: (p) => ` (tối đa ${p.max})`,
  whenItDiesPerSecondItLived: (p) =>
    `Khi nó chết, ${p.who} ${p.what} cho mỗi giây nó đã sống${p.max}`,
  everySecondsHealsTheMostHurtNon: (p) =>
    `Mỗi ${p.everySeconds} giây: hồi ${p.heal} Máu cho đồng minh không phải linh thể bị thương nặng nhất ${p.where}`,
  whenANonSpiritDiesInIts: () => "Khi một sinh vật không phải linh thể chết trong tầm của nó",
  nearby2: (p) => AREA_TEXT.get(p.radius) ?? "gần đó",
  itsConditionsSpreadToEachNonSpirit: (p) =>
    `${p.when}, dị trạng của nó lây sang mỗi sinh vật không phải linh thể ${p.where} đang mang dị trạng`,
  eachOfItsTypeInItsRange: (p) =>
    `${p.when}, mỗi linh thể cùng loại trong tầm của nó có dưới ${p.below} Máu chịu ${p.damage} sát thương`,
  holdingAnItem: (p) => (p.onlyWhileHoldingItem ? " đang cầm vật phẩm" : ""),
  composedWhoWhereHoldingStatus: (p) => `${p.who} ${p.where}${p.holding}: ${p.status}`,
  perFoeHit: (p) => (p.perTarget === undefined ? "" : " cho mỗi địch bị đánh trúng"),
  forEachMeleeAttackSkillOnYour: (p) =>
    ` cho mỗi kỹ năng tấn công cận chiến trên thanh của bạn (tối đa ${p.max})`,
  withinEarshot: (p) => (p.radius === EARSHOT ? "trong tầm tiếng nói" : p.area),
  forEverySummonedCreatureYouControlMaximum: (p) =>
    ` cho mỗi sinh vật triệu hồi bạn điều khiển ${p.where} (tối đa ${p.max} Năng lượng)`,
  composedZeroAloneEachText: (p) => (p.zero ? `${p.alone} ${p.each}` : `${p.text}, +${p.each}`),
  maximum: (p) => ` (tối đa ${p.max})`,
  forEach: (p) => `cho mỗi ${counter(p.countEach)}${p.max}`,
  pointOfEnergyGained: () => "điểm Năng lượng nhận được",
  pointOfEnergyRestrictedByOvercast: () => "điểm Năng lượng bị Quá tải giới hạn",
  skillDisabledInThisWay: () => "kỹ năng bị vô hiệu theo cách này",
  orCasterOnYou: (p) => `${ids(p.categories)} ${p.on === "caster" ? "trên bạn" : p.onTarget}`,
  ofYourRecharging: (p) => `${counter(p.rechargingSkillsNoun)} đang hồi chiêu của bạn`,
  pointOfEnergyCasterYouHaveThey: (p) => `điểm Năng lượng ${p.on === "caster" ? "bạn" : "nó"} có`,
  orRemoved: (p) => `${ids(p.categories)} bị gỡ`,
  orLost: (p) => `${ids(p.categories)} của ${p.name} bị mất`,
  enchantmentYouAreMaintaining: () => "phù phép bạn đang duy trì",
  secondItWasInEffect: () => "giây nó còn hiệu lực",
  foeKnockedDown: () => "địch bị đánh ngã",
  youHaveEquipped: (p) => `${SKILL_WORD[p.type]} bạn đã trang bị`,
  adrenalineSkillTheyHave: () => "kỹ năng Adrenaline nó có",
  foeHit: () => "địch bị đánh trúng",
  within4: (p) => `${counter(p.perCountNoun)} ${areaOr(p.radius, p.radius2)}`,
  attacksSkillsS: (p) =>
    p.weapon !== undefined
      ? attacksWith(p.weapon)
      : p.type === undefined
        ? "kỹ năng"
        : SKILL_WORD[p.type],
  casterYourTargetS: (p) => (p.on === "caster" ? "bạn\u2063" : "mục tiêu\u2063"),
  s3: (p) => counter(p.perCountNoun),
  pointOfOvercast: () => "điểm Quá tải",
  skillDisabled: () => "kỹ năng bị vô hiệu",
  rechargingSkill: () => "kỹ năng đang hồi chiêu",
  pointOfEnergy: () => "điểm Năng lượng",
  removedOr: (p) => `${ids(p.categories)} bị gỡ`,
  removedOr2: (p) => `${ids(p.categories)} của ${p.name} bị gỡ`,
  maintainedEnchantment: () => "phù phép đang duy trì",
  secondHeld: () => "giây được giữ",
  adrenalineSkill: () => "kỹ năng Adrenaline",
  deadAlly: () => "đồng minh đã chết",
  knockedDownFoeFoe: (p) => (p.knockedDown === true ? "địch bị đánh ngã" : "địch"),
  ally: () => "đồng minh",
  neverAbove: (p) => `, không bao giờ vượt quá ${p.upTo}`,
  forEachRemoved: (p) =>
    p.toTarget === true || p.perRemoved === undefined
      ? ""
      : ` cho mỗi ${category(p.perRemoved)} bị gỡ`,
  perPointLost: (p) => (p.perEnergyLost === undefined ? "" : " cho mỗi điểm bị mất"),
  armorPenetration: (p) => ` (xuyên ${p.armorPenetration}% giáp)`,
  dealsDamage2: (p) => `Gây ${damage(p.magnitude, p.type)}${p.perPointLost}${p.penetration}`,
  deals: () => "Gây",
  damage2: (p) => ` sát thương${typeWord(p.type)}`,
  composedCountedConditionAmount: (p) => `${p.counted}; ${lowerFirst(p.condition)}: +${p.amount}`,
  gainHealthEqualToThisSpellS: () =>
    "Nhận lượng Máu bằng phần thưởng Ân Sủng Thần Linh của phép này",
  healsIfRelievedOf: (p) => `Hồi ${p.amount} Máu nếu được giải ${p.name}`,
  healsForOfYourCurrentHealthMaximum: (p) =>
    `Hồi ${p.magnitude} Máu hiện tại của bạn (tối đa ${p.max} Máu)`,
  youGainHealth: (p) => `Bạn nhận ${p.amount} Máu`,
  yourPetGainsHealth: (p) => `Thú cưng của bạn nhận ${p.amount} Máu`,
  ownerHealsItsOwnerForHealsFor: (p) =>
    p.recipient === "owner" ? `Hồi cho chủ nhân ${p.amount} Máu` : `Hồi ${p.amount} Máu`,
  healsForEachRemovedHealsForEach: (p) =>
    p.perRemoved !== undefined
      ? `Hồi ${p.amount} Máu cho mỗi ${category(p.perRemoved)} bị gỡ`
      : p.perDestroyedSpirit === true
        ? `Hồi ${p.amount} Máu cho mỗi linh thể bị tiêu diệt`
        : p.perEnergyLost === true
          ? `${p.recipient === "caster" ? "Bạn được hồi" : "Hồi"} ${p.amount} Máu cho mỗi điểm Năng lượng bị mất`
          : p.perUsedSkillEnergy === true
            ? `Hồi lượng Máu bằng ${p.magnitude} chi phí Năng lượng của phép`
            : p.value,
  casterYouGainHeals: (p) => (p.recipient === "caster" ? "Bạn nhận" : "Hồi"),
  health5: () => " Máu",
  casterOnTargetFoeOnThem: (p) => (p.recipient === "caster" ? "trên địch mục tiêu" : "trên chúng"),
  underHealth: (p) => `, khi dưới ${p.onlyBelowHealthFraction}% Máu`,
  gainOfTheSkillSBaseEnergy: (p) => `Nhận ${p.magnitude} chi phí Năng lượng gốc của kỹ năng`,
  targetGainsOwnerYouGainGain: (p) =>
    p.toTarget === true ? "Mục tiêu nhận" : p.recipient === "owner" ? "Bạn nhận" : "Nhận",
  energy5: (p) =>
    `${p.gains} ${p.magnitude} Năng lượng${p.perPointLost}${p.perFoeHit}${p.perOwnCreature}${p.perRemoved}`,
  energy6: () => " Năng lượng",
  gain2: () => "Nhận",
  onTargetFoe: () => "trên địch mục tiêu",
  strikeStrikesOfAdrenalineAdrenaline: (p) =>
    p.units ? `${p.magnitude} đòn Adrenaline` : `${p.magnitude} Adrenaline`,
  youGain2: () => "Bạn nhận",
  targetTargetGainsGain: (p) => (p.recipient === "target" ? "Mục tiêu nhận" : "Nhận"),
  strikesOfAdrenaline: () => " đòn Adrenaline",
  targetRegainsAllEnergy: () => "Mục tiêu hồi lại toàn bộ Năng lượng",
  casterYouLoseTargetLoses: (p) => (p.on === "caster" ? "Bạn mất" : "Mục tiêu mất"),
  energy7: (p) => `${p.who} ${p.magnitude} Năng lượng`,
  stealsUpToEnergy: (p) => `Hút tối đa ${p.magnitude} Năng lượng`,
  stealsUpToHealth: (p) => `Hút tối đa ${p.magnitude} Máu`,
  youStealHealth: (p) => `Bạn hút ${p.magnitude} Máu`,
  youSacrificeOfYourMaximumHealth: (p) => `Bạn hiến tế ${p.percentOfMax}% Máu tối đa`,
  targetFoeLosesHealth: (p) => `Mục tiêu mất ${p.magnitude} Máu`,
  targetFoeLoses: () => "Mục tiêu mất",
  youLoseHealth: (p) => `Bạn mất ${p.magnitude} Máu`,
  forEachEnchantmentRemoved: (p) => `${p.lose} cho mỗi phù phép của ${p.whose} bị gỡ`,
  loseAllButHealth: (p) => `Mất toàn bộ Máu, chỉ còn ${p.magnitude}`,
  transferOfYourConditionsToFoes: (p) =>
    `Chuyển ${p.magnitude} dị trạng của bạn sang ${p.foesWithin}`,
  max2: (p) => (p.maxSeconds === undefined ? "" : ` (tối đa ${seconds(p.maxSeconds)})`),
  withTheTimeEachHasLeft: () => "với thời gian còn lại của từng cái",
  withMoreTime: (p) => `với thêm ${p.extend}% thời gian${p.max}`,
  foesGetTheTargetSConditionsWith: (p) => `${p.foesWithin} nhận dị trạng của mục tiêu, ${p.value}`,
  loseYourHealthHealForOfIt: (p) =>
    `Mất ${share(p.fractionOfCurrent)} Máu của bạn; hồi lại ${p.magnitude}% lượng đó`,
  whoeverOfYouAndTargetFoeHas: () =>
    "Giữa bạn và địch mục tiêu, bên nhiều Máu hơn mất một nửa phần chênh lệch; bên kia nhận đúng lượng đó",
  stacksOnceForEachOnThem: (p) => `. Cộng dồn một lần cho mỗi ${p.countEach}`,
  stacksOnceForEachOnThem2: (p) => `${p.status}${p.value}`,
  forWord3: (p) => `Trong ${p.durationSeconds}, ${p.what}`,
  forEachHexRemoved: (p) => ` cho mỗi nguyền của ${p.name} bị gỡ)`,
  stackingOnceForEachOnThem: (p) => `, cộng dồn một lần cho mỗi ${p.countEach}`,
  appliesCasterToYouForUntilIt: (p) =>
    `Áp dụng ${p.statusName}${p.on === "caster" ? " lên bạn" : ""} ` +
    (p.ends ? `trong ${p.statusDuration} ` : "cho đến khi nó kết thúc ") +
    `(${p.status}` +
    p.value +
    p.value2,
  composedStatusNameDurationSeconds: (p) => `${p.statusName} (${p.durationSeconds})`,
  appliesOneOfAtRandom: (p) => `Gây ngẫu nhiên một trong: ${p.choices}`,
  maintainedCasterOnYouEnergyRegenerationWhile: (p) =>
    `Duy trì${p.on === "caster" ? " trên bạn" : ""}: −1 hồi phục Năng lượng khi còn hiệu lực. ` +
    `${capitalize(p.what)}.`,
  losesThatSame: (p) => `Mất chính ${category(p.category)} đó`,
  casterLoseRemoves: (p) => (p.from === "caster" ? "Mất" : "Gỡ"),
  oneForEachRemovedMax: (p) =>
    `${p.verb} một ${category(p.category)} cho mỗi ${category(p.category2)} bị gỡ (tối đa ${p.max})`,
  oneForEachOnTarget: (p) => `${p.verb} một ${category(p.category)} cho mỗi ${p.countEach}`,
  lose2: (p) =>
    `Mất ${p.count === "all" ? "mọi" : p.count} ${categoryNoun(p.count2, p.category)}${p.whose === "" ? "" : ` của ${p.whose.trim()}`}`,
  endsTheTargetSStance: () => "Chấm dứt thế của mục tiêu",
  forEachSpiritWithinOfIt: (p) =>
    ` cho mỗi linh thể ${AREA_AROUND_TARGET.get(p.near) ?? `trong phạm vi ${p.near2} quanh nó`}`,
  numberUpTo: (p) => (typeof p.count === "number" && p.count > 1 ? "tối đa " : ""),
  and4: (p) => (p.orCategory === undefined ? "" : ` và ${categoryNoun(p.count, p.orCategory)}`),
  removes: (p) =>
    `Gỡ ${p.upTo}${p.count === "all" ? "mọi" : p.count} ${categoryNoun(p.count2, p.category)}${p.and}${p.whose === "" ? "" : ` của ${p.whose.trim()}`}${p.perSpirit}`,
  interruptsTheTargetSSpellIfThey: () => "Ngắt phép của mục tiêu, nếu nó đang thi triển",
  interruptsTheTargetSSpellOrChant: () =>
    "Ngắt phép hoặc thánh ca của mục tiêu, nếu nó đang thi triển",
  skillInterruptsTheTargetSSkillIf: (p) =>
    p.only === "skill"
      ? "Ngắt kỹ năng của mục tiêu, nếu nó đang dùng"
      : "Ngắt hành động của mục tiêu: một kỹ năng hoặc một đòn tấn công",
  youAreKnockedDownFor: (p) => `Bạn bị đánh ngã trong ${seconds(p.durationSeconds)}`,
  knocksDownFor: (p) => `Đánh ngã trong ${seconds(p.durationSeconds)}`,
  shadowStepsToTheTarget: () => "Ảnh Bộ tới mục tiêu",
  youAndTheTargetShadowStepTo: () => "Bạn và mục tiêu Ảnh Bộ đổi chỗ cho nhau",
  corpseTeleportsYouToThatCorpseShadow: (p) =>
    p.to === "corpse"
      ? "Dịch chuyển bạn tới cái xác đó"
      : "Ảnh Bộ tới một chỗ gần đó, hướng ra xa mục tiêu của bạn",
  health6: (p) => `${p.percent}% Máu`,
  upToYourCurrentHealthYourHealth: (p) =>
    p.casterLosesFractionOfCurrent === 0
      ? "tối đa bằng Máu hiện tại của bạn"
      : `Máu của bạn sau khi mất ${share(p.casterLosesFractionOfCurrent)}`,
  perPartyMemberWithin: (p) => ` cho mỗi thành viên tổ đội ${areaOr(p.radius, p.radius2)}`,
  casterAndTeleportsTheTargetToYou: (p) =>
    p.at === "caster" ? ", và dịch chuyển mục tiêu tới chỗ bạn" : "",
  returnsTheTargetToLifeWithAnd: (p) =>
    `Hồi sinh mục tiêu với ${p.healthText} và ${p.energy}% Năng lượng${p.per}${p.teleport}`,
  returnsEveryDeadAlliedPetToLife: (p) =>
    `Hồi sinh mọi thú cưng đồng minh đã chết ${p.where} với ${p.health}% Máu`,
  youLoseAllYourRemainingEnergy: () => "Bạn mất toàn bộ Năng lượng còn lại",
  youGainFor: (p) => `Bạn nhận ${p.statusName} trong ${seconds(p.durationSeconds)} (${p.status})`,
  yourPetGainsFor: (p) => `Thú cưng của bạn nhận ${p.statusName} trong ${p.duration} (${p.status})`,
  yourPetMovesToYourTargetAnd: () => "Thú cưng của bạn lao tới mục tiêu của bạn và tấn công nó",
  teleportsTargetToYou: () => "Dịch chuyển mục tiêu tới chỗ bạn",
  destroysTargetAlliedSpirit: () => "Tiêu diệt linh thể đồng minh mục tiêu",
  destroysTargetMinion: () => "Tiêu diệt thuộc hạ mục tiêu",
  nearestSpiritLosesHealthTargetAllyIs: (p) =>
    `Linh thể gần nhất mất ${p.magnitude} Máu; ` +
    `đồng minh mục tiêu được hồi ${p.healPerPoint} Máu cho mỗi điểm`,
  nearestSpiritLosesAllEnergyYouGain: (p) =>
    `Linh thể gần nhất mất toàn bộ Năng lượng; bạn nhận ${p.magnitude}% lượng đó`,
  itsOwnerGainsHealthEqualToThe: () => "Chủ nhân của nó nhận lượng Máu bằng sát thương nó gây ra",
  destroysEveryAlliedSpiritWithin: (p) =>
    `Tiêu diệt mọi linh thể đồng minh ${areaOr(p.radius, p.radius2)}`,
  thisSkillRecharges: () => "Kỹ năng này hồi chiêu nhanh hơn",
  secondsFaster: () => " giây",
  thisSkillRechargesInstantly: () => "Kỹ năng này hồi chiêu tức thì",
  thisSkillRechargesFaster: (p) => `Kỹ năng này hồi chiêu nhanh hơn ${p.fraction}%`,
  usedSkillThatSkillRechargesInstantlyThis: (p) =>
    p.of === "used-skill" ? "Kỹ năng đó hồi chiêu tức thì" : "Kỹ năng này hồi chiêu tức thì",
  loseAllAdrenaline: () => "Mất toàn bộ Adrenaline",
  rechargesAllYourOtherSkills: () => "Hồi chiêu mọi kỹ năng khác của bạn",
  rechargesAllYourStances: () => "Hồi chiêu mọi thế của bạn",
  rechargesAllYourOtherSkills2: (p) => `Hồi chiêu mọi kỹ năng ${ids(p.which)} khác của bạn`,
  rechargesAllYour: (p) => `Hồi chiêu mọi ${ownedNoun(p.rechargedKind, SPELL_WORDS)} của bạn`,
  allOfYourSpiritsDie: () => "Mọi linh thể của bạn chết",
  summonsPlusOnePerCorpseExploited: (p) =>
    `Triệu hồi ${p.text}` +
    (p.perExploitedCorpse === true ? ", thêm một cho mỗi cái xác bị khai thác" : ""),
  setsATrap: () => "Đặt một cái bẫy",
  pulseTargetCreatesASymbolMarksThe: (p) =>
    p.kind === "pulse"
      ? p.anchor === "target"
        ? "Tạo một biểu tượng"
        : "Đánh dấu mặt đất"
      : p.anchor === "corpse"
        ? "Tạo một giếng"
        : "Tạo một kết giới",
  forSeconds: (p) => `${p.what} ${p.where} trong ${p.magnitude} giây`,
  seconds3: (p) => `${p.magnitude} giây`,
  forEachSignetYouHaveEquipped: (p) =>
    p.perOwnSignet === true ? " cho mỗi ấn ký bạn đã trang bị" : "",
  allOfTheTargetSSkillsAre: (p) => `Mọi kỹ năng của mục tiêu bị vô hiệu trong ${p.time}`,
  theTargetSEliteSkillIsDisabled: (p) => `Kỹ năng Tinh anh của mục tiêu bị vô hiệu trong ${p.time}`,
  oneOfTheTargetSSpellsAt: (p) => `Một phép ngẫu nhiên của mục tiêu bị vô hiệu trong ${p.time}`,
  allOfTheTargetSAttackSkills: (p) =>
    `Mọi kỹ năng tấn công của mục tiêu bị vô hiệu trong ${p.time}`,
  theInterruptedSkillIsDisabledFor: (p) =>
    `Kỹ năng bị ngắt bị vô hiệu trong ${p.time}${p.perSignet}`,
  centreInterruptedHoldingThatSkillHaveIt: (p) =>
    p.which === "centre-interrupted"
      ? `đang có kỹ năng đó bị vô hiệu kỹ năng đó trong ${p.time}`
      : `Kỹ năng đó và mọi kỹ năng cùng thuộc tính bị vô hiệu trong ${p.time}`,
  thisSkillBecomesTheOneYouRemoved: (p) =>
    `Kỹ năng này biến thành kỹ năng bạn đã gỡ trong ${p.seconds} giây`,
  thisSkillBecomesThatRandomSpellSpell: (p) =>
    `Kỹ năng này biến thành ${p.which === "random-spell" ? "phép" : "kỹ năng"} đó trong cùng khoảng thời gian`,
  thisSkillBecomesItsTargetSNon: (p) =>
    `Kỹ năng này biến thành kỹ năng Tinh anh không phải hình thái của mục tiêu trong ${p.magnitude} giây`,
  takeControlOfTargetEnemySpirit: () => "Chiếm quyền điều khiển linh thể địch mục tiêu",
  becomeYourMinionsWhileYouBear: (p) => `Trở thành thuộc hạ của bạn khi bạn mang ${p.name}`,
  targetMinionWithAMasterBecomesMasterless: (p) =>
    `Thuộc hạ mục tiêu có chủ trở thành vô chủ; thuộc hạ vô chủ trở thành của bạn và được hồi ${p.magnitude} Máu`,
  leadCountsAsALeadAttackCounts: (p) =>
    p.role === "lead" ? "Được tính là đòn mở đầu" : "Được tính là đòn tay phụ",
  targetSuffersOvercast: (p) => `Mục tiêu chịu ${p.magnitude} Quá tải`,
  thisSkillThisSkillThatSkill: (p) => (p.of === "this-skill" ? "Kỹ năng này" : "Kỹ năng đó"),
  forEachRemoved2: (p) =>
    p.perRemoved === undefined ? "" : ` cho mỗi ${category(p.perRemoved)} bị gỡ`,
  takesSecondsLongerToRecharge: (p) => `${p.which} hồi chiêu lâu hơn ${p.magnitude} giây${p.each}`,
  that: (p) => ` mà ${p.onlyIf}`,
  ifItStrikesAFoe: (p) => `Nếu nó trúng một địch${p.whom}: ${lowerFirst(p.text)}`,
  from: (p) => `${p.text} từ ${p.from}`,
  takeDamageForEachPointOfEnergy: (p) =>
    `chịu ${damage(p.amount, p.type)}` +
    (p.perEnergyLost === undefined ? "" : " cho mỗi điểm Năng lượng bị mất"),
  areInterruptedAreInterruptedIfCasting: (p) =>
    p.only === undefined ? "bị ngắt" : "bị ngắt nếu đang thi triển",
  areKnockedDownForS: (p) => `bị đánh ngã trong ${p.durationSeconds} giây`,
  foesFoeCreaturesGain: (p) =>
    p.hits === "foes" || p.hits === "foe-creatures" ? p.suffered : `nhận ${p.sufferedWhat}`,
  gainHealthEqualToThisSpellS2: () =>
    "nhận lượng Máu bằng phần thưởng Ân Sủng Thần Linh của phép này",
  gain3: (p) => `nhận ${lowerFirst(p.text).replace(/^hồi /, "")}`,
  gainHealth: (p) => `nhận ${p.amount} Máu`,
  loseHealth: (p) => `mất ${p.amount} Máu`,
  youFromEach: (p) => `bạn ${lowerFirst(p.text)} từ mỗi kẻ`,
  transferAllTheirConditionsToYou: () => "chuyển toàn bộ dị trạng của chúng sang bạn",
  resurrect: (p) =>
    p.kind === "resurrect"
      ? lowerFirst(p.text).replace(/^hồi sinh mục tiêu/, "được hồi sinh")
      : lowerFirst(p.text),
  and5: (p) => (p.length === 0 ? (p.last ?? "") : `${p.parts} và ${p.last2}`),
  perAlliedMinionsOwnMinionsMinionOne: (p) =>
    `; ${lowerFirst(p.text)} cho mỗi ${p.hits === "allied-minions" || p.hits === "own-minions" ? "thuộc hạ" : "kẻ"}`,
  per: (p) => ` cho mỗi ${counter(p.perCountNoun)}`,
  damage3: (p) => `${damage(p.amount, p.type)}${p.each}`,
  healHealsEnergy: (p) =>
    p.kind === "heal" ? `hồi ${p.amount} Máu${p.each}` : `+${p.amount} Năng lượng${p.each}`,
  drainsEnergy: (p) => `rút ${p.magnitude} Năng lượng`,
  stealsEnergy: (p) => `hút ${p.magnitude} Năng lượng`,
  stealsHealth: (p) => `hút ${p.magnitude} Máu`,
  resurrectsEnergy: (p) => `hồi sinh, ${p.energy}% Năng lượng`,
  resurrectsHealth: (p) => `hồi sinh, ${p.health}% Máu`,
  resurrectsPetsHealth: (p) => `hồi sinh thú cưng, ${p.health}% Máu`,
  healsOfYourHealth: (p) => `hồi ${p.percent}% của ${share(p.fractionOfCurrent)} Máu của bạn`,
  balancesHealthWithTargetFoe: () => "cân bằng Máu với địch mục tiêu",
  allUpTo: (p) => (p.current === p.Infinity ? "mọi" : `tối đa ${p.moving}`),
  andFoesWithinOfIt: (p) =>
    ` và địch ${AREA_AROUND_TARGET.get(p.copyToFoesWithin) ?? `trong phạm vi ${p.copyToFoesWithin2} quanh nó`}`,
  withOfTheirRemainingDurations: (p) => ` với ${p.durationMultiplier}% thời gian còn lại của chúng`,
  movesConditionsFromFoesWithinOfIt: (p) =>
    `Chuyển ${p.count} dị trạng${p.lasting} từ địch ${AREA_AROUND_TARGET.get(p.foesWithin) ?? `trong phạm vi ${p.foesWithin2} quanh nó`} sang mục tiêu`,
  casterMovesOfYourConditionsToThe: (p) =>
    p.from === "caster"
      ? `Chuyển ${p.count} dị trạng của bạn${p.lasting} sang mục tiêu${p.copies}`
      : `Chuyển ${p.count} dị trạng của mục tiêu${p.lasting} sang bạn`,
  youAreHealedForForEach: (p) => `${p.moves}; bạn được hồi ${p.magnitude} Máu cho mỗi cái`,
  areDisabledForSeconds: (p) => `bị vô hiệu trong ${p.seconds} giây`,
  allOfYourSkills: (p) => `Mọi kỹ năng của bạn ${p.time}`,
  allOfYourOtherSkills: (p) => `Mọi kỹ năng khác của bạn ${p.time}`,
  allOfYourOtherNonAttackSkills: (p) => `Mọi kỹ năng khác không phải tấn công của bạn ${p.time}`,
  allOfYourOtherAttackSkillsYour: (p) =>
    p.exceptWeapon === undefined
      ? `Mọi kỹ năng tấn công khác của bạn ${p.time}`
      : `Kỹ năng tấn công không ${WEAPON_WORD[p.exceptWeapon]} của bạn ${p.time}`,
  allOfYourNonAttackSkills: (p) => `Mọi kỹ năng không phải tấn công của bạn ${p.time}`,
  s4: (p) => typeName(p.type),
  yourAnd: (p) => `${capitalize(p.types)} của bạn ${p.time}`,
  allOfYourSpells: (p) => `Mọi phép của bạn ${p.time}`,
  allOfYourOther: (p) => `Mọi kỹ năng ${p.name} ${p.others ? "khác " : ""}của bạn ${p.time}`,
  exceptAnd: (p) => (p.length === 0 ? "" : ` trừ ${p.except}`),
  allOfYourNonSkills: (p) =>
    `Mọi kỹ năng không phải ${ids(p.name)} của bạn${p.exceptText} ${p.time}`,
  yourWholeParty: () => "Toàn bộ tổ đội của bạn",
  composedAffectsWhere2: (p) => `${AREA_WHO[p.affects]} ${p.where}`,
  radius: (p) => `bán kính ${p.radius}`,
  andAroundYou: (p) =>
    `${TARGET_TEXT[p.target]}, và ${lowerFirst(AREA_WHO[p.affects])} ${p.where} quanh bạn`,
  range: (p) => `tầm ${p.range}`,
  upTo4: (p) => `tối đa ${p.maxTargets} ${p.who}`,
  withinOfIt: (p) => AREA_AROUND_TARGET.get(p.radius) ?? `trong phạm vi ${p.radius2} quanh nó`,
  and6: (p) => `${TARGET_TEXT[p.target]}, và ${p.count} ${p.where}`,
  rangeRadius: (p) => `tầm ${p.range}, bán kính ${p.radius}`,
  free: () => "Miễn phí",
  adrenaline: (p) => `${p.amount} Adrenaline`,
  composedAmount: (p) => ` (${p.amount})`,
  energy8: (p) => `${p.cost} Năng lượng${p.base}${p.overcast}`,
  overcast: (p) => `, ${p.overcast} Quá tải`,
  instant: () => "Tức thì",
  composedActivationBase: (p) => (p.activation === p.base ? p.base : `${p.activation} (${p.base})`),
  dealsNoDamage: () => "Không gây sát thương",
  dealsOnlyDamageDamage: (p) =>
    p.weaponless
      ? `Chỉ gây ${p.bonus} sát thương${p.damageType}`
      : `+${p.bonus} sát thương${p.damageType}`,
  damage4: (p) => `${p.condition}: +${p.more} sát thương`,
  damageOnThem: (p) => `+${p.amount} sát thương ${p.perCount}`,
  cannotBeBlocked2: () => "Không thể bị đỡ",
  cannotBeBlocked3: (p) => `${p.condition}: không thể bị đỡ`,
  chanceToMissWithOrLess: (p) =>
    `${p.chance}% tỉ lệ đánh trượt khi ${p.name} từ cấp ${p.rank} trở xuống`,
  resultsInACriticalHit: () => "Gây đòn chí mạng",
  resultsInACriticalHit2: (p) => `${p.condition}: gây đòn chí mạng`,
  hitsUpToAdjacentFoesToo: (p) => `Đánh trúng thêm tối đa ${p.cleaveTargets} địch kề bên`,
  hitsEveryAdjacentFoe: (p) => `${p.condition}: đánh trúng mọi địch kề bên`,
  armorPenetration2: (p) => `xuyên ${p.armorPenetration}% giáp`,
  ifBlocked: (p) => `Nếu bị đỡ: ${lowerFirst(p.text)}`,
  onACriticalHit: (p) => `Khi chí mạng: ${lowerFirst(p.text)}`,
  ifItFailsToHit: (p) => `Nếu đánh trượt: ${lowerFirst(p.text)}`,
  asItIsUsed: (p) => `Khi được dùng: ${lowerFirst(p.text)}`,
  allYourPreparationsAreRemoved: () => "Mọi chuẩn bị của bạn bị gỡ",
  fliesAsFast: (p) => `Bay nhanh gấp ${p.multiplier}`,
  fliesAsFast2: (p) => `${p.condition}: bay nhanh gấp ${p.multiplier}`,
  only: (p) => `; ${lowerFirst(p.condition)}, chỉ 1`,
  eachDealingLessDamage: (p) => `, mỗi mũi gây ít hơn ${p.value}% sát thương`,
  strikesTwice: () => "Đánh hai lần",
  strikesTimes: (p) => `Đánh ${p.count} lần`,
  shootsArrowsAtOnce: (p) => `Bắn ${p.count} mũi tên cùng lúc${p.weaker}${p.fewer}`,
  whileActivating: (p) => `Khi đang kích hoạt: ${p.status}`,
  easilyInterrupted: () => "Dễ bị ngắt",
  failureChanceWithOrLess: (p) =>
    `${p.chance}% tỉ lệ thất bại khi ${p.name} từ cấp ${p.rank} trở xuống`,
  activatesFasterSlower: (p) =>
    `${p.condition}: kích hoạt ${p.multiplier < 1 ? "nhanh" : "chậm"} hơn ${p.value}%`,
  healthGainFromDivineFavorIsDoubled: () => "Lượng Máu nhận từ Ân Sủng Thần Linh được nhân đôi",
  projectilesEachCanBeDodged: (p) => `${p.shots} viên đạn: mỗi viên đều có thể né`,
  aProjectileAtEachFoeEachCan: (p) =>
    p.spread === true ? "Một viên đạn vào mỗi địch: mỗi viên đều có thể né" : "Đạn: có thể né",
  halfTheNormalRange: () => "Một nửa tầm thường",
  orSacrificesHealthIfNoneIsNear: (p) =>
    `, hoặc hiến tế ${p.elseSacrificePercent}% Máu nếu không có cái nào ở gần`,
  targetExploitsTheCorpseNearestYourTarget: (p) =>
    (p.near === "target"
      ? "Khai thác cái xác gần mục tiêu của bạn nhất"
      : p.all === true
        ? `Khai thác mọi cái xác mới ${areaOr(p.radius, p.radius2)}`
        : p.pick === "random"
          ? "Khai thác một cái xác ngẫu nhiên"
          : "Khai thác cái xác gần nhất") + p.value,
  whileOnYourBarAHealthFights: (p) =>
    `Khi ở trên thanh của bạn, một ${creature(p.name)} (${p.companionHealth} Máu) chiến đấu bên cạnh bạn`,
  disabledForAfterUse: (p) => `Bị vô hiệu trong ${seconds(p.disabledAfterUseSeconds)} sau khi dùng`,
  takeAllConditionsFromYourAlliesWith: () =>
    "Nhận toàn bộ dị trạng từ đồng minh của bạn, với thời gian còn lại của từng cái",
  hitOrMiss: (p) => `${p.text}, dù trúng hay trượt`,
  eliteFlash: (p) =>
    `${TYPE_TEXT[p.type].replace(/\.$/, "")}${p.flash ? " chớp nhoáng" : ""}${p.elite ? " Tinh anh" : ""}.`,
  moraleBoost: (p) =>
    p.rechargesOnMoraleBoost === true ? "Tăng sĩ khí" : seconds(p.rechargeSeconds),
  hexHexesS2: (p) => p.kind,
} satisfies DescribeWords as DescribeWords;
