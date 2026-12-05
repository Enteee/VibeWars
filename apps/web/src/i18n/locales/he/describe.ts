import { EN_WORDS, type DescribeWords } from "@vibewars/game-core";

type Words = DescribeWords;
type Category = Parameters<Words["categoryNoun"]>[1];
type Weapon = Parameters<Words["whileWielding"]>[0]["weapon"];
type DamageKind = Parameters<Words["typeWord"]>[0];
type ChainKind = keyof Words["chainRoleText"];
type SkillKind = keyof Words["typeText"];

// Hebrew has no letter case: a sentence starts as it is.
function same(text: string): string {
  return text;
}

/** A number param without the marks a scaled number travels in. */
function plain(text: string): string {
  const parts = text.split("\u0001");
  let out = parts[0] ?? "";
  for (let index = 2; index < parts.length; index += 2) {
    out += parts[index] ?? "";
  }
  return out.replaceAll("\u0002", "");
}

function isOne(value: string | number): boolean {
  return typeof value === "number" ? value === 1 : plain(value) === "1";
}

function seconds(value: number): string {
  if (value === 1) {
    return "שנייה אחת";
  }
  // Whole seconds read better than "2.0"; fractions keep one decimal.
  return Number.isInteger(value) ? `${String(value)} שניות` : `${value.toFixed(1)} שניות`;
}

/** "5 שניות", "שנייה אחת": a count of seconds that arrives as text. */
function secondsOf(value: string | number): string {
  if (value === "1" || value === 1) {
    return "שנייה אחת";
  }
  return isOne(value) ? `${String(value)} שנייה` : `${String(value)} שניות`;
}

/** "פעם אחת", "3 פעמים". */
function timesOf(value: string | number): string {
  return value === "1" || value === 1 ? "פעם אחת" : `${String(value)} פעמים`;
}

const HEBREW = /^[א-ת]/;

/** Words whose leading ה is their own, not the article. */
const OWN_HE = /^(הקסם|הד|הדים|הכנה|הכנות|התקפ|השפע|הלם)/;

/** A one-letter preposition put to a word: "לנושא", "ל-50%". */
function prefixed(letter: "ב" | "ל" | "מ", word: string): string {
  if (!HEBREW.test(word)) {
    return `${letter}-${word}`;
  }
  if (letter !== "מ" && word.startsWith("ה") && !OWN_HE.test(word)) {
    return `${letter}${word.slice(1)}`;
  }
  return `${letter}${word}`;
}

interface Noun {
  readonly one: string;
  readonly many: string;
  readonly fem: boolean;
  /** With the article, when it does not simply lead: "לחש הנשק". */
  readonly the?: string;
  readonly theMany?: string;
}

const NOUN_LIST: readonly Noun[] = [
  { one: "התקפה", many: "התקפות", fem: true },
  { one: "לחש", many: "לחשים", fem: false },
  { one: "הקסם", many: "הקסמים", fem: false },
  { one: "קללה", many: "קללות", fem: true },
  { one: "פגע", many: "פגעים", fem: false },
  { one: "חותם", many: "חותמות", fem: false },
  { one: "קריאה", many: "קריאות", fem: true },
  { one: "עמידה", many: "עמידות", fem: true },
  { one: "הכנה", many: "הכנות", fem: true },
  { one: "גליף", many: "גליפים", fem: false },
  { one: "מזמור", many: "מזמורים", fem: false },
  { one: "הד", many: "הדים", fem: false },
  { one: "מלכודת", many: "מלכודות", fem: true },
  { one: "צורה", many: "צורות", fem: true },
  { one: "פריט", many: "פריטים", fem: false },
  { one: "מיומנות", many: "מיומנויות", fem: true },
  { one: "אויב", many: "אויבים", fem: false },
  { one: "רוח", many: "רוחות", fem: true },
  { one: "משרת", many: "משרתים", fem: false },
  { one: "יצור", many: "יצורים", fem: false },
  { one: "גופה", many: "גופות", fem: true },
  { one: "פגיעה", many: "פגיעות", fem: true },
  { one: "שנייה", many: "שניות", fem: true },
  { one: "קליע", many: "קליעים", fem: false },
  {
    one: "בן ברית",
    many: "בני ברית",
    fem: false,
    the: "בן הברית",
    theMany: "בני הברית",
  },
  {
    one: "חיית לוויה",
    many: "חיות לוויה",
    fem: true,
    the: "חיית הלוויה",
    theMany: "חיות הלוויה",
  },
  {
    one: "לחש נשק",
    many: "לחשי נשק",
    fem: false,
    the: "לחש הנשק",
    theMany: "לחשי הנשק",
  },
  {
    one: "לחש הקסם",
    many: "לחשי הקסם",
    fem: false,
    the: "לחש ההקסם",
    theMany: "לחשי ההקסם",
  },
  {
    one: "לחש קללה",
    many: "לחשי קללה",
    fem: false,
    the: "לחש הקללה",
    theMany: "לחשי הקללה",
  },
  { one: "לחש מגן", many: "לחשי מגן", fem: false, the: "לחש המגן", theMany: "לחשי המגן" },
  { one: "לחש באר", many: "לחשי באר", fem: false, the: "לחש הבאר", theMany: "לחשי הבאר" },
  {
    one: "לחש פריט",
    many: "לחשי פריט",
    fem: false,
    the: "לחש הפריט",
    theMany: "לחשי הפריט",
  },
  {
    one: "טקס טבע",
    many: "טקסי טבע",
    fem: false,
    the: "טקס הטבע",
    theMany: "טקסי הטבע",
  },
  {
    one: "טקס כבילה",
    many: "טקסי כבילה",
    fem: false,
    the: "טקס הכבילה",
    theMany: "טקסי הכבילה",
  },
  {
    one: "התקפת חיית לוויה",
    many: "התקפות חיית לוויה",
    fem: true,
    the: "התקפת חיית הלוויה",
    theMany: "התקפות חיית הלוויה",
  },
  {
    one: "מיומנות עילית",
    many: "מיומנויות עילית",
    fem: true,
    the: "מיומנות העילית",
    theMany: "מיומנויות העילית",
  },
  {
    one: "מיומנות התקפה",
    many: "מיומנויות התקפה",
    fem: true,
    the: "מיומנות ההתקפה",
    theMany: "מיומנויות ההתקפה",
  },
  {
    one: "מיומנות אדרנלין",
    many: "מיומנויות אדרנלין",
    fem: true,
    the: "מיומנות האדרנלין",
    theMany: "מיומנויות האדרנלין",
  },
  {
    one: "התקפת תגרה",
    many: "התקפות תגרה",
    fem: true,
    the: "התקפת התגרה",
    theMany: "התקפות התגרה",
  },
  {
    one: "השפעת מיומנות",
    many: "השפעות מיומנות",
    fem: true,
    the: "השפעת המיומנות",
    theMany: "השפעות המיומנות",
  },
  {
    one: "השפעת סביבה",
    many: "השפעות סביבה",
    fem: true,
    the: "השפעת הסביבה",
    theMany: "השפעות הסביבה",
  },
  {
    one: "נקודת אנרגיה",
    many: "נקודות אנרגיה",
    fem: true,
    the: "נקודת האנרגיה",
    theMany: "נקודות האנרגיה",
  },
];

const NOUNS = new Map(NOUN_LIST.map((noun) => [noun.one, noun]));
const PLURALS = new Map(NOUN_LIST.map((noun) => [noun.many, noun]));

/** A letter-word put before a name as it is: "מ-Blind", "מעיוורון". */
function attach(letter: "ב" | "ל" | "מ" | "ו", word: string): string {
  return HEBREW.test(word) ? `${letter}${word}` : `${letter}-${word}`;
}

const CONSTRUCT_MANY: Readonly<Record<string, string>> = {
  מיומנות: "מיומנויות",
  התקפת: "התקפות",
  התקפה: "התקפות",
  לחש: "לחשי",
  טקס: "טקסי",
};

/** A noun's plural: "לחש" is "לחשים", "לחש נשק" "לחשי נשק". */
function pluralNoun(noun: string): string {
  const known = NOUNS.get(noun.trim());
  if (known !== undefined) {
    return known.many;
  }
  // A head in the construct state: "מיומנות התקפה בקשת", "לחש X".
  const [head = "", ...rest] = noun.trim().split(" ");
  const many = CONSTRUCT_MANY[head];
  return many === undefined || rest.length === 0 ? noun : [many, ...rest].join(" ");
}

/** Whether a noun, or the head of a noun phrase, is feminine. */
function isFem(noun: string): boolean {
  const known = NOUNS.get(noun.trim()) ?? PLURALS.get(noun.trim());
  if (known !== undefined) {
    return known.fem;
  }
  const head = noun.trim().split(" ")[0] ?? "";
  return /(ה|ת|ות)$/.test(head) && !/^(לחש|פגע|הד)/.test(head);
}

/** Phrases whose article falls on more than their first word. */
const THE: Readonly<Record<string, string>> = {
  "התקפות פיזיות": "ההתקפות הפיזיות",
  "יצורים אויבים": "היצורים האויבים",
  "משרתים אויבים": "המשרתים האויבים",
  "משרתים של בני ברית": "המשרתים של בני הברית",
  "בני ברית שאינם רוחות": "בני הברית שאינם רוחות",
  "מיומנויות התקפת תגרה": "מיומנויות התקפת התגרה",
};

/** A noun with the article: "הלחש", "לחש הנשק", "התקפות הגרזן". */
function definite(noun: string): string {
  const word = noun.trim();
  const known = NOUNS.get(word);
  if (known !== undefined) {
    return known.the ?? `ה${word}`;
  }
  const many = PLURALS.get(word);
  if (many !== undefined) {
    return many.theMany ?? `ה${word}`;
  }
  const fixed = THE[word];
  if (fixed !== undefined) {
    return fixed;
  }
  if (!HEBREW.test(word) || (word.startsWith("ה") && !OWN_HE.test(word))) {
    return word;
  }
  const [first = "", second = "", ...rest] = word.split(" ");
  // A noun in the construct state takes the article on the noun after it.
  if (second !== "" && /(ת|י)$/.test(first) && HEBREW.test(second)) {
    return second.startsWith("ה") && !OWN_HE.test(second)
      ? word
      : [first, `ה${second}`, ...rest].join(" ");
  }
  return `ה${word}`;
}

/** "הקללה הבאה", "הלחש הבא". */
function theNext(noun: string): string {
  return `${definite(noun)} ${isFem(noun) ? "הבאה" : "הבא"}`;
}

/** "אותה קללה", "אותו לחש". */
function theSame(noun: string): string {
  return `${isFem(noun) ? "אותה" : "אותו"} ${noun}`;
}

/** "קללה אחת", "פגע אחד". */
function oneOf(noun: string): string {
  return `${noun} ${isFem(noun) ? "אחת" : "אחד"}`;
}

/** "כל פגע עליך": "each" does not change with the noun. */
function eachOf(phrase: string): string {
  return `כל ${phrase}`;
}

/** The "your next" of each kind the next-skill tables say. */
const YOUR_NEXT_ONE: Readonly<Record<string, string>> = {
  "חותם נגד אויב": "החותם הבא שלך נגד אויב",
  "קריאה או מזמור": "הקריאה או המזמור הבאים שלך",
};

const YOUR_NEXT_MANY: Readonly<Record<string, (count: string) => string>> = {
  "חותמות נגד אויב": (count) => `${count} החותמות הבאים שלך נגד אויב`,
  "קריאות או מזמורים": (count) => `${count} הקריאות או המזמורים הבאים שלך`,
};

/**
 * "הלחש הבא שלך", "3 הלחשים הבאים שלך": a counted run is plural, else
 * the noun's gender decides.
 */
function yourNextOf(next: string): string {
  const counted = /^(\S*\d\S*) (.+)$/.exec(next.trim());
  if (counted !== null) {
    const count = counted[1] ?? "";
    const noun = counted[2] ?? "";
    const special = YOUR_NEXT_MANY[noun];
    if (special !== undefined) {
      return special(count);
    }
    return `${count} ${definite(noun)} ${isFem(noun) ? "הבאות" : "הבאים"} שלך`;
  }
  return YOUR_NEXT_ONE[next.trim()] ?? `${theNext(next)} שלך`;
}

/** "המיומנויות שלך", "לחשי הנשק שלך". */
function yourMany(noun: string): string {
  return `${definite(noun)} שלך`;
}

const CATEGORY: Record<Category, { readonly one: string; readonly many: string }> = {
  condition: { one: "פגע", many: "פגעים" },
  hex: { one: "קללה", many: "קללות" },
  enchantment: { one: "הקסם", many: "הקסמים" },
  stance: { one: "עמידה", many: "עמידות" },
  preparation: { one: "הכנה", many: "הכנות" },
  glyph: { one: "גליף", many: "גליפים" },
  shout: { one: "קריאה", many: "קריאות" },
  chant: { one: "מזמור", many: "מזמורים" },
  echo: { one: "הד", many: "הדים" },
  "weapon-spell": { one: "לחש נשק", many: "לחשי נשק" },
  item: { one: "פריט", many: "פריטים" },
  form: { one: "צורה", many: "צורות" },
  "skill-effect": { one: "השפעת מיומנות", many: "השפעות מיומנות" },
  environment: { one: "השפעת סביבה", many: "השפעות סביבה" },
};

/** Category ids that reach a sentence raw, joined with this file's own "או". */
function categoryIds(text: string): string {
  return text.replace(
    /\b(skill-effect|weapon-spell|condition|hex|enchantment|stance|preparation|glyph|shout|chant|echo|item|form|environment)\b/g,
    (id) => CATEGORY[id as Category].one,
  );
}

function categoryNoun(count: number | "all", category: Category): string {
  return count === 1 ? CATEGORY[category].one : CATEGORY[category].many;
}

/** Hebrew has no indefinite article: "a hex" is "קללה". */
function aCategory(category: Category): string {
  return CATEGORY[category].one;
}

/** "ההקסם של Dervish", said after the noun as Hebrew does. */
function namedCategory(name: string, category: Category, many = false): string {
  return `${many ? CATEGORY[category].many : CATEGORY[category].one} של ${name}`;
}

const SKILL_NOUN: Readonly<Record<string, string>> = {
  attack: "התקפה",
  spell: "לחש",
  enchantment: "הקסם",
  hex: "קללה",
  signet: "חותם",
  shout: "קריאה",
  stance: "עמידה",
  preparation: "הכנה",
  glyph: "גליף",
  chant: "מזמור",
  echo: "הד",
  "weapon-spell": "לחש נשק",
  "nature-ritual": "טקס טבע",
  "binding-ritual": "טקס כבילה",
  ward: "לחש מגן",
  well: "לחש באר",
  "item-spell": "לחש פריט",
  trap: "מלכודת",
  "pet-attack": "התקפת חיית לוויה",
  form: "צורה",
  skill: "מיומנות",
  elite: "מיומנות עילית",
};

/** A skill type id as its Hebrew noun; anything else passes, its hyphens spaced. */
function spaced(word: string): string {
  return SKILL_NOUN[word] ?? word.replaceAll("-", " ");
}

const DAMAGE_STEM: Record<DamageKind, string> = {
  slashing: "חיתוך",
  piercing: "דקירה",
  blunt: "הלם",
  fire: "אש",
  cold: "קור",
  lightning: "ברק",
  earth: "אדמה",
  chaos: "כאוס",
  dark: "אופל",
  holy: "קודש",
  shadow: "צל",
  typeless: "",
};

function typeWord(type: DamageKind): string {
  return type === "typeless" ? "" : ` ${DAMAGE_STEM[type]}`;
}

/** A damage stem said by `typeWord` put to its noun: "נזק אש", "נזק". */
function damageOf(stem: string): string {
  const word = stem.trim();
  if (word in DAMAGE_STEM) {
    return damageNoun(word as DamageKind);
  }
  return word === "" ? "נזק" : `נזק ${word}`;
}

function damageNoun(type: DamageKind): string {
  return type === "typeless" ? "נזק" : `נזק ${DAMAGE_STEM[type]}`;
}

/** Damage named by id, the two broad kinds included. */
function damageNamed(type: DamageKind | "elemental" | "physical"): string {
  return type === "physical" ? "נזק פיזי" : type === "elemental" ? "נזק יסודות" : damageNoun(type);
}

/** A weapon of a damage type: "נשק אש". */
function weaponOf(type: string): string {
  const stem = type in DAMAGE_STEM ? DAMAGE_STEM[type as DamageKind] : type;
  return `נשק ${stem}`;
}

const NEEDED_WEAPON: Record<Weapon, string> = {
  axe: "גרזן",
  sword: "חרב",
  hammer: "פטיש",
  daggers: "פגיונות",
  scythe: "חרמש",
  spear: "חנית",
  bow: "קשת",
  melee: "נשק תגרה",
};

/** A weapon as the second half of "התקפת ___". */
const WEAPON_WORD: Record<Weapon, string> = {
  axe: "גרזן",
  sword: "חרב",
  hammer: "פטיש",
  daggers: "פגיון",
  scythe: "חרמש",
  spear: "חנית",
  bow: "קשת",
  melee: "תגרה",
};

function wielding(weapon: Weapon | undefined): string {
  return weapon === undefined ? "" : ` עם ${NEEDED_WEAPON[weapon]} ביד`;
}

function weaponAttacks(weapon: Weapon | undefined): string {
  return weapon === undefined ? "התקפות" : `התקפות ${WEAPON_WORD[weapon]}`;
}

function attackSkills(weapon: Weapon | undefined): string {
  return weapon === undefined
    ? "מיומנויות התקפה"
    : weapon === "melee"
      ? "מיומנויות התקפת תגרה"
      : `מיומנויות התקפה ב${NEEDED_WEAPON[weapon]}`;
}

const CHAIN_ONE: Record<ChainKind, string> = {
  lead: "התקפה פותחת",
  "off-hand": "התקפת יד שנייה",
  dual: "התקפה כפולה",
};

const CHAIN_MANY: Record<ChainKind, string> = {
  lead: "התקפות פותחות",
  "off-hand": "התקפות יד שנייה",
  dual: "התקפות כפולות",
};

const TYPE_TEXT: Words["typeText"] = {
  attack: "התקפה.",
  spell: "לחש.",
  enchantment: "לחש הקסם.",
  hex: "לחש קללה.",
  signet: "חותם.",
  shout: "קריאה.",
  stance: "עמידה.",
  preparation: "הכנה.",
  glyph: "גליף.",
  chant: "מזמור.",
  echo: "הד.",
  "weapon-spell": "לחש נשק.",
  "nature-ritual": "טקס טבע.",
  "binding-ritual": "טקס כבילה.",
  ward: "לחש מגן.",
  well: "לחש באר.",
  "item-spell": "לחש פריט.",
  trap: "מלכודת.",
  "pet-attack": "התקפת חיית לוויה.",
  form: "צורה.",
  skill: "מיומנות.",
};

/** A skill type as a noun mid-line: "לחש הקסם". */
function typeName(type: SkillKind): string {
  return TYPE_TEXT[type].replace(/\.$/, "");
}

/** A type's own noun, for "שאינה קללה". */
const TYPE_STEM: Record<SkillKind, string> = {
  attack: "התקפה",
  spell: "לחש",
  enchantment: "הקסם",
  hex: "קללה",
  signet: "חותם",
  shout: "קריאה",
  stance: "עמידה",
  preparation: "הכנה",
  glyph: "גליף",
  chant: "מזמור",
  echo: "הד",
  "weapon-spell": "לחש נשק",
  "nature-ritual": "טקס טבע",
  "binding-ritual": "טקס כבילה",
  ward: "לחש מגן",
  well: "לחש באר",
  "item-spell": "לחש פריט",
  trap: "מלכודת",
  "pet-attack": "התקפת חיית לוויה",
  form: "צורה",
  skill: "מיומנות",
};

/** An attribute scope word in Hebrew: "ראשית", "יסודות", or a name. */
function scopeWord(scope: string): string {
  return scope === "primary" ? "ראשית" : scope === "elemental" ? "יסודות" : scope;
}

/** The heads a run of skill words can end on, longest first. */
const HEADS = [
  ...new Set([
    ...Object.values(SKILL_NOUN),
    ...Object.values(TYPE_STEM),
    ...Object.values(TYPE_TEXT).map((text) => text.replace(/\.$/, "")),
  ]),
].sort((a, b) => b.length - a.length);

const NOT_MARK = "שאינה־";

/**
 * A run of skill words, said in English order ("non-hex elite Mesmer
 * skill"), as one Hebrew noun phrase, its head first: "מיומנות עילית
 * Mesmer שאינה קללה". A type before "מיומנות" is the head itself.
 */
function skillWords(words: string): string {
  let rest = words.trim();
  let not = "";
  const negated = new RegExp(`(?:^|\\s)${NOT_MARK}(\\S+)`).exec(rest);
  if (negated !== null) {
    not = (negated[1] ?? "").replaceAll("־", " ");
    rest = rest.replace(negated[0], "").trim();
  }
  if (rest === "מיומנות" || rest.endsWith(" מיומנות")) {
    rest = rest.slice(0, -"מיומנות".length).trim();
  }
  let head = "מיומנות";
  for (const candidate of HEADS) {
    if (rest === candidate || rest.endsWith(` ${candidate}`)) {
      head = candidate;
      rest = rest.slice(0, -candidate.length).trim();
      break;
    }
  }
  const modifiers = rest
    .replace(/\bprimary\b/g, "ראשית")
    .replace(/\belemental\b/g, "יסודות")
    .trim();
  const negation = not === "" ? "" : ` ${isFem(head) ? "שאינה" : "שאינו"} ${not}`;
  return `${head}${modifiers === "" ? "" : ` ${modifiers}`}${negation}`;
}

/** Pronoun endings of the third person, and the second person's. */
const PRONOUNS: readonly (readonly [string, string])[] = [
  ["עליו", "עליך"],
  ["שלו", "שלך"],
  ["לו", "לך"],
  ["אותו", "אותך"],
  ["ממנו", "ממך"],
  ["בו", "בך"],
  ["אליו", "אליך"],
  ["עצמו", "עצמך"],
  ["הוא", "אתה"],
];

/**
 * A 3rd-person phrase said to its holder: Hebrew's present tense does
 * not change for "you", only the pronouns do.
 */
function secondPerson(phrase: string): string {
  return PRONOUNS.reduce(
    (text, [third, second]) =>
      text.replace(new RegExp(`(^|[\\s(])${third}(?=$|[\\s,.;:)])`, "g"), `$1${second}`),
    phrase,
  );
}

/** A `conditionText` with "היעד" made "אתה", its pronouns following. */
function yourCondition(text: string): string {
  const match = /^אם היעד (.*)$/.exec(text);
  if (match === null) {
    return text;
  }
  return `אם אתה ${secondPerson(match[1] ?? "")}`;
}

/**
 * An `if`'s line said the other way round: "אם היעד נושא הקסם" becomes
 * "אם היעד לא נושא הקסם"; in Hebrew the "לא" stands before the predicate.
 */
function negatedText(text: string): string {
  const none = /^אם אין (.*)$/.exec(text);
  if (none !== null) {
    return `אם יש ${none[1] ?? ""}`;
  }
  const some = /^אם יש (.*)$/.exec(text);
  if (some !== null) {
    return `אם אין ${some[1] ?? ""}`;
  }
  const no = /^אם (היעד|אתה|הוא) (?:לא|אינו) (.*)$/.exec(text);
  if (no !== null) {
    return `אם ${no[1] ?? ""} ${no[2] ?? ""}`;
  }
  const plainIf = /^אם (היעד|אתה|הוא) (.*)$/.exec(text);
  if (plainIf !== null) {
    return `אם ${plainIf[1] ?? ""} לא ${plainIf[2] ?? ""}`;
  }
  return `אלא אם ${text.replace(/^אם /, "")}`;
}

/** A share as GW1 words it: "מחצית", or "25%"; the entry adds "מ". */
function share(fraction: number): string {
  return fraction === 0.5 ? "מחצית" : `${String(Math.round(fraction * 100))}%`;
}

/** "מחצית הנזק", "25% מהנזק". */
function shareOf(fraction: number, whole: string): string {
  return fraction === 0.5 ? `מחצית ${whole}` : `${share(fraction)} ${prefixed("מ", whole)}`;
}

function damageTaken(multiplier: number): string {
  if (multiplier === 2) {
    return "כפול";
  }
  if (multiplier === 0.5) {
    return "חצי";
  }
  return `${String(Math.round(multiplier * 100))}%`;
}

const TRIGGER_WHEN: Words["triggerWhen"] = {
  "bearer-casts-spell": "מטיל לחש",
  "bearer-attacks": "תוקף",
  "bearer-attack-begins": "תוקף",
  "bearer-uses-skill": "משתמש במיומנות",
  "bearer-applies-hex": "מטיל קללה",
  "bearer-hits": "פוגע בהתקפה",
  "bearer-fails-to-hit": "מחטיא",
  "bearer-takes-physical-damage": "סופג נזק פיזי",
  "bearer-takes-elemental-damage": "סופג נזק יסודות",
  "bearer-takes-damage": "סופג נזק",
  "bearer-takes-damage-from-foe": "סופג נזק או גניבת חיים מאויב",
  "bearer-health-drops-below": "יורד מתחת לסף חיים בגלל נזק",
  "bearer-fatal-damage-negated": "ניצל מנזק קטלני",
  "bearer-hit-by-attack": "נפגע מהתקפה של אויב",
  "bearer-targeted-by-foe": "נבחר כמטרה ללחש או להתקפה של אויב",
  "bearer-healed-by-skill": "נרפא על ידי מיומנות",
  "bearer-blocks-melee": "חוסם התקפת תגרה",
  "bearer-blocks-projectile": "חוסם התקפת קליע",
  "bearer-blocks": "חוסם",
  "bearer-interrupted": "נקטע",
  "bearer-knocked-down": "מופל",
  "bearer-sacrifices-health": "מקריב חיים",
  "bearer-knockdown-prevented": "ניצל מהפלה",
  "bearer-gains-hex-or-enchantment": "מקבל קללה או הקסם",
  "bearer-gains-enchantment": "מקבל הקסם",
  "bearer-loses-enchantment": "מאבד הקסם",
  "bearer-loses-condition": "מאבד פגע",
  "bearer-creates-creature": "יוצר יצור",
  "bearer-gains-condition": "מקבל פגע חדש",
  "bearer-chant-or-shout-ends": "מאבד מזמור או קריאה שמסתיימים עליו",
  "bearer-energy-empty": "נשאר בלי אנרגיה",
  "bearer-energy-drops-empty": "יורד ל-0 אנרגיה",
  "source-targets-bearer": "נבחר כמטרה למיומנות שלך",
  "source-bearer-apart": "רחוק ממך",
  "bearer-dies": "מת",
  ends: "מסתיים",
  "ends-early": "מסתיים לפני הזמן",
  expires: "פג",
};

/** A radius table in Hebrew: the radii are the game's, only the words change. */
function inHebrew(
  table: ReadonlyMap<number, string>,
  hebrew: Readonly<Record<string, string>>,
): ReadonlyMap<number, string> {
  return new Map([...table].map(([radius, english]) => [radius, hebrew[english] ?? english]));
}

const AREA_TEXT = inHebrew(EN_WORDS.areaText, {
  adjacent: "בצמידות",
  nearby: "בקרבת מקום",
  "in the area": "באזור",
  "in earshot": "בטווח שמיעה",
  "in compass range": "בטווח המצפן",
});

const EARSHOT = "בטווח שמיעה";

const AREA_AROUND_TARGET = inHebrew(EN_WORDS.areaAroundTarget, {
  "adjacent to it": "בצמידות ליעד",
  "nearby it": "בקרבת היעד",
  "in the area around it": "באזור שסביב היעד",
  "in earshot of it": "בטווח שמיעה מהיעד",
});

const AREA_AROUND_CREATED = inHebrew(EN_WORDS.areaAroundCreated, {
  "adjacent to that creature": "בצמידות לאותו יצור",
  "near that creature": "בקרבת אותו יצור",
  "in earshot of that creature": "בטווח שמיעה מאותו יצור",
});

/** Where round you, said with "you": "בקרבתך". */
const AREA_OF_YOU = inHebrew(EN_WORDS.areaText, {
  adjacent: "בצמידות אליך",
  nearby: "בקרבתך",
  "in the area": "באזור שסביבך",
  "in earshot": "בטווח שמיעה ממך",
  "in compass range": "בטווח המצפן ממך",
});

/** Each area word said round someone named. */
const AROUND: Readonly<Record<string, (who: string) => string>> = {
  בצמידות: (who) => `בצמידות ${prefixed("ל", who)}`,
  "בקרבת מקום": (who) => `בקרבת ${who}`,
  באזור: (who) => `באזור שסביב ${who}`,
  "בטווח שמיעה": (who) => `בטווח שמיעה ${prefixed("מ", who)}`,
  "בטווח המצפן": (who) => `בטווח המצפן ${prefixed("מ", who)}`,
};

const AURA_WHO: Words["auraWho"] = {
  all: "יצורים שאינם רוחות",
  allies: "בני ברית שאינם רוחות",
  foes: "אויבים שאינם רוחות",
};

const AREA_WHO: Words["areaWho"] = {
  enemies: "אויבים",
  allies: "בני ברית",
  all: "כולם",
};

const SPLASH_SIDE: Words["splashSide"] = {
  foes: "אויבים",
  "foe-creatures": "יצורים אויבים",
  "foe-minions": "משרתים אויבים",
  allies: "בני ברית",
  "non-spirit-allies": "בני ברית שאינם רוחות",
  party: "חברי החבורה",
  "own-spirits": "הרוחות שלך",
  "own-minions": "המשרתים האחרים שלך",
  "allied-minions": "משרתים של בני ברית",
};

const TARGET_TEXT: Words["targetText"] = {
  self: "עצמך",
  "single-enemy": "אויב אחד",
  "single-ally": "בן ברית אחד",
  "single-other-ally": "בן ברית אחר",
  "single-any": "מטרה כלשהי",
  "single-dead-ally": "בן ברית מת",
  "allied-spirit": "רוח של בן ברית",
  "enemy-spirit": "רוח של אויב",
  "enemy-minion": "משרת של אויב",
  "own-minion": "אחד המשרתים שלך",
  "allied-minion": "משרת של בן ברית",
  "allied-summoned-creature": "יצור מזומן של בן ברית",
  "single-ally-not-spirit": "בן ברית אחד, לא רוח",
  companion: "חיית הלוויה שלך",
  "living-companion": "חיית הלוויה החיה שלך",
};

const TARGETS_WORDS: Words["targetsWords"] = {
  ally: "בן ברית",
  "other-ally": "בן ברית אחר",
  foe: "אויב",
};

const YOUR_NEXT_SKILL = "בפעם הבאה שאתה משתמש במיומנות";
const NEXT_SKILL = "בפעם הבאה שהוא משתמש במיומנות";
const DROPPED = "כשהוא מושלך";

function within(radius: number, radius2: string): string {
  return AREA_TEXT.get(radius) ?? `בטווח ${radius2}`;
}

/** An area word said round someone: "בקרבת הנושא". */
function around(where: string, who: string): string {
  if (who === "אתה") {
    for (const [radius, text] of AREA_TEXT) {
      const near = AREA_OF_YOU.get(radius);
      if (text === where && near !== undefined) {
        return near;
      }
    }
    return `${where} סביבך`;
  }
  const said = AROUND[where];
  return said === undefined ? `${where} סביב ${who}` : said(who);
}

/** "אויבים בצמידות" said round someone: "אויבים בצמידות לאותה מטרה". */
function aroundTail(phrase: string, who: string): string {
  for (const text of AREA_TEXT.values()) {
    if (phrase.endsWith(` ${text}`)) {
      return `${phrase.slice(0, -text.length)}${around(text, who)}`;
    }
  }
  return `${phrase} סביב ${who}`;
}

function aroundYou(where: string): string {
  return around(where, "אתה");
}

function withinOfYou(radius: number, radius2: string): string {
  return AREA_OF_YOU.get(radius) ?? `בטווח ${radius2} ממך`;
}

/** "בפעם הבאה שאתה חוסם התקפת תגרה" answered as "אם זו התקפת תגרה". */
function blockAnswer(text: string): string {
  return text.replace(
    /^בפעם הבאה ש(?:אתה|הוא) חוסם (.+)$/,
    (_, noun: string) => `אם ${isFem(noun) ? "זו" : "זה"} ${noun}`,
  );
}

/** "אויבים אחרים", but "המשרתים האחרים שלך": a possessive keeps the article. */
function others(side: string): string {
  if (side.endsWith(" שלך")) {
    if (side.includes(" האחרים ")) {
      return side;
    }
    const noun = side.slice(0, -" שלך".length);
    return `${noun} ${isFem(noun.replace(/^ה/, "")) ? "האחרות" : "האחרים"} שלך`;
  }
  const [first = "", ...rest] = side.split(" ");
  const fem = isFem(first);
  return [first, fem ? "אחרות" : "אחרים", ...rest].join(" ");
}

const OTHER_SKILLS: Readonly<Record<string, string>> = {
  attack: "מיומנויות ההתקפה",
  signet: "החותמות",
};

const COUNTED: Readonly<Record<string, string>> = {
  enchantment: "הקסם",
  hex: "קללה",
  condition: "פגע",
};

const counted = (text: string): string =>
  text.replace(/\b(enchantment|hex|condition)\b/g, (word) => COUNTED[word] ?? word);

/** "+30 אש שריון" as "+30 שריון מפני נזק אש". */
const kindedArmor = (text: string): string =>
  text.replace(/^(\S+) (\S+) שריון$/, (whole, amount: string, kind: string) =>
    kind === "פיזי"
      ? `${amount} שריון מפני נזק פיזי`
      : kind === "יסודות"
        ? `${amount} שריון מפני נזק יסודות`
        : kind in DAMAGE_STEM
          ? `${amount} שריון מפני ${damageNoun(kind as DamageKind)}`
          : whole,
  );

/** A "מרפא ב-50" or "מרפא את בעליו ב-50" as the bare amount of health. */
function healedAmount(text: string): string {
  const amount = text.replace(/^מרפא (?:את בעליו )?(?:ב-)?/, "");
  return /(^|\s)חיים($|\s)/.test(amount) ? amount : `${amount} חיים`;
}

/** "כל הקללות", "2 קללות", "קללה אחת". */
function countedNoun(count: string, count2: number | "all", category: Category): string {
  if (count === "all" || count2 === "all") {
    return `כל ${definite(CATEGORY[category].many)}`;
  }
  return count2 === 1 && count === "1"
    ? oneOf(CATEGORY[category].one)
    : `${count} ${categoryNoun(count2, category)}`;
}

/** The plural kinds a name can stand before, longest first. */
const KINDS = [
  ...PLURALS.keys(),
  ...Object.values(WEAPON_WORD).map((weapon) => `התקפות ${weapon}`),
  "התקפות פיזיות",
].sort((a, b) => b.length - a.length);

/**
 * "Ritualist קללות", said in the core's English order, split into its
 * kind and the name before it, for Hebrew's "קללות Ritualist".
 */
function splitKind(text: string): readonly [string, string] {
  const said = text.trim();
  for (const kind of KINDS) {
    if (said.endsWith(` ${kind}`)) {
      return [kind, said.slice(0, -kind.length - 1)];
    }
  }
  return [said, ""];
}

/** A disable said of a masculine plural: "מושבתים". */
function masculine(time: string): string {
  return time.replace(/^מושבתות/, "מושבתים");
}

/** The whose of a count, said after its nouns: "הקללות שלך". */
function whoseLast(text: string): string {
  const match = /^(שלך|של היעד) (.+)$/.exec(text);
  if (match === null) {
    return text;
  }
  return `${definite(match[2] ?? "")} ${match[1] ?? ""}`;
}

/** Marks an own-skill modifier line carries until `settled` puts it in Hebrew order. */
const WHOSE_END = "\u0013";
const KIND_OPEN = "\u0014";
const KIND_CLOSE = "\u0015";
const HALF_RANGED = "קצרי טווח";

/**
 * A status line with its own-skill modifiers put in Hebrew order, the
 * noun before whose it is: "אצלך\u0013 נזיר \u0014לחשים\u0015" ->
 * "אצלך לחשים של נזיר". Any mark left goes.
 */
function settled(text: string): string {
  return text
    .replace(
      new RegExp(
        `${WHOSE_END} ?([^${WHOSE_END}${KIND_OPEN}]*?) ?${KIND_OPEN}([^${KIND_CLOSE}]*)${KIND_CLOSE}`,
        "g",
      ),
      (_, mods: string, kind: string) => {
        const half = mods.includes(HALF_RANGED);
        const owners = mods.replace(HALF_RANGED, "").trim();
        return ` ${kind}${half ? ` ${HALF_RANGED}` : ""}${owners === "" ? "" : ` של ${owners}`}`;
      },
    )
    .replace(new RegExp(`[${WHOSE_END}${KIND_OPEN}${KIND_CLOSE}]`, "g"), "")
    .replace(/ {2,}/g, " ");
}

/** A creature a skill makes that is not named after it: a minion, a pet. */
const CREATURE: Readonly<Record<string, string>> = {
  Wolf: "זאב",
  "Bone Horror": "זוועת עצמות",
  "Bone Fiend": "שד עצמות",
  "Bone Minion": "משרת עצמות",
  "Vampiric Horror": "זוועה ערפדית",
  "Flesh Golem": "גולם בשר",
  "Shambling Horror": "זוועה מדדה",
  "Jagged Horror": "זוועה משוננת",
  Fury: "רוח הזעם",
};

function creature(name: string): string {
  return CREATURE[name] ?? name;
}

export default {
  capitalize: same,
  lowerAll: same,
  spaced,
  typeName,
  typeFirstWord: (type) => TYPE_STEM[type],
  blockAnswerWording: blockAnswer,
  loseWording: (text, fromSource, bearerIsFoe) =>
    text
      .replace(
        /^האויב שבמטרה מאבד/,
        fromSource ? "אתה מאבד" : bearerIsFoe ? "הוא מאבד" : "אתה מאבד",
      )
      .replace(/נקודת אנרגיה שיש לו/, "נקודת אנרגיה שיש לך"),
  bearerWording: (text, bearerIsCaster) =>
    text
      .replace(/^היעד מקבל/, "הוא מקבל")
      .replace(/^היעד מאבד/, bearerIsCaster ? "אתה מאבד" : "הוא מאבד"),
  ifItWording: (text) => text.replace(/^אם היעד/, "אם הוא"),
  gainWording: healedAmount,
  loseTargetWording: (text) => text.replace(/^היעד מאבד/, "מאבדים"),
  stealsWording: (text) => text.replace(/^גונב/, "גונבים"),
  returnedWording: (text) => text.replace(/^מחיה את היעד/, "קמים לתחייה"),
  yourMinionsWording: (text) => text.replace(/^המשרתים האחרים שלך/, "המשרתים שלך"),
  // Said after those a splash reaches, whole: "(רק מי שתוקף)".
  onlyIfWording: (text) => {
    const match = /^אם היעד (.*)$/.exec(text);
    return match === null
      ? `(${text})`
      : `(רק מי ש${(match[1] ?? "").replaceAll(" או היעד ", " או ").replaceAll(" וגם היעד ", " וגם ")})`;
  },
  splashOnlyClause: (condition) => (condition === "" ? "" : ` ${condition}`),
  eachOfWording: (reached, condition) => (condition === "" ? reached : `${reached} ${condition}`),
  requiresWording: (text) => text.replace(/^אם /, "רק אם "),
  requirementWording: (text) => (text.startsWith("אם ") ? `רק ${text}` : text),
  requirementLine: (text) => text.replace(/\.$/, ""),
  anyOfWording: (texts) => {
    const [first, ...rest] = texts;
    return [first ?? "אף פעם", ...rest.map((text) => text.replace(/^אם /, ""))].join(" או ");
  },
  allOfWording: (texts) => {
    const [first, ...rest] = texts;
    return [first ?? "תמיד", ...rest.map((text) => text.replace(/^אם /, ""))].join(" וגם ");
  },
  seconds,
  blockedAttacks: { all: "התקפות", melee: "התקפות תגרה", projectile: "קליעים" },
  blockedAttack: { all: "התקפה", melee: "התקפת תגרה", projectile: "קליע" },
  damageTaken,
  triggerWhen: TRIGGER_WHEN,
  secondPerson,
  arrowsWhen: { "bearer-hits": "פוגעים", "bearer-fails-to-hit": "מחטיאים" },
  chantOrShoutEnds: "בכל פעם שמזמור או קריאה מסתיימים עליו",
  energyEmpty: "אם האנרגיה שלו מגיעה ל-0",
  dropped: DROPPED,
  targetsWords: TARGETS_WORDS,
  nextSkill: NEXT_SKILL,
  yourNextSkill: YOUR_NEXT_SKILL,
  creates: "בכל פעם שאתה יוצר יצור",
  areaAroundCreated: AREA_AROUND_CREATED,
  nextSkillKind: {
    "attack-skill": ["מיומנות התקפה", "מיומנויות התקפה"],
    spell: ["לחש", "לחשים"],
    hex: ["קללה", "קללות"],
    signet: ["חותם", "חותמות"],
    "signet-at-foe": ["חותם נגד אויב", "חותמות נגד אויב"],
    "shout-or-chant": ["קריאה או מזמור", "קריאות או מזמורים"],
    any: ["מיומנות", "מיומנויות"],
  },
  lowerFirst: same,
  aCategory,
  negatedText,
  yourCondition,
  typeWord,
  splashSide: SPLASH_SIDE,
  auraWho: AURA_WHO,
  groundAnchorText: {
    caster: "במקום שבו אתה עומד",
    corpse: "במקום הגופה",
    target: "במקום שבו עומדת המטרה שלך",
  },
  share,
  categoryNoun,
  weaponText: {
    axe: "התקפת גרזן",
    sword: "התקפת חרב",
    hammer: "התקפת פטיש",
    daggers: "התקפת פגיון",
    scythe: "התקפת חרמש",
    spear: "התקפת חנית",
    bow: "התקפת קשת",
    melee: "התקפת תגרה",
  },
  chainRoleText: {
    lead: "התקפה פותחת.",
    "off-hand": "התקפת יד שנייה.",
    dual: "התקפה כפולה.",
  },
  followsText: {
    lead: "חייבת לבוא אחרי התקפה פותחת.",
    "off-hand": "חייבת לבוא אחרי התקפת יד שנייה.",
    dual: "חייבת לבוא אחרי התקפה כפולה.",
  },
  neededWeapon: NEEDED_WEAPON,
  weaponWord: WEAPON_WORD,
  typeText: TYPE_TEXT,
  areaText: AREA_TEXT,
  areaAroundTarget: AREA_AROUND_TARGET,
  targetText: TARGET_TEXT,
  areaWho: AREA_WHO,
  s: () => " שנ׳",
  onTarget: () => "על היעד",
  composedLastsAtBase: (p) => (p.lasts === p.at ? p.base : `${seconds(p.lasts)} (${p.base})`),
  attributes: (p) => `תכונות ${p.name}`,
  attributes2: () => "תכונות",
  attributePrimaryS: (p) =>
    p.scope === "primary" ? "התכונה הראשית" : `תכונות ${scopeWord(p.scope)}`,
  setTo: (p) => `${p.scope} מוגדרות ל-${p.rank}`,
  allAttributes: () => "כל התכונות",
  toAllAllAttributes: (p) => `${p.amount} ${attach("ל", p.value)}`,
  renewedWheneverAChantOrShoutEnds: (p) =>
    `מתחדש בכל פעם שמזמור או קריאה מסתיימים ${p.selfOnly ? "עליך" : "עליו"}`,
  renewedWheneverYouCastItCastsA: (p) => `מתחדש בכל פעם ש${p.selfOnly ? "אתה" : "הוא"} מטיל לחש`,
  reappliedWheneverYouCastItCastsA: (p) =>
    `מוטל מחדש בכל פעם ש${p.selfOnly ? "אתה" : "הוא"} מטיל לחש על אויב`,
  renewedWheneverYouTakeItTakesElemental: (p) =>
    `מתחדש בכל פעם ש${p.selfOnly ? "אתה" : "הוא"} סופג נזק יסודות`,
  renewedWheneverAnEnchantmentOnYouIt: (p) =>
    `מתחדש בכל פעם שהקסם ${p.selfOnly ? "עליך" : "עליו"} מסתיים`,
  gainAdrenalineFasterSlower: (p) =>
    `צובר אדרנלין ${p.faster > 0 ? "מהר" : "לאט"} יותר ב-${p.shown}`,
  onTheBearerExpireFaster: (p) => `${p.what} על הנושא פגים מהר יותר ב-${p.stat}`,
  enchantmentsAndStances: () => "הקסמים ועמידות",
  enchantments: () => "הקסמים",
  stances: () => "עמידות",
  yourAttacksAgainstItHaveCriticalChance: (p) =>
    `להתקפות שלך נגדו יש ${p.criticalChanceBonus}% סיכוי למכה קריטית`,
  armorAgainstYourAttacksWhileItHas: (p) =>
    `${p.armorModifier} שריון נגד ההתקפות שלך${p.onlyWhileNoOtherHex ? ", כל עוד אין עליו קללות אחרות" : ""}`,
  youTheBearer: (p) => (p.selfOnly ? "אתה" : "הנושא"),
  endsIfYouEndsIfTheBearer: (p) =>
    p.selfOnly ? `מסתיים אם אתה ${secondPerson(p.phrase)}` : `מסתיים אם הנושא ${p.phrase}`,
  healthDegeneration: (p) => `−${p.healthPips} ניוון חיים`,
  healthRegeneration: (p) => `+${p.healthPips} התחדשות חיים`,
  healthRegenerationForEachEnchantmentOnYou: (p) =>
    `+${p.pips} התחדשות חיים על כל הקסם עליך (עד ${p.max})`,
  energyDegeneration: (p) => `−${p.energyPips} ניוון אנרגיה`,
  energyRegeneration: (p) => `+${p.energyPips} התחדשות אנרגיה`,
  healthLostPerSkill: (p) => `−${p.amount} חיים על כל מיומנות בשימוש`,
  healthRegenerationForEachConditionOnYou: (p) =>
    `${p.healthPipsPerCondition} התחדשות חיים על כל פגע עליך`,
  health: () => "חיים",
  hex: () => "קללה",
  energy: () => "אנרגיה",
  condition: () => "פגע",
  regenerationForEachOnYou: (p) => `${p.pips} התחדשות ${p.what} על כל ${p.each} עליך`,
  armorWhileWielding: (p) => `${p.sign}${p.armorModifier} שריון${wielding(p.weapon)}`,
  armorWhileNotMoving: (p) => `${p.armorWhileStill} שריון כשהוא לא זז`,
  healthPerSecondWhileMoving: (p) => `${p.healthPerSecondWhileMoving} חיים לשנייה בזמן תנועה`,
  healthPerSecond: (p) => `+${p.healthPerSecond} חיים לשנייה`,
  healthPerSecondMoreInEarshotOf: (p) =>
    `עוד +${p.healthPerSecondNearSpirit} חיים לשנייה בטווח שמיעה מרוח`,
  spellsCastInEarshotOfASpirit: (p) =>
    `לחשים שמוטלים בטווח שמיעה מרוח נטענים מהר יותר ב-${p.faster}%`,
  chanceToDoubleStrikeWhileWielding: (p) => `+${p.chance}% סיכוי להכות פעמיים${wielding(p.weapon)}`,
  armorNotBelow: (p) => `−${p.amount} שריון (לא פחות מ-${p.floor})`,
  movesAtSpeed: (p) => `נע במהירות ${p.speed}%`,
  movesAtSpeedWhileEnchanted: (p) => `נע במהירות ${p.speed}% כל עוד יש עליו הקסם`,
  speedBoostsHaveNoEffect: () => "האצות מהירות לא משפיעות עליו",
  cannotGainAdrenaline: () => "לא יכול לצבור אדרנלין",
  whenThisEndsYouReturnToWhere: () => "כשזה מסתיים, אתה חוזר למקום שבו הטלת אותו",
  whenThisEndsYouShadowStepTo: (p) =>
    `כשזה מסתיים, אתה צועד בצללים אל בן הברית שעליו הטלת אותו, וכל המיומנויות שלך מושבתות למשך ${secondsOf(p.seconds)}`,
  ofAttacksMiss: (p) => `${p.attackMissChance}% מההתקפות מחטיאות`,
  maximumHealthAtMost: (p) => `−${p.fraction}% חיים מרביים (עד ${p.cap})`,
  maximumHealth: (p) => `+${p.maxHealthBonus} חיים מרביים`,
  maximumHealthPerEnchantment: (p) => `+${p.maxHealthBonusPerEnchantment} חיים מרביים לכל הקסם`,
  maximumEnergy: (p) => `+${p.maxEnergyBonus} אנרגיה מרבית`,
  maximumHealthPerPointOfMaximumEnergy: (p) => `+${p.per} חיים מרביים לכל נקודת אנרגיה מרבית`,
  yourMinionsDealDamage: (p) => `המשרתים שלך מסבים ${p.minionDamageBonus} נזק`,
  loseMaximumHealthEachTimeAMinion: (p) =>
    `מאבד ${p.minionHitHealthLossPercent}% מהחיים המרביים בכל פעם שאחד המשרתים שלך פוגע`,
  conditionsYouWouldReceiveGoToYour: () =>
    "פגעים שהיית מקבל עוברים במקום זאת למשרת הקרוב ביותר שלך",
  healing: (p) => `${p.more ? "+" : "−"}${p.change} ריפוי`,
  weaponDamage: (p) => `${p.change}% נזק נשק`,
  dealsDamage: (p) => `מסב ${p.more ? "+" : "−"}${p.change} נזק`,
  noDeathPenalty: () => "ללא עונש מוות",
  whenTheBearerDiesSoDoesIts: () => "כשהנושא מת, גם המטיל שלו מת",
  alliesYouResurrectReturnWithHealthAnd: (p) =>
    `בני ברית שאתה מחיה חוזרים עם +${p.health} חיים ו-+${p.energy} אנרגיה`,
  youDieTheBearerDiesWhenIt: (p) => (p.selfOnly ? "אתה מת כשזה מסתיים" : "הנושא מת כשזה מסתיים"),
  leavesAnExploitedCorpse: () => "משאיר גופה מנוצלת",
  takeFromPhysicalDamage: (p) => `סופג ${p.sign}${p.amount} מנזק פיזי`,
  elementalDamageTakenIsDamage: (p) =>
    `נזק יסודות שנספג הופך ל${damageNoun(p.elementalDamageTakenAs)}`,
  physicalDamageTakenIsDamage: (p) => `נזק פיזי שנספג הופך ל${damageNoun(p.physicalDamageTakenAs)}`,
  physicalDamageDealtIsDamage: (p) => `נזק פיזי שנגרם הופך ל${damageNoun(p.physicalDamageDealtAs)}`,
  elementalDamageDealtIsDamage: (p) =>
    `נזק יסודות שנגרם הופך ל${damageNoun(p.elementalDamageDealtAs)}`,
  takeFromSpiritsAttacks: (p) => `סופג ${p.damageFromSpiritAttacks} מהתקפות של רוחות`,
  attacksAttacksDealDamage: (p) =>
    `${weaponAttacks(p.weapon)} מסבות ${damageNoun(p.attackDamageType)}`,
  attacksHaveArmorPenetration: (p) => `להתקפות יש ${p.attackArmorPenetration}% חדירת שריון`,
  attacksAttacksDealLessMoreDamage: (p) =>
    `${weaponAttacks(p.weapon)} מסבות ${p.amount} נזק ${p.delta < 0 ? "פחות" : "יותר"}`,
  and: () => " ו",
  immuneToAnd: (p) => `חסין מפני ${p.names}`,
  setOnFire: () => "הצתה",
  or: () => " או ",
  cannotBeOr: (p) => `לא יכול לסבול ${attach("מ", p.names)}`,
  attacksFromAttacks: (p) =>
    `${p.adrenalineGain}${p.adrenalineGainFasterFrom === "attacks" ? " מהתקפות" : ""}`,
  yourEliteEliteSkillSUse: (p) =>
    `דרגת ${p.name} חלה על ${p.skillType === "elite" ? "מיומנויות העילית שלך" : yourMany(pluralNoun(spaced(p.skillType)))}`,
  uses: (p) => spaced(p.skillType),
  sUse: (p) => `${p.uses} ${pluralNoun(spaced(p.skillType))}`,
  yourNext: (p) => `דרגת ${p.name} חלה על ${yourNextOf(p.next)}`,
  spellsTakeAsLongToCast: (p) => `זמן ההטלה של לחשים ארוך פי ${p.castTimeMultiplier}`,
  skillsButAttacksTakeAsLongTo: (p) =>
    `זמן ההפעלה של מיומנויות שאינן התקפות ארוך פי ${p.skillActivationMultiplier}`,
  spellsAreInterruptedByAttacks: () => "לחשים נקטעים על ידי התקפות",
  slowerFaster: (p) => (p.attackDurationMultiplier > 1 ? "לאט יותר" : "מהר יותר"),
  attacksWhileWielding: (p) => `תוקף ${p.way} ב-${p.change}%${wielding(p.weapon)}`,
  conditionsYouApplyLastLongerWhileWielding: (p) =>
    `פגעים שאתה מטיל נמשכים ${p.longer}% יותר${wielding(p.weapon)}`,
  enchantmentsYouMaintainCostTheUpkeep: (p) =>
    `הקסמים שאתה מתחזק עולים פי ${p.upkeepMultiplier} בתחזוקה`,
  spellsThatCauseOvercastCauseMoreAs: (p) =>
    `לחשים שגורמים לעומס יתר גורמים ל-${p.overcastSurcharge} עומס יתר נוסף כשהם מושלמים`,
  arrowsMoveAsFast: (p) => `חצים עפים מהר פי ${p.projectileSpeedMultiplier}`,
  cannotCastSpells: () => "לא יכול להטיל לחשים",
  cannotAttack: () => "לא יכול לתקוף",
  cannotUseResurrectionSkills: () => "לא יכול להשתמש במיומנויות החייאה",
  cannotBeTheTargetOfEnemySpells: (p) =>
    p.whileCasting
      ? "לא יכול להיות מטרה ללחשי אויב בזמן שהוא מטיל לחשים"
      : "לא יכול להיות מטרה ללחשי אויב",
  cannotBeTheTargetOfSpells: () => "לא יכול להיות מטרה ללחשים",
  hostileSpellsTargetingYouFail: () => "לחשים עוינים שמכוונים אליך נכשלים",
  attacksAgainstYouMiss: () => "התקפות נגדך מחטיאות",
  strippedOfAllEnchantmentsAndCannotBe: () => "מאבד את כל ההקסמים ולא ניתן להקסים אותו",
  cannotBeTheTargetOfEnchantments: () => "לא יכול להיות מטרה להקסמים",
  cannotUseShoutsOrChants: () => "לא יכול להשתמש בקריאות או במזמורים",
  cannotUseSignets: () => "לא יכול להשתמש בחותמות",
  cannotBlockItsCasterSAttacks: () => "לא יכול לחסום את ההתקפות של המטיל",
  cannotBeBlockedByBlindedFoes: () => "אויבים מסונוורים לא יכולים לחסום אותו",
  cannotBlock: () => "לא יכול לחסום",
  renewedForSecondsIfMovingAsIt: (p) =>
    `מתחדש למשך ${secondsOf(p.renewsWhileMoving)} אם הוא בתנועה כשהיה אמור להסתיים`,
  cannotBeKnockedDown: () => "לא ניתן להפיל אותו",
  cannotBeKnockedDownByAFoe: () => "אויב לא יכול להפיל אותו",
  endsIfItPreventsAKnockdown: () => "מסתיים אם הוא מונע הפלה",
  youDoNotSufferExtraDamageFrom: () => "אתה לא סופג נזק נוסף מהתקפות קריטיות",
  cannotLandCriticalHits: () => "לא יכול להנחית מכות קריטיות",
  immuneToCriticalHits: () => "חסין מפני מכות קריטיות",
  spellsHaveDoubleTheDivineFavorBonus: (p) => `ללחשי ${p.attribute} יש בונוס כפול מחסד אלוהי`,
  attackSkillAttackSkills: (p) =>
    p.once
      ? p.attackSkillsOnly === true
        ? "מיומנות התקפה"
        : { all: "התקפה", melee: "התקפת תגרה", projectile: "קליע" }[p.against]
      : p.attackSkillsOnly === true
        ? "מיומנויות התקפה"
        : { all: "התקפות", melee: "התקפות תגרה", projectile: "קליעים" }[p.against],
  whileBelowHealth: (p) => ` כשהוא מתחת ל-${p.blockBelowHealth}% חיים`,
  whileUnderOr: (p) => ` בהשפעת ${p.value}`,
  fromFoesUnderOr: (p) => ` מאויבים בהשפעת ${p.value}`,
  whileAttacking: (p) => (p.blockWhileAttacking ? " בזמן תקיפה" : ""),
  blocksTheNextChanceToBlock: (p) =>
    p.once
      ? `חוסם את ${theNext(p.what)}${p.attacker}${p.below}${p.under}${p.attacking}`
      : `${p.chance}% סיכוי לחסום ${p.what}${p.attacker}${p.below}${p.under}${p.attacking}`,
  within: (p) => within(p.radius, p.radius2),
  alliesTo: (p) => `בני ברית ${around(p.around, p.bearer)}: ${p.status}`,
  whileWielding: (p) => wielding(p.weapon),
  whileHoldingAWeaponOtherThan: (p) => ` עם נשק שאינו ${NEEDED_WEAPON[p.not]} ביד`,
  againstFoesThatAreNotMoving: (p) =>
    p.criticalChanceBonusVersus === undefined ? "" : " נגד אויבים שלא זזים",
  criticalChance: (p) => `${p.chance}% סיכוי למכה קריטית${p.holding}${p.versus}`,
  gainEnergyPerCriticalHit: (p) => `מקבל ${p.energyPerCritical} אנרגיה לכל מכה קריטית`,
  wheneverYouSuccessfullyLandACriticalHit: (p) =>
    `בכל פעם שאתה מנחית מכה קריטית, אתה מקבל ${p.healthPerCritical} חיים`,
  refreshesEveryTimeYouLandACritical: () => "מתחדש בכל פעם שאתה מנחית מכה קריטית",
  theNextTimeYouLandACritical: (p) =>
    p.endsWhenFired ? "בפעם הבאה שאתה מנחית מכה קריטית" : "בכל פעם שאתה מנחית מכה קריטית",
  with: (p) => (p.weapon === undefined ? p.critical : `${p.critical} ב${NEEDED_WEAPON[p.weapon]}`),
  removeStatusFromYourTarget: (p) =>
    p.kind === "remove-status" ? `${p.when}: ${p.text} מהמטרה שלך` : `${p.when}: ${p.text}`,
  ifOneIsRemovedYouLoseEnergy: (p) =>
    `אם אחד מוסר, אתה מאבד ${p.energyIfRemoved} אנרגיה, אחרת זה מסתיים`,
  endsAfterIncomingAttackS: (p) =>
    isOne(p.endsAfterAttacks2)
      ? "מסתיים אחרי התקפה נכנסת אחת"
      : `מסתיים אחרי ${p.endsAfterAttacks} התקפות נכנסות`,
  endsAfterYourNextAttackSHit: (p) =>
    p.endsAfterAttackCount2 === 1
      ? "מסתיים אחרי ההתקפה הבאה שלך, בין אם היא פוגעת, מחטיאה או נחסמת"
      : `מסתיים אחרי ${p.endsAfterAttackCount} ההתקפות הבאות שלך, בין אם הן פוגעות, מחטיאות או נחסמות`,
  noEffectWhileUnderOr: (p) => `ללא השפעה בהשפעת ${p.suppressedWhileUnder}`,
  yourNextAttackSCannotBeBlocked: (p) =>
    p.unblockableAttacks2 === 1
      ? "לא ניתן לחסום את ההתקפה הבאה שלך"
      : `לא ניתן לחסום את ${p.unblockableAttacks} ההתקפות הבאות שלך`,
  attacksCannotBeBlocked: (p) => `לא ניתן לחסום ${weaponAttacks(p.weapon)}`,
  whileYouWieldAnAWeapon: (p) => `${p.hit}, כשאתה אוחז ב${weaponOf(p.weaponDamage)}`,
  forEachEnchantmentRemovedSCasterLoses: (p) =>
    `על כל הקסם של ${p.name} שמוסר, המטיל של ${p.name2} מאבד ${p.percentOfMax}% מהחיים המרביים שלו`,
  with2: (p) => (p.weapon === undefined ? "" : ` ב${NEEDED_WEAPON[p.weapon]}`),
  endsAfterHitS: (p) =>
    p.count2 === 1 ? `מסתיים אחרי פגיעה אחת${p.how}` : `מסתיים אחרי ${p.count} פגיעות${p.how}`,
  spellSpells: (p) => (p.one ? "לחש" : `${p.count} לחשים`),
  yourNextCostsCostLessEnergy: (p) =>
    `${yourNextOf(p.next)} ${p.one ? "עולה" : "עולים"} ${p.costReduction} אנרגיה פחות`,
  yourNextRechargesRechargeFaster: (p) =>
    `${yourNextOf(p.next)} ${p.one ? "נטען" : "נטענים"} מהר יותר ב-${p.rechargeFaster}%`,
  forYourNext: (p) => `עבור ${yourNextOf(p.next)}`,
  theirProjectilesMoveAsFast: (p) => `הקליעים שלהם עפים מהר פי ${p.projectileSpeedMultiplier}`,
  noOvercast: () => "ללא עומס יתר",
  spreadsToAdjacentCombatants: () => "מתפשט ללוחמים בצמידות",
  nextAttackSkillDamage: (p) => `מיומנות ההתקפה הבאה: ${p.condition}: +${p.more} נזק`,
  attacks: () => "תוקף",
  makesAMeleeAttack: () => "מבצע התקפת תגרה",
  moves: () => "זז",
  takesDamage: (p) => `סופג נזק ${p.damageTakenMultiplier}`,
  takesDamageFromTheNextAttack: (p) =>
    `סופג נזק ${damageTaken(p.attackDamageTakenMultiplier)} מההתקפה הבאה`,
  damageTaken2: (p) => `−${p.damageReduction} נזק נספג`,
  damageTakenPerRankOfAtMost: (p) =>
    `−${p.now} נזק נספג (${p.perRank} לכל דרגת ${p.attribute}, עד ${p.max})`,
  damageTakenMoreEachHit: (p) => `−${p.step} נזק נספג, עוד ${p.step} עם כל פגיעה`,
  theNextHitDealsLessDamage: (p) => `הפגיעה הבאה מסבה ${p.nextDamageReduction} נזק פחות`,
  damageTakenWhileCastingS: (p) =>
    `−${p.amount} נזק נספג בזמן הטלת ${pluralNoun(spaced(p.skillType))}`,
  lessDamage: (p) => `${p.value}% פחות ${damageNoun(p.type)}`,
  lessDamageFromFoesWithAHex: (p) => `${p.fraction}% פחות נזק מאויבים שנושאים קללה של ${p.name}`,
  lessDamageFromFoesSufferingFrom: (p) =>
    `${p.fraction}% פחות נזק מאויבים שסובלים ${attach("מ", p.name)}`,
  damageTakenFromFoesWithLessHealth: (p) =>
    `−${p.damageReductionFromWeakerFoe} נזק נספג מאויבים עם פחות חיים`,
  damageTakenFromFoesWithACondition: (p) =>
    `−${p.damageReductionFromConditionedFoe} נזק נספג מאויבים עם פגע`,
  lessDamageFromSpells: (p) => `${p.less}% פחות נזק מלחשים`,
  damageOverInASecondIsHealed: (p) => `נזק מעל ${p.cap} בשנייה אחת מרופא`,
  physicalItsPhysicalDamageTheDamageIt: (p) =>
    p.from === "physical" ? "הנזק הפיזי שלו" : "הנזק שהוא סופג מהתקפות",
  whichTakesLessOfIt: (p) => `, שסופג ממנו ${p.reduction} פחות`,
  goesToItsCaster: (p) => `${shareOf(p.fraction, p.hits)} עובר למטיל${p.less}`,
  theDamageYouTakeGoesToYour: (p) =>
    `${shareOf(p.redirectsDamageToMinion, "הנזק שאתה סופג")} עובר למשרת הקרוב ביותר שלך`,
  damageFromASingleHitIsCapped: (p) =>
    `נזק מפגיעה בודדת מוגבל ל-${p.maxDamageFractionPerHit}% מהחיים המרביים`,
  eachHitItCapsCostsTheCaster: (p) =>
    `כל פגיעה שהוא מגביל עולה למטיל ${p.casterEnergyPerReduction} אנרגיה, והוא מסתיים כשהמטיל לא יכול לשלם`,
  damageFromASingleAttackIsCapped: (p) =>
    `נזק מהתקפה בודדת מוגבל ל-${p.attackDamageCapFraction}% מהחיים המרביים`,
  lifeStolen: (p) => `−${p.lifeStealReduction} חיים נגנבים`,
  yourHealthSacrificesAreLarger: (p) => `הקרבות החיים שלך גדולות ב-${p.sacrificeMultiplier}%`,
  knockdownsLastAtLeastS: (p) => `הפלות נמשכות לפחות ${p.knockdownMinSeconds} שנ׳`,
  itsSpiritLosesHealthEachTime: (p) => `הרוח שלו מאבדת ${p.sourceLosesHealth} חיים בכל פעם`,
  reappliedAsItWouldEndWhileYou: (p) =>
    `מוטל מחדש כשהיה אמור להסתיים, כל עוד יש ${p.selfOnly ? "עליך" : "עליו"} קללה אחרת`,
  chantsAndShoutsLastLongerOnIt: (p) => `מזמורים וקריאות נמשכים עליו ${p.longer}% יותר`,
  attacksDealLessMoreDamage: (p) =>
    `התקפות מסבות ${p.attackDamageDelta} נזק ${p.attackDamageDelta2 < 0 ? "פחות" : "יותר"}`,
  movesFaster: (p) => `נע מהר יותר ב-${p.moveSpeedMultiplier}%`,
  healthRegenerationDegeneration: (p) =>
    `${p.healthPips} ${p.healthPips2 > 0 ? "התחדשות" : "ניוון"} חיים`,
  armor: (p) => `${p.armorModifier} שריון`,
  attacksFaster: (p) => `תוקף מהר יותר ב-${p.value}%`,
  aOr: (p) => categoryIds(p.categories),
  listComma: () => ", ",
  whileUnderOr2: (p) => `בהשפעת ${p.under}: ${p.gains}`,
  once: () => "פעם אחת",
  times: (p) => timesOf(p.stat),
  endsAfterItTakesEffect: (p) => `מסתיים אחרי שהשפיע ${p.times}`,
  theNextHexFailsAndItsCaster: (p) => `הקללה הבאה נכשלת, והמטיל שלה סופג ${p.damage} נזק`,
  theNextSpellItCastsAtFoe: (p) =>
    `הלחש הבא שהוא מטיל על ${p.on === "foe-targeted" ? "אויב" : "בן ברית"} נכשל: ${p.what}`,
  theNextTouchSkillsUsedAgainstYou: (p) =>
    `${p.failsFoeTouchSkills} מיומנויות המגע הבאות שמופעלות נגדך נכשלות`,
  foesWithinFoes: (p) => (p.area === undefined ? `אויבים בטווח ${p.radius}` : `אויבים ${p.area}`),
  moreEachSecond: (p) => `, עוד ${p.growth} בכל שנייה`,
  eachSecondItAndTakeDamage: (p) =>
    `בכל שנייה ${p.hitsBearer ? "הוא ו" : ""}${p.foes} סופגים ${p.damage} ${p.kind === "" ? damageOf("") : damageNoun(p.kind.trim() as DamageKind)}${p.more}`,
  second: () => "שנייה",
  seconds2: (p) => `${p.every} שניות`,
  everySecondSeconds: (p) =>
    p.value === "שנייה" ? `בכל שנייה: ${p.what}` : `כל ${p.value}: ${p.what}`,
  itsSpiritLosesHealthForEachOne: (p) => `הרוח שלו מאבדת ${p.amount} חיים על כל יצור שנפגע`,
  itsSpiritLosesHealthForEachOne2: (p) => `הרוח שלו מאבדת ${p.amount} חיים על כל יצור שנרפא`,
  everyAttack: () => "כל התקפה",
  theNextAttack: () => "ההתקפה הבאה",
  theNextAttacks: (p) => `${p.times} ההתקפות הבאות`,
  typelessAsDamage: (p) => (p.type === "typeless" ? "" : ` כ${damageNoun(p.type)}`),
  ofTheDamageOfThatHitIt: (p) =>
    `${p.share}% מהנזק של ${p.attacks} שפוגעות בו חוזר אל התוקף${p.kind}, עד ${p.max}`,
  eachAttackItLandsHasAChance: (p) =>
    `לכל התקפה שהוא מנחית יש ${p.chance}% סיכוי להסב את הנזק לעצמו במקום, עד ${p.max}`,
  theNextDamageOrLifeStealHeals: (p) =>
    `הנזק או גניבת החיים הבאים מרפאים במקום זאת אותה כמות, עד ${p.reversesNextDamage}`,
  theNextDamageIsNegatedAndIts: (p) =>
    `הנזק הבא מבוטל, והמקור שלו סופג במקום זאת אותה כמות, עד ${p.cap}`,
  meleeAttacksNeitherHitNorFailTo: (p) =>
    `התקפות תגרה לא פוגעות ולא מחטיאות, אלא כל אחת מסבה ${p.damage} נזק`,
  allDamageHealsForThatMuchInstead: (p) => `כל נזק מרפא במקום זאת אותה כמות, עד ${p.cap} לפגיעה`,
  theNextDamageOrLifeStealThat: (p) =>
    `הנזק או גניבת החיים הבאים שהיו הורגים ${p.selfOnly ? "אותך" : "אותו"} מבוטלים`,
  whenOneAllySIsSpentIt: () => "כשהוא מתכלה אצל בן ברית אחד, הוא מסתיים אצל כל השאר",
  gainMoreStrikeStrikesOfAdrenalinePer: (p) =>
    `מקבל ${p.extraStrikesPerHit} מכות אדרנלין נוספות לכל פגיעה`,
  skillsRechargeFaster: (p) => `מיומנויות נטענות מהר יותר ב-${p.skillRechargeFaster}%`,
  skillsCostMoreLessEnergy: (p) =>
    `מיומנויות עולות ${p.change}% ${p.change2 > 0 ? "יותר" : "פחות"} אנרגיה`,
  spellsAndBindingRitualsRechargeFaster: (p) => `לחשים וטקסי כבילה נטענים מהר יותר ב-${p.faster}%`,
  spellsRechargeFaster: (p) => `לחשים נטענים מהר יותר ב-${p.spellRechargeFaster}%`,
  bindingRitualsRechargeFaster: (p) => `טקסי כבילה נטענים מהר יותר ב-${p.faster}%`,
  enchantmentsRechargeFaster: (p) => `הקסמים של ${p.name} נטענים מהר יותר ב-${p.faster}%`,
  hexTheTargetSYour: (p) => `${p.category === "hex" ? "אצל היעד" : "אצלך"}${WHOSE_END}`,
  skillsHaveArmorPenetration: (p) => `למיומנויות של ${p.name} יש ${p.pierce}% חדירת שריון`,
  yourTheBearerSSkillsCannotBe: (p) =>
    `לא ניתן לקטוע את ${p.selfOnly ? "המיומנויות שלך" : "המיומנויות של הנושא"}`,
  theNextTimeYouWouldBeInterrupted: () => "בפעם הבאה שהיית נקטע, זה לא קורה",
  youCannotBeInterruptedEachTimeYou: (p) =>
    `לא ניתן לקטוע אותך; בכל פעם שזה היה קורה, אתה מאבד ${p.amount} אנרגיה, אחרת זה מסתיים`,
  youCannotBeInterruptedEachTimeYou2: (p) =>
    `לא ניתן לקטוע אותך; בכל פעם שזה היה קורה, אתה מאבד הקסם אחד של ${p.profession}, אחרת זה מסתיים`,
  conditionsOnExpireFaster: (p) => `פגעים על ${p.bearer} פגים מהר יותר ב-${p.faster}`,
  hexesOnExpireFaster: (p) => `קללות על ${p.bearer} פגות מהר יותר ב-${p.faster}%`,
  theNextHexOnLastsLonger: (p) =>
    `הקללה הבאה${p.of.trim() === "" ? "" : ` של ${p.of.trim()}`} על ${p.bearer} נמשכת ${p.longer} יותר`,
  hexesCastOnTakeAsLongTo: (p) => `זמן ההטלה של קללות על ${p.bearer} ארוך פי ${p.times}`,
  otherAlliesSpellsOnTakeAsLong: (p) =>
    `זמן ההטלה של לחשים של בני ברית אחרים על ${p.bearer} ארוך פי ${p.times}`,
  yourSpellsOnTakeAsLongTo: (p) => `זמן ההטלה של הלחשים שלך על ${p.bearer} ארוך פי ${p.times}`,
  enchantmentsCastOnCostLessEnergyMinimum: (p) =>
    `הקסמים שמוטלים על ${p.bearer} עולים ${p.less} אנרגיה פחות, לפחות 1`,
  hitsWithAnAttack: () => "פוגע בהתקפה",
  failsToHit: () => "מחטיא",
  hitsWithAnAttackSkill: () => "פוגע במיומנות התקפה",
  skillEffectEndsIfYouUseA: (p) =>
    p.selfOnly || p.category === "skill-effect"
      ? "מסתיים אם אתה משתמש במיומנות"
      : "מסתיים אם הנושא משתמש במיומנות",
  endsIfYouUseAnAdrenalSkill: () => "מסתיים אם אתה משתמש במיומנות אדרנלין",
  endsIfYouUseANonAdrenal: () => "מסתיים אם אתה משתמש במיומנות שאינה מיומנות אדרנלין",
  endsIfYouUseANonSkill: (p) => `מסתיים אם אתה משתמש במיומנות שאינה ${p.kind}`,
  endsIfYouUseAnAttackSkill: () => "מסתיים אם אתה משתמש במיומנות התקפה",
  endsIfYouUseASkillOn: () => "מסתיים אם אתה משתמש במיומנות עליו",
  endsIfYouUseASkillThat: (p) => `מסתיים אם אתה משתמש במיומנות שאינה ${p.NEXT_SKILL_KIND}`,
  hexHexedEnchanted: (p) => (p.category === "hex" ? "מקולל" : "מוקסם"),
  becomesOr: (p) => `הופך ${attach("ל", p.gained)}`,
  theBearerIsDestroyedWhenItExpires: () => "הנושא מושמד כשזה פג",
  theMinionsYouItTookBecomeMasterless: (p) =>
    `המשרתים ש${p.selfOnly ? "השתלטת" : "הוא השתלט"} עליהם נותרים ללא אדון כשזה מסתיים`,
  whenTheBearerDiesRisesWhereIt: (p) =>
    p.masterless === true
      ? `כשהנושא מת, ${p.stands} קם ללא אדון במקום שבו נפל`
      : `כשהוא מת, ${p.stands} קם במקומו`,
  composedKindBoundWhenOn: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.on],
  endsIfItEndsIfYou: (p) =>
    p.onFoe ? `מסתיים אם הוא ${p.when}` : `מסתיים אם אתה ${secondPerson(p.when)}`,
  all: (p) => (p.once && p.against === "all" ? blockAnswer(p.text) : p.text),
  whileHoldingAnItem: (p) =>
    p.onlyWhileHoldingItem && !p.holdingSaid ? `${p.stats}, כל עוד מחזיקים פריט` : p.stats,
  composedIndexText: (p) => settled(p.text),
  listSentence: () => ". ",
  physicalAttacks: (p) =>
    p.weapon !== undefined ? weaponAttacks(p.weapon) : p.physicalOnly ? "התקפות פיזיות" : "התקפות",
  attackSkillsPhysicalAttacks: (p) => (p.attackSkillsOnly ? attackSkills(p.weapon) : p.value),
  foesYourHitGetFor: (p) =>
    `אויבים ש${definite(p.attacks)} שלך פוגעות בהם מקבלים ${p.statusName} למשך ${p.durationSeconds}`,
  foesYourHitTake: (p) => `אויבים ש${definite(p.attacks)} שלך פוגעות בהם סופגים ${p.riderDamage}`,
  foesYourHitLose: (p) =>
    `אויבים ש${definite(p.attacks)} שלך פוגעות בהם מאבדים ${countedNoun(p.count, p.count2, p.category)}`,
  andSoDoFoesAdjacentToThem: (p) => `${p.pop}, וכך גם אויבים בצמידות אליהם`,
  stealUpToHealth: (p) => `${definite(p.attacks)} גונבות עד ${p.amount} חיים`,
  yourPetSAttacksHealYouFor: (p) => `ההתקפות של חיית הלוויה שלך מרפאות אותך ב-${p.amount}`,
  yourInterruptFoesTheyHit: (p) => `${definite(p.attacks)} שלך קוטעות את האויבים שהן פוגעות בהם`,
  your: (p) => `${definite(p.attacks)} שלך: ${p.text}`,
  attackSkillsPhysicalAttacks2: (p) =>
    p.attackSkillsOnly
      ? attackSkills(p.weapon)
      : p.weapon === undefined
        ? "התקפות פיזיות"
        : weaponAttacks(p.weapon),
  foesThatBlockYourGetFor: (p) =>
    `אויבים שחוסמים את ${definite(p.attacks)} שלך מקבלים ${p.statusName} למשך ${p.durationSeconds}`,
  foesThatBlockYour: (p) => `אויבים שחוסמים את ${definite(p.attacks)} שלך: ${p.text}`,
  damage: (p) => `${p.amount} ${damageNoun(p.type)}`,
  physical: () => "פיזי",
  elemental: () => "יסודות",
  armor2: () => "שריון",
  listSpace: () => " ",
  listColon: () => ": ",
  fullStop: () => ".",
  againstProjectileAttacks: (p) =>
    p.projectile ? `${kindedArmor(p.text)} מפני התקפות קליע` : kindedArmor(p.text),
  thatAllyIsHealedFor: (p) => `בן הברית ההוא נרפא ב-${p.amount}`,
  youLoseItsCasterLoses: (p) => (p.bearerIsCaster ? "אתה מאבד" : "המטיל מאבד"),
  energy2: (p) => `${p.who} ${p.amount} אנרגיה`,
  orSpell: (p) => `לחש ${p.value}`,
  wheneverYouCastItCastsAnA: (p) =>
    `בכל פעם ש${p.bearerIsCaster ? "אתה" : "הוא"} מטיל ${skillWords(p.spell)} על בן ברית: ${p.value}`,
  composedKindBoundWhenEvent: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.event],
  youOrItOr: (p) => (p.bearerIsCaster ? `אתה ${p.phrases}` : `הוא ${p.phrases2}`),
  whenItOrOrAtOnce: (p) => (p.length === 0 ? p.death : `כשהוא ${p.others}, או מיד ${p.death}`),
  whenItOr: (p) => `כשהוא ${p.on}`,
  composedBearerIsCaster: (p) => (p.bearerIsCaster ? YOUR_NEXT_SKILL : NEXT_SKILL),
  theNextTime: (p) => `בפעם הבאה ש${p.doer}`,
  composedEventWhenOf: (p) =>
    p.event === "bearer-hits" ? "פוגעים" : p.event === "bearer-fails-to-hit" ? "מחטיאים" : p.whenOf,
  wheneverYourArrowsOr: (p) => `בכל פעם שהחצים שלך ${p.on}`,
  wheneverOnACreatureWithLessHealth: (p) =>
    `בכל פעם ש${p.doer}${p.victimHasLessHealth === undefined ? "" : " ביצור עם פחות חיים"}`,
  and2: () => " ו",
  andAnd: (p) => (p.when === undefined ? p.each : `${p.when}: ${p.each}`),
  youItAnd: (p) => `${p.when}: ${p.bearerIsCaster ? "אתה" : "הוא"} ${attach("ו", p.answer)}`,
  youAndAllPartyMembersAreHealed: (p) => `${DROPPED}: אתה וכל חברי החבורה נרפאים ב-${p.healed}`,
  composedWhat: (p) => `${DROPPED}: ${p.what}`,
  meleeHitsWithAMeleeAttackHits: (p) =>
    p.weapon === "melee" ? "פוגע בהתקפת תגרה" : `פוגע ב${NEEDED_WEAPON[p.weapon]}`,
  meleeIsHitByAFoeS: (p) =>
    p.weapon === "melee"
      ? "נפגע מהתקפת תגרה של אויב"
      : `נפגע מהתקפה של אויב ב${NEEDED_WEAPON[p.weapon]}`,
  with3: (p) => `${TRIGGER_WHEN[p.event]} ב${NEEDED_WEAPON[p.weapon]}`,
  youGainEnergy: (p) => `אתה מקבל ${p.amount} אנרגיה`,
  allYourSkillsAreRecharged: () => "כל המיומנויות שלך נטענות מחדש",
  yourPartyIsHealedFor: (p) => `החבורה שלך נרפאת ב-${p.amount}`,
  takeDamage: (p) => `${p.upTo} סופגים ${p.amount} ${damageNoun(p.type)}`,
  areHealedFor: (p) => `${p.upTo} נרפאים ב-${p.amount}`,
  composedUpToText: (p) => `${p.upTo}: ${p.text}`,
  ifTargetFoeDiesWhileHexedWith: (p) =>
    p.bearerIsFoe ? "אם האויב שבמטרה מת כשהוא מקולל בזה" : "אם בן ברית מת כשהוא מוקסם בזה",
  and3: (p) => `${p.who}: ${p.flatMap}`,
  hasASpellInterrupted: () => "נקטע בזמן הטלת לחש",
  isStruckForDamageWhileUsingA: (p) => `נפגע ב${damageNamed(p.damageType)} בזמן שימוש במיומנות`,
  takesDamageFromAFoe: (p) => `סופג ${damageNamed(p.damageType)} מאויב`,
  takesMoreThanDamageFromAFoe: (p) => `סופג יותר מ-${p.minDamage} נזק מאויב`,
  hasItsHealthDroppedBelowByDamage: (p) => `יורד מתחת ל-${p.healthBelow}% חיים בגלל נזק`,
  isMoreThanFromYou: (p) => `רחוק ממך יותר מ-${p.apartBeyond}`,
  hitsWithAAttack: (p) => `פוגע ב${CHAIN_ONE[p.chainRole]}`,
  isHitByAnAttackAAttack: (p) =>
    `נפגע מ${p.role === undefined ? "התקפה" : CHAIN_ONE[p.role]} של המטיל שלו`,
  blocksAAttack: (p) =>
    `חוסם ${p.blocked === "melee" ? "התקפת תגרה" : p.blocked === "projectile" ? "התקפת קליע" : `התקפת ${p.blocked}`}`,
  losesAEnchantment: (p) => `מאבד הקסם של ${p.name}`,
  hex2: (p) => {
    const scope = scopeWord(p.scopeAdjective).trim();
    return scope === "" ? "קללה" : `קללת ${scope}`;
  },
  appliesAnAToAFoe: (p) => `מטיל ${p.words} על אויב`,
  spell: (p) => (p.type === undefined ? "לחש" : typeName(p.type)),
  onAllyAnAllyAFoe: (p) => ` על ${p.targets === "ally" ? "בן ברית" : "אויב"}`,
  castsAnA: (p) => `מטיל ${skillWords(p.words)}${p.on}`,
  non: (p) => `${NOT_MARK}${TYPE_STEM[p.notType].replaceAll(" ", "־")}`,
  elite: () => "עילית",
  adrenal: () => "אדרנלין",
  skill: () => "מיומנות",
  isTargetedByYour: (p) => `נבחר כמטרה ל${skillWords(p.words)} שלך`,
  on: (p) => (p.targets === undefined ? "" : ` על ${TARGETS_WORDS[p.targets]}`),
  usesAnA: (p) => `משתמש ב${skillWords(p.words)}${p.on}`,
  health2: (p) => `${p.amount} חיים`,
  energy3: (p) => `${p.amount} אנרגיה`,
  takeDamage2: (p) => `סופגים ${p.amount} ${damageNoun(p.type)}`,
  loseAllAllS: (p) =>
    `מאבדים ${p.value} ${p.count === 1 ? CATEGORY[p.category].one : CATEGORY[p.category].many}`,
  all2: (p) => `כל ${definite(p.side)}`,
  upTo: (p) => `עד ${p.maxTargets} ${p.side}`,
  withinOfThatCreature: (p) => AREA_AROUND_CREATED.get(p.radius) ?? `בטווח ${p.radius2} מאותו יצור`,
  gain: (p) => `מקבלים ${p.answer}`,
  youGain: (p) => `${p.when}: ${p.gains ? `אתה מקבל ${p.answers}` : p.answers}`,
  onIt: () => "עליו",
  damageOnIt: (p) => `${p.value}${p.amount} ${damageNoun(p.type)} ${p.perCount}`,
  composedWhenWhat: (p) => `${p.when}: ${p.what}`,
  itsAdjacentAllies: () => "בני הברית שלו בצמידות",
  itsAlliesWithin: (p) => `בני הברית שלו ${p.area ?? `בטווח ${p.radius}`}`,
  itsAdjacentAlliesItsAlliesWithin: (p) => (!p.bearerIsFoe ? `${p.foesWithin}${p.only}` : p.value),
  bearerBlocksMeleeMeleeProjectile: (p) => (p.on === "bearer-blocks-melee" ? "תגרה" : "קליע"),
  whenYouBlockYouAndAlliesAre: (p) => `כשאתה חוסם, אתה ובני ברית ${p.area} נרפאים ב-${p.amount}`,
  eachBlockCostsYouEnergyOrThis: (p) => `כל חסימה עולה לך ${p.amount} אנרגיה, אחרת זה מסתיים`,
  youGainEnergyForEachSuccessfulAttack: (p) =>
    `אתה מקבל ${p.amount} אנרגיה על כל התקפת ${p.kind} שנחסמה`,
  wheneverYouBlockAAttackThisWay: (p) =>
    `בכל פעם שאתה חוסם כך התקפת ${p.kind}, התוקף סופג ${p.amount} ${damageNoun(p.type)}`,
  withinOfYouFoes: (p) => `אויבים ${withinOfYou(p.radius, p.radius2)}`,
  ifYouBlockAAttackSufferFrom: (p) =>
    `אם אתה חוסם התקפת ${p.kind}, ${p.foes} סובלים ${attach("מ", p.statusName)} למשך ${secondsOf(p.resolveMagnitudeAtRanks)}`,
  ifYouBlockAAttack: (p) => `אם אתה חוסם התקפת ${p.kind}, עבור ${p.foes}: ${p.text}`,
  stealsHealthFromThatFoe: (p) => `גונב ${p.amount} חיים מאותו אויב`,
  loses: (p) => `מאבד ${countedNoun(p.count, p.count2, p.category)}`,
  itTakesDamage: (p) => `הוא סופג ${p.amount} ${damageNoun(p.type)}`,
  takeDamage3: (p) => `${p.splashed} סופגים ${p.amount} ${damageNoun(p.type)}`,
  thatAttackIsInterruptedAndAnd: (p) => `${p.when}, ההתקפה ההיא נקטעת ${attach("ו", p.hurt)}`,
  itIsInterruptedAndYouLoseEnergy: (p) =>
    `${p.when}, הוא נקטע ואתה מאבד ${p.amount} אנרגיה, אחרת זה מסתיים`,
  ofThatSkillSBaseEnergyCost: (p) => `${p.share} מעלות האנרגיה הבסיסית של אותה מיומנות`,
  energy4: (p) => `${p.amount} אנרגיה`,
  youAreHealedAreHealedIsHealed: (p) =>
    p.bearerIsCaster && p.length === 0 ? "אתה נרפא" : "נרפאים",
  forOfThatSkillSEnergyCost: (p) => `${p.healed} ב-${p.share} מעלות האנרגיה של אותה מיומנות`,
  forWord: (p) => `${p.healed} ב-${p.amount}`,
  plus: () => " ועוד ",
  youGainGainsPlus: (p) => `${p.bearerIsCaster ? "אתה מקבל" : "מקבלים"} ${p.gains}`,
  theNearestOf: (p) => `הקרוב ביותר מבין ${p.splashed}`,
  upTo2: (p) => `עד ${p.maxTargets} ${p.splashed}`,
  itAndLoseEnergy: (p) => `הוא ${attach("ו", p.others)} מאבדים ${p.amount} אנרגיה`,
  bearerFoesFoesOtherFoes: (p) => (p.to === "bearer-foes" ? "אויבים" : "אויבים אחרים"),
  inTheAreaSufferItToo: (p) => `גם ${p.who} באזור מושפעים`,
  ifASpellItThatSkill: (p) => (p.spellsOnly ? "אם זה לחש, הוא תופס" : "אותה מיומנות תופסת"),
  takesThisSkillSSlotForSeconds: (p) =>
    `${p.which} את המקום של מיומנות זו למשך ${secondsOf(p.seconds)}`,
  youEnterTheSameStance: () => "אתה נכנס לאותה עמידה",
  youLoseEnergyOrThisEnds: (p) => `אתה מאבד ${p.amount} אנרגיה, אחרת זה מסתיים`,
  thatAttackIsInterrupted: (p) => `${p.when}, ההתקפה ההיא נקטעת`,
  takes: (p) => `סופג ${p.dealt} ${p.when}`,
  bearerFatalDamageNegatedAnd: (p) => (p.on === "bearer-fatal-damage-negated" ? "ו" : `${p.when},`),
  theFoeWhoDealtItTakesDamage: (p) =>
    p.then === "ו"
      ? `והאויב שגרם אותו סופג ${p.amount} ${damageNoun(p.type)}`
      : `${p.then} האויב שגרם אותו סופג ${p.amount} ${damageNoun(p.type)}`,
  thatAttackerIsHealedFor: (p) => `${p.when}, התוקף ההוא נרפא ב-${p.amount}`,
  bearerGainsEnchantmentEnchantmentHexOrEnchantment: (p) =>
    p.on === "bearer-gains-enchantment" ? "ההקסם" : "הקללה או ההקסם",
  theCasterOfThatTakesDamage: (p) =>
    `${p.when}, המטיל של ${p.gained} סופג ${p.amount} ${damageNoun(p.type)}`,
  theHealerTakesDamage: (p) => `${p.when}, המרפא סופג ${p.amount} ${damageNoun(p.type)}`,
  ofThatTarget: (p) => `${aroundTail(p.upTo, "אותה מטרה")} ${p.what}${p.paid}`,
  healsItsCasterFor: (p) => `מרפא את המטיל ב-${p.amount} ${p.when}`,
  itsCasterGainsEnergy: (p) => `המטיל מקבל ${p.amount} אנרגיה ${p.when}`,
  theNextSkillYouUseItUses: (p) =>
    `המיומנות הבאה ש${p.bearerIsCaster ? "אתה" : "הוא"} משתמש בה נטענת ${secondsOf(p.seconds)} יותר`,
  itsCasterStealsHealth: (p) => `המטיל גונב ${p.amount} חיים ${p.when}`,
  theNearestOfTakes: (p) => `הקרוב ביותר מבין ${p.allies} סופג`,
  take: (p) => `${p.allies} סופגים`,
  upToTake: (p) => `עד ${p.maxTargets} ${p.allies} סופגים`,
  composedAlliesText: (p) => `${p.allies}: ${p.text}`,
  onAFoe: (p) => `${p.when} על אויב`,
  adjacentToYou: () => "בצמידות אליך",
  withinAroundYou: (p) => aroundYou(p.area ?? `בטווח ${p.radius}`),
  otherAdjacentToYouWithinAroundYou: (p) =>
    `${p.includesCentre === true ? SPLASH_SIDE[p.hits] : others(SPLASH_SIDE[p.hits])} ${p.value}`,
  takeDamage4: (p) => `${p.yours}, ${p.reached} סופגים ${p.amount} ${damageNoun(p.type)}`,
  composedYoursReachedText: (p) => `${p.yours}, ${p.reached}: ${p.text}`,
  composedBearerIsCasterSaid: (p) =>
    p.bearerIsCaster ? yourCondition(p.said) : p.said.replace(/^אם היעד/, "אם הוא"),
  composedWhenConditionText: (p) => `${p.when}, ${p.condition}: ${p.text}`,
  bearer: (p) => (p.target === "bearer" ? p.bearer : p.text),
  nextAttackSkill: (p) => `מיומנות ההתקפה הבאה: ${p.statusName} ${p.durationSeconds}`,
  nextAttackSkill2: (p) => `מיומנות ההתקפה הבאה: ${p.text}`,
  skillTargetAroundItsTarget: (p) => (p.at === "skill-target" ? " (סביב המטרה שלה)" : ""),
  withYourNext: (p) => `עם ${yourNextOf(p.next)}${p.around}: ${p.text}`,
  // A modifier's changes come before its nouns are known, so they say
  // "with ..." and agree with no gender: "עם עלות של 10 אנרגיה".
  costsCostEnergy: (p) => `עם עלות של ${p.energyBase} אנרגיה`,
  costsCostLessEnergy: (p) => `עם עלות אנרגיה נמוכה ב-${p.energyPercentOff}`,
  costsCostLessEnergyMinimum: (p) =>
    `עם עלות נמוכה ב-${p.energyDiscount} אנרגיה (לפחות ${p.energyFloor})`,
  costsCostMoreEnergy: (p) => `עם עלות גבוהה ב-${p.energySurcharge} אנרגיה`,
  castsCastInstantly: () => "עם הטלה מיידית",
  castsCastFaster: (p) => `עם הטלה מהירה ב-${p.activationMultiplier}`,
  takesTakeAsLongToCast: (p) => `עם זמן הטלה ארוך פי ${p.activationMultiplier}`,
  castsCastFaster2: (p) => `עם הטלה מהירה ב-${p.activationSecondsLess}`,
  rechargesRechargeFaster: (p) => `עם טעינה מהירה ב-${p.rechargeFaster}`,
  rechargesRechargeSlower: (p) => `עם טעינה איטית ב-${p.rechargeSlower}`,
  lastsLastLongerShorter: (p) =>
    `עם משך ${p.durationMultiplier2 > 1 ? "ארוך" : "קצר"} ב-${p.durationMultiplier}`,
  healsHealLessMoreNotTheDivine: (p) =>
    `עם ריפוי ${p.healMultiplier < 1 ? "חלש" : "חזק"} ב-${p.value}${p.sparesDivineFavor ? ", אך לא הבונוס מחסד אלוהי" : ""}`,
  isAreNotEasilyInterrupted: () => "עם עמידות לקטיעה",
  overcastYouBy: (p) => `עם ${p.overcastPerUse} עומס יתר עליך`,
  andAttack: (p) => {
    const roles = p.chainRoles
      .split(" ו")
      .map((role) => role.trim())
      .filter((role) => role !== "");
    const named = roles.map((role) =>
      role === "lead" || role === "off-hand" || role === "dual" ? CHAIN_MANY[role] : role,
    );
    return named.join(" ו");
  },
  attackSkillSkill: (p) =>
    p.weapon !== undefined
      ? `מיומנות התקפה ב${NEEDED_WEAPON[p.weapon]}`
      : p.type === undefined
        ? "מיומנות"
        : spaced(p.type),
  hexHexesS: (p) => `${KIND_OPEN}${p.one ? p.kind : pluralNoun(p.kind)}${KIND_CLOSE}`,
  thatTargetsAFoeThatTargetA: (p) => (p.one ? "שמכוון לאויב" : "שמכוונים לאויב"),
  thatTargetsYouThatTargetYou: (p) => (p.one ? "שמכוון אליך" : "שמכוונים אליך"),
  halfRanged: () => "קצרי טווח",
  notFlashEnchantments: (p) => (p.notFlash ? " (לא הקסמי בזק)" : ""),
  whileHoldingAnItem2: (p) => (p.whileHoldingItem ? "כשאתה מחזיק פריט, " : ""),
  nextNext: (p) => {
    const whose = p.whose.replace(WHOSE_END, "");
    return `${whose}, ${p.one ? "בשימוש הבא" : `ב-${p.uses} השימושים הבאים`},${WHOSE_END}`;
  },
  // Said after "your next spell:", so a noun phrase, not a verb.
  cannotBeInterrupted: () => "חסינות מפני קטיעה",
  cannotBeBlocked: () => "חסינות מפני חסימה",
  costsLessEnergy: (p) => `עלות נמוכה ב-${p.energyDiscount} אנרגיה`,
  castsInstantly: () => "הטלה מיידית",
  rechargesInstantly: () => "טעינה מיידית",
  s2: (p) => `${p.value} שנ׳`,
  takesSLongerToRecharge: (p) => `טעינה ארוכה ב-${p.extraRechargeSeconds}`,
  yourNextAnd: (p) => `${yourNextOf(p.NEXT_SKILL_KIND)}: ${p.does}`,
  youLoseAllEnergyAsItIs: () => "אתה מאבד את כל האנרגיה בעת ההטלה",
  youGainOfItsEnergyCost: (p) => `אתה מקבל ${p.energyGainOfCost} מעלות האנרגיה של המיומנות`,
  itRechargesFaster: (p) => `היא נטענת מהר יותר ב-${p.fraction}%`,
  rechargesInstantly2: (p) => `${p.name} נטען מיד`,
  forYourNextSkill: () => "עבור המיומנות הבאה שלך",
  ifItIsAAnd: (p) => `אם ${isFem(p.kind) ? "זו" : "זה"} ${p.kind}: ${p.does}`,
  suffer: (p) => `סובלים ${attach("מ", p.sufferedWhat)}`,
  forWord2: (p) => `${p.statusName} למשך ${p.durationSeconds} (${p.status})`,
  a: (p) => `${CATEGORY[p.category].one} של ${p.owners}`,
  ifItInterruptsASkill: () => "אם היא קוטעת מיומנות",
  ifThatActionWasASpell: () => "אם הפעולה ההיא הייתה לחש",
  ifThatActionWasAnAttack: () => "אם הפעולה ההיא הייתה התקפה",
  ifItKillsTheTarget: () => "אם היא הורגת את המטרה",
  ifItResurrects: () => "אם היא מחיה מישהו",
  ifASpiritDiedInThisWay: () => "אם רוח מתה בדרך זו",
  ifWasRemoved: (p) => `אם הוסר ${aCategory(p.category)}`,
  ifItRemoves: (p) => `אם היא מסירה ${aCategory(p.category)}`,
  ifTargetIsBelowHealth: (p) => `אם היעד מתחת ל-${p.fraction}% חיים`,
  ifTargetIsAboveHealth: (p) => `אם היעד מעל ${p.fraction}% חיים`,
  ifYouHaveLessThanHealth: (p) => `אם אתה מתחת ל-${p.fraction}% חיים`,
  ifYouHaveLessHealthThanYour: () => "אם יש לך פחות חיים מלחיית הלוויה שלך",
  ifYourPetHasLessHealthThan: () => "אם לחיית הלוויה שלך יש פחות חיים ממך",
  ifItFollowsOffHandAnOff: (p) => `אם היא באה אחרי ${CHAIN_ONE[p.role]}`,
  ifTargetHas: (p) => `אם היעד נושא ${p.filteredCategory}`,
  ifTargetHasOr: (p) => `אם היעד נושא ${p.categories}`,
  ifYouHave: (p) => `אם אתה נושא ${aCategory(p.category)}`,
  ifYouHaveA: (p) => `אם אתה נושא ${namedCategory(p.name, p.category)}`,
  other: (p) => (p.excluding === undefined ? "" : "אחרים "),
  ifYouHaveNo: (p) =>
    p.other === ""
      ? `אם אתה לא נושא ${CATEGORY[p.category].one}`
      : `אם אתה לא נושא ${others(CATEGORY[p.category].many)}`,
  ifYouHaveNo2: (p) =>
    p.other === ""
      ? `אם אתה לא נושא ${namedCategory(p.name, p.category)}`
      : `אם אתה לא נושא ${others(CATEGORY[p.category].many)} של ${p.name}`,
  ifTargetIsCastingASpellOr: (p) =>
    p.orChant === true ? "אם היעד מטיל לחש או שר מזמור" : "אם היעד מטיל לחש",
  ifTargetIsUsingASkill: () => "אם היעד משתמש במיומנות",
  ifTargetHasNoOtherHex: (p) =>
    `אם היעד לא נושא קללות אחרות${p.name.trim() === "" ? "" : ` של ${p.name.trim()}`}`,
  ifTargetIsNotAdjacentToAny: () => "אם היעד לא בצמידות לאף בן ברית",
  ifTargetIsNotNearAnyAllies: () => "אם היעד לא בקרבת אף בן ברית",
  ifTargetHasNoAlliesWithin: (p) => `אם היעד בלי בני ברית בטווח ${p.radius}`,
  ifTargetIsNearAnyOfYour: () => "אם היעד בקרבת אחד מבני הברית שלך",
  ifAnyOfYourAlliesIsWithin: (p) => `אם אחד מבני הברית שלך בטווח ${p.radius} מהיעד`,
  ifTargetIsWithinEarshot: () => "אם היעד בטווח שמיעה",
  ifTargetIsWithinOfYou: (p) => `אם היעד בטווח ${p.radius} ממך`,
  ifTargetIsNotMoving: () => "אם היעד לא זז",
  ifTargetIsKnockedDown: () => "אם היעד מופל",
  ifTargetIsMoving: () => "אם היעד זז",
  ifTargetIsAFoe: () => "אם היעד אויב",
  ifTargetIsMovingFasterThanNormal: () => "אם היעד נע מהר מהרגיל",
  ifAnyFoeIsKnockedDownIf: (p) =>
    p.knockedDown === true ? `אם אויב ${p.where} מופל` : `אם יש אויב ${p.where}`,
  ifYouHitOrMoreFoes: (p) => `אם אתה פוגע ב-${p.atLeast} אויבים או יותר`,
  ifNumberOrMore: (p) => `אם מספר ${whoseLast(p.countAll)} הוא ${p.atLeast} או יותר`,
  ifAreNoMoreThan: (p) =>
    `אם מספר ${whoseLast(p.countAll)} לא גדול ממספר ${whoseLast(p.countAll2)}`,
  ifTargetHas2: (p) => `אם היעד סובל ${attach("מ", p.statusName)}`,
  ifTargetDoesNotHave: (p) => `אם היעד לא סובל ${attach("מ", p.statusName)}`,
  ifYouHaveMoreEnergyThanTarget: () => "אם יש לך יותר אנרגיה מליעד",
  ifYouHaveLessThanEnergy: (p) => `אם יש לך פחות מ-${p.amount} אנרגיה`,
  ifYouAreOvercast: () => "אם אתה בעומס יתר",
  ifYouWield: (p) => `אם אתה אוחז ב${NEEDED_WEAPON[p.weapon]}`,
  ifYouHoldAShield: () => "אם אתה מחזיק מגן",
  ifYouAreHoldingAnItem: () => "אם אתה מחזיק פריט",
  ifTargetHasLessHealthThanYou: () => "אם ליעד יש פחות חיים ממך",
  ifTargetHasMoreHealthThanYou: () => "אם ליעד יש יותר חיים ממך",
  ifTargetIsAttacking: () => "אם היעד תוקף",
  ifTargetIsNotAttacking: () => "אם היעד לא תוקף",
  ifTargetIsCastingASpellOr2: () => "אם היעד מטיל לחש או תוקף",
  ifTargetIsASummonedCreature: () => "אם היעד יצור מזומן",
  ifNoSpiritIsWithinOfYou: (p) => `אם אין רוח ${withinOfYou(p.radius, p.radius2)}`,
  ifASpiritIsWithinOfYou: (p) => `אם יש רוח ${withinOfYou(p.radius, p.radius2)}`,
  ifYouControlOrFewerS: (p) =>
    `אם אתה שולט ב-${p.count} ${p.creature === "spirit" ? "רוחות" : p.creature === "minion" ? "משרתים" : pluralNoun(spaced(p.creature))} או פחות`,
  ifASpiritOrACorpseIs: (p) => `אם יש רוח או גופה ${withinOfYou(p.radius, p.radius2)}`,
  ifAnAllyIsDeadWithin: (p) => `אם יש בן ברית מת ${within(p.radius, p.radius2)}`,
  ifTargetIsNearACorpseOr: () => "אם היעד בקרבת גופה, או שחיית הלוויה שלו מתה",
  ifTargetIsWithinOfACorpse: (p) => `אם היעד בטווח ${p.radius} מגופה, או שחיית הלוויה שלו מתה`,
  composedType: (p) => (p.type === undefined ? "" : typeWord(p.type)),
  healthForEachAllyMax: (p) => `, +${p.amount} חיים על כל בן ברית ${p.area} (עד ${p.max})`,
  allPartyMembers: () => "כל חברי החבורה",
  allItsPartyMembers: () => "כל חברי החבורה שלו",
  allAlliedMinions: () => "כל המשרתים של בני הברית",
  yourOtherMinions: () => "המשרתים האחרים שלך",
  within2: (p) => `${p.Who} ${p.area ?? `בטווח ${p.radius}`}`,
  adjacent: (p) => `${p.who} בצמידות`,
  nearby: (p) => `${p.who} בקרבת מקום`,
  within3: (p) => (p.area === undefined ? `${p.Who} בטווח ${p.radius}` : `${p.Who} ${p.area}`),
  loseThatSame: (p) => `מאבדים את ${theSame(CATEGORY[p.category].one)}`,
  loseAllAll: (p) => `מאבדים את כל ${definite(categoryNoun("all", p.category))}`,
  onThem: () => "עליהם",
  loseOneForEachOnThem: (p) =>
    `מאבדים ${oneOf(CATEGORY[p.category].one)} על ${eachOf(p.countEach)}`,
  lose: (p) => `מאבדים ${countedNoun(p.count, p.count2, p.category)}`,
  enchantmentAnA: () => "",
  with4: (p) => (p.onlyBearing === undefined ? "" : ` שנושאים ${aCategory(p.onlyBearing)}`),
  usingSkills: (p) =>
    p.onlyUsing === undefined ? "" : ` שמשתמשים ב${pluralNoun(typeName(p.onlyUsing))}`,
  dead: (p) => (p.dead === true ? `${p.living} מתים` : p.living),
  targetAndCasterAroundYouCasterAround: (p) =>
    `${p.includesCentre === true ? `היעד ו${p.reached}` : p.reached}${p.around === "caster" ? " סביבך" : ""}${p.alsoAround === "caster" ? " סביב היעד וסביבך" : ""}${p.bearing}${p.using}${p.onlyIf}`,
  upTo3: (p) => `עד ${p.maxTargets} ${p.who}`,
  inItsRange: () => "בטווח שלה",
  inTheArea: () => "באזור",
  foes: () => "אויבים",
  allEveryoneYouAndAlliesAllies: (p) =>
    p.affects === "all" ? "כולם" : p.includesCaster ? "אתה ובני ברית" : "בני ברית",
  enemiesFoesAllEveryoneYouAndAllies: (p) => `${p.value} ${within(p.radius, p.radius2)}`,
  whenSprung: () => "כשהיא מופעלת",
  after: (p) => `אחרי ${seconds(p.delaySeconds)}`,
  everyFor: (p) =>
    `${p.everySeconds === 1 ? "בכל שנייה" : `כל ${seconds(p.everySeconds)}`} למשך ${seconds(p.count)}`,
  whenItEnds: (p) => `כשזה מסתיים, עבור ${p.whom}: `,
  springsByItselfAsItsTimeRuns: () => "מופעלת מעצמה כשהזמן שלה נגמר",
  composedWhoText: (p) => `${p.who}: ${p.text}`,
  composedEndingText: (p) => `${p.ending}${p.text}`,
  composedConditionText: (p) => `${p.condition}: ${p.text}`,
  itsAttacksDealDamage: (p) => `ההתקפות שלה מסבות ${p.magnitude} נזק`,
  thisSpiritLosesHealth: (p) => `הרוח הזו מאבדת ${p.magnitude} חיים`,
  composedCondition: (p) => `${p.condition}: `,
  itsAttacks: (p) => `ההתקפות שלה: ${p.when}${p.what}`,
  health3: (p) => `${p.health} חיים`,
  health4: (p) => `${p.health} חיים (${p.health2})`,
  level: (p) => `דרגה ${p.marked}, `,
  lastsSeconds: (p) => `, נמשך ${secondsOf(p.durationSeconds)}`,
  composedCountNameLevelTextHealthTextLasts: (p) =>
    `${p.count} ${creature(p.name)} (${p.levelText}${p.healthText}${p.lasts})`,
  itsAttacksDealDamage2: (p) => `ההתקפות שלה מסבות ${p.value} נזק`,
  onlyOneAtATimeANew: () => "רק אחד בכל פעם: חדש הורג את הישן",
  leavesCorpseCorpsesWhenItDies: (p) =>
    isOne(p.corpses) ? "משאיר גופה אחת כשהוא מת" : `משאיר ${p.corpses} גופות כשהוא מת`,
  whenItDiesStandsUpInIts: (p) => `כשהוא מת, ${p.text} קם במקומו`,
  listSemicolon: () => "; ",
  inItsRange2: (p) => AREA_TEXT.get(p.radius) ?? "בטווח שלה",
  composedAffectsWhere: (p) => `${AURA_WHO[p.affects]} ${p.where}`,
  whenItDiesUnderHealthBeginFor: (p) =>
    `כשהיא מתה, ${p.who} מתחת ל-${p.below} חיים מקבלים ${p.statusName} למשך ${secondsOf(p.duration)}`,
  whenItDiesDeadPartyMembersAre: (p) =>
    `כשהיא מתה, חברי חבורה מתים ${p.where} קמים לתחייה עם ${p.health}% חיים וללא אנרגיה`,
  damageTakeDamageAreHealedForHealth: (p) =>
    p.effect === "damage" ? `סופגים ${p.amount} נזק` : `נרפאים ב-${p.amount} חיים`,
  max: (p) => ` (עד ${p.max})`,
  whenItDiesPerSecondItLived: (p) => `כשהיא מתה: ${p.who} ${p.what} על כל שנייה שבה חייתה${p.max}`,
  everySecondsHealsTheMostHurtNon: (p) =>
    `כל ${secondsOf(p.everySeconds)}: מרפאת ב-${p.heal} חיים את בן הברית הפצוע ביותר ${p.where} שאינו רוח`,
  whenANonSpiritDiesInIts: () => "כשיצור שאינו רוח מת בטווח שלה",
  nearby2: (p) => AREA_TEXT.get(p.radius) ?? "בקרבת מקום",
  itsConditionsSpreadToEachNonSpirit: (p) =>
    `${p.when}, הפגעים שלו מתפשטים לכל יצור ${p.where} שאינו רוח ושיש עליו פגע`,
  eachOfItsTypeInItsRange: (p) =>
    `${p.when}, כל יצור מהסוג שלו בטווח שלה שמתחת ל-${p.below} חיים סופג ${p.damage} נזק`,
  holdingAnItem: (p) => (p.onlyWhileHoldingItem ? " שמחזיקים פריט" : ""),
  composedWhoWhereHoldingStatus: (p) => `${p.who} ${p.where}${p.holding}: ${p.status}`,
  perFoeHit: (p) => (p.perTarget === undefined ? "" : " לכל אויב שנפגע"),
  forEachMeleeAttackSkillOnYour: (p) => ` על כל מיומנות התקפת תגרה בסרגל שלך (עד ${p.max})`,
  withinEarshot: (p) => (p.area === EARSHOT ? EARSHOT : p.area),
  forEverySummonedCreatureYouControlMaximum: (p) =>
    ` על כל יצור מזומן שבשליטתך ${p.where} (עד ${p.max} אנרגיה)`,
  composedZeroAloneEachText: (p) => (p.zero ? `${p.alone} ${p.each}` : `${p.text}, +${p.each}`),
  maximum: (p) => ` (עד ${p.max})`,
  forEach: (p) => `על ${eachOf(p.countEach)}${p.max}`,
  pointOfEnergyGained: () => "נקודת אנרגיה שהתקבלה",
  pointOfEnergyRestrictedByOvercast: () => "נקודת אנרגיה שחסומה בעומס יתר",
  skillDisabledInThisWay: () => "מיומנות שהושבתה כך",
  orCasterOnYou: (p) => `${categoryIds(p.categories)} ${p.on === "caster" ? "עליך" : p.onTarget}`,
  ofYourRecharging: (p) => {
    const [kind, owner] = splitKind(p.rechargingSkillsNoun);
    return owner === ""
      ? `אחת ${attach("מ", definite(kind))} שלך שבטעינה`
      : `אחת ${attach("מ", kind)} ${owner} שלך שבטעינה`;
  },
  pointOfEnergyCasterYouHaveThey: (p) => `נקודת אנרגיה שיש ${p.on === "caster" ? "לך" : "לו"}`,
  orRemoved: (p) => `${categoryIds(p.categories)} שהוסר`,
  orLost: (p) => `${categoryIds(p.categories)} של ${p.name} שאבד`,
  enchantmentYouAreMaintaining: () => "הקסם שאתה מתחזק",
  secondItWasInEffect: () => "שנייה שבה השפיע",
  foeKnockedDown: () => "אויב שהופל",
  youHaveEquipped: (p) => `${spaced(p.type)} בסרגל שלך`,
  adrenalineSkillTheyHave: () => "מיומנות אדרנלין שיש לו",
  foeHit: () => "אויב שנפגע",
  within4: (p) => `${p.perCountNoun} ${within(p.radius, p.radius2)}`,
  attacksSkillsS: (p) =>
    p.weapon !== undefined
      ? weaponAttacks(p.weapon)
      : p.type === undefined
        ? "מיומנויות"
        : pluralNoun(spaced(p.type)),
  casterYourTargetS: (p) => (p.on === "caster" ? "שלך" : "של היעד"),
  s3: (p) => pluralNoun(p.perCountNoun),
  pointOfOvercast: () => "נקודת עומס יתר",
  skillDisabled: () => "מיומנות מושבתת",
  rechargingSkill: () => "מיומנות בטעינה",
  pointOfEnergy: () => "נקודת אנרגיה",
  removedOr: (p) => `${categoryIds(p.categories)} שהוסר`,
  removedOr2: (p) => `${categoryIds(p.categories)} של ${p.name} שהוסר`,
  maintainedEnchantment: () => "הקסם מתוחזק",
  secondHeld: () => "שנייה שבה הוא מוחזק",
  adrenalineSkill: () => "מיומנות אדרנלין",
  deadAlly: () => "בן ברית מת",
  knockedDownFoeFoe: (p) => (p.knockedDown === true ? "אויב שהופל" : "אויב"),
  ally: () => "בן ברית",
  neverAbove: (p) => `, לעולם לא מעל ${p.upTo}`,
  forEachRemoved: (p) =>
    p.toTarget === true || p.perRemoved === undefined
      ? ""
      : ` על כל ${CATEGORY[p.perRemoved].one} שהוסר`,
  perPointLost: (p) => (p.perEnergyLost === undefined ? "" : " לכל נקודה שאבדה"),
  armorPenetration: (p) => ` (${p.armorPenetration}% חדירת שריון)`,
  dealsDamage2: (p) => `מסב ${p.magnitude} ${damageNoun(p.type)}${p.perPointLost}${p.penetration}`,
  deals: () => "מסב",
  damage2: (p) => ` ${damageNoun(p.type)}`,
  composedCountedConditionAmount: (p) => `${p.counted}; ${p.condition}: +${p.amount}`,
  gainHealthEqualToThisSpellS: () => "אתה מקבל חיים כגובה בונוס החסד האלוהי של הלחש הזה",
  healsIfRelievedOf: (p) => `מרפא ב-${p.amount} אם הוא משתחרר ${attach("מ", p.name)}`,
  healsForOfYourCurrentHealthMaximum: (p) =>
    `מרפא ${p.magnitude} מהחיים הנוכחיים שלך (עד ${p.max} חיים)`,
  youGainHealth: (p) => `אתה מקבל ${p.amount} חיים`,
  yourPetGainsHealth: (p) => `חיית הלוויה שלך מקבלת ${p.amount} חיים`,
  ownerHealsItsOwnerForHealsFor: (p) =>
    p.recipient === "owner" ? `מרפא את בעליו ב-${p.amount}` : `מרפא ב-${p.amount}`,
  healsForEachRemovedHealsForEach: (p) =>
    p.perRemoved !== undefined
      ? `מרפא ב-${p.amount} על כל ${CATEGORY[p.perRemoved].one} שהוסר`
      : p.perDestroyedSpirit === true
        ? `מרפא ב-${p.amount} על כל רוח שהושמדה`
        : p.perEnergyLost === true
          ? `${p.recipient === "caster" ? "אתה נרפא" : "מרפא"} ב-${p.amount} על כל נקודת אנרגיה שאבדה`
          : p.perUsedSkillEnergy === true
            ? `מרפא ${p.magnitude} מעלות האנרגיה של הלחש`
            : p.value,
  casterYouGainHeals: (p) => (p.recipient === "caster" ? "אתה מקבל" : "מרפא"),
  health5: () => " חיים",
  casterOnTargetFoeOnThem: (p) => (p.recipient === "caster" ? "על האויב שבמטרה" : "עליהם"),
  underHealth: (p) => `, מתחת ל-${p.onlyBelowHealthFraction}% חיים`,
  gainOfTheSkillSBaseEnergy: (p) => `אתה מקבל ${p.magnitude} מעלות האנרגיה הבסיסית של המיומנות`,
  targetGainsOwnerYouGainGain: (p) => (p.toTarget === true ? "היעד מקבל" : "אתה מקבל"),
  energy5: (p) =>
    `${p.gains} ${p.magnitude} אנרגיה${p.perPointLost}${p.perFoeHit}${p.perOwnCreature}${p.perRemoved}`,
  energy6: () => " אנרגיה",
  gain2: () => "אתה מקבל",
  onTargetFoe: () => "על האויב שבמטרה",
  strikeStrikesOfAdrenalineAdrenaline: (p) =>
    p.units
      ? `${p.magnitude} ${isOne(p.magnitude) ? "מכת" : "מכות"} אדרנלין`
      : `${p.magnitude} אדרנלין`,
  youGain2: () => "אתה מקבל",
  targetTargetGainsGain: (p) => (p.recipient === "target" ? "היעד מקבל" : "אתה מקבל"),
  strikesOfAdrenaline: () => " מכות אדרנלין",
  targetRegainsAllEnergy: () => "היעד מקבל בחזרה את כל האנרגיה שלו",
  casterYouLoseTargetLoses: (p) => (p.on === "caster" ? "אתה מאבד" : "היעד מאבד"),
  energy7: (p) => `${p.who} ${p.magnitude} אנרגיה`,
  stealsUpToEnergy: (p) => `גונב עד ${p.magnitude} אנרגיה`,
  stealsUpToHealth: (p) => `גונב עד ${p.magnitude} חיים`,
  youStealHealth: (p) => `אתה גונב ${p.magnitude} חיים`,
  youSacrificeOfYourMaximumHealth: (p) => `אתה מקריב ${p.percentOfMax}% מהחיים המרביים שלך`,
  targetFoeLosesHealth: (p) => `האויב שבמטרה מאבד ${p.magnitude} חיים`,
  targetFoeLoses: () => "האויב שבמטרה מאבד",
  youLoseHealth: (p) => `אתה מאבד ${p.magnitude} חיים`,
  forEachEnchantmentRemoved: (p) => `${p.lose} על כל הקסם של ${p.whose} שהוסר`,
  loseAllButHealth: (p) => `אתה מאבד את כל החיים מלבד ${p.magnitude}`,
  transferOfYourConditionsToFoes: (p) => `מעביר ${p.magnitude} מהפגעים שלך אל ${p.foesWithin}`,
  max2: (p) => (p.maxSeconds === undefined ? "" : ` (עד ${seconds(p.maxSeconds)})`),
  withTheTimeEachHasLeft: () => "כל אחד עם הזמן שנותר לו",
  withMoreTime: (p) => `עם ${p.extend}% יותר זמן${p.max}`,
  foesGetTheTargetSConditionsWith: (p) => `${p.foesWithin} מקבלים את הפגעים של היעד, ${p.value}`,
  loseYourHealthHealForOfIt: (p) =>
    `אתה מאבד ${shareOf(p.fractionOfCurrent, "החיים שלך")}; אתה נרפא ב-${p.magnitude}% מזה`,
  whoeverOfYouAndTargetFoeHas: () =>
    "מי מביניכם, אתה או האויב שבמטרה, שיש לו יותר חיים מאבד מחצית מההפרש; השני מקבל אותה כמות",
  stacksOnceForEachOnThem: (p) => `. מצטבר פעם אחת על ${eachOf(p.countEach)}`,
  stacksOnceForEachOnThem2: (p) => p.status + p.value,
  forWord3: (p) => `למשך ${p.durationSeconds}: ${p.what}`,
  forEachHexRemoved: (p) => ` על כל קללה של ${p.name} שהוסרה)`,
  stackingOnceForEachOnThem: (p) => `, מצטבר פעם אחת על ${eachOf(p.countEach)}`,
  appliesCasterToYouForUntilIt: (p) =>
    `מטיל ${p.on === "caster" ? "עליך " : ""}${p.statusName} ` +
    (p.ends ? `למשך ${p.statusDuration} ` : "עד שזה מסתיים ") +
    `(${p.status}` +
    p.value +
    p.value2,
  composedStatusNameDurationSeconds: (p) => `${p.statusName} (${p.durationSeconds})`,
  appliesOneOfAtRandom: (p) => `מטיל אחד מאלה, באקראי: ${p.choices}`,
  maintainedCasterOnYouEnergyRegenerationWhile: (p) =>
    `מתוחזק${p.on === "caster" ? " עליך" : ""}: −1 התחדשות אנרגיה כל עוד הוא נמשך. ` + `${p.what}.`,
  losesThatSame: (p) => `מאבד את ${theSame(CATEGORY[p.category].one)}`,
  casterLoseRemoves: (p) => (p.from === "caster" ? "אתה מאבד" : "מסיר"),
  oneForEachRemovedMax: (p) =>
    `${p.verb} ${oneOf(CATEGORY[p.category].one)} על כל ${CATEGORY[p.category2].one} שהוסר (עד ${p.max})`,
  oneForEachOnTarget: (p) =>
    `${p.verb} ${oneOf(CATEGORY[p.category].one)} על ${eachOf(p.countEach)}`,
  lose2: (p) =>
    `אתה מאבד ${countedNoun(p.count, p.count2, p.category)}${p.whose.trim() === "" ? "" : ` של ${p.whose.trim()}`}`,
  endsTheTargetSStance: () => "מסיים את העמידה של היעד",
  forEachSpiritWithinOfIt: (p) =>
    ` על כל רוח ${AREA_AROUND_TARGET.get(p.near) ?? `בטווח ${p.near2} מהיעד`}`,
  numberUpTo: (p) => (typeof p.count === "number" && p.count > 1 ? "עד " : ""),
  and4: (p) => (p.orCategory === undefined ? "" : ` ו${categoryNoun(p.count, p.orCategory)}`),
  removes: (p) =>
    `מסיר ${p.upTo}${p.count === "all" || p.count2 === "all" ? `את כל ${definite(CATEGORY[p.category].many)}` : `${p.count} ${categoryNoun(p.count2, p.category)}`}${p.whose.trim() === "" ? "" : ` של ${p.whose.trim()}`}${p.and}${p.perSpirit}`,
  interruptsTheTargetSSpellIfThey: () => "קוטע את הלחש של היעד, אם הוא באמצע הטלה",
  interruptsTheTargetSSpellOrChant: () => "קוטע את הלחש או המזמור של היעד, אם הוא באמצע אחד מהם",
  skillInterruptsTheTargetSSkillIf: (p) =>
    p.only === "skill"
      ? "קוטע את המיומנות של היעד, אם הוא באמצע שימוש באחת"
      : "קוטע את הפעולה של היעד: מיומנות או התקפה",
  youAreKnockedDownFor: (p) => `אתה מופל למשך ${seconds(p.durationSeconds)}`,
  knocksDownFor: (p) => `מפיל למשך ${seconds(p.durationSeconds)}`,
  shadowStepsToTheTarget: () => "צועד בצללים אל היעד",
  youAndTheTargetShadowStepTo: () => "אתה והיעד צועדים בצללים זה למקומו של זה",
  corpseTeleportsYouToThatCorpseShadow: (p) =>
    p.to === "corpse" ? "מעביר אותך אל הגופה ההיא" : "צועד בצללים למקום קרוב, הרחק מהמטרה שלך",
  health6: (p) => `${p.percent}% חיים`,
  upToYourCurrentHealthYourHealth: (p) =>
    p.casterLosesFractionOfCurrent === 0
      ? "עד החיים הנוכחיים שלך"
      : `החיים שלך (אחרי שאיבדת ${shareOf(p.casterLosesFractionOfCurrent, "הם")})`,
  perPartyMemberWithin: (p) => ` לכל חבר חבורה ${within(p.radius, p.radius2)}`,
  casterAndTeleportsTheTargetToYou: (p) => (p.at === "caster" ? ", ומעביר את היעד אליך" : ""),
  returnsTheTargetToLifeWithAnd: (p) =>
    `מחיה את היעד עם ${p.healthText} ו-${p.energy}% אנרגיה${p.per}${p.teleport}`,
  returnsEveryDeadAlliedPetToLife: (p) =>
    `מחיה את כל חיות הלוויה המתות של בני הברית ${p.where} עם ${p.health}% חיים`,
  youLoseAllYourRemainingEnergy: () => "אתה מאבד את כל האנרגיה שנותרה לך",
  youGainFor: (p) => `אתה מקבל ${p.statusName} למשך ${seconds(p.durationSeconds)} (${p.status})`,
  yourPetGainsFor: (p) => `חיית הלוויה שלך מקבלת ${p.statusName} למשך ${p.duration} (${p.status})`,
  yourPetMovesToYourTargetAnd: () => "חיית הלוויה שלך רצה אל המטרה שלך ותוקפת אותה",
  teleportsTargetToYou: () => "מעביר את היעד אליך",
  destroysTargetAlliedSpirit: () => "משמיד את רוח בן הברית שבמטרה",
  destroysTargetMinion: () => "משמיד את המשרת שבמטרה",
  nearestSpiritLosesHealthTargetAllyIs: (p) =>
    `הרוח הקרובה ביותר מאבדת ${p.magnitude} חיים; ` +
    `בן הברית שבמטרה נרפא ב-${p.healPerPoint} לכל נקודה`,
  nearestSpiritLosesAllEnergyYouGain: (p) =>
    `הרוח הקרובה ביותר מאבדת את כל האנרגיה שלה; אתה מקבל ${p.magnitude}% ממנה`,
  itsOwnerGainsHealthEqualToThe: () => "הבעלים שלה מקבל חיים כגובה הנזק שהיא מסבה",
  destroysEveryAlliedSpiritWithin: (p) =>
    `משמיד את כל רוחות בני הברית ${within(p.radius, p.radius2)}`,
  thisSkillRecharges: () => "מיומנות זו נטענת",
  secondsFaster: () => " שניות מהר יותר",
  thisSkillRechargesInstantly: () => "מיומנות זו נטענת מיד",
  thisSkillRechargesFaster: (p) => `מיומנות זו נטענת מהר יותר ב-${p.fraction}%`,
  usedSkillThatSkillRechargesInstantlyThis: (p) =>
    p.of === "used-skill" ? "אותה מיומנות נטענת מיד" : "מיומנות זו נטענת מיד",
  loseAllAdrenaline: () => "אתה מאבד את כל האדרנלין",
  rechargesAllYourOtherSkills: () => "טוען מחדש את כל המיומנויות האחרות שלך",
  rechargesAllYourStances: () => "טוען מחדש את כל העמידות שלך",
  rechargesAllYourOtherSkills2: (p) =>
    `טוען מחדש את כל ${OTHER_SKILLS[p.which] ?? definite(pluralNoun(spaced(p.which)))} ${p.which === "signet" ? "האחרים" : "האחרות"} שלך`,
  rechargesAllYour: (p) => {
    const [kind, owner] = splitKind(p.rechargedKind);
    return owner === ""
      ? `טוען מחדש את כל ${definite(kind)} שלך`
      : `טוען מחדש את כל ${kind} ${owner} שלך`;
  },
  allOfYourSpiritsDie: () => "כל הרוחות שלך מתות",
  summonsPlusOnePerCorpseExploited: (p) =>
    `מזמן ${p.text}` + (p.perExploitedCorpse === true ? ", ועוד אחד לכל גופה מנוצלת" : ""),
  setsATrap: () => "מציב מלכודת",
  pulseTargetCreatesASymbolMarksThe: (p) =>
    p.kind === "pulse"
      ? p.anchor === "target"
        ? "יוצר סמל"
        : "מסמן את הקרקע"
      : p.anchor === "corpse"
        ? "יוצר באר"
        : "יוצר מגן",
  forSeconds: (p) => `${p.what} ${p.where} למשך ${secondsOf(p.magnitude)}`,
  seconds3: (p) => secondsOf(p.magnitude),
  forEachSignetYouHaveEquipped: (p) => (p.perOwnSignet === true ? " על כל חותם בסרגל שלך" : ""),
  allOfTheTargetSSkillsAre: (p) => `כל המיומנויות של היעד מושבתות למשך ${p.time}`,
  theTargetSEliteSkillIsDisabled: (p) => `מיומנות העילית של היעד מושבתת למשך ${p.time}`,
  oneOfTheTargetSSpellsAt: (p) => `אחד הלחשים של היעד, באקראי, מושבת למשך ${p.time}`,
  allOfTheTargetSAttackSkills: (p) => `כל מיומנויות ההתקפה של היעד מושבתות למשך ${p.time}`,
  theInterruptedSkillIsDisabledFor: (p) => `המיומנות שנקטעה מושבתת למשך ${p.time}${p.perSignet}`,
  centreInterruptedHoldingThatSkillHaveIt: (p) =>
    p.which === "centre-interrupted"
      ? `שיש להם את אותה מיומנות: היא מושבתת אצלם למשך ${p.time}`
      : `אותה מיומנות וכל המיומנויות מאותה תכונה מושבתות למשך ${p.time}`,
  thisSkillBecomesTheOneYouRemoved: (p) =>
    `מיומנות זו הופכת לזו שהסרת, למשך ${secondsOf(p.seconds)}`,
  thisSkillBecomesThatRandomSpellSpell: (p) =>
    `מיומנות זו הופכת ל${p.which === "random-spell" ? "לחש ההוא" : "מיומנות ההיא"} לאותו פרק זמן`,
  thisSkillBecomesItsTargetSNon: (p) =>
    `מיומנות זו הופכת למיומנות העילית של היעד שאינה צורה, למשך ${secondsOf(p.magnitude)}`,
  takeControlOfTargetEnemySpirit: () => "אתה משתלט על רוח האויב שבמטרה",
  becomeYourMinionsWhileYouBear: (p) => `הופכים למשרתים שלך כל עוד אתה נושא את ${p.name}`,
  targetMinionWithAMasterBecomesMasterless: (p) =>
    `משרת שבמטרה ושיש לו אדון נותר ללא אדון; משרת ללא אדון הופך לשלך ונרפא ב-${p.magnitude} חיים`,
  leadCountsAsALeadAttackCounts: (p) =>
    p.role === "lead" ? "נחשבת להתקפה פותחת" : "נחשבת להתקפת יד שנייה",
  targetSuffersOvercast: (p) => `היעד סובל מ-${p.magnitude} עומס יתר`,
  thisSkillThisSkillThatSkill: (p) => (p.of === "this-skill" ? "מיומנות זו" : "אותה מיומנות"),
  forEachRemoved2: (p) =>
    p.perRemoved === undefined ? "" : ` על כל ${CATEGORY[p.perRemoved].one} שהוסר`,
  takesSecondsLongerToRecharge: (p) => `${p.which} נטענת ${secondsOf(p.magnitude)} יותר${p.each}`,
  that: (p) => ` ${p.onlyIf}`,
  ifItStrikesAFoe: (p) => `אם הוא פוגע באויב${p.whom}: ${p.text}`,
  from: (p) => `${p.text} מאת ${p.from}`,
  takeDamageForEachPointOfEnergy: (p) =>
    `סופגים ${p.amount} ${damageNoun(p.type)}` +
    (p.perEnergyLost === undefined ? "" : " על כל נקודת אנרגיה שאבדה"),
  areInterruptedAreInterruptedIfCasting: (p) =>
    p.only === undefined ? "נקטעים" : "נקטעים, אם הם באמצע הטלה",
  areKnockedDownForS: (p) => `מופלים למשך ${p.durationSeconds} שנ׳`,
  foesFoeCreaturesGain: (p) =>
    p.hits === "foes" || p.hits === "foe-creatures" ? p.suffered : `מקבלים ${p.sufferedWhat}`,
  gainHealthEqualToThisSpellS2: () => "מקבלים חיים כגובה בונוס החסד האלוהי של הלחש הזה",
  gain3: (p) => `מקבלים ${healedAmount(p.text)}`,
  gainHealth: (p) => `מקבלים ${p.amount} חיים`,
  loseHealth: (p) => `מאבדים ${p.amount} חיים`,
  youFromEach: (p) => `אתה ${p.text} מכל אחד`,
  transferAllTheirConditionsToYou: () => "מעבירים אליך את כל הפגעים שלהם",
  resurrect: (p) =>
    p.kind === "resurrect" ? p.text.replace(/^מחיה את היעד/, "קמים לתחייה") : p.text,
  and5: (p) => (p.length === 0 ? (p.last ?? "") : `${p.parts} ${attach("ו", p.last2)}`),
  perAlliedMinionsOwnMinionsMinionOne: (p) =>
    `; ${p.text} לכל ${p.hits === "allied-minions" || p.hits === "own-minions" ? "משרת" : "מטרה"}`,
  per: (p) => ` לכל ${counted(p.perCountNoun)}`,
  damage3: (p) => `${p.amount} ${damageNoun(p.type)}${p.each}`,
  healHealsEnergy: (p) =>
    p.kind === "heal" ? `מרפא ב-${p.amount}${p.each}` : `+${p.amount} אנרגיה${p.each}`,
  drainsEnergy: (p) => `מנקז ${p.magnitude} אנרגיה`,
  stealsEnergy: (p) => `גונב ${p.magnitude} אנרגיה`,
  stealsHealth: (p) => `גונב ${p.magnitude} חיים`,
  resurrectsEnergy: (p) => `מחיה, ${p.energy}% אנרגיה`,
  resurrectsHealth: (p) => `מחיה, ${p.health}% חיים`,
  resurrectsPetsHealth: (p) => `מחיה חיות לוויה, ${p.health}% חיים`,
  healsOfYourHealth: (p) => `מרפא ${p.percent}% מ${shareOf(p.fractionOfCurrent, "החיים שלך")}`,
  balancesHealthWithTargetFoe: () => "משווה חיים עם האויב שבמטרה",
  allUpTo: (p) => (p.current === p.Infinity ? "כל" : `עד ${p.moving}`),
  andFoesWithinOfIt: (p) =>
    ` ולאויבים ${AREA_AROUND_TARGET.get(p.copyToFoesWithin) ?? `בטווח ${p.copyToFoesWithin2} מהיעד`}`,
  withOfTheirRemainingDurations: (p) => ` עם ${p.durationMultiplier}% מהזמן שנותר להם`,
  movesConditionsFromFoesWithinOfIt: (p) =>
    `מעביר ${p.count === "כל" ? "את כל ה" : `${p.count} `}פגעים${p.lasting} מאויבים ${AREA_AROUND_TARGET.get(p.foesWithin) ?? `בטווח ${p.foesWithin2} מהיעד`} אל היעד`,
  casterMovesOfYourConditionsToThe: (p) =>
    p.from === "caster"
      ? `מעביר ${p.count === "כל" ? "את כל הפגעים שלך" : `${p.count} מהפגעים שלך`}${p.lasting} אל היעד${p.copies}`
      : `מעביר ${p.count === "כל" ? "את כל הפגעים של היעד" : `${p.count} מהפגעים של היעד`}${p.lasting} אליך`,
  youAreHealedForForEach: (p) => `${p.moves}; אתה נרפא ב-${p.magnitude} על כל אחד`,
  areDisabledForSeconds: (p) => `מושבתות למשך ${secondsOf(p.seconds)}`,
  allOfYourSkills: (p) => `כל המיומנויות שלך ${p.time}`,
  allOfYourOtherSkills: (p) => `כל המיומנויות האחרות שלך ${p.time}`,
  allOfYourOtherNonAttackSkills: (p) => `כל המיומנויות האחרות שלך שאינן התקפות ${p.time}`,
  allOfYourOtherAttackSkillsYour: (p) =>
    p.exceptWeapon === undefined
      ? `כל מיומנויות ההתקפה האחרות שלך ${p.time}`
      : `מיומנויות ההתקפה שלך שאינן התקפות ${WEAPON_WORD[p.exceptWeapon]} ${p.time}`,
  allOfYourNonAttackSkills: (p) => `כל המיומנויות שלך שאינן התקפות ${p.time}`,
  s4: (p) => pluralNoun(typeName(p.type)),
  yourAnd: (p) =>
    `${definite(p.types)} שלך ${isFem(p.types.split(" ו")[0] ?? "") ? p.time : masculine(p.time)}`,
  allOfYourSpells: (p) => `כל הלחשים שלך ${masculine(p.time)}`,
  allOfYourOther: (p) => `כל המיומנויות ${p.others ? "האחרות " : ""}שלך של ${p.name} ${p.time}`,
  exceptAnd: (p) => (p.length === 0 ? "" : ` מלבד ${p.except}`),
  allOfYourNonSkills: (p) => `כל המיומנויות שלך שאינן של ${p.name}${p.exceptText} ${p.time}`,
  yourWholeParty: () => "כל החבורה שלך",
  composedAffectsWhere2: (p) => `${AREA_WHO[p.affects]} ${p.where}`,
  radius: (p) => `רדיוס ${p.radius}`,
  andAroundYou: (p) => `${TARGET_TEXT[p.target]}, ו${AREA_WHO[p.affects]} ${aroundYou(p.where)}`,
  range: (p) => `טווח ${p.range}`,
  upTo4: (p) => `עד ${p.maxTargets} ${p.who}`,
  withinOfIt: (p) => AREA_AROUND_TARGET.get(p.radius) ?? `בטווח ${p.radius2} מהיעד`,
  and6: (p) => `${TARGET_TEXT[p.target]}, ${attach("ו", p.count)} ${p.where}`,
  rangeRadius: (p) => `טווח ${p.range}, רדיוס ${p.radius}`,
  free: () => "חינם",
  adrenaline: (p) => `${p.amount} אדרנלין`,
  composedAmount: (p) => ` (${p.amount})`,
  energy8: (p) => `${p.cost} אנרגיה${p.base}${p.overcast}`,
  overcast: (p) => `, ${p.overcast} עומס יתר`,
  instant: () => "מיידי",
  composedActivationBase: (p) => (p.activation === p.base ? p.base : `${p.activation} (${p.base})`),
  dealsNoDamage: () => "לא מסב נזק",
  dealsOnlyDamageDamage: (p) =>
    p.weaponless
      ? `מסב רק ${p.bonus} ${damageOf(p.damageType)}`
      : `+${p.bonus} ${damageOf(p.damageType)}`,
  damage4: (p) => `${p.condition}: +${p.more} נזק`,
  damageOnThem: (p) => `+${p.amount} נזק ${p.perCount}`,
  cannotBeBlocked2: () => "לא ניתנת לחסימה",
  cannotBeBlocked3: (p) => `${p.condition}: לא ניתנת לחסימה`,
  chanceToMissWithOrLess: (p) => `${p.chance}% סיכוי להחטיא עם ${p.name} ${p.rank} או פחות`,
  resultsInACriticalHit: () => "גורמת למכה קריטית",
  resultsInACriticalHit2: (p) => `${p.condition}: גורמת למכה קריטית`,
  hitsUpToAdjacentFoesToo: (p) => `פוגעת גם בעד ${p.cleaveTargets} אויבים בצמידות`,
  hitsEveryAdjacentFoe: (p) => `${p.condition}: פוגעת בכל האויבים בצמידות`,
  armorPenetration2: (p) => `${p.armorPenetration}% חדירת שריון`,
  ifBlocked: (p) => `אם היא נחסמת: ${p.text}`,
  onACriticalHit: (p) => `במכה קריטית: ${p.text}`,
  ifItFailsToHit: (p) => `אם היא מחטיאה: ${p.text}`,
  asItIsUsed: (p) => `בעת השימוש: ${p.text}`,
  allYourPreparationsAreRemoved: () => "כל ההכנות שלך מוסרות",
  fliesAsFast: (p) => `עף מהר פי ${p.multiplier}`,
  fliesAsFast2: (p) => `${p.condition}: עף מהר פי ${p.multiplier}`,
  only: (p) => `; ${p.condition}, רק 1`,
  eachDealingLessDamage: (p) => `, כל אחד מסב ${p.value}% פחות נזק`,
  strikesTwice: () => "מכה פעמיים",
  strikesTimes: (p) => `מכה ${timesOf(p.count)}`,
  shootsArrowsAtOnce: (p) => `יורה ${p.count} חצים בבת אחת${p.weaker}${p.fewer}`,
  whileActivating: (p) => `בזמן ההפעלה: ${p.status}`,
  easilyInterrupted: () => "נקטעת בקלות",
  failureChanceWithOrLess: (p) => `${p.chance}% סיכוי להיכשל עם ${p.name} ${p.rank} או פחות`,
  activatesFasterSlower: (p) =>
    `${p.condition}: מופעלת ${p.multiplier < 1 ? "מהר" : "לאט"} יותר ב-${p.value}%`,
  healthGainFromDivineFavorIsDoubled: () => "החיים מחסד אלוהי מוכפלים",
  projectilesEachCanBeDodged: (p) => `${p.shots} קליעים: אפשר להתחמק מכל אחד`,
  aProjectileAtEachFoeEachCan: (p) =>
    p.spread === true ? "קליע אל כל אויב: אפשר להתחמק מכל אחד" : "קליע: אפשר להתחמק ממנו",
  halfTheNormalRange: () => "מחצית הטווח הרגיל",
  orSacrificesHealthIfNoneIsNear: (p) =>
    `, או מקריב ${p.elseSacrificePercent}% חיים אם אין אחת בקרבת מקום`,
  targetExploitsTheCorpseNearestYourTarget: (p) =>
    (p.near === "target"
      ? "מנצל את הגופה הקרובה ביותר למטרה שלך"
      : p.all === true
        ? `מנצל כל גופה טרייה ${within(p.radius, p.radius2)}`
        : p.pick === "random"
          ? "מנצל גופה אקראית"
          : "מנצל את הגופה הקרובה ביותר") + p.value,
  whileOnYourBarAHealthFights: (p) =>
    `כל עוד היא בסרגל שלך, ${creature(p.name)} (${p.companionHealth} חיים) נלחם לצידך`,
  disabledForAfterUse: (p) => `מושבתת למשך ${seconds(p.disabledAfterUseSeconds)} אחרי השימוש`,
  takeAllConditionsFromYourAlliesWith: () =>
    "אתה לוקח את כל הפגעים מבני הברית שלך, כל אחד עם הזמן שנותר לו",
  hitOrMiss: (p) => `${p.text}, בין אם היא פוגעת ובין אם לא`,
  eliteFlash: (p) => {
    const type = TYPE_TEXT[p.type].replace(/\.$/, "");
    const flash = p.flash ? `${type} בזק` : type;
    return `${p.elite ? `${flash} עילית` : flash}.`;
  },
  moraleBoost: (p) =>
    p.rechargesOnMoraleBoost === true ? "חיזוק מורל" : seconds(p.rechargeSeconds),
  hexHexesS2: (p) => pluralNoun(p.kind),
} satisfies DescribeWords as DescribeWords;
