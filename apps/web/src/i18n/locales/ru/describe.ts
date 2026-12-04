import { EN_WORDS, type DescribeWords } from "@vibewars/game-core";

import names from "./game.js";

/** JavaScript's \b only knows ASCII: it never matches beside a Cyrillic letter. */
const wholeWord = (pattern: string, flags = ""): RegExp =>
  new RegExp(`(?<!\\p{L})(?:${pattern})(?!\\p{L})`, `u${flags}`);

type Words = DescribeWords;
type Category = Parameters<Words["categoryNoun"]>[1];
type Weapon = Parameters<Words["whileWielding"]>[0]["weapon"];
type DamageKind = Parameters<Words["typeWord"]>[0];
type ChainKind = keyof Words["chainRoleText"];
type SkillKind = keyof Words["typeText"];

function lowerFirst(text: string): string {
  return `${text.charAt(0).toLowerCase()}${text.slice(1)}`;
}

function capitalize(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

function seconds(value: number): string {
  // Whole seconds read better than "2,0 с"; fractions keep one decimal.
  return Number.isInteger(value) ? `${String(value)} с` : `${value.toFixed(1).replace(".", ",")} с`;
}

/** The Russian plural class of a count: 1 (21, 31…), 2-4 (not 12-14), or the rest. */
function pluralClass(count: number | string): "one" | "few" | "many" {
  const text = String(count).trim();
  const digits = /(\d+(?:[.,]\d+)?)\D*$/.exec(text)?.[1];
  if (digits === undefined) {
    return "many";
  }
  if (/[.,]/.test(digits)) {
    return "few";
  }
  const value = Number(digits);
  const tens = value % 100;
  const ones = value % 10;
  if (ones === 1 && tens !== 11) {
    return "one";
  }
  return ones >= 2 && ones <= 4 && !(tens >= 12 && tens <= 14) ? "few" : "many";
}

function plural(count: number | string, one: string, few: string, many: string): string {
  const kind = pluralClass(count);
  return kind === "one" ? one : kind === "few" ? few : many;
}

/** "5 секунд", "2 секунды", "1 секунду": the accusative "на" and "длится" take. */
function sek(count: number | string): string {
  return `${String(count)} ${plural(count, "секунду", "секунды", "секунд")}`;
}

type Gender = "m" | "f" | "n";

interface CategoryForms {
  /** Nominative singular: "порча". */
  readonly one: string;
  /** Accusative singular: "порчу". */
  readonly acc: string;
  /** Genitive singular, also what 2-4 take: "порчи". */
  readonly gen: string;
  /** Prepositional singular: "порче". */
  readonly loc: string;
  /** Nominative and accusative plural: "порчи". */
  readonly all: string;
  /** Genitive plural, what 5 and more take: "порч". */
  readonly many: string;
  readonly gender: Gender;
}

const CATEGORY: Record<Category, CategoryForms> = {
  condition: {
    one: "состояние",
    acc: "состояние",
    gen: "состояния",
    loc: "состоянии",
    all: "состояния",
    many: "состояний",
    gender: "n",
  },
  hex: {
    one: "порча",
    acc: "порчу",
    gen: "порчи",
    loc: "порче",
    all: "порчи",
    many: "порч",
    gender: "f",
  },
  enchantment: {
    one: "зачарование",
    acc: "зачарование",
    gen: "зачарования",
    loc: "зачаровании",
    all: "зачарования",
    many: "зачарований",
    gender: "n",
  },
  stance: {
    one: "стойка",
    acc: "стойку",
    gen: "стойки",
    loc: "стойке",
    all: "стойки",
    many: "стоек",
    gender: "f",
  },
  preparation: {
    one: "подготовка",
    acc: "подготовку",
    gen: "подготовки",
    loc: "подготовке",
    all: "подготовки",
    many: "подготовок",
    gender: "f",
  },
  glyph: {
    one: "глиф",
    acc: "глиф",
    gen: "глифа",
    loc: "глифе",
    all: "глифы",
    many: "глифов",
    gender: "m",
  },
  shout: {
    one: "клич",
    acc: "клич",
    gen: "клича",
    loc: "кличе",
    all: "кличи",
    many: "кличей",
    gender: "m",
  },
  chant: {
    one: "песнь",
    acc: "песнь",
    gen: "песни",
    loc: "песни",
    all: "песни",
    many: "песней",
    gender: "f",
  },
  echo: {
    one: "эхо",
    acc: "эхо",
    gen: "эха",
    loc: "эхе",
    all: "эха",
    many: "эх",
    gender: "n",
  },
  "weapon-spell": {
    one: "заклинание оружия",
    acc: "заклинание оружия",
    gen: "заклинания оружия",
    loc: "заклинании оружия",
    all: "заклинания оружия",
    many: "заклинаний оружия",
    gender: "n",
  },
  item: {
    one: "предмет",
    acc: "предмет",
    gen: "предмета",
    loc: "предмете",
    all: "предметы",
    many: "предметов",
    gender: "m",
  },
  form: {
    one: "форма",
    acc: "форму",
    gen: "формы",
    loc: "форме",
    all: "формы",
    many: "форм",
    gender: "f",
  },
  "skill-effect": {
    one: "эффект навыка",
    acc: "эффект навыка",
    gen: "эффекта навыка",
    loc: "эффекте навыка",
    all: "эффекты навыков",
    many: "эффектов навыков",
    gender: "m",
  },
  environment: {
    one: "эффект окружения",
    acc: "эффект окружения",
    gen: "эффекта окружения",
    loc: "эффекте окружения",
    all: "эффекты окружения",
    many: "эффектов окружения",
    gender: "m",
  },
};

const CATEGORY_ID =
  /\b(skill-effect|weapon-spell|condition|hex|enchantment|stance|preparation|glyph|shout|chant|echo|item|form)\b/g;

/** Category ids that reach a sentence raw, in the given case. */
function categoryIds(text: string, form: "acc" | "gen" | "one" = "acc"): string {
  return text.replace(CATEGORY_ID, (id) => CATEGORY[id as Category][form]);
}

/** A category after a count, as an object: "1 порчу", "2 порчи", "5 порч", "все порчи". */
function categoryNoun(count: number | "all", category: Category): string {
  const forms = CATEGORY[category];
  if (count === "all") {
    return forms.all;
  }
  return plural(count, forms.acc, forms.gen, forms.many);
}

/** A category on its own, as "есть" and "под действием" take: "порча". */
function aCategory(category: Category): string {
  return CATEGORY[category].one;
}

/** "никакой другой порчи", "никакого другого глифа", "никакого другого эха". */
function noOther(category: Category, other: string, noun: string): string {
  const { gender } = CATEGORY[category];
  const none = gender === "f" ? "никакой" : "никакого";
  const adjective = other === "" ? "" : gender === "f" ? "другой " : "другого ";
  return `${none} ${adjective}${noun}`;
}

/** "каждую снятую порчу", "каждое снятое зачарование", "каждый снятый глиф". */
function eachRemoved(category: Category): string {
  const { acc, gender } = CATEGORY[category];
  const each =
    gender === "f" ? "каждую снятую" : gender === "n" ? "каждое снятое" : "каждый снятый";
  return `${each} ${acc}`;
}

const SKILL_NOUN: Readonly<Record<string, string>> = {
  attack: "атака",
  spell: "заклинание",
  enchantment: "зачарование",
  hex: "порча",
  signet: "печать",
  shout: "клич",
  stance: "стойка",
  preparation: "подготовка",
  glyph: "глиф",
  chant: "песнь",
  echo: "эхо",
  "weapon-spell": "заклинание оружия",
  "nature-ritual": "ритуал природы",
  "binding-ritual": "связующий ритуал",
  ward: "оберег",
  well: "колодец",
  "item-spell": "заклинание предмета",
  trap: "ловушка",
  "pet-attack": "атака питомца",
  form: "форма",
  skill: "навык",
  elite: "элитный навык",
};

/** A skill type id as its Russian noun; anything else passes as it came. */
function spaced(word: string): string {
  return SKILL_NOUN[word] ?? word.replaceAll("-", " ");
}

const PLURAL_ENDINGS: readonly (readonly [RegExp, string])[] = [
  [/элитный навык$/, "элитные навыки"],
  [/навык$/, "навыки"],
  [/атака питомца$/, "атаки питомца"],
  [/атака$/, "атаки"],
  [/заклинание оружия$/, "заклинания оружия"],
  [/заклинание предмета$/, "заклинания предметов"],
  [/заклинание$/, "заклинания"],
  [/зачарование$/, "зачарования"],
  [/подготовка$/, "подготовки"],
  [/порча$/, "порчи"],
  [/печать$/, "печати"],
  [/клич$/, "кличи"],
  [/стойка$/, "стойки"],
  [/глиф$/, "глифы"],
  [/песнь$/, "песни"],
  [/эхо$/, "эха"],
  [/ритуал природы$/, "ритуалы природы"],
  [/связующий ритуал$/, "связующие ритуалы"],
  [/оберег$/, "обереги"],
  [/колодец$/, "колодцы"],
  [/ловушка$/, "ловушки"],
  [/форма$/, "формы"],
  [/очко$/, "очки"],
  [/союзник$/, "союзники"],
  [/враг$/, "враги"],
  [/дух$/, "духи"],
  [/прислужник$/, "прислужники"],
];

/** A Russian noun's nominative plural. */
function pluralNoun(noun: string): string {
  for (const [ending, form] of PLURAL_ENDINGS) {
    if (ending.test(noun)) {
      return noun.replace(ending, form);
    }
  }
  return noun;
}

const NOUN_GENITIVE_PLURAL: readonly (readonly [RegExp, string])[] = [
  [wholeWord("^союзники"), "союзников"],
  [wholeWord("^враги"), "врагов"],
  [wholeWord("^мёртвые союзники"), "мёртвых союзников"],
  [wholeWord("^сбитые с ног враги"), "сбитых с ног врагов"],
  [wholeWord("^духи"), "духов"],
  [wholeWord("^прислужники"), "прислужников"],
  [wholeWord("^твои духи"), "твоих духов"],
  [wholeWord("^твои прислужники"), "твоих прислужников"],
  [wholeWord("^твои"), "твоих"],
  [wholeWord("^его"), "его"],
];

/** A plural after "число": the genitive its head noun takes. */
function genitivePlural(text: string): string {
  for (const [head, form] of NOUN_GENITIVE_PLURAL) {
    if (head.test(text)) {
      return categoryGenitive(text.replace(head, form));
    }
  }
  return categoryGenitive(text);
}

/** Category plurals in a counted phrase, made genitive: "его порчи" to "его порч". */
function categoryGenitive(text: string): string {
  let said = text;
  for (const forms of Object.values(CATEGORY)) {
    said = said.replace(wholeWord(forms.all, "g"), forms.many);
  }
  return said;
}

interface DamageForms {
  /** An adjective before "урон", in the nominative and the genitive: "рубящий", "рубящего". */
  readonly nom?: string;
  readonly gen?: string;
  /** An instrumental after "урон": "огнём". */
  readonly by?: string;
}

const DAMAGE_WORD: Record<DamageKind, DamageForms> = {
  slashing: { nom: "рубящий", gen: "рубящего" },
  piercing: { nom: "колющий", gen: "колющего" },
  blunt: { nom: "дробящий", gen: "дробящего" },
  fire: { by: "огнём" },
  cold: { by: "холодом" },
  lightning: { by: "молнией" },
  earth: { by: "землёй" },
  chaos: { by: "хаосом" },
  dark: { by: "тьмой" },
  holy: { nom: "святой", gen: "святого" },
  shadow: { by: "тенью" },
  typeless: {},
};

function typeWord(type: DamageKind): string {
  return type === "typeless" ? "" : ` ${DAMAGE_WORD[type].gen ?? DAMAGE_WORD[type].by ?? ""}`;
}

/** A word `typeWord` said, back to its id. */
const TYPE_BY_WORD = new Map(
  (Object.keys(DAMAGE_WORD) as DamageKind[]).map((type) => [typeWord(type).trim(), type] as const),
);

/** Damage after a number, the genitive: "63 рубящего урона", "63 урона огнём". */
function damageNoun(type: DamageKind): string {
  const { gen, by } = DAMAGE_WORD[type];
  return `${gen === undefined ? "" : `${gen} `}урона${by === undefined ? "" : ` ${by}`}`;
}

/** Damage after a number, from an id or a word said by `typeWord`. */
function damageOf(word: string): string {
  const said = word.trim();
  const type = said in DAMAGE_WORD ? (said as DamageKind) : TYPE_BY_WORD.get(said);
  return type === undefined ? `урона ${said}`.trim() : damageNoun(type);
}

/** Damage named as a whole: "урон огнём", "рубящий урон". */
function damageAcc(type: DamageKind): string {
  const { nom, by } = DAMAGE_WORD[type];
  return `${nom === undefined ? "" : `${nom} `}урон${by === undefined ? "" : ` ${by}`}`;
}

/** Damage named as a whole by id, the two broad kinds included. */
function damageNamed(type: DamageKind | "elemental" | "physical"): string {
  return type === "physical"
    ? "физический урон"
    : type === "elemental"
      ? "стихийный урон"
      : damageAcc(type);
}

/** Armor "against" a damage kind: "урона огнём", "физического урона". */
function damageAgainst(kind: string): string | undefined {
  if (kind === "physical") {
    return "физического урона";
  }
  if (kind === "elemental") {
    return "стихийного урона";
  }
  return kind in DAMAGE_WORD ? damageNoun(kind as DamageKind) : undefined;
}

/** A skill phrase in the genitive, as "целью" takes: "твоего элитного навыка". */
function skillGenitive(text: string): string {
  return text
    .replace(wholeWord("элитный"), "элитного")
    .replace(wholeWord("адреналиновый"), "адреналинового")
    .replace(wholeWord("навык"), "навыка")
    .replace(wholeWord("заклинание"), "заклинания")
    .replace(wholeWord("порча"), "порчи");
}

const NEEDED_WEAPON: Record<Weapon, string> = {
  axe: "топор",
  sword: "меч",
  hammer: "молот",
  daggers: "кинжалы",
  scythe: "коса",
  spear: "копьё",
  bow: "лук",
  melee: "оружие ближнего боя",
};

const WITH_WEAPON: Record<Weapon, string> = {
  axe: "топором",
  sword: "мечом",
  hammer: "молотом",
  daggers: "кинжалами",
  scythe: "косой",
  spear: "копьём",
  bow: "из лука",
  melee: "в ближнем бою",
};

const WEAPON_WORD: Record<Weapon, string> = {
  axe: "топором",
  sword: "мечом",
  hammer: "молотом",
  daggers: "кинжалами",
  scythe: "косой",
  spear: "копьём",
  bow: "из лука",
  melee: "ближнего боя",
};

/** A weapon not held, the genitive "кроме" takes. */
const OTHER_THAN_WEAPON: Record<Weapon, string> = {
  axe: "топора",
  sword: "меча",
  hammer: "молота",
  daggers: "кинжалов",
  scythe: "косы",
  spear: "копья",
  bow: "лука",
  melee: "оружия ближнего боя",
};

function wielding(weapon: Weapon | undefined): string {
  return weapon === undefined ? "" : `, если в руках ${NEEDED_WEAPON[weapon]}`;
}

function weaponAttacks(weapon: Weapon | undefined): string {
  return weapon === undefined ? "атаки" : `атаки ${WEAPON_WORD[weapon]}`;
}

function attackSkills(weapon: Weapon | undefined): string {
  return weapon === undefined ? "атакующие навыки" : `атакующие навыки ${WEAPON_WORD[weapon]}`;
}

const CHAIN_ARTICLED: Record<ChainKind, string> = {
  lead: "начальную атаку",
  "off-hand": "атаку второй рукой",
  dual: "двойную атаку",
};

/** A chain role after "после": "начальной атаки". */
const CHAIN_AFTER: Record<ChainKind, string> = {
  lead: "начальной атаки",
  "off-hand": "атаки второй рукой",
  dual: "двойной атаки",
};

const TYPE_TEXT: Words["typeText"] = {
  attack: "Атака.",
  spell: "Заклинание.",
  enchantment: "Заклинание зачарования.",
  hex: "Заклинание порчи.",
  signet: "Печать.",
  shout: "Клич.",
  stance: "Стойка.",
  preparation: "Подготовка.",
  glyph: "Глиф.",
  chant: "Песнь.",
  echo: "Эхо.",
  "weapon-spell": "Заклинание оружия.",
  "nature-ritual": "Ритуал природы.",
  "binding-ritual": "Связующий ритуал.",
  ward: "Заклинание оберега.",
  well: "Заклинание колодца.",
  "item-spell": "Заклинание предмета.",
  trap: "Ловушка.",
  "pet-attack": "Атака питомца.",
  form: "Форма.",
  skill: "Навык.",
};

/** The gender of each type's head noun: what "элитный" agrees with. */
const GENDER_OF_TYPE: Record<SkillKind, Gender> = {
  attack: "f",
  spell: "n",
  enchantment: "n",
  hex: "n",
  signet: "f",
  shout: "m",
  stance: "f",
  preparation: "f",
  glyph: "m",
  chant: "f",
  echo: "n",
  "weapon-spell": "n",
  "nature-ritual": "m",
  "binding-ritual": "m",
  ward: "n",
  well: "n",
  "item-spell": "n",
  trap: "f",
  "pet-attack": "f",
  form: "f",
  skill: "m",
};

const ELITE = { m: "элитный", f: "элитная", n: "элитное" } as const;
const FLASH = { m: "мгновенный", f: "мгновенная", n: "мгновенное" } as const;

function typeName(type: SkillKind): string {
  return lowerFirst(TYPE_TEXT[type].replace(/\.$/, ""));
}

const TYPE_STEM: Record<SkillKind, string> = {
  attack: "атака",
  spell: "заклинание",
  enchantment: "зачарование",
  hex: "порча",
  signet: "печать",
  shout: "клич",
  stance: "стойка",
  preparation: "подготовка",
  glyph: "глиф",
  chant: "песнь",
  echo: "эхо",
  "weapon-spell": "заклинание оружия",
  "nature-ritual": "ритуал природы",
  "binding-ritual": "связующий ритуал",
  ward: "оберег",
  well: "колодец",
  "item-spell": "заклинание предмета",
  trap: "ловушка",
  "pet-attack": "атака питомца",
  form: "форма",
  skill: "навык",
};

/** A type after "кроме": "порчи". */
const TYPE_GENITIVE: Partial<Record<SkillKind, string>> = {
  attack: "атак",
  spell: "заклинаний",
  enchantment: "зачарований",
  hex: "порчи",
  signet: "печатей",
  shout: "кличей",
  stance: "стоек",
  preparation: "подготовок",
  glyph: "глифов",
  chant: "песней",
  echo: "эха",
  "weapon-spell": "заклинаний оружия",
  "nature-ritual": "ритуалов природы",
  "binding-ritual": "связующих ритуалов",
  ward: "оберегов",
  well: "колодцев",
  "item-spell": "заклинаний предметов",
  trap: "ловушек",
  "pet-attack": "атак питомца",
  form: "форм",
};

/** Words joined around a head noun: adjectives before it, what owns it after, in brackets. */
function compound(words: string): string {
  const parts = words
    .replace(/\bprimary\b/g, "основной характеристики")
    .replace(/\belemental\b/g, "стихий")
    .trim();
  const headed = /^(.*?)\s*(навык|заклинание|порча)$/u.exec(parts);
  if (headed === null) {
    return parts;
  }
  const owners = (headed[1] ?? "").trim();
  const head = headed[2] ?? "";
  const adjectivePattern = "(элитный|адреналиновый)";
  const adjectives = owners.match(wholeWord(adjectivePattern, "g")) ?? [];
  const nots = [...owners.matchAll(/не-([a-z-]+)/g)].map(
    (match) => `кроме ${TYPE_GENITIVE[match[1] as SkillKind] ?? match[1] ?? ""}`,
  );
  const rest = [
    ownersAfter(
      owners
        .replace(wholeWord(adjectivePattern, "g"), "")
        .replace(/не-[a-z-]+/g, "")
        .replace(/\s+/g, " ")
        .trim(),
    ).replace(/^(\S+) \((.*)\)$/u, "$1, $2"),
    ...nots,
  ]
    .filter((part) => part !== "")
    .join(", ");
  const before = adjectives.length === 0 ? head : `${adjectives.join(" ")} ${head}`;
  return rest === "" ? before : `${before} (${rest})`;
}

const VERB_TO_YOU: Readonly<Record<string, string>> = {
  есть: "есть",
  сбита: "сбит",
  сбит: "сбит",
  прерван: "прерван",
};

/** A 3rd-person singular verb as the 2nd: "атакует" to "атакуешь". */
function verbToYou(verb: string): string {
  const irregular = VERB_TO_YOU[verb];
  if (irregular !== undefined) {
    return irregular;
  }
  if (verb.endsWith("тся")) {
    return verb.replace(/тся$/, "шься");
  }
  if (/[еёи]т$/.test(verb)) {
    return verb.replace(/т$/, "шь");
  }
  return verb;
}

const VERB_TO_THEY: Readonly<Record<string, string>> = {
  может: "могут",
  есть: "есть",
  сбита: "сбиты",
  сбит: "сбиты",
  прерван: "прерваны",
  является: "являются",
};

/** A 3rd-person singular verb as the plural: "атакует" to "атакуют". */
function verbToThey(verb: string): string {
  const irregular = VERB_TO_THEY[verb];
  if (irregular !== undefined) {
    return irregular;
  }
  if (verb.endsWith("ся")) {
    const stem = verbToThey(verb.slice(0, -2));
    return stem === verb.slice(0, -2) ? verb : `${stem}ся`;
  }
  if (/[аеёиоуюяэ][её]т$/.test(verb)) {
    return verb.replace(/[её]т$/, "ют");
  }
  if (/[её]т$/.test(verb)) {
    return verb.replace(/[её]т$/, "ут");
  }
  if (/[жшчщ]ит$/.test(verb)) {
    return verb.replace(/ит$/, "ат");
  }
  if (verb.endsWith("ит")) {
    return verb.replace(/ит$/, "ят");
  }
  return verb;
}

/** A clause's leading verb, changed by `change`: a "не" before it stays. */
function changeFirstVerb(phrase: string, change: (verb: string) => string): string {
  return phrase.replace(
    /^(не )?(\S+)/u,
    (_, negation, verb: string) => `${(negation as string | undefined) ?? ""}${change(verb)}`,
  );
}

/** "произносит заклинание" said to its holder: "ты произносишь заклинание". */
function secondPerson(phrase: string): string {
  return changeFirstVerb(phrase, verbToYou).replace(wholeWord("его", "g"), "твой");
}

/** A `conditionText` with "цель" made "ты", the verb following. */
function yourCondition(text: string): string {
  const has = /^Если у цели (.*)$/u.exec(text);
  if (has !== null) {
    return `Если у тебя ${(has[1] ?? "").replace(wholeWord("чем у тебя"), "чем у цели")}`;
  }
  const on = /^Если на цели (.*)$/u.exec(text);
  if (on !== null) {
    return `Если на тебе ${on[1] ?? ""}`;
  }
  const match = /^Если цель (.*)$/u.exec(text);
  if (match === null) {
    return text;
  }
  return `Если ты ${secondPerson(match[1] ?? "")}`;
}

const NOM_TO_GEN = new Map(Object.values(CATEGORY).map((forms) => [forms.one, forms.gen] as const));
const GEN_TO_NOM = new Map(Object.values(CATEGORY).map((forms) => [forms.gen, forms.one] as const));

/** Case swap for what "есть" and "нет" govern: "есть порча" against "нет порчи". */
function swapObjectCase(text: string, table: ReadonlyMap<string, string>): string {
  const keys = [...table.keys()].sort((a, b) => b.length - a.length);
  for (const key of keys) {
    if (text.startsWith(key) && !/\p{L}/u.test(text.charAt(key.length))) {
      return `${table.get(key) ?? key}${text.slice(key.length)}`;
    }
  }
  return text;
}

function negatedText(text: string): string {
  const hasNone = /^Если (у цели|у тебя|на цели|на тебе) нет (.*)$/u.exec(text);
  if (hasNone !== null) {
    return `Если ${hasNone[1] ?? ""} есть ${swapObjectCase(hasNone[2] ?? "", GEN_TO_NOM)}`;
  }
  const has = /^Если (у цели|у тебя|на цели|на тебе) есть (.*)$/u.exec(text);
  if (has !== null) {
    return `Если ${has[1] ?? ""} нет ${swapObjectCase(has[2] ?? "", NOM_TO_GEN)}`;
  }
  const amount = /^Если (у цели|у тебя) (меньше|больше) (.*)$/u.exec(text);
  if (amount !== null) {
    return `Если ${amount[1] ?? ""} не ${amount[2] ?? ""} ${amount[3] ?? ""}`;
  }
  const no = /^Если (цель|ты) не (.*)$/u.exec(text);
  if (no !== null) {
    return `Если ${no[1] ?? ""} ${no[2] ?? ""}`;
  }
  const plain = /^Если (цель|ты) (.*)$/u.exec(text);
  if (plain !== null) {
    return `Если ${plain[1] ?? ""} не ${plain[2] ?? ""}`;
  }
  const other = /^Если (.*)$/u.exec(text);
  if (other !== null) {
    return `Кроме случая, когда ${other[1] ?? ""}`;
  }
  return `Кроме случая: ${lowerFirst(text)}`;
}

function share(fraction: number): string {
  return fraction === 0.5 ? "половина" : `${String(Math.round(fraction * 100))}%`;
}

/** `share`, then of what: "половину твоего здоровья", "25% твоего здоровья". */
function shareOfYourHealth(fraction: number): string {
  return `${fraction === 0.5 ? "половину" : share(fraction)} твоего здоровья`;
}

/** What is taken, the noun included. */
function damageTaken(multiplier: number): string {
  if (multiplier === 2) {
    return "двойной урон";
  }
  if (multiplier === 0.5) {
    return "вдвое меньше урона";
  }
  return `${String(Math.round(multiplier * 100))}% урона`;
}

const TRIGGER_WHEN: Words["triggerWhen"] = {
  "bearer-casts-spell": "произносит заклинание",
  "bearer-attacks": "атакует",
  "bearer-attack-begins": "атакует",
  "bearer-uses-skill": "использует навык",
  "bearer-applies-hex": "накладывает порчу",
  "bearer-hits": "попадает атакой",
  "bearer-fails-to-hit": "промахивается",
  "bearer-takes-physical-damage": "получает физический урон",
  "bearer-takes-elemental-damage": "получает стихийный урон",
  "bearer-takes-damage": "получает урон",
  "bearer-takes-damage-from-foe": "получает урон или теряет здоровье от врага",
  "bearer-health-drops-below": "получает урон, опускающий здоровье ниже порога",
  "bearer-fatal-damage-negated": "избегает смертельного урона",
  "bearer-hit-by-attack": "получает удар атакой врага",
  "bearer-targeted-by-foe": "становится целью вражеского заклинания или атаки",
  "bearer-healed-by-skill": "получает исцеление от навыка",
  "bearer-blocks-melee": "блокирует атаку ближнего боя",
  "bearer-blocks-projectile": "блокирует атаку дальнего боя",
  "bearer-blocks": "блокирует",
  "bearer-interrupted": "оказывается прерван",
  "bearer-knocked-down": "оказывается сбит с ног",
  "bearer-sacrifices-health": "жертвует здоровьем",
  "bearer-knockdown-prevented": "избегает падения",
  "bearer-gains-hex-or-enchantment": "получает порчу или зачарование",
  "bearer-gains-enchantment": "получает зачарование",
  "bearer-loses-enchantment": "теряет зачарование",
  "bearer-loses-condition": "избавляется от состояния",
  "bearer-creates-creature": "создаёт существо",
  "bearer-gains-condition": "получает новое состояние",
  "bearer-chant-or-shout-ends": "теряет песнь или клич",
  "bearer-energy-empty": "остаётся без энергии",
  "bearer-energy-drops-empty": "теряет всю энергию",
  "source-targets-bearer": "становится целью твоего навыка",
  "source-bearer-apart": "оказывается далеко от тебя",
  "bearer-dies": "умирает",
  ends: "заканчивается",
  "ends-early": "заканчивается досрочно",
  expires: "истекает",
};

/** A radius table in Russian: the radii are the game's, only the words change. */
function inRussian(
  table: ReadonlyMap<number, string>,
  russian: Readonly<Record<string, string>>,
): ReadonlyMap<number, string> {
  return new Map([...table].map(([radius, english]) => [radius, russian[english] ?? english]));
}

const AREA_TEXT = inRussian(EN_WORDS.areaText, {
  adjacent: "вплотную",
  nearby: "поблизости",
  "in the area": "в области",
  "in earshot": "в пределах слышимости",
  "in compass range": "в пределах компаса",
});

const AREA_AROUND_TARGET = inRussian(EN_WORDS.areaAroundTarget, {
  "adjacent to it": "вплотную к цели",
  "nearby it": "поблизости от цели",
  "in the area around it": "в области вокруг цели",
  "in earshot of it": "в пределах слышимости цели",
});

const AREA_AROUND_CREATED = inRussian(EN_WORDS.areaAroundCreated, {
  "adjacent to that creature": "вплотную к этому существу",
  "near that creature": "поблизости от этого существа",
  "in earshot of that creature": "в пределах слышимости этого существа",
});

const AURA_WHO: Words["auraWho"] = {
  all: "Существа, кроме духов,",
  allies: "Союзники, кроме духов,",
  foes: "Враги, кроме духов,",
};

const AREA_WHO: Words["areaWho"] = {
  enemies: "Враги",
  allies: "Союзники",
  all: "Все",
};

const SPLASH_SIDE: Words["splashSide"] = {
  foes: "враги",
  "foe-creatures": "вражеские существа",
  "foe-minions": "вражеские прислужники",
  allies: "союзники",
  "non-spirit-allies": "союзники, кроме духов,",
  party: "члены отряда",
  "own-spirits": "твои духи",
  "own-minions": "твои остальные прислужники",
  "allied-minions": "союзные прислужники",
};

const TARGET_TEXT: Words["targetText"] = {
  self: "Ты",
  "single-enemy": "Враг",
  "single-ally": "Союзник",
  "single-other-ally": "Другой союзник",
  "single-any": "Любая цель",
  "single-dead-ally": "Мёртвый союзник",
  "allied-spirit": "Союзный дух",
  "enemy-spirit": "Вражеский дух",
  "enemy-minion": "Вражеский прислужник",
  "own-minion": "Один из твоих прислужников",
  "allied-minion": "Союзный прислужник",
  "allied-summoned-creature": "Союзное призванное существо",
  "single-ally-not-spirit": "Союзник, не являющийся духом",
  companion: "Твой питомец",
  "living-companion": "Твой живой питомец",
};

const TARGETS_WORDS: Words["targetsWords"] = {
  ally: "союзника",
  "other-ally": "другого союзника",
  foe: "врага",
};

const YOUR_NEXT_SKILL = "когда ты в следующий раз используешь навык";
const NEXT_SKILL = "когда он в следующий раз использует навык";
const DROPPED = "Эффект при сбрасывании";

function within(radius: number, radius2: string): string {
  return AREA_TEXT.get(radius) ?? `в радиусе ${radius2}`;
}

/** "когда ты блокируешь атаку ближнего боя" answered as "если это атака ближнего боя". */
function blockAnswer(text: string): string {
  return text.replace(
    /^в следующий раз, когда (?:ты блокируешь|он блокирует) (.+)$/u,
    (_, noun: string) => `если это ${noun.replace(/^атаку/u, "атака")}`,
  );
}

/** "Соседние враги", or after a possessive "Твои соседние духи". */
function placed(adjective: string, who: string): string {
  return who.startsWith("твои")
    ? `Твои ${adjective.toLowerCase()} ${who.replace(/^твои /u, "")}`
    : `${adjective} ${who}`;
}

const OTHER_SKILLS: Readonly<Record<string, string>> = { attack: "атаки", signet: "печати" };
const COUNTED: Readonly<Record<string, string>> = {
  enchantment: "зачарование",
  hex: "порчу",
  condition: "состояние",
};
const counted = (text: string): string =>
  text.replace(/\b(enchantment|hex|condition)\b/g, (word) => COUNTED[word] ?? word);

/** A status's name as an object: in quotes, so it stays in the nominative. */
function q(name: string): string {
  return name.startsWith("«") ? name : `«${name}»`;
}

/** A count of statuses, "all" said as a word. */
function countWord(count: string): string {
  return count === "all" ? "все" : count;
}

/** Conditions moved, as `allUpTo` counts them: "все состояния", "до 3 состояний". */
function movedConditions(count: string): string {
  return count === "все" ? "все состояния" : `${count} состояний`;
}

const escape = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Profession and attribute names, longest first, as one alternation. */
const OWNER = [...Object.values(names.professions), ...Object.values(names.attributes)]
  .sort((a, b) => b.length - a.length)
  .map(escape)
  .join("|");

const OWNED_NOUN =
  "заклинания|заклинание|навыки|навык|зачарования|зачарование|порчи|порча|печати|печать|атаки|атака|кличи|клич|песни|песнь|глифы|глиф|стойки|стойка|подготовки|подготовка";

const OWNED = new RegExp(
  `(?<!\\p{L})((?:${OWNER})(?: (?:${OWNER}))*) (${OWNED_NOUN})(?!\\p{L})`,
  "gu",
);

/** Names said before a noun, as the catalog joins them, moved after it: "заклинания (Монах)". */
function ownersAfter(text: string): string {
  return text.replace(OWNED, (_, owners: string, noun: string) => `${noun} (${owners})`);
}

/** A profession owning what is counted, after it in brackets: " (Монах)". */
function ownedAfter(whose: string): string {
  return whose.trim() === "" ? "" : ` (${whose.trim()})`;
}

/** "+24 fire брони" as said: "+24 брони против урона огнём". */
const kindedArmor = (text: string): string =>
  text.replace(/^(\S+) (\w+) брони$/u, (whole, amount: string, kind: string) => {
    const against = damageAgainst(kind);
    return against === undefined ? whole : `${amount} брони против ${against}`;
  });

export default {
  capitalize,
  lowerAll: lowerFirst,
  spaced,
  typeName,
  typeFirstWord: (type) => TYPE_STEM[type],
  blockAnswerWording: blockAnswer,
  loseWording: (text, fromSource, bearerIsFoe) =>
    text
      .replace(
        /^Вражеская цель теряет/u,
        fromSource ? "ты теряешь" : bearerIsFoe ? "он теряет" : "теряй",
      )
      .replace(wholeWord("которое у него есть"), "которое у тебя есть"),
  bearerWording: (text, bearerIsCaster) =>
    text
      .replace(/^Цель получает/u, "он получает")
      .replace(/^Цель теряет/u, bearerIsCaster ? "ты теряешь" : "он теряет"),
  ifItWording: (text) =>
    text
      .replace(/^Если у цели/u, "Если у него")
      .replace(/^Если на цели/u, "Если на нём")
      .replace(/^Если цель/u, "Если он"),
  gainWording: (text) => {
    const amount = lowerFirst(text).replace(/^исцеляет (?:на )?/u, "");
    return amount.includes("здоровья") ? amount : `${amount} здоровья`;
  },
  loseTargetWording: (text) => lowerFirst(text).replace(/^цель теряет/u, "теряют"),
  stealsWording: (text) => lowerFirst(text).replace(/^крадёт /u, "ты крадёшь "),
  returnedWording: (text) => lowerFirst(text).replace(/^воскрешает цель/u, "воскресают"),
  yourMinionsWording: (text) => text.replace(/^Твои остальные прислужники/u, "Твои прислужники"),
  onlyIfWording: (text) => {
    const has = /^Если (?:у цели|у тебя) (.*)$/u.exec(text);
    if (has !== null) {
      return `если у них ${has[1] ?? ""}`;
    }
    const on = /^Если (?:на цели|на тебе) (.*)$/u.exec(text);
    if (on !== null) {
      return `если на них ${on[1] ?? ""}`;
    }
    const match = /^Если цель (.*)$/u.exec(text);
    return match === null ? lowerFirst(text) : changeFirstVerb(match[1] ?? "", verbToThey);
  },
  splashOnlyClause: (condition) =>
    condition === ""
      ? ""
      : condition.startsWith("если ")
        ? `, ${condition}`
        : `, которые ${condition}`,
  eachOfWording: (reached, condition) =>
    condition === ""
      ? reached
      : condition.startsWith("если ")
        ? `${reached}, ${condition}`
        : `${reached}, которые ${condition}`,
  requiresWording: (text) => text.replace(/^Если /u, "Только если "),
  requirementWording: (text) =>
    text.startsWith("Если ") ? `только ${lowerFirst(text)}` : lowerFirst(text),
  requirementLine: (text) => lowerFirst(text).replace(/\.$/, ""),
  anyOfWording: (texts) => {
    const [first, ...rest] = texts;
    return [first ?? "Никогда", ...rest.map((text) => text.replace(/^Если /u, ""))].join(" или ");
  },
  allOfWording: (texts) => {
    const [first, ...rest] = texts;
    return [first ?? "Всегда", ...rest.map((text) => text.replace(/^Если /u, ""))].join(" и ");
  },
  seconds,
  blockedAttacks: { all: "атаки", melee: "атаки ближнего боя", projectile: "снаряды" },
  blockedAttack: { all: "атаку", melee: "атаку ближнего боя", projectile: "снаряд" },
  damageTaken,
  triggerWhen: TRIGGER_WHEN,
  secondPerson,
  arrowsWhen: { "bearer-hits": "попадают", "bearer-fails-to-hit": "промахиваются" },
  chantOrShoutEnds: "каждый раз, когда на нём заканчивается песнь или клич",
  energyEmpty: "когда его энергия падает до 0",
  dropped: DROPPED,
  targetsWords: TARGETS_WORDS,
  nextSkill: NEXT_SKILL,
  yourNextSkill: YOUR_NEXT_SKILL,
  creates: "каждый раз, когда ты создаёшь существо",
  areaAroundCreated: AREA_AROUND_CREATED,
  nextSkillKind: {
    "attack-skill": ["атакующий навык", "атакующие навыки"],
    spell: ["заклинание", "заклинания"],
    hex: ["порча", "порчи"],
    signet: ["печать", "печати"],
    "signet-at-foe": ["печать, направленная на врага", "печати, направленные на врага"],
    "shout-or-chant": ["клич или песнь", "кличи или песни"],
    any: ["навык", "навыки"],
  },
  lowerFirst,
  aCategory,
  negatedText,
  yourCondition,
  typeWord,
  splashSide: SPLASH_SIDE,
  auraWho: AURA_WHO,
  groundAnchorText: {
    caster: "на твоём месте",
    corpse: "на его месте",
    target: "на месте твоей цели",
  },
  share,
  categoryNoun,
  weaponText: {
    axe: "Атака топором",
    sword: "Атака мечом",
    hammer: "Атака молотом",
    daggers: "Атака кинжалами",
    scythe: "Атака косой",
    spear: "Атака копьём",
    bow: "Атака из лука",
    melee: "Атака ближнего боя",
  },
  chainRoleText: {
    lead: "Начальная атака.",
    "off-hand": "Атака второй рукой.",
    dual: "Двойная атака.",
  },
  followsText: {
    lead: "Должна следовать за начальной атакой.",
    "off-hand": "Должна следовать за атакой второй рукой.",
    dual: "Должна следовать за двойной атакой.",
  },
  neededWeapon: NEEDED_WEAPON,
  weaponWord: WEAPON_WORD,
  typeText: TYPE_TEXT,
  areaText: AREA_TEXT,
  areaAroundTarget: AREA_AROUND_TARGET,
  targetText: TARGET_TEXT,
  areaWho: AREA_WHO,
  s: () => " с",
  onTarget: () => "на цели",
  composedLastsAtBase: (p) => (p.lasts === p.at ? p.base : `${seconds(p.lasts)} (${p.base})`),
  attributes: (p) => `характеристики: ${p.name}`,
  attributes2: () => "характеристики",
  attributePrimaryS: (p) =>
    p.scope === "primary" ? "основная характеристика" : "характеристики стихий",
  setTo: (p) => `${p.scope}: установлено значение ${p.rank}`,
  allAttributes: () => "все характеристики",
  toAllAllAttributes: (p) => `${p.amount}: ${p.value}`,
  renewedWheneverAChantOrShoutEnds: (p) =>
    `обновляется, когда на ${p.selfOnly ? "тебе" : "нём"} заканчивается песнь или клич`,
  renewedWheneverYouCastItCastsA: (p) =>
    `обновляется, когда ${p.selfOnly ? "ты произносишь" : "он произносит"} заклинание`,
  reappliedWheneverYouCastItCastsA: (p) =>
    `накладывается снова, когда ${p.selfOnly ? "ты произносишь" : "он произносит"} заклинание на врага`,
  renewedWheneverYouTakeItTakesElemental: (p) =>
    `обновляется, когда ${p.selfOnly ? "ты получаешь" : "он получает"} стихийный урон`,
  renewedWheneverAnEnchantmentOnYouIt: (p) =>
    `обновляется, когда на ${p.selfOnly ? "тебе" : "нём"} заканчивается зачарование`,
  gainAdrenalineFasterSlower: (p) =>
    `получает адреналин на ${p.shown} ${p.faster > 0 ? "быстрее" : "медленнее"}`,
  onTheBearerExpireFaster: (p) => `${p.what} на носителе истекают на ${p.stat} быстрее`,
  enchantmentsAndStances: () => "зачарования и стойки",
  enchantments: () => "зачарования",
  stances: () => "стойки",
  yourAttacksAgainstItHaveCriticalChance: (p) =>
    `твои атаки против него имеют ${p.criticalChanceBonus}% шанс критического удара`,
  armorAgainstYourAttacksWhileItHas: (p) =>
    `${p.armorModifier} брони против твоих атак${p.onlyWhileNoOtherHex ? ", пока на нём нет другой порчи" : ""}`,
  youTheBearer: (p) => (p.selfOnly ? "тебе" : "носителе"),
  endsIfYouEndsIfTheBearer: (p) =>
    p.selfOnly
      ? `заканчивается, когда ты ${secondPerson(p.phrase)}`
      : `заканчивается, когда носитель ${p.phrase}`,
  healthDegeneration: (p) => `−${p.healthPips} дегенерации здоровья`,
  healthRegeneration: (p) => `+${p.healthPips} регенерации здоровья`,
  healthRegenerationForEachEnchantmentOnYou: (p) =>
    `+${p.pips} регенерации здоровья за каждое зачарование на тебе (не более ${p.max})`,
  energyDegeneration: (p) => `−${p.energyPips} дегенерации энергии`,
  energyRegeneration: (p) => `+${p.energyPips} регенерации энергии`,
  healthLostPerSkill: (p) => `−${p.amount} здоровья за каждый использованный навык`,
  healthRegenerationForEachConditionOnYou: (p) =>
    `${p.healthPipsPerCondition} регенерации здоровья за каждое состояние на тебе`,
  health: () => "здоровья",
  hex: () => "порчу",
  energy: () => "энергии",
  condition: () => "состояние",
  regenerationForEachOnYou: (p) =>
    `${p.pips} регенерации ${p.what} за ${p.each === "порчу" ? "каждую" : "каждое"} ${p.each} на тебе`,
  armorWhileWielding: (p) => `${p.sign}${p.armorModifier} брони${wielding(p.weapon)}`,
  armorWhileNotMoving: (p) => `${p.armorWhileStill} брони, пока стоишь на месте`,
  healthPerSecondWhileMoving: (p) =>
    `${p.healthPerSecondWhileMoving} здоровья в секунду во время движения`,
  healthPerSecond: (p) => `+${p.healthPerSecond} здоровья в секунду`,
  healthPerSecondMoreInEarshotOf: (p) =>
    `ещё +${p.healthPerSecondNearSpirit} здоровья в секунду в пределах слышимости духа`,
  spellsCastInEarshotOfASpirit: (p) =>
    `заклинания, произнесённые в пределах слышимости духа, перезаряжаются на ${p.faster}% быстрее`,
  chanceToDoubleStrikeWhileWielding: (p) =>
    `+${p.chance}% шанс двойного удара${wielding(p.weapon)}`,
  armorNotBelow: (p) => `−${p.amount} брони (не ниже ${p.floor})`,
  movesAtSpeed: (p) => `движется со скоростью ${p.speed}%`,
  movesAtSpeedWhileEnchanted: (p) => `движется со скоростью ${p.speed}%, пока зачарован`,
  speedBoostsHaveNoEffect: () => "ускорения не действуют",
  cannotGainAdrenaline: () => "не может получать адреналин",
  whenThisEndsYouReturnToWhere: () =>
    "когда это заканчивается, ты возвращаешься туда, где это произнёс",
  whenThisEndsYouShadowStepTo: (p) =>
    `когда это заканчивается, ты перемещаешься сквозь тени к союзнику, на которого это произнёс, и все твои навыки отключаются на ${sek(p.seconds)}`,
  ofAttacksMiss: (p) => `${p.attackMissChance}% атак промахиваются`,
  maximumHealthAtMost: (p) => `−${p.fraction}% максимального здоровья (не более ${p.cap})`,
  maximumHealth: (p) => `+${p.maxHealthBonus} к максимальному здоровью`,
  maximumHealthPerEnchantment: (p) =>
    `+${p.maxHealthBonusPerEnchantment} к максимальному здоровью за каждое зачарование`,
  maximumEnergy: (p) => `+${p.maxEnergyBonus} к максимальной энергии`,
  maximumHealthPerPointOfMaximumEnergy: (p) =>
    `+${p.per} к максимальному здоровью за очко максимальной энергии`,
  yourMinionsDealDamage: (p) => `твои прислужники наносят ${p.minionDamageBonus} урона`,
  loseMaximumHealthEachTimeAMinion: (p) =>
    `теряет ${p.minionHitHealthLossPercent}% максимального здоровья, когда попадает один из твоих прислужников`,
  conditionsYouWouldReceiveGoToYour: () =>
    "состояния, которые ты получил бы, переходят на ближайшего твоего прислужника",
  healing: (p) => `${p.more ? "+" : "−"}${p.change} исцеления`,
  weaponDamage: (p) => `${p.change}% урона оружия`,
  dealsDamage: (p) => `наносит ${p.more ? "+" : "−"}${p.change} урона`,
  noDeathPenalty: () => "нет штрафа за смерть",
  whenTheBearerDiesSoDoesIts: () => "когда носитель умирает, умирает и его заклинатель",
  alliesYouResurrectReturnWithHealthAnd: (p) =>
    `воскрешённые тобой союзники возвращаются с +${p.health} здоровья и +${p.energy} энергии`,
  youDieTheBearerDiesWhenIt: (p) =>
    p.selfOnly
      ? "ты умираешь, когда это заканчивается"
      : "носитель умирает, когда это заканчивается",
  leavesAnExploitedCorpse: () => "оставляет использованный труп",
  takeFromPhysicalDamage: (p) => `получает ${p.sign}${p.amount} от физического урона`,
  elementalDamageTakenIsDamage: (p) =>
    `получаемый стихийный урон становится таким: ${damageAcc(p.elementalDamageTakenAs)}`,
  physicalDamageTakenIsDamage: (p) =>
    `получаемый физический урон становится таким: ${damageAcc(p.physicalDamageTakenAs)}`,
  physicalDamageDealtIsDamage: (p) =>
    `наносимый физический урон становится таким: ${damageAcc(p.physicalDamageDealtAs)}`,
  elementalDamageDealtIsDamage: (p) =>
    `наносимый стихийный урон становится таким: ${damageAcc(p.elementalDamageDealtAs)}`,
  takeFromSpiritsAttacks: (p) => `получает ${p.damageFromSpiritAttacks} от атак духов`,
  attacksAttacksDealDamage: (p) =>
    `${weaponAttacks(p.weapon)} наносят ${damageAcc(p.attackDamageType)}`,
  attacksHaveArmorPenetration: (p) => `атаки пробивают ${p.attackArmorPenetration}% брони`,
  attacksAttacksDealLessMoreDamage: (p) =>
    `${weaponAttacks(p.weapon)} наносят на ${p.amount} ${p.delta < 0 ? "меньше" : "больше"} урона`,
  and: () => " и ",
  immuneToAnd: (p) => `невосприимчив к: ${p.names}`,
  setOnFire: () => "поджог",
  or: () => " или ",
  cannotBeOr: (p) => `не может получить: ${p.names}`,
  attacksFromAttacks: (p) =>
    `${p.adrenalineGain}${p.adrenalineGainFasterFrom === "attacks" ? " от атак" : ""}`,
  yourEliteEliteSkillSUse: (p) =>
    `твои ${p.skillType === "elite" ? "элитные навыки" : pluralNoun(spaced(p.skillType))} используют характеристику ${p.name}`,
  uses: (p) => `${spaced(p.skillType)} использует`,
  sUse: (p) => `${p.uses} ${pluralNoun(spaced(p.skillType))} используют`,
  yourNext: (p) =>
    /^\d/.test(p.next)
      ? `твои следующие ${p.next} характеристику «${p.name}»`
      : `в следующий раз ${p.next} характеристику «${p.name}»`,
  spellsTakeAsLongToCast: (p) => `заклинания произносятся в ${p.castTimeMultiplier}× дольше`,
  skillsButAttacksTakeAsLongTo: (p) =>
    `навыки, кроме атак, активируются в ${p.skillActivationMultiplier}× дольше`,
  spellsAreInterruptedByAttacks: () => "заклинания прерываются атаками",
  slowerFaster: (p) => (p.attackDurationMultiplier > 1 ? "медленнее" : "быстрее"),
  attacksWhileWielding: (p) => `атакует на ${p.change}% ${p.way}${wielding(p.weapon)}`,
  conditionsYouApplyLastLongerWhileWielding: (p) =>
    `накладываемые тобой состояния длятся на ${p.longer}% дольше${wielding(p.weapon)}`,
  enchantmentsYouMaintainCostTheUpkeep: (p) =>
    `поддерживаемые тобой зачарования стоят в ${p.upkeepMultiplier}× больше поддержания`,
  spellsThatCauseOvercastCauseMoreAs: (p) =>
    `заклинания, вызывающие перегрузку, при завершении вызывают на ${p.overcastSurcharge} больше`,
  arrowsMoveAsFast: (p) => `стрелы летят в ${p.projectileSpeedMultiplier}× быстрее`,
  cannotCastSpells: () => "не может произносить заклинания",
  cannotAttack: () => "не может атаковать",
  cannotUseResurrectionSkills: () => "не может использовать навыки воскрешения",
  cannotBeTheTargetOfEnemySpells: (p) =>
    p.whileCasting
      ? "не может быть целью вражеских заклинаний во время произнесения"
      : "не может быть целью вражеских заклинаний",
  cannotBeTheTargetOfSpells: () => "не может быть целью заклинаний",
  hostileSpellsTargetingYouFail: () => "вражеские заклинания, направленные на тебя, не срабатывают",
  attacksAgainstYouMiss: () => "атаки против тебя промахиваются",
  strippedOfAllEnchantmentsAndCannotBe: () => "теряет все зачарования и не может быть зачарован",
  cannotBeTheTargetOfEnchantments: () => "не может быть целью зачарований",
  cannotUseShoutsOrChants: () => "не может использовать кличи и песни",
  cannotUseSignets: () => "не может использовать печати",
  cannotBlockItsCasterSAttacks: () => "не может блокировать атаки своего заклинателя",
  cannotBeBlockedByBlindedFoes: () => "не может быть заблокирован ослеплёнными врагами",
  cannotBlock: () => "не может блокировать",
  renewedForSecondsIfMovingAsIt: (p) =>
    `обновляется на ${sek(p.renewsWhileMoving)}, если в момент окончания он движется`,
  cannotBeKnockedDown: () => "не может быть сбит с ног",
  cannotBeKnockedDownByAFoe: () => "не может быть сбит с ног врагом",
  endsIfItPreventsAKnockdown: () => "заканчивается, когда предотвращает падение",
  youDoNotSufferExtraDamageFrom: () =>
    "ты не получаешь дополнительного урона от критических ударов",
  cannotLandCriticalHits: () => "не может наносить критические удары",
  immuneToCriticalHits: () => "невосприимчив к критическим ударам",
  spellsHaveDoubleTheDivineFavorBonus: (p) =>
    `заклинания (${p.attribute}) получают двойной бонус Божественной милости`,
  attackSkillAttackSkills: (p) =>
    p.once
      ? p.attackSkillsOnly === true
        ? "атакующий навык"
        : { all: "атаку", melee: "атаку ближнего боя", projectile: "снаряд" }[p.against]
      : p.attackSkillsOnly === true
        ? "атакующие навыки"
        : { all: "атаки", melee: "атаки ближнего боя", projectile: "снаряды" }[p.against],
  whileBelowHealth: (p) => `, пока здоровье ниже ${p.blockBelowHealth}%`,
  whileUnderOr: (p) => ` под действием: ${p.value}`,
  fromFoesUnderOr: (p) => ` от врагов под действием: ${p.value}`,
  whileAttacking: (p) => (p.blockWhileAttacking ? " во время атаки" : ""),
  blocksTheNextChanceToBlock: (p) =>
    p.once
      ? `блокирует ${p.what.startsWith("атаку") ? "следующую" : "следующий"} ${p.what}${p.attacker}${p.below}${p.under}${p.attacking}`
      : `${p.chance}% шанс заблокировать: ${p.what}${p.attacker}${p.below}${p.under}${p.attacking}`,
  within: (p) => within(p.radius, p.radius2),
  alliesTo: (p) => {
    const you = p.bearer === "тебе";
    const whom =
      p.around === "вплотную" ? (you ? "к тебе" : "к носителю") : you ? "от тебя" : "от носителя";
    return `Союзники ${p.around} ${whom}: ${p.status}`;
  },
  whileWielding: (p) => wielding(p.weapon),
  whileHoldingAWeaponOtherThan: (p) => `, если в руках оружие, кроме ${OTHER_THAN_WEAPON[p.not]}`,
  againstFoesThatAreNotMoving: (p) =>
    p.criticalChanceBonusVersus === undefined ? "" : " против неподвижных врагов",
  criticalChance: (p) => `${p.chance}% шанс критического удара${p.holding}${p.versus}`,
  gainEnergyPerCriticalHit: (p) =>
    `получает ${p.energyPerCritical} энергии за каждый критический удар`,
  wheneverYouSuccessfullyLandACriticalHit: (p) =>
    `когда ты наносишь критический удар, ты получаешь ${p.healthPerCritical} здоровья`,
  refreshesEveryTimeYouLandACritical: () => "обновляется при каждом критическом ударе",
  theNextTimeYouLandACritical: (p) =>
    p.endsWhenFired
      ? "когда ты в следующий раз нанесёшь критический удар"
      : "каждый раз, когда ты наносишь критический удар",
  with: (p) => (p.weapon === undefined ? p.critical : `${p.critical} ${WITH_WEAPON[p.weapon]}`),
  removeStatusFromYourTarget: (p) =>
    p.kind === "remove-status"
      ? `${p.when}: ${lowerFirst(p.text)} с твоей цели`
      : `${p.when}: ${lowerFirst(p.text)}`,
  ifOneIsRemovedYouLoseEnergy: (p) =>
    `если его снимают, ты теряешь ${p.energyIfRemoved} энергии, иначе это заканчивается`,
  endsAfterIncomingAttackS: (p) =>
    `заканчивается после ${p.endsAfterAttacks} ${plural(p.endsAfterAttacks2, "входящей атаки", "входящих атак", "входящих атак")}`,
  endsAfterYourNextAttackSHit: (p) =>
    p.endsAfterAttackCount2 === 1
      ? "заканчивается после твоей следующей атаки: попадание, промах или блок"
      : `заканчивается после твоих следующих ${p.endsAfterAttackCount} атак: попадание, промах или блок`,
  noEffectWhileUnderOr: (p) => `нет эффекта под действием: ${p.suppressedWhileUnder}`,
  yourNextAttackSCannotBeBlocked: (p) =>
    p.unblockableAttacks2 === 1
      ? "твою следующую атаку нельзя заблокировать"
      : `твои следующие ${p.unblockableAttacks} атаки нельзя заблокировать`,
  attacksCannotBeBlocked: (p) => `${weaponAttacks(p.weapon)} нельзя заблокировать`,
  whileYouWieldAnAWeapon: (p) =>
    `если в руках оружие, наносящее ${damageAcc(p.weaponDamage)}, ${p.hit}`,
  forEachEnchantmentRemovedSCasterLoses: (p) =>
    `за каждое снятое зачарование (${p.name}) заклинатель ${q(p.name2)} теряет ${p.percentOfMax}% своего максимального здоровья`,
  with2: (p) => (p.weapon === undefined ? "" : ` ${WITH_WEAPON[p.weapon]}`),
  endsAfterHitS: (p) =>
    `заканчивается после ${p.count} ${p.count2 === 1 ? "попадания" : "попаданий"}${p.how}`,
  spellSpells: (p) => (p.one ? "заклинание" : `${p.count} заклинаний`),
  yourNextCostsCostLessEnergy: (p) =>
    `${p.one ? "твоё следующее" : "твои следующие"} ${p.next} ${p.one ? "стоит" : "стоят"} на ${p.costReduction} энергии меньше`,
  yourNextRechargesRechargeFaster: (p) =>
    `${p.one ? "твоё следующее" : "твои следующие"} ${p.next} ${p.one ? "перезаряжается" : "перезаряжаются"} на ${p.rechargeFaster}% быстрее`,
  forYourNext: (p) => `для твоих следующих ${p.next}`,
  theirProjectilesMoveAsFast: (p) => `их снаряды летят в ${p.projectileSpeedMultiplier}× быстрее`,
  noOvercast: () => "нет перегрузки",
  spreadsToAdjacentCombatants: () => "переходит на соседних бойцов",
  nextAttackSkillDamage: (p) => `следующий атакующий навык: ${p.condition}: +${p.more} урона`,
  attacks: () => "атакует",
  makesAMeleeAttack: () => "проводит атаку ближнего боя",
  moves: () => "движется",
  takesDamage: (p) => `получает ${p.damageTakenMultiplier}`,
  takesDamageFromTheNextAttack: (p) =>
    `получает от следующей атаки ${damageTaken(p.attackDamageTakenMultiplier)}`,
  damageTaken2: (p) => `−${p.damageReduction} получаемого урона`,
  damageTakenPerRankOfAtMost: (p) =>
    `−${p.now} получаемого урона (${p.perRank} за ранг характеристики ${p.attribute}, не более ${p.max})`,
  damageTakenMoreEachHit: (p) =>
    `−${p.step} получаемого урона, ещё на ${p.step} больше с каждым попаданием`,
  theNextHitDealsLessDamage: (p) =>
    `следующее попадание наносит на ${p.nextDamageReduction} урона меньше`,
  damageTakenWhileCastingS: (p) =>
    `−${p.amount} получаемого урона во время произнесения: ${pluralNoun(spaced(p.skillType))}`,
  lessDamage: (p) => `на ${p.value}% меньше ${damageNoun(p.type)}`,
  lessDamageFromFoesWithAHex: (p) =>
    `на ${p.fraction}% меньше урона от врагов с порчей (${p.name})`,
  lessDamageFromFoesSufferingFrom: (p) =>
    `на ${p.fraction}% меньше урона от врагов под действием: ${p.name}`,
  damageTakenFromFoesWithLessHealth: (p) =>
    `−${p.damageReductionFromWeakerFoe} получаемого урона от врагов, у которых меньше здоровья`,
  damageTakenFromFoesWithACondition: (p) =>
    `−${p.damageReductionFromConditionedFoe} получаемого урона от врагов с состоянием`,
  lessDamageFromSpells: (p) => `на ${p.less}% меньше урона от заклинаний`,
  damageOverInASecondIsHealed: (p) => `урон сверх ${p.cap} за секунду исцеляется`,
  physicalItsPhysicalDamageTheDamageIt: (p) =>
    p.from === "physical" ? "его физического урона" : "урона, который он получает от атак",
  whichTakesLessOfIt: (p) => `, который получает его на ${p.reduction} меньше`,
  goesToItsCaster: (p) => `${share(p.fraction)} ${p.hits} переходит на заклинателя${p.less}`,
  theDamageYouTakeGoesToYour: (p) =>
    `${share(p.redirectsDamageToMinion)} получаемого урона переходит на ближайшего твоего прислужника`,
  damageFromASingleHitIsCapped: (p) =>
    `урон от одного попадания ограничен ${p.maxDamageFractionPerHit}% максимального здоровья`,
  eachHitItCapsCostsTheCaster: (p) =>
    `каждое ограниченное так попадание стоит заклинателю ${p.casterEnergyPerReduction} энергии; эффект заканчивается, когда он не может заплатить`,
  damageFromASingleAttackIsCapped: (p) =>
    `урон от одной атаки ограничен ${p.attackDamageCapFraction}% максимального здоровья`,
  lifeStolen: (p) => `−${p.lifeStealReduction} похищаемого здоровья`,
  yourHealthSacrificesAreLarger: (p) => `твои жертвы здоровьем на ${p.sacrificeMultiplier}% больше`,
  knockdownsLastAtLeastS: (p) => `падения длятся не менее ${p.knockdownMinSeconds} с`,
  itsSpiritLosesHealthEachTime: (p) => `его дух каждый раз теряет ${p.sourceLosesHealth} здоровья`,
  reappliedAsItWouldEndWhileYou: (p) =>
    `накладывается снова в момент окончания, пока на ${p.selfOnly ? "тебе" : "нём"} есть другая порча`,
  chantsAndShoutsLastLongerOnIt: (p) => `песни и кличи длятся на нём на ${p.longer}% дольше`,
  attacksDealLessMoreDamage: (p) =>
    `атаки наносят на ${p.attackDamageDelta} ${p.attackDamageDelta2 < 0 ? "меньше" : "больше"} урона`,
  movesFaster: (p) => `движется на ${p.moveSpeedMultiplier}% быстрее`,
  healthRegenerationDegeneration: (p) =>
    `${p.healthPips} ${p.healthPips2 > 0 ? "регенерации" : "дегенерации"} здоровья`,
  armor: (p) => `${p.armorModifier} брони`,
  attacksFaster: (p) => `атакует на ${p.value}% быстрее`,
  aOr: (p) => categoryIds(p.categories, "one"),
  listComma: () => ", ",
  whileUnderOr2: (p) => `под действием: ${p.under}: ${p.gains}`,
  once: () => "1 раз",
  times: (p) => `${p.stat} ${plural(p.stat, "раз", "раза", "раз")}`,
  endsAfterItTakesEffect: (p) => `заканчивается, сработав ${p.times}`,
  theNextHexFailsAndItsCaster: (p) =>
    `следующая порча не срабатывает, а её заклинатель получает ${p.damage} урона`,
  theNextSpellItCastsAtFoe: (p) =>
    `следующее заклинание, которое он произнесёт на ${p.on === "foe-targeted" ? "врага" : "союзника"}, не срабатывает: ${p.what}`,
  theNextTouchSkillsUsedAgainstYou: (p) =>
    `следующие ${p.failsFoeTouchSkills} навыков касания, использованных против тебя, не срабатывают`,
  foesWithinFoes: (p) => (p.area === undefined ? `враги в радиусе ${p.radius}` : `враги ${p.area}`),
  moreEachSecond: (p) => `, на ${p.growth} больше каждую секунду`,
  eachSecondItAndTakeDamage: (p) =>
    `каждую секунду ${p.hitsBearer ? "он и " : ""}${p.foes} получают ${p.damage} ${damageOf(p.kind)}${p.more}`,
  second: () => "секунду",
  seconds2: (p) => `${p.every} ${plural(p.every, "секунду", "секунды", "секунд")}`,
  everySecondSeconds: (p) => `${p.value === "секунду" ? "каждую" : "каждые"} ${p.value}: ${p.what}`,
  itsSpiritLosesHealthForEachOne: (p) =>
    `его дух теряет ${p.amount} здоровья за каждую задетую цель`,
  itsSpiritLosesHealthForEachOne2: (p) =>
    `его дух теряет ${p.amount} здоровья за каждую исцелённую цель`,
  everyAttack: () => "каждой атаки",
  theNextAttack: () => "следующей атаки",
  theNextAttacks: (p) => `следующих ${p.times} атак`,
  typelessAsDamage: (p) => (p.type === "typeless" ? "" : ` в виде: ${damageAcc(p.type)}`),
  ofTheDamageOfThatHitIt: (p) =>
    `${p.share}% урона ${p.attacks}, попавших по нему, возвращается атакующему${p.kind}, до ${p.max}`,
  eachAttackItLandsHasAChance: (p) =>
    `каждое его попадание с шансом ${p.chance}% вместо этого наносит урон ему самому, до ${p.max}`,
  theNextDamageOrLifeStealHeals: (p) =>
    `следующий урон или похищение здоровья вместо этого исцеляет на столько же, до ${p.reversesNextDamage}`,
  theNextDamageIsNegatedAndIts: (p) =>
    `следующий урон отменяется, и вместо этого его получает источник, до ${p.cap}`,
  meleeAttacksNeitherHitNorFailTo: (p) =>
    `атаки ближнего боя не попадают и не промахиваются, а вместо этого наносят по ${p.damage} урона`,
  allDamageHealsForThatMuchInstead: (p) =>
    `любой урон вместо этого исцеляет на столько же, до ${p.cap} за попадание`,
  theNextDamageOrLifeStealThat: (p) =>
    `следующий урон или похищение здоровья, которые убили бы ${p.selfOnly ? "тебя" : "его"}, отменяются`,
  whenOneAllySIsSpentIt: () =>
    "когда эффект расходуется у одного союзника, он заканчивается у всех остальных",
  gainMoreStrikeStrikesOfAdrenalinePer: (p) =>
    `получает за попадание на ${p.extraStrikesPerHit} ${plural(p.extraStrikesPerHit2, "удар", "удара", "ударов")} адреналина больше`,
  skillsRechargeFaster: (p) => `навыки перезаряжаются на ${p.skillRechargeFaster}% быстрее`,
  skillsCostMoreLessEnergy: (p) =>
    `навыки стоят на ${p.change}% ${p.change2 > 0 ? "больше" : "меньше"} энергии`,
  spellsAndBindingRitualsRechargeFaster: (p) =>
    `заклинания и связующие ритуалы перезаряжаются на ${p.faster}% быстрее`,
  spellsRechargeFaster: (p) => `заклинания перезаряжаются на ${p.spellRechargeFaster}% быстрее`,
  bindingRitualsRechargeFaster: (p) => `связующие ритуалы перезаряжаются на ${p.faster}% быстрее`,
  enchantmentsRechargeFaster: (p) =>
    `зачарования (${p.name}) перезаряжаются на ${p.faster}% быстрее`,
  hexTheTargetSYour: (p) => (p.category === "hex" ? "цели" : "твои"),
  skillsHaveArmorPenetration: (p) => `навыки (${p.name}) пробивают ${p.pierce}% брони`,
  yourTheBearerSSkillsCannotBe: (p) =>
    `${p.selfOnly ? "твои навыки" : "навыки носителя"} нельзя прервать`,
  theNextTimeYouWouldBeInterrupted: () =>
    "когда тебя в следующий раз должны прервать, этого не происходит",
  youCannotBeInterruptedEachTimeYou: (p) =>
    `тебя нельзя прервать; каждый раз, когда это должно случиться, ты теряешь ${p.amount} энергии, иначе это заканчивается`,
  youCannotBeInterruptedEachTimeYou2: (p) =>
    `тебя нельзя прервать; каждый раз, когда это должно случиться, ты теряешь 1 зачарование (${p.profession}), иначе это заканчивается`,
  conditionsOnExpireFaster: (p) => `состояния на ${p.bearer} истекают на ${p.faster} быстрее`,
  hexesOnExpireFaster: (p) => `порчи на ${p.bearer} истекают на ${p.faster}% быстрее`,
  theNextHexOnLastsLonger: (p) =>
    `следующая порча (${p.of}) на ${p.bearer} длится на ${p.longer} дольше`,
  hexesCastOnTakeAsLongTo: (p) => `порчи на ${p.bearer} произносятся в ${p.times}× дольше`,
  otherAlliesSpellsOnTakeAsLong: (p) =>
    `заклинания других союзников на ${p.bearer} произносятся в ${p.times}× дольше`,
  yourSpellsOnTakeAsLongTo: (p) =>
    `твои заклинания на ${p.bearer} произносятся в ${p.times}× дольше`,
  enchantmentsCastOnCostLessEnergyMinimum: (p) =>
    `зачарования на ${p.bearer} стоят на ${p.less} энергии меньше, но не меньше 1`,
  hitsWithAnAttack: () => "попадает атакой",
  failsToHit: () => "промахивается",
  hitsWithAnAttackSkill: () => "попадает атакующим навыком",
  skillEffectEndsIfYouUseA: (p) =>
    p.selfOnly || p.category === "skill-effect"
      ? "заканчивается, когда ты используешь навык"
      : "заканчивается, когда носитель использует навык",
  endsIfYouUseAnAdrenalSkill: () => "заканчивается, когда ты используешь адреналиновый навык",
  endsIfYouUseANonAdrenal: () => "заканчивается, когда ты используешь неадреналиновый навык",
  endsIfYouUseANonSkill: (p) =>
    `заканчивается, когда ты используешь навык, не являющийся таким: ${p.kind}`,
  endsIfYouUseAnAttackSkill: () => "заканчивается, когда ты используешь атакующий навык",
  endsIfYouUseASkillOn: () => "заканчивается, когда ты используешь на нём навык",
  endsIfYouUseASkillThat: (p) =>
    `заканчивается, когда ты используешь навык, кроме такого: ${p.NEXT_SKILL_KIND}`,
  hexHexedEnchanted: (p) => (p.category === "hex" ? "под порчей" : "зачарован"),
  becomesOr: (p) => `становится ${p.gained}`,
  theBearerIsDestroyedWhenItExpires: () => "носитель уничтожается, когда это истекает",
  theMinionsYouItTookBecomeMasterless: (p) =>
    `прислужники, которых ${p.selfOnly ? "ты захватил" : "он захватил"}, остаются без хозяина, когда это заканчивается`,
  whenTheBearerDiesRisesWhereIt: (p) =>
    p.masterless === true
      ? `когда носитель умирает, на его месте встаёт ${p.stands} без хозяина`
      : `когда он умирает, на его месте встаёт ${p.stands}`,
  composedKindBoundWhenOn: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.on],
  endsIfItEndsIfYou: (p) =>
    p.onFoe
      ? `заканчивается, когда он ${p.when}`
      : `заканчивается, когда ты ${secondPerson(p.when)}`,
  all: (p) => (p.once && p.against === "all" ? blockAnswer(p.text) : p.text),
  whileHoldingAnItem: (p) =>
    p.onlyWhileHoldingItem && !p.holdingSaid ? `${p.stats}, пока держит предмет` : p.stats,
  composedIndexText: (p) => ownersAfter(p.index === 0 ? p.text : capitalize(p.text)),
  listSentence: () => ". ",
  physicalAttacks: (p) =>
    p.weapon !== undefined
      ? weaponAttacks(p.weapon)
      : p.physicalOnly
        ? "физические атаки"
        : "атаки",
  attackSkillsPhysicalAttacks: (p) => (p.attackSkillsOnly ? attackSkills(p.weapon) : p.value),
  foesYourHitGetFor: (p) =>
    `враги, по которым попадают твои ${p.attacks}, получают ${q(p.statusName)} на ${p.durationSeconds}`,
  foesYourHitTake: (p) => `враги, по которым попадают твои ${p.attacks}, получают ${p.riderDamage}`,
  foesYourHitLose: (p) =>
    `враги, по которым попадают твои ${p.attacks}, теряют ${countWord(p.count)} ${categoryNoun(p.count2, p.category)}`,
  andSoDoFoesAdjacentToThem: (p) => `${p.pop}, как и соседние с ними враги`,
  stealUpToHealth: (p) => `${p.attacks} похищают до ${p.amount} здоровья`,
  yourPetSAttacksHealYouFor: (p) => `атаки твоего питомца исцеляют тебя на ${p.amount}`,
  yourInterruptFoesTheyHit: (p) => `твои ${p.attacks} прерывают врагов, по которым попадают`,
  your: (p) => `твои ${p.attacks}: ${p.text}`,
  attackSkillsPhysicalAttacks2: (p) =>
    p.attackSkillsOnly
      ? attackSkills(p.weapon)
      : p.weapon === undefined
        ? "физические атаки"
        : weaponAttacks(p.weapon),
  foesThatBlockYourGetFor: (p) =>
    `враги, блокирующие твои ${p.attacks}, получают ${q(p.statusName)} на ${p.durationSeconds}`,
  foesThatBlockYour: (p) => `враги, блокирующие твои ${p.attacks}: ${lowerFirst(p.text)}`,
  damage: (p) => `${p.amount} ${damageNoun(p.type)}`,
  physical: () => "physical",
  elemental: () => "elemental",
  armor2: () => "брони",
  listSpace: () => " ",
  listColon: () => ": ",
  fullStop: () => ".",
  againstProjectileAttacks: (p) =>
    p.projectile ? `${kindedArmor(p.text)} против атак дальнего боя` : kindedArmor(p.text),
  thatAllyIsHealedFor: (p) => `этот союзник исцеляется на ${p.amount}`,
  youLoseItsCasterLoses: (p) => (p.bearerIsCaster ? "ты теряешь" : "его заклинатель теряет"),
  energy2: (p) => `${p.who} ${p.amount} энергии`,
  orSpell: (p) => `заклинание ${p.value}`,
  wheneverYouCastItCastsAnA: (p) =>
    `каждый раз, когда ${p.bearerIsCaster ? "ты произносишь" : "он произносит"} ${compound(p.spell)} на союзника, ${p.value}`,
  composedKindBoundWhenEvent: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.event],
  youOrItOr: (p) => (p.bearerIsCaster ? `ты ${p.phrases}` : `он ${p.phrases2}`),
  whenItOrOrAtOnce: (p) =>
    p.length === 0 ? p.death : `когда он ${p.others}, или сразу, ${p.death}`,
  whenItOr: (p) => `когда эффект ${p.on}`,
  composedBearerIsCaster: (p) => (p.bearerIsCaster ? YOUR_NEXT_SKILL : NEXT_SKILL),
  theNextTime: (p) => `в следующий раз, когда ${p.doer}`,
  composedEventWhenOf: (p) =>
    p.event === "bearer-hits"
      ? "попадают"
      : p.event === "bearer-fails-to-hit"
        ? "промахиваются"
        : p.whenOf,
  wheneverYourArrowsOr: (p) => `каждый раз, когда твои стрелы ${p.on}`,
  wheneverOnACreatureWithLessHealth: (p) =>
    `каждый раз, когда ${p.doer}${p.victimHasLessHealth === undefined ? "" : " по существу, у которого меньше здоровья"}`,
  and2: () => " и ",
  andAnd: (p) => (p.when === undefined ? p.each : `${p.when}: ${p.each}`),
  youItAnd: (p) => `${p.when}: ${p.bearerIsCaster ? "ты" : "он"} и ${p.answer}`,
  youAndAllPartyMembersAreHealed: (p) =>
    `${DROPPED}: ты и все члены отряда исцеляетесь на ${p.healed}`,
  composedWhat: (p) => `${DROPPED}: ${p.what}`,
  meleeHitsWithAMeleeAttackHits: (p) =>
    p.weapon === "melee" ? "попадает атакой ближнего боя" : `попадает ${WITH_WEAPON[p.weapon]}`,
  meleeIsHitByAFoeS: (p) =>
    p.weapon === "melee"
      ? "получает удар атакой ближнего боя врага"
      : `получает удар атакой врага ${WITH_WEAPON[p.weapon]}`,
  with3: (p) => `${TRIGGER_WHEN[p.event]} ${WITH_WEAPON[p.weapon]}`,
  youGainEnergy: (p) => `ты получаешь ${p.amount} энергии`,
  allYourSkillsAreRecharged: () => "все твои навыки перезаряжены",
  yourPartyIsHealedFor: (p) => `твой отряд исцеляется на ${p.amount}`,
  takeDamage: (p) => `${lowerFirst(p.upTo)} получают ${p.amount} ${damageNoun(p.type)}`,
  areHealedFor: (p) => `${lowerFirst(p.upTo)} исцеляются на ${p.amount}`,
  composedUpToText: (p) => `${lowerFirst(p.upTo)}: ${lowerFirst(p.text)}`,
  ifTargetFoeDiesWhileHexedWith: (p) =>
    p.bearerIsFoe
      ? "если вражеская цель умирает под этой порчей"
      : "если союзник умирает под этим зачарованием",
  and3: (p) => `${p.who}, ${p.flatMap}`,
  hasASpellInterrupted: () => "оказывается прерван во время произнесения заклинания",
  isStruckForDamageWhileUsingA: (p) =>
    `получает ${damageNamed(p.damageType)} во время использования навыка`,
  takesDamageFromAFoe: (p) => `получает ${damageNamed(p.damageType)} от врага`,
  takesMoreThanDamageFromAFoe: (p) => `получает от врага больше ${p.minDamage} урона`,
  hasItsHealthDroppedBelowByDamage: (p) =>
    `получает урон, опускающий здоровье ниже ${p.healthBelow}%`,
  isMoreThanFromYou: (p) => `оказывается дальше ${p.apartBeyond} от тебя`,
  hitsWithAAttack: (p) => `попадает, проводя ${CHAIN_ARTICLED[p.chainRole]}`,
  isHitByAnAttackAAttack: (p) =>
    `получает удар от ${p.role === undefined ? "атаки" : CHAIN_AFTER[p.role]} своего заклинателя`,
  blocksAAttack: (p) =>
    `блокирует ${p.blocked === "melee" ? "атаку ближнего боя" : p.blocked === "projectile" ? "атаку дальнего боя" : p.blocked}`,
  losesAEnchantment: (p) => `теряет зачарование (${p.name})`,
  hex2: (p) => compound(`${p.scopeAdjective} порча`),
  appliesAnAToAFoe: (p) =>
    `накладывает на врага ${compound(p.words).replace(wholeWord("порча"), "порчу")}`,
  spell: (p) => (p.type === undefined ? "заклинание" : typeName(p.type)),
  onAllyAnAllyAFoe: (p) => ` на ${p.targets === "ally" ? "союзника" : "врага"}`,
  castsAnA: (p) => `произносит ${compound(p.words)}${p.on}`.trim(),
  non: (p) => `не-${p.notType}`,
  elite: () => "элитный",
  adrenal: () => "адреналиновый",
  skill: () => "навык",
  isTargetedByYour: (p) => `становится целью твоего ${skillGenitive(compound(p.words))}`,
  on: (p) => (p.targets === undefined ? "" : ` на ${TARGETS_WORDS[p.targets]}`),
  usesAnA: (p) => `использует ${compound(p.words)}${p.on}`.trim(),
  health2: (p) => `${p.amount} здоровья`,
  energy3: (p) => `${p.amount} энергии`,
  takeDamage2: (p) => `получают ${p.amount} ${damageNoun(p.type)}`,
  loseAllAllS: (p) =>
    `теряют ${p.value} ${p.count === 1 ? CATEGORY[p.category].acc : CATEGORY[p.category].all}`,
  all2: (p) => `все ${p.side}`,
  upTo: (p) => `до ${p.maxTargets}: ${p.side}`,
  withinOfThatCreature: (p) =>
    AREA_AROUND_CREATED.get(p.radius) ?? `в радиусе ${p.radius2} от этого существа`,
  gain: (p) => `получают ${p.answer}`,
  youGain: (p) => `${p.when}: ${p.gains ? `ты получаешь ${p.answers}` : p.answers}`,
  onIt: () => "на нём",
  damageOnIt: (p) => `${p.value}${p.amount} ${damageNoun(p.type)} ${p.perCount}`,
  composedWhenWhat: (p) => `${p.when}: ${p.what}`,
  itsAdjacentAllies: () => "его соседние союзники",
  itsAlliesWithin: (p) => `его союзники ${p.area ?? `в радиусе ${p.radius}`}`,
  itsAdjacentAlliesItsAlliesWithin: (p) =>
    !p.bearerIsFoe ? `${lowerFirst(p.foesWithin)}${p.only}` : p.value,
  bearerBlocksMeleeMeleeProjectile: (p) =>
    p.on === "bearer-blocks-melee" ? "ближнего боя" : "дальнего боя",
  whenYouBlockYouAndAlliesAre: (p) =>
    `когда ты блокируешь, ты и союзники ${p.area} исцеляетесь на ${p.amount}`,
  eachBlockCostsYouEnergyOrThis: (p) =>
    `каждый блок стоит тебе ${p.amount} энергии, иначе это заканчивается`,
  youGainEnergyForEachSuccessfulAttack: (p) =>
    `ты получаешь ${p.amount} энергии за каждую успешно заблокированную атаку ${p.kind}`,
  wheneverYouBlockAAttackThisWay: (p) =>
    `каждый раз, когда ты так блокируешь атаку ${p.kind}, атакующий получает ${p.amount} ${damageNoun(p.type)}`,
  withinOfYouFoes: (p) => `враги ${AREA_TEXT.get(p.radius) ?? `в радиусе ${p.radius2} от тебя`}`,
  ifYouBlockAAttackSufferFrom: (p) =>
    `когда ты блокируешь атаку ${p.kind}, ${p.foes} получают ${q(p.statusName)} на ${sek(p.resolveMagnitudeAtRanks)}`,
  ifYouBlockAAttack: (p) => `когда ты блокируешь атаку ${p.kind}, ${p.foes}: ${lowerFirst(p.text)}`,
  stealsHealthFromThatFoe: (p) => `похищает у этого врага ${p.amount} здоровья`,
  loses: (p) => `теряет ${countWord(p.count)} ${categoryNoun(p.count2, p.category)}`,
  itTakesDamage: (p) => `получает ${p.amount} ${damageNoun(p.type)}`,
  takeDamage3: (p) => `${p.splashed} получают ${p.amount} ${damageNoun(p.type)}`,
  thatAttackIsInterruptedAndAnd: (p) => `${p.when}, эта атака прерывается, и ${p.hurt}`,
  itIsInterruptedAndYouLoseEnergy: (p) =>
    `${p.when}, это прерывается, и ты теряешь ${p.amount} энергии, иначе это заканчивается`,
  ofThatSkillSBaseEnergyCost: (p) => `${p.share} базовой стоимости энергии этого навыка`,
  energy4: (p) => `${p.amount} энергии`,
  youAreHealedAreHealedIsHealed: (p) =>
    p.bearerIsCaster && p.length === 0
      ? "ты исцеляешься"
      : p.bearerIsCaster
        ? "исцеляются"
        : "исцеляется",
  forOfThatSkillSEnergyCost: (p) => `${p.healed} на ${p.share} стоимости энергии этого навыка`,
  forWord: (p) => `${p.healed} на ${p.amount}`,
  plus: () => " плюс ",
  youGainGainsPlus: (p) => `${p.bearerIsCaster ? "ты получаешь" : "он получает"} ${p.gains}`,
  theNearestOf: (p) => `ближайший из: ${p.splashed}`,
  upTo2: (p) => `до ${p.maxTargets}: ${p.splashed}`,
  itAndLoseEnergy: (p) => `он и ${p.others} теряют ${p.amount} энергии`,
  bearerFoesFoesOtherFoes: (p) => (p.to === "bearer-foes" ? "враги" : "другие враги"),
  inTheAreaSufferItToo: (p) => `${p.who} в области тоже получают это`,
  ifASpellItThatSkill: (p) => (p.spellsOnly ? "если это заклинание, это заклинание" : "этот навык"),
  takesThisSkillSSlotForSeconds: (p) =>
    `${p.which} занимает ячейку этого навыка на ${sek(p.seconds)}`,
  youEnterTheSameStance: () => "ты принимаешь ту же стойку",
  youLoseEnergyOrThisEnds: (p) => `ты теряешь ${p.amount} энергии, иначе это заканчивается`,
  thatAttackIsInterrupted: (p) => `${p.when}, эта атака прерывается`,
  takes: (p) => `получает ${p.dealt} ${p.when}`,
  bearerFatalDamageNegatedAnd: (p) => (p.on === "bearer-fatal-damage-negated" ? "и" : `${p.when},`),
  theFoeWhoDealtItTakesDamage: (p) =>
    `${p.then} враг, нанёсший его, получает ${p.amount} ${damageNoun(p.type)}`,
  thatAttackerIsHealedFor: (p) => `${p.when}, этот атакующий исцеляется на ${p.amount}`,
  bearerGainsEnchantmentEnchantmentHexOrEnchantment: (p) =>
    p.on === "bearer-gains-enchantment" ? "зачарование" : "порчу или зачарование",
  theCasterOfThatTakesDamage: (p) =>
    `${p.when}, заклинатель этого (${p.gained}) получает ${p.amount} ${damageNoun(p.type)}`,
  theHealerTakesDamage: (p) => `${p.when}, целитель получает ${p.amount} ${damageNoun(p.type)}`,
  ofThatTarget: (p) => `${lowerFirst(p.upTo)} этой цели ${p.what}${p.paid}`,
  healsItsCasterFor: (p) => `исцеляет своего заклинателя на ${p.amount}, ${p.when}`,
  itsCasterGainsEnergy: (p) => `его заклинатель получает ${p.amount} энергии, ${p.when}`,
  theNextSkillYouUseItUses: (p) =>
    `следующий навык, который ${p.bearerIsCaster ? "ты используешь" : "он использует"}, перезаряжается на ${sek(p.seconds)} дольше`,
  itsCasterStealsHealth: (p) => `его заклинатель похищает ${p.amount} здоровья, ${p.when}`,
  theNearestOfTakes: (p) => `ближайший из: ${p.allies} получает`,
  take: (p) => `${p.allies} получают`,
  upToTake: (p) => `до ${p.maxTargets}: ${p.allies} получают`,
  composedAlliesText: (p) => `${p.allies}: ${lowerFirst(p.text)}`,
  onAFoe: (p) => `${p.when} на враге`,
  adjacentToYou: () => "вплотную к тебе",
  withinAroundYou: (p) => `${p.area ?? `в радиусе ${p.radius}`} вокруг тебя`,
  otherAdjacentToYouWithinAroundYou: (p) =>
    `${p.includesCentre === true ? "" : "другие "}${SPLASH_SIDE[p.hits]} ${p.value}`,
  takeDamage4: (p) => `${p.yours}, ${p.reached} получают ${p.amount} ${damageNoun(p.type)}`,
  composedYoursReachedText: (p) => `${p.yours}, ${p.reached}: ${lowerFirst(p.text)}`,
  composedBearerIsCasterSaid: (p) =>
    p.bearerIsCaster
      ? yourCondition(p.said)
      : p.said
          .replace(/^Если у цели/u, "Если у него")
          .replace(/^Если на цели/u, "Если на нём")
          .replace(/^Если цель/u, "Если он"),
  composedWhenConditionText: (p) => `${p.when}, ${p.condition}: ${lowerFirst(p.text)}`,
  bearer: (p) => lowerFirst(p.target === "bearer" ? p.bearer : p.text),
  nextAttackSkill: (p) => `следующий атакующий навык: ${q(p.statusName)} ${p.durationSeconds}`,
  nextAttackSkill2: (p) => `следующий атакующий навык: ${p.text}`,
  skillTargetAroundItsTarget: (p) => (p.at === "skill-target" ? " (вокруг его цели)" : ""),
  withYourNext: (p) => `при твоём следующем ${p.next}${p.around}: ${lowerFirst(p.text)}`,
  costsCostEnergy: (p) => `${p.one ? "стоит" : "стоят"} ${p.energyBase} энергии`,
  costsCostLessEnergy: (p) =>
    `${p.one ? "стоит" : "стоят"} на ${p.energyPercentOff} энергии меньше`,
  costsCostLessEnergyMinimum: (p) =>
    `${p.one ? "стоит" : "стоят"} на ${p.energyDiscount} энергии меньше (не меньше ${p.energyFloor})`,
  costsCostMoreEnergy: (p) => `${p.one ? "стоит" : "стоят"} на ${p.energySurcharge} энергии больше`,
  castsCastInstantly: (p) => `${p.one ? "произносится" : "произносятся"} мгновенно`,
  castsCastFaster: (p) =>
    `${p.one ? "произносится" : "произносятся"} на ${p.activationMultiplier} быстрее`,
  takesTakeAsLongToCast: (p) =>
    `${p.one ? "произносится" : "произносятся"} в ${p.activationMultiplier}× дольше`,
  castsCastFaster2: (p) =>
    `${p.one ? "произносится" : "произносятся"} на ${p.activationSecondsLess} быстрее`,
  rechargesRechargeFaster: (p) =>
    `${p.one ? "перезаряжается" : "перезаряжаются"} на ${p.rechargeFaster} быстрее`,
  rechargesRechargeSlower: (p) =>
    `${p.one ? "перезаряжается" : "перезаряжаются"} на ${p.rechargeSlower} медленнее`,
  lastsLastLongerShorter: (p) =>
    `${p.one ? "длится" : "длятся"} на ${p.durationMultiplier} ${p.durationMultiplier2 > 1 ? "дольше" : "короче"}`,
  healsHealLessMoreNotTheDivine: (p) =>
    `${p.one ? "исцеляет" : "исцеляют"} на ${p.value} ${p.healMultiplier < 1 ? "меньше" : "больше"}${p.sparesDivineFavor ? ", кроме бонуса Божественной милости" : ""}`,
  isAreNotEasilyInterrupted: (p) => `${p.one ? "не прерывается" : "не прерываются"} так легко`,
  overcastYouBy: (p) => `вызывают у тебя ${p.overcastPerUse} перегрузки`,
  andAttack: (p) =>
    p.chainRoles
      .replace(/\boff-hand\b/g, "атаки второй рукой")
      .replace(/\bdual\b/g, "двойные атаки")
      .replace(/\blead\b/g, "начальные атаки"),
  attackSkillSkill: (p) =>
    p.weapon !== undefined
      ? `атакующий навык ${WEAPON_WORD[p.weapon]}`
      : p.type === undefined
        ? "навык"
        : spaced(p.type),
  hexHexesS: (p) => (p.one ? p.kind : pluralNoun(p.kind)),
  thatTargetsAFoeThatTargetA: () => "против врага",
  thatTargetsYouThatTargetYou: () => "на тебя",
  halfRanged: () => "с половинной дальностью",
  notFlashEnchantments: (p) => (p.notFlash ? " (кроме мгновенных зачарований)" : ""),
  whileHoldingAnItem2: (p) => (p.whileHoldingItem ? "пока ты держишь предмет, " : ""),
  nextNext: (p) =>
    p.one ? `${p.whose === "твои" ? "твой" : "его"} следующий` : `${p.whose} следующие ${p.uses}`,
  cannotBeInterrupted: () => "нельзя прервать",
  cannotBeBlocked: () => "нельзя заблокировать",
  costsLessEnergy: (p) => `стоит на ${p.energyDiscount} энергии меньше`,
  castsInstantly: () => "произносится мгновенно",
  rechargesInstantly: () => "перезаряжается мгновенно",
  s2: (p) => `${p.value} с`,
  takesSLongerToRecharge: (p) => `перезаряжается на ${p.extraRechargeSeconds} дольше`,
  yourNextAnd: (p) => `твой следующий навык (${p.NEXT_SKILL_KIND}) ${p.does}`,
  youLoseAllEnergyAsItIs: () => "ты теряешь всю энергию при произнесении",
  youGainOfItsEnergyCost: (p) => `ты получаешь ${p.energyGainOfCost} его стоимости энергии`,
  itRechargesFaster: (p) => `перезаряжается на ${p.fraction}% быстрее`,
  rechargesInstantly2: (p) => `${p.name} перезаряжается мгновенно`,
  forYourNextSkill: () => "для твоего следующего навыка",
  ifItIsAAnd: (p) => `если это ${p.kind}, ${p.does}`,
  suffer: (p) => `получают ${p.sufferedWhat}`,
  forWord2: (p) => `${q(p.statusName)} на ${p.durationSeconds} (${p.status})`,
  a: (p) => `${CATEGORY[p.category].one} (${compound(p.owners)})`,
  ifItInterruptsASkill: () => "Если это прерывает навык",
  ifThatActionWasASpell: () => "Если это действие было заклинанием",
  ifThatActionWasAnAttack: () => "Если это действие было атакой",
  ifItKillsTheTarget: () => "Если это убивает цель",
  ifItResurrects: () => "Если это воскрешает",
  ifASpiritDiedInThisWay: () => "Если так погиб дух",
  ifWasRemoved: (p) =>
    `Если ${{ m: "был снят", f: "была снята", n: "было снято" }[CATEGORY[p.category].gender]} ${CATEGORY[p.category].one}`,
  ifItRemoves: (p) => `Если это снимает ${CATEGORY[p.category].acc}`,
  ifTargetIsBelowHealth: (p) => `Если у цели меньше ${p.fraction}% здоровья`,
  ifTargetIsAboveHealth: (p) => `Если у цели больше ${p.fraction}% здоровья`,
  ifYouHaveLessThanHealth: (p) => `Если у тебя меньше ${p.fraction}% здоровья`,
  ifYouHaveLessHealthThanYour: () => "Если у тебя меньше здоровья, чем у твоего питомца",
  ifYourPetHasLessHealthThan: () => "Если у твоего питомца меньше здоровья, чем у тебя",
  ifItFollowsOffHandAnOff: (p) => `Если это следует за: ${CHAIN_ARTICLED[p.role]}`,
  ifTargetHas: (p) => `Если на цели есть ${p.filteredCategory}`,
  ifTargetHasOr: (p) => `Если на цели есть ${p.categories}`,
  ifYouHave: (p) => `Если на тебе есть ${CATEGORY[p.category].one}`,
  ifYouHaveA: (p) => `Если на тебе есть ${CATEGORY[p.category].one} (${p.name})`,
  other: (p) => (p.excluding === undefined ? "" : "другой "),
  ifYouHaveNo: (p) => `Если на тебе нет ${noOther(p.category, p.other, CATEGORY[p.category].gen)}`,
  ifYouHaveNo2: (p) =>
    `Если на тебе нет ${noOther(p.category, p.other, `${CATEGORY[p.category].gen} (${p.name})`)}`,
  ifTargetIsCastingASpellOr: (p) =>
    p.orChant === true
      ? "Если цель произносит заклинание или песнь"
      : "Если цель произносит заклинание",
  ifTargetIsUsingASkill: () => "Если цель использует навык",
  ifTargetHasNoOtherHex: (p) => `Если на цели нет другой порчи (${p.name})`,
  ifTargetIsNotAdjacentToAny: () => "Если цель не стоит вплотную ни к одному союзнику",
  ifTargetIsNotNearAnyAllies: () => "Если цель не находится поблизости от союзников",
  ifTargetHasNoAlliesWithin: (p) => `Если у цели нет союзников в радиусе ${p.radius}`,
  ifTargetIsNearAnyOfYour: () => "Если цель находится поблизости от кого-то из твоих союзников",
  ifAnyOfYourAlliesIsWithin: (p) =>
    `Если кто-то из твоих союзников находится в радиусе ${p.radius} от цели`,
  ifTargetIsWithinEarshot: () => "Если цель находится в пределах слышимости",
  ifTargetIsWithinOfYou: (p) => `Если цель находится в радиусе ${p.radius} от тебя`,
  ifTargetIsNotMoving: () => "Если цель не движется",
  ifTargetIsKnockedDown: () => "Если цель сбита с ног",
  ifTargetIsMoving: () => "Если цель движется",
  ifTargetIsAFoe: () => "Если цель является врагом",
  ifTargetIsMovingFasterThanNormal: () => "Если цель движется быстрее обычного",
  ifAnyFoeIsKnockedDownIf: (p) =>
    p.knockedDown === true ? `Если враг ${p.where} сбит с ног` : `Если враг находится ${p.where}`,
  ifYouHitOrMoreFoes: (p) =>
    `Если ты попадаешь хотя бы по ${p.atLeast} ${plural(p.atLeast, "врагу", "врагам", "врагам")}`,
  ifNumberOrMore: (p) => `Если число ${genitivePlural(p.countAll)} не меньше ${p.atLeast}`,
  ifAreNoMoreThan: (p) =>
    `Если число ${genitivePlural(p.countAll)} не больше числа ${genitivePlural(p.countAll2)}`,
  ifTargetHas2: (p) => `Если цель под действием: ${p.statusName}`,
  ifTargetDoesNotHave: (p) => `Если цель не под действием: ${p.statusName}`,
  ifYouHaveMoreEnergyThanTarget: () => "Если у тебя больше энергии, чем у цели",
  ifYouHaveLessThanEnergy: (p) => `Если у тебя меньше ${p.amount} энергии`,
  ifYouAreOvercast: () => "Если ты перегружен",
  ifYouWield: (p) => `Если в руках ${NEEDED_WEAPON[p.weapon]}`,
  ifYouHoldAShield: () => "Если ты держишь щит",
  ifYouAreHoldingAnItem: () => "Если ты держишь предмет",
  ifTargetHasLessHealthThanYou: () => "Если у цели меньше здоровья, чем у тебя",
  ifTargetHasMoreHealthThanYou: () => "Если у цели больше здоровья, чем у тебя",
  ifTargetIsAttacking: () => "Если цель атакует",
  ifTargetIsNotAttacking: () => "Если цель не атакует",
  ifTargetIsCastingASpellOr2: () => "Если цель произносит заклинание или атакует",
  ifTargetIsASummonedCreature: () => "Если цель является призванным существом",
  ifNoSpiritIsWithinOfYou: (p) =>
    `Если ${AREA_TEXT.get(p.radius) ?? `в радиусе ${p.radius2}`} от тебя нет духа`,
  ifASpiritIsWithinOfYou: (p) =>
    `Если ${AREA_TEXT.get(p.radius) ?? `в радиусе ${p.radius2}`} от тебя есть дух`,
  ifYouControlOrFewerS: (p) =>
    `Если ты контролируешь не больше ${p.count} ${p.creature === "spirit" ? plural(p.count, "духа", "духов", "духов") : p.creature === "minion" ? plural(p.count, "прислужника", "прислужников", "прислужников") : pluralNoun(spaced(p.creature))}`,
  ifASpiritOrACorpseIs: (p) =>
    `Если ${AREA_TEXT.get(p.radius) ?? `в радиусе ${p.radius2}`} от тебя есть дух или труп`,
  ifAnAllyIsDeadWithin: (p) => `Если союзник ${within(p.radius, p.radius2)} мёртв`,
  ifTargetIsNearACorpseOr: () => "Если цель находится поблизости от трупа или её питомец мёртв",
  ifTargetIsWithinOfACorpse: (p) =>
    `Если цель находится в радиусе ${p.radius} от трупа или её питомец мёртв`,
  composedType: (p) => (p.type === undefined ? "" : typeWord(p.type)),
  healthForEachAllyMax: (p) =>
    `, +${p.amount} здоровья за каждого союзника ${p.area} (макс. ${p.max})`,
  allPartyMembers: () => "Все члены отряда",
  allItsPartyMembers: () => "Все члены его отряда",
  allAlliedMinions: () => "Все союзные прислужники",
  yourOtherMinions: () => "Твои остальные прислужники",
  within2: (p) => `${p.Who} ${p.area ?? `в радиусе ${p.radius}`}`,
  adjacent: (p) => placed("Соседние", p.who),
  nearby: (p) => `${capitalize(p.who)} поблизости`,
  within3: (p) => (p.area === undefined ? `${p.Who} в радиусе ${p.radius}` : `${p.Who} ${p.area}`),
  loseThatSame: (p) =>
    `теряют ${{ m: "тот же", f: "ту же", n: "то же" }[CATEGORY[p.category].gender]} ${CATEGORY[p.category].acc}`,
  loseAllAll: (p) => `теряют все ${categoryNoun("all", p.category)}`,
  onThem: () => "на них",
  loseOneForEachOnThem: (p) => `теряют ${CATEGORY[p.category].acc} за ${p.countEach}`,
  lose: (p) => `теряют ${countWord(p.count)} ${categoryNoun(p.count2, p.category)}`,
  enchantmentAnA: (p) => (p.onlyBearing === undefined ? "" : CATEGORY[p.onlyBearing].acc),
  with4: (p) => (p.onlyBearing === undefined ? "" : ` с: ${CATEGORY[p.onlyBearing].one}`),
  usingSkills: (p) =>
    p.onlyUsing === undefined ? "" : `, использующие навыки: ${TYPE_STEM[p.onlyUsing]}`,
  dead: (p) => (p.dead === true ? `Мёртвые ${lowerFirst(p.living)}` : p.living),
  targetAndCasterAroundYouCasterAround: (p) =>
    `${p.includesCentre === true ? `Цель и ${lowerFirst(p.reached)}` : p.reached}${p.around === "caster" ? " вокруг тебя" : ""}${p.alsoAround === "caster" ? " вокруг цели и тебя" : ""}${p.bearing}${p.using}${p.onlyIf.trim().startsWith("если ") ? `, ${p.onlyIf.trim()},` : p.onlyIf}`,
  upTo3: (p) => `До ${p.maxTargets}: ${lowerFirst(p.who)}`,
  inItsRange: () => "в его радиусе",
  inTheArea: () => "в области",
  foes: () => "враги",
  allEveryoneYouAndAlliesAllies: (p) =>
    p.affects === "all" ? "все" : p.includesCaster ? "ты и союзники" : "союзники",
  enemiesFoesAllEveryoneYouAndAllies: (p) => `${p.value} ${within(p.radius, p.radius2)}`,
  whenSprung: () => "при срабатывании",
  after: (p) => `через ${seconds(p.delaySeconds)}`,
  everyFor: (p) => `каждые ${seconds(p.everySeconds)} в течение ${seconds(p.count)}`,
  whenItEnds: (p) => `Когда это заканчивается, ${p.whom}: `,
  springsByItselfAsItsTimeRuns: () => "Срабатывает сама, когда истекает её время",
  composedWhoText: (p) => `${capitalize(p.who)}: ${lowerFirst(p.text)}`,
  composedEndingText: (p) => `${p.ending}${lowerFirst(p.text)}`,
  composedConditionText: (p) => `${p.condition}: ${lowerFirst(p.text)}`,
  itsAttacksDealDamage: (p) => `Его атаки наносят ${p.magnitude} урона`,
  thisSpiritLosesHealth: (p) => `этот дух теряет ${p.magnitude} здоровья`,
  composedCondition: (p) => `${lowerFirst(p.condition)}: `,
  itsAttacks: (p) => `Его атаки: ${p.when}${p.what}`,
  health3: (p) => `${p.health} здоровья`,
  health4: (p) => `${p.health} здоровья (${p.health2})`,
  level: (p) => `Уровень ${p.marked}, `,
  lastsSeconds: (p) => `, длится ${sek(p.durationSeconds)}`,
  composedCountNameLevelTextHealthTextLasts: (p) =>
    `${p.count} ${p.name} (${p.levelText}${p.healthText}${p.lasts})`,
  itsAttacksDealDamage2: (p) => `Его атаки наносят ${p.value} урона`,
  onlyOneAtATimeANew: () => "Только один за раз: новый убивает прежнего",
  leavesCorpseCorpsesWhenItDies: (p) =>
    `После смерти оставляет ${p.corpses} ${plural(p.current, "труп", "трупа", "трупов")}`,
  whenItDiesStandsUpInIts: (p) => `Когда он умирает, на его месте встаёт ${p.text}`,
  listSemicolon: () => "; ",
  inItsRange2: (p) => AREA_TEXT.get(p.radius) ?? "в его радиусе",
  composedAffectsWhere: (p) => `${AURA_WHO[p.affects]} ${p.where}`,
  whenItDiesUnderHealthBeginFor: (p) =>
    `Когда он умирает, ${p.who} со здоровьем ниже ${p.below} получают ${q(p.statusName)} на ${sek(p.duration)}`,
  whenItDiesDeadPartyMembersAre: (p) =>
    `Когда он умирает, мёртвые члены отряда ${p.where} воскресают с ${p.health}% здоровья и без энергии`,
  damageTakeDamageAreHealedForHealth: (p) =>
    p.effect === "damage" ? `получают ${p.amount} урона` : `исцеляются на ${p.amount} здоровья`,
  max: (p) => ` (макс. ${p.max})`,
  whenItDiesPerSecondItLived: (p) =>
    `Когда он умирает: ${p.who} ${p.what} за каждую секунду его жизни${p.max}`,
  everySecondsHealsTheMostHurtNon: (p) =>
    `Каждые ${sek(p.everySeconds)}: исцеляет на ${p.heal} здоровья самого раненого союзника ${p.where}, не являющегося духом`,
  whenANonSpiritDiesInIts: () => "Когда в его радиусе умирает кто-то, кроме духа",
  nearby2: (p) => AREA_TEXT.get(p.radius) ?? "поблизости",
  itsConditionsSpreadToEachNonSpirit: (p) =>
    `${p.when}, его состояния переходят на каждое существо ${p.where}, кроме духов, у которого есть состояние`,
  eachOfItsTypeInItsRange: (p) =>
    `${p.when}, каждое существо этого вида в его радиусе, у которого меньше ${p.below} здоровья, получает ${p.damage} урона`,
  holdingAnItem: (p) => (p.onlyWhileHoldingItem ? ", держащие предмет" : ""),
  composedWhoWhereHoldingStatus: (p) => `${p.who} ${p.where}${p.holding}: ${p.status}`,
  perFoeHit: (p) => (p.perTarget === undefined ? "" : " за каждого задетого врага"),
  forEachMeleeAttackSkillOnYour: (p) =>
    ` за каждый атакующий навык ближнего боя на твоей панели (не более ${p.max})`,
  withinEarshot: (p) => p.area,
  forEverySummonedCreatureYouControlMaximum: (p) =>
    ` за каждое призванное существо ${p.where} под твоим контролем (не более ${p.max} энергии)`,
  composedZeroAloneEachText: (p) => (p.zero ? `${p.alone} ${p.each}` : `${p.text}, +${p.each}`),
  maximum: (p) => ` (не более ${p.max})`,
  forEach: (p) => `за ${p.countEach}${p.max}`,
  pointOfEnergyGained: () => "полученное очко энергии",
  pointOfEnergyRestrictedByOvercast: () => "очко энергии, заблокированное перегрузкой",
  skillDisabledInThisWay: () => "отключённый так навык",
  orCasterOnYou: (p) =>
    `${categoryIds(p.categories)} ${p.on === "caster" ? "на тебе" : p.onTarget}`,
  ofYourRecharging: (p) =>
    `перезаряжающийся навык (${ownersAfter(p.rechargingSkillsNoun).replace(/^навыки \((.*)\)$/u, "$1")})`,
  pointOfEnergyCasterYouHaveThey: (p) =>
    `очко энергии, которое у ${p.on === "caster" ? "тебя" : "него"} есть`,
  orRemoved: (p) => `снятый эффект (${categoryIds(p.categories, "one")})`,
  orLost: (p) => `потерянный эффект (${p.name}: ${categoryIds(p.categories, "one")})`,
  enchantmentYouAreMaintaining: () => "поддерживаемое тобой зачарование",
  secondItWasInEffect: () => "секунду действия",
  foeKnockedDown: () => "сбитого с ног врага",
  youHaveEquipped: (p) => `${spaced(p.type)} на твоей панели`,
  adrenalineSkillTheyHave: () => "имеющийся у него адреналиновый навык",
  foeHit: () => "задетого врага",
  within4: (p) => `${categoryIds(p.perCountNoun)} ${within(p.radius, p.radius2)}`,
  attacksSkillsS: (p) =>
    p.weapon !== undefined
      ? weaponAttacks(p.weapon)
      : p.type === undefined
        ? "навыки"
        : pluralNoun(spaced(p.type)),
  casterYourTargetS: (p) => (p.on === "caster" ? "твои" : "его"),
  s3: (p) => categoryIds(p.perCountNoun),
  pointOfOvercast: () => "очко перегрузки",
  skillDisabled: () => "отключённый навык",
  rechargingSkill: () => "перезаряжающийся навык",
  pointOfEnergy: () => "очко энергии",
  removedOr: (p) => `снятый эффект (${categoryIds(p.categories, "one")})`,
  removedOr2: (p) => `снятый эффект (${p.name}: ${categoryIds(p.categories, "one")})`,
  maintainedEnchantment: () => "поддерживаемое зачарование",
  secondHeld: () => "секунду удержания",
  adrenalineSkill: () => "адреналиновый навык",
  deadAlly: () => "мёртвого союзника",
  knockedDownFoeFoe: (p) => (p.knockedDown === true ? "сбитого с ног врага" : "врага"),
  ally: () => "союзника",
  neverAbove: (p) => `, но не выше ${p.upTo}`,
  forEachRemoved: (p) =>
    p.toTarget === true || p.perRemoved === undefined ? "" : ` за ${eachRemoved(p.perRemoved)}`,
  perPointLost: (p) => (p.perEnergyLost === undefined ? "" : " за каждое потерянное очко"),
  armorPenetration: (p) => ` (пробивает ${p.armorPenetration}% брони)`,
  dealsDamage2: (p) =>
    `Наносит ${p.magnitude} ${damageNoun(p.type)}${p.perPointLost}${p.penetration}`,
  deals: () => "Наносит",
  damage2: (p) => ` ${damageNoun(p.type)}`,
  composedCountedConditionAmount: (p) => `${p.counted}; ${lowerFirst(p.condition)}: +${p.amount}`,
  gainHealthEqualToThisSpellS: () =>
    "Получи здоровье, равное бонусу Божественной милости этого заклинания",
  healsIfRelievedOf: (p) => `Исцеляет на ${p.amount}, если снимает: ${p.name}`,
  healsForOfYourCurrentHealthMaximum: (p) =>
    `Исцеляет на ${p.magnitude} твоего текущего здоровья (не более ${p.max} здоровья)`,
  youGainHealth: (p) => `Ты получаешь ${p.amount} здоровья`,
  yourPetGainsHealth: (p) => `Твой питомец получает ${p.amount} здоровья`,
  ownerHealsItsOwnerForHealsFor: (p) =>
    p.recipient === "owner" ? `Исцеляет своего хозяина на ${p.amount}` : `Исцеляет на ${p.amount}`,
  healsForEachRemovedHealsForEach: (p) =>
    p.perRemoved !== undefined
      ? `Исцеляет на ${p.amount} за ${eachRemoved(p.perRemoved)}`
      : p.perDestroyedSpirit === true
        ? `Исцеляет на ${p.amount} за каждого уничтоженного духа`
        : p.perEnergyLost === true
          ? `${p.recipient === "caster" ? "Ты исцеляешься на" : "Исцеляет на"} ${p.amount} за каждое потерянное очко энергии`
          : p.perUsedSkillEnergy === true
            ? `Исцеляет на ${p.magnitude} стоимости энергии заклинания`
            : p.value,
  casterYouGainHeals: (p) => (p.recipient === "caster" ? "Ты получаешь" : "Исцеляет на"),
  health5: () => " здоровья",
  casterOnTargetFoeOnThem: (p) => (p.recipient === "caster" ? "на вражеской цели" : "на них"),
  underHealth: (p) => `, если здоровье ниже ${p.onlyBelowHealthFraction}%`,
  gainOfTheSkillSBaseEnergy: (p) => `Получи ${p.magnitude} базовой стоимости энергии навыка`,
  targetGainsOwnerYouGainGain: (p) =>
    p.toTarget === true ? "Цель получает" : p.recipient === "owner" ? "Ты получаешь" : "Получи",
  energy5: (p) =>
    `${p.gains} ${p.magnitude} энергии${p.perPointLost}${p.perFoeHit}${p.perOwnCreature}${p.perRemoved}`,
  energy6: () => " энергии",
  gain2: () => "Получи",
  onTargetFoe: () => "на вражеской цели",
  strikeStrikesOfAdrenalineAdrenaline: (p) =>
    p.units
      ? `${p.magnitude} ${plural(p.current, "удар", "удара", "ударов")} адреналина`
      : `${p.magnitude} адреналина`,
  youGain2: () => "Ты получаешь",
  targetTargetGainsGain: (p) => (p.recipient === "target" ? "Цель получает" : "Получи"),
  strikesOfAdrenaline: () => " ед. адреналина",
  targetRegainsAllEnergy: () => "Цель восстанавливает всю энергию",
  casterYouLoseTargetLoses: (p) => (p.on === "caster" ? "Ты теряешь" : "Цель теряет"),
  energy7: (p) => `${p.who} ${p.magnitude} энергии`,
  stealsUpToEnergy: (p) => `Похищает до ${p.magnitude} энергии`,
  stealsUpToHealth: (p) => `Похищает до ${p.magnitude} здоровья`,
  youStealHealth: (p) => `Ты похищаешь ${p.magnitude} здоровья`,
  youSacrificeOfYourMaximumHealth: (p) =>
    `Ты жертвуешь ${p.percentOfMax}% своего максимального здоровья`,
  targetFoeLosesHealth: (p) => `Вражеская цель теряет ${p.magnitude} здоровья`,
  targetFoeLoses: () => "Вражеская цель теряет",
  youLoseHealth: (p) => `Ты теряешь ${p.magnitude} здоровья`,
  forEachEnchantmentRemoved: (p) => `${p.lose} за каждое снятое зачарование (${p.whose})`,
  loseAllButHealth: (p) => `Потеряй всё здоровье, кроме ${p.magnitude}`,
  transferOfYourConditionsToFoes: (p) =>
    `Переносит ${p.magnitude} твоих состояний на: ${p.foesWithin}`,
  max2: (p) => (p.maxSeconds === undefined ? "" : ` (макс. ${seconds(p.maxSeconds)})`),
  withTheTimeEachHasLeft: () => "с оставшимся временем каждого",
  withMoreTime: (p) => `с ${p.extend}% дополнительного времени${p.max}`,
  foesGetTheTargetSConditionsWith: (p) => `${p.foesWithin} получают состояния цели, ${p.value}`,
  loseYourHealthHealForOfIt: (p) =>
    `Потеряй ${shareOfYourHealth(p.fractionOfCurrent)}; исцелись на ${p.magnitude}% от этого`,
  whoeverOfYouAndTargetFoeHas: () =>
    "Тот из вас, у кого больше здоровья, теряет половину разницы; другой получает столько же",
  stacksOnceForEachOnThem: (p) => `. Суммируется по разу за ${p.countEach}`,
  stacksOnceForEachOnThem2: (p) => p.status + p.value,
  forWord3: (p) => `${p.what} на ${p.durationSeconds}`,
  forEachHexRemoved: (p) => ` за каждую снятую порчу (${p.name}))`,
  stackingOnceForEachOnThem: (p) => `, суммируется по разу за ${p.countEach}`,
  appliesCasterToYouForUntilIt: (p) =>
    `Накладывает ${q(p.statusName)}${p.on === "caster" ? " на тебя" : ""} ` +
    (p.ends ? `на ${p.statusDuration} ` : "до окончания ") +
    `(${ownersAfter(p.status)}` +
    p.value +
    p.value2,
  composedStatusNameDurationSeconds: (p) => `${p.statusName} (${p.durationSeconds})`,
  appliesOneOfAtRandom: (p) => `Накладывает случайно одно из: ${p.choices}`,
  maintainedCasterOnYouEnergyRegenerationWhile: (p) =>
    `Поддерживается${p.on === "caster" ? " на тебе" : ""}: −1 регенерации энергии, пока действует. ` +
    `${capitalize(ownersAfter(p.what))}.`,
  losesThatSame: (p) =>
    `Теряет ${{ m: "тот же", f: "ту же", n: "то же" }[CATEGORY[p.category].gender]} ${CATEGORY[p.category].acc}`,
  casterLoseRemoves: (p) => (p.from === "caster" ? "Потеряй" : "Снимает"),
  oneForEachRemovedMax: (p) =>
    `${p.verb} ${CATEGORY[p.category].acc} за ${eachRemoved(p.category2)} (макс. ${p.max})`,
  oneForEachOnTarget: (p) => `${p.verb} ${CATEGORY[p.category].acc} за ${p.countEach}`,
  lose2: (p) =>
    `Потеряй ${countWord(p.count)} ${categoryNoun(p.count2, p.category)}${ownedAfter(p.whose)}`,
  endsTheTargetSStance: () => "Прекращает стойку цели",
  forEachSpiritWithinOfIt: (p) =>
    ` за каждого духа ${AREA_AROUND_TARGET.get(p.near) ?? `в радиусе ${p.near2} от цели`}`,
  numberUpTo: (p) => (typeof p.count === "number" && p.count > 1 ? "до " : ""),
  and4: (p) => (p.orCategory === undefined ? "" : ` и ${categoryNoun(p.count, p.orCategory)}`),
  removes: (p) =>
    `Снимает ${p.upTo}${countWord(p.count)} ${p.upTo === "" ? categoryNoun(p.count2, p.category) : CATEGORY[p.category].many}${ownedAfter(p.whose)}${p.and}${p.perSpirit}`,
  interruptsTheTargetSSpellIfThey: () => "Прерывает заклинание цели, если она его произносит",
  interruptsTheTargetSSpellOrChant: () =>
    "Прерывает заклинание или песнь цели, если она их произносит",
  skillInterruptsTheTargetSSkillIf: (p) =>
    p.only === "skill"
      ? "Прерывает навык цели, если она его использует"
      : "Прерывает действие цели: навык или атаку",
  youAreKnockedDownFor: (p) => `Ты сбит с ног на ${seconds(p.durationSeconds)}`,
  knocksDownFor: (p) => `Сбивает с ног на ${seconds(p.durationSeconds)}`,
  shadowStepsToTheTarget: () => "Перемещается сквозь тени к цели",
  youAndTheTargetShadowStepTo: () => "Ты и цель перемещаетесь сквозь тени, меняясь местами",
  corpseTeleportsYouToThatCorpseShadow: (p) =>
    p.to === "corpse"
      ? "Телепортирует тебя к этому трупу"
      : "Перемещается сквозь тени в соседнюю точку прямо от твоей цели",
  health6: (p) => `${p.percent}% здоровья`,
  upToYourCurrentHealthYourHealth: (p) =>
    p.casterLosesFractionOfCurrent === 0
      ? "не больше твоего текущего здоровья"
      : `твоим здоровьем после потери ${p.casterLosesFractionOfCurrent === 0.5 ? "половины" : shareOfYourHealth(p.casterLosesFractionOfCurrent)} твоего здоровья`,
  perPartyMemberWithin: (p) => ` за каждого члена отряда ${within(p.radius, p.radius2)}`,
  casterAndTeleportsTheTargetToYou: (p) =>
    p.at === "caster" ? " и телепортирует цель к тебе" : "",
  returnsTheTargetToLifeWithAnd: (p) =>
    `Воскрешает цель с ${p.healthText} и ${p.energy}% энергии${p.per}${p.teleport}`,
  returnsEveryDeadAlliedPetToLife: (p) =>
    `Воскрешает каждого мёртвого союзного питомца ${p.where} с ${p.health}% здоровья`,
  youLoseAllYourRemainingEnergy: () => "Ты теряешь всю оставшуюся энергию",
  youGainFor: (p) =>
    `Ты получаешь ${q(p.statusName)} на ${seconds(p.durationSeconds)} (${p.status})`,
  yourPetGainsFor: (p) => `Твой питомец получает ${q(p.statusName)} на ${p.duration} (${p.status})`,
  yourPetMovesToYourTargetAnd: () => "Твой питомец бежит к твоей цели и атакует её",
  teleportsTargetToYou: () => "Телепортирует цель к тебе",
  destroysTargetAlliedSpirit: () => "Уничтожает союзного духа-цель",
  destroysTargetMinion: () => "Уничтожает прислужника-цель",
  nearestSpiritLosesHealthTargetAllyIs: (p) =>
    `Ближайший дух теряет ${p.magnitude} здоровья; союзник-цель исцеляется на ${p.healPerPoint} за каждое очко`,
  nearestSpiritLosesAllEnergyYouGain: (p) =>
    `Ближайший дух теряет всю энергию; ты получаешь ${p.magnitude}% от неё`,
  itsOwnerGainsHealthEqualToThe: () => "Его хозяин получает здоровье, равное нанесённому урону",
  destroysEveryAlliedSpiritWithin: (p) =>
    `Уничтожает каждого союзного духа ${within(p.radius, p.radius2)}`,
  thisSkillRecharges: () => "Этот навык перезаряжается",
  secondsFaster: () => " с быстрее",
  thisSkillRechargesInstantly: () => "Этот навык перезаряжается мгновенно",
  thisSkillRechargesFaster: (p) => `Этот навык перезаряжается на ${p.fraction}% быстрее`,
  usedSkillThatSkillRechargesInstantlyThis: (p) =>
    p.of === "used-skill"
      ? "Тот навык перезаряжается мгновенно"
      : "Этот навык перезаряжается мгновенно",
  loseAllAdrenaline: () => "Потеряй весь адреналин",
  rechargesAllYourOtherSkills: () => "Перезаряжает все твои остальные навыки",
  rechargesAllYourStances: () => "Перезаряжает все твои стойки",
  rechargesAllYourOtherSkills2: (p) =>
    `Перезаряжает все твои остальные навыки (${OTHER_SKILLS[p.which] ?? p.which})`,
  rechargesAllYour: (p) => `Перезаряжает все твои ${ownersAfter(p.rechargedKind)}`,
  allOfYourSpiritsDie: () => "Все твои духи умирают",
  summonsPlusOnePerCorpseExploited: (p) =>
    `Призывает: ${p.text}` +
    (p.perExploitedCorpse === true ? ", а также ещё одного за каждый использованный труп" : ""),
  setsATrap: () => "Ставит ловушку",
  pulseTargetCreatesASymbolMarksThe: (p) =>
    p.kind === "pulse"
      ? p.anchor === "target"
        ? "Создаёт символ"
        : "Отмечает землю"
      : p.anchor === "corpse"
        ? "Создаёт колодец"
        : "Создаёт оберег",
  forSeconds: (p) => `${p.what} ${p.where} на ${sek(p.magnitude)}`,
  seconds3: (p) => sek(p.magnitude),
  forEachSignetYouHaveEquipped: (p) =>
    p.perOwnSignet === true ? " за каждую печать на твоей панели" : "",
  allOfTheTargetSSkillsAre: (p) => `Все навыки цели отключаются на ${p.time}`,
  theTargetSEliteSkillIsDisabled: (p) => `Элитный навык цели отключается на ${p.time}`,
  oneOfTheTargetSSpellsAt: (p) => `Одно случайное заклинание цели отключается на ${p.time}`,
  allOfTheTargetSAttackSkills: (p) => `Все атакующие навыки цели отключаются на ${p.time}`,
  theInterruptedSkillIsDisabledFor: (p) =>
    `Прерванный навык отключается на ${p.time}${p.perSignet}`,
  centreInterruptedHoldingThatSkillHaveIt: (p) =>
    p.which === "centre-interrupted"
      ? `с этим навыком лишаются его на ${p.time}`
      : `Этот навык и все навыки той же характеристики отключаются на ${p.time}`,
  thisSkillBecomesTheOneYouRemoved: (p) =>
    `Этот навык на ${sek(p.seconds)} становится тем, который ты снял`,
  thisSkillBecomesThatRandomSpellSpell: (p) =>
    `Этот навык на это время становится ${p.which === "random-spell" ? "тем заклинанием" : "тем навыком"}`,
  thisSkillBecomesItsTargetSNon: (p) =>
    `Этот навык на ${sek(p.magnitude)} становится элитным навыком цели, не являющимся формой`,
  takeControlOfTargetEnemySpirit: () => "Возьми под контроль вражеского духа-цель",
  becomeYourMinionsWhileYouBear: (p) => `Становятся твоими прислужниками, пока на тебе: ${p.name}`,
  targetMinionWithAMasterBecomesMasterless: (p) =>
    `Прислужник-цель с хозяином остаётся без хозяина; прислужник без хозяина становится твоим и исцеляется на ${p.magnitude} здоровья`,
  leadCountsAsALeadAttackCounts: (p) =>
    p.role === "lead" ? "Считается начальной атакой" : "Считается атакой второй рукой",
  targetSuffersOvercast: (p) => `Цель получает ${p.magnitude} перегрузки`,
  thisSkillThisSkillThatSkill: (p) => (p.of === "this-skill" ? "Этот навык" : "Тот навык"),
  forEachRemoved2: (p) => (p.perRemoved === undefined ? "" : ` за ${eachRemoved(p.perRemoved)}`),
  takesSecondsLongerToRecharge: (p) =>
    `${p.which} перезаряжается на ${sek(p.magnitude)} дольше${p.each}`,
  that: (p) => `, которые ${p.onlyIf}`,
  ifItStrikesAFoe: (p) => `Если это попадает по врагу${p.whom}: ${lowerFirst(p.text)}`,
  from: (p) => `${p.text} от: ${p.from}`,
  takeDamageForEachPointOfEnergy: (p) =>
    `получают ${p.amount} ${damageNoun(p.type)}` +
    (p.perEnergyLost === undefined ? "" : " за каждое потерянное очко энергии"),
  areInterruptedAreInterruptedIfCasting: (p) =>
    p.only === undefined
      ? "оказываются прерваны"
      : "оказываются прерваны, если произносят заклинание",
  areKnockedDownForS: (p) => `оказываются сбиты с ног на ${p.durationSeconds} с`,
  foesFoeCreaturesGain: (p) =>
    p.hits === "foes" || p.hits === "foe-creatures" ? p.suffered : `получают ${p.sufferedWhat}`,
  gainHealthEqualToThisSpellS2: () =>
    "получают здоровье, равное бонусу Божественной милости этого заклинания",
  gain3: (p) => {
    const amount = lowerFirst(p.text).replace(/^исцеляет (?:на )?/u, "");
    return `получают ${amount.includes("здоровья") ? amount : `${amount} здоровья`}`;
  },
  gainHealth: (p) => `получают ${p.amount} здоровья`,
  loseHealth: (p) => `теряют ${p.amount} здоровья`,
  youFromEach: (p) =>
    `${lowerFirst(p.text).replace(/^похищает /u, "ты похищаешь ")} у каждого из них`,
  transferAllTheirConditionsToYou: () => "перенеси на себя все их состояния",
  resurrect: (p) =>
    p.kind === "resurrect"
      ? lowerFirst(p.text).replace(/^воскрешает цель/u, "воскресают")
      : lowerFirst(p.text),
  and5: (p) => (p.length === 0 ? (p.last ?? "") : `${p.parts} и ${p.last2}`),
  perAlliedMinionsOwnMinionsMinionOne: (p) =>
    `; ${lowerFirst(p.text)} за ${p.hits === "allied-minions" || p.hits === "own-minions" ? "прислужника" : "цель"}`,
  per: (p) => ` за ${counted(p.perCountNoun)}`,
  damage3: (p) => `${p.amount} ${damageNoun(p.type)}${p.each}`,
  healHealsEnergy: (p) =>
    p.kind === "heal" ? `исцеляет на ${p.amount}${p.each}` : `+${p.amount} энергии${p.each}`,
  drainsEnergy: (p) => `вытягивает ${p.magnitude} энергии`,
  stealsEnergy: (p) => `похищает ${p.magnitude} энергии`,
  stealsHealth: (p) => `похищает ${p.magnitude} здоровья`,
  resurrectsEnergy: (p) => `воскрешает, ${p.energy}% энергии`,
  resurrectsHealth: (p) => `воскрешает, ${p.health}% здоровья`,
  resurrectsPetsHealth: (p) => `воскрешает питомцев, ${p.health}% здоровья`,
  healsOfYourHealth: (p) =>
    `исцеляет на ${p.percent}% от ${shareOfYourHealth(p.fractionOfCurrent)}`,
  balancesHealthWithTargetFoe: () => "уравнивает здоровье с вражеской целью",
  allUpTo: (p) => (p.current === p.Infinity ? "все" : `до ${p.moving}`),
  andFoesWithinOfIt: (p) =>
    ` и врагам ${AREA_AROUND_TARGET.get(p.copyToFoesWithin) ?? `в радиусе ${p.copyToFoesWithin2} от цели`}`,
  withOfTheirRemainingDurations: (p) => ` с ${p.durationMultiplier}% их оставшейся длительности`,
  movesConditionsFromFoesWithinOfIt: (p) =>
    `Переносит ${movedConditions(p.count)}${p.lasting} с врагов ${AREA_AROUND_TARGET.get(p.foesWithin) ?? `в радиусе ${p.foesWithin2} от цели`} на цель`,
  casterMovesOfYourConditionsToThe: (p) =>
    p.from === "caster"
      ? `Переносит ${p.count === "все" ? "все твои состояния" : `${p.count} твоих состояний`}${p.lasting} на цель${p.copies}`
      : `Переносит ${movedConditions(p.count)} цели${p.lasting} на тебя`,
  youAreHealedForForEach: (p) => `${p.moves}; ты исцеляешься на ${p.magnitude} за каждое состояние`,
  areDisabledForSeconds: (p) => `отключаются на ${sek(p.seconds)}`,
  allOfYourSkills: (p) => `Все твои навыки ${p.time}`,
  allOfYourOtherSkills: (p) => `Все твои остальные навыки ${p.time}`,
  allOfYourOtherNonAttackSkills: (p) => `Все твои остальные навыки, кроме атак, ${p.time}`,
  allOfYourOtherAttackSkillsYour: (p) =>
    p.exceptWeapon === undefined
      ? `Все твои остальные атакующие навыки ${p.time}`
      : `Твои атакующие навыки, кроме атак ${WEAPON_WORD[p.exceptWeapon]}, ${p.time}`,
  allOfYourNonAttackSkills: (p) => `Все твои навыки, кроме атак, ${p.time}`,
  s4: (p) => pluralNoun(typeName(p.type)),
  yourAnd: (p) => `Твои ${p.types} ${p.time}`,
  allOfYourSpells: (p) => `Все твои заклинания ${p.time}`,
  allOfYourOther: (p) => `Все твои ${p.others ? "остальные " : ""}${p.name} ${p.time}`,
  exceptAnd: (p) => (p.length === 0 ? "" : `, кроме: ${p.except},`),
  allOfYourNonSkills: (p) => `Все твои навыки, кроме таких: ${p.name}${p.exceptText} ${p.time}`,
  yourWholeParty: () => "Весь твой отряд",
  composedAffectsWhere2: (p) => `${AREA_WHO[p.affects]} ${p.where}`,
  radius: (p) => `Радиус ${p.radius}`,
  andAroundYou: (p) =>
    `${TARGET_TEXT[p.target]} и ${lowerFirst(AREA_WHO[p.affects])} ${p.where} вокруг тебя`,
  range: (p) => `Дальность ${p.range}`,
  upTo4: (p) => `до ${p.maxTargets}: ${p.who}`,
  withinOfIt: (p) => AREA_AROUND_TARGET.get(p.radius) ?? `в радиусе ${p.radius2} от цели`,
  and6: (p) => `${TARGET_TEXT[p.target]} и ${p.count} ${p.where}`,
  rangeRadius: (p) => `Дальность ${p.range}, радиус ${p.radius}`,
  free: () => "Бесплатно",
  adrenaline: (p) => `${p.amount} адреналина`,
  composedAmount: (p) => ` (${p.amount})`,
  energy8: (p) => `${p.cost} энергии${p.base}${p.overcast}`,
  overcast: (p) => `, ${p.overcast} перегрузки`,
  instant: () => "Мгновенно",
  composedActivationBase: (p) => (p.activation === p.base ? p.base : `${p.activation} (${p.base})`),
  dealsNoDamage: () => "Не наносит урона",
  dealsOnlyDamageDamage: (p) =>
    p.weaponless
      ? `Наносит только ${p.bonus} ${damageOf(p.damageType)}`
      : `+${p.bonus} ${damageOf(p.damageType)}`,
  damage4: (p) => `${p.condition}: +${p.more} урона`,
  damageOnThem: (p) => `+${p.amount} урона ${p.perCount}`,
  cannotBeBlocked2: () => "Нельзя заблокировать",
  cannotBeBlocked3: (p) => `${p.condition}: нельзя заблокировать`,
  chanceToMissWithOrLess: (p) =>
    `${p.chance}% шанс промаха при характеристике ${p.name} ${p.rank} или ниже`,
  resultsInACriticalHit: () => "Наносит критический удар",
  resultsInACriticalHit2: (p) => `${p.condition}: наносит критический удар`,
  hitsUpToAdjacentFoesToo: (p) =>
    `Также задевает до ${p.cleaveTargets} ${plural(p.cleaveTargets, "соседнего врага", "соседних врагов", "соседних врагов")}`,
  hitsEveryAdjacentFoe: (p) => `${p.condition}: задевает каждого соседнего врага`,
  armorPenetration2: (p) => `Пробивает ${p.armorPenetration}% брони`,
  ifBlocked: (p) => `Если заблокировано: ${lowerFirst(p.text)}`,
  onACriticalHit: (p) => `При критическом ударе: ${lowerFirst(p.text)}`,
  ifItFailsToHit: (p) => `При промахе: ${lowerFirst(p.text)}`,
  asItIsUsed: (p) => `При использовании: ${lowerFirst(p.text)}`,
  allYourPreparationsAreRemoved: () => "Все твои подготовки снимаются",
  fliesAsFast: (p) => `Летит в ${p.multiplier}× быстрее`,
  fliesAsFast2: (p) => `${p.condition}: летит в ${p.multiplier}× быстрее`,
  only: (p) => `; ${lowerFirst(p.condition)}: только 1`,
  eachDealingLessDamage: (p) => `, каждая наносит на ${p.value}% меньше урона`,
  strikesTwice: () => "Бьёт дважды",
  strikesTimes: (p) => `Бьёт ${p.count} ${plural(p.count, "раз", "раза", "раз")}`,
  shootsArrowsAtOnce: (p) =>
    `Выпускает ${p.count} ${plural(p.count, "стрелу", "стрелы", "стрел")} разом${p.weaker}${p.fewer}`,
  whileActivating: (p) => `Во время активации: ${p.status}`,
  easilyInterrupted: () => "Легко прервать",
  failureChanceWithOrLess: (p) =>
    `${p.chance}% шанс неудачи при характеристике ${p.name} ${p.rank} или ниже`,
  activatesFasterSlower: (p) =>
    `${p.condition}: активируется на ${p.value}% ${p.multiplier < 1 ? "быстрее" : "медленнее"}`,
  healthGainFromDivineFavorIsDoubled: () => "Здоровье от Божественной милости удваивается",
  projectilesEachCanBeDodged: (p) =>
    `${p.shots} ${plural(p.shots, "снаряд", "снаряда", "снарядов")}: от каждого можно увернуться`,
  aProjectileAtEachFoeEachCan: (p) =>
    p.spread === true
      ? "По снаряду в каждого врага: от каждого можно увернуться"
      : "Снаряд: от него можно увернуться",
  halfTheNormalRange: () => "Половина обычной дальности",
  orSacrificesHealthIfNoneIsNear: (p) =>
    `, или жертвует ${p.elseSacrificePercent}% здоровья, если поблизости никого нет`,
  targetExploitsTheCorpseNearestYourTarget: (p) =>
    (p.near === "target"
      ? "Использует труп, ближайший к твоей цели"
      : p.all === true
        ? `Использует все свежие трупы ${within(p.radius, p.radius2)}`
        : p.pick === "random"
          ? "Использует случайный труп"
          : "Использует ближайший труп") + p.value,
  whileOnYourBarAHealthFights: (p) =>
    `Пока навык на твоей панели, рядом с тобой сражается ${p.name} (${p.companionHealth} здоровья)`,
  disabledForAfterUse: (p) =>
    `После использования отключается на ${seconds(p.disabledAfterUseSeconds)}`,
  takeAllConditionsFromYourAlliesWith: () =>
    "Забери все состояния своих союзников с оставшимся временем каждого",
  hitOrMiss: (p) => `${p.text}, попадание или промах`,
  eliteFlash: (p) => {
    const gender = GENDER_OF_TYPE[p.type];
    const words = [
      p.elite ? ELITE[gender] : "",
      p.flash ? FLASH[gender] : "",
      p.elite || p.flash ? lowerFirst(TYPE_TEXT[p.type]) : TYPE_TEXT[p.type],
    ].filter((word) => word !== "");
    return capitalize(words.join(" "));
  },
  moraleBoost: (p) =>
    p.rechargesOnMoraleBoost === true ? "Подъём морали" : seconds(p.rechargeSeconds),
  hexHexesS2: (p) => pluralNoun(p.kind),
} satisfies DescribeWords as DescribeWords;
