import { EN_WORDS, type DescribeWords } from "@vibewars/game-core";

/** JavaScript's \b only knows ASCII: it fails beside every Cyrillic letter. */
const wholeWord = (pattern: string, flags = ""): RegExp =>
  new RegExp(`(?<![\\p{L}'])(?:${pattern})(?![\\p{L}'])`, `u${flags}`);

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

/** The Ukrainian plural class of a count: 1 (21, 31…), 2-4 (not 12-14), or the rest. */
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

/** "5 секунд", "2 секунди", "1 секунду". */
function sek(count: number | string): string {
  return `${String(count)} ${plural(count, "секунду", "секунди", "секунд")}`;
}

type Gender = "m" | "f" | "n";

interface CategoryForms {
  readonly one: string;
  readonly acc: string;
  readonly gen: string;
  readonly loc: string;
  readonly few: string;
  readonly many: string;
  readonly gender: Gender;
}

const CATEGORY: Record<Category, CategoryForms> = {
  condition: {
    one: "стан",
    acc: "стан",
    gen: "стану",
    loc: "стані",
    few: "стани",
    many: "станів",
    gender: "m",
  },
  hex: {
    one: "прокляття",
    acc: "прокляття",
    gen: "прокляття",
    loc: "проклятті",
    few: "прокляття",
    many: "проклять",
    gender: "n",
  },
  enchantment: {
    one: "зачарування",
    acc: "зачарування",
    gen: "зачарування",
    loc: "зачаруванні",
    few: "зачарування",
    many: "зачарувань",
    gender: "n",
  },
  stance: {
    one: "стійка",
    acc: "стійку",
    gen: "стійки",
    loc: "стійці",
    few: "стійки",
    many: "стійок",
    gender: "f",
  },
  preparation: {
    one: "підготовка",
    acc: "підготовку",
    gen: "підготовки",
    loc: "підготовці",
    few: "підготовки",
    many: "підготовок",
    gender: "f",
  },
  glyph: {
    one: "гліф",
    acc: "гліф",
    gen: "гліфа",
    loc: "гліфі",
    few: "гліфи",
    many: "гліфів",
    gender: "m",
  },
  shout: {
    one: "вигук",
    acc: "вигук",
    gen: "вигуку",
    loc: "вигуку",
    few: "вигуки",
    many: "вигуків",
    gender: "m",
  },
  chant: {
    one: "спів",
    acc: "спів",
    gen: "співу",
    loc: "співі",
    few: "співи",
    many: "співів",
    gender: "m",
  },
  echo: {
    one: "відлуння",
    acc: "відлуння",
    gen: "відлуння",
    loc: "відлунні",
    few: "відлуння",
    many: "відлунь",
    gender: "n",
  },
  "weapon-spell": {
    one: "закляття зброї",
    acc: "закляття зброї",
    gen: "закляття зброї",
    loc: "заклятті зброї",
    few: "закляття зброї",
    many: "заклять зброї",
    gender: "n",
  },
  item: {
    one: "предмет",
    acc: "предмет",
    gen: "предмета",
    loc: "предметі",
    few: "предмети",
    many: "предметів",
    gender: "m",
  },
  form: {
    one: "форма",
    acc: "форму",
    gen: "форми",
    loc: "формі",
    few: "форми",
    many: "форм",
    gender: "f",
  },
  "skill-effect": {
    one: "ефект вміння",
    acc: "ефект вміння",
    gen: "ефекту вміння",
    loc: "ефекті вміння",
    few: "ефекти вміння",
    many: "ефектів вміння",
    gender: "m",
  },
  environment: {
    one: "ефект оточення",
    acc: "ефект оточення",
    gen: "ефекту оточення",
    loc: "ефекті оточення",
    few: "ефекти оточення",
    many: "ефектів оточення",
    gender: "m",
  },
};

const CATEGORY_ID =
  /\b(skill-effect|weapon-spell|condition|hex|enchantment|stance|preparation|glyph|shout|chant|echo|item|form)\b/g;

/** Category ids that reach a sentence raw, in the given case. */
function categoryIds(text: string, form: "acc" | "gen" | "one" = "acc"): string {
  return text.replace(CATEGORY_ID, (id) => CATEGORY[id as Category][form]);
}

function categoryNoun(count: number | "all", category: Category): string {
  const forms = CATEGORY[category];
  if (count === "all") {
    return forms.few;
  }
  return plural(count, forms.acc, forms.few, forms.many);
}

function aCategory(category: Category): string {
  return CATEGORY[category].acc;
}

/** "жодного іншого прокляття", "жодної іншої стійки", "жодного іншого гліфа". */
function noOther(category: Category, other: string, noun: string): string {
  const { gender } = CATEGORY[category];
  const none = gender === "f" ? "жодної" : "жодного";
  const adjective = other === "" ? "" : gender === "f" ? "іншої " : "іншого ";
  return `${none} ${adjective}${noun}`;
}

/** "той самий стан", "ту саму стійку", "те саме зачарування". */
function sameAcc(category: Category): string {
  const { acc, gender } = CATEGORY[category];
  return `${gender === "f" ? "ту саму" : gender === "n" ? "те саме" : "той самий"} ${acc}`;
}

/** "один стан", "одну стійку", "одне зачарування". */
function oneAcc(category: Category): string {
  const { acc, gender } = CATEGORY[category];
  return `${gender === "f" ? "одну" : gender === "n" ? "одне" : "один"} ${acc}`;
}

/** "кожну зняту стійку", "кожне зняте зачарування", "кожен знятий стан". */
function eachRemoved(category: Category): string {
  const { acc, gender } = CATEGORY[category];
  const each = gender === "f" ? "кожну зняту" : gender === "n" ? "кожне зняте" : "кожен знятий";
  return `${each} ${acc}`;
}

const SKILL_NOUN: Readonly<Record<string, string>> = {
  attack: "атака",
  spell: "закляття",
  enchantment: "зачарування",
  hex: "прокляття",
  signet: "печатка",
  shout: "вигук",
  stance: "стійка",
  preparation: "підготовка",
  glyph: "гліф",
  chant: "спів",
  echo: "відлуння",
  "weapon-spell": "закляття зброї",
  "nature-ritual": "ритуал природи",
  "binding-ritual": "ритуал зв'язування",
  ward: "оберіг",
  well: "криниця",
  "item-spell": "закляття предмета",
  trap: "пастка",
  "pet-attack": "атака вихованця",
  form: "форма",
  skill: "вміння",
  elite: "елітне вміння",
};

/** A skill type id as its Ukrainian noun; anything else passes as it came. */
function spaced(word: string): string {
  return SKILL_NOUN[word] ?? word.replaceAll("-", " ");
}

const PLURAL_ENDINGS: readonly (readonly [RegExp, string])[] = [
  [/елітне вміння$/, "елітні вміння"],
  [/атака вихованця$/, "атаки вихованця"],
  [/атака$/, "атаки"],
  [/підготовка$/, "підготовки"],
  [/печатка$/, "печатки"],
  [/вигук$/, "вигуки"],
  [/стійка$/, "стійки"],
  [/гліф$/, "гліфи"],
  [/спів$/, "співи"],
  [/ритуал природи$/, "ритуали природи"],
  [/ритуал зв'язування$/, "ритуали зв'язування"],
  [/оберіг$/, "обереги"],
  [/криниця$/, "криниці"],
  [/пастка$/, "пастки"],
  [/форма$/, "форми"],
  [/пункт$/, "пункти"],
  [/союзник$/, "союзники"],
  [/ворог$/, "вороги"],
];

/** A Ukrainian noun's nominative plural: the neuter "-ння"/"-ття" nouns keep their form. */
function pluralNoun(noun: string): string {
  for (const [ending, form] of PLURAL_ENDINGS) {
    if (ending.test(noun)) {
      return noun.replace(ending, form);
    }
  }
  return noun;
}

const NOUN_GENITIVE_PLURAL: readonly (readonly [RegExp, string])[] = [
  [wholeWord("^союзники"), "союзників"],
  [wholeWord("^вороги"), "ворогів"],
  [wholeWord("^мертві союзники"), "мертвих союзників"],
  [wholeWord("^збиті з ніг вороги"), "збитих з ніг ворогів"],
  [wholeWord("^духи"), "духів"],
  [wholeWord("^посіпаки"), "посіпак"],
  [wholeWord("^твої духи"), "твоїх духів"],
  [wholeWord("^твої посіпаки"), "твоїх посіпак"],
  [wholeWord("^його"), "його"],
];

/** A plural after "кількість": the genitive its head noun takes. */
function genitivePlural(text: string): string {
  for (const [head, form] of NOUN_GENITIVE_PLURAL) {
    if (head.test(text)) {
      return text.replace(head, form);
    }
  }
  return text;
}

/** A damage type as words: adjectives go before "шкода", "від …" phrases after it. */
const DAMAGE_WORD: Record<
  DamageKind,
  { readonly gen: string; readonly nom: string; readonly acc: string }
> = {
  slashing: { gen: "рубальної", nom: "рубальна", acc: "рубальну" },
  piercing: { gen: "колючої", nom: "колюча", acc: "колючу" },
  blunt: { gen: "дробильної", nom: "дробильна", acc: "дробильну" },
  fire: { gen: "від вогню", nom: "від вогню", acc: "від вогню" },
  cold: { gen: "від холоду", nom: "від холоду", acc: "від холоду" },
  lightning: { gen: "від блискавки", nom: "від блискавки", acc: "від блискавки" },
  earth: { gen: "від землі", nom: "від землі", acc: "від землі" },
  chaos: { gen: "від хаосу", nom: "від хаосу", acc: "від хаосу" },
  dark: { gen: "від темряви", nom: "від темряви", acc: "від темряви" },
  holy: { gen: "святої", nom: "свята", acc: "святу" },
  shadow: { gen: "від тіні", nom: "від тіні", acc: "від тіні" },
  typeless: { gen: "", nom: "", acc: "" },
};

/** "шкода" in a case, with its type word on the side Ukrainian puts it. */
function withDamageWord(word: string, noun: string): string {
  return word === "" ? noun : word.startsWith("від ") ? `${noun} ${word}` : `${word} ${noun}`;
}

function typeWord(type: DamageKind): string {
  return type === "typeless" ? "" : ` ${DAMAGE_WORD[type].gen}`;
}

/** Damage after a number, from a word said by `typeWord`: "шкоди від вогню". */
function damageOf(word: string): string {
  const said = word.trim();
  const named = said in DAMAGE_WORD ? DAMAGE_WORD[said as DamageKind].gen : said;
  return withDamageWord(named, "шкоди");
}

/** A skill description phrase in the genitive, as "використовує" and "ціллю" take. */
function skillGenitive(text: string): string {
  return text
    .replace("елітне", "елітного")
    .replace("адреналінове", "адреналінового")
    .replace(wholeWord("атака"), "атаки")
    .replace(wholeWord("печатка"), "печатки");
}

/** A skill phrase as the object of a verb: "атака" → "атаку", "печатка" → "печатку". */
function skillAcc(text: string): string {
  return text
    .replace(wholeWord("(атак|печатк|стійк|підготовк|пастк|форм|криниц)а", "g"), "$1у")
    .replace(wholeWord("елітна", "g"), "елітну");
}

/** Damage after a number, by id. */
function damageNoun(type: DamageKind): string {
  return damageOf(DAMAGE_WORD[type].gen);
}

/** Damage named as a whole: "шкода від вогню". */
function damageNom(type: DamageKind): string {
  return withDamageWord(DAMAGE_WORD[type].nom, "шкода");
}

/** Damage as the object of "завдає": "шкоди від вогню". */
function damageGen(type: DamageKind): string {
  return withDamageWord(DAMAGE_WORD[type].gen, "шкоди");
}

/** Damage named as a whole by id, the two broad kinds included, as an object: "фізичну шкоду". */
function damageNamed(type: DamageKind | "elemental" | "physical"): string {
  return type === "physical"
    ? "фізичну шкоду"
    : type === "elemental"
      ? "стихійну шкоду"
      : withDamageWord(DAMAGE_WORD[type].acc, "шкоду");
}

const NEEDED_WEAPON: Record<Weapon, string> = {
  axe: "сокиру",
  sword: "меч",
  hammer: "молот",
  daggers: "кинджали",
  scythe: "косу",
  spear: "спис",
  bow: "лук",
  melee: "зброю ближнього бою",
};

const WITH_WEAPON: Record<Weapon, string> = {
  axe: "сокирою",
  sword: "мечем",
  hammer: "молотом",
  daggers: "кинджалами",
  scythe: "косою",
  spear: "списом",
  bow: "луком",
  melee: "зброєю ближнього бою",
};

const WEAPON_WORD: Record<Weapon, string> = {
  axe: "сокирою",
  sword: "мечем",
  hammer: "молотом",
  daggers: "кинджалами",
  scythe: "косою",
  spear: "списом",
  bow: "луком",
  melee: "ближнього бою",
};

function wielding(weapon: Weapon | undefined): string {
  return weapon === undefined ? "" : `, коли тримаєш ${NEEDED_WEAPON[weapon]}`;
}

function weaponAttacks(weapon: Weapon | undefined): string {
  return weapon === undefined ? "атаки" : `атаки ${WEAPON_WORD[weapon]}`;
}

function attackSkills(weapon: Weapon | undefined): string {
  return weapon === undefined ? "вміння атаки" : `вміння атаки ${WEAPON_WORD[weapon]}`;
}

/** A chain role as the object of a verb (accusative). */
const CHAIN_ARTICLED: Record<ChainKind, string> = {
  lead: "початкову атаку",
  "off-hand": "атаку другою рукою",
  dual: "подвійну атаку",
};

/** A chain role after "після" (genitive). */
const CHAIN_AFTER: Record<ChainKind, string> = {
  lead: "початкової атаки",
  "off-hand": "атаки другою рукою",
  dual: "подвійної атаки",
};

const TYPE_TEXT: Words["typeText"] = {
  attack: "Атака.",
  spell: "Закляття.",
  enchantment: "Закляття зачарування.",
  hex: "Закляття прокляття.",
  signet: "Печатка.",
  shout: "Вигук.",
  stance: "Стійка.",
  preparation: "Підготовка.",
  glyph: "Гліф.",
  chant: "Спів.",
  echo: "Відлуння.",
  "weapon-spell": "Закляття зброї.",
  "nature-ritual": "Ритуал природи.",
  "binding-ritual": "Ритуал зв'язування.",
  ward: "Закляття оберегу.",
  well: "Закляття криниці.",
  "item-spell": "Закляття предмета.",
  trap: "Пастка.",
  "pet-attack": "Атака вихованця.",
  form: "Форма.",
  skill: "Вміння.",
};

/** The gender of each type's head noun: what "елітний" agrees with. */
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
  chant: "m",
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
  skill: "n",
};

const ADJECTIVE_ENDING = { m: "ий", f: "а", n: "е" } as const;

function typeName(type: SkillKind): string {
  return lowerFirst(TYPE_TEXT[type].replace(/\.$/, ""));
}

const TYPE_STEM: Record<SkillKind, string> = {
  attack: "атака",
  spell: "закляття",
  enchantment: "зачарування",
  hex: "прокляття",
  signet: "печатка",
  shout: "вигук",
  stance: "стійка",
  preparation: "підготовка",
  glyph: "гліф",
  chant: "спів",
  echo: "відлуння",
  "weapon-spell": "закляття зброї",
  "nature-ritual": "ритуал природи",
  "binding-ritual": "ритуал зв'язування",
  ward: "оберіг",
  well: "криниця",
  "item-spell": "закляття предмета",
  trap: "пастка",
  "pet-attack": "атака вихованця",
  form: "форма",
  skill: "вміння",
};

/** Words joined around a head noun: adjectives before it, what owns it after, in brackets. */
function compound(words: string): string {
  const parts = words
    .replace(/\bprimary\b/g, "основного атрибута")
    .replace(/\belemental\b/g, "стихій")
    .trim();
  const headed = /^(.*?)\s*(вміння|закляття|прокляття)$/u.exec(parts);
  if (headed === null) {
    return parts;
  }
  const owners = (headed[1] ?? "").trim();
  const head = headed[2] ?? "";
  const adjectives = owners.match(wholeWord("(елітне|адреналінове)", "g")) ?? [];
  const rest = owners.replace(wholeWord("(елітне|адреналінове)", "g"), "").trim();
  const before = adjectives.length === 0 ? head : `${adjectives.join(" ")} ${head}`;
  return rest === "" ? before : `${before} (${rest})`;
}

const VERB_TO_YOU: Readonly<Record<string, string>> = {
  є: "є",
  має: "маєш",
  може: "можеш",
  перебуває: "перебуваєш",
};

/** A 3rd-person singular verb as the 2nd: "втрачає" to "втрачаєш". */
function verbToYou(verb: string): string {
  const irregular = VERB_TO_YOU[verb];
  if (irregular !== undefined) {
    return irregular;
  }
  const reflexive = verb.endsWith("ся");
  const stem = reflexive ? verb.slice(0, -2) : verb;
  const said = stem.endsWith("ть")
    ? stem.replace(/ть$/, "ш")
    : /[єе]$/.test(stem)
      ? `${stem}ш`
      : stem;
  return reflexive ? `${said}ся` : said;
}

const VERB_TO_THEY: Readonly<Record<string, string>> = {
  є: "є",
  має: "мають",
  може: "можуть",
  стоїть: "стоять",
  лежить: "лежать",
  бачить: "бачать",
  гине: "гинуть",
};

/** A 3rd-person singular verb as the plural: "втрачає" to "втрачають". */
function verbToThey(verb: string): string {
  const irregular = VERB_TO_THEY[verb];
  if (irregular !== undefined) {
    return irregular;
  }
  if (verb.endsWith("ться")) {
    // "закінчується" → "закінчуються", "з'являється" → "з'являються".
    const stem = verb.slice(0, -4);
    return stem.endsWith("є") ? `${stem.slice(0, -1)}ються` : `${stem.replace(/и$/, "я")}ться`;
  }
  if (verb.endsWith("є")) {
    return `${verb.slice(0, -1)}ють`;
  }
  if (/[иії]ть$/.test(verb)) {
    return verb.replace(/[иії]ть$/, "ять");
  }
  if (verb.endsWith("е")) {
    return verb.replace(/е$/, "уть");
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

/** Participles said of "ціль" (feminine) as said of "ти": "зачарована" → "зачарований". */
const FEMININE_PARTICIPLE = wholeWord("([\\p{L}']+(?:ован|ан|ен|ят|ут|ит))а", "g");

/** "застосовує закляття" said to its holder: "застосовуєш закляття". */
function secondPerson(phrase: string): string {
  return changeFirstVerb(phrase, verbToYou)
    .replace(wholeWord("його", "g"), "твій")
    .replace(FEMININE_PARTICIPLE, "$1ий");
}

/** A `conditionText` with "ціль" made "ти", the verb following. */
function yourCondition(text: string): string {
  const match = /^Якщо ціль (.*)$/.exec(text);
  if (match === null) {
    return text;
  }
  const clause = match[1] ?? "";
  // An impersonal "-но/-то" form keeps its shape and takes "тебе": "Якщо тебе збито з ніг".
  return /^\S+[нт]о(?:\s|$)/u.test(clause)
    ? `Якщо тебе ${clause}`
    : `Якщо ти ${secondPerson(clause)}`;
}

const ACC_TO_GEN = new Map(Object.values(CATEGORY).map((forms) => [forms.acc, forms.gen] as const));
const GEN_TO_ACC = new Map(Object.values(CATEGORY).map((forms) => [forms.gen, forms.acc] as const));

/** Case swap for what a negated "має" governs: "має стійку" against "не має стійки". */
function swapObjectCase(text: string, table: ReadonlyMap<string, string>): string {
  return text.replace(
    /([\p{L}']+(?: зброї| вміння| оточення)?)$/u,
    (word) => table.get(word) ?? word,
  );
}

function negatedText(text: string): string {
  const no = /^Якщо (ціль |ти |)не (.*)$/.exec(text);
  if (no !== null) {
    const clause = no[2] ?? "";
    const said = /^(має|маєш) /.test(clause) ? swapObjectCase(clause, GEN_TO_ACC) : clause;
    return `Якщо ${no[1] ?? ""}${said}`;
  }
  const less = /^Якщо (ціль |ти |)(має|маєш) менше ніж (.*)$/.exec(text);
  if (less !== null) {
    return `Якщо ${less[1] ?? ""}${less[2] ?? ""} щонайменше ${less[3] ?? ""}`;
  }
  const plain = /^Якщо (ціль |ти |)(.*)$/.exec(text);
  if (plain !== null) {
    const clause = plain[2] ?? "";
    const said = /^(має|маєш) /.test(clause) ? swapObjectCase(clause, ACC_TO_GEN) : clause;
    return `Якщо ${plain[1] ?? ""}не ${said}`;
  }
  return `Крім випадку: ${lowerFirst(text)}`;
}

function share(fraction: number): string {
  return fraction === 0.5 ? "половина" : `${String(Math.round(fraction * 100))}%`;
}

/** `share`, then of what: "половину твого здоров'я", "25% твого здоров'я". */
function shareOfYourHealth(fraction: number): string {
  return `${fraction === 0.5 ? "половину" : share(fraction)} твого здоров'я`;
}

/** What is taken, the noun included: its case follows the amount. */
function damageTaken(multiplier: number): string {
  if (multiplier === 2) {
    return "подвійну шкоду";
  }
  if (multiplier === 0.5) {
    return "удвічі меншу шкоду";
  }
  return `${String(Math.round(multiplier * 100))}% шкоди`;
}

/** Each event as a verb phrase whose first word is the verb, said of "носій". */
const TRIGGER_WHEN: Words["triggerWhen"] = {
  "bearer-casts-spell": "застосовує закляття",
  "bearer-attacks": "атакує",
  "bearer-attack-begins": "атакує",
  "bearer-uses-skill": "використовує вміння",
  "bearer-applies-hex": "накладає прокляття",
  "bearer-hits": "влучає атакою",
  "bearer-fails-to-hit": "не влучає",
  "bearer-takes-physical-damage": "отримує фізичну шкоду",
  "bearer-takes-elemental-damage": "отримує стихійну шкоду",
  "bearer-takes-damage": "отримує шкоду",
  "bearer-takes-damage-from-foe": "отримує шкоду або втрачає здоров'я від ворога",
  "bearer-health-drops-below": "опускається нижче порогу здоров'я через шкоду",
  "bearer-fatal-damage-negated": "уникає смертельної шкоди",
  "bearer-hit-by-attack": "отримує влучання ворожої атаки",
  "bearer-targeted-by-foe": "стає ціллю ворожого закляття чи атаки",
  "bearer-healed-by-skill": "отримує зцілення від вміння",
  "bearer-blocks-melee": "блокує атаку ближнього бою",
  "bearer-blocks-projectile": "блокує дальню атаку",
  "bearer-blocks": "блокує",
  "bearer-interrupted": "зазнає переривання",
  "bearer-knocked-down": "опиняється збитим з ніг",
  "bearer-sacrifices-health": "жертвує здоров'ям",
  "bearer-knockdown-prevented": "уникає збиття з ніг",
  "bearer-gains-hex-or-enchantment": "отримує прокляття або зачарування",
  "bearer-gains-enchantment": "отримує зачарування",
  "bearer-loses-enchantment": "втрачає зачарування",
  "bearer-loses-condition": "втрачає стан",
  "bearer-creates-creature": "створює істоту",
  "bearer-gains-condition": "отримує новий стан",
  "bearer-chant-or-shout-ends": "втрачає спів або вигук",
  "bearer-energy-empty": "не має більше енергії",
  "bearer-energy-drops-empty": "доходить до 0 енергії",
  "source-targets-bearer": "стає ціллю твого вміння",
  "source-bearer-apart": "перебуває далеко від тебе",
  "bearer-dies": "гине",
  ends: "закінчується",
  "ends-early": "закінчується передчасно",
  expires: "спливає",
};

/** A radius table in Ukrainian: the radii are the game's, only the words change. */
function inUkrainian(
  table: ReadonlyMap<number, string>,
  ukrainian: Readonly<Record<string, string>>,
): ReadonlyMap<number, string> {
  return new Map([...table].map(([radius, english]) => [radius, ukrainian[english] ?? english]));
}

const AREA_TEXT = inUkrainian(EN_WORDS.areaText, {
  adjacent: "поруч",
  nearby: "поблизу",
  "in the area": "у зоні",
  "in earshot": "у межах чутності",
  "in compass range": "у межах компаса",
});

const AREA_AROUND_TARGET = inUkrainian(EN_WORDS.areaAroundTarget, {
  "adjacent to it": "поруч із ціллю",
  "nearby it": "поблизу цілі",
  "in the area around it": "у зоні навколо цілі",
  "in earshot of it": "у межах чутності цілі",
});

const AREA_AROUND_CREATED = inUkrainian(EN_WORDS.areaAroundCreated, {
  "adjacent to that creature": "поруч із цією істотою",
  "near that creature": "поблизу цієї істоти",
  "in earshot of that creature": "у межах чутності цієї істоти",
});

const AURA_WHO: Words["auraWho"] = {
  all: "Істоти, крім духів,",
  allies: "Союзники, крім духів,",
  foes: "Вороги, крім духів,",
};

const AREA_WHO: Words["areaWho"] = {
  enemies: "Вороги",
  allies: "Союзники",
  all: "Усі",
};

const SPLASH_SIDE: Words["splashSide"] = {
  foes: "вороги",
  "foe-creatures": "ворожі істоти",
  "foe-minions": "ворожі посіпаки",
  allies: "союзники",
  "non-spirit-allies": "союзники, крім духів,",
  party: "члени загону",
  "own-spirits": "твої духи",
  "own-minions": "твої інші посіпаки",
  "allied-minions": "союзні посіпаки",
};

const TARGET_TEXT: Words["targetText"] = {
  self: "Ти",
  "single-enemy": "Ворог",
  "single-ally": "Союзник",
  "single-other-ally": "Інший союзник",
  "single-any": "Будь-яка ціль",
  "single-dead-ally": "Мертвий союзник",
  "allied-spirit": "Союзний дух",
  "enemy-spirit": "Ворожий дух",
  "enemy-minion": "Посіпака ворога",
  "own-minion": "Один із твоїх посіпак",
  "allied-minion": "Союзний посіпака",
  "allied-summoned-creature": "Союзна викликана істота",
  "single-ally-not-spirit": "Союзник, що не є духом",
  companion: "Твій вихованець",
  "living-companion": "Твій живий вихованець",
};

const TARGETS_WORDS: Words["targetsWords"] = {
  ally: "союзника",
  "other-ally": "іншого союзника",
  foe: "ворога",
};

const YOUR_NEXT_SKILL = "коли наступного разу використаєш вміння";
const NEXT_SKILL = "коли наступного разу використає вміння";
const DROPPED = "Ефект після скидання";

function within(radius: number, radius2: string): string {
  return AREA_TEXT.get(radius) ?? `у радіусі ${radius2}`;
}

/** A profession before a noun, here after it in Ukrainian: nothing to add ahead. */
function owned(whose: string): string {
  return whose.trim() === "" ? "" : `${whose.trim()} `;
}

/** "наступного разу, коли блокуєш атаку ближнього бою" answered as "якщо це атака ближнього бою". */
function blockAnswer(text: string): string {
  return text.replace(
    /^наступного разу, коли (?:блокуєш|блокує) (.+)$/,
    (_, noun: string) => `якщо це ${noun.replace(/^атаку/, "атака")}`,
  );
}

/** "Сусідні вороги", or after a possessive "Твої духи поруч". */
function placed(adjective: string, after: string, who: string): string {
  return who.startsWith("твої") ? `${capitalize(who)} ${after}` : `${adjective} ${who}`;
}

const OTHER_SKILLS: Readonly<Record<string, string>> = { attack: "атаки", signet: "печатки" };
const COUNTED: Readonly<Record<string, string>> = {
  enchantment: "зачарування",
  hex: "прокляття",
  condition: "стан",
};
const counted = (text: string): string =>
  text.replace(/\b(enchantment|hex|condition)\b/g, (word) => COUNTED[word] ?? word);

const kindedArmor = (text: string): string =>
  text.replace(/^(\S+) (\w+) броні$/, (whole, amount: string, kind: string) =>
    kind in DAMAGE_WORD
      ? `${amount} броні проти ${damageOf(DAMAGE_WORD[kind as DamageKind].gen)}`
      : whole,
  );

const PLURAL_GENITIVE_WORDS: Readonly<Record<string, string>> = {
  вороги: "ворогів",
  союзники: "союзників",
  ворожі: "ворожих",
  союзні: "союзних",
  істоти: "істот",
  посіпаки: "посіпак",
  духи: "духів",
  твої: "твоїх",
  інші: "інших",
  члени: "членів",
  мертві: "мертвих",
};

/** A plural phrase after a number: "3 вороги" counted as "до 3 ворогів". */
function pluralGen(text: string): string {
  return text.replace(/[\p{L}']+/gu, (word) => PLURAL_GENITIVE_WORDS[word] ?? word);
}

/** A count as said: "all" is a word, not a number. */
function allWord(count: number | string): string {
  return count === "all" ? "усі" : String(count);
}

/** The gender a noun phrase's first word shows: "атака" f, "вміння" n, "снаряд" m. */
function genderOf(noun: string): Gender {
  const first = noun.trim().split(/\s+/)[0] ?? "";
  return /(?:ння|ття|ло|ще)$/u.test(first) ? "n" : /[ауюя]$/u.test(first) ? "f" : "m";
}

/** "наступна атака", "наступне закляття", "наступний гліф"; accusative with `acc`. */
function nextOf(noun: string, acc = false): string {
  const gender = genderOf(noun);
  const adjective =
    gender === "f" ? (acc ? "наступну" : "наступна") : gender === "n" ? "наступне" : "наступний";
  return `${adjective} ${noun}`;
}

/** "твоя наступна атака", "твоє наступне закляття", "твій наступний гліф". */
function yourNextOf(noun: string): string {
  const gender = genderOf(noun);
  const yours = gender === "f" ? "твоя" : gender === "n" ? "твоє" : "твій";
  return `${yours} ${nextOf(noun)}`;
}

export default {
  capitalize,
  lowerAll: lowerFirst,
  spaced,
  typeName,
  typeFirstWord: (type) => TYPE_STEM[type],
  blockAnswerWording: blockAnswer,
  loseWording: (text, fromSource, bearerIsFoe) =>
    text
      .replace(/^Ворожа ціль втрачає/, fromSource ? "втрачаєш" : bearerIsFoe ? "втрачає" : "втрать")
      .replace(wholeWord("яке має"), "яке маєш"),
  bearerWording: (text, bearerIsCaster) =>
    text
      .replace(/^Ціль отримує/, "отримує")
      .replace(/^Ціль втрачає/, bearerIsCaster ? "втрачаєш" : "втрачає"),
  ifItWording: (text) => text.replace(/^Якщо ціль/, "Якщо"),
  gainWording: (text) => {
    const amount = lowerFirst(text).replace(/^зцілює (?:на |за )?/, "");
    return amount.includes("здоров'я") ? amount : `${amount} здоров'я`;
  },
  loseTargetWording: (text) => lowerFirst(text).replace(/^ціль втрачає/, "втрачають"),
  stealsWording: (text) => lowerFirst(text).replace(/^краде /, "крадеш "),
  returnedWording: (text) => lowerFirst(text).replace(/^воскрешає ціль/, "повертаються до життя"),
  yourMinionsWording: (text) => text.replace(/^Твої інші посіпаки/, "Твої посіпаки"),
  onlyIfWording: (text) => {
    const match = /^Якщо ціль (.*)$/.exec(text);
    if (match === null) {
      return lowerFirst(text);
    }
    const clause = match[1] ?? "";
    // An impersonal "збито з ніг" takes "яких"; a verb turns plural after "які".
    return /^\S+[нт]о(?:\s|$)/u.test(clause)
      ? `яких ${clause}`
      : `які ${changeFirstVerb(clause, verbToThey)}`;
  },
  splashOnlyClause: (condition) => (condition === "" ? "" : `, ${condition}`),
  eachOfWording: (reached, condition) => (condition === "" ? reached : `${reached}, ${condition}`),
  requiresWording: (text) => text.replace(/^Якщо /, "Лише якщо "),
  requirementWording: (text) =>
    text.startsWith("Якщо ") ? `лише ${lowerFirst(text)}` : lowerFirst(text),
  requirementLine: (text) => lowerFirst(text).replace(/\.$/, ""),
  anyOfWording: (texts) => {
    const [first, ...rest] = texts;
    return [first ?? "Ніколи", ...rest.map((text) => text.replace(/^Якщо /, ""))].join(" або ");
  },
  allOfWording: (texts) => {
    const [first, ...rest] = texts;
    return [first ?? "Завжди", ...rest.map((text) => text.replace(/^Якщо /, ""))].join(" і ");
  },
  seconds,
  blockedAttacks: { all: "атаки", melee: "атаки ближнього бою", projectile: "снаряди" },
  blockedAttack: { all: "атаку", melee: "атаку ближнього бою", projectile: "снаряд" },
  damageTaken,
  triggerWhen: TRIGGER_WHEN,
  secondPerson,
  arrowsWhen: { "bearer-hits": "влучають", "bearer-fails-to-hit": "не влучають" },
  chantOrShoutEnds: "щоразу, коли на ньому закінчується спів або вигук",
  energyEmpty: "коли його енергія падає до 0",
  dropped: DROPPED,
  targetsWords: TARGETS_WORDS,
  nextSkill: NEXT_SKILL,
  yourNextSkill: YOUR_NEXT_SKILL,
  creates: "щоразу, коли створюєш істоту",
  areaAroundCreated: AREA_AROUND_CREATED,
  nextSkillKind: {
    "attack-skill": ["вміння атаки", "вміння атаки"],
    spell: ["закляття", "закляття"],
    hex: ["прокляття", "прокляття"],
    signet: ["печатка", "печатки"],
    "signet-at-foe": ["печатка, спрямована на ворога", "печатки, спрямовані на ворога"],
    "shout-or-chant": ["вигук або спів", "вигуки або співи"],
    any: ["вміння", "вміння"],
  },
  lowerFirst,
  aCategory,
  negatedText,
  yourCondition,
  typeWord,
  splashSide: SPLASH_SIDE,
  auraWho: AURA_WHO,
  groundAnchorText: {
    caster: "на твоєму місці",
    corpse: "на його місці",
    target: "на місці твоєї цілі",
  },
  share,
  categoryNoun,
  weaponText: {
    axe: "Атака сокирою",
    sword: "Атака мечем",
    hammer: "Атака молотом",
    daggers: "Атака кинджалами",
    scythe: "Атака косою",
    spear: "Атака списом",
    bow: "Атака луком",
    melee: "Атака ближнього бою",
  },
  chainRoleText: {
    lead: "Початкова атака.",
    "off-hand": "Атака другою рукою.",
    dual: "Подвійна атака.",
  },
  followsText: {
    lead: "Має йти після початкової атаки.",
    "off-hand": "Має йти після атаки другою рукою.",
    dual: "Має йти після подвійної атаки.",
  },
  neededWeapon: NEEDED_WEAPON,
  weaponWord: WEAPON_WORD,
  typeText: TYPE_TEXT,
  areaText: AREA_TEXT,
  areaAroundTarget: AREA_AROUND_TARGET,
  targetText: TARGET_TEXT,
  areaWho: AREA_WHO,
  s: () => " с",
  onTarget: () => "на цілі",
  composedLastsAtBase: (p) => (p.lasts === p.at ? p.base : `${seconds(p.lasts)} (${p.base})`),
  attributes: (p) => `атрибути: ${p.name}`,
  attributes2: () => "атрибути",
  attributePrimaryS: (p) => (p.scope === "primary" ? "основний атрибут" : "атрибути стихій"),
  setTo: (p) => `${p.scope}: встановлено ${p.rank}`,
  allAttributes: () => "усі атрибути",
  toAllAllAttributes: (p) => `${p.amount} до: ${p.value}`,
  renewedWheneverAChantOrShoutEnds: (p) =>
    `оновлюється, коли на ${p.selfOnly ? "тобі" : "ньому"} закінчується спів або вигук`,
  renewedWheneverYouCastItCastsA: (p) =>
    `оновлюється, коли ${p.selfOnly ? "застосовуєш закляття" : "застосовує закляття"}`,
  reappliedWheneverYouCastItCastsA: (p) =>
    `накладається знову, коли ${p.selfOnly ? "застосовуєш закляття на ворога" : "застосовує закляття на ворога"}`,
  renewedWheneverYouTakeItTakesElemental: (p) =>
    `оновлюється, коли ${p.selfOnly ? "отримуєш" : "отримує"} стихійну шкоду`,
  renewedWheneverAnEnchantmentOnYouIt: (p) =>
    `оновлюється, коли на ${p.selfOnly ? "тобі" : "ньому"} закінчується зачарування`,
  gainAdrenalineFasterSlower: (p) =>
    `отримує адреналін ${p.shown} ${p.faster > 0 ? "швидше" : "повільніше"}`,
  onTheBearerExpireFaster: (p) => `${p.what} на носієві спливають ${p.stat} швидше`,
  enchantmentsAndStances: () => "зачарування і стійки",
  enchantments: () => "зачарування",
  stances: () => "стійки",
  yourAttacksAgainstItHaveCriticalChance: (p) =>
    `твої атаки проти нього мають ${p.criticalChanceBonus}% шансу на критичний удар`,
  armorAgainstYourAttacksWhileItHas: (p) =>
    `${p.armorModifier} броні проти твоїх атак${p.onlyWhileNoOtherHex ? ", поки не має іншого прокляття" : ""}`,
  youTheBearer: (p) => (p.selfOnly ? "тобі" : "носієві"),
  endsIfYouEndsIfTheBearer: (p) =>
    p.selfOnly
      ? `закінчується, коли ${secondPerson(p.phrase)}`
      : `закінчується, коли носій ${p.phrase}`,
  healthDegeneration: (p) => `−${p.healthPips} дегенерації здоров'я`,
  healthRegeneration: (p) => `+${p.healthPips} регенерації здоров'я`,
  healthRegenerationForEachEnchantmentOnYou: (p) =>
    `+${p.pips} регенерації здоров'я за кожне зачарування на тобі (не більше ${p.max})`,
  energyDegeneration: (p) => `−${p.energyPips} дегенерації енергії`,
  energyRegeneration: (p) => `+${p.energyPips} регенерації енергії`,
  healthLostPerSkill: (p) => `−${p.amount} здоров'я за кожне використане вміння`,
  healthRegenerationForEachConditionOnYou: (p) =>
    `${p.healthPipsPerCondition} регенерації здоров'я за кожен стан на тобі`,
  health: () => "здоров'я",
  hex: () => "прокляття",
  energy: () => "енергії",
  condition: () => "стан",
  regenerationForEachOnYou: (p) => `${p.pips} регенерації ${p.what} за кожне ${p.each} на тобі`,
  armorWhileWielding: (p) => `${p.sign}${p.armorModifier} броні${wielding(p.weapon)}`,
  armorWhileNotMoving: (p) => `${p.armorWhileStill} броні, поки стоїш на місці`,
  healthPerSecondWhileMoving: (p) => `${p.healthPerSecondWhileMoving} здоров'я за секунду в русі`,
  healthPerSecond: (p) => `+${p.healthPerSecond} здоров'я за секунду`,
  healthPerSecondMoreInEarshotOf: (p) =>
    `ще +${p.healthPerSecondNearSpirit} здоров'я за секунду в межах чутності духа`,
  spellsCastInEarshotOfASpirit: (p) =>
    `закляття, застосовані в межах чутності духа, перезаряджаються на ${p.faster}% швидше`,
  chanceToDoubleStrikeWhileWielding: (p) =>
    `+${p.chance}% шансу на подвійний удар${wielding(p.weapon)}`,
  armorNotBelow: (p) => `−${p.amount} броні (не менше ${p.floor})`,
  movesAtSpeed: (p) => `рухається зі швидкістю ${p.speed}%`,
  movesAtSpeedWhileEnchanted: (p) => `рухається зі швидкістю ${p.speed}%, коли має зачарування`,
  speedBoostsHaveNoEffect: () => "прискорення не діють",
  cannotGainAdrenaline: () => "не може отримувати адреналін",
  whenThisEndsYouReturnToWhere: () => "коли це закінчується, ти повертаєшся туди, де це застосував",
  whenThisEndsYouShadowStepTo: (p) =>
    `коли це закінчується, ти тіньовим кроком переносишся до союзника, на якого це застосував, а всі твої вміння блокуються на ${sek(p.seconds)}`,
  ofAttacksMiss: (p) => `${p.attackMissChance}% атак промахуються`,
  maximumHealthAtMost: (p) => `−${p.fraction}% максимального здоров'я (не більше ${p.cap})`,
  maximumHealth: (p) => `+${p.maxHealthBonus} максимального здоров'я`,
  maximumHealthPerEnchantment: (p) =>
    `+${p.maxHealthBonusPerEnchantment} максимального здоров'я за кожне зачарування`,
  maximumEnergy: (p) => `+${p.maxEnergyBonus} максимальної енергії`,
  maximumHealthPerPointOfMaximumEnergy: (p) =>
    `+${p.per} максимального здоров'я за кожне очко максимальної енергії`,
  yourMinionsDealDamage: (p) => `твої посіпаки завдають ${p.minionDamageBonus} шкоди`,
  loseMaximumHealthEachTimeAMinion: (p) =>
    `втрачає ${p.minionHitHealthLossPercent}% максимального здоров'я щоразу, коли влучає один із твоїх посіпак`,
  conditionsYouWouldReceiveGoToYour: () =>
    "стани, які ти мав би отримати, переходять на твого найближчого посіпаку",
  healing: (p) => `${p.more ? "+" : "−"}${p.change} зцілення`,
  weaponDamage: (p) => `${p.change}% шкоди від зброї`,
  dealsDamage: (p) => `завдає ${p.more ? "+" : "−"}${p.change} шкоди`,
  noDeathPenalty: () => "без штрафу за смерть",
  whenTheBearerDiesSoDoesIts: () => "коли носій гине, гине і його заклинач",
  alliesYouResurrectReturnWithHealthAnd: (p) =>
    `воскрешені тобою союзники повертаються з +${p.health} здоров'я і +${p.energy} енергії`,
  youDieTheBearerDiesWhenIt: (p) =>
    p.selfOnly ? "ти гинеш, коли це закінчується" : "носій гине, коли це закінчується",
  leavesAnExploitedCorpse: () => "залишає використаний труп",
  takeFromPhysicalDamage: (p) => `отримує ${p.sign}${p.amount} від фізичної шкоди`,
  elementalDamageTakenIsDamage: (p) =>
    `отримувана стихійна шкода стає: ${damageNom(p.elementalDamageTakenAs)}`,
  physicalDamageTakenIsDamage: (p) =>
    `отримувана фізична шкода стає: ${damageNom(p.physicalDamageTakenAs)}`,
  physicalDamageDealtIsDamage: (p) =>
    `завдавана фізична шкода стає: ${damageNom(p.physicalDamageDealtAs)}`,
  elementalDamageDealtIsDamage: (p) =>
    `завдавана стихійна шкода стає: ${damageNom(p.elementalDamageDealtAs)}`,
  takeFromSpiritsAttacks: (p) => `отримує ${p.damageFromSpiritAttacks} від атак духів`,
  attacksAttacksDealDamage: (p) =>
    `${weaponAttacks(p.weapon)} завдають ${damageGen(p.attackDamageType)}`,
  attacksHaveArmorPenetration: (p) => `атаки мають ${p.attackArmorPenetration}% пробиття броні`,
  attacksAttacksDealLessMoreDamage: (p) =>
    `${weaponAttacks(p.weapon)} завдають на ${p.amount} ${p.delta < 0 ? "менше" : "більше"} шкоди`,
  and: () => " і ",
  immuneToAnd: (p) => `несприйнятливий до: ${p.names}`,
  setOnFire: () => "підпал",
  or: () => " або ",
  cannotBeOr: (p) => `не може зазнати: ${p.names}`,
  attacksFromAttacks: (p) =>
    `${p.adrenalineGain}${p.adrenalineGainFasterFrom === "attacks" ? " від атак" : ""}`,
  yourEliteEliteSkillSUse: (p) =>
    `твої ${p.skillType === "elite" ? "елітні вміння" : pluralNoun(spaced(p.skillType))} використовують атрибут ${p.name}`,
  uses: (p) => `${spaced(p.skillType)} використовує атрибут`,
  sUse: (p) => `${p.uses} ${pluralNoun(spaced(p.skillType))} використовують атрибут`,
  yourNext: (p) =>
    /^\d/.test(p.next) ? `твої наступні ${p.next} ${p.name}` : `${yourNextOf(p.next)} ${p.name}`,
  spellsTakeAsLongToCast: (p) => `застосування заклять триває в ${p.castTimeMultiplier}× довше`,
  skillsButAttacksTakeAsLongTo: (p) =>
    `активація вмінь, крім атак, триває в ${p.skillActivationMultiplier}× довше`,
  spellsAreInterruptedByAttacks: () => "атаки переривають закляття",
  slowerFaster: (p) => (p.attackDurationMultiplier > 1 ? "повільніше" : "швидше"),
  attacksWhileWielding: (p) => `атакує на ${p.change}% ${p.way}${wielding(p.weapon)}`,
  conditionsYouApplyLastLongerWhileWielding: (p) =>
    `стани, які ти накладаєш, тривають на ${p.longer}% довше${wielding(p.weapon)}`,
  enchantmentsYouMaintainCostTheUpkeep: (p) =>
    `підтримка твоїх зачарувань коштує в ${p.upkeepMultiplier}× більше`,
  spellsThatCauseOvercastCauseMoreAs: (p) =>
    `закляття, що спричиняють перевантаження, після завершення спричиняють на ${p.overcastSurcharge} більше`,
  arrowsMoveAsFast: (p) => `стріли летять у ${p.projectileSpeedMultiplier}× швидше`,
  cannotCastSpells: () => "не може застосовувати закляття",
  cannotAttack: () => "не може атакувати",
  cannotUseResurrectionSkills: () => "не може використовувати вміння воскресіння",
  cannotBeTheTargetOfEnemySpells: (p) =>
    p.whileCasting
      ? "не може бути ціллю ворожих заклять під час застосування"
      : "не може бути ціллю ворожих заклять",
  cannotBeTheTargetOfSpells: () => "не може бути ціллю заклять",
  hostileSpellsTargetingYouFail: () => "ворожі закляття, спрямовані на тебе, не спрацьовують",
  attacksAgainstYouMiss: () => "атаки проти тебе промахуються",
  strippedOfAllEnchantmentsAndCannotBe: () => "втрачає всі зачарування і не може бути зачарований",
  cannotBeTheTargetOfEnchantments: () => "не може бути ціллю зачарувань",
  cannotUseShoutsOrChants: () => "не може використовувати вигуки чи співи",
  cannotUseSignets: () => "не може використовувати печатки",
  cannotBlockItsCasterSAttacks: () => "не може блокувати атаки свого заклинача",
  cannotBeBlockedByBlindedFoes: () => "засліплені вороги не можуть це заблокувати",
  cannotBlock: () => "не може блокувати",
  renewedForSecondsIfMovingAsIt: (p) =>
    `оновлюється на ${sek(p.renewsWhileMoving)}, якщо в мить завершення носій рухається`,
  cannotBeKnockedDown: () => "не може бути збитий з ніг",
  cannotBeKnockedDownByAFoe: () => "ворог не може збити його з ніг",
  endsIfItPreventsAKnockdown: () => "закінчується, коли запобігає збиттю з ніг",
  youDoNotSufferExtraDamageFrom: () => "ти не отримуєш додаткової шкоди від критичних ударів",
  cannotLandCriticalHits: () => "не може завдавати критичних ударів",
  immuneToCriticalHits: () => "несприйнятливий до критичних ударів",
  spellsHaveDoubleTheDivineFavorBonus: (p) =>
    `закляття ${p.attribute} мають подвійний бонус Божественної ласки`,
  attackSkillAttackSkills: (p) =>
    p.once
      ? p.attackSkillsOnly === true
        ? "вміння атаки"
        : { all: "атаку", melee: "атаку ближнього бою", projectile: "снаряд" }[p.against]
      : p.attackSkillsOnly === true
        ? "вміння атаки"
        : { all: "атаки", melee: "атаки ближнього бою", projectile: "снаряди" }[p.against],
  whileBelowHealth: (p) => `, поки здоров'я нижче ${p.blockBelowHealth}%`,
  whileUnderOr: (p) => ` під дією: ${p.value}`,
  fromFoesUnderOr: (p) => ` від ворогів під дією: ${p.value}`,
  whileAttacking: (p) => (p.blockWhileAttacking ? " під час атаки" : ""),
  blocksTheNextChanceToBlock: (p) =>
    p.once
      ? `блокує ${nextOf(p.what, true)}${p.attacker}${p.below}${p.under}${p.attacking}`
      : `${p.chance}% шансу заблокувати: ${p.what}${p.attacker}${p.below}${p.under}${p.attacking}`,
  within: (p) => within(p.radius, p.radius2),
  alliesTo: (p) => `Союзники ${p.around} біля ${p.bearer}: ${p.status}`,
  whileWielding: (p) => wielding(p.weapon),
  whileHoldingAWeaponOtherThan: (p) => `, коли тримаєш зброю, іншу ніж ${NEEDED_WEAPON[p.not]}`,
  againstFoesThatAreNotMoving: (p) =>
    p.criticalChanceBonusVersus === undefined ? "" : " проти ворогів, які не рухаються",
  criticalChance: (p) => `${p.chance}% шансу на критичний удар${p.holding}${p.versus}`,
  gainEnergyPerCriticalHit: (p) => `отримує ${p.energyPerCritical} енергії за критичний удар`,
  wheneverYouSuccessfullyLandACriticalHit: (p) =>
    `коли завдаєш критичного удару, отримуєш ${p.healthPerCritical} здоров'я`,
  refreshesEveryTimeYouLandACritical: () => "оновлюється з кожним критичним ударом",
  theNextTimeYouLandACritical: (p) =>
    p.endsWhenFired
      ? "коли наступного разу завдаєш критичного удару"
      : "щоразу, коли завдаєш критичного удару",
  with: (p) => (p.weapon === undefined ? p.critical : `${p.critical} ${WITH_WEAPON[p.weapon]}`),
  removeStatusFromYourTarget: (p) =>
    p.kind === "remove-status"
      ? `${p.when}: ${lowerFirst(p.text)} з твоєї цілі`
      : `${p.when}: ${lowerFirst(p.text)}`,
  ifOneIsRemovedYouLoseEnergy: (p) =>
    `якщо одне з них знято, ти втрачаєш ${p.energyIfRemoved} енергії, інакше це закінчується`,
  endsAfterIncomingAttackS: (p) =>
    `закінчується після ${p.endsAfterAttacks} ${plural(p.endsAfterAttacks2, "вхідної атаки", "вхідних атак", "вхідних атак")}`,
  endsAfterYourNextAttackSHit: (p) =>
    p.endsAfterAttackCount2 === 1
      ? "закінчується після твоєї наступної атаки, що влучила, промахнулася чи була заблокована"
      : `закінчується після твоїх наступних ${p.endsAfterAttackCount} атак, що влучили, промахнулися чи були заблоковані`,
  noEffectWhileUnderOr: (p) => `не діє під дією: ${p.suppressedWhileUnder}`,
  yourNextAttackSCannotBeBlocked: (p) =>
    p.unblockableAttacks2 === 1
      ? "твою наступну атаку не можна заблокувати"
      : `твої наступні ${p.unblockableAttacks} атаки не можна заблокувати`,
  attacksCannotBeBlocked: (p) => `${weaponAttacks(p.weapon)} не можна заблокувати`,
  whileYouWieldAnAWeapon: (p) =>
    `коли тримаєш зброю, що завдає ${damageGen(p.weaponDamage)}, ${p.hit}`,
  forEachEnchantmentRemovedSCasterLoses: (p) =>
    `за кожне зняте зачарування (${p.name}) заклинач ${p.name2} втрачає ${p.percentOfMax}% свого максимального здоров'я`,
  with2: (p) => (p.weapon === undefined ? "" : ` ${WITH_WEAPON[p.weapon]}`),
  endsAfterHitS: (p) =>
    `закінчується після ${p.count} ${p.count2 === 1 ? "влучання" : "влучань"}${p.how}`,
  spellSpells: (p) =>
    p.one ? "закляття" : `${p.count} ${plural(p.count, "закляття", "закляття", "заклять")}`,
  yourNextCostsCostLessEnergy: (p) =>
    `${p.one ? "твоє наступне" : "твої наступні"} ${p.next} ${p.one ? "коштує" : "коштують"} на ${p.costReduction} енергії менше`,
  yourNextRechargesRechargeFaster: (p) =>
    `${p.one ? "твоє наступне" : "твої наступні"} ${p.next} ${p.one ? "перезаряджається" : "перезаряджаються"} на ${p.rechargeFaster}% швидше`,
  forYourNext: (p) =>
    p.next === "закляття"
      ? "для твого наступного закляття"
      : `для твоїх наступних ${p.next.replace(/закляття$/, "заклять")}`,
  theirProjectilesMoveAsFast: (p) => `їхні снаряди летять у ${p.projectileSpeedMultiplier}× швидше`,
  noOvercast: () => "без перевантаження",
  spreadsToAdjacentCombatants: () => "переходить на бійців поруч",
  nextAttackSkillDamage: (p) => `наступне вміння атаки: ${p.condition}: +${p.more} шкоди`,
  attacks: () => "атакує",
  makesAMeleeAttack: () => "виконує атаку ближнього бою",
  moves: () => "рухається",
  takesDamage: (p) => `отримує ${p.damageTakenMultiplier}`,
  takesDamageFromTheNextAttack: (p) =>
    `отримує від наступної атаки ${damageTaken(p.attackDamageTakenMultiplier)}`,
  damageTaken2: (p) => `−${p.damageReduction} отримуваної шкоди`,
  damageTakenPerRankOfAtMost: (p) =>
    `−${p.now} отримуваної шкоди (${p.perRank} за ранг ${p.attribute}, не більше ${p.max})`,
  damageTakenMoreEachHit: (p) =>
    `−${p.step} отримуваної шкоди, на ${p.step} більше з кожним влучанням`,
  theNextHitDealsLessDamage: (p) =>
    `наступне влучання завдає на ${p.nextDamageReduction} шкоди менше`,
  damageTakenWhileCastingS: (p) =>
    `−${p.amount} отримуваної шкоди під час застосування: ${pluralNoun(spaced(p.skillType))}`,
  lessDamage: (p) => `на ${p.value}% менше ${damageNoun(p.type)}`,
  lessDamageFromFoesWithAHex: (p) =>
    `на ${p.fraction}% менше шкоди від ворогів із прокляттям (${p.name})`,
  lessDamageFromFoesSufferingFrom: (p) =>
    `на ${p.fraction}% менше шкоди від ворогів під дією: ${p.name}`,
  damageTakenFromFoesWithLessHealth: (p) =>
    `−${p.damageReductionFromWeakerFoe} отримуваної шкоди від ворогів із меншим здоров'ям`,
  damageTakenFromFoesWithACondition: (p) =>
    `−${p.damageReductionFromConditionedFoe} отримуваної шкоди від ворогів зі станом`,
  lessDamageFromSpells: (p) => `на ${p.less}% менше шкоди від заклять`,
  damageOverInASecondIsHealed: (p) => `шкода понад ${p.cap} за секунду зцілюється`,
  physicalItsPhysicalDamageTheDamageIt: (p) =>
    p.from === "physical" ? "його фізичної шкоди" : "шкоди, яку він отримує від атак",
  whichTakesLessOfIt: (p) => `, який отримує її на ${p.reduction} менше`,
  goesToItsCaster: (p) => `${share(p.fraction)} ${p.hits} переходить на заклинача${p.less}`,
  theDamageYouTakeGoesToYour: (p) =>
    `${share(p.redirectsDamageToMinion)} отримуваної шкоди переходить на твого найближчого посіпаку`,
  damageFromASingleHitIsCapped: (p) =>
    `шкода від одного влучання обмежена ${p.maxDamageFractionPerHit}% максимального здоров'я`,
  eachHitItCapsCostsTheCaster: (p) =>
    `кожне так обмежене влучання коштує заклиначу ${p.casterEnergyPerReduction} енергії, і ефект закінчується, коли він не може заплатити`,
  damageFromASingleAttackIsCapped: (p) =>
    `шкода від однієї атаки обмежена ${p.attackDamageCapFraction}% максимального здоров'я`,
  lifeStolen: (p) => `−${p.lifeStealReduction} викраденого здоров'я`,
  yourHealthSacrificesAreLarger: (p) =>
    `твої пожертви здоров'я на ${p.sacrificeMultiplier}% більші`,
  knockdownsLastAtLeastS: (p) => `збиття з ніг триває щонайменше ${p.knockdownMinSeconds} с`,
  itsSpiritLosesHealthEachTime: (p) => `його дух щоразу втрачає ${p.sourceLosesHealth} здоров'я`,
  reappliedAsItWouldEndWhileYou: (p) =>
    `накладається знову в мить завершення, поки ${p.selfOnly ? "маєш" : "має"} ще одне прокляття`,
  chantsAndShoutsLastLongerOnIt: (p) => `співи і вигуки тривають на ньому на ${p.longer}% довше`,
  attacksDealLessMoreDamage: (p) =>
    `атаки завдають на ${p.attackDamageDelta} ${p.attackDamageDelta2 < 0 ? "менше" : "більше"} шкоди`,
  movesFaster: (p) => `рухається на ${p.moveSpeedMultiplier}% швидше`,
  healthRegenerationDegeneration: (p) =>
    `${p.healthPips} ${p.healthPips2 > 0 ? "регенерації" : "дегенерації"} здоров'я`,
  armor: (p) => `${p.armorModifier} броні`,
  attacksFaster: (p) => `атакує на ${p.value}% швидше`,
  aOr: (p) => categoryIds(p.categories),
  listComma: () => ", ",
  whileUnderOr2: (p) => `під дією: ${p.under}: ${p.gains}`,
  once: () => "один раз",
  times: (p) => `${p.stat} ${plural(p.stat, "раз", "рази", "разів")}`,
  endsAfterItTakesEffect: (p) => `закінчується, спрацювавши ${p.times}`,
  theNextHexFailsAndItsCaster: (p) =>
    `наступне прокляття не спрацьовує, а його заклинач отримує ${p.damage} шкоди`,
  theNextSpellItCastsAtFoe: (p) =>
    `наступне закляття, яке він застосує на ${p.on === "foe-targeted" ? "ворога" : "союзника"}, не спрацьовує: ${p.what}`,
  theNextTouchSkillsUsedAgainstYou: (p) =>
    `наступні ${p.failsFoeTouchSkills} вмінь дотику, використаних проти тебе, не спрацьовують`,
  foesWithinFoes: (p) =>
    p.area === undefined ? `Вороги в радіусі ${p.radius}` : `Вороги ${p.area}`,
  moreEachSecond: (p) => `, щосекунди на ${p.growth} більше`,
  eachSecondItAndTakeDamage: (p) =>
    `щосекунди ${p.hitsBearer ? "він і " : ""}${p.foes} отримують ${p.damage} ${damageOf(p.kind)}${p.more}`,
  second: () => "секунду",
  seconds2: (p) => `${p.every} ${plural(p.every, "секунду", "секунди", "секунд")}`,
  everySecondSeconds: (p) => `кожні ${p.value}: ${p.what}`,
  itsSpiritLosesHealthForEachOne: (p) =>
    `його дух втрачає ${p.amount} здоров'я за кожну поранену ціль`,
  itsSpiritLosesHealthForEachOne2: (p) =>
    `його дух втрачає ${p.amount} здоров'я за кожну зцілену ціль`,
  everyAttack: () => "кожної атаки",
  theNextAttack: () => "наступної атаки",
  theNextAttacks: (p) => `наступних ${p.times} атак`,
  typelessAsDamage: (p) => (p.type === "typeless" ? "" : ` як ${damageNom(p.type)}`),
  ofTheDamageOfThatHitIt: (p) =>
    `${p.share}% шкоди ${p.attacks}, що влучають у нього, повертається до нападника${p.kind}, до ${p.max}`,
  eachAttackItLandsHasAChance: (p) =>
    `кожне його влучання має ${p.chance}% шансу натомість завдати шкоди йому самому, до ${p.max}`,
  theNextDamageOrLifeStealHeals: (p) =>
    `наступна шкода чи викрадення здоров'я натомість зцілює на стільки ж, до ${p.reversesNextDamage}`,
  theNextDamageIsNegatedAndIts: (p) =>
    `наступна шкода скасовується, а її джерело отримує її натомість, до ${p.cap}`,
  meleeAttacksNeitherHitNorFailTo: (p) =>
    `атаки ближнього бою ні влучають, ні промахуються, а натомість завдають по ${p.damage} шкоди`,
  allDamageHealsForThatMuchInstead: (p) =>
    `уся шкода натомість зцілює на стільки ж, до ${p.cap} за влучання`,
  theNextDamageOrLifeStealThat: (p) =>
    `наступна шкода чи викрадення здоров'я, що ${p.selfOnly ? "вбили б тебе" : "вбили б його"}, скасовуються`,
  whenOneAllySIsSpentIt: () =>
    "коли воно вичерпується на одному союзнику, то закінчується на всіх інших",
  gainMoreStrikeStrikesOfAdrenalinePer: (p) =>
    `отримує за влучання на ${p.extraStrikesPerHit} ${plural(p.extraStrikesPerHit2, "удар", "удари", "ударів")} адреналіну більше`,
  skillsRechargeFaster: (p) => `вміння перезаряджаються на ${p.skillRechargeFaster}% швидше`,
  skillsCostMoreLessEnergy: (p) =>
    `вміння коштують на ${p.change}% ${p.change2 > 0 ? "більше" : "менше"} енергії`,
  spellsAndBindingRitualsRechargeFaster: (p) =>
    `закляття і ритуали зв'язування перезаряджаються на ${p.faster}% швидше`,
  spellsRechargeFaster: (p) => `закляття перезаряджаються на ${p.spellRechargeFaster}% швидше`,
  bindingRitualsRechargeFaster: (p) =>
    `ритуали зв'язування перезаряджаються на ${p.faster}% швидше`,
  enchantmentsRechargeFaster: (p) =>
    `зачарування (${p.name}) перезаряджаються на ${p.faster}% швидше`,
  hexTheTargetSYour: (p) => (p.category === "hex" ? "його" : "твої"),
  skillsHaveArmorPenetration: (p) => `вміння (${p.name}) мають ${p.pierce}% пробиття броні`,
  yourTheBearerSSkillsCannotBe: (p) =>
    `${p.selfOnly ? "твої вміння" : "вміння носія"} не можна перервати`,
  theNextTimeYouWouldBeInterrupted: () =>
    "наступного разу, коли тебе мали б перервати, цього не станеться",
  youCannotBeInterruptedEachTimeYou: (p) =>
    `тебе не можна перервати; щоразу, коли це мало б статися, ти втрачаєш ${p.amount} енергії, інакше це закінчується`,
  youCannotBeInterruptedEachTimeYou2: (p) =>
    `тебе не можна перервати; щоразу, коли це мало б статися, ти втрачаєш 1 зачарування (${p.profession}), інакше це закінчується`,
  conditionsOnExpireFaster: (p) => `стани на ${p.bearer} спливають ${p.faster} швидше`,
  hexesOnExpireFaster: (p) => `прокляття на ${p.bearer} спливають на ${p.faster}% швидше`,
  theNextHexOnLastsLonger: (p) =>
    `наступне прокляття ${p.of} на ${p.bearer} триває на ${p.longer} довше`,
  hexesCastOnTakeAsLongTo: (p) => `накладання проклять на ${p.bearer} триває в ${p.times}× довше`,
  otherAlliesSpellsOnTakeAsLong: (p) =>
    `застосування заклять інших союзників на ${p.bearer} триває в ${p.times}× довше`,
  yourSpellsOnTakeAsLongTo: (p) =>
    `застосування твоїх заклять на ${p.bearer} триває в ${p.times}× довше`,
  enchantmentsCastOnCostLessEnergyMinimum: (p) =>
    `зачарування на ${p.bearer} коштують на ${p.less} енергії менше, щонайменше 1`,
  hitsWithAnAttack: () => "влучає атакою",
  failsToHit: () => "не влучає",
  hitsWithAnAttackSkill: () => "влучає вмінням атаки",
  skillEffectEndsIfYouUseA: (p) =>
    p.selfOnly || p.category === "skill-effect"
      ? "закінчується, коли використовуєш вміння"
      : "закінчується, коли носій використовує вміння",
  endsIfYouUseAnAdrenalSkill: () => "закінчується, коли використовуєш адреналінове вміння",
  endsIfYouUseANonAdrenal: () => "закінчується, коли використовуєш неадреналінове вміння",
  endsIfYouUseANonSkill: (p) => `закінчується, коли використовуєш вміння, що не є: ${p.kind}`,
  endsIfYouUseAnAttackSkill: () => "закінчується, коли використовуєш вміння атаки",
  endsIfYouUseASkillOn: () => "закінчується, коли використовуєш на ньому вміння",
  endsIfYouUseASkillThat: (p) =>
    `закінчується, коли використовуєш вміння, що не є: ${p.NEXT_SKILL_KIND}`,
  hexHexedEnchanted: (p) => (p.category === "hex" ? "проклятий" : "зачарований"),
  becomesOr: (p) => `стає ${p.gained}`,
  theBearerIsDestroyedWhenItExpires: () => "носій знищується, коли це спливає",
  theMinionsYouItTookBecomeMasterless: (p) =>
    `посіпаки, яких ${p.selfOnly ? "ти перехопив" : "він перехопив"}, стають безгосподарними, коли це закінчується`,
  whenTheBearerDiesRisesWhereIt: (p) =>
    p.masterless === true
      ? `коли носій гине, на його місці постає безгосподарний ${p.stands}`
      : `коли він гине, на його місці постає ${p.stands}`,
  composedKindBoundWhenOn: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.on],
  endsIfItEndsIfYou: (p) =>
    p.onFoe ? `закінчується, коли ${p.when}` : `закінчується, коли ${secondPerson(p.when)}`,
  all: (p) => (p.once && p.against === "all" ? blockAnswer(p.text) : p.text),
  whileHoldingAnItem: (p) =>
    p.onlyWhileHoldingItem && !p.holdingSaid ? `${p.stats}, коли тримає предмет` : p.stats,
  composedIndexText: (p) => (p.index === 0 ? p.text : capitalize(p.text)),
  listSentence: () => ". ",
  physicalAttacks: (p) =>
    p.weapon !== undefined ? weaponAttacks(p.weapon) : p.physicalOnly ? "фізичні атаки" : "атаки",
  attackSkillsPhysicalAttacks: (p) => (p.attackSkillsOnly ? attackSkills(p.weapon) : p.value),
  foesYourHitGetFor: (p) =>
    `вороги, у яких влучають твої ${p.attacks}, отримують ${p.statusName} на ${p.durationSeconds}`,
  foesYourHitTake: (p) => `вороги, у яких влучають твої ${p.attacks}, отримують ${p.riderDamage}`,
  foesYourHitLose: (p) =>
    `вороги, у яких влучають твої ${p.attacks}, втрачають ${p.count} ${categoryNoun(p.count2, p.category)}`,
  andSoDoFoesAdjacentToThem: (p) => `${p.pop}, а також вороги поруч із ними`,
  stealUpToHealth: (p) => `${p.attacks} викрадають до ${p.amount} здоров'я`,
  yourPetSAttacksHealYouFor: (p) => `атаки твого вихованця зцілюють тебе на ${p.amount}`,
  yourInterruptFoesTheyHit: (p) => `твої ${p.attacks} переривають ворогів, у яких влучають`,
  your: (p) => `твої ${p.attacks}: ${p.text}`,
  attackSkillsPhysicalAttacks2: (p) =>
    p.attackSkillsOnly
      ? attackSkills(p.weapon)
      : p.weapon === undefined
        ? "фізичні атаки"
        : weaponAttacks(p.weapon),
  foesThatBlockYourGetFor: (p) =>
    `вороги, що блокують твої ${p.attacks}, отримують ${p.statusName} на ${p.durationSeconds}`,
  foesThatBlockYour: (p) => `вороги, що блокують твої ${p.attacks}: ${lowerFirst(p.text)}`,
  damage: (p) => `${p.amount} ${damageNoun(p.type)}`,
  physical: () => "фізичної",
  elemental: () => "стихійної",
  armor2: () => "броні",
  listSpace: () => " ",
  listColon: () => ": ",
  fullStop: () => ".",
  againstProjectileAttacks: (p) =>
    p.projectile ? `${kindedArmor(p.text)} проти дальніх атак` : kindedArmor(p.text),
  thatAllyIsHealedFor: (p) => `цей союзник зцілюється на ${p.amount}`,
  youLoseItsCasterLoses: (p) => (p.bearerIsCaster ? "втрачаєш" : "його заклинач втрачає"),
  energy2: (p) => `${p.who} ${p.amount} енергії`,
  orSpell: (p) => `закляття ${p.value}`,
  wheneverYouCastItCastsAnA: (p) =>
    `щоразу, коли ${p.bearerIsCaster ? "застосовуєш" : "застосовує"} ${compound(p.spell)} на союзника, ${p.value}`,
  composedKindBoundWhenEvent: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.event],
  youOrItOr: (p) => (p.bearerIsCaster ? p.phrases : p.phrases2),
  whenItOrOrAtOnce: (p) => (p.length === 0 ? p.death : `коли ${p.others}, або одразу ${p.death}`),
  whenItOr: (p) => `коли ${p.on}`,
  composedBearerIsCaster: (p) => (p.bearerIsCaster ? YOUR_NEXT_SKILL : NEXT_SKILL),
  theNextTime: (p) => `наступного разу, коли ${p.doer}`,
  composedEventWhenOf: (p) =>
    p.event === "bearer-hits"
      ? "влучають"
      : p.event === "bearer-fails-to-hit"
        ? "не влучають"
        : p.whenOf,
  wheneverYourArrowsOr: (p) => `щоразу, коли твої стріли ${p.on}`,
  wheneverOnACreatureWithLessHealth: (p) =>
    `щоразу, коли ${p.doer}${p.victimHasLessHealth === undefined ? "" : " в істоту з меншим здоров'ям"}`,
  and2: () => " і ",
  andAnd: (p) => (p.when === undefined ? p.each : `${p.when}: ${p.each}`),
  youItAnd: (p) => `${p.when}: ${p.bearerIsCaster ? "ти" : "він"} і ${p.answer}`,
  youAndAllPartyMembersAreHealed: (p) =>
    `${DROPPED}: ти і всі члени загону зцілюєтеся на ${p.healed}`,
  composedWhat: (p) => `${DROPPED}: ${p.what}`,
  meleeHitsWithAMeleeAttackHits: (p) =>
    p.weapon === "melee" ? "влучає атакою ближнього бою" : `влучає ${WITH_WEAPON[p.weapon]}`,
  meleeIsHitByAFoeS: (p) =>
    p.weapon === "melee"
      ? "отримує влучання ворожої атаки ближнього бою"
      : `отримує влучання ворожої атаки ${WITH_WEAPON[p.weapon]}`,
  with3: (p) => `${TRIGGER_WHEN[p.event]} ${WITH_WEAPON[p.weapon]}`,
  youGainEnergy: (p) => `ти отримуєш ${p.amount} енергії`,
  allYourSkillsAreRecharged: () => "усі твої вміння перезаряджаються",
  yourPartyIsHealedFor: (p) => `твій загін зцілюється на ${p.amount}`,
  takeDamage: (p) => `${lowerFirst(p.upTo)} отримують ${p.amount} ${damageNoun(p.type)}`,
  areHealedFor: (p) => `${lowerFirst(p.upTo)} зцілюються на ${p.amount}`,
  composedUpToText: (p) => `${lowerFirst(p.upTo)}: ${lowerFirst(p.text)}`,
  ifTargetFoeDiesWhileHexedWith: (p) =>
    p.bearerIsFoe
      ? "якщо ворожа ціль гине під дією цього прокляття"
      : "якщо союзник гине під дією цього зачарування",
  and3: (p) => `${p.who}, ${p.flatMap}`,
  hasASpellInterrupted: () => "зазнає переривання закляття",
  isStruckForDamageWhileUsingA: (p) =>
    `отримує влучання на ${damageNamed(p.damageType)} під час використання вміння`,
  takesDamageFromAFoe: (p) => `отримує ${damageNamed(p.damageType)} від ворога`,
  takesMoreThanDamageFromAFoe: (p) => `отримує від ворога понад ${p.minDamage} шкоди`,
  hasItsHealthDroppedBelowByDamage: (p) =>
    `опускається нижче ${p.healthBelow}% здоров'я через шкоду`,
  isMoreThanFromYou: (p) => `перебуває далі ніж ${p.apartBeyond} від тебе`,
  hitsWithAAttack: (p) => `влучає, виконуючи ${CHAIN_ARTICLED[p.chainRole]}`,
  isHitByAnAttackAAttack: (p) =>
    `отримує влучання ${p.role === undefined ? "атаки" : CHAIN_AFTER[p.role]} свого заклинача`,
  blocksAAttack: (p) =>
    `блокує ${p.blocked === "melee" ? "атаку ближнього бою" : p.blocked === "projectile" ? "дальню атаку" : p.blocked}`,
  losesAEnchantment: (p) => `втрачає зачарування (${p.name})`,
  hex2: (p) => compound(`${p.scopeAdjective} прокляття`),
  appliesAnAToAFoe: (p) => `накладає на ворога ${compound(p.words)}`,
  spell: (p) => (p.type === undefined ? "закляття" : typeName(p.type)),
  onAllyAnAllyAFoe: (p) => ` на ${p.targets === "ally" ? "союзника" : "ворога"}`,
  castsAnA: (p) => `застосовує ${skillAcc(compound(p.words))}${p.on}`.trim(),
  non: (p) => `не-${TYPE_STEM[p.notType]}`,
  elite: () => "елітне",
  adrenal: () => "адреналінове",
  skill: () => "вміння",
  isTargetedByYour: (p) => `стає ціллю твого ${skillGenitive(compound(p.words))}`,
  on: (p) => (p.targets === undefined ? "" : ` на ${TARGETS_WORDS[p.targets]}`),
  usesAnA: (p) => `використовує ${skillAcc(compound(p.words))}${p.on}`.trim(),
  health2: (p) => `${p.amount} здоров'я`,
  energy3: (p) => `${p.amount} енергії`,
  takeDamage2: (p) => `отримують ${p.amount} ${damageNoun(p.type)}`,
  loseAllAllS: (p) =>
    `втрачають ${p.value} ${p.count === 1 ? CATEGORY[p.category].acc : CATEGORY[p.category].few}`,
  all2: (p) => `усі ${p.side}`,
  upTo: (p) => `до ${p.maxTargets} ${pluralGen(p.side)}`,
  withinOfThatCreature: (p) =>
    AREA_AROUND_CREATED.get(p.radius) ?? `у радіусі ${p.radius2} від цієї істоти`,
  gain: (p) => `отримують ${p.answer}`,
  youGain: (p) => `${p.when}: ${p.gains ? `отримуєш ${p.answers}` : p.answers}`,
  onIt: () => "на ньому",
  damageOnIt: (p) => `${p.value}${p.amount} ${damageNoun(p.type)} ${p.perCount}`,
  composedWhenWhat: (p) => `${p.when}: ${p.what}`,
  itsAdjacentAllies: () => "його союзники поруч",
  itsAlliesWithin: (p) => `його союзники ${p.area ?? `у радіусі ${p.radius}`}`,
  itsAdjacentAlliesItsAlliesWithin: (p) =>
    !p.bearerIsFoe ? `${lowerFirst(p.foesWithin)}${p.only}` : p.value,
  bearerBlocksMeleeMeleeProjectile: (p) =>
    p.on === "bearer-blocks-melee" ? "ближнього бою" : "здалеку",
  whenYouBlockYouAndAlliesAre: (p) =>
    `коли блокуєш, ти і союзники ${p.area} зцілюєтеся на ${p.amount}`,
  eachBlockCostsYouEnergyOrThis: (p) =>
    `кожен блок коштує тобі ${p.amount} енергії, інакше це закінчується`,
  youGainEnergyForEachSuccessfulAttack: (p) =>
    `отримуєш ${p.amount} енергії за кожну успішно заблоковану атаку ${p.kind}`,
  wheneverYouBlockAAttackThisWay: (p) =>
    `щоразу, коли так блокуєш атаку ${p.kind}, нападник отримує ${p.amount} ${damageNoun(p.type)}`,
  withinOfYouFoes: (p) => `Вороги ${AREA_TEXT.get(p.radius) ?? `у радіусі ${p.radius2} від тебе`}`,
  ifYouBlockAAttackSufferFrom: (p) =>
    `коли блокуєш атаку ${p.kind}, ${p.foes} отримують ${p.statusName} на ${sek(p.resolveMagnitudeAtRanks)}`,
  ifYouBlockAAttack: (p) => `коли блокуєш атаку ${p.kind}, ${p.foes}: ${lowerFirst(p.text)}`,
  stealsHealthFromThatFoe: (p) => `викрадає в цього ворога ${p.amount} здоров'я`,
  loses: (p) => `втрачає ${p.count} ${categoryNoun(p.count2, p.category)}`,
  itTakesDamage: (p) => `отримує ${p.amount} ${damageNoun(p.type)}`,
  takeDamage3: (p) => `${p.splashed} отримують ${p.amount} ${damageNoun(p.type)}`,
  thatAttackIsInterruptedAndAnd: (p) => `${p.when}, цю атаку перервано і ${p.hurt}`,
  itIsInterruptedAndYouLoseEnergy: (p) =>
    `${p.when}, його перервано, і ти втрачаєш ${p.amount} енергії, інакше це закінчується`,
  ofThatSkillSBaseEnergyCost: (p) => `${p.share} базової вартості енергії цього вміння`,
  energy4: (p) => `${p.amount} енергії`,
  youAreHealedAreHealedIsHealed: (p) =>
    p.bearerIsCaster && p.length === 0
      ? "ти зцілюєшся"
      : p.bearerIsCaster
        ? "зцілюються"
        : "зцілюється",
  forOfThatSkillSEnergyCost: (p) => `${p.healed} на ${p.share} вартості енергії цього вміння`,
  forWord: (p) => `${p.healed} на ${p.amount}`,
  plus: () => " плюс ",
  youGainGainsPlus: (p) => `${p.bearerIsCaster ? "отримуєш" : "отримує"} ${p.gains}`,
  theNearestOf: (p) => `найближчий із: ${p.splashed}`,
  upTo2: (p) => `до ${p.maxTargets} ${pluralGen(p.splashed)}`,
  itAndLoseEnergy: (p) => `він і ${p.others} втрачають ${p.amount} енергії`,
  bearerFoesFoesOtherFoes: (p) => (p.to === "bearer-foes" ? "вороги" : "інші вороги"),
  inTheAreaSufferItToo: (p) => `${p.who} у зоні також цього зазнають`,
  ifASpellItThatSkill: (p) => (p.spellsOnly ? "якщо це закляття, це закляття" : "це вміння"),
  takesThisSkillSSlotForSeconds: (p) => `${p.which} займає місце цього вміння на ${sek(p.seconds)}`,
  youEnterTheSameStance: () => "ти переходиш у ту саму стійку",
  youLoseEnergyOrThisEnds: (p) => `ти втрачаєш ${p.amount} енергії, інакше це закінчується`,
  thatAttackIsInterrupted: (p) => `${p.when}, цю атаку перервано`,
  takes: (p) => `отримує ${p.dealt} ${p.when}`,
  bearerFatalDamageNegatedAnd: (p) => (p.on === "bearer-fatal-damage-negated" ? "і" : `${p.when},`),
  theFoeWhoDealtItTakesDamage: (p) =>
    `${p.then} ворог, який її завдав, отримує ${p.amount} ${damageNoun(p.type)}`,
  thatAttackerIsHealedFor: (p) => `${p.when}, цей нападник зцілюється на ${p.amount}`,
  bearerGainsEnchantmentEnchantmentHexOrEnchantment: (p) =>
    p.on === "bearer-gains-enchantment" ? "зачарування" : "прокляття або зачарування",
  theCasterOfThatTakesDamage: (p) =>
    `${p.when}, заклинач цього (${p.gained}) отримує ${p.amount} ${damageNoun(p.type)}`,
  theHealerTakesDamage: (p) => `${p.when}, цілитель отримує ${p.amount} ${damageNoun(p.type)}`,
  ofThatTarget: (p) => `${lowerFirst(p.upTo)} цієї цілі ${p.what}${p.paid}`,
  healsItsCasterFor: (p) => `зцілює свого заклинача на ${p.amount}, ${p.when}`,
  itsCasterGainsEnergy: (p) => `його заклинач отримує ${p.amount} енергії, ${p.when}`,
  theNextSkillYouUseItUses: (p) =>
    `наступне вміння, яке ${p.bearerIsCaster ? "ти використаєш" : "він використає"}, перезаряджається на ${sek(p.seconds)} довше`,
  itsCasterStealsHealth: (p) => `його заклинач викрадає ${p.amount} здоров'я, ${p.when}`,
  theNearestOfTakes: (p) => `найближчий із: ${p.allies} отримує`,
  take: (p) => `${p.allies} отримують`,
  upToTake: (p) => `до ${p.maxTargets} ${pluralGen(p.allies)} отримують`,
  composedAlliesText: (p) => `${p.allies}: ${lowerFirst(p.text)}`,
  onAFoe: (p) => `${p.when} на ворога`,
  adjacentToYou: () => "поруч із тобою",
  withinAroundYou: (p) => `${p.area ?? `у радіусі ${p.radius}`} навколо тебе`,
  otherAdjacentToYouWithinAroundYou: (p) =>
    `${p.includesCentre === true ? "" : "інші "}${SPLASH_SIDE[p.hits]} ${p.value}`,
  takeDamage4: (p) => `${p.yours}, ${p.reached} отримують ${p.amount} ${damageNoun(p.type)}`,
  composedYoursReachedText: (p) => `${p.yours}, ${p.reached}: ${lowerFirst(p.text)}`,
  composedBearerIsCasterSaid: (p) =>
    p.bearerIsCaster ? yourCondition(p.said) : p.said.replace(/^Якщо ціль/, "Якщо"),
  composedWhenConditionText: (p) => `${p.when}, ${p.condition}: ${lowerFirst(p.text)}`,
  bearer: (p) => lowerFirst(p.target === "bearer" ? p.bearer : p.text),
  nextAttackSkill: (p) => `наступне вміння атаки: ${p.statusName} ${p.durationSeconds}`,
  nextAttackSkill2: (p) => `наступне вміння атаки: ${p.text}`,
  skillTargetAroundItsTarget: (p) => (p.at === "skill-target" ? " (навколо його цілі)" : ""),
  withYourNext: (p) => `${yourNextOf(p.next)}${p.around}: ${lowerFirst(p.text)}`,
  costsCostEnergy: (p) => `${p.one ? "коштує" : "коштують"} ${p.energyBase} енергії`,
  costsCostLessEnergy: (p) =>
    `${p.one ? "коштує" : "коштують"} на ${p.energyPercentOff} енергії менше`,
  costsCostLessEnergyMinimum: (p) =>
    `${p.one ? "коштує" : "коштують"} на ${p.energyDiscount} енергії менше (щонайменше ${p.energyFloor})`,
  costsCostMoreEnergy: (p) =>
    `${p.one ? "коштує" : "коштують"} на ${p.energySurcharge} енергії більше`,
  castsCastInstantly: (p) => `${p.one ? "застосовується" : "застосовуються"} миттєво`,
  castsCastFaster: (p) =>
    `${p.one ? "застосовується" : "застосовуються"} ${p.activationMultiplier} швидше`,
  takesTakeAsLongToCast: (p) =>
    `${p.one ? "застосовується" : "застосовуються"} в ${p.activationMultiplier}× довше`,
  castsCastFaster2: (p) =>
    `${p.one ? "застосовується" : "застосовуються"} на ${p.activationSecondsLess} швидше`,
  rechargesRechargeFaster: (p) =>
    `${p.one ? "перезаряджається" : "перезаряджаються"} ${p.rechargeFaster} швидше`,
  rechargesRechargeSlower: (p) =>
    `${p.one ? "перезаряджається" : "перезаряджаються"} ${p.rechargeSlower} повільніше`,
  lastsLastLongerShorter: (p) =>
    `${p.one ? "триває" : "тривають"} ${p.durationMultiplier} ${p.durationMultiplier2 > 1 ? "довше" : "коротше"}`,
  healsHealLessMoreNotTheDivine: (p) =>
    `${p.one ? "зцілює" : "зцілюють"} на ${p.value} ${p.healMultiplier < 1 ? "менше" : "більше"}${p.sparesDivineFavor ? ", без бонусу Божественної ласки" : ""}`,
  isAreNotEasilyInterrupted: (p) => `${p.one ? "його" : "їх"} нелегко перервати`,
  overcastYouBy: (p) => `спричиняють тобі ${p.overcastPerUse} перевантаження`,
  andAttack: (p) =>
    `атаки ${p.chainRoles
      .replace(/\boff-hand\b/g, "другою рукою")
      .replace(/\bdual\b/g, "подвійні")
      .replace(/\blead\b/g, "початкові")}`,
  attackSkillSkill: (p) =>
    p.weapon !== undefined
      ? `вміння атаки ${WEAPON_WORD[p.weapon]}`
      : p.type === undefined
        ? "вміння"
        : spaced(p.type),
  hexHexesS: (p) => (p.one ? p.kind : pluralNoun(p.kind)),
  thatTargetsAFoeThatTargetA: () => "проти ворога",
  thatTargetsYouThatTargetYou: () => "на тебе",
  halfRanged: () => "з половинною дальністю",
  notFlashEnchantments: (p) => (p.notFlash ? " (без миттєвих зачарувань)" : ""),
  whileHoldingAnItem2: (p) => (p.whileHoldingItem ? "коли тримаєш предмет, " : ""),
  nextNext: (p) =>
    p.one ? `${p.whose === "твої" ? "твоє" : "його"} наступне` : `${p.whose} наступні ${p.uses}`,
  cannotBeInterrupted: () => "не можна перервати",
  cannotBeBlocked: () => "не можна заблокувати",
  costsLessEnergy: (p) => `коштує на ${p.energyDiscount} енергії менше`,
  castsInstantly: () => "застосовується миттєво",
  rechargesInstantly: () => "перезаряджається миттєво",
  s2: (p) => `${p.value} с`,
  takesSLongerToRecharge: (p) => `перезаряджається на ${p.extraRechargeSeconds} довше`,
  yourNextAnd: (p) => `${yourNextOf(p.NEXT_SKILL_KIND)} ${p.does}`,
  youLoseAllEnergyAsItIs: () => "ти втрачаєш усю енергію під час застосування",
  youGainOfItsEnergyCost: (p) => `отримуєш ${p.energyGainOfCost} його вартості енергії`,
  itRechargesFaster: (p) => `перезаряджається на ${p.fraction}% швидше`,
  rechargesInstantly2: (p) => `${p.name} перезаряджається миттєво`,
  forYourNextSkill: () => "для твого наступного вміння",
  ifItIsAAnd: (p) => `якщо це ${p.kind}, ${p.does}`,
  suffer: (p) => `зазнають: ${p.sufferedWhat}`,
  forWord2: (p) => `${p.statusName} на ${p.durationSeconds} (${p.status})`,
  a: (p) => `${CATEGORY[p.category].acc} (${compound(p.owners)})`,
  ifItInterruptsASkill: () => "Якщо перериває вміння",
  ifThatActionWasASpell: () => "Якщо цією дією було закляття",
  ifThatActionWasAnAttack: () => "Якщо цією дією була атака",
  ifItKillsTheTarget: () => "Якщо вбиває ціль",
  ifItResurrects: () => "Якщо воскрешає",
  ifASpiritDiedInThisWay: () => "Якщо так загинув дух",
  ifWasRemoved: (p) => `Якщо знято ${CATEGORY[p.category].acc}`,
  ifItRemoves: (p) => `Якщо знімає ${aCategory(p.category)}`,
  ifTargetIsBelowHealth: (p) => `Якщо ціль має менше ніж ${p.fraction}% здоров'я`,
  ifTargetIsAboveHealth: (p) => `Якщо ціль має більше ніж ${p.fraction}% здоров'я`,
  ifYouHaveLessThanHealth: (p) => `Якщо маєш менше ніж ${p.fraction}% здоров'я`,
  ifYouHaveLessHealthThanYour: () => "Якщо маєш менше здоров'я, ніж твій вихованець",
  ifYourPetHasLessHealthThan: () => "Якщо твій вихованець має менше здоров'я, ніж ти",
  ifItFollowsOffHandAnOff: (p) => `Якщо йде після ${CHAIN_AFTER[p.role]}`,
  ifTargetHas: (p) => `Якщо ціль має ${p.filteredCategory}`,
  ifTargetHasOr: (p) => `Якщо ціль має ${p.categories}`,
  ifYouHave: (p) => `Якщо маєш ${aCategory(p.category)}`,
  ifYouHaveA: (p) => `Якщо маєш ${CATEGORY[p.category].acc} (${p.name})`,
  other: (p) => (p.excluding === undefined ? "" : "інше "),
  ifYouHaveNo: (p) => `Якщо не маєш ${noOther(p.category, p.other, CATEGORY[p.category].gen)}`,
  ifYouHaveNo2: (p) =>
    `Якщо не маєш ${noOther(p.category, p.other, `${CATEGORY[p.category].gen} (${p.name})`)}`,
  ifTargetIsCastingASpellOr: (p) =>
    p.orChant === true ? "Якщо ціль застосовує закляття або спів" : "Якщо ціль застосовує закляття",
  ifTargetIsUsingASkill: () => "Якщо ціль використовує вміння",
  ifTargetHasNoOtherHex: (p) => `Якщо ціль не має іншого прокляття (${p.name})`,
  ifTargetIsNotAdjacentToAny: () => "Якщо ціль не стоїть поруч із жодним союзником",
  ifTargetIsNotNearAnyAllies: () => "Якщо ціль не має союзників поблизу",
  ifTargetHasNoAlliesWithin: (p) => `Якщо ціль не має союзників у радіусі ${p.radius}`,
  ifTargetIsNearAnyOfYour: () => "Якщо ціль перебуває поблизу когось із твоїх союзників",
  ifAnyOfYourAlliesIsWithin: (p) =>
    `Якщо хтось із твоїх союзників перебуває в радіусі ${p.radius} від цілі`,
  ifTargetIsWithinEarshot: () => "Якщо ціль перебуває в межах чутності",
  ifTargetIsWithinOfYou: (p) => `Якщо ціль перебуває в радіусі ${p.radius} від тебе`,
  ifTargetIsNotMoving: () => "Якщо ціль не рухається",
  ifTargetIsKnockedDown: () => "Якщо ціль збито з ніг",
  ifTargetIsMoving: () => "Якщо ціль рухається",
  ifTargetIsAFoe: () => "Якщо ціль є ворогом",
  ifTargetIsMovingFasterThanNormal: () => "Якщо ціль рухається швидше, ніж зазвичай",
  ifAnyFoeIsKnockedDownIf: (p) =>
    p.knockedDown === true
      ? `Якщо ворога ${p.where} збито з ніг`
      : `Якщо ворог перебуває ${p.where}`,
  ifYouHitOrMoreFoes: (p) => `Якщо влучаєш щонайменше в ${p.atLeast} ворогів`,
  ifNumberOrMore: (p) =>
    `Якщо кількість ${genitivePlural(p.countAll)} становить щонайменше ${p.atLeast}`,
  ifAreNoMoreThan: (p) =>
    `Якщо кількість ${genitivePlural(p.countAll)} не більша за кількість ${genitivePlural(p.countAll2)}`,
  ifTargetHas2: (p) => `Якщо ціль перебуває під дією: ${p.statusName}`,
  ifTargetDoesNotHave: (p) => `Якщо ціль не перебуває під дією: ${p.statusName}`,
  ifYouHaveMoreEnergyThanTarget: () => "Якщо маєш більше енергії, ніж ціль",
  ifYouHaveLessThanEnergy: (p) => `Якщо маєш менше ніж ${p.amount} енергії`,
  ifYouAreOvercast: () => "Якщо маєш перевантаження",
  ifYouWield: (p) => `Якщо тримаєш ${NEEDED_WEAPON[p.weapon]}`,
  ifYouHoldAShield: () => "Якщо тримаєш щит",
  ifYouAreHoldingAnItem: () => "Якщо тримаєш предмет",
  ifTargetHasLessHealthThanYou: () => "Якщо ціль має менше здоров'я, ніж ти",
  ifTargetHasMoreHealthThanYou: () => "Якщо ціль має більше здоров'я, ніж ти",
  ifTargetIsAttacking: () => "Якщо ціль атакує",
  ifTargetIsNotAttacking: () => "Якщо ціль не атакує",
  ifTargetIsCastingASpellOr2: () => "Якщо ціль застосовує закляття або атакує",
  ifTargetIsASummonedCreature: () => "Якщо ціль є викликаною істотою",
  ifNoSpiritIsWithinOfYou: (p) =>
    `Якщо ${AREA_TEXT.get(p.radius) ?? `у радіусі ${p.radius2}`} від тебе немає духа`,
  ifASpiritIsWithinOfYou: (p) =>
    `Якщо ${AREA_TEXT.get(p.radius) ?? `у радіусі ${p.radius2}`} від тебе є дух`,
  ifYouControlOrFewerS: (p) =>
    `Якщо контролюєш не більше ${p.count} ${p.creature === "spirit" ? "духів" : p.creature === "minion" ? "посіпак" : pluralGen(pluralNoun(spaced(p.creature)))}`,
  ifASpiritOrACorpseIs: (p) =>
    `Якщо ${AREA_TEXT.get(p.radius) ?? `у радіусі ${p.radius2}`} від тебе є дух або труп`,
  ifAnAllyIsDeadWithin: (p) => `Якщо союзник ${within(p.radius, p.radius2)} мертвий`,
  ifTargetIsNearACorpseOr: () => "Якщо ціль перебуває поблизу трупа або її вихованець мертвий",
  ifTargetIsWithinOfACorpse: (p) =>
    `Якщо ціль перебуває в радіусі ${p.radius} від трупа або її вихованець мертвий`,
  composedType: (p) => (p.type === undefined ? "" : typeWord(p.type)),
  healthForEachAllyMax: (p) =>
    `, +${p.amount} здоров'я за кожного союзника ${p.area} (макс. ${p.max})`,
  allPartyMembers: () => "Усі члени загону",
  allItsPartyMembers: () => "Усі члени його загону",
  allAlliedMinions: () => "Усі союзні посіпаки",
  yourOtherMinions: () => "Твої інші посіпаки",
  within2: (p) => `${p.Who} ${p.area ?? `у радіусі ${p.radius}`}`,
  adjacent: (p) => placed("Сусідні", "поруч", p.who),
  nearby: (p) => `${capitalize(p.who)} поблизу`,
  within3: (p) => (p.area === undefined ? `${p.Who} у радіусі ${p.radius}` : `${p.Who} ${p.area}`),
  loseThatSame: (p) => `втрачають ${sameAcc(p.category)}`,
  loseAllAll: (p) => `втрачають усі ${categoryNoun("all", p.category)}`,
  onThem: () => "на них",
  loseOneForEachOnThem: (p) => `втрачають ${oneAcc(p.category)} за ${p.countEach}`,
  lose: (p) => `втрачають ${p.count} ${categoryNoun(p.count2, p.category)}`,
  enchantmentAnA: (p) => (p.onlyBearing === undefined ? "" : CATEGORY[p.onlyBearing].acc),
  with4: (p) => (p.onlyBearing === undefined ? "" : ` із: ${CATEGORY[p.onlyBearing].one}`),
  usingSkills: (p) =>
    p.onlyUsing === undefined ? "" : `, які використовують вміння: ${TYPE_STEM[p.onlyUsing]}`,
  dead: (p) => (p.dead === true ? `Мертві: ${p.living}` : p.living),
  targetAndCasterAroundYouCasterAround: (p) =>
    `${p.includesCentre === true ? `Ціль і ${lowerFirst(p.reached)}` : p.reached}${p.around === "caster" ? " навколо тебе" : ""}${p.alsoAround === "caster" ? " навколо цілі і тебе" : ""}${p.bearing}${p.using}${p.onlyIf === "" ? "" : `,${p.onlyIf}`}`,
  upTo3: (p) => `До ${p.maxTargets} ${pluralGen(lowerFirst(p.who))}`,
  inItsRange: () => "у його зоні дії",
  inTheArea: () => "у зоні",
  foes: () => "вороги",
  allEveryoneYouAndAlliesAllies: (p) =>
    p.affects === "all" ? "усі" : p.includesCaster ? "ти і союзники" : "союзники",
  enemiesFoesAllEveryoneYouAndAllies: (p) => `${p.value} ${within(p.radius, p.radius2)}`,
  whenSprung: () => "після спрацювання",
  after: (p) => `через ${seconds(p.delaySeconds)}`,
  everyFor: (p) => `кожні ${seconds(p.everySeconds)} протягом ${seconds(p.count)}`,
  whenItEnds: (p) => `Коли це закінчується, ${p.whom}: `,
  springsByItselfAsItsTimeRuns: () => "Спрацьовує сама, коли спливає її час",
  composedWhoText: (p) => `${capitalize(p.who)}: ${lowerFirst(p.text)}`,
  composedEndingText: (p) => `${p.ending}${lowerFirst(p.text)}`,
  composedConditionText: (p) => `${p.condition}: ${lowerFirst(p.text)}`,
  itsAttacksDealDamage: (p) => `Його атаки завдають ${p.magnitude} шкоди`,
  thisSpiritLosesHealth: (p) => `цей дух втрачає ${p.magnitude} здоров'я`,
  composedCondition: (p) => `${lowerFirst(p.condition)}: `,
  itsAttacks: (p) => `Його атаки: ${p.when}${p.what}`,
  health3: (p) => `${p.health} здоров'я`,
  health4: (p) => `${p.health} здоров'я (${p.health2})`,
  level: (p) => `Рівень ${p.marked}, `,
  lastsSeconds: (p) => `, триває ${sek(p.durationSeconds)}`,
  composedCountNameLevelTextHealthTextLasts: (p) =>
    `${p.count} ${p.name} (${p.levelText}${p.healthText}${p.lasts})`,
  itsAttacksDealDamage2: (p) => `Його атаки завдають ${p.value} шкоди`,
  onlyOneAtATimeANew: () => "Лише один одночасно: новий убиває попереднього",
  leavesCorpseCorpsesWhenItDies: (p) =>
    `Після смерті залишає ${p.corpses} ${plural(p.current, "труп", "трупи", "трупів")}`,
  whenItDiesStandsUpInIts: (p) => `Коли гине, на його місці постає ${p.text}`,
  listSemicolon: () => "; ",
  inItsRange2: (p) => AREA_TEXT.get(p.radius) ?? "у його зоні дії",
  composedAffectsWhere: (p) => `${AURA_WHO[p.affects]} ${p.where}`,
  whenItDiesUnderHealthBeginFor: (p) =>
    `Коли гине, ${p.who} зі здоров'ям нижче ${p.below} отримують ${p.statusName} на ${sek(p.duration)}`,
  whenItDiesDeadPartyMembersAre: (p) =>
    `Коли гине, мертві члени загону ${p.where} повертаються до життя з ${p.health}% здоров'я і без енергії`,
  damageTakeDamageAreHealedForHealth: (p) =>
    p.effect === "damage" ? `отримують ${p.amount} шкоди` : `зцілюються на ${p.amount} здоров'я`,
  max: (p) => ` (макс. ${p.max})`,
  whenItDiesPerSecondItLived: (p) =>
    `Коли гине: ${p.who} ${p.what} за кожну секунду його життя${p.max}`,
  everySecondsHealsTheMostHurtNon: (p) =>
    `Кожні ${sek(p.everySeconds)}: зцілює на ${p.heal} здоров'я найпораненішого союзника ${p.where}, що не є духом`,
  whenANonSpiritDiesInIts: () => "Коли в його зоні дії гине хтось, хто не є духом",
  nearby2: (p) => AREA_TEXT.get(p.radius) ?? "поблизу",
  itsConditionsSpreadToEachNonSpirit: (p) =>
    `${p.when}, його стани переходять на кожну істоту ${p.where}, що не є духом і має стан`,
  eachOfItsTypeInItsRange: (p) =>
    `${p.when}, кожна істота цього типу в його зоні дії, що має менше ніж ${p.below} здоров'я, отримує ${p.damage} шкоди`,
  holdingAnItem: (p) => (p.onlyWhileHoldingItem ? ", які тримають предмет" : ""),
  composedWhoWhereHoldingStatus: (p) => `${p.who} ${p.where}${p.holding}: ${p.status}`,
  perFoeHit: (p) => (p.perTarget === undefined ? "" : " за кожного ворога, у якого влучено"),
  forEachMeleeAttackSkillOnYour: (p) =>
    ` за кожне вміння атаки ближнього бою на твоїй панелі (не більше ${p.max})`,
  withinEarshot: (p) => (p.area === "у межах чутності" ? "у межах чутності" : p.area),
  forEverySummonedCreatureYouControlMaximum: (p) =>
    ` за кожну викликану істоту ${p.where} під твоїм контролем (максимум ${p.max} енергії)`,
  composedZeroAloneEachText: (p) => (p.zero ? `${p.alone} ${p.each}` : `${p.text}, +${p.each}`),
  maximum: (p) => ` (максимум ${p.max})`,
  forEach: (p) => `за ${p.countEach}${p.max}`,
  pointOfEnergyGained: () => "кожне отримане очко енергії",
  pointOfEnergyRestrictedByOvercast: () => "кожне очко енергії, заблоковане перевантаженням",
  skillDisabledInThisWay: () => "кожне так заблоковане вміння",
  orCasterOnYou: (p) =>
    `${categoryIds(p.categories)} ${p.on === "caster" ? "на тобі" : p.onTarget}`,
  ofYourRecharging: (p) => `кожне ${p.rechargingSkillsNoun}, що перезаряджається`,
  pointOfEnergyCasterYouHaveThey: (p) =>
    `кожне очко енергії, яке ${p.on === "caster" ? "маєш" : "має"}`,
  orRemoved: (p) => `кожен знятий ефект (${categoryIds(p.categories, "one")})`,
  orLost: (p) => `кожен утрачений ефект (${p.name}: ${categoryIds(p.categories, "one")})`,
  enchantmentYouAreMaintaining: () => "кожне зачарування, яке ти підтримуєш",
  secondItWasInEffect: () => "кожну секунду дії",
  foeKnockedDown: () => "кожного збитого з ніг ворога",
  youHaveEquipped: (p) => `кожне ${spaced(p.type)} на твоїй панелі`,
  adrenalineSkillTheyHave: () => "кожне його адреналінове вміння",
  foeHit: () => "кожного ворога, у якого влучено",
  within4: (p) => `${categoryIds(p.perCountNoun)} ${within(p.radius, p.radius2)}`,
  attacksSkillsS: (p) =>
    p.weapon !== undefined
      ? weaponAttacks(p.weapon)
      : p.type === undefined
        ? "вміння"
        : pluralNoun(spaced(p.type)),
  casterYourTargetS: (p) => (p.on === "caster" ? "твої" : "його"),
  s3: (p) => categoryIds(p.perCountNoun),
  pointOfOvercast: () => "кожне очко перевантаження",
  skillDisabled: () => "кожне заблоковане вміння",
  rechargingSkill: () => "кожне вміння, що перезаряджається",
  pointOfEnergy: () => "кожне очко енергії",
  removedOr: (p) => `кожен знятий ефект (${categoryIds(p.categories, "one")})`,
  removedOr2: (p) => `кожен знятий ефект (${p.name}: ${categoryIds(p.categories, "one")})`,
  maintainedEnchantment: () => "кожне підтримуване зачарування",
  secondHeld: () => "кожну секунду утримання",
  adrenalineSkill: () => "кожне адреналінове вміння",
  deadAlly: () => "кожного мертвого союзника",
  knockedDownFoeFoe: (p) =>
    p.knockedDown === true ? "кожного збитого з ніг ворога" : "кожного ворога",
  ally: () => "кожного союзника",
  neverAbove: (p) => `, ніколи не більше ${p.upTo}`,
  forEachRemoved: (p) =>
    p.toTarget === true || p.perRemoved === undefined ? "" : ` за ${eachRemoved(p.perRemoved)}`,
  perPointLost: (p) => (p.perEnergyLost === undefined ? "" : " за кожне втрачене очко"),
  armorPenetration: (p) => ` (${p.armorPenetration}% пробиття броні)`,
  dealsDamage2: (p) =>
    `Завдає ${p.magnitude} ${damageNoun(p.type)}${p.perPointLost}${p.penetration}`,
  deals: () => "Завдає",
  damage2: (p) => ` ${damageNoun(p.type)}`,
  composedCountedConditionAmount: (p) => `${p.counted}; ${lowerFirst(p.condition)}: +${p.amount}`,
  gainHealthEqualToThisSpellS: () =>
    "Отримай здоров'я, що дорівнює бонусу Божественної ласки цього закляття",
  healsIfRelievedOf: (p) => `Зцілює на ${p.amount}, якщо звільняє від: ${p.name}`,
  healsForOfYourCurrentHealthMaximum: (p) =>
    `Зцілює на ${p.magnitude} твого поточного здоров'я (максимум ${p.max} здоров'я)`,
  youGainHealth: (p) => `Ти отримуєш ${p.amount} здоров'я`,
  yourPetGainsHealth: (p) => `Твій вихованець отримує ${p.amount} здоров'я`,
  ownerHealsItsOwnerForHealsFor: (p) =>
    p.recipient === "owner" ? `Зцілює свого господаря на ${p.amount}` : `Зцілює на ${p.amount}`,
  healsForEachRemovedHealsForEach: (p) =>
    p.perRemoved !== undefined
      ? `Зцілює на ${p.amount} за ${eachRemoved(p.perRemoved)}`
      : p.perDestroyedSpirit === true
        ? `Зцілює на ${p.amount} за кожного знищеного духа`
        : p.perEnergyLost === true
          ? `${p.recipient === "caster" ? "Ти зцілюєшся на" : "Зцілює на"} ${p.amount} за кожне втрачене очко енергії`
          : p.perUsedSkillEnergy === true
            ? `Зцілює на ${p.magnitude} вартості енергії закляття`
            : p.value,
  casterYouGainHeals: (p) => (p.recipient === "caster" ? "Ти отримуєш" : "Зцілює на"),
  health5: () => " здоров'я",
  casterOnTargetFoeOnThem: (p) => (p.recipient === "caster" ? "на ворожій цілі" : "на них"),
  underHealth: (p) => `, якщо здоров'я нижче ${p.onlyBelowHealthFraction}%`,
  gainOfTheSkillSBaseEnergy: (p) => `Отримай ${p.magnitude} базової вартості енергії вміння`,
  targetGainsOwnerYouGainGain: (p) =>
    p.toTarget === true ? "Ціль отримує" : p.recipient === "owner" ? "Ти отримуєш" : "Отримай",
  energy5: (p) =>
    `${p.gains} ${p.magnitude} енергії${p.perPointLost}${p.perFoeHit}${p.perOwnCreature}${p.perRemoved}`,
  energy6: () => " енергії",
  gain2: () => "Отримай",
  onTargetFoe: () => "на ворожій цілі",
  strikeStrikesOfAdrenalineAdrenaline: (p) =>
    p.units
      ? `${p.magnitude} ${plural(p.current, "удар", "удари", "ударів")} адреналіну`
      : `${p.magnitude} адреналіну`,
  youGain2: () => "Ти отримуєш",
  targetTargetGainsGain: (p) => (p.recipient === "target" ? "Ціль отримує" : "Отримай"),
  strikesOfAdrenaline: () => " ударів адреналіну",
  targetRegainsAllEnergy: () => "Ціль відновлює всю енергію",
  casterYouLoseTargetLoses: (p) => (p.on === "caster" ? "Ти втрачаєш" : "Ціль втрачає"),
  energy7: (p) => `${p.who} ${p.magnitude} енергії`,
  stealsUpToEnergy: (p) => `Краде до ${p.magnitude} енергії`,
  stealsUpToHealth: (p) => `Краде до ${p.magnitude} здоров'я`,
  youStealHealth: (p) => `Ти крадеш ${p.magnitude} здоров'я`,
  youSacrificeOfYourMaximumHealth: (p) =>
    `Ти жертвуєш ${p.percentOfMax}% свого максимального здоров'я`,
  targetFoeLosesHealth: (p) => `Ворожа ціль втрачає ${p.magnitude} здоров'я`,
  targetFoeLoses: () => "Ворожа ціль втрачає",
  youLoseHealth: (p) => `Ти втрачаєш ${p.magnitude} здоров'я`,
  forEachEnchantmentRemoved: (p) => `${p.lose} за кожне зняте зачарування (${p.whose})`,
  loseAllButHealth: (p) => `Втрать усе здоров'я, крім ${p.magnitude}`,
  transferOfYourConditionsToFoes: (p) =>
    `Переносить ${p.magnitude} твоїх станів на: ${p.foesWithin}`,
  max2: (p) => (p.maxSeconds === undefined ? "" : ` (макс. ${seconds(p.maxSeconds)})`),
  withTheTimeEachHasLeft: () => "із часом, що лишився кожному",
  withMoreTime: (p) => `із ${p.extend}% додаткового часу${p.max}`,
  foesGetTheTargetSConditionsWith: (p) => `${p.foesWithin} отримують стани цілі, ${p.value}`,
  loseYourHealthHealForOfIt: (p) =>
    `Втрать ${shareOfYourHealth(p.fractionOfCurrent)}; зцілися на ${p.magnitude}% цього значення`,
  whoeverOfYouAndTargetFoeHas: () =>
    "Той із вас, хто має більше здоров'я, втрачає половину різниці; інший отримує стільки ж",
  stacksOnceForEachOnThem: (p) => `. Складається раз за ${p.countEach}`,
  stacksOnceForEachOnThem2: (p) => p.status + p.value,
  forWord3: (p) => `${p.what} на ${p.durationSeconds}`,
  forEachHexRemoved: (p) => ` за кожне зняте прокляття (${p.name}))`,
  stackingOnceForEachOnThem: (p) => `, складається раз за ${p.countEach}`,
  appliesCasterToYouForUntilIt: (p) =>
    `Накладає ${p.statusName}${p.on === "caster" ? " на тебе" : ""} ` +
    (p.ends ? `на ${p.statusDuration} ` : "доки воно не закінчиться ") +
    `(${p.status}` +
    p.value +
    p.value2,
  composedStatusNameDurationSeconds: (p) => `${p.statusName} (${p.durationSeconds})`,
  appliesOneOfAtRandom: (p) => `Накладає випадково одне з: ${p.choices}`,
  maintainedCasterOnYouEnergyRegenerationWhile: (p) =>
    `Підтримується${p.on === "caster" ? " на тобі" : ""}: −1 регенерації енергії, поки триває. ` +
    `${capitalize(p.what)}.`,
  losesThatSame: (p) => `Втрачає ${sameAcc(p.category)}`,
  casterLoseRemoves: (p) => (p.from === "caster" ? "Втрать" : "Знімає"),
  oneForEachRemovedMax: (p) =>
    `${p.verb} ${oneAcc(p.category)} за ${eachRemoved(p.category2)} (макс. ${p.max})`,
  oneForEachOnTarget: (p) => `${p.verb} ${oneAcc(p.category)} за ${p.countEach}`,
  lose2: (p) => `Втрать ${allWord(p.count)} ${owned(p.whose)}${categoryNoun(p.count2, p.category)}`,
  endsTheTargetSStance: () => "Завершує стійку цілі",
  forEachSpiritWithinOfIt: (p) =>
    ` за кожного духа ${AREA_AROUND_TARGET.get(p.near) ?? `у радіусі ${p.near2} від цілі`}`,
  numberUpTo: (p) => (typeof p.count === "number" && p.count > 1 ? "до " : ""),
  and4: (p) => (p.orCategory === undefined ? "" : ` і ${categoryNoun(p.count, p.orCategory)}`),
  removes: (p) =>
    `Знімає ${p.upTo}${allWord(p.count)} ${owned(p.whose)}${categoryNoun(p.count2, p.category)}${p.and}${p.perSpirit}`,
  interruptsTheTargetSSpellIfThey: () => "Перериває закляття цілі, якщо вона його застосовує",
  interruptsTheTargetSSpellOrChant: () =>
    "Перериває закляття або спів цілі, якщо вона щось із цього застосовує",
  skillInterruptsTheTargetSSkillIf: (p) =>
    p.only === "skill"
      ? "Перериває вміння цілі, якщо вона якесь використовує"
      : "Перериває дію цілі: вміння або атаку",
  youAreKnockedDownFor: (p) => `Тебе збито з ніг на ${seconds(p.durationSeconds)}`,
  knocksDownFor: (p) => `Збиває з ніг на ${seconds(p.durationSeconds)}`,
  shadowStepsToTheTarget: () => "Тіньовим кроком переносить до цілі",
  youAndTheTargetShadowStepTo: () => "Ти і ціль тіньовим кроком мінятеся місцями",
  corpseTeleportsYouToThatCorpseShadow: (p) =>
    p.to === "corpse"
      ? "Телепортує тебе до цього трупа"
      : "Тіньовим кроком переносить у місце поруч, просто від твоєї цілі",
  health6: (p) => `${p.percent}% здоров'я`,
  upToYourCurrentHealthYourHealth: (p) =>
    p.casterLosesFractionOfCurrent === 0
      ? "до твого поточного здоров'я"
      : `твоїм здоров'ям після втрати ${p.casterLosesFractionOfCurrent === 0.5 ? "половини" : share(p.casterLosesFractionOfCurrent)} твого здоров'я`,
  perPartyMemberWithin: (p) => ` за кожного члена загону ${within(p.radius, p.radius2)}`,
  casterAndTeleportsTheTargetToYou: (p) => (p.at === "caster" ? " і телепортує ціль до тебе" : ""),
  returnsTheTargetToLifeWithAnd: (p) =>
    `Воскрешає ціль із ${p.healthText} і ${p.energy}% енергії${p.per}${p.teleport}`,
  returnsEveryDeadAlliedPetToLife: (p) =>
    `Воскрешає кожного мертвого союзного вихованця ${p.where} із ${p.health}% здоров'я`,
  youLoseAllYourRemainingEnergy: () => "Ти втрачаєш усю енергію, що лишилася",
  youGainFor: (p) => `Ти отримуєш ${p.statusName} на ${seconds(p.durationSeconds)} (${p.status})`,
  yourPetGainsFor: (p) => `Твій вихованець отримує ${p.statusName} на ${p.duration} (${p.status})`,
  yourPetMovesToYourTargetAnd: () => "Твій вихованець біжить до твоєї цілі й атакує її",
  teleportsTargetToYou: () => "Телепортує ціль до тебе",
  destroysTargetAlliedSpirit: () => "Знищує союзного духа, що є ціллю",
  destroysTargetMinion: () => "Знищує посіпаку, що є ціллю",
  nearestSpiritLosesHealthTargetAllyIs: (p) =>
    `Найближчий дух втрачає ${p.magnitude} здоров'я; союзник, що є ціллю, зцілюється на ${p.healPerPoint} за кожне очко`,
  nearestSpiritLosesAllEnergyYouGain: (p) =>
    `Найближчий дух втрачає всю енергію; ти отримуєш ${p.magnitude}% цього значення`,
  itsOwnerGainsHealthEqualToThe: () => "Його господар отримує здоров'я, що дорівнює завданій шкоді",
  destroysEveryAlliedSpiritWithin: (p) =>
    `Знищує кожного союзного духа ${within(p.radius, p.radius2)}`,
  thisSkillRecharges: () => "Це вміння перезаряджається",
  secondsFaster: () => " с швидше",
  thisSkillRechargesInstantly: () => "Це вміння перезаряджається миттєво",
  thisSkillRechargesFaster: (p) => `Це вміння перезаряджається на ${p.fraction}% швидше`,
  usedSkillThatSkillRechargesInstantlyThis: (p) =>
    p.of === "used-skill"
      ? "Те вміння перезаряджається миттєво"
      : "Це вміння перезаряджається миттєво",
  loseAllAdrenaline: () => "Втрать увесь адреналін",
  rechargesAllYourOtherSkills: () => "Перезаряджає всі твої інші вміння",
  rechargesAllYourStances: () => "Перезаряджає всі твої стійки",
  rechargesAllYourOtherSkills2: (p) =>
    `Перезаряджає всі твої інші вміння ${OTHER_SKILLS[p.which] ?? p.which}`,
  rechargesAllYour: (p) => `Перезаряджає всі твої ${p.rechargedKind}`,
  allOfYourSpiritsDie: () => "Усі твої духи гинуть",
  summonsPlusOnePerCorpseExploited: (p) =>
    `Викликає ${p.text}` +
    (p.perExploitedCorpse === true ? ", а також ще одного за кожен використаний труп" : ""),
  setsATrap: () => "Ставить пастку",
  pulseTargetCreatesASymbolMarksThe: (p) =>
    p.kind === "pulse"
      ? p.anchor === "target"
        ? "Створює символ"
        : "Позначає землю"
      : p.anchor === "corpse"
        ? "Створює криницю"
        : "Створює оберіг",
  forSeconds: (p) => `${p.what} ${p.where} на ${sek(p.magnitude)}`,
  seconds3: (p) => sek(p.magnitude),
  forEachSignetYouHaveEquipped: (p) =>
    p.perOwnSignet === true ? " за кожну печатку на твоїй панелі" : "",
  allOfTheTargetSSkillsAre: (p) => `Усі вміння цілі заблоковано на ${p.time}`,
  theTargetSEliteSkillIsDisabled: (p) => `Елітне вміння цілі заблоковано на ${p.time}`,
  oneOfTheTargetSSpellsAt: (p) => `Одне випадкове закляття цілі заблоковано на ${p.time}`,
  allOfTheTargetSAttackSkills: (p) => `Усі вміння атаки цілі заблоковано на ${p.time}`,
  theInterruptedSkillIsDisabledFor: (p) =>
    `Перерване вміння заблоковано на ${p.time}${p.perSignet}`,
  centreInterruptedHoldingThatSkillHaveIt: (p) =>
    p.which === "centre-interrupted"
      ? `які мають це вміння, отримують його блокування на ${p.time}`
      : `Це вміння і всі вміння того самого атрибута заблоковано на ${p.time}`,
  thisSkillBecomesTheOneYouRemoved: (p) => `Це вміння на ${sek(p.seconds)} стає тим, яке ти зняв`,
  thisSkillBecomesThatRandomSpellSpell: (p) =>
    `Це вміння на цей час стає ${p.which === "random-spell" ? "тим закляттям" : "тим умінням"}`,
  thisSkillBecomesItsTargetSNon: (p) =>
    `Це вміння на ${sek(p.magnitude)} стає елітним умінням цілі, що не є формою`,
  takeControlOfTargetEnemySpirit: () => "Перебери контроль над ворожим духом, що є ціллю",
  becomeYourMinionsWhileYouBear: (p) => `Стають твоїми посіпаками, доки ти маєш: ${p.name}`,
  targetMinionWithAMasterBecomesMasterless: (p) =>
    `Посіпака-ціль, що має господаря, стає безгосподарним; безгосподарний стає твоїм і зцілюється на ${p.magnitude} здоров'я`,
  leadCountsAsALeadAttackCounts: (p) =>
    p.role === "lead" ? "Вважається початковою атакою" : "Вважається атакою другою рукою",
  targetSuffersOvercast: (p) => `Ціль зазнає ${p.magnitude} перевантаження`,
  thisSkillThisSkillThatSkill: (p) => (p.of === "this-skill" ? "Це вміння" : "Те вміння"),
  forEachRemoved2: (p) => (p.perRemoved === undefined ? "" : ` за ${eachRemoved(p.perRemoved)}`),
  takesSecondsLongerToRecharge: (p) =>
    `${p.which} перезаряджається на ${sek(p.magnitude)} довше${p.each}`,
  that: (p) => `, ${p.onlyIf}`,
  ifItStrikesAFoe: (p) => `Якщо влучає у ворога${p.whom}: ${lowerFirst(p.text)}`,
  from: (p) => `${p.text} від: ${p.from}`,
  takeDamageForEachPointOfEnergy: (p) =>
    `отримують ${p.amount} ${damageNoun(p.type)}` +
    (p.perEnergyLost === undefined ? "" : " за кожне втрачене очко енергії"),
  areInterruptedAreInterruptedIfCasting: (p) =>
    p.only === undefined
      ? "зазнають переривання"
      : "зазнають переривання, якщо саме застосовують закляття",
  areKnockedDownForS: (p) => `опиняються збитими з ніг на ${p.durationSeconds} с`,
  foesFoeCreaturesGain: (p) =>
    p.hits === "foes" || p.hits === "foe-creatures" ? p.suffered : `отримують ${p.sufferedWhat}`,
  gainHealthEqualToThisSpellS2: () =>
    "отримують здоров'я, що дорівнює бонусу Божественної ласки цього закляття",
  gain3: (p) => {
    const amount = lowerFirst(p.text).replace(/^зцілює (?:на |за )?/, "");
    return `отримують ${amount.includes("здоров'я") ? amount : `${amount} здоров'я`}`;
  },
  gainHealth: (p) => `отримують ${p.amount} здоров'я`,
  loseHealth: (p) => `втрачають ${p.amount} здоров'я`,
  youFromEach: (p) => `${lowerFirst(p.text).replace(/^краде /, "крадеш ")} у кожного з них`,
  transferAllTheirConditionsToYou: () => "перенеси на себе всі їхні стани",
  resurrect: (p) =>
    p.kind === "resurrect"
      ? lowerFirst(p.text).replace(/^воскрешає ціль/, "повертаються до життя")
      : lowerFirst(p.text),
  and5: (p) => (p.length === 0 ? (p.last ?? "") : `${p.parts} і ${p.last2}`),
  perAlliedMinionsOwnMinionsMinionOne: (p) =>
    `; ${lowerFirst(p.text)} за ${p.hits === "allied-minions" || p.hits === "own-minions" ? "кожного посіпаку" : "кожну ціль"}`,
  per: (p) => ` за ${counted(p.perCountNoun)}`,
  damage3: (p) => `${p.amount} ${damageNoun(p.type)}${p.each}`,
  healHealsEnergy: (p) =>
    p.kind === "heal" ? `зцілює на ${p.amount}${p.each}` : `+${p.amount} енергії${p.each}`,
  drainsEnergy: (p) => `висмоктує ${p.magnitude} енергії`,
  stealsEnergy: (p) => `краде ${p.magnitude} енергії`,
  stealsHealth: (p) => `краде ${p.magnitude} здоров'я`,
  resurrectsEnergy: (p) => `воскрешає, ${p.energy}% енергії`,
  resurrectsHealth: (p) => `воскрешає, ${p.health}% здоров'я`,
  resurrectsPetsHealth: (p) => `воскрешає вихованців, ${p.health}% здоров'я`,
  healsOfYourHealth: (p) => `зцілює на ${p.percent}% від ${shareOfYourHealth(p.fractionOfCurrent)}`,
  balancesHealthWithTargetFoe: () => "вирівнює здоров'я з ворожою ціллю",
  allUpTo: (p) => (p.current === p.Infinity ? "усі" : `до ${p.moving}`),
  andFoesWithinOfIt: (p) =>
    ` і ворогів ${AREA_AROUND_TARGET.get(p.copyToFoesWithin) ?? `у радіусі ${p.copyToFoesWithin2} від цілі`}`,
  withOfTheirRemainingDurations: (p) =>
    ` із ${p.durationMultiplier}% їхньої тривалості, що лишилася`,
  movesConditionsFromFoesWithinOfIt: (p) =>
    `Переносить ${p.count} ${plural(p.count, "стан", "стани", "станів")}${p.lasting} з ворогів ${AREA_AROUND_TARGET.get(p.foesWithin) ?? `у радіусі ${p.foesWithin2} від цілі`} на ціль`,
  casterMovesOfYourConditionsToThe: (p) =>
    p.from === "caster"
      ? `Переносить ${p.count === "усі" ? "усі твої стани" : `${p.count} з твоїх станів`}${p.lasting} на ціль${p.copies}`
      : `Переносить ${p.count} ${plural(p.count, "стан", "стани", "станів")} цілі${p.lasting} на тебе`,
  youAreHealedForForEach: (p) => `${p.moves}; ти зцілюєшся на ${p.magnitude} за кожен стан`,
  areDisabledForSeconds: (p) => `заблоковано на ${sek(p.seconds)}`,
  allOfYourSkills: (p) => `Усі твої вміння ${p.time}`,
  allOfYourOtherSkills: (p) => `Усі твої інші вміння ${p.time}`,
  allOfYourOtherNonAttackSkills: (p) => `Усі твої інші вміння, крім атак, ${p.time}`,
  allOfYourOtherAttackSkillsYour: (p) =>
    p.exceptWeapon === undefined
      ? `Усі твої інші вміння атаки ${p.time}`
      : `Твої вміння атаки, крім атак ${WEAPON_WORD[p.exceptWeapon]}, ${p.time}`,
  allOfYourNonAttackSkills: (p) => `Усі твої вміння, крім атак, ${p.time}`,
  s4: (p) => pluralNoun(typeName(p.type)),
  yourAnd: (p) => `Твої ${p.types} ${p.time}`,
  allOfYourSpells: (p) => `Усі твої закляття ${p.time}`,
  allOfYourOther: (p) => `Усі твої ${p.others ? "інші " : ""}${p.name} ${p.time}`,
  exceptAnd: (p) => (p.length === 0 ? "" : ` крім ${p.except}`),
  allOfYourNonSkills: (p) => `Усі твої вміння, крім: ${p.name}${p.exceptText}, ${p.time}`,
  yourWholeParty: () => "Увесь твій загін",
  composedAffectsWhere2: (p) => `${AREA_WHO[p.affects]} ${p.where}`,
  radius: (p) => `Радіус ${p.radius}`,
  andAroundYou: (p) =>
    `${TARGET_TEXT[p.target]} і ${lowerFirst(AREA_WHO[p.affects])} ${p.where} навколо тебе`,
  range: (p) => `Дальність ${p.range}`,
  upTo4: (p) => `до ${p.maxTargets} ${pluralGen(p.who)}`,
  withinOfIt: (p) => AREA_AROUND_TARGET.get(p.radius) ?? `у радіусі ${p.radius2} від цілі`,
  and6: (p) => `${TARGET_TEXT[p.target]} і ${p.count} ${p.where}`,
  rangeRadius: (p) => `Дальність ${p.range}, радіус ${p.radius}`,
  free: () => "Безкоштовно",
  adrenaline: (p) => `${p.amount} адреналіну`,
  composedAmount: (p) => ` (${p.amount})`,
  energy8: (p) => `${p.cost} енергії${p.base}${p.overcast}`,
  overcast: (p) => `, ${p.overcast} перевантаження`,
  instant: () => "Миттєво",
  composedActivationBase: (p) => (p.activation === p.base ? p.base : `${p.activation} (${p.base})`),
  dealsNoDamage: () => "Не завдає шкоди",
  dealsOnlyDamageDamage: (p) =>
    p.weaponless
      ? `Завдає лише ${p.bonus} ${damageOf(p.damageType)}`
      : `+${p.bonus} ${damageOf(p.damageType)}`,
  damage4: (p) => `${p.condition}: +${p.more} шкоди`,
  damageOnThem: (p) => `+${p.amount} шкоди ${p.perCount}`,
  cannotBeBlocked2: () => "Не можна заблокувати",
  cannotBeBlocked3: (p) => `${p.condition}: не можна заблокувати`,
  chanceToMissWithOrLess: (p) => `${p.chance}% шансу на промах, якщо ${p.name} ${p.rank} або нижче`,
  resultsInACriticalHit: () => "Завжди критичний удар",
  resultsInACriticalHit2: (p) => `${p.condition}: завжди критичний удар`,
  hitsUpToAdjacentFoesToo: (p) =>
    `Також влучає до ${p.cleaveTargets} ${plural(p.cleaveTargets, "ворога", "ворогів", "ворогів")} поруч`,
  hitsEveryAdjacentFoe: (p) => `${p.condition}: влучає в кожного ворога поруч`,
  armorPenetration2: (p) => `${p.armorPenetration}% пробиття броні`,
  ifBlocked: (p) => `Якщо заблоковано: ${lowerFirst(p.text)}`,
  onACriticalHit: (p) => `При критичному ударі: ${lowerFirst(p.text)}`,
  ifItFailsToHit: (p) => `Якщо не влучає: ${lowerFirst(p.text)}`,
  asItIsUsed: (p) => `У мить використання: ${lowerFirst(p.text)}`,
  allYourPreparationsAreRemoved: () => "Усі твої підготовки знято",
  fliesAsFast: (p) => `Летить у ${p.multiplier}× швидше`,
  fliesAsFast2: (p) => `${p.condition}: летить у ${p.multiplier}× швидше`,
  only: (p) => `; ${lowerFirst(p.condition)}, лише 1`,
  eachDealingLessDamage: (p) => `, кожна завдає на ${p.value}% менше шкоди`,
  strikesTwice: () => "Б'є двічі",
  strikesTimes: (p) => `Б'є ${p.count} ${plural(p.count, "раз", "рази", "разів")}`,
  shootsArrowsAtOnce: (p) =>
    `Випускає ${p.count} ${plural(p.count, "стрілу", "стріли", "стріл")} одночасно${p.weaker}${p.fewer}`,
  whileActivating: (p) => `Під час активації: ${p.status}`,
  easilyInterrupted: () => "Легко перервати",
  failureChanceWithOrLess: (p) =>
    `${p.chance}% шансу на невдачу, якщо ${p.name} ${p.rank} або нижче`,
  activatesFasterSlower: (p) =>
    `${p.condition}: активується на ${p.value}% ${p.multiplier < 1 ? "швидше" : "повільніше"}`,
  healthGainFromDivineFavorIsDoubled: () =>
    "Здоров'я, отримане від Божественної ласки, подвоюється",
  projectilesEachCanBeDodged: (p) =>
    `${p.shots} ${plural(p.shots, "снаряд", "снаряди", "снарядів")}: від кожного можна ухилитися`,
  aProjectileAtEachFoeEachCan: (p) =>
    p.spread === true
      ? "Снаряд у кожного ворога: від кожного можна ухилитися"
      : "Снаряд: від нього можна ухилитися",
  halfTheNormalRange: () => "Половина звичайної дальності",
  orSacrificesHealthIfNoneIsNear: (p) =>
    `, або жертвує ${p.elseSacrificePercent}% здоров'я, якщо поблизу немає жодного`,
  targetExploitsTheCorpseNearestYourTarget: (p) =>
    (p.near === "target"
      ? "Використовує труп, найближчий до твоєї цілі"
      : p.all === true
        ? `Використовує всі свіжі трупи ${within(p.radius, p.radius2)}`
        : p.pick === "random"
          ? "Використовує випадковий труп"
          : "Використовує найближчий труп") + p.value,
  whileOnYourBarAHealthFights: (p) =>
    `Поки це на твоїй панелі, поруч із тобою б'ється ${p.name} (${p.companionHealth} здоров'я)`,
  disabledForAfterUse: (p) =>
    `Після використання заблоковано на ${seconds(p.disabledAfterUseSeconds)}`,
  takeAllConditionsFromYourAlliesWith: () =>
    "Забери всі стани своїх союзників із часом, що лишився кожному",
  hitOrMiss: (p) => `${p.text}, влучить чи ні`,
  eliteFlash: (p) => {
    const ending = ADJECTIVE_ENDING[GENDER_OF_TYPE[p.type]];
    const words = [
      p.elite ? `елітн${ending}` : "",
      p.flash ? `миттєв${ending}` : "",
      p.elite || p.flash ? lowerFirst(TYPE_TEXT[p.type]) : TYPE_TEXT[p.type],
    ].filter((word) => word !== "");
    return capitalize(words.join(" "));
  },
  moraleBoost: (p) =>
    p.rechargesOnMoraleBoost === true ? "Підйом бойового духу" : seconds(p.rechargeSeconds),
  hexHexesS2: (p) => pluralNoun(p.kind),
} satisfies DescribeWords as DescribeWords;
