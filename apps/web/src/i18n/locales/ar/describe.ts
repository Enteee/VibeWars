import { EN_WORDS, type DescribeWords } from "@vibewars/game-core";

type Words = DescribeWords;
type Category = Parameters<Words["categoryNoun"]>[1];
type Weapon = Parameters<Words["whileWielding"]>[0]["weapon"];
type DamageKind = Parameters<Words["typeWord"]>[0];
type ChainKind = keyof Words["chainRoleText"];
type SkillKind = keyof Words["typeText"];

/** Arabic has no letter case; a Latin name keeps its own. */
function same(text: string): string {
  return text;
}

/** The scale marks a number may travel in; read through, never removed from the output. */
const MARK = "\u0001";
const END = "\u0002";
const MARKS = new RegExp(`${MARK}[^${MARK}${END}]*${MARK}|${END}`, "g");

/** The first number in `text`, its scale marks read through. */
function numberIn(text: string): number | undefined {
  const match = /\d+(?:\.\d+)?/.exec(text.replace(MARKS, ""));
  return match === null ? undefined : Number(match[0]);
}

/** A counted noun's forms: one, two (dual), three to ten (plural). */
type Forms = readonly [one: string, two: string, few: string];

/**
 * The noun for `count`, as Arabic counts: 1 the singular, 2 the dual,
 * 3 to 10 the plural, 11 and up (and fractions) the singular again.
 */
function nounFor(count: number | undefined, [one, two, few]: Forms): string {
  if (count === undefined) {
    return few;
  }
  if (!Number.isInteger(count) || count === 1) {
    return one;
  }
  if (count === 2) {
    return two;
  }
  const rest = count % 100;
  return rest >= 3 && rest <= 10 ? few : one;
}

/** "5 ثوانٍ", "11 ثانية": the number as given, its noun agreeing. */
function counted(text: string, forms: Forms): string {
  return `${text} ${nounFor(numberIn(text), forms)}`;
}

const SECONDS: Forms = ["ثانية", "ثانيتان", "ثوانٍ"];
const TIMES: Forms = ["مرة", "مرتان", "مرات"];
const ATTACKS: Forms = ["هجوم", "هجومان", "هجمات"];
const HITS: Forms = ["ضربة", "ضربتان", "ضربات"];
const SPELLS: Forms = ["تعويذة", "تعويذتان", "تعاويذ"];
const FOES: Forms = ["عدو", "عدوان", "أعداء"];
const CORPSES: Forms = ["جثة", "جثتان", "جثث"];
const ARROWS: Forms = ["سهم", "سهمان", "أسهم"];
const PROJECTILES: Forms = ["مقذوف", "مقذوفان", "مقذوفات"];
const STRIKES: Forms = ["ضربة أدرينالين", "ضربتا أدرينالين", "ضربات أدرينالين"];
const TOUCH_SKILLS: Forms = ["مهارة لمس", "مهارتا لمس", "مهارات لمس"];

/** "16 ث": whole seconds bare, fractions with one decimal. */
function seconds(value: number): string {
  return Number.isInteger(value) ? `${String(value)} ث` : `${value.toFixed(1)} ث`;
}

/** A time said in full: "5 ثوانٍ". */
function inSeconds(text: string): string {
  return counted(text, SECONDS);
}

const YOU = "أنت";
const IT = "هو";

type Preposition = "على" | "من" | "ل" | "ب" | "إلى" | "عن";

const PRONOUN: Readonly<Record<string, Readonly<Record<Preposition, string>>>> = {
  [YOU]: { على: "عليك", من: "منك", ل: "لك", ب: "بك", إلى: "إليك", عن: "عنك" },
  [IT]: { على: "عليه", من: "منه", ل: "له", ب: "به", إلى: "إليه", عن: "عنه" },
};

/** A preposition put to `who`: "عليك", "على الحامل", "للهدف", "بالهدف". */
function prep(preposition: Preposition, who: string): string {
  const pronoun = PRONOUN[who]?.[preposition];
  if (pronoun !== undefined) {
    return pronoun;
  }
  // A Latin name or a number keeps the letter apart: "لـDeath Magic".
  const joiner = /^[\u0600-\u06FF]/.test(who) ? "" : "ـ";
  if (preposition === "ل") {
    return who.startsWith("ال") ? `ل${who.slice(1)}` : `ل${joiner}${who}`;
  }
  if (preposition === "ب") {
    return `ب${joiner}${who}`;
  }
  return `${preposition} ${who}`;
}

/** A noun's forms: counted, and with the article. */
interface Noun {
  readonly one: string;
  readonly two: string;
  readonly many: string;
  readonly the: string;
  readonly female: boolean;
}

const CATEGORY: Record<Category, Noun> = {
  condition: { one: "علّة", two: "علّتان", many: "علل", the: "العلّة", female: true },
  hex: { one: "لعنة", two: "لعنتان", many: "لعنات", the: "اللعنة", female: true },
  enchantment: { one: "طلسم", two: "طلسمان", many: "طلاسم", the: "الطلسم", female: false },
  stance: { one: "وضعية", two: "وضعيتان", many: "وضعيات", the: "الوضعية", female: true },
  preparation: { one: "تحضير", two: "تحضيران", many: "تحضيرات", the: "التحضير", female: false },
  glyph: { one: "نقش", two: "نقشان", many: "نقوش", the: "النقش", female: false },
  shout: { one: "صيحة", two: "صيحتان", many: "صيحات", the: "الصيحة", female: true },
  chant: { one: "ترتيلة", two: "ترتيلتان", many: "ترتيلات", the: "الترتيلة", female: true },
  echo: { one: "صدى", two: "صديان", many: "أصداء", the: "الصدى", female: false },
  "weapon-spell": {
    one: "تعويذة سلاح",
    two: "تعويذتا سلاح",
    many: "تعاويذ سلاح",
    the: "تعويذة السلاح",
    female: true,
  },
  item: { one: "غرض", two: "غرضان", many: "أغراض", the: "الغرض", female: false },
  form: { one: "هيئة", two: "هيئتان", many: "هيئات", the: "الهيئة", female: true },
  "skill-effect": {
    one: "تأثير مهارة",
    two: "تأثيرا مهارة",
    many: "تأثيرات مهارات",
    the: "تأثير المهارة",
    female: false,
  },
  environment: {
    one: "تأثير بيئي",
    two: "تأثيران بيئيان",
    many: "تأثيرات بيئية",
    the: "التأثير البيئي",
    female: false,
  },
};

const CATEGORY_IDS =
  /\b(skill-effect|weapon-spell|condition|hex|enchantment|stance|preparation|glyph|shout|chant|echo|item|form|environment)\b/g;

/** Category ids that reach a sentence raw, joined with this file's own "أو". */
function categoryIds(text: string): string {
  return text.replace(CATEGORY_IDS, (id) => CATEGORY[id as Category].one);
}

function categoryNoun(count: number | "all", category: Category): string {
  const noun = CATEGORY[category];
  return count === "all" ? noun.many : nounFor(count, [noun.one, noun.two, noun.many]);
}

function aCategory(category: Category): string {
  return CATEGORY[category].one;
}

/** "علّة واحدة", "طلسم واحد". */
function oneOf(category: Category): string {
  const noun = CATEGORY[category];
  return `${noun.one} ${noun.female ? "واحدة" : "واحد"}`;
}

/** "العلّة نفسها", "الطلسم نفسه". */
function theSame(category: Category): string {
  const noun = CATEGORY[category];
  return `${noun.the} ${noun.female ? "نفسها" : "نفسه"}`;
}

const SKILL_NOUN: Readonly<Record<string, string>> = {
  attack: "هجوم",
  spell: "تعويذة",
  enchantment: "طلسم",
  hex: "لعنة",
  signet: "ختم",
  shout: "صيحة",
  stance: "وضعية",
  preparation: "تحضير",
  glyph: "نقش",
  chant: "ترتيلة",
  echo: "صدى",
  "weapon-spell": "تعويذة سلاح",
  "nature-ritual": "طقس طبيعة",
  "binding-ritual": "طقس ربط",
  ward: "حاجز",
  well: "بئر",
  "item-spell": "تعويذة غرض",
  trap: "فخ",
  "pet-attack": "هجوم رفيق",
  form: "هيئة",
  skill: "مهارة",
  elite: "مهارة نخبوية",
  spirit: "روح",
  minion: "تابع",
};

/** A skill type id as its Arabic noun; anything else passes, its hyphens spaced. */
function spaced(word: string): string {
  return SKILL_NOUN[word] ?? word.replaceAll("-", " ");
}

/** A head noun's plural; the words after it are its complement or adjective. */
const PLURAL: Readonly<Record<string, string>> = {
  مهارة: "مهارات",
  تعويذة: "تعاويذ",
  هجوم: "هجمات",
  طلسم: "طلاسم",
  لعنة: "لعنات",
  ختم: "أختام",
  صيحة: "صيحات",
  وضعية: "وضعيات",
  تحضير: "تحضيرات",
  نقش: "نقوش",
  ترتيلة: "ترتيلات",
  صدى: "أصداء",
  طقس: "طقوس",
  حاجز: "حواجز",
  بئر: "آبار",
  فخ: "فخاخ",
  هيئة: "هيئات",
  علّة: "علل",
  روح: "أرواح",
  تابع: "أتباع",
  مخلوق: "مخلوقات",
  عدو: "أعداء",
  حليف: "حلفاء",
  جثة: "جثث",
  تأثير: "تأثيرات",
  غرض: "أغراض",
};

/** An Arabic noun phrase's plural: "مهارة نخبوية" becomes "مهارات نخبوية". */
function pluralNoun(noun: string): string {
  // Two joined: "هجوم باليد الأخرى وهجوم مزدوج".
  const joined = noun.split(" وهجوم ");
  if (joined.length > 1) {
    return joined.map((part, index) => pluralNoun(index === 0 ? part : `هجوم ${part}`)).join(" و");
  }
  const [head = "", ...rest] = noun.trim().split(" ");
  const plural = PLURAL[head];
  if (plural === undefined) {
    return noun;
  }
  // A thing's plural takes a feminine adjective: "هجمات التحامية", "هجمات مزدوجة".
  const after =
    rest.length === 1 && /(ي|مزدوج)$/.test(rest[0] ?? "") ? [`${rest[0] ?? ""}ة`] : rest;
  return [plural, ...after].join(" ");
}

/** A noun phrase made definite: "التعاويذ", "تعاويذ السلاح", "الهجمات الالتحامية". */
function definite(noun: string): string {
  const the = (word: string): string =>
    word.startsWith("ال") || word.startsWith("ب") ? word : `ال${word}`;
  const [head = "", second, ...rest] = noun.trim().split(" ");
  if (second === undefined || second.startsWith("ب")) {
    return [the(head), ...(second === undefined ? [] : [second]), ...rest].join(" ");
  }
  return /(ي|ية|ة)$/.test(second) && !/^(مهارة|تعويذة|طبيعة)$/.test(second)
    ? [the(head), the(second), ...rest].join(" ")
    : [head, the(second), ...rest].join(" ");
}

/** "لعنة تُزال", "طلسم Dervish يُزال": the verb agrees with the first noun. */
function removed(what: string, name?: string): string {
  return `${what}${name === undefined ? "" : ` ${name}`} ${isFemale(what) ? "تُزال" : "يُزال"}`;
}

/** "لديك لعنات وطلاسم", as the core joins it, said "اللعنات والطلاسم لديك". */
function countPhrase(text: string): string {
  const match = /^(لديك|لدى الهدف) (.+)$/.exec(text);
  if (match === null) {
    return text;
  }
  const [, whose = "", what = ""] = match;
  return `${what.split(" و").map(definite).join(" و")} ${whose}`;
}

/** A skill modifier's verbs, said of one masculine noun instead of a feminine or a plural. */
const MASCULINE_VERBS: readonly (readonly [string, string])[] = [
  ["تكلف", "يكلف"],
  ["تُلقى", "يُلقى"],
  ["يُعاد شحنها", "يُعاد شحنه"],
  ["إلقاؤها", "إلقاؤه"],
  ["تدوم", "يدوم"],
  ["تشفي", "يشفي"],
  ["تسبب", "يسبب"],
  ["لا تُقاطَع", "لا يُقاطَع"],
];

/** Whether a noun phrase's head is feminine: it ends in ta marbuta, or is one of a few. */
function isFemale(noun: string): boolean {
  const head = noun.trim().split(" ")[0] ?? "";
  return head.endsWith("ة") || head === "بئر" || head === "روح";
}

const DAMAGE_ADJECTIVE: Record<DamageKind, string> = {
  slashing: "قاطع",
  piercing: "خارق",
  blunt: "راضّ",
  fire: "ناري",
  cold: "جليدي",
  lightning: "برقي",
  earth: "أرضي",
  chaos: "فوضوي",
  dark: "مظلم",
  holy: "مقدّس",
  shadow: "ظلّي",
  typeless: "",
};

function typeWord(type: DamageKind): string {
  return type === "typeless" ? "" : ` ${DAMAGE_ADJECTIVE[type]}`;
}

/** A damage adjective said by `typeWord` put to its noun: "ضرر ناري", "ضرر". */
function damageOf(adjective: string): string {
  const word = adjective.trim();
  return word === "" ? "ضرر" : `ضرر ${word}`;
}

function damageNoun(type: DamageKind): string {
  return damageOf(DAMAGE_ADJECTIVE[type]);
}

/** "الضرر الناري", "الضرر". */
function theDamage(type: DamageKind): string {
  return type === "typeless" ? "الضرر" : `الضرر ال${DAMAGE_ADJECTIVE[type]}`;
}

/** Damage named by id as an object, the two broad kinds included: "ضررًا ماديًا". */
function damageAccusative(type: DamageKind | "elemental" | "physical"): string {
  const adjective =
    type === "physical" ? "مادي" : type === "elemental" ? "عنصري" : DAMAGE_ADJECTIVE[type];
  return adjective === "" ? "ضررًا" : `ضررًا ${adjective}ًا`;
}

/** A weapon of a damage type: "سلاح ناري". */
function weaponOf(type: string): string {
  const adjective = type in DAMAGE_ADJECTIVE ? DAMAGE_ADJECTIVE[type as DamageKind] : type;
  return `سلاح ${adjective}`;
}

const NEEDED_WEAPON: Record<Weapon, string> = {
  axe: "فأس",
  sword: "سيف",
  hammer: "مطرقة",
  daggers: "خناجر",
  scythe: "منجل",
  spear: "رمح",
  bow: "قوس",
  melee: "سلاح التحامي",
};

const WEAPON_WORD: Record<Weapon, string> = {
  axe: "بالفأس",
  sword: "بالسيف",
  hammer: "بالمطرقة",
  daggers: "بالخناجر",
  scythe: "بالمنجل",
  spear: "بالرمح",
  bow: "بالقوس",
  melee: "التحامي",
};

/** "هجوم بالفأس", "هجوم التحامي". */
function weaponAttack(weapon: Weapon): string {
  return `هجوم ${WEAPON_WORD[weapon]}`;
}

function wielding(weapon: Weapon | undefined): string {
  return weapon === undefined ? "" : ` عند حمل ${NEEDED_WEAPON[weapon]}`;
}

function weaponAttacks(weapon: Weapon | undefined): string {
  return weapon === undefined ? "الهجمات" : definite(pluralNoun(weaponAttack(weapon)));
}

function attackSkills(weapon: Weapon | undefined): string {
  return weapon === undefined ? "مهارات الهجوم" : `مهارات الهجوم ${WEAPON_WORD[weapon]}`;
}

const CHAIN_ATTACK: Record<ChainKind, string> = {
  lead: "هجوم افتتاحي",
  "off-hand": "هجوم باليد الأخرى",
  dual: "هجوم مزدوج",
};

/** The same, as an object: "يلي هجومًا افتتاحيًا". */
const CHAIN_ATTACK_OBJECT: Record<ChainKind, string> = {
  lead: "هجومًا افتتاحيًا",
  "off-hand": "هجومًا باليد الأخرى",
  dual: "هجومًا مزدوجًا",
};

const TYPE_TEXT: Words["typeText"] = {
  attack: "هجوم.",
  spell: "تعويذة.",
  enchantment: "تعويذة طلسم.",
  hex: "تعويذة لعنة.",
  signet: "ختم.",
  shout: "صيحة.",
  stance: "وضعية.",
  preparation: "تحضير.",
  glyph: "نقش.",
  chant: "ترتيلة.",
  echo: "صدى.",
  "weapon-spell": "تعويذة سلاح.",
  "nature-ritual": "طقس طبيعة.",
  "binding-ritual": "طقس ربط.",
  ward: "تعويذة حاجز.",
  well: "تعويذة بئر.",
  "item-spell": "تعويذة غرض.",
  trap: "فخ.",
  "pet-attack": "هجوم رفيق.",
  form: "هيئة.",
  skill: "مهارة.",
};

/** A skill type as a noun mid-line: "تعويذة طلسم". */
function typeName(type: SkillKind): string {
  return TYPE_TEXT[type].replace(/\.$/, "");
}

/** A type's own noun: "طلسم" of "تعويذة طلسم". */
const TYPE_FIRST: Record<SkillKind, string> = {
  attack: "هجوم",
  spell: "تعويذة",
  enchantment: "طلسم",
  hex: "لعنة",
  signet: "ختم",
  shout: "صيحة",
  stance: "وضعية",
  preparation: "تحضير",
  glyph: "نقش",
  chant: "ترتيلة",
  echo: "صدى",
  "weapon-spell": "تعويذة سلاح",
  "nature-ritual": "طقس طبيعة",
  "binding-ritual": "طقس ربط",
  ward: "حاجز",
  well: "بئر",
  "item-spell": "تعويذة غرض",
  trap: "فخ",
  "pet-attack": "هجوم رفيق",
  form: "هيئة",
  skill: "مهارة",
};

/** The type names, longest first, to find one at the end of a run of words. */
const TYPE_NAMES = [...new Set(Object.keys(TYPE_TEXT).map((type) => typeName(type as SkillKind)))]
  .concat(["مهارة"])
  .sort((a, b) => b.length - a.length);

/** `non`'s mark, read back by `skillPhrase`. */
const NON = "¬";

/**
 * A run of words said in English order ("non-hex elite Mesmer signet
 * skill") as one Arabic noun phrase: the noun first, then whose it is,
 * then what it is not: "ختم Mesmer نخبوي ليس لعنة".
 */
function skillPhrase(words: string): string {
  let rest = words.trim();
  if (rest.endsWith(" مهارة")) {
    rest = rest.slice(0, -" مهارة".length).trim();
  }
  let head = "مهارة";
  for (const name of TYPE_NAMES) {
    if (rest === name || rest.endsWith(` ${name}`)) {
      head = name;
      rest = rest.slice(0, rest.length - name.length).trim();
      break;
    }
  }
  const female = isFemale(head);
  let not = "";
  const non = new RegExp(`^${NON}([^${NON}]+)${NON}\\s*`).exec(rest);
  if (non !== null) {
    not = non[1] ?? "";
    rest = rest.slice(non[0].length);
  }
  let elite = false;
  if (rest.startsWith("نخبوية")) {
    elite = true;
    rest = rest.slice("نخبوية".length).trim();
  }
  let adrenal = false;
  if (rest.startsWith("أدرينالين")) {
    adrenal = true;
    rest = rest.slice("أدرينالين".length).trim();
  }
  const whose = rest
    .replace(/\bprimary\b/g, "من السمة الأساسية")
    .replace(/\belemental\b/g, female ? "عنصرية" : "عنصري")
    .trim();
  return [
    head,
    adrenal ? "أدرينالين" : "",
    whose,
    elite ? (female ? "نخبوية" : "نخبوي") : "",
    not === "" ? "" : `${female ? "ليست" : "ليس"} ${not}`,
  ]
    .filter((word) => word !== "")
    .join(" ");
}

/** An attribute scope word in Arabic: "أساسية", "عنصرية", or a name. */
function scopeWord(scope: string): string {
  return scope === "primary" ? "من السمة الأساسية" : scope === "elemental" ? "عنصرية" : scope;
}

/**
 * A third-person phrase said to its holder: the leading present verb
 * takes "ت" for "ي", and "his" becomes "your".
 */
const SECOND_PERSON_WORDS: Readonly<Record<string, string>> = {
  عليه: "عليك",
  لديه: "لديك",
  صحته: "صحتك",
  طاقته: "طاقتك",
  منه: "منك",
  إليه: "إليك",
  عنه: "عنك",
  له: "لك",
  به: "بك",
};

function secondPerson(phrase: string): string {
  return phrase
    .replace(/^(لا |لم )?ي/, "$1ت")
    .split(" ")
    .map((word) => SECOND_PERSON_WORDS[word] ?? word)
    .join(" ")
    .replaceAll(" أو ي", " أو ت");
}

/** A condition on the target said of "it", the bearer. */
function itCondition(text: string): string {
  return text
    .replaceAll("كان الهدف ", "كان ")
    .replaceAll("يكن الهدف ", "يكن ")
    .replaceAll("لدى الهدف", "لديه")
    .replaceAll("صحة الهدف", "صحته")
    .replaceAll("طاقة الهدف", "طاقته")
    .replaceAll("حلفاء الهدف", "حلفاؤه")
    .replaceAll("رفيق الهدف", "رفيقه");
}

/** A condition on the target said of you. */
function yourCondition(text: string): string {
  return text
    .replace(/(^|أو |و)كان الهدف ي/g, "$1كنتَ ت")
    .replace(/(^|أو |و)كان الهدف /g, "$1كنتَ ")
    .replace(/إذا كان الهدف ي/g, "إذا كنتَ ت")
    .replaceAll("إذا كان الهدف ", "إذا كنتَ ")
    .replace(/لم يكن الهدف ي/g, "لم تكن ت")
    .replaceAll("لم يكن الهدف ", "لم تكن ")
    .replaceAll("لدى الهدف", "لديك")
    .replaceAll("صحة الهدف", "صحتك")
    .replaceAll("طاقة الهدف", "طاقتك")
    .replaceAll("رفيق الهدف", "رفيقك");
}

/**
 * An `if`'s line said the other way round: "إذا كان لدى الهدف طلسم"
 * becomes "إذا لم يكن لدى الهدف طلسم", and back.
 */
function negatedText(text: string): string {
  const rules: readonly (readonly [RegExp, string])[] = [
    [/^إذا لم يكن /, "إذا كان "],
    [/^إذا لم تكن (\S+ة) /, "إذا كانت $1 "],
    [/^إذا لم تكن /, "إذا كنتَ "],
    [/^إذا كانت (\S+) (\S+) أقل من /, "إذا كانت $1 $2 لا تقل عن "],
    [/^إذا كان لديك أقل من /, "إذا كان لديك ما لا يقل عن "],
    [/^إذا كان /, "إذا لم يكن "],
    [/^إذا كانت /, "إذا لم تكن "],
    [/^إذا كنتَ /, "إذا لم تكن "],
  ];
  for (const [pattern, replacement] of rules) {
    if (pattern.test(text)) {
      return text.replace(pattern, replacement);
    }
  }
  return `ما لم يتحقق: ${text.replace(/^إذا /, "")}`;
}

/** A share as GW1 words it: "نصف", or "25% من". */
function share(fraction: number): string {
  return fraction === 0.5 ? "نصف" : `${String(Math.round(fraction * 100))}% من`;
}

function damageTaken(multiplier: number): string {
  if (multiplier === 2) {
    return "ضعف";
  }
  if (multiplier === 0.5) {
    return "نصف";
  }
  return `${String(Math.round(multiplier * 100))}% من`;
}

const TRIGGER_WHEN: Words["triggerWhen"] = {
  "bearer-casts-spell": "يلقي تعويذة",
  "bearer-attacks": "يهاجم",
  "bearer-attack-begins": "يهاجم",
  "bearer-uses-skill": "يستخدم مهارة",
  "bearer-applies-hex": "يلقي لعنة",
  "bearer-hits": "يصيب بهجوم",
  "bearer-fails-to-hit": "يخفق في الإصابة",
  "bearer-takes-physical-damage": "يتلقى ضررًا ماديًا",
  "bearer-takes-elemental-damage": "يتلقى ضررًا عنصريًا",
  "bearer-takes-damage": "يتلقى ضررًا",
  "bearer-takes-damage-from-foe": "يتلقى ضررًا من عدو أو تُسرق صحته",
  "bearer-health-drops-below": "يهبط تحت حد من الصحة بسبب الضرر",
  "bearer-fatal-damage-negated": "ينجو من ضرر قاتل",
  "bearer-hit-by-attack": "يُصاب بهجوم من عدو",
  "bearer-targeted-by-foe": "يصبح هدفًا لتعويذة عدو أو هجومه",
  "bearer-healed-by-skill": "يُشفى بمهارة",
  "bearer-blocks-melee": "يصدّ هجومًا التحاميًا",
  "bearer-blocks-projectile": "يصدّ هجومًا بمقذوف",
  "bearer-blocks": "يصدّ",
  "bearer-interrupted": "يُقاطَع",
  "bearer-knocked-down": "يُطرح أرضًا",
  "bearer-sacrifices-health": "يضحي بالصحة",
  "bearer-knockdown-prevented": "ينجو من الطرح أرضًا",
  "bearer-gains-hex-or-enchantment": "يكتسب لعنة أو طلسمًا",
  "bearer-gains-enchantment": "يكتسب طلسمًا",
  "bearer-loses-enchantment": "يفقد طلسمًا",
  "bearer-loses-condition": "يتخلص من علّة",
  "bearer-creates-creature": "ينشئ مخلوقًا",
  "bearer-gains-condition": "يُصاب بعلّة جديدة",
  "bearer-chant-or-shout-ends": "تنتهي عليه ترتيلة أو صيحة",
  "bearer-energy-empty": "تنفد طاقته",
  "bearer-energy-drops-empty": "تهبط طاقته إلى 0",
  "source-targets-bearer": "يصبح هدفًا لمهارتك",
  "source-bearer-apart": "يبتعد عنك",
  "bearer-dies": "يموت",
  ends: "ينتهي",
  "ends-early": "ينتهي قبل أوانه",
  expires: "تنقضي مدته",
};

/** A radius table in Arabic: the radii are the game's, only the words change. */
function inArabic(
  table: ReadonlyMap<number, string>,
  arabic: Readonly<Record<string, string>>,
): ReadonlyMap<number, string> {
  return new Map([...table].map(([radius, english]) => [radius, arabic[english] ?? english]));
}

const AREA_TEXT = inArabic(EN_WORDS.areaText, {
  adjacent: "في الجوار الملاصق",
  nearby: "في الجوار",
  "in the area": "في المنطقة",
  "in earshot": "على مدى السمع",
  "in compass range": "ضمن نطاق البوصلة",
});

const EARSHOT = "على مدى السمع";

const AREA_AROUND_TARGET = inArabic(EN_WORDS.areaAroundTarget, {
  "adjacent to it": "بجوار الهدف مباشرة",
  "nearby it": "بالقرب من الهدف",
  "in the area around it": "في المنطقة المحيطة بالهدف",
  "in earshot of it": "على مدى السمع من الهدف",
});

const AREA_AROUND_CREATED = inArabic(EN_WORDS.areaAroundCreated, {
  "adjacent to that creature": "بجوار ذلك المخلوق مباشرة",
  "near that creature": "بالقرب من ذلك المخلوق",
  "in earshot of that creature": "على مدى السمع من ذلك المخلوق",
});

/** Where round someone, by the English word for the radius. */
const AREA_OF: Readonly<Record<string, (who: string) => string>> = {
  adjacent: (who) => (who === YOU ? "بجوارك مباشرة" : `بجوار ${who} مباشرة`),
  nearby: (who) => `بالقرب ${prep("من", who)}`,
  "in the area": (who) => `في المنطقة المحيطة ${prep("ب", who)}`,
  "in earshot": (who) => (who === YOU ? "على مدى سمعك" : `على مدى السمع ${prep("من", who)}`),
  "in compass range": (who) =>
    who === YOU ? "ضمن نطاق بوصلتك" : `ضمن نطاق البوصلة ${prep("من", who)}`,
};

/** Where round `who` a radius reaches, if the game names it. */
function areaOf(radius: number, who: string): string | undefined {
  const english = EN_WORDS.areaText.get(radius);
  const said = english === undefined ? undefined : AREA_OF[english];
  return said?.(who);
}

const AURA_WHO: Words["auraWho"] = {
  all: "المخلوقات غير الأرواح",
  allies: "الحلفاء غير الأرواح",
  foes: "الأعداء غير الأرواح",
};

const AREA_WHO: Words["areaWho"] = {
  enemies: "الأعداء",
  allies: "الحلفاء",
  all: "الجميع",
};

const SPLASH_SIDE: Words["splashSide"] = {
  foes: "الأعداء",
  "foe-creatures": "المخلوقات المعادية",
  "foe-minions": "أتباع الأعداء",
  allies: "الحلفاء",
  "non-spirit-allies": "الحلفاء غير الأرواح",
  party: "أعضاء الفرقة",
  "own-spirits": "أرواحك",
  "own-minions": "أتباعك الآخرون",
  "allied-minions": "الأتباع الحلفاء",
};

/** Each side with "other": "الأعداء الآخرون", "أرواحك الأخرى". */
const OTHER_SIDE: Readonly<Record<string, string>> = {
  الأعداء: "الأعداء الآخرون",
  "المخلوقات المعادية": "المخلوقات المعادية الأخرى",
  "أتباع الأعداء": "أتباع الأعداء الآخرون",
  الحلفاء: "الحلفاء الآخرون",
  "الحلفاء غير الأرواح": "الحلفاء الآخرون غير الأرواح",
  "أعضاء الفرقة": "أعضاء الفرقة الآخرون",
  أرواحك: "أرواحك الأخرى",
  "أتباعك الآخرون": "أتباعك الآخرون",
  "الأتباع الحلفاء": "الأتباع الحلفاء الآخرون",
};

function others(side: string): string {
  return OTHER_SIDE[side] ?? `${side} الآخرون`;
}

const TARGET_TEXT: Words["targetText"] = {
  self: "نفسك",
  "single-enemy": "عدو واحد",
  "single-ally": "حليف واحد",
  "single-other-ally": "حليف آخر",
  "single-any": "أي هدف واحد",
  "single-dead-ally": "حليف ميت",
  "allied-spirit": "روح حليفة",
  "enemy-spirit": "روح معادية",
  "enemy-minion": "تابع لعدو",
  "own-minion": "أحد أتباعك",
  "allied-minion": "تابع حليف",
  "allied-summoned-creature": "مخلوق مستدعى حليف",
  "single-ally-not-spirit": "حليف واحد ليس روحًا",
  companion: "رفيقك",
  "living-companion": "رفيقك الحي",
};

const TARGETS_WORDS: Words["targetsWords"] = {
  ally: "حليف",
  "other-ally": "حليف آخر",
  foe: "عدو",
};

const YOUR_NEXT_SKILL = "في المرة التالية التي تستخدم فيها مهارة";
const NEXT_SKILL = "في المرة التالية التي يستخدم فيها مهارة";
const DROPPED = "عند إسقاطه";

function within(radius: number, radius2: string): string {
  return AREA_TEXT.get(radius) ?? `ضمن ${radius2}`;
}

/** An area word said round someone: "بالقرب من الحامل". */
function around(where: string, who: string): string {
  for (const [radius, text] of AREA_TEXT) {
    if (text === where) {
      const near = areaOf(radius, who);
      if (near !== undefined) {
        return near;
      }
    }
  }
  return `${where} حول ${who === YOU ? "نفسك" : who}`;
}

/** "الأعداء في الجوار الملاصق" said round someone: "الأعداء بجوار ذلك الهدف مباشرة". */
function aroundTail(phrase: string, who: string): string {
  for (const text of AREA_TEXT.values()) {
    if (phrase.endsWith(` ${text}`)) {
      return `${phrase.slice(0, -text.length)}${around(text, who)}`;
    }
  }
  return `${phrase} حول ${who}`;
}

function aroundYou(where: string): string {
  return around(where, YOU);
}

function withinOfYou(radius: number, radius2: string): string {
  return areaOf(radius, YOU) ?? `ضمن ${radius2} منك`;
}

/** "في المرة التالية التي تصدّ فيها هجومًا التحاميًا" answered as "إذا كان هجومًا التحاميًا". */
function blockAnswer(text: string): string {
  return text.replace(
    /^في المرة التالية التي (?:تصدّ|يصدّ) (.+)$/,
    (_, what: string) => `إذا كان ${what}`,
  );
}

const OTHER_SKILLS: Readonly<Record<string, string>> = { attack: "الهجوم", signet: "الأختام" };

const COUNTED: Readonly<Record<string, string>> = {
  enchantment: "طلسم",
  hex: "لعنة",
  condition: "علّة",
};

const countedIds = (text: string): string =>
  text.replace(/\b(enchantment|hex|condition)\b/g, (word) => COUNTED[word] ?? word);

/** "+30 fire درع" as "+30 درع ضد الضرر الناري". */
const kindedArmor = (text: string): string =>
  text.replace(/^(\S+) (\S+) درع$/, (whole, amount: string, kind: string) =>
    kind === "مادي" || kind === "عنصري"
      ? `${amount} درع ضد الضرر ال${kind}`
      : kind in DAMAGE_ADJECTIVE
        ? `${amount} درع ضد الضرر ال${DAMAGE_ADJECTIVE[kind as DamageKind]}`
        : whole,
  );

/** A "يشفي 50" or "يشفي بمقدار 50" as the bare amount of Health. */
function healedAmount(text: string): string {
  const amount = text.replace(/^(?:يشفي|تشفي)(?: مالكه)? (?:بمقدار )?/, "");
  return amount.includes("صحة") ? amount : `${amount} صحة`;
}

/** Marks that put a skill modifier's noun before whose it is; read by `ordered`. */
const NOUN_MARK = "";
const WHOSE_MARK = "";

/**
 * A skill modifier line said in Arabic order: the core builds it as
 * "whose, names, noun", Arabic says the noun first: "تعاويذ Necromancer".
 */
function ordered(text: string): string {
  return text
    .replace(
      new RegExp(
        `(\\S*)${WHOSE_MARK} ?([^${NOUN_MARK}]*?)\\s*${NOUN_MARK}([^${NOUN_MARK}]*)${NOUN_MARK}([^،]*)`,
        "g",
      ),
      (_, whose: string, names: string, noun: string, after: string) => {
        // "كل التعاويذ", but "كل تعاويذ Necromancer".
        const said =
          whose === "كل" && (names === "" || names.startsWith("ذات ")) ? definite(noun) : noun;
        const head = noun.trim().split(" ")[0] ?? "";
        const one = !Object.values(PLURAL).includes(head) && !isFemale(noun);
        const does = one
          ? MASCULINE_VERBS.reduce((line, [female, male]) => line.replaceAll(female, male), after)
          : after;
        return `${whose} ${said}${names === "" ? "" : ` ${names}`}${does}`;
      },
    )
    .replaceAll(WHOSE_MARK, "")
    .replaceAll(NOUN_MARK, "")
    .replace(/^ +/, "")
    .replace(/ {2,}/g, " ");
}

/** A creature a skill makes that is not named after it: a minion, a pet. */
const CREATURE: Readonly<Record<string, string>> = {
  Wolf: "ذئب",
  "Bone Horror": "رعب العظام",
  "Bone Fiend": "شيطان العظام",
  "Bone Minion": "تابع العظام",
  "Vampiric Horror": "الرعب مصاص الدماء",
  "Flesh Golem": "غولم اللحم",
  "Shambling Horror": "الرعب المترنّح",
  "Jagged Horror": "الرعب المسنّن",
  Fury: "روح السُّعار",
};

function creature(name: string): string {
  return CREATURE[name] ?? name;
}

export default {
  capitalize: same,
  lowerAll: same,
  spaced,
  typeName,
  typeFirstWord: (type) => TYPE_FIRST[type],
  blockAnswerWording: blockAnswer,
  loseWording: (text, fromSource, bearerIsFoe) =>
    text
      .replace(/^يفقد العدو المستهدف/, fromSource ? "تفقد" : bearerIsFoe ? "يفقد" : "تفقد")
      .replace(/نقطة طاقة لديه/, "نقطة طاقة لديك"),
  bearerWording: (text, bearerIsCaster) =>
    text
      .replace(/^يحصل الهدف على/, "يحصل على")
      .replace(/^يفقد الهدف/, bearerIsCaster ? "تفقد" : "يفقد"),
  ifItWording: itCondition,
  gainWording: healedAmount,
  loseTargetWording: (text) => text.replace(/^يفقد الهدف/, "يفقدون"),
  stealsWording: (text) => text.replace(/^يسرق/, "تسرق"),
  returnedWording: (text) => text.replace(/^يُحيي الهدف/, "يُحيَون"),
  yourMinionsWording: (text) => text.replace(/^أتباعك الآخرون/, "أتباعك"),
  onlyIfWording: (text) => {
    const said = itCondition(text);
    return said.startsWith("إذا كان ") || said.startsWith("إذا كانت ") || said.startsWith("إذا لم ")
      ? `ممن ${said.replace(/^إذا /, "").replaceAll(" أو كان ", " أو ").replaceAll(" وكان ", " و")}`
      : said;
  },
  splashOnlyClause: (condition) =>
    condition === "" ? "" : condition.startsWith("ممن ") ? ` ${condition}` : `، ${condition}`,
  eachOfWording: (reached, condition) =>
    condition === ""
      ? reached
      : condition.startsWith("ممن ")
        ? `${reached} ${condition}`
        : `${reached}، ${condition}`,
  requiresWording: (text) => text.replace(/^إذا /, "فقط إذا "),
  requirementWording: (text) => (text.startsWith("إذا ") ? `فقط ${text}` : text),
  requirementLine: (text) => text.replace(/\.$/, ""),
  anyOfWording: (texts) => {
    const [first, ...rest] = texts;
    return [first ?? "أبدًا", ...rest.map((text) => text.replace(/^إذا /, ""))].join(" أو ");
  },
  allOfWording: (texts) => {
    const [first, ...rest] = texts;
    return [first ?? "دائمًا", ...rest.map((text) => text.replace(/^إذا /, ""))].join(" و");
  },
  seconds,
  blockedAttacks: { all: "الهجمات", melee: "الهجمات الالتحامية", projectile: "المقذوفات" },
  blockedAttack: { all: "هجوم", melee: "هجوم التحامي", projectile: "مقذوف" },
  damageTaken,
  triggerWhen: TRIGGER_WHEN,
  secondPerson,
  arrowsWhen: { "bearer-hits": "تصيب", "bearer-fails-to-hit": "تخفق في الإصابة" },
  chantOrShoutEnds: "كلما انتهت عليه ترتيلة أو صيحة",
  energyEmpty: "إذا نفدت طاقته",
  dropped: DROPPED,
  targetsWords: TARGETS_WORDS,
  nextSkill: NEXT_SKILL,
  yourNextSkill: YOUR_NEXT_SKILL,
  creates: "كلما أنشأت مخلوقًا",
  areaAroundCreated: AREA_AROUND_CREATED,
  nextSkillKind: {
    "attack-skill": ["مهارة هجوم", "مهارات هجوم"],
    spell: ["تعويذة", "تعاويذ"],
    hex: ["لعنة", "لعنات"],
    signet: ["ختم", "أختام"],
    "signet-at-foe": ["ختم يستهدف عدوًا", "أختام تستهدف عدوًا"],
    "shout-or-chant": ["صيحة أو ترتيلة", "صيحات أو ترتيلات"],
    any: ["مهارة", "مهارات"],
  },
  lowerFirst: same,
  aCategory,
  negatedText,
  yourCondition,
  typeWord,
  splashSide: SPLASH_SIDE,
  auraWho: AURA_WHO,
  groundAnchorText: {
    caster: "في موقعك",
    corpse: "في موقع الجثة",
    target: "في موقع هدفك",
  },
  share,
  categoryNoun,
  weaponText: {
    axe: "هجوم بالفأس",
    sword: "هجوم بالسيف",
    hammer: "هجوم بالمطرقة",
    daggers: "هجوم بالخناجر",
    scythe: "هجوم بالمنجل",
    spear: "هجوم بالرمح",
    bow: "هجوم بالقوس",
    melee: "هجوم التحامي",
  },
  chainRoleText: {
    lead: "هجوم افتتاحي.",
    "off-hand": "هجوم باليد الأخرى.",
    dual: "هجوم مزدوج.",
  },
  followsText: {
    lead: "يجب أن يلي هجومًا افتتاحيًا.",
    "off-hand": "يجب أن يلي هجومًا باليد الأخرى.",
    dual: "يجب أن يلي هجومًا مزدوجًا.",
  },
  neededWeapon: NEEDED_WEAPON,
  weaponWord: WEAPON_WORD,
  typeText: TYPE_TEXT,
  areaText: AREA_TEXT,
  areaAroundTarget: AREA_AROUND_TARGET,
  targetText: TARGET_TEXT,
  areaWho: AREA_WHO,
  s: () => " ث",
  onTarget: () => "على الهدف",
  composedLastsAtBase: (p) => (p.lasts === p.at ? p.base : `${seconds(p.lasts)} (${p.base})`),
  attributes: (p) => `سمات ${p.name}`,
  attributes2: () => "السمات",
  attributePrimaryS: (p) =>
    p.scope === "primary"
      ? "السمة الأساسية"
      : p.scope === "elemental"
        ? "السمات العنصرية"
        : `سمات ${p.scope}`,
  setTo: (p) => `ضبط ${p.scope} على ${p.rank}`,
  allAttributes: () => "جميع السمات",
  toAllAllAttributes: (p) => `${p.amount} ${prep("ل", p.value)}`,
  renewedWheneverAChantOrShoutEnds: (p) =>
    `يتجدد كلما انتهت ${p.selfOnly ? "عليك" : "عليه"} ترتيلة أو صيحة`,
  renewedWheneverYouCastItCastsA: (p) => `يتجدد كلما ${p.selfOnly ? "ألقيتَ" : "ألقى"} تعويذة`,
  reappliedWheneverYouCastItCastsA: (p) =>
    `يُعاد تطبيقه كلما ${p.selfOnly ? "ألقيتَ" : "ألقى"} تعويذة على عدو`,
  renewedWheneverYouTakeItTakesElemental: (p) =>
    `يتجدد كلما ${p.selfOnly ? "تلقيتَ" : "تلقى"} ضررًا عنصريًا`,
  renewedWheneverAnEnchantmentOnYouIt: (p) =>
    `يتجدد كلما انتهى طلسم ${p.selfOnly ? "عليك" : "عليه"}`,
  gainAdrenalineFasterSlower: (p) =>
    `يكسب الأدرينالين ${p.faster > 0 ? "أسرع" : "أبطأ"} بنسبة ${p.shown}`,
  onTheBearerExpireFaster: (p) => `${p.what} على الحامل تنقضي أسرع بنسبة ${p.stat}`,
  enchantmentsAndStances: () => "الطلاسم والوضعيات",
  enchantments: () => "الطلاسم",
  stances: () => "الوضعيات",
  yourAttacksAgainstItHaveCriticalChance: (p) =>
    `لهجماتك عليه فرصة ضربة حرجة ${p.criticalChanceBonus}%`,
  armorAgainstYourAttacksWhileItHas: (p) =>
    `${p.armorModifier} درع ضد هجماتك${p.onlyWhileNoOtherHex ? "، ما دام لا يحمل لعنات أخرى" : ""}`,
  youTheBearer: (p) => (p.selfOnly ? YOU : "الحامل"),
  endsIfYouEndsIfTheBearer: (p) =>
    p.selfOnly
      ? `ينتهي إذا ${secondPerson(p.phrase)}`
      : `ينتهي إذا ${p.phrase.replace(/^(لا )?(\S+)/, "$1$2 الحامل")}`,
  healthDegeneration: (p) => `−${p.healthPips} تدهور الصحة`,
  healthRegeneration: (p) => `+${p.healthPips} تجدد الصحة`,
  healthRegenerationForEachEnchantmentOnYou: (p) =>
    `+${p.pips} تجدد الصحة لكل طلسم عليك (${p.max} كحد أقصى)`,
  energyDegeneration: (p) => `−${p.energyPips} تدهور الطاقة`,
  energyRegeneration: (p) => `+${p.energyPips} تجدد الطاقة`,
  healthLostPerSkill: (p) => `−${p.amount} صحة لكل مهارة تُستخدم`,
  healthRegenerationForEachConditionOnYou: (p) =>
    `${p.healthPipsPerCondition} تجدد الصحة لكل علّة عليك`,
  health: () => "الصحة",
  hex: () => "لعنة",
  energy: () => "الطاقة",
  condition: () => "علّة",
  regenerationForEachOnYou: (p) => `${p.pips} تجدد ${p.what} لكل ${p.each} عليك`,
  armorWhileWielding: (p) => `${p.sign}${p.armorModifier} درع${wielding(p.weapon)}`,
  armorWhileNotMoving: (p) => `${p.armorWhileStill} درع عند الثبات`,
  healthPerSecondWhileMoving: (p) => `${p.healthPerSecondWhileMoving} صحة في الثانية أثناء الحركة`,
  healthPerSecond: (p) => `+${p.healthPerSecond} صحة في الثانية`,
  healthPerSecondMoreInEarshotOf: (p) =>
    `+${p.healthPerSecondNearSpirit} صحة إضافية في الثانية على مدى السمع من روح`,
  spellsCastInEarshotOfASpirit: (p) =>
    `التعاويذ المُلقاة على مدى السمع من روح يُعاد شحنها أسرع بنسبة ${p.faster}%`,
  chanceToDoubleStrikeWhileWielding: (p) => `+${p.chance}% فرصة للضرب مرتين${wielding(p.weapon)}`,
  armorNotBelow: (p) => `−${p.amount} درع (لا يقل عن ${p.floor})`,
  movesAtSpeed: (p) => `يتحرك بسرعة ${p.speed}%`,
  movesAtSpeedWhileEnchanted: (p) => `يتحرك بسرعة ${p.speed}% ما دام تحت طلسم`,
  speedBoostsHaveNoEffect: () => "لا تأثير لزيادات السرعة",
  cannotGainAdrenaline: () => "لا يكسب الأدرينالين",
  whenThisEndsYouReturnToWhere: () => "عند انتهائه تعود إلى حيث ألقيته",
  whenThisEndsYouShadowStepTo: (p) =>
    `عند انتهائه تنتقل انتقالًا ظليًا إلى الحليف الذي ألقيته عليه، وتُعطَّل كل مهاراتك لمدة ${inSeconds(p.seconds)}`,
  ofAttacksMiss: (p) => `${p.attackMissChance}% من الهجمات تخطئ`,
  maximumHealthAtMost: (p) => `−${p.fraction}% من الصحة القصوى (${p.cap} كحد أقصى)`,
  maximumHealth: (p) => `+${p.maxHealthBonus} للصحة القصوى`,
  maximumHealthPerEnchantment: (p) => `+${p.maxHealthBonusPerEnchantment} للصحة القصوى لكل طلسم`,
  maximumEnergy: (p) => `+${p.maxEnergyBonus} للطاقة القصوى`,
  maximumHealthPerPointOfMaximumEnergy: (p) => `+${p.per} للصحة القصوى لكل نقطة من الطاقة القصوى`,
  yourMinionsDealDamage: (p) => `يُلحق أتباعك ${p.minionDamageBonus} ضرر`,
  loseMaximumHealthEachTimeAMinion: (p) =>
    `يفقد ${p.minionHitHealthLossPercent}% من الصحة القصوى كلما أصاب أحد أتباعك`,
  conditionsYouWouldReceiveGoToYour: () =>
    "العلل التي كانت ستصيبك تذهب بدلًا من ذلك إلى أقرب أتباعك",
  healing: (p) => `${p.more ? "+" : "−"}${p.change} شفاء`,
  weaponDamage: (p) => `${p.change}% ضرر السلاح`,
  dealsDamage: (p) => `يُلحق ${p.more ? "+" : "−"}${p.change} ضرر`,
  noDeathPenalty: () => "لا عقوبة موت",
  whenTheBearerDiesSoDoesIts: () => "عندما يموت الحامل يموت ملقيه أيضًا",
  alliesYouResurrectReturnWithHealthAnd: (p) =>
    `الحلفاء الذين تُحييهم يعودون بـ+${p.health} صحة و+${p.energy} طاقة`,
  youDieTheBearerDiesWhenIt: (p) => (p.selfOnly ? "تموت عند انتهائه" : "يموت الحامل عند انتهائه"),
  leavesAnExploitedCorpse: () => "يترك جثة مستغَلة",
  takeFromPhysicalDamage: (p) => `يتلقى ${p.sign}${p.amount} من الضرر المادي`,
  elementalDamageTakenIsDamage: (p) =>
    `الضرر العنصري المتلقى يصبح ${damageNoun(p.elementalDamageTakenAs)}`,
  physicalDamageTakenIsDamage: (p) =>
    `الضرر المادي المتلقى يصبح ${damageNoun(p.physicalDamageTakenAs)}`,
  physicalDamageDealtIsDamage: (p) =>
    `الضرر المادي المُلحق يصبح ${damageNoun(p.physicalDamageDealtAs)}`,
  elementalDamageDealtIsDamage: (p) =>
    `الضرر العنصري المُلحق يصبح ${damageNoun(p.elementalDamageDealtAs)}`,
  takeFromSpiritsAttacks: (p) => `يتلقى ${p.damageFromSpiritAttacks} من هجمات الأرواح`,
  attacksAttacksDealDamage: (p) =>
    `ضرر ${weaponAttacks(p.weapon)} ${DAMAGE_ADJECTIVE[p.attackDamageType] || "بلا نوع"}`,
  attacksHaveArmorPenetration: (p) => `للهجمات ${p.attackArmorPenetration}% اختراق للدرع`,
  attacksAttacksDealLessMoreDamage: (p) =>
    `${weaponAttacks(p.weapon)} تُلحق ضررًا ${p.delta < 0 ? "أقل" : "أكثر"} بمقدار ${p.amount}`,
  and: () => " و",
  immuneToAnd: (p) => `محصّن ضد ${p.names}`,
  setOnFire: () => "الاحتراق",
  or: () => " أو ",
  cannotBeOr: (p) => `لا يمكن أن يُصاب بـ${p.names}`,
  attacksFromAttacks: (p) =>
    `${p.adrenalineGain}${p.adrenalineGainFasterFrom === "attacks" ? " من الهجمات" : ""}`,
  yourEliteEliteSkillSUse: (p) =>
    `${p.skillType === "elite" ? "مهاراتك النخبوية" : `${pluralNoun(spaced(p.skillType))} لديك`} تعتمد على ${p.name}`,
  uses: (p) => spaced(p.skillType),
  sUse: (p) => {
    const many = pluralNoun(spaced(p.skillType));
    return counted(p.uses, [spaced(p.skillType), many, many]);
  },
  yourNext: (p) => `أول ${p.next} لك تعتمد على ${p.name}`,
  spellsTakeAsLongToCast: (p) => `يستغرق إلقاء التعاويذ ${p.castTimeMultiplier}× الوقت`,
  skillsButAttacksTakeAsLongTo: (p) =>
    `يستغرق تفعيل المهارات عدا الهجمات ${p.skillActivationMultiplier}× الوقت`,
  spellsAreInterruptedByAttacks: () => "الهجمات تقاطع التعاويذ",
  slowerFaster: (p) => (p.attackDurationMultiplier > 1 ? "أبطأ" : "أسرع"),
  attacksWhileWielding: (p) => `يهاجم ${p.way} بنسبة ${p.change}%${wielding(p.weapon)}`,
  conditionsYouApplyLastLongerWhileWielding: (p) =>
    `العلل التي تُلحقها تدوم أطول بنسبة ${p.longer}%${wielding(p.weapon)}`,
  enchantmentsYouMaintainCostTheUpkeep: (p) =>
    `الطلاسم التي تحافظ عليها تكلف ${p.upkeepMultiplier}× كلفة الإبقاء`,
  spellsThatCauseOvercastCauseMoreAs: (p) =>
    `التعاويذ التي تسبب إرهاقًا تسبب ${p.overcastSurcharge} إضافية عند اكتمالها`,
  arrowsMoveAsFast: (p) => `تنطلق الأسهم بسرعة ${p.projectileSpeedMultiplier}×`,
  cannotCastSpells: () => "لا يستطيع إلقاء التعاويذ",
  cannotAttack: () => "لا يستطيع الهجوم",
  cannotUseResurrectionSkills: () => "لا يستطيع استخدام مهارات الإحياء",
  cannotBeTheTargetOfEnemySpells: (p) =>
    p.whileCasting
      ? "لا يمكن أن يكون هدفًا لتعاويذ الأعداء أثناء إلقائه التعاويذ"
      : "لا يمكن أن يكون هدفًا لتعاويذ الأعداء",
  cannotBeTheTargetOfSpells: () => "لا يمكن أن يكون هدفًا للتعاويذ",
  hostileSpellsTargetingYouFail: () => "تفشل التعاويذ المعادية التي تستهدفك",
  attacksAgainstYouMiss: () => "تخطئك الهجمات",
  strippedOfAllEnchantmentsAndCannotBe: () => "يفقد كل طلاسمه ولا يمكن وضع طلاسم عليه",
  cannotBeTheTargetOfEnchantments: () => "لا يمكن أن يكون هدفًا للطلاسم",
  cannotUseShoutsOrChants: () => "لا يستطيع استخدام الصيحات أو الترتيلات",
  cannotUseSignets: () => "لا يستطيع استخدام الأختام",
  cannotBlockItsCasterSAttacks: () => "لا يستطيع صدّ هجمات ملقيه",
  cannotBeBlockedByBlindedFoes: () => "لا يستطيع الأعداء العميان صدّه",
  cannotBlock: () => "لا يستطيع الصدّ",
  renewedForSecondsIfMovingAsIt: (p) =>
    `يتجدد لمدة ${inSeconds(p.renewsWhileMoving)} إذا كان يتحرك عند انتهائه`,
  cannotBeKnockedDown: () => "لا يمكن طرحه أرضًا",
  cannotBeKnockedDownByAFoe: () => "لا يستطيع عدو طرحه أرضًا",
  endsIfItPreventsAKnockdown: () => "ينتهي إذا منع طرحًا أرضًا",
  youDoNotSufferExtraDamageFrom: () => "لا تتلقى ضررًا إضافيًا من الضربات الحرجة",
  cannotLandCriticalHits: () => "لا يستطيع توجيه ضربات حرجة",
  immuneToCriticalHits: () => "محصّن ضد الضربات الحرجة",
  spellsHaveDoubleTheDivineFavorBonus: (p) =>
    `تعاويذ ${p.attribute} تحصل على ضعف مكافأة الرضا الإلهي`,
  attackSkillAttackSkills: (p) =>
    p.once
      ? p.attackSkillsOnly === true
        ? "مهارة هجوم"
        : { all: "هجوم", melee: "هجوم التحامي", projectile: "مقذوف" }[p.against]
      : p.attackSkillsOnly === true
        ? "مهارات الهجوم"
        : { all: "الهجمات", melee: "الهجمات الالتحامية", projectile: "المقذوفات" }[p.against],
  whileBelowHealth: (p) => ` عندما تكون صحته دون ${p.blockBelowHealth}%`,
  whileUnderOr: (p) => ` تحت تأثير ${p.value}`,
  fromFoesUnderOr: (p) => ` من أعداء تحت تأثير ${p.value}`,
  whileAttacking: (p) => (p.blockWhileAttacking ? " أثناء الهجوم" : ""),
  blocksTheNextChanceToBlock: (p) =>
    p.once
      ? `يصدّ أول ${p.what}${p.attacker}${p.below}${p.under}${p.attacking}`
      : `فرصة ${p.chance}% لصدّ ${p.what}${p.attacker}${p.below}${p.under}${p.attacking}`,
  within: (p) => within(p.radius, p.radius2),
  alliesTo: (p) => `الحلفاء ${around(p.around, p.bearer)}: ${p.status}`,
  whileWielding: (p) => wielding(p.weapon),
  whileHoldingAWeaponOtherThan: (p) => ` عند حمل سلاح غير ${NEEDED_WEAPON[p.not]}`,
  againstFoesThatAreNotMoving: (p) =>
    p.criticalChanceBonusVersus === undefined ? "" : " ضد الأعداء الثابتين",
  criticalChance: (p) => `${p.chance}% فرصة ضربة حرجة${p.holding}${p.versus}`,
  gainEnergyPerCriticalHit: (p) => `يكسب ${p.energyPerCritical} طاقة لكل ضربة حرجة`,
  wheneverYouSuccessfullyLandACriticalHit: (p) =>
    `كلما وجّهت ضربة حرجة، تكسب ${p.healthPerCritical} صحة`,
  refreshesEveryTimeYouLandACritical: () => "يتجدد كلما وجّهت ضربة حرجة",
  theNextTimeYouLandACritical: (p) =>
    p.endsWhenFired ? "في المرة التالية التي توجّه فيها ضربة حرجة" : "كلما وجّهت ضربة حرجة",
  with: (p) =>
    p.weapon === undefined ? p.critical : `${p.critical} ${prep("ب", NEEDED_WEAPON[p.weapon])}`,
  removeStatusFromYourTarget: (p) =>
    p.kind === "remove-status" ? `${p.when}: ${p.text} عن هدفك` : `${p.when}: ${p.text}`,
  ifOneIsRemovedYouLoseEnergy: (p) => `إذا أُزيل أحدها تفقد ${p.energyIfRemoved} طاقة، وإلا ينتهي`,
  endsAfterIncomingAttackS: (p) => `ينتهي بعد ${counted(p.endsAfterAttacks, ATTACKS)} واردة`,
  endsAfterYourNextAttackSHit: (p) =>
    p.endsAfterAttackCount2 === 1
      ? "ينتهي بعد هجومك التالي، سواء أصاب أو أخطأ أو صُدّ"
      : `ينتهي بعد هجماتك الـ${p.endsAfterAttackCount} التالية، سواء أصابت أو أخطأت أو صُدّت`,
  noEffectWhileUnderOr: (p) => `لا تأثير له تحت تأثير ${p.suppressedWhileUnder}`,
  yourNextAttackSCannotBeBlocked: (p) =>
    p.unblockableAttacks2 === 1
      ? "لا يمكن صدّ هجومك التالي"
      : `لا يمكن صدّ هجماتك الـ${p.unblockableAttacks} التالية`,
  attacksCannotBeBlocked: (p) => `لا يمكن صدّ ${weaponAttacks(p.weapon)}`,
  whileYouWieldAnAWeapon: (p) => `${p.hit} عند حملك ${weaponOf(p.weaponDamage)}`,
  forEachEnchantmentRemovedSCasterLoses: (p) =>
    `لكل طلسم ${p.name} يُزال، يفقد ملقي ${p.name2} ${p.percentOfMax}% من صحته القصوى`,
  with2: (p) => (p.weapon === undefined ? "" : ` ${prep("ب", NEEDED_WEAPON[p.weapon])}`),
  endsAfterHitS: (p) => `ينتهي بعد ${counted(p.count, HITS)}${p.how}`,
  spellSpells: (p) => (p.one ? "تعويذة" : counted(p.count, SPELLS)),
  yourNextCostsCostLessEnergy: (p) => `أول ${p.next} لك تكلف ${p.costReduction} طاقة أقل`,
  yourNextRechargesRechargeFaster: (p) =>
    `أول ${p.next} لك يُعاد شحنها أسرع بنسبة ${p.rechargeFaster}%`,
  forYourNext: (p) => `لأول ${p.next} لك`,
  theirProjectilesMoveAsFast: (p) => `تنطلق مقذوفاتهم بسرعة ${p.projectileSpeedMultiplier}×`,
  noOvercast: () => "بلا إرهاق",
  spreadsToAdjacentCombatants: () => "ينتشر إلى المقاتلين في الجوار الملاصق",
  nextAttackSkillDamage: (p) => `مهارة الهجوم التالية: ${p.condition}: +${p.more} ضرر`,
  attacks: () => "يهاجم",
  makesAMeleeAttack: () => "يشن هجومًا التحاميًا",
  moves: () => "يتحرك",
  takesDamage: (p) => `يتلقى ${p.damageTakenMultiplier} الضرر`,
  takesDamageFromTheNextAttack: (p) =>
    `يتلقى ${damageTaken(p.attackDamageTakenMultiplier)} الضرر من الهجوم التالي`,
  damageTaken2: (p) => `−${p.damageReduction} من الضرر المتلقى`,
  damageTakenPerRankOfAtMost: (p) =>
    `−${p.now} من الضرر المتلقى (${p.perRank} لكل رتبة في ${p.attribute}، ${p.max} كحد أقصى)`,
  damageTakenMoreEachHit: (p) => `−${p.step} من الضرر المتلقى، و${p.step} إضافية مع كل ضربة`,
  theNextHitDealsLessDamage: (p) =>
    `الضربة التالية تُلحق ضررًا أقل بمقدار ${p.nextDamageReduction}`,
  damageTakenWhileCastingS: (p) =>
    `−${p.amount} من الضرر المتلقى أثناء إلقاء ${pluralNoun(spaced(p.skillType))}`,
  lessDamage: (p) => `${p.value}% أقل من ${theDamage(p.type)}`,
  lessDamageFromFoesWithAHex: (p) =>
    `ضرر أقل بنسبة ${p.fraction}% من الأعداء الحاملين للعنة ${p.name}`,
  lessDamageFromFoesSufferingFrom: (p) =>
    `ضرر أقل بنسبة ${p.fraction}% من الأعداء المصابين بـ${p.name}`,
  damageTakenFromFoesWithLessHealth: (p) =>
    `−${p.damageReductionFromWeakerFoe} من الضرر المتلقى من الأعداء الأقل صحة`,
  damageTakenFromFoesWithACondition: (p) =>
    `−${p.damageReductionFromConditionedFoe} من الضرر المتلقى من الأعداء المصابين بعلّة`,
  lessDamageFromSpells: (p) => `ضرر أقل بنسبة ${p.less}% من التعاويذ`,
  damageOverInASecondIsHealed: (p) => `الضرر الذي يتجاوز ${p.cap} في ثانية واحدة يُشفى`,
  physicalItsPhysicalDamageTheDamageIt: (p) =>
    p.from === "physical" ? "ضرره المادي" : "الضرر الذي يتلقاه من الهجمات",
  whichTakesLessOfIt: (p) => `، ويتلقى منه ${p.reduction} أقل`,
  goesToItsCaster: (p) => `${share(p.fraction)} ${p.hits} يذهب إلى ملقيه${p.less}`,
  theDamageYouTakeGoesToYour: (p) =>
    `${share(p.redirectsDamageToMinion)} الضرر الذي تتلقاه يذهب إلى أقرب أتباعك`,
  damageFromASingleHitIsCapped: (p) =>
    `ضرر الضربة الواحدة محدود بـ${p.maxDamageFractionPerHit}% من الصحة القصوى`,
  eachHitItCapsCostsTheCaster: (p) =>
    `كل ضربة يحدّها تكلف الملقي ${p.casterEnergyPerReduction} طاقة، وينتهي حين يعجز الملقي عن الدفع`,
  damageFromASingleAttackIsCapped: (p) =>
    `ضرر الهجوم الواحد محدود بـ${p.attackDamageCapFraction}% من الصحة القصوى`,
  lifeStolen: (p) => `−${p.lifeStealReduction} من الصحة المسروقة`,
  yourHealthSacrificesAreLarger: (p) => `تضحياتك بالصحة أكبر بنسبة ${p.sacrificeMultiplier}%`,
  knockdownsLastAtLeastS: (p) => `الطرح أرضًا يدوم ${p.knockdownMinSeconds} ث على الأقل`,
  itsSpiritLosesHealthEachTime: (p) => `تفقد روحه ${p.sourceLosesHealth} صحة في كل مرة`,
  reappliedAsItWouldEndWhileYou: (p) =>
    `يُعاد تطبيقه عند انتهائه ما دامت ${p.selfOnly ? "عليك" : "عليه"} لعنة أخرى`,
  chantsAndShoutsLastLongerOnIt: (p) => `الترتيلات والصيحات تدوم عليه أطول بنسبة ${p.longer}%`,
  attacksDealLessMoreDamage: (p) =>
    `الهجمات تُلحق ضررًا ${p.attackDamageDelta2 < 0 ? "أقل" : "أكثر"} بمقدار ${p.attackDamageDelta}`,
  movesFaster: (p) => `يتحرك أسرع بنسبة ${p.moveSpeedMultiplier}%`,
  healthRegenerationDegeneration: (p) =>
    `${p.healthPips} ${p.healthPips2 > 0 ? "تجدد" : "تدهور"} الصحة`,
  armor: (p) => `${p.armorModifier} درع`,
  attacksFaster: (p) => `يهاجم أسرع بنسبة ${p.value}%`,
  aOr: (p) => categoryIds(p.categories),
  listComma: () => "، ",
  whileUnderOr2: (p) => `تحت تأثير ${p.under}: ${p.gains}`,
  once: () => "مرة واحدة",
  times: (p) => counted(p.stat, TIMES),
  endsAfterItTakesEffect: (p) => `ينتهي بعد أن يعمل ${p.times}`,
  theNextHexFailsAndItsCaster: (p) => `تفشل اللعنة التالية، ويتلقى ملقيها ${p.damage} ضرر`,
  theNextSpellItCastsAtFoe: (p) =>
    `تفشل التعويذة التالية التي يلقيها على ${p.on === "foe-targeted" ? "عدو" : "حليف"}: ${p.what}`,
  theNextTouchSkillsUsedAgainstYou: (p) =>
    `تفشل أول ${counted(p.failsFoeTouchSkills, TOUCH_SKILLS)} تُستخدم ضدك`,
  foesWithinFoes: (p) => (p.area === undefined ? `الأعداء ضمن ${p.radius}` : `الأعداء ${p.area}`),
  moreEachSecond: (p) => `، و${p.growth} إضافية كل ثانية`,
  eachSecondItAndTakeDamage: (p) =>
    `كل ثانية يتلقى ${p.hitsBearer ? "هو و" : ""}${p.foes} ${p.damage} ${p.kind === "" ? damageOf("") : damageNoun(p.kind.trim() as DamageKind)}${p.more}`,
  second: () => "ثانية",
  seconds2: (p) => inSeconds(p.every),
  everySecondSeconds: (p) =>
    p.value === "ثانية" ? `كل ثانية: ${p.what}` : `كل ${p.value}: ${p.what}`,
  itsSpiritLosesHealthForEachOne: (p) => `تفقد روحه ${p.amount} صحة عن كل مخلوق يتضرر`,
  itsSpiritLosesHealthForEachOne2: (p) => `تفقد روحه ${p.amount} صحة عن كل مخلوق يُشفى`,
  everyAttack: () => "كل هجوم",
  theNextAttack: () => "الهجوم التالي",
  theNextAttacks: (p) => `أول ${counted(p.times, ATTACKS)}`,
  typelessAsDamage: (p) => (p.type === "typeless" ? "" : ` على شكل ${damageNoun(p.type)}`),
  ofTheDamageOfThatHitIt: (p) =>
    `${p.share}% من ضرر ${p.attacks} التي تصيبه يرتد إلى المهاجم${p.kind}، حتى ${p.max}`,
  eachAttackItLandsHasAChance: (p) =>
    `لكل هجوم يصيب به فرصة ${p.chance}% أن يُلحق الضرر به هو بدلًا من ذلك، حتى ${p.max}`,
  theNextDamageOrLifeStealHeals: (p) =>
    `الضرر أو سرقة الصحة التالية تشفي بدلًا من ذلك بالمقدار نفسه، حتى ${p.reversesNextDamage}`,
  theNextDamageIsNegatedAndIts: (p) =>
    `يُلغى الضرر التالي، ويتلقى مصدره المقدار نفسه بدلًا من ذلك، حتى ${p.cap}`,
  meleeAttacksNeitherHitNorFailTo: (p) =>
    `الهجمات الالتحامية لا تصيب ولا تخطئ، بل يُلحق كل منها ${p.damage} ضرر بدلًا من ذلك`,
  allDamageHealsForThatMuchInstead: (p) =>
    `كل ضرر يشفي بالمقدار نفسه بدلًا من ذلك، حتى ${p.cap} لكل ضربة`,
  theNextDamageOrLifeStealThat: (p) =>
    `يُلغى الضرر أو سرقة الصحة التالية التي كانت ستقتل${p.selfOnly ? "ك" : "ه"}`,
  whenOneAllySIsSpentIt: () => "عندما يُستنفد لدى حليف واحد، ينتهي لدى الجميع",
  gainMoreStrikeStrikesOfAdrenalinePer: (p) =>
    `يكسب ${counted(p.extraStrikesPerHit, STRIKES)} إضافية لكل ضربة`,
  skillsRechargeFaster: (p) => `يُعاد شحن المهارات أسرع بنسبة ${p.skillRechargeFaster}%`,
  skillsCostMoreLessEnergy: (p) =>
    `تكلف المهارات طاقة ${p.change2 > 0 ? "أكثر" : "أقل"} بنسبة ${p.change}%`,
  spellsAndBindingRitualsRechargeFaster: (p) =>
    `يُعاد شحن التعاويذ وطقوس الربط أسرع بنسبة ${p.faster}%`,
  spellsRechargeFaster: (p) => `يُعاد شحن التعاويذ أسرع بنسبة ${p.spellRechargeFaster}%`,
  bindingRitualsRechargeFaster: (p) => `يُعاد شحن طقوس الربط أسرع بنسبة ${p.faster}%`,
  enchantmentsRechargeFaster: (p) => `يُعاد شحن طلاسم ${p.name} أسرع بنسبة ${p.faster}%`,
  hexTheTargetSYour: (p) => (p.category === "hex" ? `لدى الهدف:${WHOSE_MARK}` : `كل${WHOSE_MARK}`),
  skillsHaveArmorPenetration: (p) => `لمهارات ${p.name} ${p.pierce}% اختراق للدرع`,
  yourTheBearerSSkillsCannotBe: (p) => `لا يمكن مقاطعة ${p.selfOnly ? "مهاراتك" : "مهارات الحامل"}`,
  theNextTimeYouWouldBeInterrupted: () => "في المرة التالية التي كنت ستُقاطَع فيها، لا يحدث ذلك",
  youCannotBeInterruptedEachTimeYou: (p) =>
    `لا يمكن مقاطعتك؛ كلما كان ذلك سيحدث تفقد ${p.amount} طاقة، وإلا ينتهي هذا`,
  youCannotBeInterruptedEachTimeYou2: (p) =>
    `لا يمكن مقاطعتك؛ كلما كان ذلك سيحدث تفقد طلسم ${p.profession} واحدًا، وإلا ينتهي هذا`,
  conditionsOnExpireFaster: (p) => `العلل ${prep("على", p.bearer)} تنقضي أسرع بنسبة ${p.faster}`,
  hexesOnExpireFaster: (p) => `اللعنات ${prep("على", p.bearer)} تنقضي أسرع بنسبة ${p.faster}%`,
  theNextHexOnLastsLonger: (p) =>
    `اللعنة التالية${p.of.trim() === "" ? "" : ` من ${p.of}`} ${prep("على", p.bearer)} تدوم أطول بنسبة ${p.longer}`,
  hexesCastOnTakeAsLongTo: (p) => `يستغرق إلقاء اللعنات ${prep("على", p.bearer)} ${p.times}× الوقت`,
  otherAlliesSpellsOnTakeAsLong: (p) =>
    `يستغرق إلقاء تعاويذ الحلفاء الآخرين ${prep("على", p.bearer)} ${p.times}× الوقت`,
  yourSpellsOnTakeAsLongTo: (p) =>
    `يستغرق إلقاء تعاويذك ${prep("على", p.bearer)} ${p.times}× الوقت`,
  enchantmentsCastOnCostLessEnergyMinimum: (p) =>
    `الطلاسم المُلقاة ${prep("على", p.bearer)} تكلف ${p.less} طاقة أقل، و1 على الأقل`,
  hitsWithAnAttack: () => "يصيب بهجوم",
  failsToHit: () => "يخفق في الإصابة",
  hitsWithAnAttackSkill: () => "يصيب بمهارة هجوم",
  skillEffectEndsIfYouUseA: (p) =>
    p.selfOnly || p.category === "skill-effect"
      ? "ينتهي إذا استخدمت مهارة"
      : "ينتهي إذا استخدم الحامل مهارة",
  endsIfYouUseAnAdrenalSkill: () => "ينتهي إذا استخدمت مهارة أدرينالين",
  endsIfYouUseANonAdrenal: () => "ينتهي إذا استخدمت مهارة بلا أدرينالين",
  endsIfYouUseANonSkill: (p) => `ينتهي إذا استخدمت مهارة ليست ${p.kind}`,
  endsIfYouUseAnAttackSkill: () => "ينتهي إذا استخدمت مهارة هجوم",
  endsIfYouUseASkillOn: () => "ينتهي إذا استخدمت عليه مهارة",
  endsIfYouUseASkillThat: (p) => `ينتهي إذا استخدمت مهارة ليست ${p.NEXT_SKILL_KIND}`,
  hexHexedEnchanted: (p) => (p.category === "hex" ? "ملعونًا" : "تحت طلسم"),
  becomesOr: (p) => `يصبح ${p.gained}`,
  theBearerIsDestroyedWhenItExpires: () => "يُدمَّر الحامل عند انقضائه",
  theMinionsYouItTookBecomeMasterless: (p) =>
    `الأتباع الذين ${p.selfOnly ? "استوليت عليهم" : "استولى عليهم"} يصبحون بلا سيد عند انتهائه`,
  whenTheBearerDiesRisesWhereIt: (p) =>
    p.masterless === true
      ? `عندما يموت الحامل، ينهض ${p.stands} بلا سيد حيث سقط`
      : `عندما يموت، ينهض ${p.stands} مكانه`,
  composedKindBoundWhenOn: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.on],
  endsIfItEndsIfYou: (p) => (p.onFoe ? `ينتهي إذا ${p.when}` : `ينتهي إذا ${secondPerson(p.when)}`),
  all: (p) => (p.once && p.against === "all" ? blockAnswer(p.text) : p.text),
  whileHoldingAnItem: (p) =>
    p.onlyWhileHoldingItem && !p.holdingSaid ? `${p.stats}، عند حمل غرض` : p.stats,
  composedIndexText: (p) => ordered(p.text),
  listSentence: () => ". ",
  physicalAttacks: (p) =>
    p.weapon !== undefined
      ? weaponAttacks(p.weapon)
      : p.physicalOnly
        ? "الهجمات المادية"
        : "الهجمات",
  attackSkillsPhysicalAttacks: (p) => (p.attackSkillsOnly ? attackSkills(p.weapon) : p.value),
  foesYourHitGetFor: (p) =>
    `الأعداء الذين تصيبهم ${p.attacks} لديك يُصابون بـ${p.statusName} لمدة ${p.durationSeconds}`,
  foesYourHitTake: (p) => `الأعداء الذين تصيبهم ${p.attacks} لديك يتلقون ${p.riderDamage}`,
  foesYourHitLose: (p) =>
    `الأعداء الذين تصيبهم ${p.attacks} لديك يفقدون ${p.count} ${categoryNoun(p.count2, p.category)}`,
  andSoDoFoesAdjacentToThem: (p) => `${p.pop}، وكذلك الأعداء الملاصقون لهم`,
  stealUpToHealth: (p) => `${p.attacks} تسرق حتى ${p.amount} صحة`,
  yourPetSAttacksHealYouFor: (p) => `هجمات رفيقك تشفيك بمقدار ${p.amount}`,
  yourInterruptFoesTheyHit: (p) => `${p.attacks} لديك تقاطع الأعداء الذين تصيبهم`,
  your: (p) => `${p.attacks} لديك: ${p.text}`,
  attackSkillsPhysicalAttacks2: (p) =>
    p.attackSkillsOnly
      ? attackSkills(p.weapon)
      : p.weapon === undefined
        ? "الهجمات المادية"
        : weaponAttacks(p.weapon),
  foesThatBlockYourGetFor: (p) =>
    `الأعداء الذين يصدّون ${p.attacks} لديك يُصابون بـ${p.statusName} لمدة ${p.durationSeconds}`,
  foesThatBlockYour: (p) => `الأعداء الذين يصدّون ${p.attacks} لديك: ${p.text}`,
  damage: (p) => `${p.amount} ${damageNoun(p.type)}`,
  physical: () => "مادي",
  elemental: () => "عنصري",
  armor2: () => "درع",
  listSpace: () => " ",
  listColon: () => ": ",
  fullStop: () => ".",
  againstProjectileAttacks: (p) =>
    p.projectile ? `${kindedArmor(p.text)} ضد هجمات المقذوفات` : kindedArmor(p.text),
  thatAllyIsHealedFor: (p) => `يُشفى ذلك الحليف بمقدار ${p.amount}`,
  youLoseItsCasterLoses: (p) => (p.bearerIsCaster ? "تفقد" : "يفقد ملقيه"),
  energy2: (p) => `${p.who} ${p.amount} طاقة`,
  orSpell: (p) => `تعويذة ${p.value}`,
  wheneverYouCastItCastsAnA: (p) =>
    `كلما ${p.bearerIsCaster ? "ألقيت" : "ألقى"} ${p.spell} على حليف: ${p.value}`,
  composedKindBoundWhenEvent: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.event],
  youOrItOr: (p) => (p.bearerIsCaster ? p.phrases : p.phrases2),
  whenItOrOrAtOnce: (p) => (p.length === 0 ? p.death : `عندما ${p.others}، أو فورًا ${p.death}`),
  whenItOr: (p) => `عندما ${p.on}`,
  composedBearerIsCaster: (p) => (p.bearerIsCaster ? YOUR_NEXT_SKILL : NEXT_SKILL),
  theNextTime: (p) => `في المرة التالية التي ${p.doer}`,
  composedEventWhenOf: (p) =>
    p.event === "bearer-hits"
      ? "تصيب"
      : p.event === "bearer-fails-to-hit"
        ? "تخفق في الإصابة"
        : p.whenOf,
  wheneverYourArrowsOr: (p) => `كلما ${p.on} أسهمك`,
  wheneverOnACreatureWithLessHealth: (p) =>
    `كلما ${p.doer}${p.victimHasLessHealth === undefined ? "" : " مخلوقًا أقل منه صحة"}`,
  and2: () => " و",
  andAnd: (p) => (p.when === undefined ? p.each : `${p.when}: ${p.each}`),
  youItAnd: (p) => `${p.when}: ${p.bearerIsCaster ? "أنت" : "هو"} و${p.answer}`,
  youAndAllPartyMembersAreHealed: (p) =>
    `${DROPPED}: تُشفى أنت وجميع أعضاء الفرقة بمقدار ${p.healed}`,
  composedWhat: (p) => `${DROPPED}: ${p.what}`,
  meleeHitsWithAMeleeAttackHits: (p) =>
    p.weapon === "melee" ? "يصيب بهجوم التحامي" : `يصيب ${prep("ب", NEEDED_WEAPON[p.weapon])}`,
  meleeIsHitByAFoeS: (p) =>
    p.weapon === "melee"
      ? "يُصاب بهجوم التحامي من عدو"
      : `يُصاب بهجوم عدو ${prep("ب", NEEDED_WEAPON[p.weapon])}`,
  with3: (p) => `${TRIGGER_WHEN[p.event]} ${prep("ب", NEEDED_WEAPON[p.weapon])}`,
  youGainEnergy: (p) => `تكسب ${p.amount} طاقة`,
  allYourSkillsAreRecharged: () => "يُعاد شحن كل مهاراتك",
  yourPartyIsHealedFor: (p) => `تُشفى فرقتك بمقدار ${p.amount}`,
  takeDamage: (p) => `يتلقى ${p.upTo} ${p.amount} ${damageNoun(p.type)}`,
  areHealedFor: (p) => `يُشفى ${p.upTo} بمقدار ${p.amount}`,
  composedUpToText: (p) => `${p.upTo}: ${p.text}`,
  ifTargetFoeDiesWhileHexedWith: (p) =>
    p.bearerIsFoe ? "إذا مات العدو المستهدف وهو تحت هذه اللعنة" : "إذا مات حليف وهو تحت هذا الطلسم",
  and3: (p) => `${p.who}: ${p.flatMap}`,
  hasASpellInterrupted: () => "تُقاطَع له تعويذة",
  isStruckForDamageWhileUsingA: (p) =>
    `يتلقى ${damageAccusative(p.damageType)} أثناء استخدام مهارة`,
  takesDamageFromAFoe: (p) => `يتلقى ${damageAccusative(p.damageType)} من عدو`,
  takesMoreThanDamageFromAFoe: (p) => `يتلقى أكثر من ${p.minDamage} ضرر من عدو`,
  hasItsHealthDroppedBelowByDamage: (p) => `تهبط صحته تحت ${p.healthBelow}% بسبب الضرر`,
  isMoreThanFromYou: (p) => `يبتعد عنك أكثر من ${p.apartBeyond}`,
  hitsWithAAttack: (p) => `يصيب ${prep("ب", CHAIN_ATTACK[p.chainRole])}`,
  isHitByAnAttackAAttack: (p) =>
    `يُصاب ${prep("ب", p.role === undefined ? "هجوم" : CHAIN_ATTACK[p.role])} من ملقيه`,
  blocksAAttack: (p) =>
    `يصدّ ${p.blocked === "melee" ? "هجومًا التحاميًا" : p.blocked === "projectile" ? "هجومًا بمقذوف" : "هجومًا"}`,
  losesAEnchantment: (p) => `يفقد طلسم ${p.name}`,
  hex2: (p) =>
    p.scopeAdjective.trim() === "" ? "لعنة" : `لعنة ${scopeWord(p.scopeAdjective.trim())}`,
  appliesAnAToAFoe: (p) => `يلقي ${p.words} على عدو`,
  spell: (p) => (p.type === undefined ? "تعويذة" : typeName(p.type)),
  onAllyAnAllyAFoe: (p) => ` على ${p.targets === "ally" ? "حليف" : "عدو"}`,
  castsAnA: (p) => `يلقي ${skillPhrase(p.words)}${p.on}`,
  non: (p) => `${NON}${TYPE_FIRST[p.notType]}${NON}`,
  elite: () => "نخبوية",
  adrenal: () => "أدرينالين",
  skill: () => "مهارة",
  isTargetedByYour: (p) => `يصبح هدفًا لـ${skillPhrase(p.words)} من مهاراتك`,
  on: (p) => (p.targets === undefined ? "" : ` على ${TARGETS_WORDS[p.targets]}`),
  usesAnA: (p) => `يستخدم ${skillPhrase(p.words)}${p.on}`,
  health2: (p) => `${p.amount} صحة`,
  energy3: (p) => `${p.amount} طاقة`,
  takeDamage2: (p) => `يتلقون ${p.amount} ${damageNoun(p.type)}`,
  loseAllAllS: (p) =>
    `يفقدون ${p.value} ${p.count === 1 ? CATEGORY[p.category].one : CATEGORY[p.category].many}`,
  all2: (p) => `جميع ${p.side}`,
  upTo: (p) => `حتى ${p.maxTargets} من ${p.side}`,
  withinOfThatCreature: (p) =>
    AREA_AROUND_CREATED.get(p.radius) ?? `ضمن ${p.radius2} من ذلك المخلوق`,
  gain: (p) => `يكسبون ${p.answer}`,
  youGain: (p) => `${p.when}: ${p.gains ? `تكسب ${p.answers}` : p.answers}`,
  onIt: () => "عليه",
  damageOnIt: (p) => `${p.value}${p.amount} ${damageNoun(p.type)} ${p.perCount}`,
  composedWhenWhat: (p) => `${p.when}: ${p.what}`,
  itsAdjacentAllies: () => "حلفاؤه الملاصقون له",
  itsAlliesWithin: (p) => `حلفاؤه ${p.area ?? `ضمن ${p.radius}`}`,
  itsAdjacentAlliesItsAlliesWithin: (p) => (!p.bearerIsFoe ? `${p.foesWithin}${p.only}` : p.value),
  bearerBlocksMeleeMeleeProjectile: (p) =>
    p.on === "bearer-blocks-melee" ? "التحاميًا" : "بمقذوف",
  whenYouBlockYouAndAlliesAre: (p) => `عندما تصدّ، تُشفى أنت والحلفاء ${p.area} بمقدار ${p.amount}`,
  eachBlockCostsYouEnergyOrThis: (p) => `كل صدّ يكلفك ${p.amount} طاقة، وإلا ينتهي هذا`,
  youGainEnergyForEachSuccessfulAttack: (p) =>
    `تكسب ${p.amount} طاقة لكل هجوم ${p.kind === "التحاميًا" ? "التحامي" : "بمقذوف"} تصدّه`,
  wheneverYouBlockAAttackThisWay: (p) =>
    `كلما صددت بهذه الطريقة هجومًا ${p.kind}، يتلقى المهاجم ${p.amount} ${damageNoun(p.type)}`,
  withinOfYouFoes: (p) => `الأعداء ${withinOfYou(p.radius, p.radius2)}`,
  ifYouBlockAAttackSufferFrom: (p) =>
    `إذا صددت هجومًا ${p.kind}، يُصاب ${p.foes} بـ${p.statusName} لمدة ${inSeconds(p.resolveMagnitudeAtRanks)}`,
  ifYouBlockAAttack: (p) => `إذا صددت هجومًا ${p.kind}، على ${p.foes}: ${p.text}`,
  stealsHealthFromThatFoe: (p) => `يسرق ${p.amount} صحة من ذلك العدو`,
  loses: (p) => `يفقد ${p.count} ${categoryNoun(p.count2, p.category)}`,
  itTakesDamage: (p) => `يتلقى ${p.amount} ${damageNoun(p.type)}`,
  takeDamage3: (p) => `يتلقى ${p.splashed} ${p.amount} ${damageNoun(p.type)}`,
  thatAttackIsInterruptedAndAnd: (p) => `${p.when}، يُقاطَع ذلك الهجوم، و${p.hurt}`,
  itIsInterruptedAndYouLoseEnergy: (p) =>
    `${p.when}، يُقاطَع، وتفقد ${p.amount} طاقة، وإلا ينتهي هذا`,
  ofThatSkillSBaseEnergyCost: (p) => `${p.share} الكلفة الأساسية لتلك المهارة من الطاقة`,
  energy4: (p) => `${p.amount} طاقة`,
  youAreHealedAreHealedIsHealed: (p) => (p.bearerIsCaster && p.length === 0 ? "تُشفى" : "يُشفى"),
  forOfThatSkillSEnergyCost: (p) => `${p.healed} بمقدار ${p.share} كلفة تلك المهارة من الطاقة`,
  forWord: (p) => `${p.healed} بمقدار ${p.amount}`,
  plus: () => " بالإضافة إلى ",
  youGainGainsPlus: (p) => `${p.bearerIsCaster ? "تكسب" : "يكسب"} ${p.gains}`,
  theNearestOf: (p) => `أقرب ${p.splashed}`,
  upTo2: (p) => `حتى ${p.maxTargets} من ${p.splashed}`,
  itAndLoseEnergy: (p) => `يفقد هو و${p.others} ${p.amount} طاقة`,
  bearerFoesFoesOtherFoes: (p) => (p.to === "bearer-foes" ? "الأعداء" : "الأعداء الآخرون"),
  inTheAreaSufferItToo: (p) => `${p.who} في المنطقة يُصابون به أيضًا`,
  ifASpellItThatSkill: (p) => (p.spellsOnly ? "إذا كانت تعويذة، تحتل" : "تحتل تلك المهارة"),
  takesThisSkillSSlotForSeconds: (p) => `${p.which} مكان هذه المهارة لمدة ${inSeconds(p.seconds)}`,
  youEnterTheSameStance: () => "تدخل الوضعية نفسها",
  youLoseEnergyOrThisEnds: (p) => `تفقد ${p.amount} طاقة، وإلا ينتهي هذا`,
  thatAttackIsInterrupted: (p) => `${p.when}، يُقاطَع ذلك الهجوم`,
  takes: (p) => `يتلقى ${p.dealt} ${p.when}`,
  bearerFatalDamageNegatedAnd: (p) => (p.on === "bearer-fatal-damage-negated" ? "و" : `${p.when}،`),
  theFoeWhoDealtItTakesDamage: (p) =>
    p.then === "و"
      ? `ويتلقى العدو الذي ألحقه ${p.amount} ${damageNoun(p.type)}`
      : `${p.then} يتلقى العدو الذي ألحقه ${p.amount} ${damageNoun(p.type)}`,
  thatAttackerIsHealedFor: (p) => `${p.when}، يُشفى ذلك المهاجم بمقدار ${p.amount}`,
  bearerGainsEnchantmentEnchantmentHexOrEnchantment: (p) =>
    p.on === "bearer-gains-enchantment" ? "ذلك الطلسم" : "تلك اللعنة أو ذلك الطلسم",
  theCasterOfThatTakesDamage: (p) =>
    `${p.when}، يتلقى ملقي ${p.gained} ${p.amount} ${damageNoun(p.type)}`,
  theHealerTakesDamage: (p) => `${p.when}، يتلقى المعالج ${p.amount} ${damageNoun(p.type)}`,
  ofThatTarget: (p) => `${aroundTail(p.upTo, "ذلك الهدف")} ${p.what}${p.paid}`,
  healsItsCasterFor: (p) => `يشفي ملقيه بمقدار ${p.amount} ${p.when}`,
  itsCasterGainsEnergy: (p) => `يكسب ملقيه ${p.amount} طاقة ${p.when}`,
  theNextSkillYouUseItUses: (p) =>
    `المهارة التالية التي ${p.bearerIsCaster ? "تستخدمها" : "يستخدمها"} تستغرق ${inSeconds(p.seconds)} إضافية لإعادة الشحن`,
  itsCasterStealsHealth: (p) => `يسرق ملقيه ${p.amount} صحة ${p.when}`,
  theNearestOfTakes: (p) => `يتلقى أقرب ${p.allies}`,
  take: (p) => `يتلقى ${p.allies}`,
  upToTake: (p) => `يتلقى حتى ${p.maxTargets} من ${p.allies}`,
  composedAlliesText: (p) => `${p.allies}: ${p.text}`,
  onAFoe: (p) => `${p.when} على عدو`,
  adjacentToYou: () => "بجوارك مباشرة",
  withinAroundYou: (p) => aroundYou(p.area ?? `ضمن ${p.radius}`),
  otherAdjacentToYouWithinAroundYou: (p) =>
    `${p.includesCentre === true ? SPLASH_SIDE[p.hits] : others(SPLASH_SIDE[p.hits])} ${p.value}`,
  takeDamage4: (p) => `${p.yours}، يتلقى ${p.reached} ${p.amount} ${damageNoun(p.type)}`,
  composedYoursReachedText: (p) => `${p.yours}، ${p.reached}: ${p.text}`,
  composedBearerIsCasterSaid: (p) =>
    p.bearerIsCaster ? yourCondition(p.said) : itCondition(p.said),
  composedWhenConditionText: (p) => `${p.when}، ${p.condition}: ${p.text}`,
  bearer: (p) => (p.target === "bearer" ? p.bearer : p.text),
  nextAttackSkill: (p) => `مهارة الهجوم التالية: ${p.statusName} ${p.durationSeconds}`,
  nextAttackSkill2: (p) => `مهارة الهجوم التالية: ${p.text}`,
  skillTargetAroundItsTarget: (p) => (p.at === "skill-target" ? " (حول هدفها)" : ""),
  withYourNext: (p) => `مع أول ${p.next} لك${p.around}: ${p.text}`,
  costsCostEnergy: (p) => `تكلف ${p.energyBase} طاقة`,
  costsCostLessEnergy: (p) => `تكلف طاقة أقل بنسبة ${p.energyPercentOff}`,
  costsCostLessEnergyMinimum: (p) =>
    `تكلف ${p.energyDiscount} طاقة أقل (${p.energyFloor} على الأقل)`,
  costsCostMoreEnergy: (p) => `تكلف ${p.energySurcharge} طاقة إضافية`,
  castsCastInstantly: () => "تُلقى فورًا",
  castsCastFaster: (p) => `تُلقى أسرع بنسبة ${p.activationMultiplier}`,
  takesTakeAsLongToCast: (p) => `يستغرق إلقاؤها ${p.activationMultiplier}× الوقت`,
  castsCastFaster2: (p) => `تُلقى أسرع بمقدار ${p.activationSecondsLess}`,
  rechargesRechargeFaster: (p) => `يُعاد شحنها أسرع بنسبة ${p.rechargeFaster}`,
  rechargesRechargeSlower: (p) => `يُعاد شحنها أبطأ بنسبة ${p.rechargeSlower}`,
  lastsLastLongerShorter: (p) =>
    `تدوم ${p.durationMultiplier2 > 1 ? "أطول" : "أقل"} بنسبة ${p.durationMultiplier}`,
  healsHealLessMoreNotTheDivine: (p) =>
    `تشفي ${p.healMultiplier < 1 ? "أقل" : "أكثر"} بنسبة ${p.value}${p.sparesDivineFavor ? "، دون مكافأة الرضا الإلهي" : ""}`,
  isAreNotEasilyInterrupted: () => "لا تُقاطَع بسهولة",
  overcastYouBy: (p) => `تسبب لك ${p.overcastPerUse} إرهاق`,
  andAttack: (p) =>
    p.chainRoles
      .replace(/\boff-hand\b/g, CHAIN_ATTACK["off-hand"])
      .replace(/\bdual\b/g, CHAIN_ATTACK.dual)
      .replace(/\blead\b/g, CHAIN_ATTACK.lead),
  attackSkillSkill: (p) =>
    p.weapon !== undefined
      ? `مهارة هجوم ${WEAPON_WORD[p.weapon]}`
      : p.type === undefined
        ? "مهارة"
        : spaced(p.type),
  hexHexesS: (p) => `${NOUN_MARK}${p.one ? p.kind : pluralNoun(p.kind)}${NOUN_MARK}`,
  thatTargetsAFoeThatTargetA: () => "ضد عدو",
  thatTargetsYouThatTargetYou: () => "على نفسك",
  halfRanged: () => "ذات نصف المدى",
  notFlashEnchantments: (p) => (p.notFlash ? " (عدا الطلاسم الخاطفة)" : ""),
  whileHoldingAnItem2: (p) => (p.whileHoldingItem ? "عند حمل غرض: " : ""),
  nextNext: (p) => {
    const whose = p.whose.replace(WHOSE_MARK, "").replace(/كل$/, "");
    return `${whose}${whose === "" ? "" : " "}أول${p.one ? "" : ` ${p.uses}`}${WHOSE_MARK}`;
  },
  cannotBeInterrupted: () => "لا يمكن مقاطعتها",
  cannotBeBlocked: () => "لا يمكن صدّها",
  costsLessEnergy: (p) => `تكلف ${p.energyDiscount} طاقة أقل`,
  castsInstantly: () => "تُلقى فورًا",
  rechargesInstantly: () => "يُعاد شحنها فورًا",
  s2: (p) => `${p.value} ث`,
  takesSLongerToRecharge: (p) => `تستغرق ${p.extraRechargeSeconds} إضافية لإعادة الشحن`,
  yourNextAnd: (p) => `أول ${p.NEXT_SKILL_KIND} لك ${p.does}`,
  youLoseAllEnergyAsItIs: () => "تفقد كل طاقتك عند إلقائها",
  youGainOfItsEnergyCost: (p) => `تكسب ${p.energyGainOfCost} من كلفتها من الطاقة`,
  itRechargesFaster: (p) => `يُعاد شحنها أسرع بنسبة ${p.fraction}%`,
  rechargesInstantly2: (p) => `يُعاد شحن ${p.name} فورًا`,
  forYourNextSkill: () => "لأول مهارة لك",
  ifItIsAAnd: (p) => `إذا كانت ${p.kind}: ${p.does}`,
  suffer: (p) => `يُصابون بـ${p.sufferedWhat}`,
  forWord2: (p) => `${p.statusName} لمدة ${p.durationSeconds} (${p.status})`,
  a: (p) => `${CATEGORY[p.category].one} ${p.owners}`,
  ifItInterruptsASkill: () => "إذا قاطعت مهارة",
  ifThatActionWasASpell: () => "إذا كان ذلك الفعل تعويذة",
  ifThatActionWasAnAttack: () => "إذا كان ذلك الفعل هجومًا",
  ifItKillsTheTarget: () => "إذا قتلت الهدف",
  ifItResurrects: () => "إذا أحيت أحدًا",
  ifASpiritDiedInThisWay: () => "إذا ماتت روح بهذه الطريقة",
  ifWasRemoved: (p) =>
    `إذا ${CATEGORY[p.category].female ? "أُزيلت" : "أُزيل"} ${aCategory(p.category)}`,
  ifItRemoves: (p) => `إذا أزالت ${aCategory(p.category)}`,
  ifTargetIsBelowHealth: (p) => `إذا كانت صحة الهدف دون ${p.fraction}%`,
  ifTargetIsAboveHealth: (p) => `إذا كانت صحة الهدف فوق ${p.fraction}%`,
  ifYouHaveLessThanHealth: (p) => `إذا كانت صحتك أقل من ${p.fraction}%`,
  ifYouHaveLessHealthThanYour: () => "إذا كانت صحتك أقل من صحة رفيقك",
  ifYourPetHasLessHealthThan: () => "إذا كانت صحة رفيقك أقل من صحتك",
  ifItFollowsOffHandAnOff: (p) => `إذا تلت ${CHAIN_ATTACK_OBJECT[p.role]}`,
  ifTargetHas: (p) => `إذا كان لدى الهدف ${p.filteredCategory}`,
  ifTargetHasOr: (p) => `إذا كان لدى الهدف ${p.categories}`,
  ifYouHave: (p) => `إذا كان لديك ${aCategory(p.category)}`,
  ifYouHaveA: (p) => `إذا كان لديك ${CATEGORY[p.category].one} ${p.name}`,
  other: (p) => (p.excluding === undefined ? "" : "أخرى"),
  ifYouHaveNo: (p) =>
    `إذا لم يكن لديك ${p.other === "" ? aCategory(p.category) : `${CATEGORY[p.category].many} أخرى`}`,
  ifYouHaveNo2: (p) =>
    `إذا لم يكن لديك ${p.other === "" ? `${CATEGORY[p.category].one} ${p.name}` : `${CATEGORY[p.category].many} ${p.name} أخرى`}`,
  ifTargetIsCastingASpellOr: (p) =>
    p.orChant === true ? "إذا كان الهدف يلقي تعويذة أو يرتل ترتيلة" : "إذا كان الهدف يلقي تعويذة",
  ifTargetIsUsingASkill: () => "إذا كان الهدف يستخدم مهارة",
  ifTargetHasNoOtherHex: (p) =>
    `إذا لم يكن لدى الهدف لعنات${p.name.trim() === "" ? "" : ` ${p.name}`} أخرى`,
  ifTargetIsNotAdjacentToAny: () => "إذا لم يكن الهدف ملاصقًا لأي حليف",
  ifTargetIsNotNearAnyAllies: () => "إذا لم يكن الهدف قريبًا من أي حليف",
  ifTargetHasNoAlliesWithin: (p) => `إذا لم يكن لدى الهدف حلفاء ضمن ${p.radius}`,
  ifTargetIsNearAnyOfYour: () => "إذا كان الهدف قريبًا من أحد حلفائك",
  ifAnyOfYourAlliesIsWithin: (p) => `إذا كان أحد حلفائك ضمن ${p.radius} من الهدف`,
  ifTargetIsWithinEarshot: () => "إذا كان الهدف على مدى السمع",
  ifTargetIsWithinOfYou: (p) => `إذا كان الهدف ضمن ${p.radius} منك`,
  ifTargetIsNotMoving: () => "إذا لم يكن الهدف يتحرك",
  ifTargetIsKnockedDown: () => "إذا كان الهدف مطروحًا أرضًا",
  ifTargetIsMoving: () => "إذا كان الهدف يتحرك",
  ifTargetIsAFoe: () => "إذا كان الهدف عدوًا",
  ifTargetIsMovingFasterThanNormal: () => "إذا كان الهدف يتحرك أسرع من المعتاد",
  ifAnyFoeIsKnockedDownIf: (p) =>
    p.knockedDown === true
      ? `إذا كان أي عدو ${p.where} مطروحًا أرضًا`
      : `إذا كان أي عدو ${p.where}`,
  ifYouHitOrMoreFoes: (p) => `إذا أصبت ${counted(p.atLeast, FOES)} أو أكثر`,
  ifNumberOrMore: (p) => `إذا كان عدد ${countPhrase(p.countAll)} ${p.atLeast} أو أكثر`,
  ifAreNoMoreThan: (p) =>
    `إذا كان عدد ${countPhrase(p.countAll)} لا يزيد على عدد ${countPhrase(p.countAll2)}`,
  ifTargetHas2: (p) => `إذا كان الهدف مصابًا بـ${p.statusName}`,
  ifTargetDoesNotHave: (p) => `إذا لم يكن الهدف مصابًا بـ${p.statusName}`,
  ifYouHaveMoreEnergyThanTarget: () => "إذا كانت طاقتك أكثر من طاقة الهدف",
  ifYouHaveLessThanEnergy: (p) => `إذا كان لديك أقل من ${p.amount} طاقة`,
  ifYouAreOvercast: () => "إذا كنت مرهقًا",
  ifYouWield: (p) => `إذا كنت مسلحًا ${prep("ب", NEEDED_WEAPON[p.weapon])}`,
  ifYouHoldAShield: () => "إذا كنت تحمل درعًا واقيًا",
  ifYouAreHoldingAnItem: () => "إذا كنت تحمل غرضًا",
  ifTargetHasLessHealthThanYou: () => "إذا كانت صحة الهدف أقل من صحتك",
  ifTargetHasMoreHealthThanYou: () => "إذا كانت صحة الهدف أكثر من صحتك",
  ifTargetIsAttacking: () => "إذا كان الهدف يهاجم",
  ifTargetIsNotAttacking: () => "إذا لم يكن الهدف يهاجم",
  ifTargetIsCastingASpellOr2: () => "إذا كان الهدف يلقي تعويذة أو يهاجم",
  ifTargetIsASummonedCreature: () => "إذا كان الهدف مخلوقًا مستدعى",
  ifNoSpiritIsWithinOfYou: (p) => `إذا لم تكن هناك روح ${withinOfYou(p.radius, p.radius2)}`,
  ifASpiritIsWithinOfYou: (p) => `إذا كانت هناك روح ${withinOfYou(p.radius, p.radius2)}`,
  ifYouControlOrFewerS: (p) =>
    `إذا كنت تتحكم في ${p.count} ${p.creature === "spirit" ? "أرواح" : p.creature === "minion" ? "أتباع" : pluralNoun(spaced(p.creature))} أو أقل`,
  ifASpiritOrACorpseIs: (p) => `إذا كانت هناك روح أو جثة ${withinOfYou(p.radius, p.radius2)}`,
  ifAnAllyIsDeadWithin: (p) => `إذا كان هناك حليف ميت ${within(p.radius, p.radius2)}`,
  ifTargetIsNearACorpseOr: () => "إذا كان الهدف قريبًا من جثة أو كان رفيقه ميتًا",
  ifTargetIsWithinOfACorpse: (p) => `إذا كان الهدف ضمن ${p.radius} من جثة أو كان رفيقه ميتًا`,
  composedType: (p) => (p.type === undefined ? "" : typeWord(p.type)),
  healthForEachAllyMax: (p) => `، +${p.amount} صحة لكل حليف ${p.area} (${p.max} كحد أقصى)`,
  allPartyMembers: () => "جميع أعضاء الفرقة",
  allItsPartyMembers: () => "جميع أعضاء فرقته",
  allAlliedMinions: () => "جميع الأتباع الحلفاء",
  yourOtherMinions: () => "أتباعك الآخرون",
  within2: (p) => `${p.Who} ${p.area ?? `ضمن ${p.radius}`}`,
  adjacent: (p) => `${p.who} في الجوار الملاصق`,
  nearby: (p) => `${p.who} في الجوار`,
  within3: (p) => (p.area === undefined ? `${p.Who} ضمن ${p.radius}` : `${p.Who} ${p.area}`),
  loseThatSame: (p) => `يفقدون ${theSame(p.category)}`,
  loseAllAll: (p) => `يفقدون جميع ${definite(CATEGORY[p.category].many)}`,
  onThem: () => "عليهم",
  loseOneForEachOnThem: (p) => `يفقدون ${oneOf(p.category)} عن كل ${p.countEach}`,
  lose: (p) =>
    p.count === "all"
      ? `يفقدون جميع ${definite(CATEGORY[p.category].many)}`
      : `يفقدون ${p.count} ${categoryNoun(p.count2, p.category)}`,
  enchantmentAnA: () => "",
  with4: (p) => (p.onlyBearing === undefined ? "" : ` ممن لديه ${aCategory(p.onlyBearing)}`),
  usingSkills: (p) =>
    p.onlyUsing === undefined ? "" : ` ممن يستخدم ${definite(pluralNoun(typeName(p.onlyUsing)))}`,
  dead: (p) => (p.dead === true ? `${p.living} الموتى` : p.living),
  targetAndCasterAroundYouCasterAround: (p) =>
    `${p.includesCentre === true ? `الهدف و${p.reached}` : p.reached}${p.around === "caster" ? " حولك" : ""}${p.alsoAround === "caster" ? " حول الهدف وحولك" : ""}${p.bearing}${p.using}${p.onlyIf}`,
  upTo3: (p) => `حتى ${p.maxTargets} من ${p.who}`,
  inItsRange: () => "ضمن نطاقها",
  inTheArea: () => "في المنطقة",
  foes: () => "الأعداء",
  allEveryoneYouAndAlliesAllies: (p) =>
    p.affects === "all" ? "الجميع" : p.includesCaster ? "أنت والحلفاء" : "الحلفاء",
  enemiesFoesAllEveryoneYouAndAllies: (p) => `${p.value} ${within(p.radius, p.radius2)}`,
  whenSprung: () => "عند انطلاقه",
  after: (p) => `بعد ${seconds(p.delaySeconds)}`,
  everyFor: (p) => `كل ${seconds(p.everySeconds)} لمدة ${seconds(p.count)}`,
  whenItEnds: (p) => `عند انتهائه، على ${p.whom}: `,
  springsByItselfAsItsTimeRuns: () => "ينطلق من تلقاء نفسه عند نفاد وقته",
  composedWhoText: (p) => `${p.who}: ${p.text}`,
  composedEndingText: (p) => `${p.ending}${p.text}`,
  composedConditionText: (p) => `${p.condition}: ${p.text}`,
  itsAttacksDealDamage: (p) => `تُلحق هجماته ${p.magnitude} ضرر`,
  thisSpiritLosesHealth: (p) => `تفقد هذه الروح ${p.magnitude} صحة`,
  composedCondition: (p) => `${p.condition}: `,
  itsAttacks: (p) => `هجماته: ${p.when}${p.what}`,
  health3: (p) => `${p.health} صحة`,
  health4: (p) => `${p.health} صحة (${p.health2})`,
  level: (p) => `المستوى ${p.marked}، `,
  lastsSeconds: (p) => `، يدوم ${inSeconds(p.durationSeconds)}`,
  composedCountNameLevelTextHealthTextLasts: (p) =>
    `${p.count} × ${creature(p.name)} (${p.levelText}${p.healthText}${p.lasts})`,
  itsAttacksDealDamage2: (p) => `تُلحق هجماته ${p.value} ضرر`,
  onlyOneAtATimeANew: () => "واحد فقط في كل مرة: الجديد يقتل القديم",
  leavesCorpseCorpsesWhenItDies: (p) => `يترك ${counted(p.corpses, CORPSES)} عند موته`,
  whenItDiesStandsUpInIts: (p) => `عند موته، ينهض ${p.text} مكانه`,
  listSemicolon: () => "؛ ",
  inItsRange2: (p) => AREA_TEXT.get(p.radius) ?? "ضمن نطاقها",
  composedAffectsWhere: (p) => `${AURA_WHO[p.affects]} ${p.where}`,
  whenItDiesUnderHealthBeginFor: (p) =>
    `عند موته، يُصاب ${p.who} ممن صحته دون ${p.below} بـ${p.statusName} لمدة ${inSeconds(p.duration)}`,
  whenItDiesDeadPartyMembersAre: (p) =>
    `عند موته، يُحيا أعضاء الفرقة الموتى ${p.where} بـ${p.health}% صحة ودون طاقة`,
  damageTakeDamageAreHealedForHealth: (p) =>
    p.effect === "damage" ? `يتلقون ${p.amount} ضرر` : `يُشفَون بمقدار ${p.amount} صحة`,
  max: (p) => ` (${p.max} كحد أقصى)`,
  whenItDiesPerSecondItLived: (p) => `عند موته: ${p.who} ${p.what} عن كل ثانية عاشها${p.max}`,
  everySecondsHealsTheMostHurtNon: (p) =>
    `كل ${inSeconds(p.everySeconds)}: يشفي أكثر الحلفاء جراحًا ${p.where} من غير الأرواح بمقدار ${p.heal} صحة`,
  whenANonSpiritDiesInIts: () => "عندما يموت مخلوق ليس روحًا ضمن نطاقها",
  nearby2: (p) => AREA_TEXT.get(p.radius) ?? "في الجوار",
  itsConditionsSpreadToEachNonSpirit: (p) =>
    `${p.when}، تنتشر علله إلى كل مخلوق ${p.where} ليس روحًا ومصاب بعلّة`,
  eachOfItsTypeInItsRange: (p) =>
    `${p.when}، يتلقى كل مخلوق من نوعه ضمن نطاقها صحته دون ${p.below} ${p.damage} ضرر`,
  holdingAnItem: (p) => (p.onlyWhileHoldingItem ? " ممن يحمل غرضًا" : ""),
  composedWhoWhereHoldingStatus: (p) => `${p.who} ${p.where}${p.holding}: ${p.status}`,
  perFoeHit: (p) => (p.perTarget === undefined ? "" : " لكل عدو مُصاب"),
  forEachMeleeAttackSkillOnYour: (p) => ` لكل مهارة هجوم التحامي في شريطك (${p.max} كحد أقصى)`,
  withinEarshot: (p) => (p.area === EARSHOT ? EARSHOT : p.area),
  forEverySummonedCreatureYouControlMaximum: (p) =>
    ` لكل مخلوق مستدعى تتحكم فيه ${p.where} (${p.max} طاقة كحد أقصى)`,
  composedZeroAloneEachText: (p) => (p.zero ? `${p.alone} ${p.each}` : `${p.text}، +${p.each}`),
  maximum: (p) => ` (${p.max} كحد أقصى)`,
  forEach: (p) => `عن كل ${p.countEach}${p.max}`,
  pointOfEnergyGained: () => "نقطة طاقة مكتسبة",
  pointOfEnergyRestrictedByOvercast: () => "نقطة طاقة يحجبها الإرهاق",
  skillDisabledInThisWay: () => "مهارة تُعطَّل بهذه الطريقة",
  orCasterOnYou: (p) => `${categoryIds(p.categories)} ${p.on === "caster" ? "عليك" : p.onTarget}`,
  ofYourRecharging: (p) => {
    // The core puts an attribute before the noun: "Beast Mastery المهارات".
    const [, attribute = "", noun = ""] =
      new RegExp(`^(.*?)\\s*${NOUN_MARK}(.*)${NOUN_MARK}$`).exec(p.rechargingSkillsNoun) ?? [];
    const said = attribute === "" ? noun : `${noun.replace(/^ال/, "")} ${attribute}`;
    return `واحدة من ${said} لديك قيد إعادة الشحن`;
  },
  pointOfEnergyCasterYouHaveThey: (p) => `نقطة طاقة ${p.on === "caster" ? "لديك" : "لديه"}`,
  orRemoved: (p) => removed(categoryIds(p.categories)),
  orLost: (p) => {
    const said = categoryIds(p.categories);
    return `${said} ${p.name} ${isFemale(said) ? "تُفقد" : "يُفقد"}`;
  },
  enchantmentYouAreMaintaining: () => "طلسم تحافظ عليه",
  secondItWasInEffect: () => "ثانية كان فيها ساريًا",
  foeKnockedDown: () => "عدو مطروح أرضًا",
  youHaveEquipped: (p) => `${spaced(p.type)} في شريطك`,
  adrenalineSkillTheyHave: () => "مهارة أدرينالين لديه",
  foeHit: () => "عدو مُصاب",
  within4: (p) => `${p.perCountNoun} ${within(p.radius, p.radius2)}`,
  attacksSkillsS: (p) =>
    `${NOUN_MARK}${
      p.weapon !== undefined
        ? weaponAttacks(p.weapon)
        : p.type === undefined
          ? "المهارات"
          : definite(pluralNoun(spaced(p.type)))
    }${NOUN_MARK}`,
  casterYourTargetS: (p) => (p.on === "caster" ? "لديك" : "لدى الهدف"),
  s3: (p) => pluralNoun(p.perCountNoun),
  pointOfOvercast: () => "نقطة إرهاق",
  skillDisabled: () => "مهارة معطّلة",
  rechargingSkill: () => "مهارة قيد إعادة الشحن",
  pointOfEnergy: () => "نقطة طاقة",
  removedOr: (p) => removed(categoryIds(p.categories)),
  removedOr2: (p) => removed(categoryIds(p.categories), p.name),
  maintainedEnchantment: () => "طلسم محافَظ عليه",
  secondHeld: () => "ثانية من الإمساك",
  adrenalineSkill: () => "مهارة أدرينالين",
  deadAlly: () => "حليف ميت",
  knockedDownFoeFoe: (p) => (p.knockedDown === true ? "عدو مطروح أرضًا" : "عدو"),
  ally: () => "حليف",
  neverAbove: (p) => `، ولا يتجاوز ${p.upTo} أبدًا`,
  forEachRemoved: (p) =>
    p.toTarget === true || p.perRemoved === undefined
      ? ""
      : ` عن كل ${removed(CATEGORY[p.perRemoved].one)}`,
  perPointLost: (p) => (p.perEnergyLost === undefined ? "" : " لكل نقطة مفقودة"),
  armorPenetration: (p) => ` (${p.armorPenetration}% اختراق للدرع)`,
  dealsDamage2: (p) =>
    `يُلحق ${p.magnitude} ${damageNoun(p.type)}${p.perPointLost}${p.penetration}`,
  deals: () => "يُلحق",
  damage2: (p) => ` ${damageNoun(p.type)}`,
  composedCountedConditionAmount: (p) => `${p.counted}؛ ${p.condition}: +${p.amount}`,
  gainHealthEqualToThisSpellS: () => "تكسب صحة تساوي مكافأة الرضا الإلهي لهذه التعويذة",
  healsIfRelievedOf: (p) => `يشفي بمقدار ${p.amount} إذا تخلص من ${p.name}`,
  healsForOfYourCurrentHealthMaximum: (p) =>
    `يشفي ${p.magnitude} من صحتك الحالية (${p.max} صحة كحد أقصى)`,
  youGainHealth: (p) => `تكسب ${p.amount} صحة`,
  yourPetGainsHealth: (p) => `يكسب رفيقك ${p.amount} صحة`,
  ownerHealsItsOwnerForHealsFor: (p) =>
    p.recipient === "owner" ? `يشفي مالكه بمقدار ${p.amount}` : `يشفي بمقدار ${p.amount}`,
  healsForEachRemovedHealsForEach: (p) =>
    p.perRemoved !== undefined
      ? `يشفي بمقدار ${p.amount} عن كل ${removed(CATEGORY[p.perRemoved].one)}`
      : p.perDestroyedSpirit === true
        ? `يشفي بمقدار ${p.amount} عن كل روح تُدمَّر`
        : p.perEnergyLost === true
          ? `${p.recipient === "caster" ? "تُشفى" : "يشفي"} بمقدار ${p.amount} عن كل نقطة طاقة مفقودة`
          : p.perUsedSkillEnergy === true
            ? `يشفي ${p.magnitude} من كلفة التعويذة من الطاقة`
            : p.value,
  casterYouGainHeals: (p) => (p.recipient === "caster" ? "تكسب" : "يشفي"),
  health5: () => " صحة",
  casterOnTargetFoeOnThem: (p) => (p.recipient === "caster" ? "على العدو المستهدف" : "عليهم"),
  underHealth: (p) => `، عندما تكون الصحة دون ${p.onlyBelowHealthFraction}%`,
  gainOfTheSkillSBaseEnergy: (p) => `تكسب ${p.magnitude} من الكلفة الأساسية للمهارة من الطاقة`,
  targetGainsOwnerYouGainGain: (p) => (p.toTarget === true ? "يحصل الهدف على" : "تكسب"),
  energy5: (p) =>
    `${p.gains} ${p.magnitude} طاقة${p.perPointLost}${p.perFoeHit}${p.perOwnCreature}${p.perRemoved}`,
  energy6: () => " طاقة",
  gain2: () => "تكسب",
  onTargetFoe: () => "على العدو المستهدف",
  strikeStrikesOfAdrenalineAdrenaline: (p) =>
    p.units ? counted(p.magnitude, STRIKES) : `${p.magnitude} أدرينالين`,
  youGain2: () => "تكسب",
  targetTargetGainsGain: (p) => (p.recipient === "target" ? "يحصل الهدف على" : "تكسب"),
  strikesOfAdrenaline: () => " ضربات أدرينالين",
  targetRegainsAllEnergy: () => "يستعيد الهدف كل طاقته",
  casterYouLoseTargetLoses: (p) => (p.on === "caster" ? "تفقد" : "يفقد الهدف"),
  energy7: (p) => `${p.who} ${p.magnitude} طاقة`,
  stealsUpToEnergy: (p) => `يسرق حتى ${p.magnitude} طاقة`,
  stealsUpToHealth: (p) => `يسرق حتى ${p.magnitude} صحة`,
  youStealHealth: (p) => `تسرق ${p.magnitude} صحة`,
  youSacrificeOfYourMaximumHealth: (p) => `تضحي بـ${p.percentOfMax}% من صحتك القصوى`,
  targetFoeLosesHealth: (p) => `يفقد العدو المستهدف ${p.magnitude} صحة`,
  targetFoeLoses: () => "يفقد العدو المستهدف",
  youLoseHealth: (p) => `تفقد ${p.magnitude} صحة`,
  forEachEnchantmentRemoved: (p) => `${p.lose} عن كل طلسم ${p.whose} يُزال`,
  loseAllButHealth: (p) => `تفقد كل صحتك عدا ${p.magnitude}`,
  transferOfYourConditionsToFoes: (p) => `تنقل ${p.magnitude} من عللك إلى ${p.foesWithin}`,
  max2: (p) => (p.maxSeconds === undefined ? "" : ` (${seconds(p.maxSeconds)} كحد أقصى)`),
  withTheTimeEachHasLeft: () => "كلٌّ بما تبقى له من وقت",
  withMoreTime: (p) => `بوقت أطول بنسبة ${p.extend}%${p.max}`,
  foesGetTheTargetSConditionsWith: (p) => `يُصاب ${p.foesWithin} بعلل الهدف، ${p.value}`,
  loseYourHealthHealForOfIt: (p) =>
    `تفقد ${share(p.fractionOfCurrent)} صحتك؛ وتُشفى بمقدار ${p.magnitude}% منها`,
  whoeverOfYouAndTargetFoeHas: () =>
    "من كانت صحته أكثر منك ومن العدو المستهدف يفقد نصف الفرق، ويكسبه الآخر",
  stacksOnceForEachOnThem: (p) => `. يتراكم مرة واحدة عن كل ${p.countEach}`,
  stacksOnceForEachOnThem2: (p) => p.status + p.value,
  forWord3: (p) => `لمدة ${p.durationSeconds}: ${p.what}`,
  forEachHexRemoved: (p) => ` عن كل لعنة ${p.name} تُزال)`,
  stackingOnceForEachOnThem: (p) => `، ويتراكم مرة واحدة عن كل ${p.countEach}`,
  appliesCasterToYouForUntilIt: (p) =>
    `يُلحق ${p.on === "caster" ? "بك " : ""}${p.statusName} ` +
    (p.ends ? `لمدة ${p.statusDuration} ` : "حتى ينتهي ") +
    `(${p.status}` +
    p.value +
    p.value2,
  composedStatusNameDurationSeconds: (p) => `${p.statusName} (${p.durationSeconds})`,
  appliesOneOfAtRandom: (p) => `يُلحق واحدًا مما يلي عشوائيًا: ${p.choices}`,
  maintainedCasterOnYouEnergyRegenerationWhile: (p) =>
    `مستمر${p.on === "caster" ? " عليك" : ""}: −1 تجدد الطاقة ما دام قائمًا. ${p.what}.`,
  losesThatSame: (p) => `يفقد ${theSame(p.category)}`,
  casterLoseRemoves: (p) => (p.from === "caster" ? "تفقد" : "يزيل"),
  oneForEachRemovedMax: (p) =>
    `${p.verb} ${oneOf(p.category)} عن كل ${removed(CATEGORY[p.category2].one)} (${p.max} كحد أقصى)`,
  oneForEachOnTarget: (p) => `${p.verb} ${oneOf(p.category)} عن كل ${p.countEach}`,
  lose2: (p) =>
    p.count === "all"
      ? `تفقد جميع ${definite(CATEGORY[p.category].many)}${p.whose.trim() === "" ? "" : ` ${p.whose}`}`
      : `تفقد ${p.count} ${categoryNoun(p.count2, p.category)}${p.whose.trim() === "" ? "" : ` ${p.whose}`}`,
  endsTheTargetSStance: () => "يُنهي وضعية الهدف",
  forEachSpiritWithinOfIt: (p) =>
    ` عن كل روح ${AREA_AROUND_TARGET.get(p.near) ?? `ضمن ${p.near2} من الهدف`}`,
  numberUpTo: (p) => (typeof p.count === "number" && p.count > 1 ? "حتى " : ""),
  and4: (p) => (p.orCategory === undefined ? "" : ` و${categoryNoun(p.count, p.orCategory)}`),
  removes: (p) =>
    p.count === "all"
      ? `يزيل جميع ${definite(CATEGORY[p.category].many)}${p.whose.trim() === "" ? "" : ` ${p.whose}`}${p.and}${p.perSpirit}`
      : `يزيل ${p.upTo}${p.count} ${categoryNoun(p.count2, p.category)}${p.whose.trim() === "" ? "" : ` ${p.whose}`}${p.and}${p.perSpirit}`,
  interruptsTheTargetSSpellIfThey: () => "يقاطع تعويذة الهدف إن كان يلقي واحدة",
  interruptsTheTargetSSpellOrChant: () => "يقاطع تعويذة الهدف أو ترتيلته إن كان في إحداهما",
  skillInterruptsTheTargetSSkillIf: (p) =>
    p.only === "skill"
      ? "يقاطع مهارة الهدف إن كان يستخدم واحدة"
      : "يقاطع فعل الهدف: مهارة أو هجومًا",
  youAreKnockedDownFor: (p) => `تُطرح أرضًا لمدة ${seconds(p.durationSeconds)}`,
  knocksDownFor: (p) => `يطرح أرضًا لمدة ${seconds(p.durationSeconds)}`,
  shadowStepsToTheTarget: () => "ينتقل انتقالًا ظليًا إلى الهدف",
  youAndTheTargetShadowStepTo: () => "تتبادل أنت والهدف موقعيكما بانتقال ظلي",
  corpseTeleportsYouToThatCorpseShadow: (p) =>
    p.to === "corpse"
      ? "ينقلك فوريًا إلى تلك الجثة"
      : "ينتقل انتقالًا ظليًا إلى موقع قريب بعيدًا عن هدفك",
  health6: (p) => `${p.percent}% صحة`,
  upToYourCurrentHealthYourHealth: (p) =>
    p.casterLosesFractionOfCurrent === 0
      ? "حتى صحتك الحالية"
      : `صحتك (بعد أن تفقد ${share(p.casterLosesFractionOfCurrent)}ها)`,
  perPartyMemberWithin: (p) => ` لكل عضو في الفرقة ${within(p.radius, p.radius2)}`,
  casterAndTeleportsTheTargetToYou: (p) => (p.at === "caster" ? "، وينقل الهدف إليك فوريًا" : ""),
  returnsTheTargetToLifeWithAnd: (p) =>
    `يُحيي الهدف بـ${p.healthText} و${p.energy}% طاقة${p.per}${p.teleport}`,
  returnsEveryDeadAlliedPetToLife: (p) => `يُحيي كل رفيق حليف ميت ${p.where} بـ${p.health}% صحة`,
  youLoseAllYourRemainingEnergy: () => "تفقد كل ما تبقى من طاقتك",
  youGainFor: (p) => `تكسب ${p.statusName} لمدة ${seconds(p.durationSeconds)} (${p.status})`,
  yourPetGainsFor: (p) => `يكسب رفيقك ${p.statusName} لمدة ${p.duration} (${p.status})`,
  yourPetMovesToYourTargetAnd: () => "يندفع رفيقك نحو هدفك ويهاجمه",
  teleportsTargetToYou: () => "ينقل الهدف إليك فوريًا",
  destroysTargetAlliedSpirit: () => "يدمّر الروح الحليفة المستهدفة",
  destroysTargetMinion: () => "يدمّر التابع المستهدف",
  nearestSpiritLosesHealthTargetAllyIs: (p) =>
    `تفقد أقرب روح ${p.magnitude} صحة؛ ` +
    `ويُشفى الحليف المستهدف بمقدار ${p.healPerPoint} عن كل نقطة`,
  nearestSpiritLosesAllEnergyYouGain: (p) => `تفقد أقرب روح كل طاقتها؛ وتكسب ${p.magnitude}% منها`,
  itsOwnerGainsHealthEqualToThe: () => "يكسب مالكه صحة تساوي الضرر الذي يُلحقه",
  destroysEveryAlliedSpiritWithin: (p) => `يدمّر كل الأرواح الحليفة ${within(p.radius, p.radius2)}`,
  thisSkillRecharges: () => "يُعاد شحن هذه المهارة",
  secondsFaster: () => " ث أسرع",
  thisSkillRechargesInstantly: () => "يُعاد شحن هذه المهارة فورًا",
  thisSkillRechargesFaster: (p) => `يُعاد شحن هذه المهارة أسرع بنسبة ${p.fraction}%`,
  usedSkillThatSkillRechargesInstantlyThis: (p) =>
    p.of === "used-skill" ? "يُعاد شحن تلك المهارة فورًا" : "يُعاد شحن هذه المهارة فورًا",
  loseAllAdrenaline: () => "تفقد كل الأدرينالين",
  rechargesAllYourOtherSkills: () => "يعيد شحن كل مهاراتك الأخرى",
  rechargesAllYourStances: () => "يعيد شحن كل وضعياتك",
  rechargesAllYourOtherSkills2: (p) =>
    `يعيد شحن كل مهارات ${OTHER_SKILLS[p.which] ?? spaced(p.which)} الأخرى لديك`,
  rechargesAllYour: (p) => `يعيد شحن كل ${p.rechargedKind} لديك`,
  allOfYourSpiritsDie: () => "تموت كل أرواحك",
  summonsPlusOnePerCorpseExploited: (p) =>
    `يستدعي ${p.text}` + (p.perExploitedCorpse === true ? "، وواحدًا إضافيًا لكل جثة مستغَلة" : ""),
  setsATrap: () => "ينصب فخًا",
  pulseTargetCreatesASymbolMarksThe: (p) =>
    p.kind === "pulse"
      ? p.anchor === "target"
        ? "ينشئ رمزًا"
        : "يَسِم الأرض"
      : p.anchor === "corpse"
        ? "ينشئ بئرًا"
        : "ينشئ حاجزًا",
  forSeconds: (p) => `${p.what} ${p.where} لمدة ${inSeconds(p.magnitude)}`,
  seconds3: (p) => inSeconds(p.magnitude),
  forEachSignetYouHaveEquipped: (p) => (p.perOwnSignet === true ? " لكل ختم في شريطك" : ""),
  allOfTheTargetSSkillsAre: (p) => `تُعطَّل كل مهارات الهدف لمدة ${p.time}`,
  theTargetSEliteSkillIsDisabled: (p) => `تُعطَّل مهارة الهدف النخبوية لمدة ${p.time}`,
  oneOfTheTargetSSpellsAt: (p) => `تُعطَّل إحدى تعاويذ الهدف عشوائيًا لمدة ${p.time}`,
  allOfTheTargetSAttackSkills: (p) => `تُعطَّل كل مهارات الهجوم لدى الهدف لمدة ${p.time}`,
  theInterruptedSkillIsDisabledFor: (p) => `تُعطَّل المهارة المقاطَعة لمدة ${p.time}${p.perSignet}`,
  centreInterruptedHoldingThatSkillHaveIt: (p) =>
    p.which === "centre-interrupted"
      ? `ممن لديهم تلك المهارة تُعطَّل لديهم لمدة ${p.time}`
      : `تُعطَّل تلك المهارة وكل المهارات من السمة نفسها لمدة ${p.time}`,
  thisSkillBecomesTheOneYouRemoved: (p) =>
    `تتحول هذه المهارة إلى التي أزلتها لمدة ${inSeconds(p.seconds)}`,
  thisSkillBecomesThatRandomSpellSpell: (p) =>
    `تتحول هذه المهارة إلى ${p.which === "random-spell" ? "تلك التعويذة" : "تلك المهارة"} للمدة نفسها`,
  thisSkillBecomesItsTargetSNon: (p) =>
    `تتحول هذه المهارة إلى مهارة الهدف النخبوية التي ليست هيئة لمدة ${inSeconds(p.magnitude)}`,
  takeControlOfTargetEnemySpirit: () => "تسيطر على الروح المعادية المستهدفة",
  becomeYourMinionsWhileYouBear: (p) => `يصبحون أتباعك ما دمت تحمل ${p.name}`,
  targetMinionWithAMasterBecomesMasterless: (p) =>
    `التابع المستهدف ذو السيد يصبح بلا سيد؛ ومن كان بلا سيد يصبح تابعك ويُشفى بمقدار ${p.magnitude} صحة`,
  leadCountsAsALeadAttackCounts: (p) =>
    p.role === "lead" ? "يُحتسب هجومًا افتتاحيًا" : "يُحتسب هجومًا باليد الأخرى",
  targetSuffersOvercast: (p) => `يُصاب الهدف بـ${p.magnitude} إرهاق`,
  thisSkillThisSkillThatSkill: (p) => (p.of === "this-skill" ? "هذه المهارة" : "تلك المهارة"),
  forEachRemoved2: (p) =>
    p.perRemoved === undefined ? "" : ` عن كل ${removed(CATEGORY[p.perRemoved].one)}`,
  takesSecondsLongerToRecharge: (p) =>
    `${p.which} تستغرق ${inSeconds(p.magnitude)} إضافية لإعادة الشحن${p.each}`,
  that: (p) => ` ${p.onlyIf}`,
  ifItStrikesAFoe: (p) => `إذا أصابت عدوًا${p.whom}: ${p.text}`,
  from: (p) => `${p.text} من ${p.from}`,
  takeDamageForEachPointOfEnergy: (p) =>
    `يتلقون ${p.amount} ${damageNoun(p.type)}` +
    (p.perEnergyLost === undefined ? "" : " عن كل نقطة طاقة مفقودة"),
  areInterruptedAreInterruptedIfCasting: (p) =>
    p.only === undefined ? "يُقاطَعون" : "يُقاطَعون إن كانوا يلقون تعويذة",
  areKnockedDownForS: (p) => `يُطرحون أرضًا لمدة ${p.durationSeconds} ث`,
  foesFoeCreaturesGain: (p) =>
    p.hits === "foes" || p.hits === "foe-creatures" ? p.suffered : `يكسبون ${p.sufferedWhat}`,
  gainHealthEqualToThisSpellS2: () => "يكسبون صحة تساوي مكافأة الرضا الإلهي لهذه التعويذة",
  gain3: (p) => `يكسبون ${healedAmount(p.text)}`,
  gainHealth: (p) => `يكسبون ${p.amount} صحة`,
  loseHealth: (p) => `يفقدون ${p.amount} صحة`,
  youFromEach: (p) => `${p.text} من كل منهم`,
  transferAllTheirConditionsToYou: () => "تنتقل كل عللهم إليك",
  resurrect: (p) => (p.kind === "resurrect" ? p.text.replace(/^يُحيي الهدف/, "يُحيَون") : p.text),
  and5: (p) => (p.length === 0 ? (p.last ?? "") : `${p.parts} و${p.last2}`),
  perAlliedMinionsOwnMinionsMinionOne: (p) =>
    `؛ ${p.text} لكل ${p.hits === "allied-minions" || p.hits === "own-minions" ? "تابع" : "هدف"}`,
  per: (p) => ` لكل ${countedIds(p.perCountNoun)}`,
  damage3: (p) => `${p.amount} ${damageNoun(p.type)}${p.each}`,
  healHealsEnergy: (p) =>
    p.kind === "heal" ? `يشفي بمقدار ${p.amount}${p.each}` : `+${p.amount} طاقة${p.each}`,
  drainsEnergy: (p) => `يستنزف ${p.magnitude} طاقة`,
  stealsEnergy: (p) => `يسرق ${p.magnitude} طاقة`,
  stealsHealth: (p) => `يسرق ${p.magnitude} صحة`,
  resurrectsEnergy: (p) => `يُحيي، ${p.energy}% طاقة`,
  resurrectsHealth: (p) => `يُحيي، ${p.health}% صحة`,
  resurrectsPetsHealth: (p) => `يُحيي الرفاق، ${p.health}% صحة`,
  healsOfYourHealth: (p) =>
    `يشفي ${p.percent}% من ${share(p.fractionOfCurrent).replace(/ من$/, "")} صحتك`,
  balancesHealthWithTargetFoe: () => "يوازن الصحة مع العدو المستهدف",
  allUpTo: (p) => (p.current === p.Infinity ? "كل" : `حتى ${p.moving}`),
  andFoesWithinOfIt: (p) =>
    ` والأعداء ${AREA_AROUND_TARGET.get(p.copyToFoesWithin) ?? `ضمن ${p.copyToFoesWithin2} من الهدف`}`,
  withOfTheirRemainingDurations: (p) => ` بـ${p.durationMultiplier}% من مددها المتبقية`,
  movesConditionsFromFoesWithinOfIt: (p) =>
    `ينقل ${p.count} ${p.count === "كل" ? "" : "من "}العلل${p.lasting} من الأعداء ${AREA_AROUND_TARGET.get(p.foesWithin) ?? `ضمن ${p.foesWithin2} من الهدف`} إلى الهدف`,
  casterMovesOfYourConditionsToThe: (p) =>
    p.from === "caster"
      ? `ينقل ${p.count === "كل" ? "كل عللك" : `${p.count} من عللك`}${p.lasting} إلى الهدف${p.copies}`
      : `ينقل ${p.count === "كل" ? "كل علل الهدف" : `${p.count} من علل الهدف`}${p.lasting} إليك`,
  youAreHealedForForEach: (p) => `${p.moves}؛ تُشفى بمقدار ${p.magnitude} عن كل واحدة`,
  areDisabledForSeconds: (p) => `تُعطَّل لمدة ${inSeconds(p.seconds)}`,
  allOfYourSkills: (p) => `كل مهاراتك: ${p.time}`,
  allOfYourOtherSkills: (p) => `كل مهاراتك الأخرى: ${p.time}`,
  allOfYourOtherNonAttackSkills: (p) => `كل مهاراتك الأخرى غير الهجومية: ${p.time}`,
  allOfYourOtherAttackSkillsYour: (p) =>
    p.exceptWeapon === undefined
      ? `كل مهارات الهجوم الأخرى لديك: ${p.time}`
      : `مهارات الهجوم لديك عدا هجمات ${WEAPON_WORD[p.exceptWeapon]}: ${p.time}`,
  allOfYourNonAttackSkills: (p) => `كل مهاراتك غير الهجومية: ${p.time}`,
  s4: (p) => pluralNoun(typeName(p.type)),
  yourAnd: (p) => `${p.types} لديك: ${p.time}`,
  allOfYourSpells: (p) => `كل تعاويذك: ${p.time}`,
  allOfYourOther: (p) => `كل مهارات ${p.name}${p.others ? " الأخرى" : ""} لديك: ${p.time}`,
  exceptAnd: (p) => (p.length === 0 ? "" : ` عدا ${p.except}`),
  allOfYourNonSkills: (p) => `كل مهاراتك من غير ${p.name}${p.exceptText}: ${p.time}`,
  yourWholeParty: () => "فرقتك كلها",
  composedAffectsWhere2: (p) => `${AREA_WHO[p.affects]} ${p.where}`,
  radius: (p) => `نصف القطر ${p.radius}`,
  andAroundYou: (p) => `${TARGET_TEXT[p.target]}، و${AREA_WHO[p.affects]} ${aroundYou(p.where)}`,
  range: (p) => `المدى ${p.range}`,
  upTo4: (p) => `حتى ${p.maxTargets} من ${p.who}`,
  withinOfIt: (p) => AREA_AROUND_TARGET.get(p.radius) ?? `ضمن ${p.radius2} من الهدف`,
  and6: (p) => `${TARGET_TEXT[p.target]}، و${p.count} ${p.where}`,
  rangeRadius: (p) => `المدى ${p.range}، نصف القطر ${p.radius}`,
  free: () => "مجانية",
  adrenaline: (p) => `${p.amount} أدرينالين`,
  composedAmount: (p) => ` (${p.amount})`,
  energy8: (p) => `${p.cost} طاقة${p.base}${p.overcast}`,
  overcast: (p) => `، ${p.overcast} إرهاق`,
  instant: () => "فورية",
  composedActivationBase: (p) => (p.activation === p.base ? p.base : `${p.activation} (${p.base})`),
  dealsNoDamage: () => "لا يُلحق ضررًا",
  dealsOnlyDamageDamage: (p) =>
    p.weaponless
      ? `يُلحق ${p.bonus} ${damageOf(p.damageType)} فقط`
      : `+${p.bonus} ${damageOf(p.damageType)}`,
  damage4: (p) => `${p.condition}: +${p.more} ضرر`,
  damageOnThem: (p) => `+${p.amount} ضرر ${p.perCount}`,
  cannotBeBlocked2: () => "لا يمكن صدّه",
  cannotBeBlocked3: (p) => `${p.condition}: لا يمكن صدّه`,
  chanceToMissWithOrLess: (p) => `فرصة ${p.chance}% للإخطاء مع ${p.name} ${p.rank} أو أقل`,
  resultsInACriticalHit: () => "يُحدث ضربة حرجة",
  resultsInACriticalHit2: (p) => `${p.condition}: يُحدث ضربة حرجة`,
  hitsUpToAdjacentFoesToo: (p) =>
    `يصيب أيضًا حتى ${counted(p.cleaveTargets, FOES)} في الجوار الملاصق`,
  hitsEveryAdjacentFoe: (p) => `${p.condition}: يصيب كل الأعداء في الجوار الملاصق`,
  armorPenetration2: (p) => `${p.armorPenetration}% اختراق للدرع`,
  ifBlocked: (p) => `إذا صُدّ: ${p.text}`,
  onACriticalHit: (p) => `عند ضربة حرجة: ${p.text}`,
  ifItFailsToHit: (p) => `إذا أخفق في الإصابة: ${p.text}`,
  asItIsUsed: (p) => `عند استخدامها: ${p.text}`,
  allYourPreparationsAreRemoved: () => "تُزال كل تحضيراتك",
  fliesAsFast: (p) => `ينطلق بسرعة ${p.multiplier}×`,
  fliesAsFast2: (p) => `${p.condition}: ينطلق بسرعة ${p.multiplier}×`,
  only: (p) => `؛ ${p.condition}: 1 فقط`,
  eachDealingLessDamage: (p) => `، كل منها يُلحق ضررًا أقل بنسبة ${p.value}%`,
  strikesTwice: () => "يضرب مرتين",
  strikesTimes: (p) => `يضرب ${counted(p.count, TIMES)}`,
  shootsArrowsAtOnce: (p) => `يطلق ${counted(p.count, ARROWS)} دفعة واحدة${p.weaker}${p.fewer}`,
  whileActivating: (p) => `أثناء التفعيل: ${p.status}`,
  easilyInterrupted: () => "سهلة المقاطعة",
  failureChanceWithOrLess: (p) => `فرصة ${p.chance}% للفشل مع ${p.name} ${p.rank} أو أقل`,
  activatesFasterSlower: (p) =>
    `${p.condition}: تُفعَّل ${p.multiplier < 1 ? "أسرع" : "أبطأ"} بنسبة ${p.value}%`,
  healthGainFromDivineFavorIsDoubled: () => "تتضاعف الصحة المكتسبة من الرضا الإلهي",
  projectilesEachCanBeDodged: (p) => `${counted(p.shots, PROJECTILES)}: يمكن تفادي كل منها`,
  aProjectileAtEachFoeEachCan: (p) =>
    p.spread === true ? "مقذوف نحو كل عدو: يمكن تفادي كل منها" : "مقذوف: يمكن تفاديه",
  halfTheNormalRange: () => "نصف المدى المعتاد",
  orSacrificesHealthIfNoneIsNear: (p) =>
    `، أو يضحي بـ${p.elseSacrificePercent}% من الصحة إن لم يكن شيء قريبًا`,
  targetExploitsTheCorpseNearestYourTarget: (p) =>
    (p.near === "target"
      ? "يستغل الجثة الأقرب إلى هدفك"
      : p.all === true
        ? `يستغل كل جثة حديثة ${within(p.radius, p.radius2)}`
        : p.pick === "random"
          ? "يستغل جثة عشوائية"
          : "يستغل أقرب جثة") + p.value,
  whileOnYourBarAHealthFights: (p) =>
    `ما دامت في شريطك، يقاتل ${creature(p.name)} (${p.companionHealth} صحة) إلى جانبك`,
  disabledForAfterUse: (p) => `معطّلة لمدة ${seconds(p.disabledAfterUseSeconds)} بعد الاستخدام`,
  takeAllConditionsFromYourAlliesWith: () => "تأخذ كل العلل من حلفائك، كلٌّ بما تبقى له من وقت",
  hitOrMiss: (p) => `${p.text}، سواء أصاب أم أخطأ`,
  eliteFlash: (p) => {
    const name = typeName(p.type);
    const female = isFemale(name);
    const flash = p.flash ? " خاطف" : "";
    const elite = p.elite ? (female ? " نخبوية" : " نخبوي") : "";
    return `${name}${flash}${elite}.`;
  },
  moraleBoost: (p) =>
    p.rechargesOnMoraleBoost === true ? "رفع المعنويات" : seconds(p.rechargeSeconds),
  hexHexesS2: (p) => pluralNoun(p.kind),
} satisfies DescribeWords as DescribeWords;
