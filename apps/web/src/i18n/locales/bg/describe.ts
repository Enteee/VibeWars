import { EN_WORDS, type DescribeWords } from "@vibewars/game-core";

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

/** Bulgarian counts only "one" against the rest: a number said exactly 1 is singular. */
function isOne(count: number | string): boolean {
  return String(count).trim() === "1";
}

function plural(count: number | string, one: string, other: string): string {
  return isOne(count) ? one : other;
}

/** "5 секунди", "1 секунда". */
function sek(count: number | string): string {
  return `${String(count)} ${plural(count, "секунда", "секунди")}`;
}

type Gender = "m" | "f" | "n";

interface CategoryForms {
  readonly one: string;
  /** A masculine noun's count form after a number: "2 глифа". */
  readonly counted: string;
  readonly many: string;
  readonly gender: Gender;
}

const CATEGORY: Record<Category, CategoryForms> = {
  condition: { one: "състояние", counted: "състояния", many: "състояния", gender: "n" },
  hex: { one: "проклятие", counted: "проклятия", many: "проклятия", gender: "n" },
  enchantment: { one: "омагьосване", counted: "омагьосвания", many: "омагьосвания", gender: "n" },
  stance: { one: "стойка", counted: "стойки", many: "стойки", gender: "f" },
  preparation: { one: "подготовка", counted: "подготовки", many: "подготовки", gender: "f" },
  glyph: { one: "глиф", counted: "глифа", many: "глифове", gender: "m" },
  shout: { one: "вик", counted: "вика", many: "викове", gender: "m" },
  chant: { one: "песнопение", counted: "песнопения", many: "песнопения", gender: "n" },
  echo: { one: "ехо", counted: "ехота", many: "ехота", gender: "n" },
  "weapon-spell": {
    one: "заклинание за оръжие",
    counted: "заклинания за оръжие",
    many: "заклинания за оръжие",
    gender: "n",
  },
  item: { one: "предмет", counted: "предмета", many: "предмети", gender: "m" },
  form: { one: "форма", counted: "форми", many: "форми", gender: "f" },
  "skill-effect": {
    one: "ефект от умение",
    counted: "ефекта от умения",
    many: "ефекти от умения",
    gender: "m",
  },
  environment: {
    one: "ефект на средата",
    counted: "ефекта на средата",
    many: "ефекти на средата",
    gender: "m",
  },
};

const CATEGORY_ID =
  /\b(skill-effect|weapon-spell|condition|hex|enchantment|stance|preparation|glyph|shout|chant|echo|item|form)\b/g;

/** Category ids that reach a sentence raw, as their Bulgarian noun. */
function categoryIds(text: string): string {
  return text.replace(CATEGORY_ID, (id) => CATEGORY[id as Category].one);
}

function categoryNoun(count: number | "all", category: Category): string {
  const forms = CATEGORY[category];
  if (count === "all") {
    return forms.many;
  }
  return count === 1 ? forms.one : forms.counted;
}

function aCategory(category: Category): string {
  return CATEGORY[category].one;
}

/** "друго проклятие", "друга стойка", "друг глиф": `other` empty says the noun alone. */
function noOther(category: Category, other: string, noun: string): string {
  const { gender } = CATEGORY[category];
  const adjective =
    other === "" ? "" : gender === "f" ? "друга " : gender === "n" ? "друго " : "друг ";
  return `${adjective}${noun}`;
}

/** "всяко премахнато проклятие", "всяка премахната стойка", "всеки премахнат глиф". */
function eachRemoved(category: Category): string {
  const { one, gender } = CATEGORY[category];
  const each =
    gender === "f" ? "всяка премахната" : gender === "n" ? "всяко премахнато" : "всеки премахнат";
  return `${each} ${one}`;
}

const SKILL_NOUN: Readonly<Record<string, string>> = {
  attack: "атака",
  spell: "заклинание",
  enchantment: "омагьосване",
  hex: "проклятие",
  signet: "печат",
  shout: "вик",
  stance: "стойка",
  preparation: "подготовка",
  glyph: "глиф",
  chant: "песнопение",
  echo: "ехо",
  "weapon-spell": "заклинание за оръжие",
  "nature-ritual": "природен ритуал",
  "binding-ritual": "обвързващ ритуал",
  ward: "защитен кръг",
  well: "кладенец",
  "item-spell": "заклинание за предмет",
  trap: "капан",
  "pet-attack": "атака на питомец",
  form: "форма",
  skill: "умение",
  elite: "елитно умение",
};

/** A skill type id as its Bulgarian noun; anything else passes as it came. */
function spaced(word: string): string {
  return SKILL_NOUN[word] ?? word.replaceAll("-", " ");
}

const PLURAL_ENDINGS: readonly (readonly [RegExp, string])[] = [
  [/елитно умение$/, "елитни умения"],
  [/умение$/, "умения"],
  [/атака на питомец$/, "атаки на питомец"],
  [/атака$/, "атаки"],
  [/заклинание за оръжие$/, "заклинания за оръжие"],
  [/заклинание за предмет$/, "заклинания за предмет"],
  [/заклинание$/, "заклинания"],
  [/омагьосване$/, "омагьосвания"],
  [/подготовка$/, "подготовки"],
  [/проклятие$/, "проклятия"],
  [/печат$/, "печати"],
  [/вик$/, "викове"],
  [/стойка$/, "стойки"],
  [/глиф$/, "глифове"],
  [/песнопение$/, "песнопения"],
  [/ехо$/, "ехота"],
  [/природен ритуал$/, "природни ритуали"],
  [/обвързващ ритуал$/, "обвързващи ритуали"],
  [/защитен кръг$/, "защитни кръгове"],
  [/кладенец$/, "кладенци"],
  [/капан$/, "капани"],
  [/форма$/, "форми"],
  [/точка$/, "точки"],
  [/съюзник$/, "съюзници"],
  [/враг$/, "врагове"],
];

/** A Bulgarian noun's plural. */
function pluralNoun(noun: string): string {
  for (const [ending, form] of PLURAL_ENDINGS) {
    if (ending.test(noun)) {
      return noun.replace(ending, form);
    }
  }
  return noun;
}

/** The first word of a plural group with its article: "врагове" to "враговете". */
const DEFINITE: Readonly<Record<string, string>> = {
  врагове: "враговете",
  вражески: "вражеските",
  съюзници: "съюзниците",
  съюзнически: "съюзническите",
  членове: "членовете",
  мъртви: "мъртвите",
};

const INDEFINITE = new Map(Object.entries(DEFINITE).map(([bare, said]) => [said, bare] as const));

/** A group made definite on its first word, its capital kept: "Враговете в района". */
function definite(text: string): string {
  return text.replace(/^(\p{L}+)/u, (word: string) => {
    const said = DEFINITE[word.toLowerCase()];
    if (said === undefined) {
      return word;
    }
    const upper = /^\p{Lu}/u.test(word);
    return upper ? capitalize(said) : said;
  });
}

/** `definite` undone, for an adjective put before the group: "мъртвите членове". */
function indefinite(text: string): string {
  return text.replace(/^(\p{L}+)/u, (word: string) => INDEFINITE.get(word.toLowerCase()) ?? word);
}

/** Damage-type adjectives, said before "щети". */
const DAMAGE_WORD: Record<DamageKind, string> = {
  slashing: "режещи",
  piercing: "пронизващи",
  blunt: "тъпи",
  fire: "огнени",
  cold: "ледени",
  lightning: "електрически",
  earth: "земни",
  chaos: "хаотични",
  dark: "тъмни",
  holy: "свети",
  shadow: "сенчести",
  typeless: "",
};

function typeWord(type: DamageKind): string {
  return type === "typeless" ? "" : ` ${DAMAGE_WORD[type]}`;
}

/** Damage after a number, from a type id or a word said by `typeWord`: "огнени щети". */
function damageOf(word: string): string {
  const said = word.trim();
  const named = said in DAMAGE_WORD ? DAMAGE_WORD[said as DamageKind] : said;
  return named === "" ? "щети" : `${named} щети`;
}

/** Damage after a number, by id. */
function damageNoun(type: DamageKind): string {
  return damageOf(DAMAGE_WORD[type]);
}

/** Damage named as a whole by id, the two broad kinds included. */
function damageNamed(type: DamageKind | "elemental" | "physical"): string {
  return type === "physical"
    ? "физически щети"
    : type === "elemental"
      ? "стихийни щети"
      : damageNoun(type);
}

const NEEDED_WEAPON: Record<Weapon, string> = {
  axe: "брадва",
  sword: "меч",
  hammer: "чук",
  daggers: "кинжали",
  scythe: "коса",
  spear: "копие",
  bow: "лък",
  melee: "оръжие за близък бой",
};

const WITH_WEAPON: Record<Weapon, string> = {
  axe: "с брадва",
  sword: "с меч",
  hammer: "с чук",
  daggers: "с кинжали",
  scythe: "с коса",
  spear: "с копие",
  bow: "с лък",
  melee: "в близък бой",
};

const WEAPON_WORD: Record<Weapon, string> = WITH_WEAPON;

function wielding(weapon: Weapon | undefined): string {
  return weapon === undefined ? "" : `, докато държиш ${NEEDED_WEAPON[weapon]}`;
}

function weaponAttacks(weapon: Weapon | undefined): string {
  return weapon === undefined ? "атаките" : `атаките ${WEAPON_WORD[weapon]}`;
}

function attackSkills(weapon: Weapon | undefined): string {
  return weapon === undefined ? "атакуващи умения" : `атакуващи умения ${WEAPON_WORD[weapon]}`;
}

const CHAIN_ARTICLED: Record<ChainKind, string> = {
  lead: "водеща атака",
  "off-hand": "атака с другата ръка",
  dual: "двойна атака",
};

const TYPE_TEXT: Words["typeText"] = {
  attack: "Атака.",
  spell: "Заклинание.",
  enchantment: "Омагьосване.",
  hex: "Проклятие.",
  signet: "Печат.",
  shout: "Вик.",
  stance: "Стойка.",
  preparation: "Подготовка.",
  glyph: "Глиф.",
  chant: "Песнопение.",
  echo: "Ехо.",
  "weapon-spell": "Заклинание за оръжие.",
  "nature-ritual": "Природен ритуал.",
  "binding-ritual": "Обвързващ ритуал.",
  ward: "Защитен кръг.",
  well: "Кладенец.",
  "item-spell": "Заклинание за предмет.",
  trap: "Капан.",
  "pet-attack": "Атака на питомец.",
  form: "Форма.",
  skill: "Умение.",
};

/** Each skill type's gender: what "елитен", "елитна", "елитно" agrees with. */
const GENDER_OF_TYPE: Record<SkillKind, Gender> = {
  attack: "f",
  spell: "n",
  enchantment: "n",
  hex: "n",
  signet: "m",
  shout: "m",
  stance: "f",
  preparation: "f",
  glyph: "m",
  chant: "n",
  echo: "n",
  "weapon-spell": "n",
  "nature-ritual": "m",
  "binding-ritual": "m",
  ward: "m",
  well: "m",
  "item-spell": "n",
  trap: "m",
  "pet-attack": "f",
  form: "f",
  skill: "n",
};

/** An adjective in the three genders: masculine, feminine, neuter. */
type Agreeing = readonly [string, string, string];

const ELITE: Agreeing = ["елитен", "елитна", "елитно"];
const FLASH: Agreeing = ["светкавичен", "светкавична", "светкавично"];
const ADRENAL: Agreeing = ["адреналинов", "адреналинова", "адреналиново"];
const ELEMENTAL: Agreeing = ["стихиен", "стихийна", "стихийно"];

function agree(adjective: Agreeing, gender: Gender): string {
  return gender === "m" ? adjective[0] : gender === "f" ? adjective[1] : adjective[2];
}

function typeName(type: SkillKind): string {
  return lowerFirst(TYPE_TEXT[type].replace(/\.$/, ""));
}

const TYPE_STEM: Record<SkillKind, string> = {
  attack: "атака",
  spell: "заклинание",
  enchantment: "омагьосване",
  hex: "проклятие",
  signet: "печат",
  shout: "вик",
  stance: "стойка",
  preparation: "подготовка",
  glyph: "глиф",
  chant: "песнопение",
  echo: "ехо",
  "weapon-spell": "заклинание за оръжие",
  "nature-ritual": "природен ритуал",
  "binding-ritual": "обвързващ ритуал",
  ward: "защитен кръг",
  well: "кладенец",
  "item-spell": "заклинание за предмет",
  trap: "капан",
  "pet-attack": "атака на питомец",
  form: "форма",
  skill: "умение",
};

/** Every type noun, the longest first, with its gender: the head a compound is built on. */
const HEADS: readonly (readonly [string, Gender])[] = (
  Object.entries(TYPE_STEM) as [SkillKind, string][]
)
  .map(([type, stem]) => [stem, GENDER_OF_TYPE[type]] as const)
  .sort((a, b) => b[0].length - a[0].length);

/**
 * Words joined around a head noun (#1951): the head's adjectives agree
 * with it and go before it, a profession or attribute that owns it goes
 * after, in brackets, as "умение (Магия на огъня)". A type before the
 * closing "умение" is the head itself: "стойка умение" is "стойка".
 */
function compound(words: string): string {
  let rest = ` ${words.trim()} `;
  const adjectives: Agreeing[] = [];
  const take = (pattern: string, adjective: Agreeing): void => {
    const found = wholeWord(pattern, "g");
    if (found.test(rest)) {
      adjectives.push(adjective);
      rest = rest.replace(found, " ");
    }
  };
  take("елитно", ELITE);
  take("адреналиново", ADRENAL);
  take("elemental", ELEMENTAL);
  const owners: string[] = [];
  if (wholeWord("primary").test(rest)) {
    owners.push("основен атрибут");
    rest = rest.replace(wholeWord("primary", "g"), " ");
  }
  const not = /(?:^|\s)не-(\S+)/u.exec(rest);
  if (not !== null) {
    rest = rest.replace(not[0], " ");
  }
  let head = "умение";
  let gender: Gender = "n";
  const found = HEADS.find(([stem]) => stem !== "умение" && wholeWord(stem).test(rest));
  if (found !== undefined) {
    [head, gender] = found;
    rest = rest.replace(wholeWord(found[0]), " ");
  }
  rest = rest.replace(wholeWord("умение", "g"), " ").replace(/\s+/g, " ").trim();
  if (rest !== "") {
    owners.unshift(rest);
  }
  const before = adjectives.map((adjective) => agree(adjective, gender));
  const said = [...before, head].join(" ");
  const owned = owners.length === 0 ? said : `${said} (${owners.join(", ")})`;
  return not === null ? owned : `${owned}, което не е ${not[1] ?? ""}`;
}

const VERB_TO_YOU: Readonly<Record<string, string>> = {
  е: "си",
};

/** A 3rd-person singular verb as the 2nd: "атакува" to "атакуваш", "е" to "си". */
function verbToYou(verb: string): string {
  const irregular = VERB_TO_YOU[verb];
  if (irregular !== undefined) {
    return irregular;
  }
  return /[аяеиуо]$/.test(verb) ? `${verb}ш` : verb;
}

const VERB_TO_THEY: Readonly<Record<string, string>> = {
  е: "са",
  може: "могат",
};

/** A 3rd-person singular verb as the plural: "атакува" to "атакуват", "движи" to "движат". */
function verbToThey(verb: string): string {
  const irregular = VERB_TO_THEY[verb];
  if (irregular !== undefined) {
    return irregular;
  }
  if (/[ая]$/.test(verb)) {
    return `${verb}т`;
  }
  if (/[жчш]и$/.test(verb)) {
    return verb.replace(/и$/, "ат");
  }
  if (verb.endsWith("и")) {
    return verb.replace(/и$/, "ят");
  }
  if (verb.endsWith("е")) {
    return verb.replace(/е$/, "ат");
  }
  return verb;
}

/** A clause's leading verb, changed by `change`: a "не" or "се" before it stays. */
function changeFirstVerb(phrase: string, change: (verb: string) => string): string {
  return phrase.replace(
    /^(не )?(се )?(\S+)/,
    (_, negation, reflexive, verb: string) =>
      `${(negation as string | undefined) ?? ""}${(reflexive as string | undefined) ?? ""}${change(verb)}`,
  );
}

/** Participles said of "целта", a feminine noun, as said of a person. */
const PARTICIPLES: readonly (readonly [string, string, string])[] = [
  ["повалена", "повален", "повалени"],
  ["омагьосана", "омагьосан", "омагьосани"],
  ["прокълната", "прокълнат", "прокълнати"],
];

function participles(text: string, to: 1 | 2): string {
  return PARTICIPLES.reduce(
    (said, forms) => said.replace(wholeWord(forms[0], "g"), forms[to]),
    text,
  );
}

/** "прави заклинание" said to its holder: "правиш заклинание". */
function secondPerson(phrase: string): string {
  return changeFirstVerb(phrase, verbToYou).replace(wholeWord("му", "g"), "ти");
}

/** A `conditionText` with "целта" made "ти", the verb following. */
function yourCondition(text: string): string {
  const match = /^Ако целта (.*)$/.exec(text);
  if (match === null) {
    return text;
  }
  return `Ако ${participles(secondPerson(match[1] ?? ""), 1)}`;
}

function negatedText(text: string): string {
  const no = /^Ако (целта |)не (.*)$/.exec(text);
  if (no !== null) {
    return `Ако ${no[1] ?? ""}${no[2] ?? ""}`;
  }
  const lacks = /^Ако (целта |)(няма|нямаш) (.*)$/.exec(text);
  if (lacks !== null) {
    return `Ако ${lacks[1] ?? ""}${lacks[2] === "нямаш" ? "имаш" : "има"} ${lacks[3] ?? ""}`;
  }
  const less = /^Ако (целта |)(има|имаш) по-малко от (.*)$/.exec(text);
  if (less !== null) {
    return `Ако ${less[1] ?? ""}${less[2] ?? ""} поне ${less[3] ?? ""}`;
  }
  const has = /^Ако (целта |)(има|имаш) (.*)$/.exec(text);
  if (has !== null) {
    return `Ако ${has[1] ?? ""}${has[2] === "имаш" ? "нямаш" : "няма"} ${has[3] ?? ""}`;
  }
  const plain = /^Ако (целта |)(.*)$/.exec(text);
  if (plain !== null) {
    return `Ако ${plain[1] ?? ""}не ${plain[2] ?? ""}`;
  }
  return `Освен ако: ${lowerFirst(text)}`;
}

function share(fraction: number): string {
  return fraction === 0.5 ? "половината" : `${String(Math.round(fraction * 100))}%`;
}

/** `share`, then of what: "половината от здравето ти", "25% от здравето ти". */
function shareOfYourHealth(fraction: number): string {
  return `${share(fraction)} от здравето ти`;
}

/** What is taken, the noun included. */
function damageTaken(multiplier: number): string {
  if (multiplier === 2) {
    return "двойни щети";
  }
  if (multiplier === 0.5) {
    return "половината щети";
  }
  return `${String(Math.round(multiplier * 100))}% щети`;
}

const TRIGGER_WHEN: Words["triggerWhen"] = {
  "bearer-casts-spell": "прави заклинание",
  "bearer-attacks": "атакува",
  "bearer-attack-begins": "атакува",
  "bearer-uses-skill": "използва умение",
  "bearer-applies-hex": "налага проклятие",
  "bearer-hits": "уцелва с атака",
  "bearer-fails-to-hit": "не уцелва",
  "bearer-takes-physical-damage": "понася физически щети",
  "bearer-takes-elemental-damage": "понася стихийни щети",
  "bearer-takes-damage": "понася щети",
  "bearer-takes-damage-from-foe": "понася щети или губи здраве от враг",
  "bearer-health-drops-below": "пада под прага на здраве заради щети",
  "bearer-fatal-damage-negated": "избягва смъртоносни щети",
  "bearer-hit-by-attack": "е уцелен от вражеска атака",
  "bearer-targeted-by-foe": "е цел на вражеско заклинание или атака",
  "bearer-healed-by-skill": "е излекуван от умение",
  "bearer-blocks-melee": "блокира атака в близък бой",
  "bearer-blocks-projectile": "блокира атака от разстояние",
  "bearer-blocks": "блокира",
  "bearer-interrupted": "е прекъснат",
  "bearer-knocked-down": "е повален",
  "bearer-sacrifices-health": "жертва здраве",
  "bearer-knockdown-prevented": "избягва поваляне",
  "bearer-gains-hex-or-enchantment": "получава проклятие или омагьосване",
  "bearer-gains-enchantment": "получава омагьосване",
  "bearer-loses-enchantment": "губи омагьосване",
  "bearer-loses-condition": "губи състояние",
  "bearer-creates-creature": "призовава създание",
  "bearer-gains-condition": "получава ново състояние",
  "bearer-chant-or-shout-ends": "губи песнопение или вик",
  "bearer-energy-empty": "няма повече енергия",
  "bearer-energy-drops-empty": "пада до 0 енергия",
  "source-targets-bearer": "е цел на твое умение",
  "source-bearer-apart": "е далеч от теб",
  "bearer-dies": "умира",
  ends: "свършва",
  "ends-early": "свършва преждевременно",
  expires: "изтича",
};

/** A radius table in Bulgarian: the radii are the game's, only the words change. */
function inBulgarian(
  table: ReadonlyMap<number, string>,
  bulgarian: Readonly<Record<string, string>>,
): ReadonlyMap<number, string> {
  return new Map([...table].map(([radius, english]) => [radius, bulgarian[english] ?? english]));
}

const AREA_TEXT = inBulgarian(EN_WORDS.areaText, {
  adjacent: "в съседство",
  nearby: "наблизо",
  "in the area": "в района",
  "in earshot": "в обсега на гласа",
  "in compass range": "в обсега на компаса",
});

const AREA_AROUND_TARGET = inBulgarian(EN_WORDS.areaAroundTarget, {
  "adjacent to it": "в съседство с целта",
  "nearby it": "близо до целта",
  "in the area around it": "в района около целта",
  "in earshot of it": "в обсега на гласа на целта",
});

const AREA_AROUND_CREATED = inBulgarian(EN_WORDS.areaAroundCreated, {
  "adjacent to that creature": "в съседство с това създание",
  "near that creature": "близо до това създание",
  "in earshot of that creature": "в обсега на гласа на това създание",
});

const AURA_WHO: Words["auraWho"] = {
  all: "Всички създания без духовете",
  allies: "Съюзниците без духовете",
  foes: "Враговете без духовете",
};

const AREA_WHO: Words["areaWho"] = {
  enemies: "Враговете",
  allies: "Съюзниците",
  all: "Всички",
};

const SPLASH_SIDE: Words["splashSide"] = {
  foes: "врагове",
  "foe-creatures": "вражески създания",
  "foe-minions": "вражески слуги",
  allies: "съюзници",
  "non-spirit-allies": "съюзници без духовете",
  party: "членове на групата",
  "own-spirits": "твоите духове",
  "own-minions": "другите ти слуги",
  "allied-minions": "съюзнически слуги",
};

const TARGET_TEXT: Words["targetText"] = {
  self: "Ти",
  "single-enemy": "Един враг",
  "single-ally": "Един съюзник",
  "single-other-ally": "Друг съюзник",
  "single-any": "Една произволна цел",
  "single-dead-ally": "Мъртъв съюзник",
  "allied-spirit": "Съюзнически дух",
  "enemy-spirit": "Вражески дух",
  "enemy-minion": "Слуга на враг",
  "own-minion": "Един от твоите слуги",
  "allied-minion": "Съюзнически слуга",
  "allied-summoned-creature": "Съюзническо призовано създание",
  "single-ally-not-spirit": "Един съюзник, който не е дух",
  companion: "Твоят питомец",
  "living-companion": "Твоят жив питомец",
};

const TARGETS_WORDS: Words["targetsWords"] = {
  ally: "съюзник",
  "other-ally": "друг съюзник",
  foe: "враг",
};

const YOUR_NEXT_SKILL = "следващия път, когато използваш умение";
const NEXT_SKILL = "следващия път, когато използва умение";
const DROPPED = "Ефект при пускане";

function within(radius: number, radius2: string): string {
  return AREA_TEXT.get(radius) ?? `в радиус ${radius2}`;
}

/** Whose a noun is, said after it in Bulgarian: "2 омагьосвания (Монах)". */
function owned(whose: string, noun: string): string {
  return whose.trim() === "" ? noun : `${noun} (${whose.trim()})`;
}

/** "следващия път, когато блокираш атака в близък бой" answered as "ако е атака в близък бой". */
function blockAnswer(text: string): string {
  return text.replace(
    /^следващия път, когато (?:блокираш|блокира) (.+)$/,
    (_, noun: string) => `ако е ${noun}`,
  );
}

/** "твоите атаки": a possessive takes the bare plural, not "атаките". */
function yours(attacks: string): string {
  return `твоите ${lowerFirst(attacks)
    .replace(/^атаките/, "атаки")
    .replace(/^физическите/, "физически")}`;
}

/** A splash's `onlyIf`, already led by a space, as a clause: ", които се движат". */
function relative(onlyIf: string): string {
  const said = onlyIf.trim();
  return said === "" ? "" : said.startsWith("ако ") ? `, ${said}` : `, които ${said}`;
}

/** A count that may arrive as the raw "all". */
function countWord(count: string): string {
  return count === "all" ? "всички" : count;
}

const OTHER_SKILLS: Readonly<Record<string, string>> = {
  attack: "атакуващи умения",
  signet: "печати",
};
const COUNTED: Readonly<Record<string, string>> = {
  enchantment: "омагьосване",
  hex: "проклятие",
  condition: "състояние",
};
const counted = (text: string): string =>
  text.replace(/\b(enchantment|hex|condition)\b/g, (word) => COUNTED[word] ?? word);

/** "+10 fire броня" said as "+10 броня срещу огнени щети". */
const kindedArmor = (text: string): string =>
  text.replace(/^(\S+) (\w+) броня$/, (whole, amount: string, kind: string) =>
    kind in DAMAGE_WORD ? `${amount} броня срещу ${damageNoun(kind as DamageKind)}` : whole,
  );

export default {
  capitalize,
  lowerAll: lowerFirst,
  spaced,
  typeName,
  typeFirstWord: (type) => TYPE_STEM[type],
  blockAnswerWording: blockAnswer,
  loseWording: (text, fromSource, bearerIsFoe) =>
    text
      .replace(/^Вражеската цел губи/, fromSource ? "губиш" : bearerIsFoe ? "губи" : "губи")
      .replace(wholeWord("която има"), "която имаш"),
  bearerWording: (text, bearerIsCaster) =>
    text
      .replace(/^Целта получава/, "получава")
      .replace(/^Целта губи/, bearerIsCaster ? "губиш" : "губи"),
  ifItWording: (text) => text.replace(/^Ако целта/, "Ако"),
  gainWording: (text) => {
    const amount = lowerFirst(text).replace(/^лекува (?:с )?/, "");
    return amount.includes("здраве") ? amount : `${amount} здраве`;
  },
  loseTargetWording: (text) => lowerFirst(text).replace(/^целта губи/, "губят"),
  stealsWording: (text) => lowerFirst(text).replace(/^краде /, "крадеш "),
  returnedWording: (text) => lowerFirst(text).replace(/^възкресява целта/, "биват възкресени"),
  yourMinionsWording: (text) => text.replace(/^Другите ти слуги/, "Твоите слуги"),
  onlyIfWording: (text) => {
    const match = /^Ако целта (.*)$/.exec(text);
    return match === null
      ? lowerFirst(text)
      : participles(changeFirstVerb(match[1] ?? "", verbToThey), 2);
  },
  splashOnlyClause: (condition) =>
    condition === ""
      ? ""
      : condition.startsWith("ако ")
        ? `, ${condition}`
        : `, които ${condition}`,
  eachOfWording: (reached, condition) =>
    condition === ""
      ? reached
      : condition.startsWith("ако ")
        ? `${reached}, ${condition}`
        : `${reached}, които ${condition}`,
  requiresWording: (text) => text.replace(/^Ако /, "Само ако "),
  requirementWording: (text) =>
    text.startsWith("Ако ") ? `само ${lowerFirst(text)}` : lowerFirst(text),
  requirementLine: (text) => lowerFirst(text).replace(/\.$/, ""),
  anyOfWording: (texts) => {
    const [first, ...rest] = texts;
    return [first ?? "Никога", ...rest.map((text) => text.replace(/^Ако /, ""))].join(" или ");
  },
  allOfWording: (texts) => {
    const [first, ...rest] = texts;
    return [first ?? "Винаги", ...rest.map((text) => text.replace(/^Ако /, ""))].join(" и ");
  },
  seconds,
  blockedAttacks: { all: "атаки", melee: "атаки в близък бой", projectile: "снаряди" },
  blockedAttack: { all: "атака", melee: "атака в близък бой", projectile: "снаряд" },
  damageTaken,
  triggerWhen: TRIGGER_WHEN,
  secondPerson,
  arrowsWhen: { "bearer-hits": "уцелят", "bearer-fails-to-hit": "не уцелят" },
  chantOrShoutEnds: "всеки път, когато песнопение или вик върху него свърши",
  energyEmpty: "когато енергията му падне до 0",
  dropped: DROPPED,
  targetsWords: TARGETS_WORDS,
  nextSkill: NEXT_SKILL,
  yourNextSkill: YOUR_NEXT_SKILL,
  creates: "всеки път, когато призовеш създание",
  areaAroundCreated: AREA_AROUND_CREATED,
  nextSkillKind: {
    "attack-skill": ["атакуващо умение", "атакуващи умения"],
    spell: ["заклинание", "заклинания"],
    hex: ["проклятие", "проклятия"],
    signet: ["печат", "печата"],
    "signet-at-foe": ["печат, насочен към враг", "печата, насочени към враг"],
    "shout-or-chant": ["вик или песнопение", "вика или песнопения"],
    any: ["умение", "умения"],
  },
  lowerFirst,
  aCategory,
  negatedText,
  yourCondition,
  typeWord,
  splashSide: SPLASH_SIDE,
  auraWho: AURA_WHO,
  groundAnchorText: {
    caster: "на твоето място",
    corpse: "на мястото на трупа",
    target: "на мястото на целта ти",
  },
  share,
  categoryNoun,
  weaponText: {
    axe: "Атака с брадва",
    sword: "Атака с меч",
    hammer: "Атака с чук",
    daggers: "Атака с кинжали",
    scythe: "Атака с коса",
    spear: "Атака с копие",
    bow: "Атака с лък",
    melee: "Атака в близък бой",
  },
  chainRoleText: {
    lead: "Водеща атака.",
    "off-hand": "Атака с другата ръка.",
    dual: "Двойна атака.",
  },
  followsText: {
    lead: "Трябва да следва водеща атака.",
    "off-hand": "Трябва да следва атака с другата ръка.",
    dual: "Трябва да следва двойна атака.",
  },
  neededWeapon: NEEDED_WEAPON,
  weaponWord: WEAPON_WORD,
  typeText: TYPE_TEXT,
  areaText: AREA_TEXT,
  areaAroundTarget: AREA_AROUND_TARGET,
  targetText: TARGET_TEXT,
  areaWho: AREA_WHO,
  s: () => " с",
  onTarget: () => "на целта",
  composedLastsAtBase: (p) => (p.lasts === p.at ? p.base : `${seconds(p.lasts)} (${p.base})`),
  attributes: (p) => `атрибути: ${p.name}`,
  attributes2: () => "атрибутите",
  attributePrimaryS: (p) => (p.scope === "primary" ? "основният атрибут" : "стихийните атрибути"),
  setTo: (p) => `${p.scope}: ниво ${p.rank}`,
  allAttributes: () => "всички атрибути",
  toAllAllAttributes: (p) => `${p.amount} към ${p.value}`,
  renewedWheneverAChantOrShoutEnds: (p) =>
    `подновява се, когато песнопение или вик върху ${p.selfOnly ? "теб" : "него"} свърши`,
  renewedWheneverYouCastItCastsA: (p) =>
    `подновява се, когато ${p.selfOnly ? "правиш" : "прави"} заклинание`,
  reappliedWheneverYouCastItCastsA: (p) =>
    `налага се отново, когато ${p.selfOnly ? "правиш" : "прави"} заклинание срещу враг`,
  renewedWheneverYouTakeItTakesElemental: (p) =>
    `подновява се, когато ${p.selfOnly ? "понасяш" : "понася"} стихийни щети`,
  renewedWheneverAnEnchantmentOnYouIt: (p) =>
    `подновява се, когато омагьосване върху ${p.selfOnly ? "теб" : "него"} свърши`,
  gainAdrenalineFasterSlower: (p) =>
    `трупа адреналин ${p.shown} ${p.faster > 0 ? "по-бързо" : "по-бавно"}`,
  onTheBearerExpireFaster: (p) => `${p.what} върху носителя изтичат ${p.stat} по-бързо`,
  enchantmentsAndStances: () => "омагьосванията и стойките",
  enchantments: () => "омагьосванията",
  stances: () => "стойките",
  yourAttacksAgainstItHaveCriticalChance: (p) =>
    `атаките ти срещу него имат ${p.criticalChanceBonus}% шанс за критичен удар`,
  armorAgainstYourAttacksWhileItHas: (p) =>
    `${p.armorModifier} броня срещу твоите атаки${p.onlyWhileNoOtherHex ? ", докато няма друго проклятие" : ""}`,
  youTheBearer: (p) => (p.selfOnly ? "теб" : "носителя"),
  endsIfYouEndsIfTheBearer: (p) =>
    p.selfOnly
      ? `свършва, когато ${secondPerson(p.phrase)}`
      : `свършва, когато носителят ${p.phrase}`,
  healthDegeneration: (p) => `−${p.healthPips} дегенерация на здравето`,
  healthRegeneration: (p) => `+${p.healthPips} регенерация на здравето`,
  healthRegenerationForEachEnchantmentOnYou: (p) =>
    `+${p.pips} регенерация на здравето за всяко омагьосване върху теб (най-много ${p.max})`,
  energyDegeneration: (p) => `−${p.energyPips} дегенерация на енергията`,
  energyRegeneration: (p) => `+${p.energyPips} регенерация на енергията`,
  healthLostPerSkill: (p) => `−${p.amount} здраве за всяко използвано умение`,
  healthRegenerationForEachConditionOnYou: (p) =>
    `${p.healthPipsPerCondition} регенерация на здравето за всяко състояние върху теб`,
  health: () => "здравето",
  hex: () => "проклятие",
  energy: () => "енергията",
  condition: () => "състояние",
  regenerationForEachOnYou: (p) =>
    `${p.pips} регенерация на ${p.what} за всяко ${p.each} върху теб`,
  armorWhileWielding: (p) => `${p.sign}${p.armorModifier} броня${wielding(p.weapon)}`,
  armorWhileNotMoving: (p) => `${p.armorWhileStill} броня, докато стоиш на място`,
  healthPerSecondWhileMoving: (p) =>
    `${p.healthPerSecondWhileMoving} здраве в секунда, докато се движиш`,
  healthPerSecond: (p) => `+${p.healthPerSecond} здраве в секунда`,
  healthPerSecondMoreInEarshotOf: (p) =>
    `+${p.healthPerSecondNearSpirit} здраве в секунда повече в обсега на гласа на дух`,
  spellsCastInEarshotOfASpirit: (p) =>
    `заклинанията, направени в обсега на гласа на дух, се презареждат с ${p.faster}% по-бързо`,
  chanceToDoubleStrikeWhileWielding: (p) => `+${p.chance}% шанс за двоен удар${wielding(p.weapon)}`,
  armorNotBelow: (p) => `−${p.amount} броня (не по-малко от ${p.floor})`,
  movesAtSpeed: (p) => `движи се с ${p.speed}% скорост`,
  movesAtSpeedWhileEnchanted: (p) => `движи се с ${p.speed}% скорост, докато е омагьосан`,
  speedBoostsHaveNoEffect: () => "ускоренията нямат ефект",
  cannotGainAdrenaline: () => "не може да трупа адреналин",
  whenThisEndsYouReturnToWhere: () => "когато това свърши, се връщаш там, където си го направил",
  whenThisEndsYouShadowStepTo: (p) =>
    `когато това свърши, преминаваш през сенките до съюзника, върху когото си го направил, а всичките ти умения се блокират за ${sek(p.seconds)}`,
  ofAttacksMiss: (p) => `${p.attackMissChance}% от атаките пропускат`,
  maximumHealthAtMost: (p) => `−${p.fraction}% максимално здраве (най-много ${p.cap})`,
  maximumHealth: (p) => `+${p.maxHealthBonus} максимално здраве`,
  maximumHealthPerEnchantment: (p) =>
    `+${p.maxHealthBonusPerEnchantment} максимално здраве за всяко омагьосване`,
  maximumEnergy: (p) => `+${p.maxEnergyBonus} максимална енергия`,
  maximumHealthPerPointOfMaximumEnergy: (p) =>
    `+${p.per} максимално здраве за всяка точка максимална енергия`,
  yourMinionsDealDamage: (p) => `слугите ти нанасят ${p.minionDamageBonus} щети`,
  loseMaximumHealthEachTimeAMinion: (p) =>
    `губи ${p.minionHitHealthLossPercent}% максимално здраве всеки път, когато някой от слугите ти уцели`,
  conditionsYouWouldReceiveGoToYour: () =>
    "състоянията, които би получил, отиват при най-близкия ти слуга",
  healing: (p) => `${p.more ? "+" : "−"}${p.change} лечение`,
  weaponDamage: (p) => `${p.change}% щети от оръжие`,
  dealsDamage: (p) => `нанася ${p.more ? "+" : "−"}${p.change} щети`,
  noDeathPenalty: () => "без наказание за смърт",
  whenTheBearerDiesSoDoesIts: () => "когато носителят умре, умира и заклинателят му",
  alliesYouResurrectReturnWithHealthAnd: (p) =>
    `съюзниците, които възкресиш, се връщат с +${p.health} здраве и +${p.energy} енергия`,
  youDieTheBearerDiesWhenIt: (p) =>
    p.selfOnly ? "умираш, когато това свърши" : "носителят умира, когато това свърши",
  leavesAnExploitedCorpse: () => "оставя използван труп",
  takeFromPhysicalDamage: (p) => `понася ${p.sign}${p.amount} от физически щети`,
  elementalDamageTakenIsDamage: (p) =>
    `понасяните стихийни щети са ${damageNoun(p.elementalDamageTakenAs)}`,
  physicalDamageTakenIsDamage: (p) =>
    `понасяните физически щети са ${damageNoun(p.physicalDamageTakenAs)}`,
  physicalDamageDealtIsDamage: (p) =>
    `нанасяните физически щети са ${damageNoun(p.physicalDamageDealtAs)}`,
  elementalDamageDealtIsDamage: (p) =>
    `нанасяните стихийни щети са ${damageNoun(p.elementalDamageDealtAs)}`,
  takeFromSpiritsAttacks: (p) => `понася ${p.damageFromSpiritAttacks} от атаките на духове`,
  attacksAttacksDealDamage: (p) =>
    `${weaponAttacks(p.weapon)} нанасят ${damageNoun(p.attackDamageType)}`,
  attacksHaveArmorPenetration: (p) =>
    `атаките имат ${p.attackArmorPenetration}% пробиване на бронята`,
  attacksAttacksDealLessMoreDamage: (p) =>
    `${weaponAttacks(p.weapon)} нанасят с ${p.amount} ${p.delta < 0 ? "по-малко" : "повече"} щети`,
  and: () => " и ",
  immuneToAnd: (p) => `имунитет срещу ${p.names}`,
  setOnFire: () => "подпалване",
  or: () => " или ",
  cannotBeOr: (p) => `не може да бъде засегнат от: ${p.names}`,
  attacksFromAttacks: (p) =>
    `${p.adrenalineGain}${p.adrenalineGainFasterFrom === "attacks" ? " от атаки" : ""}`,
  yourEliteEliteSkillSUse: (p) =>
    `твоите ${p.skillType === "elite" ? "елитни умения" : pluralNoun(spaced(p.skillType))} използват атрибута ${p.name}`,
  uses: (p) => `използвания: ${spaced(p.skillType)}`,
  sUse: (p) => `следващите ${p.uses} ${pluralNoun(spaced(p.skillType))} използват`,
  yourNext: (p) => `следващото ти ${p.next} ${p.name}`,
  spellsTakeAsLongToCast: (p) => `заклинанията се правят ${p.castTimeMultiplier}× по-дълго`,
  skillsButAttacksTakeAsLongTo: (p) =>
    `уменията, които не са атаки, се активират ${p.skillActivationMultiplier}× по-дълго`,
  spellsAreInterruptedByAttacks: () => "заклинанията се прекъсват от атаки",
  slowerFaster: (p) => (p.attackDurationMultiplier > 1 ? "по-бавно" : "по-бързо"),
  attacksWhileWielding: (p) => `атакува с ${p.change}% ${p.way}${wielding(p.weapon)}`,
  conditionsYouApplyLastLongerWhileWielding: (p) =>
    `състоянията, които налагаш, траят с ${p.longer}% по-дълго${wielding(p.weapon)}`,
  enchantmentsYouMaintainCostTheUpkeep: (p) =>
    `поддържаните от теб омагьосвания струват ${p.upkeepMultiplier}× повече за поддръжка`,
  spellsThatCauseOvercastCauseMoreAs: (p) =>
    `заклинанията, които причиняват претоварване, причиняват с ${p.overcastSurcharge} повече при завършване`,
  arrowsMoveAsFast: (p) => `стрелите летят ${p.projectileSpeedMultiplier}× по-бързо`,
  cannotCastSpells: () => "не може да прави заклинания",
  cannotAttack: () => "не може да атакува",
  cannotUseResurrectionSkills: () => "не може да използва умения за възкресяване",
  cannotBeTheTargetOfEnemySpells: (p) =>
    p.whileCasting
      ? "не може да бъде цел на вражески заклинания, докато прави заклинание"
      : "не може да бъде цел на вражески заклинания",
  cannotBeTheTargetOfSpells: () => "не може да бъде цел на заклинания",
  hostileSpellsTargetingYouFail: () => "вражеските заклинания, насочени към теб, се провалят",
  attacksAgainstYouMiss: () => "атаките срещу теб пропускат",
  strippedOfAllEnchantmentsAndCannotBe: () =>
    "губи всички омагьосвания и не може да бъде омагьосан",
  cannotBeTheTargetOfEnchantments: () => "не може да бъде цел на омагьосвания",
  cannotUseShoutsOrChants: () => "не може да използва викове и песнопения",
  cannotUseSignets: () => "не може да използва печати",
  cannotBlockItsCasterSAttacks: () => "не може да блокира атаките на заклинателя си",
  cannotBeBlockedByBlindedFoes: () => "не може да бъде блокиран от ослепени врагове",
  cannotBlock: () => "не може да блокира",
  renewedForSecondsIfMovingAsIt: (p) =>
    `подновява се за ${sek(p.renewsWhileMoving)}, ако в момента на свършването се движи`,
  cannotBeKnockedDown: () => "не може да бъде повален",
  cannotBeKnockedDownByAFoe: () => "не може да бъде повален от враг",
  endsIfItPreventsAKnockdown: () => "свършва, когато предотврати поваляне",
  youDoNotSufferExtraDamageFrom: () => "не понасяш допълнителни щети от критични удари",
  cannotLandCriticalHits: () => "не може да нанася критични удари",
  immuneToCriticalHits: () => "имунитет срещу критични удари",
  spellsHaveDoubleTheDivineFavorBonus: (p) =>
    `заклинанията (${p.attribute}) имат двоен бонус от Божествена благосклонност`,
  attackSkillAttackSkills: (p) =>
    p.once
      ? p.attackSkillsOnly === true
        ? "атакуващо умение"
        : { all: "атака", melee: "атака в близък бой", projectile: "снаряд" }[p.against]
      : p.attackSkillsOnly === true
        ? "атакуващи умения"
        : { all: "атаки", melee: "атаки в близък бой", projectile: "снаряди" }[p.against],
  whileBelowHealth: (p) => ` под ${p.blockBelowHealth}% здраве`,
  whileUnderOr: (p) => ` под действието на ${p.value}`,
  fromFoesUnderOr: (p) => ` от врагове под действието на ${p.value}`,
  whileAttacking: (p) => (p.blockWhileAttacking ? " по време на атака" : ""),
  blocksTheNextChanceToBlock: (p) =>
    p.once
      ? `блокира следващия удар: ${p.what}${p.attacker}${p.below}${p.under}${p.attacking}`
      : `${p.chance}% шанс за блокиране: ${p.what}${p.attacker}${p.below}${p.under}${p.attacking}`,
  within: (p) => within(p.radius, p.radius2),
  alliesTo: (p) => `Съюзниците ${p.around} до ${p.bearer}: ${p.status}`,
  whileWielding: (p) => wielding(p.weapon),
  whileHoldingAWeaponOtherThan: (p) =>
    `, докато държиш оръжие, различно от ${NEEDED_WEAPON[p.not]}`,
  againstFoesThatAreNotMoving: (p) =>
    p.criticalChanceBonusVersus === undefined ? "" : " срещу врагове, които не се движат",
  criticalChance: (p) => `${p.chance}% шанс за критичен удар${p.holding}${p.versus}`,
  gainEnergyPerCriticalHit: (p) => `получава ${p.energyPerCritical} енергия за всеки критичен удар`,
  wheneverYouSuccessfullyLandACriticalHit: (p) =>
    `когато нанесеш критичен удар, получаваш ${p.healthPerCritical} здраве`,
  refreshesEveryTimeYouLandACritical: () => "подновява се при всеки критичен удар",
  theNextTimeYouLandACritical: (p) =>
    p.endsWhenFired
      ? "следващия път, когато нанесеш критичен удар"
      : "всеки път, когато нанесеш критичен удар",
  with: (p) => (p.weapon === undefined ? p.critical : `${p.critical} ${WITH_WEAPON[p.weapon]}`),
  removeStatusFromYourTarget: (p) =>
    p.kind === "remove-status"
      ? `${p.when}: ${lowerFirst(p.text)} от целта ти`
      : `${p.when}: ${lowerFirst(p.text)}`,
  ifOneIsRemovedYouLoseEnergy: (p) =>
    `ако едно бъде премахнато, губиш ${p.energyIfRemoved} енергия или това свършва`,
  endsAfterIncomingAttackS: (p) =>
    `свършва след ${p.endsAfterAttacks} ${plural(p.endsAfterAttacks2, "входяща атака", "входящи атаки")}`,
  endsAfterYourNextAttackSHit: (p) =>
    p.endsAfterAttackCount2 === 1
      ? "свършва след следващата ти атака, уцелила, пропуснала или блокирана"
      : `свършва след следващите ти ${p.endsAfterAttackCount} атаки, уцелили, пропуснали или блокирани`,
  noEffectWhileUnderOr: (p) => `без ефект под действието на ${p.suppressedWhileUnder}`,
  yourNextAttackSCannotBeBlocked: (p) =>
    p.unblockableAttacks2 === 1
      ? "следващата ти атака не може да бъде блокирана"
      : `следващите ти ${p.unblockableAttacks} атаки не могат да бъдат блокирани`,
  attacksCannotBeBlocked: (p) => `${weaponAttacks(p.weapon)} не могат да бъдат блокирани`,
  whileYouWieldAnAWeapon: (p) =>
    `докато държиш оръжие, което нанася ${damageNoun(p.weaponDamage)}, ${p.hit}`,
  forEachEnchantmentRemovedSCasterLoses: (p) =>
    `за всяко премахнато омагьосване (${p.name}) заклинателят на ${p.name2} губи ${p.percentOfMax}% от максималното си здраве`,
  with2: (p) => (p.weapon === undefined ? "" : ` ${WITH_WEAPON[p.weapon]}`),
  endsAfterHitS: (p) =>
    `свършва след ${p.count} ${p.count2 === 1 ? "попадение" : "попадения"}${p.how}`,
  spellSpells: (p) => (p.one ? "заклинание" : `${p.count} заклинания`),
  yourNextCostsCostLessEnergy: (p) =>
    `${p.one ? "следващото ти" : "следващите ти"} ${p.next} ${p.one ? "струва" : "струват"} с ${p.costReduction} енергия по-малко`,
  yourNextRechargesRechargeFaster: (p) =>
    `${p.one ? "следващото ти" : "следващите ти"} ${p.next} се ${p.one ? "презарежда" : "презареждат"} с ${p.rechargeFaster}% по-бързо`,
  forYourNext: (p) => `за следващите ти ${p.next}`,
  theirProjectilesMoveAsFast: (p) => `снарядите им летят ${p.projectileSpeedMultiplier}× по-бързо`,
  noOvercast: () => "без претоварване",
  spreadsToAdjacentCombatants: () => "прехвърля се на съседните бойци",
  nextAttackSkillDamage: (p) => `следващо атакуващо умение: ${p.condition}: +${p.more} щети`,
  attacks: () => "атакува",
  makesAMeleeAttack: () => "прави атака в близък бой",
  moves: () => "се движи",
  takesDamage: (p) => `понася ${p.damageTakenMultiplier}`,
  takesDamageFromTheNextAttack: (p) =>
    `понася ${damageTaken(p.attackDamageTakenMultiplier)} от следващата атака`,
  damageTaken2: (p) => `−${p.damageReduction} понасяни щети`,
  damageTakenPerRankOfAtMost: (p) =>
    `−${p.now} понасяни щети (${p.perRank} за всеки ранг на ${p.attribute}, най-много ${p.max})`,
  damageTakenMoreEachHit: (p) => `−${p.step} понасяни щети, с ${p.step} повече при всяко попадение`,
  theNextHitDealsLessDamage: (p) =>
    `следващото попадение нанася с ${p.nextDamageReduction} по-малко щети`,
  damageTakenWhileCastingS: (p) =>
    `−${p.amount} понасяни щети по време на: ${pluralNoun(spaced(p.skillType))}`,
  lessDamage: (p) => `с ${p.value}% по-малко ${damageNoun(p.type)}`,
  lessDamageFromFoesWithAHex: (p) =>
    `с ${p.fraction}% по-малко щети от врагове с проклятие (${p.name})`,
  lessDamageFromFoesSufferingFrom: (p) =>
    `с ${p.fraction}% по-малко щети от врагове под действието на ${p.name}`,
  damageTakenFromFoesWithLessHealth: (p) =>
    `−${p.damageReductionFromWeakerFoe} понасяни щети от врагове с по-малко здраве`,
  damageTakenFromFoesWithACondition: (p) =>
    `−${p.damageReductionFromConditionedFoe} понасяни щети от врагове със състояние`,
  lessDamageFromSpells: (p) => `с ${p.less}% по-малко щети от заклинания`,
  damageOverInASecondIsHealed: (p) => `щетите над ${p.cap} в секунда се лекуват`,
  physicalItsPhysicalDamageTheDamageIt: (p) =>
    p.from === "physical" ? "физическите му щети" : "щетите, които понася от атаки,",
  whichTakesLessOfIt: (p) => `, който понася с ${p.reduction} по-малко от тях`,
  goesToItsCaster: (p) => `${share(p.fraction)} от ${p.hits} отиват при заклинателя${p.less}`,
  theDamageYouTakeGoesToYour: (p) =>
    `${share(p.redirectsDamageToMinion)} от понасяните щети отиват при най-близкия ти слуга`,
  damageFromASingleHitIsCapped: (p) =>
    `щетите от едно попадение са ограничени до ${p.maxDamageFractionPerHit}% от максималното здраве`,
  eachHitItCapsCostsTheCaster: (p) =>
    `всяко така ограничено попадение струва на заклинателя ${p.casterEnergyPerReduction} енергия, а ефектът свършва, когато не може да плати`,
  damageFromASingleAttackIsCapped: (p) =>
    `щетите от една атака са ограничени до ${p.attackDamageCapFraction}% от максималното здраве`,
  lifeStolen: (p) => `−${p.lifeStealReduction} откраднато здраве`,
  yourHealthSacrificesAreLarger: (p) =>
    `жертвите ти на здраве са с ${p.sacrificeMultiplier}% по-големи`,
  knockdownsLastAtLeastS: (p) => `повалянията траят поне ${p.knockdownMinSeconds} с`,
  itsSpiritLosesHealthEachTime: (p) => `духът му губи ${p.sourceLosesHealth} здраве всеки път`,
  reappliedAsItWouldEndWhileYou: (p) =>
    `налага се отново, когато би свършило, докато ${p.selfOnly ? "имаш" : "има"} друго проклятие`,
  chantsAndShoutsLastLongerOnIt: (p) =>
    `песнопенията и виковете върху него траят с ${p.longer}% по-дълго`,
  attacksDealLessMoreDamage: (p) =>
    `атаките нанасят с ${p.attackDamageDelta} ${p.attackDamageDelta2 < 0 ? "по-малко" : "повече"} щети`,
  movesFaster: (p) => `движи се с ${p.moveSpeedMultiplier}% по-бързо`,
  healthRegenerationDegeneration: (p) =>
    `${p.healthPips} ${p.healthPips2 > 0 ? "регенерация" : "дегенерация"} на здравето`,
  armor: (p) => `${p.armorModifier} броня`,
  attacksFaster: (p) => `атакува с ${p.value}% по-бързо`,
  aOr: (p) => categoryIds(p.categories),
  listComma: () => ", ",
  whileUnderOr2: (p) => `под действието на ${p.under}: ${p.gains}`,
  once: () => "веднъж",
  times: (p) => `${p.stat} пъти`,
  endsAfterItTakesEffect: (p) => `свършва, след като подейства ${p.times}`,
  theNextHexFailsAndItsCaster: (p) =>
    `следващото проклятие се проваля, а заклинателят му понася ${p.damage} щети`,
  theNextSpellItCastsAtFoe: (p) =>
    `следващото заклинание, което направи срещу ${p.on === "foe-targeted" ? "враг" : "съюзник"}, се проваля: ${p.what}`,
  theNextTouchSkillsUsedAgainstYou: (p) =>
    `следващите ${p.failsFoeTouchSkills} умения с докосване, използвани срещу теб, се провалят`,
  foesWithinFoes: (p) =>
    p.area === undefined ? `враговете в радиус ${p.radius}` : `враговете ${p.area}`,
  moreEachSecond: (p) => `, с ${p.growth} повече всяка секунда`,
  eachSecondItAndTakeDamage: (p) =>
    `всяка секунда ${p.hitsBearer ? "той и " : ""}${p.foes} понасят ${p.damage} ${damageOf(p.kind)}${p.more}`,
  second: () => "секунда",
  seconds2: (p) => `${p.every} ${plural(p.every, "секунда", "секунди")}`,
  everySecondSeconds: (p) =>
    p.value === "секунда" ? `всяка секунда: ${p.what}` : `на всеки ${p.value}: ${p.what}`,
  itsSpiritLosesHealthForEachOne: (p) => `духът му губи ${p.amount} здраве за всяка ранена цел`,
  itsSpiritLosesHealthForEachOne2: (p) =>
    `духът му губи ${p.amount} здраве за всяка излекувана цел`,
  everyAttack: () => "всяка атака",
  theNextAttack: () => "следващата атака",
  theNextAttacks: (p) => `следващите ${p.times} атаки`,
  typelessAsDamage: (p) => (p.type === "typeless" ? "" : ` като ${damageNoun(p.type)}`),
  ofTheDamageOfThatHitIt: (p) =>
    `${p.share}% от щетите от ${p.attacks}, които го уцелят, се връщат на нападателя${p.kind}, до ${p.max}`,
  eachAttackItLandsHasAChance: (p) =>
    `всяко негово попадение има ${p.chance}% шанс вместо това да нанесе щетите на него самия, до ${p.max}`,
  theNextDamageOrLifeStealHeals: (p) =>
    `следващите щети или кражба на здраве вместо това лекуват със същото, до ${p.reversesNextDamage}`,
  theNextDamageIsNegatedAndIts: (p) =>
    `следващите щети се анулират и вместо това ги понася източникът им, до ${p.cap}`,
  meleeAttacksNeitherHitNorFailTo: (p) =>
    `атаките в близък бой нито уцелват, нито пропускат, а вместо това нанасят по ${p.damage} щети`,
  allDamageHealsForThatMuchInstead: (p) =>
    `всички щети вместо това лекуват със същото, до ${p.cap} на попадение`,
  theNextDamageOrLifeStealThat: (p) =>
    `следващите щети или кражба на здраве, които биха ${p.selfOnly ? "те" : "го"} убили, се анулират`,
  whenOneAllySIsSpentIt: () =>
    "когато се изразходва при един съюзник, свършва и при всички останали",
  gainMoreStrikeStrikesOfAdrenalinePer: (p) =>
    `трупа с ${p.extraStrikesPerHit} ${plural(p.extraStrikesPerHit2, "удар", "удара")} адреналин повече за попадение`,
  skillsRechargeFaster: (p) => `уменията се презареждат с ${p.skillRechargeFaster}% по-бързо`,
  skillsCostMoreLessEnergy: (p) =>
    `уменията струват с ${p.change}% ${p.change2 > 0 ? "повече" : "по-малко"} енергия`,
  spellsAndBindingRitualsRechargeFaster: (p) =>
    `заклинанията и обвързващите ритуали се презареждат с ${p.faster}% по-бързо`,
  spellsRechargeFaster: (p) => `заклинанията се презареждат с ${p.spellRechargeFaster}% по-бързо`,
  bindingRitualsRechargeFaster: (p) =>
    `обвързващите ритуали се презареждат с ${p.faster}% по-бързо`,
  enchantmentsRechargeFaster: (p) =>
    `омагьосванията (${p.name}) се презареждат с ${p.faster}% по-бързо`,
  hexTheTargetSYour: (p) => (p.category === "hex" ? "неговите" : "твоите"),
  skillsHaveArmorPenetration: (p) => `уменията (${p.name}) имат ${p.pierce}% пробиване на бронята`,
  yourTheBearerSSkillsCannotBe: (p) =>
    `${p.selfOnly ? "уменията ти" : "уменията на носителя"} не могат да бъдат прекъснати`,
  theNextTimeYouWouldBeInterrupted: () =>
    "следващия път, когато би бил прекъснат, това не се случва",
  youCannotBeInterruptedEachTimeYou: (p) =>
    `не можеш да бъдеш прекъснат; всеки път, когато това би станало, губиш ${p.amount} енергия или това свършва`,
  youCannotBeInterruptedEachTimeYou2: (p) =>
    `не можеш да бъдеш прекъснат; всеки път, когато това би станало, губиш 1 омагьосване (${p.profession}) или това свършва`,
  conditionsOnExpireFaster: (p) => `състоянията върху ${p.bearer} изтичат ${p.faster} по-бързо`,
  hexesOnExpireFaster: (p) => `проклятията върху ${p.bearer} изтичат с ${p.faster}% по-бързо`,
  theNextHexOnLastsLonger: (p) =>
    `следващото проклятие ${p.of} върху ${p.bearer} трае с ${p.longer} по-дълго`,
  hexesCastOnTakeAsLongTo: (p) => `проклятията върху ${p.bearer} се правят ${p.times}× по-дълго`,
  otherAlliesSpellsOnTakeAsLong: (p) =>
    `заклинанията на другите съюзници върху ${p.bearer} се правят ${p.times}× по-дълго`,
  yourSpellsOnTakeAsLongTo: (p) =>
    `твоите заклинания върху ${p.bearer} се правят ${p.times}× по-дълго`,
  enchantmentsCastOnCostLessEnergyMinimum: (p) =>
    `омагьосванията върху ${p.bearer} струват с ${p.less} енергия по-малко, поне 1`,
  hitsWithAnAttack: () => "уцелва с атака",
  failsToHit: () => "не уцелва",
  hitsWithAnAttackSkill: () => "уцелва с атакуващо умение",
  skillEffectEndsIfYouUseA: (p) =>
    p.selfOnly || p.category === "skill-effect"
      ? "свършва, когато използваш умение"
      : "свършва, когато носителят използва умение",
  endsIfYouUseAnAdrenalSkill: () => "свършва, когато използваш адреналиново умение",
  endsIfYouUseANonAdrenal: () => "свършва, когато използваш умение без адреналин",
  endsIfYouUseANonSkill: (p) => `свършва, когато използваш умение, което не е ${p.kind}`,
  endsIfYouUseAnAttackSkill: () => "свършва, когато използваш атакуващо умение",
  endsIfYouUseASkillOn: () => "свършва, когато използваш умение върху него",
  endsIfYouUseASkillThat: (p) =>
    `свършва, когато използваш умение, което не е ${p.NEXT_SKILL_KIND}`,
  hexHexedEnchanted: (p) => (p.category === "hex" ? "прокълнат" : "омагьосан"),
  becomesOr: (p) => `стане ${p.gained}`,
  theBearerIsDestroyedWhenItExpires: () => "носителят се унищожава, когато изтече",
  theMinionsYouItTookBecomeMasterless: (p) =>
    `слугите, които ${p.selfOnly ? "си взел" : "е взел"}, остават без господар, когато това свърши`,
  whenTheBearerDiesRisesWhereIt: (p) =>
    p.masterless === true
      ? `когато носителят умре, на мястото му се надига ${p.stands} без господар`
      : `когато умре, на мястото му се надига ${p.stands}`,
  composedKindBoundWhenOn: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.on],
  endsIfItEndsIfYou: (p) =>
    p.onFoe ? `свършва, когато ${p.when}` : `свършва, когато ${secondPerson(p.when)}`,
  all: (p) => (p.once && p.against === "all" ? blockAnswer(p.text) : p.text),
  whileHoldingAnItem: (p) =>
    p.onlyWhileHoldingItem && !p.holdingSaid ? `${p.stats}, докато държи предмет` : p.stats,
  composedIndexText: (p) => (p.index === 0 ? p.text : capitalize(p.text)),
  listSentence: () => ". ",
  physicalAttacks: (p) =>
    p.weapon !== undefined
      ? weaponAttacks(p.weapon)
      : p.physicalOnly
        ? "физическите атаки"
        : "атаките",
  attackSkillsPhysicalAttacks: (p) => (p.attackSkillsOnly ? attackSkills(p.weapon) : p.value),
  foesYourHitGetFor: (p) =>
    `враговете, уцелени от ${yours(p.attacks)}, получават ${p.statusName} за ${p.durationSeconds}`,
  foesYourHitTake: (p) => `враговете, уцелени от ${yours(p.attacks)}, понасят ${p.riderDamage}`,
  foesYourHitLose: (p) =>
    `враговете, уцелени от ${yours(p.attacks)}, губят ${p.count} ${categoryNoun(p.count2, p.category)}`,
  andSoDoFoesAdjacentToThem: (p) => `${p.pop}, както и съседните им врагове`,
  stealUpToHealth: (p) => `${p.attacks} крадат до ${p.amount} здраве`,
  yourPetSAttacksHealYouFor: (p) => `атаките на питомеца ти те лекуват с ${p.amount}`,
  yourInterruptFoesTheyHit: (p) => `${yours(p.attacks)} прекъсват уцелените врагове`,
  your: (p) => `${yours(p.attacks)}: ${p.text}`,
  attackSkillsPhysicalAttacks2: (p) =>
    p.attackSkillsOnly
      ? attackSkills(p.weapon)
      : p.weapon === undefined
        ? "физическите атаки"
        : weaponAttacks(p.weapon),
  foesThatBlockYourGetFor: (p) =>
    `враговете, които блокират ${yours(p.attacks)}, получават ${p.statusName} за ${p.durationSeconds}`,
  foesThatBlockYour: (p) => `враговете, които блокират ${yours(p.attacks)}: ${lowerFirst(p.text)}`,
  damage: (p) => `${p.amount} ${damageNoun(p.type)}`,
  physical: () => "физически",
  elemental: () => "стихийни",
  armor2: () => "броня",
  listSpace: () => " ",
  listColon: () => ": ",
  fullStop: () => ".",
  againstProjectileAttacks: (p) =>
    p.projectile ? `${kindedArmor(p.text)} срещу атаки от разстояние` : kindedArmor(p.text),
  thatAllyIsHealedFor: (p) => `този съюзник бива излекуван с ${p.amount}`,
  youLoseItsCasterLoses: (p) => (p.bearerIsCaster ? "губиш" : "заклинателят му губи"),
  energy2: (p) => `${p.who} ${p.amount} енергия`,
  orSpell: (p) => `заклинание ${p.value}`,
  wheneverYouCastItCastsAnA: (p) =>
    `всеки път, когато ${p.bearerIsCaster ? "правиш" : "прави"} ${compound(p.spell)} върху съюзник, ${p.value}`,
  composedKindBoundWhenEvent: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.event],
  youOrItOr: (p) => (p.bearerIsCaster ? p.phrases : p.phrases2),
  whenItOrOrAtOnce: (p) =>
    p.length === 0 ? p.death : `когато ${p.others}, или веднага ${p.death}`,
  whenItOr: (p) => `когато ${p.on}`,
  composedBearerIsCaster: (p) => (p.bearerIsCaster ? YOUR_NEXT_SKILL : NEXT_SKILL),
  theNextTime: (p) => `следващия път, когато ${p.doer}`,
  composedEventWhenOf: (p) =>
    p.event === "bearer-hits"
      ? "уцелят"
      : p.event === "bearer-fails-to-hit"
        ? "не уцелят"
        : p.whenOf,
  wheneverYourArrowsOr: (p) => `всеки път, когато стрелите ти ${p.on}`,
  wheneverOnACreatureWithLessHealth: (p) =>
    `всеки път, когато ${p.doer}${p.victimHasLessHealth === undefined ? "" : " създание с по-малко здраве"}`,
  and2: () => " и ",
  andAnd: (p) => (p.when === undefined ? p.each : `${p.when}: ${p.each}`),
  youItAnd: (p) => `${p.when}: ${p.bearerIsCaster ? "ти" : "той"} и ${p.answer}`,
  youAndAllPartyMembersAreHealed: (p) =>
    `${DROPPED}: ти и всички членове на групата бивате излекувани с ${p.healed}`,
  composedWhat: (p) => `${DROPPED}: ${p.what}`,
  meleeHitsWithAMeleeAttackHits: (p) =>
    p.weapon === "melee" ? "уцелва с атака в близък бой" : `уцелва ${WITH_WEAPON[p.weapon]}`,
  meleeIsHitByAFoeS: (p) =>
    p.weapon === "melee"
      ? "е уцелен от вражеска атака в близък бой"
      : `е уцелен от вражеска атака ${WITH_WEAPON[p.weapon]}`,
  with3: (p) => `${TRIGGER_WHEN[p.event]} ${WITH_WEAPON[p.weapon]}`,
  youGainEnergy: (p) => `получаваш ${p.amount} енергия`,
  allYourSkillsAreRecharged: () => "всичките ти умения се презареждат",
  yourPartyIsHealedFor: (p) => `групата ти бива излекувана с ${p.amount}`,
  takeDamage: (p) => `${lowerFirst(p.upTo)} понасят ${p.amount} ${damageNoun(p.type)}`,
  areHealedFor: (p) => `${lowerFirst(p.upTo)} биват излекувани с ${p.amount}`,
  composedUpToText: (p) => `${lowerFirst(p.upTo)}: ${lowerFirst(p.text)}`,
  ifTargetFoeDiesWhileHexedWith: (p) =>
    p.bearerIsFoe
      ? "ако вражеската цел умре, докато е под това проклятие"
      : "ако съюзникът умре, докато е под това омагьосване",
  and3: (p) => `${p.who}, ${p.flatMap}`,
  hasASpellInterrupted: () => "бива прекъснат, докато прави заклинание",
  isStruckForDamageWhileUsingA: (p) =>
    `бива ударен и понася ${damageNamed(p.damageType)}, докато използва умение`,
  takesDamageFromAFoe: (p) => `понася ${damageNamed(p.damageType)} от враг`,
  takesMoreThanDamageFromAFoe: (p) => `понася над ${p.minDamage} щети от враг`,
  hasItsHealthDroppedBelowByDamage: (p) => `пада под ${p.healthBelow}% здраве заради щети`,
  isMoreThanFromYou: (p) => `е на повече от ${p.apartBeyond} от теб`,
  hitsWithAAttack: (p) => `уцелва с ${CHAIN_ARTICLED[p.chainRole]}`,
  isHitByAnAttackAAttack: (p) =>
    `е уцелен от ${p.role === undefined ? "атака" : CHAIN_ARTICLED[p.role]} на заклинателя си`,
  blocksAAttack: (p) =>
    `блокира ${p.blocked === "melee" ? "атака в близък бой" : p.blocked === "projectile" ? "атака от разстояние" : p.blocked}`,
  losesAEnchantment: (p) => `губи омагьосване (${p.name})`,
  hex2: (p) => compound(`${p.scopeAdjective} проклятие`),
  appliesAnAToAFoe: (p) => `налага ${compound(p.words)} на враг`,
  spell: (p) => (p.type === undefined ? "заклинание" : typeName(p.type)),
  onAllyAnAllyAFoe: (p) => ` върху ${p.targets === "ally" ? "съюзник" : "враг"}`,
  castsAnA: (p) => `прави ${compound(p.words)}${p.on}`.trim(),
  non: (p) => `не-${TYPE_STEM[p.notType]}`,
  elite: () => "елитно",
  adrenal: () => "адреналиново",
  skill: () => "умение",
  isTargetedByYour: (p) => `е цел на твое ${compound(p.words)}`,
  on: (p) => (p.targets === undefined ? "" : `, насочено към ${TARGETS_WORDS[p.targets]}`),
  usesAnA: (p) => `използва ${compound(p.words)}${p.on}`.trim(),
  health2: (p) => `${p.amount} здраве`,
  energy3: (p) => `${p.amount} енергия`,
  takeDamage2: (p) => `понасят ${p.amount} ${damageNoun(p.type)}`,
  loseAllAllS: (p) =>
    `губят ${p.value} ${p.count === 1 ? CATEGORY[p.category].one : CATEGORY[p.category].many}`,
  all2: (p) => `всички ${p.side}`,
  upTo: (p) => `до ${p.maxTargets} ${p.side}`,
  withinOfThatCreature: (p) =>
    AREA_AROUND_CREATED.get(p.radius) ?? `в радиус ${p.radius2} от това създание`,
  gain: (p) => `получават ${p.answer}`,
  youGain: (p) => `${p.when}: ${p.gains ? `получаваш ${p.answers}` : p.answers}`,
  onIt: () => "върху него",
  damageOnIt: (p) => `${p.value}${p.amount} ${damageNoun(p.type)} ${p.perCount}`,
  composedWhenWhat: (p) => `${p.when}: ${p.what}`,
  itsAdjacentAllies: () => "съседните му съюзници",
  itsAlliesWithin: (p) => `съюзниците му ${p.area ?? `в радиус ${p.radius}`}`,
  itsAdjacentAlliesItsAlliesWithin: (p) =>
    !p.bearerIsFoe ? `${lowerFirst(p.foesWithin)}${p.only}` : p.value,
  bearerBlocksMeleeMeleeProjectile: (p) =>
    p.on === "bearer-blocks-melee" ? "в близък бой" : "от разстояние",
  whenYouBlockYouAndAlliesAre: (p) =>
    `когато блокираш, ти и съюзниците ${p.area} бивате излекувани с ${p.amount}`,
  eachBlockCostsYouEnergyOrThis: (p) =>
    `всяко блокиране ти струва ${p.amount} енергия или това свършва`,
  youGainEnergyForEachSuccessfulAttack: (p) =>
    `получаваш ${p.amount} енергия за всяка успешно блокирана атака ${p.kind}`,
  wheneverYouBlockAAttackThisWay: (p) =>
    `всеки път, когато блокираш така атака ${p.kind}, нападателят понася ${p.amount} ${damageNoun(p.type)}`,
  withinOfYouFoes: (p) => `Враговете ${AREA_TEXT.get(p.radius) ?? `в радиус ${p.radius2} от теб`}`,
  ifYouBlockAAttackSufferFrom: (p) =>
    `когато блокираш атака ${p.kind}, ${lowerFirst(p.foes)} получават ${p.statusName} за ${sek(p.resolveMagnitudeAtRanks)}`,
  ifYouBlockAAttack: (p) =>
    `когато блокираш атака ${p.kind}, ${lowerFirst(p.foes)}: ${lowerFirst(p.text)}`,
  stealsHealthFromThatFoe: (p) => `краде ${p.amount} здраве от този враг`,
  loses: (p) => `губи ${countWord(p.count)} ${categoryNoun(p.count2, p.category)}`,
  itTakesDamage: (p) => `понася ${p.amount} ${damageNoun(p.type)}`,
  takeDamage3: (p) => `${p.splashed} понасят ${p.amount} ${damageNoun(p.type)}`,
  thatAttackIsInterruptedAndAnd: (p) => `${p.when}, тази атака се прекъсва и ${p.hurt}`,
  itIsInterruptedAndYouLoseEnergy: (p) =>
    `${p.when}, то се прекъсва и губиш ${p.amount} енергия или това свършва`,
  ofThatSkillSBaseEnergyCost: (p) => `${p.share} от основната цена в енергия на това умение`,
  energy4: (p) => `${p.amount} енергия`,
  youAreHealedAreHealedIsHealed: (p) =>
    p.bearerIsCaster && p.length === 0
      ? "биваш излекуван"
      : p.bearerIsCaster
        ? "биват излекувани"
        : "бива излекуван",
  forOfThatSkillSEnergyCost: (p) => `${p.healed} с ${p.share} от цената в енергия на това умение`,
  forWord: (p) => `${p.healed} с ${p.amount}`,
  plus: () => " плюс ",
  youGainGainsPlus: (p) => `${p.bearerIsCaster ? "получаваш" : "получава"} ${p.gains}`,
  theNearestOf: (p) => `най-близкият от ${definite(p.splashed)}`,
  upTo2: (p) => `до ${p.maxTargets} ${p.splashed}`,
  itAndLoseEnergy: (p) => `той и ${p.others} губят ${p.amount} енергия`,
  bearerFoesFoesOtherFoes: (p) => (p.to === "bearer-foes" ? "враговете" : "другите врагове"),
  inTheAreaSufferItToo: (p) => `${p.who} в района също са засегнати`,
  ifASpellItThatSkill: (p) =>
    p.spellsOnly ? "ако е заклинание, онова заклинание" : "онова умение",
  takesThisSkillSSlotForSeconds: (p) =>
    `${p.which} заема мястото на това умение за ${sek(p.seconds)}`,
  youEnterTheSameStance: () => "заемаш същата стойка",
  youLoseEnergyOrThisEnds: (p) => `губиш ${p.amount} енергия или това свършва`,
  thatAttackIsInterrupted: (p) => `${p.when}, тази атака се прекъсва`,
  takes: (p) => `понася ${p.dealt} ${p.when}`,
  bearerFatalDamageNegatedAnd: (p) => (p.on === "bearer-fatal-damage-negated" ? "и" : `${p.when},`),
  theFoeWhoDealtItTakesDamage: (p) =>
    `${p.then} врагът, който ги е нанесъл, понася ${p.amount} ${damageNoun(p.type)}`,
  thatAttackerIsHealedFor: (p) => `${p.when}, този нападател бива излекуван с ${p.amount}`,
  bearerGainsEnchantmentEnchantmentHexOrEnchantment: (p) =>
    p.on === "bearer-gains-enchantment" ? "омагьосването" : "проклятието или омагьосването",
  theCasterOfThatTakesDamage: (p) =>
    `${p.when}, заклинателят на ${p.gained} понася ${p.amount} ${damageNoun(p.type)}`,
  theHealerTakesDamage: (p) => `${p.when}, лечителят понася ${p.amount} ${damageNoun(p.type)}`,
  ofThatTarget: (p) => `${lowerFirst(p.upTo)} на тази цел ${p.what}${p.paid}`,
  healsItsCasterFor: (p) => `лекува заклинателя си с ${p.amount}, ${p.when}`,
  itsCasterGainsEnergy: (p) => `заклинателят му получава ${p.amount} енергия, ${p.when}`,
  theNextSkillYouUseItUses: (p) =>
    `следващото умение, което ${p.bearerIsCaster ? "използваш" : "използва"}, се презарежда с ${sek(p.seconds)} по-дълго`,
  itsCasterStealsHealth: (p) => `заклинателят му краде ${p.amount} здраве, ${p.when}`,
  theNearestOfTakes: (p) => `най-близкият от ${definite(p.allies)} понася`,
  take: (p) => `${p.allies} понасят`,
  upToTake: (p) => `до ${p.maxTargets} ${p.allies} понасят`,
  composedAlliesText: (p) => `${p.allies}: ${lowerFirst(p.text)}`,
  onAFoe: (p) => `${p.when} върху враг`,
  adjacentToYou: () => "в съседство с теб",
  withinAroundYou: (p) => `${p.area ?? `в радиус ${p.radius}`} около теб`,
  otherAdjacentToYouWithinAroundYou: (p) =>
    `${p.includesCentre === true ? definite(SPLASH_SIDE[p.hits]) : `другите ${SPLASH_SIDE[p.hits]}`} ${p.value}`,
  takeDamage4: (p) => `${p.yours}, ${p.reached} понасят ${p.amount} ${damageNoun(p.type)}`,
  composedYoursReachedText: (p) => `${p.yours}, ${p.reached}: ${lowerFirst(p.text)}`,
  composedBearerIsCasterSaid: (p) =>
    p.bearerIsCaster ? yourCondition(p.said) : p.said.replace(/^Ако целта/, "Ако"),
  composedWhenConditionText: (p) => `${p.when}, ${p.condition}: ${lowerFirst(p.text)}`,
  bearer: (p) => lowerFirst(p.target === "bearer" ? p.bearer : p.text),
  nextAttackSkill: (p) => `следващо атакуващо умение: ${p.statusName} ${p.durationSeconds}`,
  nextAttackSkill2: (p) => `следващо атакуващо умение: ${p.text}`,
  skillTargetAroundItsTarget: (p) => (p.at === "skill-target" ? " (около целта му)" : ""),
  withYourNext: (p) => `при следващото ти ${p.next}${p.around}: ${lowerFirst(p.text)}`,
  costsCostEnergy: (p) => `${p.one ? "струва" : "струват"} ${p.energyBase} енергия`,
  costsCostLessEnergy: (p) =>
    `${p.one ? "струва" : "струват"} с ${p.energyPercentOff} енергия по-малко`,
  costsCostLessEnergyMinimum: (p) =>
    `${p.one ? "струва" : "струват"} с ${p.energyDiscount} енергия по-малко (поне ${p.energyFloor})`,
  costsCostMoreEnergy: (p) =>
    `${p.one ? "струва" : "струват"} с ${p.energySurcharge} енергия повече`,
  castsCastInstantly: (p) => `${p.one ? "се прави" : "се правят"} мигновено`,
  castsCastFaster: (p) => `${p.one ? "се прави" : "се правят"} ${p.activationMultiplier} по-бързо`,
  takesTakeAsLongToCast: (p) =>
    `${p.one ? "се прави" : "се правят"} ${p.activationMultiplier}× по-дълго`,
  castsCastFaster2: (p) =>
    `${p.one ? "се прави" : "се правят"} с ${p.activationSecondsLess} по-бързо`,
  rechargesRechargeFaster: (p) =>
    `${p.one ? "се презарежда" : "се презареждат"} ${p.rechargeFaster} по-бързо`,
  rechargesRechargeSlower: (p) =>
    `${p.one ? "се презарежда" : "се презареждат"} ${p.rechargeSlower} по-бавно`,
  lastsLastLongerShorter: (p) =>
    `${p.one ? "трае" : "траят"} ${p.durationMultiplier} ${p.durationMultiplier2 > 1 ? "по-дълго" : "по-кратко"}`,
  healsHealLessMoreNotTheDivine: (p) =>
    `${p.one ? "лекува" : "лекуват"} с ${p.value} ${p.healMultiplier < 1 ? "по-малко" : "повече"}${p.sparesDivineFavor ? ", без бонуса от Божествена благосклонност" : ""}`,
  isAreNotEasilyInterrupted: (p) => `${p.one ? "не се прекъсва" : "не се прекъсват"} лесно`,
  overcastYouBy: (p) => `ти причиняват ${p.overcastPerUse} претоварване`,
  andAttack: (p) =>
    p.chainRoles
      .replace(/\boff-hand\b/g, "атаки с другата ръка")
      .replace(/\bdual\b/g, "двойни атаки")
      .replace(/\blead\b/g, "водещи атаки"),
  attackSkillSkill: (p) =>
    p.weapon !== undefined
      ? `атакуващо умение ${WEAPON_WORD[p.weapon]}`
      : p.type === undefined
        ? "умение"
        : spaced(p.type),
  hexHexesS: (p) => (p.one ? p.kind : pluralNoun(p.kind)),
  thatTargetsAFoeThatTargetA: () => "насочено към враг",
  thatTargetsYouThatTargetYou: () => "насочено към теб",
  halfRanged: () => "с половин обхват",
  notFlashEnchantments: (p) => (p.notFlash ? " (без светкавичните омагьосвания)" : ""),
  whileHoldingAnItem2: (p) => (p.whileHoldingItem ? "докато държиш предмет, " : ""),
  nextNext: (p) =>
    p.one
      ? `следващото ${p.whose === "твоите" ? "ти" : "му"}`
      : `следващите ${p.whose === "твоите" ? "ти" : "му"} ${p.uses}`,
  cannotBeInterrupted: () => "не може да бъде прекъснато",
  cannotBeBlocked: () => "не може да бъде блокирано",
  costsLessEnergy: (p) => `струва с ${p.energyDiscount} енергия по-малко`,
  castsInstantly: () => "се прави мигновено",
  rechargesInstantly: () => "се презарежда мигновено",
  s2: (p) => `${p.value} с`,
  takesSLongerToRecharge: (p) => `се презарежда с ${p.extraRechargeSeconds} по-дълго`,
  yourNextAnd: (p) => `следващото ти ${p.NEXT_SKILL_KIND} ${p.does}`,
  youLoseAllEnergyAsItIs: () => "губиш цялата си енергия, докато го правиш",
  youGainOfItsEnergyCost: (p) => `получаваш ${p.energyGainOfCost} от цената му в енергия`,
  itRechargesFaster: (p) => `се презарежда с ${p.fraction}% по-бързо`,
  rechargesInstantly2: (p) => `${p.name} се презарежда мигновено`,
  forYourNextSkill: () => "за следващото ти умение",
  ifItIsAAnd: (p) => `ако е ${p.kind}, ${p.does}`,
  suffer: (p) => `получават ${p.sufferedWhat}`,
  forWord2: (p) => `${p.statusName} за ${p.durationSeconds} (${p.status})`,
  a: (p) => `${CATEGORY[p.category].one} (${compound(p.owners)})`,
  ifItInterruptsASkill: () => "Ако прекъсне умение",
  ifThatActionWasASpell: () => "Ако това действие е било заклинание",
  ifThatActionWasAnAttack: () => "Ако това действие е било атака",
  ifItKillsTheTarget: () => "Ако убие целта",
  ifItResurrects: () => "Ако възкреси",
  ifASpiritDiedInThisWay: () => "Ако по този начин е умрял дух",
  ifWasRemoved: (p) => `Ако е премахнато ${CATEGORY[p.category].one}`,
  ifItRemoves: (p) => `Ако премахне ${aCategory(p.category)}`,
  ifTargetIsBelowHealth: (p) => `Ако целта има по-малко от ${p.fraction}% здраве`,
  ifTargetIsAboveHealth: (p) => `Ако целта има повече от ${p.fraction}% здраве`,
  ifYouHaveLessThanHealth: (p) => `Ако имаш по-малко от ${p.fraction}% здраве`,
  ifYouHaveLessHealthThanYour: () => "Ако имаш по-малко здраве от питомеца си",
  ifYourPetHasLessHealthThan: () => "Ако питомецът ти има по-малко здраве от теб",
  ifItFollowsOffHandAnOff: (p) => `Ако следва ${CHAIN_ARTICLED[p.role]}`,
  ifTargetHas: (p) => `Ако целта има ${p.filteredCategory}`,
  ifTargetHasOr: (p) => `Ако целта има ${p.categories}`,
  ifYouHave: (p) => `Ако имаш ${aCategory(p.category)}`,
  ifYouHaveA: (p) => `Ако имаш ${CATEGORY[p.category].one} (${p.name})`,
  other: (p) => (p.excluding === undefined ? "" : "друго "),
  ifYouHaveNo: (p) => `Ако нямаш ${noOther(p.category, p.other, CATEGORY[p.category].one)}`,
  ifYouHaveNo2: (p) =>
    `Ако нямаш ${noOther(p.category, p.other, `${CATEGORY[p.category].one} (${p.name})`)}`,
  ifTargetIsCastingASpellOr: (p) =>
    p.orChant === true ? "Ако целта прави заклинание или песнопение" : "Ако целта прави заклинание",
  ifTargetIsUsingASkill: () => "Ако целта използва умение",
  ifTargetHasNoOtherHex: (p) => `Ако целта няма друго проклятие (${p.name})`,
  ifTargetIsNotAdjacentToAny: () => "Ако целта не е в съседство с никой съюзник",
  ifTargetIsNotNearAnyAllies: () => "Ако целта няма съюзници наблизо",
  ifTargetHasNoAlliesWithin: (p) => `Ако целта няма съюзници в радиус ${p.radius}`,
  ifTargetIsNearAnyOfYour: () => "Ако целта е близо до някой от съюзниците ти",
  ifAnyOfYourAlliesIsWithin: (p) => `Ако някой от съюзниците ти е в радиус ${p.radius} от целта`,
  ifTargetIsWithinEarshot: () => "Ако целта е в обсега на гласа",
  ifTargetIsWithinOfYou: (p) => `Ако целта е в радиус ${p.radius} от теб`,
  ifTargetIsNotMoving: () => "Ако целта не се движи",
  ifTargetIsKnockedDown: () => "Ако целта е повалена",
  ifTargetIsMoving: () => "Ако целта се движи",
  ifTargetIsAFoe: () => "Ако целта е враг",
  ifTargetIsMovingFasterThanNormal: () => "Ако целта се движи по-бързо от обичайното",
  ifAnyFoeIsKnockedDownIf: (p) =>
    p.knockedDown === true ? `Ако враг ${p.where} е повален` : `Ако има враг ${p.where}`,
  ifYouHitOrMoreFoes: (p) => `Ако уцелиш поне ${p.atLeast} врагове`,
  ifNumberOrMore: (p) => `Ако броят на ${definite(p.countAll)} е поне ${p.atLeast}`,
  ifAreNoMoreThan: (p) => `Ако ${definite(p.countAll)} не са повече от ${definite(p.countAll2)}`,
  ifTargetHas2: (p) => `Ако целта е под действието на ${p.statusName}`,
  ifTargetDoesNotHave: (p) => `Ако целта не е под действието на ${p.statusName}`,
  ifYouHaveMoreEnergyThanTarget: () => "Ако имаш повече енергия от целта",
  ifYouHaveLessThanEnergy: (p) => `Ако имаш по-малко от ${p.amount} енергия`,
  ifYouAreOvercast: () => "Ако си претоварен",
  ifYouWield: (p) => `Ако държиш ${NEEDED_WEAPON[p.weapon]}`,
  ifYouHoldAShield: () => "Ако държиш щит",
  ifYouAreHoldingAnItem: () => "Ако държиш предмет",
  ifTargetHasLessHealthThanYou: () => "Ако целта има по-малко здраве от теб",
  ifTargetHasMoreHealthThanYou: () => "Ако целта има повече здраве от теб",
  ifTargetIsAttacking: () => "Ако целта атакува",
  ifTargetIsNotAttacking: () => "Ако целта не атакува",
  ifTargetIsCastingASpellOr2: () => "Ако целта прави заклинание или атакува",
  ifTargetIsASummonedCreature: () => "Ако целта е призовано създание",
  ifNoSpiritIsWithinOfYou: (p) =>
    `Ако няма дух ${AREA_TEXT.get(p.radius) ?? `в радиус ${p.radius2}`} около теб`,
  ifASpiritIsWithinOfYou: (p) =>
    `Ако има дух ${AREA_TEXT.get(p.radius) ?? `в радиус ${p.radius2}`} около теб`,
  ifYouControlOrFewerS: (p) =>
    `Ако контролираш най-много ${p.count} ${p.creature === "spirit" ? "духа" : p.creature === "minion" ? "слуги" : pluralNoun(spaced(p.creature))}`,
  ifASpiritOrACorpseIs: (p) =>
    `Ако има дух или труп ${AREA_TEXT.get(p.radius) ?? `в радиус ${p.radius2}`} около теб`,
  ifAnAllyIsDeadWithin: (p) => `Ако съюзник ${within(p.radius, p.radius2)} е мъртъв`,
  ifTargetIsNearACorpseOr: () => "Ако целта е близо до труп или питомецът ѝ е мъртъв",
  ifTargetIsWithinOfACorpse: (p) =>
    `Ако целта е в радиус ${p.radius} от труп или питомецът ѝ е мъртъв`,
  composedType: (p) => (p.type === undefined ? "" : typeWord(p.type)),
  healthForEachAllyMax: (p) => `, +${p.amount} здраве за всеки съюзник ${p.area} (макс. ${p.max})`,
  allPartyMembers: () => "Всички членове на групата",
  allItsPartyMembers: () => "Всички членове на групата му",
  allAlliedMinions: () => "Всички съюзнически слуги",
  yourOtherMinions: () => "Другите ти слуги",
  within2: (p) => `${definite(p.Who)} ${p.area ?? `в радиус ${p.radius}`}`,
  adjacent: (p) =>
    p.who === definite(p.who) ? `${capitalize(p.who)} в съседство` : `Съседните ${p.who}`,
  nearby: (p) => `${capitalize(definite(p.who))} наблизо`,
  within3: (p) =>
    p.area === undefined
      ? `${definite(p.Who)} в радиус ${p.radius}`
      : `${definite(p.Who)} ${p.area}`,
  loseThatSame: (p) => `губят същото ${CATEGORY[p.category].one}`,
  loseAllAll: (p) => `губят всички ${categoryNoun("all", p.category)}`,
  onThem: () => "върху тях",
  loseOneForEachOnThem: (p) => `губят по ${CATEGORY[p.category].one} за ${p.countEach}`,
  lose: (p) => `губят ${countWord(p.count)} ${categoryNoun(p.count2, p.category)}`,
  enchantmentAnA: (p) => (p.onlyBearing === undefined ? "" : CATEGORY[p.onlyBearing].one),
  with4: (p) => (p.onlyBearing === undefined ? "" : ` с ${CATEGORY[p.onlyBearing].one}`),
  usingSkills: (p) =>
    p.onlyUsing === undefined ? "" : `, които използват умения от вида ${TYPE_STEM[p.onlyUsing]}`,
  dead: (p) => (p.dead === true ? `Мъртвите ${indefinite(lowerFirst(p.living))}` : p.living),
  targetAndCasterAroundYouCasterAround: (p) =>
    `${p.includesCentre === true ? `Целта и ${lowerFirst(p.reached)}` : p.reached}${p.around === "caster" ? " около теб" : ""}${p.alsoAround === "caster" ? " около целта и около теб" : ""}${p.bearing}${p.using}${relative(p.onlyIf)}`,
  upTo3: (p) => `До ${p.maxTargets} от ${lowerFirst(p.who)}`,
  inItsRange: () => "в обсега му",
  inTheArea: () => "в района",
  foes: () => "враговете",
  allEveryoneYouAndAlliesAllies: (p) =>
    p.affects === "all" ? "всички" : p.includesCaster ? "ти и съюзниците" : "съюзниците",
  enemiesFoesAllEveryoneYouAndAllies: (p) => `${p.value} ${within(p.radius, p.radius2)}`,
  whenSprung: () => "при задействане",
  after: (p) => `след ${seconds(p.delaySeconds)}`,
  everyFor: (p) => `на всеки ${seconds(p.everySeconds)}, за ${seconds(p.count)}`,
  whenItEnds: (p) => `Когато свърши, ${p.whom}: `,
  springsByItselfAsItsTimeRuns: () => "Задейства се сам, когато времето му изтече",
  composedWhoText: (p) => `${capitalize(p.who)}: ${lowerFirst(p.text)}`,
  composedEndingText: (p) => `${p.ending}${lowerFirst(p.text)}`,
  composedConditionText: (p) => `${p.condition}: ${lowerFirst(p.text)}`,
  itsAttacksDealDamage: (p) => `Атаките му нанасят ${p.magnitude} щети`,
  thisSpiritLosesHealth: (p) => `този дух губи ${p.magnitude} здраве`,
  composedCondition: (p) => `${lowerFirst(p.condition)}: `,
  itsAttacks: (p) => `Атаките му: ${p.when}${p.what}`,
  health3: (p) => `${p.health} здраве`,
  health4: (p) => `${p.health} здраве (${p.health2})`,
  level: (p) => `Ниво ${p.marked}, `,
  lastsSeconds: (p) => `, трае ${sek(p.durationSeconds)}`,
  composedCountNameLevelTextHealthTextLasts: (p) =>
    `${p.count} ${p.name} (${p.levelText}${p.healthText}${p.lasts})`,
  itsAttacksDealDamage2: (p) => `Атаките му нанасят ${p.value} щети`,
  onlyOneAtATimeANew: () => "Само един наведнъж: новият убива предишния",
  leavesCorpseCorpsesWhenItDies: (p) =>
    `Когато умре, оставя ${p.corpses} ${plural(p.current, "труп", "трупа")}`,
  whenItDiesStandsUpInIts: (p) => `Когато умре, на мястото му се надига ${p.text}`,
  listSemicolon: () => "; ",
  inItsRange2: (p) => AREA_TEXT.get(p.radius) ?? "в обсега му",
  composedAffectsWhere: (p) => `${AURA_WHO[p.affects]} ${p.where}`,
  whenItDiesUnderHealthBeginFor: (p) =>
    `Когато умре, ${p.who} под ${p.below} здраве получават ${p.statusName} за ${sek(p.duration)}`,
  whenItDiesDeadPartyMembersAre: (p) =>
    `Когато умре, мъртвите членове на групата ${p.where} биват възкресени с ${p.health}% здраве и без енергия`,
  damageTakeDamageAreHealedForHealth: (p) =>
    p.effect === "damage" ? `понасят ${p.amount} щети` : `биват излекувани с ${p.amount} здраве`,
  max: (p) => ` (макс. ${p.max})`,
  whenItDiesPerSecondItLived: (p) =>
    `Когато умре: ${p.who} ${p.what} за всяка секунда от живота му${p.max}`,
  everySecondsHealsTheMostHurtNon: (p) =>
    `На всеки ${sek(p.everySeconds)}: лекува с ${p.heal} здраве най-ранения съюзник ${p.where}, който не е дух`,
  whenANonSpiritDiesInIts: () => "Когато в обсега му умре създание, което не е дух",
  nearby2: (p) => AREA_TEXT.get(p.radius) ?? "наблизо",
  itsConditionsSpreadToEachNonSpirit: (p) =>
    `${p.when}, състоянията му се прехвърлят на всяко създание ${p.where}, което не е дух и има състояние`,
  eachOfItsTypeInItsRange: (p) =>
    `${p.when}, всяко създание от този вид в обсега му с по-малко от ${p.below} здраве понася ${p.damage} щети`,
  holdingAnItem: (p) => (p.onlyWhileHoldingItem ? ", които държат предмет" : ""),
  composedWhoWhereHoldingStatus: (p) => `${p.who} ${p.where}${p.holding}: ${p.status}`,
  perFoeHit: (p) => (p.perTarget === undefined ? "" : " за всеки уцелен враг"),
  forEachMeleeAttackSkillOnYour: (p) =>
    ` за всяко атакуващо умение в близък бой на лентата ти (най-много ${p.max})`,
  withinEarshot: (p) => p.area,
  forEverySummonedCreatureYouControlMaximum: (p) =>
    ` за всяко призовано създание ${p.where} под твой контрол (най-много ${p.max} енергия)`,
  composedZeroAloneEachText: (p) => (p.zero ? `${p.alone} ${p.each}` : `${p.text}, +${p.each}`),
  maximum: (p) => ` (най-много ${p.max})`,
  forEach: (p) => `за ${p.countEach}${p.max}`,
  pointOfEnergyGained: () => "получена точка енергия",
  pointOfEnergyRestrictedByOvercast: () => "точка енергия, блокирана от претоварване",
  skillDisabledInThisWay: () => "така блокирано умение",
  orCasterOnYou: (p) =>
    `${categoryIds(p.categories)} ${p.on === "caster" ? "върху теб" : p.onTarget}`,
  ofYourRecharging: (p) => `презареждащо се ${p.rechargingSkillsNoun}`,
  pointOfEnergyCasterYouHaveThey: (p) =>
    `точка енергия, която ${p.on === "caster" ? "имаш" : "има"}`,
  orRemoved: (p) => `премахнат ефект (${categoryIds(p.categories)})`,
  orLost: (p) => `загубен ефект (${p.name}: ${categoryIds(p.categories)})`,
  enchantmentYouAreMaintaining: () => "омагьосване, което поддържаш",
  secondItWasInEffect: () => "секунда действие",
  foeKnockedDown: () => "повален враг",
  youHaveEquipped: (p) => `${spaced(p.type)} на лентата ти`,
  adrenalineSkillTheyHave: () => "адреналиново умение, което има",
  foeHit: () => "уцелен враг",
  within4: (p) => `${categoryIds(p.perCountNoun)} ${within(p.radius, p.radius2)}`,
  attacksSkillsS: (p) =>
    p.weapon !== undefined
      ? weaponAttacks(p.weapon)
      : p.type === undefined
        ? "умения"
        : pluralNoun(spaced(p.type)),
  casterYourTargetS: (p) => (p.on === "caster" ? "твоите" : "неговите"),
  s3: (p) => categoryIds(p.perCountNoun),
  pointOfOvercast: () => "точка претоварване",
  skillDisabled: () => "блокирано умение",
  rechargingSkill: () => "презареждащо се умение",
  pointOfEnergy: () => "точка енергия",
  removedOr: (p) => `премахнат ефект (${categoryIds(p.categories)})`,
  removedOr2: (p) => `премахнат ефект (${p.name}: ${categoryIds(p.categories)})`,
  maintainedEnchantment: () => "поддържано омагьосване",
  secondHeld: () => "секунда задържане",
  adrenalineSkill: () => "адреналиново умение",
  deadAlly: () => "мъртъв съюзник",
  knockedDownFoeFoe: (p) => (p.knockedDown === true ? "повален враг" : "враг"),
  ally: () => "съюзник",
  neverAbove: (p) => `, никога над ${p.upTo}`,
  forEachRemoved: (p) =>
    p.toTarget === true || p.perRemoved === undefined ? "" : ` за ${eachRemoved(p.perRemoved)}`,
  perPointLost: (p) => (p.perEnergyLost === undefined ? "" : " за всяка загубена точка"),
  armorPenetration: (p) => ` (${p.armorPenetration}% пробиване на бронята)`,
  dealsDamage2: (p) =>
    `Нанася ${p.magnitude} ${damageNoun(p.type)}${p.perPointLost}${p.penetration}`,
  deals: () => "Нанася",
  damage2: (p) => ` ${damageNoun(p.type)}`,
  composedCountedConditionAmount: (p) => `${p.counted}; ${lowerFirst(p.condition)}: +${p.amount}`,
  gainHealthEqualToThisSpellS: () =>
    "Получи здраве, равно на бонуса от Божествена благосклонност на това заклинание",
  healsIfRelievedOf: (p) => `Лекува с ${p.amount}, ако бъде освободен от ${p.name}`,
  healsForOfYourCurrentHealthMaximum: (p) =>
    `Лекува с ${p.magnitude} от текущото ти здраве (най-много ${p.max} здраве)`,
  youGainHealth: (p) => `Получаваш ${p.amount} здраве`,
  yourPetGainsHealth: (p) => `Питомецът ти получава ${p.amount} здраве`,
  ownerHealsItsOwnerForHealsFor: (p) =>
    p.recipient === "owner" ? `Лекува притежателя си с ${p.amount}` : `Лекува с ${p.amount}`,
  healsForEachRemovedHealsForEach: (p) =>
    p.perRemoved !== undefined
      ? `Лекува с ${p.amount} за ${eachRemoved(p.perRemoved)}`
      : p.perDestroyedSpirit === true
        ? `Лекува с ${p.amount} за всеки унищожен дух`
        : p.perEnergyLost === true
          ? `${p.recipient === "caster" ? "Биваш излекуван с" : "Лекува с"} ${p.amount} за всяка загубена точка енергия`
          : p.perUsedSkillEnergy === true
            ? `Лекува с ${p.magnitude} от цената в енергия на заклинанието`
            : p.value,
  casterYouGainHeals: (p) => (p.recipient === "caster" ? "Получаваш" : "Лекува с"),
  health5: () => " здраве",
  casterOnTargetFoeOnThem: (p) => (p.recipient === "caster" ? "върху вражеската цел" : "върху тях"),
  underHealth: (p) => `, под ${p.onlyBelowHealthFraction}% здраве`,
  gainOfTheSkillSBaseEnergy: (p) => `Получи ${p.magnitude} от основната цена в енергия на умението`,
  targetGainsOwnerYouGainGain: (p) =>
    p.toTarget === true ? "Целта получава" : p.recipient === "owner" ? "Получаваш" : "Получи",
  energy5: (p) =>
    `${p.gains} ${p.magnitude} енергия${p.perPointLost}${p.perFoeHit}${p.perOwnCreature}${p.perRemoved}`,
  energy6: () => " енергия",
  gain2: () => "Получи",
  onTargetFoe: () => "върху вражеската цел",
  strikeStrikesOfAdrenalineAdrenaline: (p) =>
    p.units
      ? `${p.magnitude} ${plural(p.current, "удар", "удара")} адреналин`
      : `${p.magnitude} адреналин`,
  youGain2: () => "Получаваш",
  targetTargetGainsGain: (p) => (p.recipient === "target" ? "Целта получава" : "Получи"),
  strikesOfAdrenaline: () => " удара адреналин",
  targetRegainsAllEnergy: () => "Целта възстановява цялата си енергия",
  casterYouLoseTargetLoses: (p) => (p.on === "caster" ? "Губиш" : "Целта губи"),
  energy7: (p) => `${p.who} ${p.magnitude} енергия`,
  stealsUpToEnergy: (p) => `Краде до ${p.magnitude} енергия`,
  stealsUpToHealth: (p) => `Краде до ${p.magnitude} здраве`,
  youStealHealth: (p) => `Крадеш ${p.magnitude} здраве`,
  youSacrificeOfYourMaximumHealth: (p) => `Жертваш ${p.percentOfMax}% от максималното си здраве`,
  targetFoeLosesHealth: (p) => `Вражеската цел губи ${p.magnitude} здраве`,
  targetFoeLoses: () => "Вражеската цел губи",
  youLoseHealth: (p) => `Губиш ${p.magnitude} здраве`,
  forEachEnchantmentRemoved: (p) => `${p.lose} за всяко премахнато омагьосване (${p.whose})`,
  loseAllButHealth: (p) => `Губи цялото си здраве освен ${p.magnitude}`,
  transferOfYourConditionsToFoes: (p) =>
    `Прехвърля ${p.magnitude} от състоянията ти на ${lowerFirst(p.foesWithin)}`,
  max2: (p) => (p.maxSeconds === undefined ? "" : ` (макс. ${seconds(p.maxSeconds)})`),
  withTheTimeEachHasLeft: () => "с оставащото време на всяко",
  withMoreTime: (p) => `с ${p.extend}% допълнително време${p.max}`,
  foesGetTheTargetSConditionsWith: (p) =>
    `${p.foesWithin} получават състоянията на целта, ${p.value}`,
  loseYourHealthHealForOfIt: (p) =>
    `Губиш ${shareOfYourHealth(p.fractionOfCurrent)}; лекуваш се с ${p.magnitude}% от това`,
  whoeverOfYouAndTargetFoeHas: () =>
    "Който от вас двамата има повече здраве, губи половината от разликата; другият получава толкова",
  stacksOnceForEachOnThem: (p) => `. Натрупва се по веднъж за ${p.countEach}`,
  stacksOnceForEachOnThem2: (p) => p.status + p.value,
  forWord3: (p) => `${p.what} за ${p.durationSeconds}`,
  forEachHexRemoved: (p) => ` за всяко премахнато проклятие (${p.name}))`,
  stackingOnceForEachOnThem: (p) => `, натрупва се по веднъж за ${p.countEach}`,
  appliesCasterToYouForUntilIt: (p) =>
    `Налага ${p.statusName}${p.on === "caster" ? " върху теб" : ""} ` +
    (p.ends ? `за ${p.statusDuration} ` : "докато не свърши ") +
    `(${p.status}` +
    p.value +
    p.value2,
  composedStatusNameDurationSeconds: (p) => `${p.statusName} (${p.durationSeconds})`,
  appliesOneOfAtRandom: (p) => `Налага на случаен принцип едно от: ${p.choices}`,
  maintainedCasterOnYouEnergyRegenerationWhile: (p) =>
    `Поддържа се${p.on === "caster" ? " върху теб" : ""}: −1 регенерация на енергията, докато трае. ` +
    `${capitalize(p.what)}.`,
  losesThatSame: (p) => `Губи същото ${CATEGORY[p.category].one}`,
  casterLoseRemoves: (p) => (p.from === "caster" ? "Губиш" : "Премахва"),
  oneForEachRemovedMax: (p) =>
    `${p.verb} по ${CATEGORY[p.category].one} за ${eachRemoved(p.category2)} (макс. ${p.max})`,
  oneForEachOnTarget: (p) => `${p.verb} по ${CATEGORY[p.category].one} за ${p.countEach}`,
  lose2: (p) => `Губиш ${countWord(p.count)} ${owned(p.whose, categoryNoun(p.count2, p.category))}`,
  endsTheTargetSStance: () => "Прекратява стойката на целта",
  forEachSpiritWithinOfIt: (p) =>
    ` за всеки дух ${AREA_AROUND_TARGET.get(p.near) ?? `в радиус ${p.near2} от целта`}`,
  numberUpTo: (p) => (typeof p.count === "number" && p.count > 1 ? "до " : ""),
  and4: (p) => (p.orCategory === undefined ? "" : ` и ${categoryNoun(p.count, p.orCategory)}`),
  removes: (p) =>
    `Премахва ${p.upTo}${countWord(p.count)} ${owned(p.whose, categoryNoun(p.count2, p.category))}${p.and}${p.perSpirit}`,
  interruptsTheTargetSSpellIfThey: () => "Прекъсва заклинанието на целта, ако прави такова",
  interruptsTheTargetSSpellOrChant: () =>
    "Прекъсва заклинанието или песнопението на целта, ако прави такова",
  skillInterruptsTheTargetSSkillIf: (p) =>
    p.only === "skill"
      ? "Прекъсва умението на целта, ако използва такова"
      : "Прекъсва действието на целта: умение или атака",
  youAreKnockedDownFor: (p) => `Биваш повален за ${seconds(p.durationSeconds)}`,
  knocksDownFor: (p) => `Поваля за ${seconds(p.durationSeconds)}`,
  shadowStepsToTheTarget: () => "Преминава през сенките до целта",
  youAndTheTargetShadowStepTo: () => "Ти и целта преминавате през сенките и си разменяте местата",
  corpseTeleportsYouToThatCorpseShadow: (p) =>
    p.to === "corpse"
      ? "Пренася те до този труп"
      : "Преминава през сенките до близко място точно срещу целта ти",
  health6: (p) => `${p.percent}% здраве`,
  upToYourCurrentHealthYourHealth: (p) =>
    p.casterLosesFractionOfCurrent === 0
      ? "до текущото ти здраве"
      : `здравето ти след загубата на ${shareOfYourHealth(p.casterLosesFractionOfCurrent)}`,
  perPartyMemberWithin: (p) => ` за всеки член на групата ${within(p.radius, p.radius2)}`,
  casterAndTeleportsTheTargetToYou: (p) => (p.at === "caster" ? " и пренася целта при теб" : ""),
  returnsTheTargetToLifeWithAnd: (p) =>
    `Възкресява целта с ${p.healthText} и ${p.energy}% енергия${p.per}${p.teleport}`,
  returnsEveryDeadAlliedPetToLife: (p) =>
    `Възкресява всеки мъртъв съюзнически питомец ${p.where} с ${p.health}% здраве`,
  youLoseAllYourRemainingEnergy: () => "Губиш цялата си оставаща енергия",
  youGainFor: (p) => `Получаваш ${p.statusName} за ${seconds(p.durationSeconds)} (${p.status})`,
  yourPetGainsFor: (p) => `Питомецът ти получава ${p.statusName} за ${p.duration} (${p.status})`,
  yourPetMovesToYourTargetAnd: () => "Питомецът ти тича до целта ти и я атакува",
  teleportsTargetToYou: () => "Пренася целта при теб",
  destroysTargetAlliedSpirit: () => "Унищожава избрания съюзнически дух",
  destroysTargetMinion: () => "Унищожава избрания слуга",
  nearestSpiritLosesHealthTargetAllyIs: (p) =>
    `Най-близкият дух губи ${p.magnitude} здраве; избраният съюзник бива излекуван с ${p.healPerPoint} за всяка точка`,
  nearestSpiritLosesAllEnergyYouGain: (p) =>
    `Най-близкият дух губи цялата си енергия; получаваш ${p.magnitude}% от нея`,
  itsOwnerGainsHealthEqualToThe: () => "Притежателят му получава здраве, равно на нанесените щети",
  destroysEveryAlliedSpiritWithin: (p) =>
    `Унищожава всеки съюзнически дух ${within(p.radius, p.radius2)}`,
  thisSkillRecharges: () => "Това умение се презарежда с",
  secondsFaster: () => " сек. по-бързо",
  thisSkillRechargesInstantly: () => "Това умение се презарежда мигновено",
  thisSkillRechargesFaster: (p) => `Това умение се презарежда с ${p.fraction}% по-бързо`,
  usedSkillThatSkillRechargesInstantlyThis: (p) =>
    p.of === "used-skill"
      ? "Онова умение се презарежда мигновено"
      : "Това умение се презарежда мигновено",
  loseAllAdrenaline: () => "Губиш целия си адреналин",
  rechargesAllYourOtherSkills: () => "Презарежда всичките ти други умения",
  rechargesAllYourStances: () => "Презарежда всичките ти стойки",
  rechargesAllYourOtherSkills2: (p) =>
    `Презарежда всичките ти други ${OTHER_SKILLS[p.which] ?? `умения (${p.which})`}`,
  rechargesAllYour: (p) => `Презарежда всичките ти ${p.rechargedKind}`,
  allOfYourSpiritsDie: () => "Всичките ти духове умират",
  summonsPlusOnePerCorpseExploited: (p) =>
    `Призовава ${p.text}` +
    (p.perExploitedCorpse === true ? ", плюс по един за всеки използван труп" : ""),
  setsATrap: () => "Поставя капан",
  pulseTargetCreatesASymbolMarksThe: (p) =>
    p.kind === "pulse"
      ? p.anchor === "target"
        ? "Създава символ"
        : "Белязва земята"
      : p.anchor === "corpse"
        ? "Създава кладенец"
        : "Създава защитен кръг",
  forSeconds: (p) => `${p.what} ${p.where} за ${sek(p.magnitude)}`,
  seconds3: (p) => sek(p.magnitude),
  forEachSignetYouHaveEquipped: (p) =>
    p.perOwnSignet === true ? " за всеки печат на лентата ти" : "",
  allOfTheTargetSSkillsAre: (p) => `Всички умения на целта се блокират за ${p.time}`,
  theTargetSEliteSkillIsDisabled: (p) => `Елитното умение на целта се блокира за ${p.time}`,
  oneOfTheTargetSSpellsAt: (p) => `Едно случайно заклинание на целта се блокира за ${p.time}`,
  allOfTheTargetSAttackSkills: (p) => `Всички атакуващи умения на целта се блокират за ${p.time}`,
  theInterruptedSkillIsDisabledFor: (p) =>
    `Прекъснатото умение се блокира за ${p.time}${p.perSignet}`,
  centreInterruptedHoldingThatSkillHaveIt: (p) =>
    p.which === "centre-interrupted"
      ? `с това умение го получават блокирано за ${p.time}`
      : `Това умение и всички умения със същия атрибут се блокират за ${p.time}`,
  thisSkillBecomesTheOneYouRemoved: (p) =>
    `За ${sek(p.seconds)} това умение става онова, което си премахнал`,
  thisSkillBecomesThatRandomSpellSpell: (p) =>
    `За това време това умение става ${p.which === "random-spell" ? "онова заклинание" : "онова умение"}`,
  thisSkillBecomesItsTargetSNon: (p) =>
    `За ${sek(p.magnitude)} това умение става елитното умение на целта, което не е форма`,
  takeControlOfTargetEnemySpirit: () => "Поеми контрола над избрания вражески дух",
  becomeYourMinionsWhileYouBear: (p) => `Стават твои слуги, докато носиш ${p.name}`,
  targetMinionWithAMasterBecomesMasterless: (p) =>
    `Избраният слуга с господар остава без господар; слуга без господар става твой и бива излекуван с ${p.magnitude} здраве`,
  leadCountsAsALeadAttackCounts: (p) =>
    p.role === "lead" ? "Брои се за водеща атака" : "Брои се за атака с другата ръка",
  targetSuffersOvercast: (p) => `Целта получава ${p.magnitude} претоварване`,
  thisSkillThisSkillThatSkill: (p) => (p.of === "this-skill" ? "Това умение" : "Онова умение"),
  forEachRemoved2: (p) => (p.perRemoved === undefined ? "" : ` за ${eachRemoved(p.perRemoved)}`),
  takesSecondsLongerToRecharge: (p) =>
    `${p.which} се презарежда с ${sek(p.magnitude)} по-дълго${p.each}`,
  that: (p) => `, които ${p.onlyIf}`,
  ifItStrikesAFoe: (p) => `Ако уцели враг${p.whom}: ${lowerFirst(p.text)}`,
  from: (p) => `${p.text} от ${p.from}`,
  takeDamageForEachPointOfEnergy: (p) =>
    `понасят ${p.amount} ${damageNoun(p.type)}` +
    (p.perEnergyLost === undefined ? "" : " за всяка загубена точка енергия"),
  areInterruptedAreInterruptedIfCasting: (p) =>
    p.only === undefined ? "биват прекъснати" : "биват прекъснати, ако в момента правят заклинание",
  areKnockedDownForS: (p) => `биват повалени за ${p.durationSeconds} с`,
  foesFoeCreaturesGain: (p) =>
    p.hits === "foes" || p.hits === "foe-creatures" ? p.suffered : `получават ${p.sufferedWhat}`,
  gainHealthEqualToThisSpellS2: () =>
    "получават здраве, равно на бонуса от Божествена благосклонност на това заклинание",
  gain3: (p) => {
    const amount = lowerFirst(p.text).replace(/^лекува (?:с )?/, "");
    return `получават ${amount.includes("здраве") ? amount : `${amount} здраве`}`;
  },
  gainHealth: (p) => `получават ${p.amount} здраве`,
  loseHealth: (p) => `губят ${p.amount} здраве`,
  youFromEach: (p) => `${lowerFirst(p.text).replace(/^краде /, "крадеш ")} от всеки от тях`,
  transferAllTheirConditionsToYou: () => "прехвърли всичките им състояния върху себе си",
  resurrect: (p) =>
    p.kind === "resurrect"
      ? lowerFirst(p.text).replace(/^възкресява целта/, "биват възкресени")
      : lowerFirst(p.text),
  and5: (p) => (p.length === 0 ? (p.last ?? "") : `${p.parts} и ${p.last2}`),
  perAlliedMinionsOwnMinionsMinionOne: (p) =>
    `; ${lowerFirst(p.text)} за ${p.hits === "allied-minions" || p.hits === "own-minions" ? "слуга" : "цел"}`,
  per: (p) => ` за всяко ${counted(p.perCountNoun)}`,
  damage3: (p) => `${p.amount} ${damageNoun(p.type)}${p.each}`,
  healHealsEnergy: (p) =>
    p.kind === "heal" ? `лекува с ${p.amount}${p.each}` : `+${p.amount} енергия${p.each}`,
  drainsEnergy: (p) => `изсмуква ${p.magnitude} енергия`,
  stealsEnergy: (p) => `краде ${p.magnitude} енергия`,
  stealsHealth: (p) => `краде ${p.magnitude} здраве`,
  resurrectsEnergy: (p) => `възкресява, ${p.energy}% енергия`,
  resurrectsHealth: (p) => `възкресява, ${p.health}% здраве`,
  resurrectsPetsHealth: (p) => `възкресява питомци, ${p.health}% здраве`,
  healsOfYourHealth: (p) => `лекува с ${p.percent}% от ${shareOfYourHealth(p.fractionOfCurrent)}`,
  balancesHealthWithTargetFoe: () => "изравнява здравето с вражеската цел",
  allUpTo: (p) => (p.current === p.Infinity ? "всички" : `до ${p.moving}`),
  andFoesWithinOfIt: (p) =>
    ` и враговете ${AREA_AROUND_TARGET.get(p.copyToFoesWithin) ?? `в радиус ${p.copyToFoesWithin2} от целта`}`,
  withOfTheirRemainingDurations: (p) => ` с ${p.durationMultiplier}% от оставащото им времетраене`,
  movesConditionsFromFoesWithinOfIt: (p) =>
    `Прехвърля ${p.count} ${plural(p.count, "състояние", "състояния")}${p.lasting} от враговете ${AREA_AROUND_TARGET.get(p.foesWithin) ?? `в радиус ${p.foesWithin2} от целта`} върху целта`,
  casterMovesOfYourConditionsToThe: (p) =>
    p.from === "caster"
      ? `Прехвърля ${p.count === "всички" ? "всичките ти" : `${p.count} от твоите`} състояния${p.lasting} върху целта${p.copies}`
      : `Прехвърля ${p.count === "всички" ? "всички" : p.count} ${plural(p.count, "състояние", "състояния")} на целта${p.lasting} върху теб`,
  youAreHealedForForEach: (p) => `${p.moves}; биваш излекуван с ${p.magnitude} за всяко състояние`,
  areDisabledForSeconds: (p) => `се блокират за ${sek(p.seconds)}`,
  allOfYourSkills: (p) => `Всичките ти умения ${p.time}`,
  allOfYourOtherSkills: (p) => `Всичките ти други умения ${p.time}`,
  allOfYourOtherNonAttackSkills: (p) => `Всичките ти други умения, които не са атаки, ${p.time}`,
  allOfYourOtherAttackSkillsYour: (p) =>
    p.exceptWeapon === undefined
      ? `Всичките ти други атакуващи умения ${p.time}`
      : `Атакуващите ти умения, които не са атаки ${WEAPON_WORD[p.exceptWeapon]}, ${p.time}`,
  allOfYourNonAttackSkills: (p) => `Всичките ти умения, които не са атаки, ${p.time}`,
  s4: (p) => pluralNoun(typeName(p.type)),
  yourAnd: (p) => `Твоите ${p.types} ${p.time}`,
  allOfYourSpells: (p) => `Всичките ти заклинания ${p.time}`,
  allOfYourOther: (p) => `Всичките ти ${p.others ? "други " : ""}${p.name} ${p.time}`,
  exceptAnd: (p) => (p.length === 0 ? "" : ` освен ${p.except}`),
  allOfYourNonSkills: (p) => `Всичките ти умения, които не са ${p.name}${p.exceptText}, ${p.time}`,
  yourWholeParty: () => "Цялата ти група",
  composedAffectsWhere2: (p) => `${AREA_WHO[p.affects]} ${p.where}`,
  radius: (p) => `Радиус ${p.radius}`,
  andAroundYou: (p) =>
    `${TARGET_TEXT[p.target]} и ${lowerFirst(AREA_WHO[p.affects])} ${p.where} около теб`,
  range: (p) => `Обхват ${p.range}`,
  upTo4: (p) => `до ${p.maxTargets} ${p.who}`,
  withinOfIt: (p) => AREA_AROUND_TARGET.get(p.radius) ?? `в радиус ${p.radius2} от целта`,
  and6: (p) => `${TARGET_TEXT[p.target]} и ${p.count} ${p.where}`,
  rangeRadius: (p) => `Обхват ${p.range}, радиус ${p.radius}`,
  free: () => "Безплатно",
  adrenaline: (p) => `${p.amount} адреналин`,
  composedAmount: (p) => ` (${p.amount})`,
  energy8: (p) => `${p.cost} енергия${p.base}${p.overcast}`,
  overcast: (p) => `, ${p.overcast} претоварване`,
  instant: () => "Мигновено",
  composedActivationBase: (p) => (p.activation === p.base ? p.base : `${p.activation} (${p.base})`),
  dealsNoDamage: () => "Не нанася щети",
  dealsOnlyDamageDamage: (p) =>
    p.weaponless
      ? `Нанася само ${p.bonus} ${damageOf(p.damageType)}`
      : `+${p.bonus} ${damageOf(p.damageType)}`,
  damage4: (p) => `${p.condition}: +${p.more} щети`,
  damageOnThem: (p) => `+${p.amount} щети ${p.perCount}`,
  cannotBeBlocked2: () => "Не може да бъде блокирана",
  cannotBeBlocked3: (p) => `${p.condition}: не може да бъде блокирана`,
  chanceToMissWithOrLess: (p) =>
    `${p.chance}% шанс за пропуск при ${p.name} ${p.rank} или по-малко`,
  resultsInACriticalHit: () => "Винаги е критичен удар",
  resultsInACriticalHit2: (p) => `${p.condition}: е критичен удар`,
  hitsUpToAdjacentFoesToo: (p) => `Уцелва и до ${p.cleaveTargets} съседни врагове`,
  hitsEveryAdjacentFoe: (p) => `${p.condition}: уцелва всеки съседен враг`,
  armorPenetration2: (p) => `${p.armorPenetration}% пробиване на бронята`,
  ifBlocked: (p) => `Ако бъде блокирана: ${lowerFirst(p.text)}`,
  onACriticalHit: (p) => `При критичен удар: ${lowerFirst(p.text)}`,
  ifItFailsToHit: (p) => `Ако не уцели: ${lowerFirst(p.text)}`,
  asItIsUsed: (p) => `При използване: ${lowerFirst(p.text)}`,
  allYourPreparationsAreRemoved: () => "Всичките ти подготовки се премахват",
  fliesAsFast: (p) => `Лети ${p.multiplier}× по-бързо`,
  fliesAsFast2: (p) => `${p.condition}: лети ${p.multiplier}× по-бързо`,
  only: (p) => `; ${lowerFirst(p.condition)}, само 1`,
  eachDealingLessDamage: (p) => `, всяка нанася с ${p.value}% по-малко щети`,
  strikesTwice: () => "Удря два пъти",
  strikesTimes: (p) => `Удря ${p.count} пъти`,
  shootsArrowsAtOnce: (p) =>
    `Изстрелва ${p.count} ${plural(p.count, "стрела", "стрели")} наведнъж${p.weaker}${p.fewer}`,
  whileActivating: (p) => `По време на активиране: ${p.status}`,
  easilyInterrupted: () => "Лесно се прекъсва",
  failureChanceWithOrLess: (p) =>
    `${p.chance}% шанс за провал при ${p.name} ${p.rank} или по-малко`,
  activatesFasterSlower: (p) =>
    `${p.condition}: активира се с ${p.value}% ${p.multiplier < 1 ? "по-бързо" : "по-бавно"}`,
  healthGainFromDivineFavorIsDoubled: () =>
    "Здравето, получено от Божествена благосклонност, се удвоява",
  projectilesEachCanBeDodged: (p) =>
    `${p.shots} ${plural(p.shots, "снаряд", "снаряда")}: всеки може да бъде избегнат`,
  aProjectileAtEachFoeEachCan: (p) =>
    p.spread === true
      ? "Снаряд към всеки враг: всеки може да бъде избегнат"
      : "Снаряд: може да бъде избегнат",
  halfTheNormalRange: () => "Половината от обичайния обхват",
  orSacrificesHealthIfNoneIsNear: (p) =>
    `, или жертва ${p.elseSacrificePercent}% здраве, ако наблизо няма такъв`,
  targetExploitsTheCorpseNearestYourTarget: (p) =>
    (p.near === "target"
      ? "Използва трупа, който е най-близо до целта ти"
      : p.all === true
        ? `Използва всички пресни трупове ${within(p.radius, p.radius2)}`
        : p.pick === "random"
          ? "Използва случаен труп"
          : "Използва най-близкия труп") + p.value,
  whileOnYourBarAHealthFights: (p) =>
    `Докато е на лентата ти, до теб се бие ${p.name} (${p.companionHealth} здраве)`,
  disabledForAfterUse: (p) => `След използване се блокира за ${seconds(p.disabledAfterUseSeconds)}`,
  takeAllConditionsFromYourAlliesWith: () =>
    "Поеми всички състояния на съюзниците си с оставащото време на всяко",
  hitOrMiss: (p) => `${p.text}, независимо дали уцелва`,
  eliteFlash: (p) => {
    const gender = GENDER_OF_TYPE[p.type];
    const words = [
      p.elite ? agree(ELITE, gender) : "",
      p.flash ? agree(FLASH, gender) : "",
      p.elite || p.flash ? lowerFirst(TYPE_TEXT[p.type]) : TYPE_TEXT[p.type],
    ].filter((word) => word !== "");
    return capitalize(words.join(" "));
  },
  moraleBoost: (p) =>
    p.rechargesOnMoraleBoost === true ? "Повишаване на духа" : seconds(p.rechargeSeconds),
  hexHexesS2: (p) => pluralNoun(p.kind),
} satisfies DescribeWords as DescribeWords;
