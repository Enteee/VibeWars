import type { DescribeWords } from "@vibewars/game-core";
import { AREA_EARSHOT, EN_WORDS } from "@vibewars/game-core";

type Category = Parameters<DescribeWords["aCategory"]>[0];
type DamageKind = Parameters<DescribeWords["typeWord"]>[0];
type SkillKind = keyof DescribeWords["typeText"];
type Weapon = keyof DescribeWords["weaponText"];
type ChainRoleName = keyof DescribeWords["chainRoleText"];

/** Romanian neuters agree as masculine in the singular and feminine in the plural. */
type Gender = "m" | "f" | "n";

interface Noun {
  readonly one: string;
  readonly many: string;
  /** The definite plural: "farmecele". */
  readonly the: string;
  readonly gender: Gender;
}

const CATEGORY: Record<Category, Noun> = {
  condition: { one: "afecțiune", many: "afecțiuni", the: "afecțiunile", gender: "f" },
  hex: { one: "blestem", many: "blesteme", the: "blestemele", gender: "n" },
  enchantment: { one: "farmec", many: "farmece", the: "farmecele", gender: "n" },
  stance: { one: "postură", many: "posturi", the: "posturile", gender: "f" },
  preparation: { one: "pregătire", many: "pregătiri", the: "pregătirile", gender: "f" },
  glyph: { one: "glifă", many: "glife", the: "glifele", gender: "f" },
  shout: { one: "strigăt", many: "strigăte", the: "strigătele", gender: "n" },
  chant: { one: "incantație", many: "incantații", the: "incantațiile", gender: "f" },
  echo: { one: "ecou", many: "ecouri", the: "ecourile", gender: "n" },
  "weapon-spell": {
    one: "vrajă de armă",
    many: "vrăji de armă",
    the: "vrăjile de armă",
    gender: "f",
  },
  item: { one: "obiect", many: "obiecte", the: "obiectele", gender: "n" },
  form: { one: "formă", many: "forme", the: "formele", gender: "f" },
  "skill-effect": {
    one: "efect de abilitate",
    many: "efecte de abilitate",
    the: "efectele de abilitate",
    gender: "n",
  },
  environment: {
    one: "efect de mediu",
    many: "efecte de mediu",
    the: "efectele de mediu",
    gender: "n",
  },
};

/** The plural of each word a description pluralizes; stops at a preposition. */
const PLURAL: Readonly<Record<string, string>> = {
  vrajă: "vrăji",
  blestem: "blesteme",
  farmec: "farmece",
  afecțiune: "afecțiuni",
  postură: "posturi",
  pregătire: "pregătiri",
  glifă: "glife",
  strigăt: "strigăte",
  incantație: "incantații",
  ecou: "ecouri",
  sigiliu: "sigilii",
  ritual: "ritualuri",
  capcană: "capcane",
  formă: "forme",
  atac: "atacuri",
  abilitate: "abilități",
  principal: "principale",
  secundar: "secundare",
  dublu: "duble",
  obiect: "obiecte",
  efect: "efecte",
};

/** Heads whose singular is feminine: "o vrajă", "nicio afecțiune". */
const FEMININE_HEADS: ReadonlySet<string> = new Set([
  "abilitate",
  "afecțiune",
  "postură",
  "pregătire",
  "capcană",
  "formă",
  "vrajă",
  "glifă",
  "incantație",
]);

const STOP_WORDS: ReadonlySet<string> = new Set([
  "de",
  "cu",
  "în",
  "care",
  "la",
  "pe",
  "din",
  "a",
  "al",
  "ale",
]);

/** Pluralizes a noun phrase word by word, up to its first preposition. */
function plural(phrase: string): string {
  const words = phrase.split(" ");
  const stop = words.findIndex((word) => STOP_WORDS.has(word));
  const end = stop === -1 ? words.length : stop;
  return words.map((word, index) => (index < end ? (PLURAL[word] ?? word) : word)).join(" ");
}

function headOf(phrase: string): string {
  return phrase.split(" ")[0] ?? "";
}

function isFeminine(phrase: string): boolean {
  return FEMININE_HEADS.has(headOf(phrase));
}

/** "o vrajă", "un farmec". */
function indefinite(phrase: string): string {
  return isFeminine(phrase) ? `o ${phrase}` : `un ${phrase}`;
}

/**
 * The "de" Romanian puts between a number and its noun from 20 on:
 * "63 de daune", but "12 daune" and "101 daune". Looks at the last
 * whole number of a shown amount, so "10...30" reads "10...30 de daune".
 */
function de(amount: string): string {
  const match = /(\d+)([.,]\d+)?\D*$/.exec(amount);
  if (match === null || match[2] !== undefined) {
    return "";
  }
  const value = Number(match[1]);
  const rest = value % 100;
  return value >= 20 && (rest === 0 || rest >= 20) ? "de " : "";
}

/** "63 de daune", "5 Energie": a count and its noun. */
function count(amount: string, noun: string): string {
  return `${amount} ${de(amount)}${noun}`;
}

const DAMAGE_WORD: Record<DamageKind, string> = {
  slashing: "de tăiere",
  piercing: "de străpungere",
  blunt: "contondente",
  fire: "de foc",
  cold: "de frig",
  lightning: "de fulger",
  earth: "de pământ",
  chaos: "de haos",
  dark: "întunecate",
  holy: "sfinte",
  shadow: "de umbră",
  typeless: "",
};

const DAMAGE_LOOKUP: Readonly<Record<string, string>> = {
  ...DAMAGE_WORD,
  physical: "fizice",
  elemental: "elementale",
  fizice: "fizice",
  elementale: "elementale",
};

function typeWord(type: DamageKind): string {
  return type === "typeless" ? "" : ` ${DAMAGE_WORD[type]}`;
}

/** "63 de daune de foc". */
function damageOf(amount: string, type: DamageKind): string {
  return `${count(amount, "daune")}${typeWord(type)}`;
}

/** "daune de foc", "daune fizice". */
function damageNoun(type: string): string {
  const word = DAMAGE_LOOKUP[type] ?? type;
  return word === "" ? "daune" : `daune ${word}`;
}

function capitalize(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

function lowerFirst(text: string): string {
  return `${text.charAt(0).toLowerCase()}${text.slice(1)}`;
}

function lowerAll(text: string): string {
  return text.toLowerCase();
}

const TYPE_TEXT: Record<SkillKind, string> = {
  attack: "Atac.",
  spell: "Vrajă.",
  enchantment: "Vrajă de farmec.",
  hex: "Vrajă de blestem.",
  signet: "Sigiliu.",
  shout: "Strigăt.",
  stance: "Postură.",
  preparation: "Pregătire.",
  glyph: "Glifă.",
  chant: "Incantație.",
  echo: "Ecou.",
  "weapon-spell": "Vrajă de armă.",
  "nature-ritual": "Ritual de natură.",
  "binding-ritual": "Ritual de legare.",
  ward: "Vrajă de protecție.",
  well: "Vrajă de fântână.",
  "item-spell": "Vrajă de obiect.",
  trap: "Capcană.",
  "pet-attack": "Atac al animalului.",
  form: "Formă.",
  skill: "Abilitate.",
};

function typeName(type: SkillKind): string {
  return TYPE_TEXT[type].replace(/\.$/, "").toLowerCase();
}

function spaced(word: string): string {
  const type = TYPE_TEXT[word as SkillKind] as string | undefined;
  return type === undefined ? word.replaceAll("-", " ") : typeName(word as SkillKind);
}

/** Every skill type as it reads in the middle of a line, longest first. */
const TYPE_PHRASES: readonly string[] = (Object.keys(TYPE_TEXT) as SkillKind[])
  .map(typeName)
  .sort((a, b) => b.length - a.length);

function splitTypeSuffix(words: string): readonly [string, string | undefined] {
  for (const phrase of TYPE_PHRASES) {
    if (words === phrase) {
      return ["", phrase];
    }
    if (words.endsWith(` ${phrase}`)) {
      return [words.slice(0, -phrase.length - 1), phrase];
    }
  }
  return [words, undefined];
}

/** "Mesmer vrajă" as "vrajă de Mesmer": the noun leads. */
function nounFirst(words: string): string {
  const [qualifier, noun] = splitTypeSuffix(words.trim());
  if (noun === undefined) {
    return words.trim();
  }
  return qualifier === "" ? noun : `${noun} de ${qualifier}`;
}

/** The English word order of a used skill's qualifiers, put in Romanian order. */
function skillPhrase(joined: string): string {
  let rest = joined.trim().replace(/ ?abilitate$/, "");
  const not = /^nu de (\S+) ?/.exec(rest);
  if (not !== null) {
    rest = rest.slice(not[0].length);
  }
  const elite = rest.startsWith("de elită");
  if (elite) {
    rest = rest.slice("de elită".length).trim();
  }
  const adrenal = rest.startsWith("cu adrenalină");
  if (adrenal) {
    rest = rest.slice("cu adrenalină".length).trim();
  }
  const [qualifier, type] = splitTypeSuffix(rest);
  const noun = type === undefined ? "abilitate" : type === "atac" ? "abilitate de atac" : type;
  const parts = [
    noun,
    elite ? "de elită" : "",
    adrenal ? "cu adrenalină" : "",
    qualifier === "" ? "" : `de ${qualifier}`,
    not === null ? "" : `care nu e de ${not[1] ?? ""}`,
  ];
  return parts.filter((part) => part !== "").join(" ");
}

function typeFirstWord(type: SkillKind): string {
  const words = typeName(type).split(" ");
  return words[words.length - 1] ?? "";
}

const CATEGORY_LOOKUP: Readonly<Record<string, Noun>> = CATEGORY;

function categoryOne(raw: string): string {
  return CATEGORY_LOOKUP[raw]?.one ?? raw;
}

/** A list of raw category ids joined by this file's " sau " or " și ". */
function categoryList(text: string): string {
  return text
    .split(/( sau | și )/)
    .map((part) => categoryOne(part))
    .join("");
}

function aCategory(category: Category): string {
  return indefinite(CATEGORY[category].one);
}

function categoryNoun(amount: number | "all", category: Category): string {
  return amount === 1 ? CATEGORY[category].one : CATEGORY[category].many;
}

/** "niciun farmec", "nicio altă afecțiune". */
function noneOf(category: Category, other: boolean, name?: string): string {
  const { one, gender } = CATEGORY[category];
  const feminine = gender === "f";
  const none = feminine ? "nicio" : "niciun";
  const another = other ? (feminine ? "altă " : "alt ") : "";
  return `${none} ${another}${one}${name === undefined ? "" : ` de ${name}`}`;
}

function seconds(value: number): string {
  return Number.isInteger(value) ? `${String(value)} s` : `${value.toFixed(1).replace(".", ",")} s`;
}

/** Said before "daune": "primește de două ori mai multe daune". */
function damageTaken(multiplier: number): string {
  if (multiplier === 2) {
    return "de două ori mai multe";
  }
  if (multiplier === 0.5) {
    return "jumătate din";
  }
  return `${String(Math.round(multiplier * 100))}% din`;
}

function share(fraction: number): string {
  return fraction === 0.5 ? "jumătate" : `${String(Math.round(fraction * 100))}%`;
}

/** `share` before a "din" phrase: "jumătate din daune", "25% din daune". */
function shareOf(fraction: number, rest: string): string {
  return `${share(fraction)} ${rest}`;
}

const SECOND_PERSON: Readonly<Record<string, string>> = {
  ajunge: "ajungi",
  aplică: "aplici",
  are: "ai",
  atacă: "ataci",
  blochează: "blochezi",
  coboară: "cobori",
  creează: "creezi",
  devine: "devii",
  e: "ești",
  este: "ești",
  evită: "eviți",
  expiră: "expiri",
  face: "faci",
  folosește: "folosești",
  încheie: "închei",
  lansează: "lansezi",
  lovește: "lovești",
  mișcă: "miști",
  moare: "mori",
  pierde: "pierzi",
  primește: "primești",
  rămâne: "rămâi",
  reușește: "reușești",
  sacrifică: "sacrifici",
  suferă: "suferi",
  vede: "vezi",
};

/** A third-person phrase said to its holder: "lansează o vrajă" -> "lansezi o vrajă". */
function secondPerson(phrase: string): string {
  const denied = /^nu (.*)$/.exec(phrase);
  const words = (denied === null ? phrase : (denied[1] ?? "")).split(" ");
  const reflexive = words[0] === "se";
  const [verb = "", ...rest] = reflexive ? words.slice(1) : words;
  const said = [SECOND_PERSON[verb] ?? verb, ...rest].join(" ");
  return `${denied === null ? "" : "nu "}${reflexive ? "te " : ""}${said}`
    .replace(/ să lovească\b/, " să lovești")
    .replace(/ sau pierde /, " sau pierzi ")
    .replaceAll("asupra sa", "asupra ta")
    .replaceAll("Viața sa", "Viața ta");
}

const TRIGGER_WHEN: DescribeWords["triggerWhen"] = {
  "bearer-casts-spell": "lansează o vrajă",
  "bearer-attacks": "atacă",
  "bearer-attack-begins": "atacă",
  "bearer-uses-skill": "folosește o abilitate",
  "bearer-applies-hex": "aplică un blestem",
  "bearer-hits": "lovește cu un atac",
  "bearer-fails-to-hit": "nu reușește să lovească",
  "bearer-takes-physical-damage": "primește daune fizice",
  "bearer-takes-elemental-damage": "primește daune elementale",
  "bearer-takes-damage": "primește daune",
  "bearer-takes-damage-from-foe": "primește daune sau pierde viață furată de un inamic",
  "bearer-health-drops-below": "are Viața scăzută sub un prag de daune",
  "bearer-fatal-damage-negated": "evită daune fatale",
  "bearer-hit-by-attack": "este lovit de atacul unui inamic",
  "bearer-targeted-by-foe": "este țintit de vraja sau de atacul unui inamic",
  "bearer-healed-by-skill": "este vindecat de o abilitate",
  "bearer-blocks-melee": "blochează un atac corp la corp",
  "bearer-blocks-projectile": "blochează un atac la distanță",
  "bearer-blocks": "blochează",
  "bearer-interrupted": "este întrerupt",
  "bearer-knocked-down": "este doborât",
  "bearer-sacrifices-health": "sacrifică Viață",
  "bearer-knockdown-prevented": "evită o doborâre",
  "bearer-gains-hex-or-enchantment": "primește un blestem sau un farmec",
  "bearer-gains-enchantment": "primește un farmec",
  "bearer-loses-enchantment": "pierde un farmec",
  "bearer-loses-condition": "pierde o afecțiune",
  "bearer-creates-creature": "creează o creatură",
  "bearer-gains-condition": "primește o afecțiune nouă",
  "bearer-chant-or-shout-ends": "vede o incantație sau un strigăt încheindu-se asupra sa",
  "bearer-energy-empty": "rămâne fără Energie",
  "bearer-energy-drops-empty": "ajunge la 0 Energie",
  "source-targets-bearer": "este țintit de o abilitate de-a ta",
  "source-bearer-apart": "este departe de tine",
  "bearer-dies": "moare",
  ends: "se încheie",
  "ends-early": "se încheie prematur",
  expires: "expiră",
};

const YOUR_NEXT_SKILL = "data viitoare când folosești o abilitate";
const NEXT_SKILL = "data viitoare când folosește o abilitate";
const DROPPED = "la lăsarea pe jos";

const NEEDED_WEAPON: Record<Weapon, string> = {
  axe: "un topor",
  sword: "o sabie",
  hammer: "un ciocan",
  daggers: "pumnale",
  scythe: "o coasă",
  spear: "o suliță",
  bow: "un arc",
  melee: "o armă de corp la corp",
};

const WEAPON_WORD: Record<Weapon, string> = {
  axe: "cu toporul",
  sword: "cu sabia",
  hammer: "cu ciocanul",
  daggers: "cu pumnalele",
  scythe: "cu coasa",
  spear: "cu sulița",
  bow: "cu arcul",
  melee: "corp la corp",
};

function wielding(weapon: Weapon | undefined): string {
  return weapon === undefined ? "" : ` cât timp mânuiești ${NEEDED_WEAPON[weapon]}`;
}

/** "atacurile", "atacurile cu toporul": always definite. */
function weaponAttacks(weapon: Weapon | undefined): string {
  return weapon === undefined ? "atacurile" : `atacurile ${WEAPON_WORD[weapon]}`;
}

function weaponSkills(weapon: Weapon | undefined): string {
  return weapon === undefined
    ? "abilitățile de atac"
    : `abilitățile de atac ${WEAPON_WORD[weapon]}`;
}

/** "atacurile cu toporul" as "atacurile tale cu toporul": the possessive follows the head. */
function yours(attacks: string): string {
  const [head = "", ...rest] = attacks.split(" ");
  return [head, "tale", ...rest].join(" ");
}

const CHAIN_WORD: Record<ChainRoleName, string> = {
  lead: "principal",
  "off-hand": "secundar",
  dual: "dublu",
};

const CHAIN_LOOKUP: Readonly<Record<string, string>> = CHAIN_WORD;

const BLOCK_WORD: Readonly<Record<string, string>> = {
  melee: "corp la corp",
  projectile: "la distanță",
};

function blockWord(kind: string): string {
  return BLOCK_WORD[kind] ?? kind;
}

const BLOCKED_ATTACKS: DescribeWords["blockedAttacks"] = {
  all: "atacurile",
  melee: "atacurile corp la corp",
  projectile: "proiectilele",
};

const BLOCKED_ATTACK: DescribeWords["blockedAttack"] = {
  all: "atac",
  melee: "atac corp la corp",
  projectile: "proiectil",
};

const SCOPE_WORD: Readonly<Record<string, readonly [string, string]>> = {
  primary: ["primar", "primare"],
  elemental: ["elemental", "elementale"],
};

function scopeWord(scope: string, many: boolean): string {
  const word = SCOPE_WORD[scope];
  return word === undefined ? scope : word[many ? 1 : 0];
}

const BORROWED_KIND: Readonly<Record<string, readonly [string, string]>> = {
  spell: ["vrajă", "vrăji"],
  signet: ["sigiliu", "sigilii"],
  elite: ["abilitate de elită", "abilități de elită"],
};

function borrowedKind(kind: string, many: boolean): string {
  const word = BORROWED_KIND[kind];
  return word === undefined ? kind : word[many ? 1 : 0];
}

/** The radii are keyed in game-core; each map here keeps those keys and says them in Romanian. */
function sayRadii(
  english: ReadonlyMap<number, string>,
  romanian: Readonly<Record<string, string>>,
): ReadonlyMap<number, string> {
  return new Map([...english].map(([radius, text]) => [radius, romanian[text] ?? text]));
}

const AREA_TEXT = sayRadii(EN_WORDS.areaText, {
  adjacent: "în poziție adiacentă",
  nearby: "din apropiere",
  "in the area": "din zonă",
  "in earshot": "la distanță de strigăt",
  "in compass range": "în raza busolei",
});

const AREA_AROUND_TARGET = sayRadii(EN_WORDS.areaAroundTarget, {
  "adjacent to it": "în poziție adiacentă lui",
  "nearby it": "din apropierea lui",
  "in the area around it": "din zona din jurul lui",
  "in earshot of it": "la distanță de strigăt de el",
});

const AREA_AROUND_CREATED = sayRadii(EN_WORDS.areaAroundCreated, {
  "adjacent to that creature": "în poziție adiacentă acelei creaturi",
  "near that creature": "lângă acea creatură",
  "in earshot of that creature": "la distanță de strigăt de acea creatură",
});

function within(radius: number, shown: string): string {
  return AREA_TEXT.get(radius) ?? `pe o rază de ${shown}`;
}

const SPLASH_SIDE: DescribeWords["splashSide"] = {
  foes: "inamici",
  "foe-creatures": "creaturi inamice",
  "foe-minions": "slujitori inamici",
  allies: "aliați",
  "non-spirit-allies": "aliați care nu sunt spirite",
  party: "membri ai grupului",
  "own-spirits": "spiritele tale",
  "own-minions": "ceilalți slujitori ai tăi",
  "allied-minions": "slujitori aliați",
};

const AURA_WHO: DescribeWords["auraWho"] = {
  all: "Creaturile care nu sunt spirite",
  allies: "Aliații care nu sunt spirite",
  foes: "Inamicii care nu sunt spirite",
};

const AREA_WHO: DescribeWords["areaWho"] = {
  enemies: "Inamicii",
  allies: "Aliații",
  all: "Toți",
};

const TARGET_TEXT: DescribeWords["targetText"] = {
  self: "Tu însuți",
  "single-enemy": "Un inamic",
  "single-ally": "Un aliat",
  "single-other-ally": "Un alt aliat",
  "single-any": "Orice țintă",
  "single-dead-ally": "Un aliat mort",
  "allied-spirit": "Un spirit aliat",
  "enemy-spirit": "Un spirit inamic",
  "enemy-minion": "Slujitorul unui inamic",
  "own-minion": "Unul dintre slujitorii tăi",
  "allied-minion": "Un slujitor aliat",
  "allied-summoned-creature": "O creatură invocată aliată",
  "single-ally-not-spirit": "Un aliat care nu e spirit",
  companion: "Animalul tău",
  "living-companion": "Animalul tău viu",
};

const IF = /^Dacă /;
const TARGET_IF = /^Dacă ținta /;

/** "doborât" as "doborâți": a participle after "sunt" agrees with its plural. */
function pluralParticiple(body: string): string {
  return body.replace(
    /^((?:nu )?sunt )(\p{L}+?)(tă|t|să|s)(?!\p{L})/u,
    (_all, lead: string, stem: string, end: string) =>
      `${lead}${stem}${end.startsWith("t") ? "ți" : "și"}`,
  );
}

/** A bearer's condition, as those a splash reaches: plural, without "Dacă". */
function pluralPredicate(body: string): string {
  return pluralParticiple(
    body
      .replace(/^nu este /, "nu sunt ")
      .replace(/^este /, "sunt ")
      .replace(/^nu are /, "nu au ")
      .replace(/^are /, "au ")
      .replace(/^nu stă /, "nu stau ")
      .replace(/^stă /, "stau ")
      .replace(/^nu mânuiește /, "nu mânuiesc ")
      .replace(/^mânuiește /, "mânuiesc ")
      .replace(/^sunt un inamic$/, "sunt inamici")
      .replace(/^sunt o creatură invocată$/, "sunt creaturi invocate"),
  );
}

function onlyIfWording(text: string): string {
  return text.startsWith("Dacă ținta ")
    ? `care ${pluralPredicate(text.replace(TARGET_IF, ""))}`
    : lowerFirst(text);
}

/** A relative clause, or a "dacă" or "care" clause left as it is. */
function relative(condition: string): string {
  return condition.startsWith("dacă ") || condition.startsWith("care ")
    ? condition
    : `care ${condition}`;
}

function splashOnlyClause(condition: string): string {
  return condition === "" ? "" : ` ${relative(condition)}`;
}

function eachOfWording(reached: string, condition: string): string {
  return condition === "" ? reached : `fiecare dintre ${reached} ${relative(condition)}`;
}

function negatedText(text: string): string {
  const rules: readonly (readonly [RegExp, string])[] = [
    [/^Dacă ținta nu /, "Dacă ținta "],
    [/^Dacă ținta /, "Dacă ținta nu "],
    [/^Dacă nu /, "Dacă "],
    [/^Dacă (ai|ești|stai|mânuiești|ții|controlezi|lovești|te) /, "Dacă nu $1 "],
  ];
  for (const [pattern, replacement] of rules) {
    if (pattern.test(text)) {
      return text.replace(pattern, replacement);
    }
  }
  return `Exceptând ${lowerFirst(text)}`;
}

function yourCondition(text: string): string {
  return text
    .replace(/^Dacă ținta nu este /, "Dacă nu ești ")
    .replace(/^Dacă ținta este /, "Dacă ești ")
    .replace(/^Dacă ținta nu are /, "Dacă nu ai ")
    .replace(/^Dacă ținta are /, "Dacă ai ")
    .replace(/^Dacă ținta nu stă /, "Dacă nu stai ")
    .replace(/^Dacă ținta stă /, "Dacă stai ")
    .replace(/^Dacă ținta nu se mișcă/, "Dacă nu te miști")
    .replace(/^Dacă ținta se mișcă/, "Dacă te miști")
    .replace(/^Dacă ținta se află /, "Dacă te afli ")
    .replace(/^Dacă ținta nu mânuiește /, "Dacă nu mânuiești ")
    .replace(/^Dacă ținta mânuiește /, "Dacă mânuiești ")
    .replace(TARGET_IF, "Dacă tu ");
}

function ifItWording(text: string): string {
  return text.replace(TARGET_IF, "Dacă ");
}

function stealsWording(text: string): string {
  return lowerFirst(text).replace(/^fură /, "furi ");
}

function gainWording(text: string): string {
  return lowerFirst(text).replace(/^vindecă cu /, "");
}

function joinConditions(texts: readonly string[], fallback: string, joiner: string): string {
  const [first, ...rest] = texts;
  return [first ?? fallback, ...rest.map((text) => text.replace(IF, ""))].join(joiner);
}

function blockAnswerWording(text: string): string {
  return text.replace(/^data viitoare când (?:blochezi|blochează) (un|o) /, "dacă este $1 ");
}

const OTHER_SKILLS: Readonly<Record<string, string>> = { attack: "atac", signet: "sigiliu" };
const kindWord = (kind: string): string => {
  const raw = kind.trim();
  return raw in DAMAGE_WORD ? ` ${DAMAGE_WORD[raw as keyof typeof DAMAGE_WORD]}` : kind;
};
const COUNTED: Readonly<Record<string, string>> = {
  enchantment: "farmec",
  hex: "blestem",
  condition: "afecțiune",
};
const countedNoun = (text: string): string =>
  text.replace(/\b(enchantment|hex|condition)\b/g, (word) => COUNTED[word] ?? word);

export default {
  capitalize,
  lowerAll,
  spaced,
  typeName,
  typeFirstWord,
  blockAnswerWording,
  loseWording: (text, fromSource, bearerIsFoe) =>
    text
      .replace(/^Inamicul țintă pierde/, fromSource || !bearerIsFoe ? "pierzi" : "pierde")
      .replace(/Energie pe care îl are/, "Energie pe care îl ai"),
  bearerWording: (text, bearerIsCaster) =>
    text
      .replace(/^Ținta primește/, "primește")
      .replace(/^Ținta pierde/, bearerIsCaster ? "pierzi" : "pierde"),
  ifItWording,
  gainWording,
  loseTargetWording: (text) => lowerFirst(text).replace(/^ținta pierde/, "pierd"),
  stealsWording,
  returnedWording: (text) =>
    lowerFirst(text).replace(/^readuce ținta la viață/, "sunt readuși la viață"),
  yourMinionsWording: (text) => text.replace(/^Ceilalți slujitori ai tăi/, "Slujitorii tăi"),
  onlyIfWording,
  splashOnlyClause,
  eachOfWording,
  requiresWording: (text) => text.replace(IF, "Doar dacă "),
  requirementWording: (text) =>
    text.startsWith("Dacă ") ? `doar ${lowerFirst(text)}` : lowerFirst(text),
  requirementLine: (text) => lowerFirst(text).replace(/\.$/, ""),
  anyOfWording: (texts) => joinConditions(texts, "Niciodată", " sau "),
  allOfWording: (texts) => joinConditions(texts, "Întotdeauna", " și "),
  seconds,
  blockedAttacks: BLOCKED_ATTACKS,
  blockedAttack: BLOCKED_ATTACK,
  damageTaken,
  triggerWhen: TRIGGER_WHEN,
  secondPerson,
  arrowsWhen: { "bearer-hits": "lovesc", "bearer-fails-to-hit": "nu reușesc să lovească" },
  chantOrShoutEnds: "de fiecare dată când o incantație sau un strigăt se încheie asupra lui",
  energyEmpty: "dacă Energia sa ajunge la 0",
  dropped: DROPPED,
  targetsWords: {
    ally: "un aliat",
    "other-ally": "un alt aliat",
    foe: "un inamic",
  },
  nextSkill: NEXT_SKILL,
  yourNextSkill: YOUR_NEXT_SKILL,
  creates: "de fiecare dată când creezi o creatură",
  areaAroundCreated: AREA_AROUND_CREATED,
  nextSkillKind: {
    "attack-skill": ["abilitate de atac", "abilități de atac"],
    spell: ["vrajă", "vrăji"],
    hex: ["blestem", "blesteme"],
    signet: ["sigiliu", "sigilii"],
    "signet-at-foe": ["sigiliu care țintește un inamic", "sigilii care țintesc un inamic"],
    "shout-or-chant": ["strigăt sau incantație", "strigăte sau incantații"],
    any: ["abilitate", "abilități"],
  },
  lowerFirst,
  aCategory,
  negatedText,
  yourCondition,
  typeWord,
  splashSide: SPLASH_SIDE,
  auraWho: AURA_WHO,
  groundAnchorText: {
    caster: "în poziția ta",
    corpse: "în poziția sa",
    target: "în poziția țintei tale",
  },
  share,
  categoryNoun,
  weaponText: {
    axe: "Atac cu toporul",
    sword: "Atac cu sabia",
    hammer: "Atac cu ciocanul",
    daggers: "Atac cu pumnalele",
    scythe: "Atac cu coasa",
    spear: "Atac cu sulița",
    bow: "Atac cu arcul",
    melee: "Atac corp la corp",
  },
  chainRoleText: {
    lead: "Atac principal.",
    "off-hand": "Atac secundar.",
    dual: "Atac dublu.",
  },
  followsText: {
    lead: "Trebuie să urmeze unui atac principal.",
    "off-hand": "Trebuie să urmeze unui atac secundar.",
    dual: "Trebuie să urmeze unui atac dublu.",
  },
  neededWeapon: NEEDED_WEAPON,
  weaponWord: WEAPON_WORD,
  typeText: TYPE_TEXT,
  areaText: AREA_TEXT,
  areaAroundTarget: AREA_AROUND_TARGET,
  targetText: TARGET_TEXT,
  areaWho: AREA_WHO,
  s: () => " s",
  onTarget: () => "asupra țintei",
  composedLastsAtBase: (p) => (p.lasts === p.at ? p.base : `${seconds(p.lasts)} (${p.base})`),
  attributes: (p) => `atributele de ${p.name}`,
  attributes2: () => "atributele",
  attributePrimaryS: (p) =>
    p.scope === "primary" ? "atributul primar" : `atributele ${scopeWord(p.scope, true)}`,
  setTo: (p) => `${p.scope} ${p.scope.startsWith("atributul ") ? "setat" : "setate"} la ${p.rank}`,
  allAttributes: () => "toate atributele",
  toAllAllAttributes: (p) => `${p.amount} la ${p.value}`,
  renewedWheneverAChantOrShoutEnds: (p) =>
    `se reînnoiește de fiecare dată când o incantație sau un strigăt se încheie asupra ${p.selfOnly ? "ta" : "lui"}`,
  renewedWheneverYouCastItCastsA: (p) =>
    `se reînnoiește de fiecare dată când ${p.selfOnly ? "lansezi" : "lansează"} o vrajă`,
  reappliedWheneverYouCastItCastsA: (p) =>
    `se reaplică de fiecare dată când ${p.selfOnly ? "lansezi" : "lansează"} o vrajă asupra unui inamic`,
  renewedWheneverYouTakeItTakesElemental: (p) =>
    `se reînnoiește de fiecare dată când ${p.selfOnly ? "primești" : "primește"} daune elementale`,
  renewedWheneverAnEnchantmentOnYouIt: (p) =>
    `se reînnoiește de fiecare dată când un farmec asupra ${p.selfOnly ? "ta" : "lui"} se încheie`,
  gainAdrenalineFasterSlower: (p) =>
    `câștigi Adrenalină cu ${p.shown} mai ${p.faster > 0 ? "repede" : "încet"}`,
  onTheBearerExpireFaster: (p) => `${p.what} de pe purtător expiră cu ${p.stat} mai repede`,
  enchantmentsAndStances: () => "farmecele și posturile",
  enchantments: () => "farmecele",
  stances: () => "posturile",
  yourAttacksAgainstItHaveCriticalChance: (p) =>
    `atacurile tale împotriva lui au ${p.criticalChanceBonus}% șansă de lovitură critică`,
  armorAgainstYourAttacksWhileItHas: (p) =>
    `${p.armorModifier} armură împotriva atacurilor tale${p.onlyWhileNoOtherHex ? " cât timp nu are alte blesteme" : ""}`,
  youTheBearer: (p) => (p.selfOnly ? "tine" : "purtător"),
  endsIfYouEndsIfTheBearer: (p) =>
    p.selfOnly
      ? `se încheie dacă ${secondPerson(p.phrase)}`
      : `se încheie dacă purtătorul ${p.phrase}`,
  healthDegeneration: (p) => `−${p.healthPips} degenerare a Vieții`,
  healthRegeneration: (p) => `+${p.healthPips} regenerare a Vieții`,
  healthRegenerationForEachEnchantmentOnYou: (p) =>
    `+${p.pips} regenerare a Vieții pentru fiecare farmec asupra ta (maximum ${p.max})`,
  energyDegeneration: (p) => `−${p.energyPips} degenerare a Energiei`,
  energyRegeneration: (p) => `+${p.energyPips} regenerare a Energiei`,
  healthLostPerSkill: (p) => `−${count(p.amount, "Viață")} pentru fiecare abilitate folosită`,
  healthRegenerationForEachConditionOnYou: (p) =>
    `${p.healthPipsPerCondition} regenerare a Vieții pentru fiecare afecțiune asupra ta`,
  health: () => "Viață",
  hex: () => "blestem",
  energy: () => "Energie",
  condition: () => "afecțiune",
  regenerationForEachOnYou: (p) =>
    `${p.pips} regenerare de ${p.what} pentru fiecare ${p.each} asupra ta`,
  armorWhileWielding: (p) => `${p.sign}${p.armorModifier} armură${wielding(p.weapon)}`,
  armorWhileNotMoving: (p) => `${p.armorWhileStill} armură cât timp stai pe loc`,
  healthPerSecondWhileMoving: (p) =>
    `${count(p.healthPerSecondWhileMoving, "Viață")} pe secundă cât timp te miști`,
  healthPerSecond: (p) => `+${count(p.healthPerSecond, "Viață")} pe secundă`,
  healthPerSecondMoreInEarshotOf: (p) =>
    `+${count(p.healthPerSecondNearSpirit, "Viață")} pe secundă în plus la distanță de strigăt de un spirit`,
  spellsCastInEarshotOfASpirit: (p) =>
    `vrăjile lansate la distanță de strigăt de un spirit se reîncarcă cu ${p.faster}% mai repede`,
  chanceToDoubleStrikeWhileWielding: (p) =>
    `+${p.chance}% șansă de a lovi de două ori${wielding(p.weapon)}`,
  armorNotBelow: (p) => `−${p.amount} armură (nu sub ${p.floor})`,
  movesAtSpeed: (p) => `se mișcă la ${p.speed}% din viteză`,
  movesAtSpeedWhileEnchanted: (p) => `se mișcă la ${p.speed}% din viteză cât timp e sub un farmec`,
  speedBoostsHaveNoEffect: () => "sporurile de viteză nu au efect",
  cannotGainAdrenaline: () => "nu poate câștiga Adrenalină",
  whenThisEndsYouReturnToWhere: () => "când se încheie, te întorci în locul în care ai lansat-o",
  whenThisEndsYouShadowStepTo: (p) =>
    `când se încheie, faci un Pas prin umbră la aliatul asupra căruia ai lansat-o și toate abilitățile tale sunt dezactivate pentru ${p.seconds} secunde`,
  ofAttacksMiss: (p) => `${p.attackMissChance}% din atacuri ratează`,
  maximumHealthAtMost: (p) => `−${p.fraction}% din Viața maximă (cel mult ${p.cap})`,
  maximumHealth: (p) => `+${count(p.maxHealthBonus, "Viață")} maximă`,
  maximumHealthPerEnchantment: (p) =>
    `+${count(p.maxHealthBonusPerEnchantment, "Viață")} maximă pentru fiecare farmec`,
  maximumEnergy: (p) => `+${count(p.maxEnergyBonus, "Energie")} maximă`,
  maximumHealthPerPointOfMaximumEnergy: (p) =>
    `+${count(p.per, "Viață")} maximă pentru fiecare punct de Energie maximă`,
  yourMinionsDealDamage: (p) => `slujitorii tăi provoacă ${count(p.minionDamageBonus, "daune")}`,
  loseMaximumHealthEachTimeAMinion: (p) =>
    `pierzi ${p.minionHitHealthLossPercent}% din Viața maximă de fiecare dată când un slujitor de-al tău lovește`,
  conditionsYouWouldReceiveGoToYour: () =>
    "afecțiunile pe care le-ai primi trec în schimb la cel mai apropiat slujitor al tău",
  healing: (p) => `${p.more ? "+" : "−"}${p.change} la vindecare`,
  weaponDamage: (p) => `${p.change}% daune ale armei`,
  dealsDamage: (p) => `provoacă ${p.more ? "+" : "−"}${count(p.change, "daune")}`,
  noDeathPenalty: () => "fără penalizare la moarte",
  whenTheBearerDiesSoDoesIts: () => "când purtătorul moare, moare și invocatorul său",
  alliesYouResurrectReturnWithHealthAnd: (p) =>
    `aliații pe care îi învii revin cu +${count(p.health, "Viață")} și +${count(p.energy, "Energie")}`,
  youDieTheBearerDiesWhenIt: (p) => `${p.selfOnly ? "mori" : "purtătorul moare"} când se încheie`,
  leavesAnExploitedCorpse: () => "lasă un cadavru exploatat",
  takeFromPhysicalDamage: (p) => `primești ${p.sign}${p.amount} din daunele fizice`,
  elementalDamageTakenIsDamage: (p) =>
    `daunele elementale primite sunt ${damageNoun(p.elementalDamageTakenAs)}`,
  physicalDamageTakenIsDamage: (p) =>
    `daunele fizice primite sunt ${damageNoun(p.physicalDamageTakenAs)}`,
  physicalDamageDealtIsDamage: (p) =>
    `daunele fizice provocate sunt ${damageNoun(p.physicalDamageDealtAs)}`,
  elementalDamageDealtIsDamage: (p) =>
    `daunele elementale provocate sunt ${damageNoun(p.elementalDamageDealtAs)}`,
  takeFromSpiritsAttacks: (p) => `primești ${p.damageFromSpiritAttacks} din atacurile spiritelor`,
  attacksAttacksDealDamage: (p) =>
    `${weaponAttacks(p.weapon)} provoacă ${damageNoun(p.attackDamageType)}`,
  attacksHaveArmorPenetration: (p) =>
    `atacurile au ${p.attackArmorPenetration}% penetrare a armurii`,
  attacksAttacksDealLessMoreDamage: (p) =>
    `${weaponAttacks(p.weapon)} provoacă cu ${count(p.amount, "daune")} ${p.delta < 0 ? "mai puțin" : "mai mult"}`,
  and: () => " și ",
  immuneToAnd: (p) => `imun la ${p.names}`,
  setOnFire: () => "în flăcări",
  or: () => " sau ",
  cannotBeOr: (p) => `nu poate fi ${p.names}`,
  attacksFromAttacks: (p) =>
    `${p.adrenalineGain}${p.adrenalineGainFasterFrom === "attacks" ? " din atacuri" : ""}`,
  yourEliteEliteSkillSUse: (p) =>
    `${p.skillType === "elite" ? "abilitățile tale de elită folosesc" : p.skillType === "spell" ? "vrăjile tale folosesc" : "sigiliile tale folosesc"} ${p.name}`,
  uses: (p) => `următoarea ta folosire de ${borrowedKind(p.skillType, false)}`,
  sUse: (p) => `următoarele tale ${p.uses} folosiri de ${borrowedKind(p.skillType, true)}`,
  yourNext: (p) => `pentru ${p.next} se folosește ${p.name}`,
  spellsTakeAsLongToCast: (p) => `vrăjile au nevoie de ${p.castTimeMultiplier}× timpul de lansare`,
  skillsButAttacksTakeAsLongTo: (p) =>
    `abilitățile, cu excepția atacurilor, au nevoie de ${p.skillActivationMultiplier}× timpul de activare`,
  spellsAreInterruptedByAttacks: () => "vrăjile sunt întrerupte de atacuri",
  slowerFaster: (p) => (p.attackDurationMultiplier > 1 ? "mai încet" : "mai repede"),
  attacksWhileWielding: (p) => `ataci cu ${p.change}% ${p.way}${wielding(p.weapon)}`,
  conditionsYouApplyLastLongerWhileWielding: (p) =>
    `afecțiunile pe care le aplici durează cu ${p.longer}% mai mult${wielding(p.weapon)}`,
  enchantmentsYouMaintainCostTheUpkeep: (p) =>
    `farmecele pe care le întreții costă ${p.upkeepMultiplier}× întreținerea`,
  spellsThatCauseOvercastCauseMoreAs: (p) =>
    `vrăjile care provoacă Supraîncărcare provoacă cu ${p.overcastSurcharge} mai mult la final`,
  arrowsMoveAsFast: (p) => `săgețile sunt de ${p.projectileSpeedMultiplier}× mai rapide`,
  cannotCastSpells: () => "nu poate lansa vrăji",
  cannotAttack: () => "nu poate ataca",
  cannotUseResurrectionSkills: () => "nu poate folosi abilități de înviere",
  cannotBeTheTargetOfEnemySpells: (p) =>
    p.whileCasting
      ? "nu poate fi ținta vrăjilor inamice cât timp lansează vrăji"
      : "nu poate fi ținta vrăjilor inamice",
  cannotBeTheTargetOfSpells: () => "nu poate fi ținta vrăjilor",
  hostileSpellsTargetingYouFail: () => "vrăjile ostile care te țintesc eșuează",
  attacksAgainstYouMiss: () => "atacurile împotriva ta ratează",
  strippedOfAllEnchantmentsAndCannotBe: () => "pierde toate farmecele și nu poate primi altele",
  cannotBeTheTargetOfEnchantments: () => "nu poate fi ținta farmecelor",
  cannotUseShoutsOrChants: () => "nu poate folosi strigăte sau incantații",
  cannotUseSignets: () => "nu poate folosi sigilii",
  cannotBlockItsCasterSAttacks: () => "nu poate bloca atacurile invocatorului său",
  cannotBeBlockedByBlindedFoes: () => "nu poate fi blocat de inamicii orbiți",
  cannotBlock: () => "nu poate bloca",
  renewedForSecondsIfMovingAsIt: (p) =>
    `se reînnoiește pentru ${p.renewsWhileMoving} secunde dacă te miști când ar trebui să se încheie`,
  cannotBeKnockedDown: () => "nu poate fi doborât",
  cannotBeKnockedDownByAFoe: () => "nu poate fi doborât de un inamic",
  endsIfItPreventsAKnockdown: () => "se încheie dacă previne o doborâre",
  youDoNotSufferExtraDamageFrom: () => "nu primești daune suplimentare de la o lovitură critică",
  cannotLandCriticalHits: () => "nu poate da lovituri critice",
  immuneToCriticalHits: () => "imun la lovituri critice",
  spellsHaveDoubleTheDivineFavorBonus: (p) =>
    `vrăjile de ${p.attribute} au dublul bonusului de Favoare divină`,
  attackSkillAttackSkills: (p) =>
    p.once
      ? p.attackSkillsOnly === true
        ? "abilitate de atac"
        : BLOCKED_ATTACK[p.against]
      : p.attackSkillsOnly === true
        ? "abilitățile de atac"
        : BLOCKED_ATTACKS[p.against],
  whileBelowHealth: (p) => ` cât timp ai sub ${p.blockBelowHealth}% Viață`,
  whileUnderOr: (p) => ` cât timp ești afectat de ${p.value}`,
  fromFoesUnderOr: (p) => ` de la inamicii afectați de ${p.value}`,
  whileAttacking: (p) => (p.blockWhileAttacking ? " cât timp ataci" : ""),
  blocksTheNextChanceToBlock: (p) =>
    p.once
      ? `blochează următorul ${p.what}${p.attacker}${p.below}${p.under}${p.attacking}`
      : `${p.chance}% șansă de a bloca ${p.what}${p.attacker}${p.below}${p.under}${p.attacking}`,
  within: (p) => within(p.radius, p.radius2),
  alliesTo: (p) => `aliații ${p.around} față de ${p.bearer}: ${p.status}`,
  whileWielding: (p) => wielding(p.weapon),
  whileHoldingAWeaponOtherThan: (p) =>
    ` cât timp mânuiești o armă alta decât ${NEEDED_WEAPON[p.not]}`,
  againstFoesThatAreNotMoving: (p) =>
    p.criticalChanceBonusVersus === undefined ? "" : " împotriva inamicilor care stau pe loc",
  criticalChance: (p) => `${p.chance}% șansă de lovitură critică${p.holding}${p.versus}`,
  gainEnergyPerCriticalHit: (p) =>
    `câștigi ${count(p.energyPerCritical, "Energie")} pentru fiecare lovitură critică`,
  wheneverYouSuccessfullyLandACriticalHit: (p) =>
    `de fiecare dată când dai o lovitură critică, câștigi ${count(p.healthPerCritical, "Viață")}`,
  refreshesEveryTimeYouLandACritical: () =>
    "se reînnoiește de fiecare dată când dai o lovitură critică",
  theNextTimeYouLandACritical: (p) =>
    p.endsWhenFired
      ? "data viitoare când dai o lovitură critică"
      : "de fiecare dată când dai o lovitură critică",
  with: (p) =>
    p.weapon === undefined ? p.critical : `${p.critical} cu ${NEEDED_WEAPON[p.weapon]}`,
  removeStatusFromYourTarget: (p) =>
    p.kind === "remove-status"
      ? `${p.when}: ${lowerFirst(p.text)} de pe ținta ta`
      : `${p.when}: ${lowerFirst(p.text)}`,
  ifOneIsRemovedYouLoseEnergy: (p) =>
    `dacă unul este înlăturat, pierzi ${count(p.energyIfRemoved, "Energie")} sau se încheie`,
  endsAfterIncomingAttackS: (p) =>
    `se încheie după ${p.endsAfterAttacks2 === 1 ? `${p.endsAfterAttacks} atac primit` : count(p.endsAfterAttacks, "atacuri primite")}`,
  endsAfterYourNextAttackSHit: (p) =>
    p.endsAfterAttackCount2 === 1
      ? "se încheie după următorul tău atac, fie că lovește, ratează sau e blocat"
      : `se încheie după următoarele tale ${count(p.endsAfterAttackCount, "atacuri")}, fie că lovesc, ratează sau sunt blocate`,
  noEffectWhileUnderOr: (p) => `fără efect cât timp ești afectat de ${p.suppressedWhileUnder}`,
  yourNextAttackSCannotBeBlocked: (p) =>
    p.unblockableAttacks2 === 1
      ? "următorul tău atac nu poate fi blocat"
      : `următoarele tale ${count(p.unblockableAttacks, "atacuri")} nu pot fi blocate`,
  attacksCannotBeBlocked: (p) => `${weaponAttacks(p.weapon)} nu pot fi blocate`,
  whileYouWieldAnAWeapon: (p) =>
    `cât timp mânuiești o armă ${damageWeapon(p.weaponDamage)}, ${p.hit}`,
  forEachEnchantmentRemovedSCasterLoses: (p) =>
    `pentru fiecare farmec de ${p.name} înlăturat, invocatorul lui ${p.name2} pierde ${p.percentOfMax}% din Viața maximă`,
  with2: (p) => (p.weapon === undefined ? "" : ` cu ${NEEDED_WEAPON[p.weapon]}`),
  endsAfterHitS: (p) =>
    `se încheie după ${p.count2 === 1 ? `${p.count} lovitură` : count(p.count, "lovituri")}${p.how}`,
  spellSpells: (p) => (p.one ? "vrajă" : count(p.count, "vrăji")),
  yourNextCostsCostLessEnergy: (p) =>
    p.one
      ? `${yourNextOne(p.next)} costă cu ${count(p.costReduction, "Energie")} mai puțin`
      : `următoarele tale ${p.next} costă cu ${count(p.costReduction, "Energie")} mai puțin`,
  yourNextRechargesRechargeFaster: (p) =>
    p.one
      ? `${yourNextOne(p.next)} se reîncarcă cu ${p.rechargeFaster}% mai repede`
      : `următoarele tale ${p.next} se reîncarcă cu ${p.rechargeFaster}% mai repede`,
  forYourNext: (p) => `pentru ${yourNextOne(p.next)}`,
  theirProjectilesMoveAsFast: (p) =>
    `proiectilele lor sunt de ${p.projectileSpeedMultiplier}× mai rapide`,
  noOvercast: () => "fără Supraîncărcare",
  spreadsToAdjacentCombatants: () => "se răspândește la combatanții adiacenți",
  nextAttackSkillDamage: (p) =>
    `următoarea abilitate de atac: ${p.condition}: +${count(p.more, "daune")}`,
  attacks: () => "atacă",
  makesAMeleeAttack: () => "face un atac corp la corp",
  moves: () => "se mișcă",
  takesDamage: (p) => `primește ${p.damageTakenMultiplier} daune`,
  takesDamageFromTheNextAttack: (p) =>
    `primește ${damageTaken(p.attackDamageTakenMultiplier)} daune de la următorul atac`,
  damageTaken2: (p) => `−${count(p.damageReduction, "daune")} primite`,
  damageTakenPerRankOfAtMost: (p) =>
    `−${count(p.now, "daune")} primite (${p.perRank} pe rang de ${p.attribute}, cel mult ${p.max})`,
  damageTakenMoreEachHit: (p) =>
    `−${count(p.step, "daune")} primite, cu încă ${p.step} la fiecare lovitură`,
  theNextHitDealsLessDamage: (p) =>
    `următoarea lovitură provoacă cu ${count(p.nextDamageReduction, "daune")} mai puțin`,
  damageTakenWhileCastingS: (p) =>
    `−${count(p.amount, "daune")} primite cât timp lansezi ${plural(typeName(p.skillType))}`,
  lessDamage: (p) => `cu ${p.value}% mai puține ${damageNoun(p.type)}`,
  lessDamageFromFoesWithAHex: (p) =>
    `cu ${p.fraction}% mai puține daune de la inamicii cu un blestem de ${p.name}`,
  lessDamageFromFoesSufferingFrom: (p) =>
    `cu ${p.fraction}% mai puține daune de la inamicii afectați de ${p.name}`,
  damageTakenFromFoesWithLessHealth: (p) =>
    `−${count(p.damageReductionFromWeakerFoe, "daune")} primite de la inamicii cu mai puțină Viață`,
  damageTakenFromFoesWithACondition: (p) =>
    `−${count(p.damageReductionFromConditionedFoe, "daune")} primite de la inamicii cu o afecțiune`,
  lessDamageFromSpells: (p) => `cu ${p.less}% mai puține daune de la vrăji`,
  damageOverInASecondIsHealed: (p) => `daunele de peste ${p.cap} într-o secundă sunt vindecate`,
  physicalItsPhysicalDamageTheDamageIt: (p) =>
    p.from === "physical"
      ? "din daunele sale fizice"
      : "din daunele pe care le primește de la atacuri",
  whichTakesLessOfIt: (p) => `, care primește cu ${p.reduction} mai puțin din ele`,
  goesToItsCaster: (p) => `${shareOf(p.fraction, p.hits)} merg la invocatorul său${p.less}`,
  theDamageYouTakeGoesToYour: (p) =>
    `${shareOf(p.redirectsDamageToMinion, "din daunele pe care le primești")} merg la cel mai apropiat slujitor al tău`,
  damageFromASingleHitIsCapped: (p) =>
    `daunele unei singure lovituri sunt limitate la ${p.maxDamageFractionPerHit}% din Viața maximă`,
  eachHitItCapsCostsTheCaster: (p) =>
    `fiecare lovitură pe care o limitează costă invocatorul ${count(p.casterEnergyPerReduction, "Energie")} și se încheie când invocatorul nu poate plăti`,
  damageFromASingleAttackIsCapped: (p) =>
    `daunele unui singur atac sunt limitate la ${p.attackDamageCapFraction}% din Viața maximă`,
  lifeStolen: (p) => `−${p.lifeStealReduction} viață furată`,
  yourHealthSacrificesAreLarger: (p) =>
    `sacrificiile tale de Viață sunt cu ${p.sacrificeMultiplier}% mai mari`,
  knockdownsLastAtLeastS: (p) => `doborârile durează cel puțin ${p.knockdownMinSeconds} s`,
  itsSpiritLosesHealthEachTime: (p) =>
    `spiritul său pierde ${count(p.sourceLosesHealth, "Viață")} de fiecare dată`,
  reappliedAsItWouldEndWhileYou: (p) =>
    `se reaplică atunci când s-ar încheia, cât timp ${p.selfOnly ? "ai" : "are"} alt blestem`,
  chantsAndShoutsLastLongerOnIt: (p) =>
    `incantațiile și strigătele durează cu ${p.longer}% mai mult asupra lui`,
  attacksDealLessMoreDamage: (p) =>
    `atacurile provoacă cu ${count(p.attackDamageDelta, "daune")} ${p.attackDamageDelta2 < 0 ? "mai puțin" : "mai mult"}`,
  movesFaster: (p) => `se mișcă cu ${p.moveSpeedMultiplier}% mai repede`,
  healthRegenerationDegeneration: (p) =>
    `${p.healthPips} ${p.healthPips2 > 0 ? "regenerare" : "degenerare"} a Vieții`,
  armor: (p) => `${p.armorModifier} armură`,
  attacksFaster: (p) => `atacă cu ${p.value}% mai repede`,
  aOr: (p) => `o ${categoryList(p.categories)}`,
  listComma: () => ", ",
  whileUnderOr2: (p) => `cât timp ești afectat de ${p.under}: ${p.gains}`,
  once: () => "o dată",
  times: (p) => `de ${p.stat} ori`,
  endsAfterItTakesEffect: (p) => `se încheie după ce are efect ${p.times}`,
  theNextHexFailsAndItsCaster: (p) =>
    `următorul blestem eșuează, iar invocatorul său primește ${count(p.damage, "daune")}`,
  theNextSpellItCastsAtFoe: (p) =>
    `următoarea vrajă pe care o lansează asupra unui ${p.on === "foe-targeted" ? "inamic" : "aliat"} eșuează: ${p.what}`,
  theNextTouchSkillsUsedAgainstYou: (p) =>
    `următoarele ${count(p.failsFoeTouchSkills, "abilități de atingere")} folosite împotriva ta eșuează`,
  foesWithinFoes: (p) =>
    p.area === undefined ? `inamicii pe o rază de ${p.radius}` : `inamicii ${p.area}`,
  moreEachSecond: (p) => `, cu încă ${p.growth} în fiecare secundă`,
  eachSecondItAndTakeDamage: (p) =>
    `în fiecare secundă, ${p.hitsBearer ? "el și " : ""}${p.foes} primesc ${count(p.damage, "daune")}${kindWord(p.kind)}${p.more}`,
  second: () => "secundă",
  seconds2: (p) => `${p.every} secunde`,
  everySecondSeconds: (p) => `la fiecare ${p.value}: ${p.what}`,
  itsSpiritLosesHealthForEachOne: (p) =>
    `spiritul său pierde ${count(p.amount, "Viață")} pentru fiecare creatură rănită`,
  itsSpiritLosesHealthForEachOne2: (p) =>
    `spiritul său pierde ${count(p.amount, "Viață")} pentru fiecare creatură vindecată`,
  everyAttack: () => "fiecare atac",
  theNextAttack: () => "următorul atac",
  theNextAttacks: (p) => `următoarele ${count(p.times, "atacuri")}`,
  typelessAsDamage: (p) => (p.type === "typeless" ? "" : ` ca ${damageNoun(p.type)}`),
  ofTheDamageOfThatHitIt: (p) =>
    `${p.share}% din daunele de la ${p.attacks} care îl lovesc se întorc la atacator${p.kind}, până la ${p.max}`,
  eachAttackItLandsHasAChance: (p) =>
    `fiecare atac pe care îl reușește are ${p.chance}% șansă să-și provoace daunele sieși, până la ${p.max}`,
  theNextDamageOrLifeStealHeals: (p) =>
    `următoarele daune sau furturi de viață vindecă în schimb cu aceeași valoare, până la ${p.reversesNextDamage}`,
  theNextDamageIsNegatedAndIts: (p) =>
    `următoarele daune sunt anulate, iar sursa lor primește în schimb aceeași valoare, până la ${p.cap}`,
  meleeAttacksNeitherHitNorFailTo: (p) =>
    `atacurile corp la corp nici nu lovesc, nici nu ratează, ci provoacă fiecare ${count(p.damage, "daune")}`,
  allDamageHealsForThatMuchInstead: (p) =>
    `toate daunele vindecă în schimb cu aceeași valoare, până la ${p.cap} pe lovitură`,
  theNextDamageOrLifeStealThat: (p) =>
    `următoarele daune sau furturi de viață care ${p.selfOnly ? "te-ar" : "l-ar"} ucide sunt anulate`,
  whenOneAllySIsSpentIt: () => "când cel al unui aliat se epuizează, se încheie pe toți ceilalți",
  gainMoreStrikeStrikesOfAdrenalinePer: (p) =>
    `câștigi încă ${p.extraStrikesPerHit2 === 1 ? `${p.extraStrikesPerHit} lovitură` : count(p.extraStrikesPerHit, "lovituri")} de Adrenalină pentru fiecare lovitură`,
  skillsRechargeFaster: (p) => `abilitățile se reîncarcă cu ${p.skillRechargeFaster}% mai repede`,
  skillsCostMoreLessEnergy: (p) =>
    `abilitățile costă cu ${p.change}% ${p.change2 > 0 ? "mai multă" : "mai puțină"} Energie`,
  spellsAndBindingRitualsRechargeFaster: (p) =>
    `vrăjile și ritualurile de legare se reîncarcă cu ${p.faster}% mai repede`,
  spellsRechargeFaster: (p) => `vrăjile se reîncarcă cu ${p.spellRechargeFaster}% mai repede`,
  bindingRitualsRechargeFaster: (p) =>
    `ritualurile de legare se reîncarcă cu ${p.faster}% mai repede`,
  enchantmentsRechargeFaster: (p) =>
    `farmecele de ${p.name} se reîncarcă cu ${p.faster}% mai repede`,
  hexTheTargetSYour: (p) => (p.category === "hex" ? "folosirile țintei de" : "folosirile tale de"),
  skillsHaveArmorPenetration: (p) => `abilitățile de ${p.name} au ${p.pierce}% penetrare a armurii`,
  yourTheBearerSSkillsCannotBe: (p) =>
    `abilitățile ${p.selfOnly ? "tale" : "purtătorului"} nu pot fi întrerupte`,
  theNextTimeYouWouldBeInterrupted: () => "data viitoare când ai fi întrerupt, nu ești",
  youCannotBeInterruptedEachTimeYou: (p) =>
    `nu poți fi întrerupt; de fiecare dată când ai fi, pierzi ${count(p.amount, "Energie")} sau acest efect se încheie`,
  youCannotBeInterruptedEachTimeYou2: (p) =>
    `nu poți fi întrerupt; de fiecare dată când ai fi, pierzi 1 farmec de ${p.profession} sau acest efect se încheie`,
  conditionsOnExpireFaster: (p) => `afecțiunile de pe ${p.bearer} expiră cu ${p.faster} mai repede`,
  hexesOnExpireFaster: (p) => `blestemele de pe ${p.bearer} expiră cu ${p.faster}% mai repede`,
  theNextHexOnLastsLonger: (p) =>
    `următorul blestem de ${p.of} pe ${p.bearer} durează cu ${p.longer} mai mult`,
  hexesCastOnTakeAsLongTo: (p) =>
    `blestemele lansate pe ${p.bearer} au nevoie de ${p.times}× timpul de lansare`,
  otherAlliesSpellsOnTakeAsLong: (p) =>
    `vrăjile altor aliați pe ${p.bearer} au nevoie de ${p.times}× timpul de lansare`,
  yourSpellsOnTakeAsLongTo: (p) =>
    `vrăjile tale pe ${p.bearer} au nevoie de ${p.times}× timpul de lansare`,
  enchantmentsCastOnCostLessEnergyMinimum: (p) =>
    `farmecele lansate pe ${p.bearer} costă cu ${count(p.less, "Energie")} mai puțin, minimum 1`,
  hitsWithAnAttack: () => "lovește cu un atac",
  failsToHit: () => "nu reușește să lovească",
  hitsWithAnAttackSkill: () => "lovește cu o abilitate de atac",
  skillEffectEndsIfYouUseA: (p) =>
    p.selfOnly || p.category === "skill-effect"
      ? "se încheie dacă folosești o abilitate"
      : "se încheie dacă purtătorul folosește o abilitate",
  endsIfYouUseAnAdrenalSkill: () => "se încheie dacă folosești o abilitate cu adrenalină",
  endsIfYouUseANonAdrenal: () => "se încheie dacă folosești o abilitate fără adrenalină",
  endsIfYouUseANonSkill: (p) =>
    `se încheie dacă folosești o abilitate care nu este ${indefinite(p.kind)}`,
  endsIfYouUseAnAttackSkill: () => "se încheie dacă folosești o abilitate de atac",
  endsIfYouUseASkillOn: () => "se încheie dacă folosești o abilitate asupra lui",
  endsIfYouUseASkillThat: (p) =>
    `se încheie dacă folosești o abilitate care nu este ${indefinite(p.NEXT_SKILL_KIND)}`,
  hexHexedEnchanted: (p) => (p.category === "hex" ? "blestemat" : "fermecat"),
  becomesOr: (p) => `devine ${p.gained}`,
  theBearerIsDestroyedWhenItExpires: () => "purtătorul este distrus când expiră",
  theMinionsYouItTookBecomeMasterless: (p) =>
    `slujitorii pe care i-${p.selfOnly ? "ai" : "a"} luat rămân fără stăpân când se încheie`,
  whenTheBearerDiesRisesWhereIt: (p) =>
    p.masterless === true
      ? `când purtătorul moare, ${p.stands} se ridică acolo unde a căzut, fără stăpân`
      : `când moare, ${p.stands} se ridică în locul lui`,
  composedKindBoundWhenOn: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.on],
  endsIfItEndsIfYou: (p) =>
    p.onFoe ? `se încheie dacă ${p.when}` : `se încheie dacă ${secondPerson(p.when)}`,
  all: (p) => (p.once && p.against === "all" ? blockAnswerWording(p.text) : p.text),
  whileHoldingAnItem: (p) =>
    p.onlyWhileHoldingItem && !p.holdingSaid ? `${p.stats} cât timp ții un obiect` : p.stats,
  composedIndexText: (p) => (p.index === 0 ? p.text : capitalize(p.text)),
  listSentence: () => ". ",
  physicalAttacks: (p) =>
    p.weapon !== undefined
      ? `atacurile ${WEAPON_WORD[p.weapon]}`
      : p.physicalOnly
        ? "atacurile fizice"
        : "atacurile",
  attackSkillsPhysicalAttacks: (p) => (p.attackSkillsOnly ? weaponSkills(p.weapon) : p.value),
  foesYourHitGetFor: (p) =>
    `inamicii loviți de ${yours(p.attacks)} primesc ${p.statusName} pentru ${p.durationSeconds}`,
  foesYourHitTake: (p) => `inamicii loviți de ${yours(p.attacks)} primesc ${p.riderDamage}`,
  foesYourHitLose: (p) =>
    `inamicii loviți de ${yours(p.attacks)} pierd ${counted(p.count, p.count2, p.category)}`,
  andSoDoFoesAdjacentToThem: (p) => `${p.pop}, la fel și inamicii adiacenți lor`,
  stealUpToHealth: (p) => `${p.attacks} fură până la ${count(p.amount, "Viață")}`,
  yourPetSAttacksHealYouFor: (p) => `atacurile animalului tău te vindecă cu ${p.amount}`,
  yourInterruptFoesTheyHit: (p) => `${yours(p.attacks)} întrerup inamicii pe care îi lovesc`,
  your: (p) => `${yours(p.attacks)}: ${p.text}`,
  attackSkillsPhysicalAttacks2: (p) =>
    p.attackSkillsOnly
      ? weaponSkills(p.weapon)
      : p.weapon === undefined
        ? "atacurile fizice"
        : `atacurile ${WEAPON_WORD[p.weapon]}`,
  foesThatBlockYourGetFor: (p) =>
    `inamicii care blochează ${yours(p.attacks)} primesc ${p.statusName} pentru ${p.durationSeconds}`,
  foesThatBlockYour: (p) => `inamicii care blochează ${yours(p.attacks)}: ${lowerFirst(p.text)}`,
  damage: (p) => damageOf(p.amount, p.type),
  physical: () => "fizice",
  elemental: () => "elementale",
  armor2: () => "armură",
  listSpace: () => " ",
  listColon: () => ": ",
  fullStop: () => ".",
  againstProjectileAttacks: (p) => {
    const text = armorAgainst(p.text);
    return p.projectile ? `${text} împotriva atacurilor la distanță` : text;
  },
  thatAllyIsHealedFor: (p) => `acel aliat este vindecat cu ${p.amount}`,
  youLoseItsCasterLoses: (p) => (p.bearerIsCaster ? "pierzi" : "invocatorul său pierde"),
  energy2: (p) => `${p.who} ${count(p.amount, "Energie")}`,
  orSpell: (p) => `vrajă ${p.value}`,
  wheneverYouCastItCastsAnA: (p) =>
    `de fiecare dată când ${p.bearerIsCaster ? "lansezi" : "lansează"} ${indefinite(nounFirst(p.spell))} asupra unui aliat, ${p.value}`,
  composedKindBoundWhenEvent: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.event],
  youOrItOr: (p) => (p.bearerIsCaster ? p.phrases : p.phrases2),
  whenItOrOrAtOnce: (p) => (p.length === 0 ? p.death : `când ${p.others}, sau imediat ${p.death}`),
  whenItOr: (p) => `când ${p.on}`,
  composedBearerIsCaster: (p) => (p.bearerIsCaster ? YOUR_NEXT_SKILL : NEXT_SKILL),
  theNextTime: (p) => `data viitoare când ${p.doer}`,
  composedEventWhenOf: (p) =>
    p.event === "bearer-hits"
      ? "lovesc"
      : p.event === "bearer-fails-to-hit"
        ? "nu reușesc să lovească"
        : p.whenOf,
  wheneverYourArrowsOr: (p) => `de fiecare dată când săgețile tale ${p.on}`,
  wheneverOnACreatureWithLessHealth: (p) =>
    `de fiecare dată când ${p.doer}${p.victimHasLessHealth === undefined ? "" : " asupra unei creaturi cu mai puțină Viață"}`,
  and2: () => ", și ",
  andAnd: (p) => (p.when === undefined ? p.each : `${p.when}: ${p.each}`),
  youItAnd: (p) => `${p.when}: ${p.bearerIsCaster ? "tu" : "el"} și ${p.answer}`,
  youAndAllPartyMembersAreHealed: (p) =>
    `${DROPPED}: tu și toți membrii grupului sunteți vindecați cu ${p.healed}`,
  composedWhat: (p) => `${DROPPED}: ${p.what}`,
  meleeHitsWithAMeleeAttackHits: (p) =>
    p.weapon === "melee"
      ? "lovește cu un atac corp la corp"
      : `lovește cu ${NEEDED_WEAPON[p.weapon]}`,
  meleeIsHitByAFoeS: (p) =>
    p.weapon === "melee"
      ? "este lovit de atacul corp la corp al unui inamic"
      : `este lovit de atacul unui inamic cu ${NEEDED_WEAPON[p.weapon]}`,
  with3: (p) => `${TRIGGER_WHEN[p.event]} cu ${NEEDED_WEAPON[p.weapon]}`,
  youGainEnergy: (p) => `câștigi ${count(p.amount, "Energie")}`,
  allYourSkillsAreRecharged: () => "toate abilitățile tale se reîncarcă",
  yourPartyIsHealedFor: (p) => `grupul tău este vindecat cu ${p.amount}`,
  takeDamage: (p) => `${lowerFirst(p.upTo)} primesc ${damageOf(p.amount, p.type)}`,
  areHealedFor: (p) => `${lowerFirst(p.upTo)} sunt vindecați cu ${p.amount}`,
  composedUpToText: (p) => `${lowerFirst(p.upTo)}: ${lowerFirst(p.text)}`,
  ifTargetFoeDiesWhileHexedWith: (p) =>
    p.bearerIsFoe
      ? "dacă inamicul țintă moare cât timp e sub acest blestem"
      : "dacă un aliat moare cât timp e sub acest farmec",
  and3: (p) => `${p.who}, ${p.flatMap}`,
  hasASpellInterrupted: () => "este întrerupt în timp ce lansează o vrajă",
  isStruckForDamageWhileUsingA: (p) =>
    `primește ${damageNoun(p.damageType)} în timp ce folosește o abilitate`,
  takesDamageFromAFoe: (p) => `primește ${damageNoun(p.damageType)} de la un inamic`,
  takesMoreThanDamageFromAFoe: (p) =>
    `primește mai mult de ${count(p.minDamage, "daune")} de la un inamic`,
  hasItsHealthDroppedBelowByDamage: (p) =>
    `are Viața scăzută sub ${p.healthBelow}% din cauza daunelor`,
  isMoreThanFromYou: (p) => `este la mai mult de ${p.apartBeyond} de tine`,
  hitsWithAAttack: (p) => `lovește cu un atac ${CHAIN_WORD[p.chainRole]}`,
  isHitByAnAttackAAttack: (p) =>
    `este lovit de un atac${p.role === undefined ? "" : ` ${CHAIN_WORD[p.role]}`} al invocatorului său`,
  blocksAAttack: (p) => `blochează un atac ${blockWord(p.blocked)}`,
  losesAEnchantment: (p) => `pierde un farmec de ${p.name}`,
  hex2: (p) =>
    p.scopeAdjective === "" ? "blestem" : `blestem ${scopeWord(p.scopeAdjective, false)}`,
  appliesAnAToAFoe: (p) => `aplică un ${p.words} unui inamic`,
  spell: (p) => (p.type === undefined ? "vrajă" : typeName(p.type)),
  onAllyAnAllyAFoe: (p) => ` asupra unui ${p.targets === "ally" ? "aliat" : "inamic"}`,
  castsAnA: (p) => `lansează ${indefinite(nounFirst(p.words))}${p.on}`,
  non: (p) => `nu de ${typeFirstWord(p.notType)}`,
  elite: () => "de elită",
  adrenal: () => "cu adrenalină",
  skill: () => "abilitate",
  isTargetedByYour: (p) => `este țintit de ${indefinite(skillPhrase(p.words))} pe care o folosești`,
  on: (p) =>
    p.targets === undefined
      ? ""
      : ` asupra ${{ ally: "unui aliat", "other-ally": "unui alt aliat", foe: "unui inamic" }[p.targets]}`,
  usesAnA: (p) => `folosește ${indefinite(skillPhrase(p.words))}${p.on}`,
  health2: (p) => count(p.amount, "Viață"),
  energy3: (p) => count(p.amount, "Energie"),
  takeDamage2: (p) => `primesc ${damageOf(p.amount, p.type)}`,
  loseAllAllS: (p) =>
    `pierd ${p.value} ${p.count === 1 ? CATEGORY[p.category].one : CATEGORY[p.category].many}`,
  all2: (p) => allSide(p.side),
  upTo: (p) => `până la ${p.maxTargets} ${p.side}`,
  withinOfThatCreature: (p) =>
    AREA_AROUND_CREATED.get(p.radius) ?? `pe o rază de ${p.radius2} de acea creatură`,
  gain: (p) => `câștigi ${p.answer}`,
  youGain: (p) => `${p.when}: ${p.gains ? `câștigi ${p.answers}` : p.answers}`,
  onIt: () => "asupra lui",
  damageOnIt: (p) => p.value + `${damageOf(p.amount, p.type)} ${p.perCount}`,
  composedWhenWhat: (p) => `${p.when}: ${p.what}`,
  itsAdjacentAllies: () => "aliații săi adiacenți",
  itsAlliesWithin: (p) => `aliații săi ${p.area ?? `pe o rază de ${p.radius}`}`,
  itsAdjacentAlliesItsAlliesWithin: (p) =>
    !p.bearerIsFoe ? `${lowerFirst(p.foesWithin)}${p.only}` : p.value,
  bearerBlocksMeleeMeleeProjectile: (p) =>
    p.on === "bearer-blocks-melee" ? "corp la corp" : "la distanță",
  whenYouBlockYouAndAlliesAre: (p) =>
    `când blochezi, tu și aliații ${p.area} sunteți vindecați cu ${p.amount}`,
  eachBlockCostsYouEnergyOrThis: (p) =>
    `fiecare blocare te costă ${count(p.amount, "Energie")} sau acest efect se încheie`,
  youGainEnergyForEachSuccessfulAttack: (p) =>
    `câștigi ${count(p.amount, "Energie")} pentru fiecare atac ${blockWord(p.kind)} blocat`,
  wheneverYouBlockAAttackThisWay: (p) =>
    `de fiecare dată când blochezi astfel un atac ${blockWord(p.kind)}, atacatorul primește ${damageOf(p.amount, p.type)}`,
  withinOfYouFoes: (p) =>
    `inamicii ${AREA_TEXT.get(p.radius) ?? `pe o rază de ${p.radius2} de tine`}`,
  ifYouBlockAAttackSufferFrom: (p) =>
    `dacă blochezi un atac ${blockWord(p.kind)}, ${p.foes} suferă de ${p.statusName} pentru ${p.resolveMagnitudeAtRanks} secunde`,
  ifYouBlockAAttack: (p) =>
    `dacă blochezi un atac ${blockWord(p.kind)}, ${p.foes}: ${lowerFirst(p.text)}`,
  stealsHealthFromThatFoe: (p) => `fură ${count(p.amount, "Viață")} de la acel inamic`,
  loses: (p) => `pierde ${counted(p.count, p.count2, p.category)}`,
  itTakesDamage: (p) => `primește ${damageOf(p.amount, p.type)}`,
  takeDamage3: (p) => `${p.splashed} primesc ${damageOf(p.amount, p.type)}`,
  thatAttackIsInterruptedAndAnd: (p) => `${p.when}, acel atac este întrerupt și ${p.hurt}`,
  itIsInterruptedAndYouLoseEnergy: (p) =>
    `${p.when}, este întrerupt și pierzi ${count(p.amount, "Energie")} sau acest efect se încheie`,
  ofThatSkillSBaseEnergyCost: (p) => `${p.share} din costul de bază în Energie al acelei abilități`,
  energy4: (p) => count(p.amount, "Energie"),
  youAreHealedAreHealedIsHealed: (p) =>
    p.bearerIsCaster && p.length === 0
      ? "ești vindecat"
      : p.bearerIsCaster
        ? "sunteți vindecați"
        : "este vindecat",
  forOfThatSkillSEnergyCost: (p) =>
    `${p.healed} cu ${p.share} din costul în Energie al acelei abilități`,
  forWord: (p) => `${p.healed} cu ${p.amount}`,
  plus: () => " plus ",
  youGainGainsPlus: (p) => `${p.bearerIsCaster ? "câștigi" : "câștigă"} ${p.gains}`,
  theNearestOf: (p) => `cel mai apropiat dintre ${p.splashed}`,
  upTo2: (p) => `până la ${p.maxTargets} ${p.splashed}`,
  itAndLoseEnergy: (p) => `el și ${p.others} pierd ${count(p.amount, "Energie")}`,
  bearerFoesFoesOtherFoes: (p) => (p.to === "bearer-foes" ? "inamici" : "alți inamici"),
  inTheAreaSufferItToo: (p) => `și ${p.who} din zonă o suferă`,
  ifASpellItThatSkill: (p) => (p.spellsOnly ? "dacă e o vrajă, aceasta" : "acea abilitate"),
  takesThisSkillSSlotForSeconds: (p) =>
    `${p.which} ia locul acestei abilități pentru ${p.seconds} secunde`,
  youEnterTheSameStance: () => "intri în aceeași postură",
  youLoseEnergyOrThisEnds: (p) => `pierzi ${count(p.amount, "Energie")} sau acest efect se încheie`,
  thatAttackIsInterrupted: (p) => `${p.when}, acel atac este întrerupt`,
  takes: (p) => `primește ${p.dealt} ${p.when}`,
  bearerFatalDamageNegatedAnd: (p) =>
    p.on === "bearer-fatal-damage-negated" ? "și" : `${p.when},`,
  theFoeWhoDealtItTakesDamage: (p) =>
    `${p.then} inamicul care le-a provocat primește ${damageOf(p.amount, p.type)}`,
  thatAttackerIsHealedFor: (p) => `${p.when}, acel atacator este vindecat cu ${p.amount}`,
  bearerGainsEnchantmentEnchantmentHexOrEnchantment: (p) =>
    p.on === "bearer-gains-enchantment" ? "farmec" : "blestem sau farmec",
  theCasterOfThatTakesDamage: (p) =>
    `${p.when}, cel care a lansat acel ${p.gained} primește ${damageOf(p.amount, p.type)}`,
  theHealerTakesDamage: (p) => `${p.when}, vindecătorul primește ${damageOf(p.amount, p.type)}`,
  ofThatTarget: (p) => `${lowerFirst(p.upTo)} față de acea țintă ${p.what}${p.paid}`,
  healsItsCasterFor: (p) => `își vindecă invocatorul cu ${p.amount} ${p.when}`,
  itsCasterGainsEnergy: (p) => `invocatorul său câștigă ${count(p.amount, "Energie")} ${p.when}`,
  theNextSkillYouUseItUses: (p) =>
    `următoarea abilitate pe care o ${p.bearerIsCaster ? "folosești" : "folosește"} are nevoie de încă ${p.seconds} secunde ca să se reîncarce`,
  itsCasterStealsHealth: (p) => `invocatorul său fură ${count(p.amount, "Viață")} ${p.when}`,
  theNearestOfTakes: (p) => `cel mai apropiat dintre ${p.allies} primește`,
  take: (p) => `${p.allies} primesc`,
  upToTake: (p) => `până la ${p.maxTargets} ${p.allies} primesc`,
  composedAlliesText: (p) => `${p.allies}: ${lowerFirst(p.text)}`,
  onAFoe: (p) => `${p.when} asupra unui inamic`,
  adjacentToYou: () => "adiacenți ție",
  withinAroundYou: (p) => `${p.area ?? `pe o rază de ${p.radius}`} în jurul tău`,
  otherAdjacentToYouWithinAroundYou: (p) =>
    p.includesCentre === true
      ? `${SPLASH_SIDE[p.hits]} ${p.value}`
      : `${otherSide(SPLASH_SIDE[p.hits])} ${p.value}`,
  takeDamage4: (p) => `${p.yours}, ${p.reached} primesc ${damageOf(p.amount, p.type)}`,
  composedYoursReachedText: (p) => `${p.yours}, ${p.reached}: ${lowerFirst(p.text)}`,
  composedBearerIsCasterSaid: (p) =>
    p.bearerIsCaster ? yourCondition(p.said) : ifItWording(p.said),
  composedWhenConditionText: (p) => `${p.when}, ${p.condition}: ${lowerFirst(p.text)}`,
  bearer: (p) => lowerFirst(p.target === "bearer" ? p.bearer : p.text),
  nextAttackSkill: (p) => `următoarea abilitate de atac: ${p.statusName} ${p.durationSeconds}`,
  nextAttackSkill2: (p) => `următoarea abilitate de atac: ${p.text}`,
  skillTargetAroundItsTarget: (p) => (p.at === "skill-target" ? " (în jurul țintei sale)" : ""),
  withYourNext: (p) => `cu ${yourNextOne(p.next)}${p.around}: ${lowerFirst(p.text)}`,
  costsCostEnergy: (p) => `costă ${count(p.energyBase, "Energie")}`,
  costsCostLessEnergy: (p) => `costă cu ${count(p.energyPercentOff, "Energie")} mai puțin`,
  costsCostLessEnergyMinimum: (p) =>
    `costă cu ${count(p.energyDiscount, "Energie")} mai puțin (minimum ${p.energyFloor})`,
  costsCostMoreEnergy: (p) => `costă cu ${count(p.energySurcharge, "Energie")} mai mult`,
  castsCastInstantly: (p) => (p.one ? "se lansează instantaneu" : "se lansează instantaneu"),
  castsCastFaster: (p) => `se lansează cu ${p.activationMultiplier} mai repede`,
  takesTakeAsLongToCast: (p) =>
    `${p.one ? "are" : "au"} nevoie de ${p.activationMultiplier}× timpul de lansare`,
  castsCastFaster2: (p) => `se lansează cu ${p.activationSecondsLess} mai repede`,
  rechargesRechargeFaster: (p) => `se reîncarcă cu ${p.rechargeFaster} mai repede`,
  rechargesRechargeSlower: (p) => `se reîncarcă cu ${p.rechargeSlower} mai încet`,
  lastsLastLongerShorter: (p) =>
    `durează cu ${p.durationMultiplier} mai ${p.durationMultiplier2 > 1 ? "mult" : "puțin"}`,
  healsHealLessMoreNotTheDivine: (p) =>
    `${p.one ? "vindecă" : "vindecă"} cu ${p.value} mai ${p.healMultiplier < 1 ? "puțin" : "mult"}${p.sparesDivineFavor ? ", fără bonusul de Favoare divină" : ""}`,
  isAreNotEasilyInterrupted: (p) => (p.one ? "nu este întreruptă ușor" : "nu sunt întrerupte ușor"),
  overcastYouBy: (p) => `îți provoacă ${p.overcastPerUse} Supraîncărcare`,
  andAttack: (p) =>
    `atac ${p.chainRoles
      .split(" și ")
      .map((role) => CHAIN_LOOKUP[role] ?? role)
      .join(" și ")}`,
  attackSkillSkill: (p) =>
    p.weapon !== undefined
      ? `abilitate de atac ${WEAPON_WORD[p.weapon]}`
      : p.type === undefined
        ? "abilitate"
        : typeName(p.type),
  hexHexesS: (p) => (p.one ? p.kind : plural(p.kind)),
  thatTargetsAFoeThatTargetA: (p) => (p.one ? "care țintește un inamic" : "care țintesc un inamic"),
  thatTargetsYouThatTargetYou: (p) => (p.one ? "care te țintește" : "care te țintesc"),
  halfRanged: () => "la jumătate de rază",
  notFlashEnchantments: (p) => (p.notFlash ? " (fără farmecele fulger)" : ""),
  whileHoldingAnItem2: (p) => (p.whileHoldingItem ? "cât timp ții un obiect, " : ""),
  nextNext: (p) => {
    const target = p.whose.includes("țint");
    return p.one
      ? `următoarea folosire${target ? " a țintei" : ""} de`
      : `următoarele ${p.uses} folosiri${target ? " ale țintei" : ""} de`;
  },
  cannotBeInterrupted: () => "nu poate fi întreruptă",
  cannotBeBlocked: () => "nu poate fi blocată",
  costsLessEnergy: (p) => `costă cu ${count(p.energyDiscount, "Energie")} mai puțin`,
  castsInstantly: () => "se lansează instantaneu",
  rechargesInstantly: () => "se reîncarcă instantaneu",
  s2: (p) => `${p.value} s`,
  takesSLongerToRecharge: (p) => `are nevoie de încă ${p.extraRechargeSeconds} ca să se reîncarce`,
  yourNextAnd: (p) => `${yourNextOne(p.NEXT_SKILL_KIND)} ${p.does}`,
  youLoseAllEnergyAsItIs: () => "pierzi toată Energia în momentul lansării",
  youGainOfItsEnergyCost: (p) => `câștigi ${p.energyGainOfCost} din costul său în Energie`,
  itRechargesFaster: (p) => `se reîncarcă cu ${p.fraction}% mai repede`,
  rechargesInstantly2: (p) => `${p.name} se reîncarcă instantaneu`,
  forYourNextSkill: () => "pentru următoarea ta folosire de abilitate",
  ifItIsAAnd: (p) => `dacă este ${indefinite(p.kind)}, ${p.does}`,
  suffer: (p) => `suferă de ${p.sufferedWhat}`,
  forWord2: (p) => `${p.statusName} pentru ${p.durationSeconds} (${p.status})`,
  a: (p) => `${aCategory(p.category)} de ${p.owners}`,
  ifItInterruptsASkill: () => "Dacă întrerupe o abilitate",
  ifThatActionWasASpell: () => "Dacă acea acțiune era o vrajă",
  ifThatActionWasAnAttack: () => "Dacă acea acțiune era un atac",
  ifItKillsTheTarget: () => "Dacă ucide ținta",
  ifItResurrects: () => "Dacă învie",
  ifASpiritDiedInThisWay: () => "Dacă un spirit a murit astfel",
  ifWasRemoved: (p) => `Dacă a fost înlăturat ${aCategory(p.category)}`,
  ifItRemoves: (p) => `Dacă înlătură ${aCategory(p.category)}`,
  ifTargetIsBelowHealth: (p) => `Dacă ținta are sub ${p.fraction}% Viață`,
  ifTargetIsAboveHealth: (p) => `Dacă ținta are peste ${p.fraction}% Viață`,
  ifYouHaveLessThanHealth: (p) => `Dacă ai mai puțin de ${p.fraction}% Viață`,
  ifYouHaveLessHealthThanYour: () => "Dacă ai mai puțină Viață decât animalul tău",
  ifYourPetHasLessHealthThan: () => "Dacă animalul tău are mai puțină Viață decât tine",
  ifItFollowsOffHandAnOff: (p) => `Dacă urmează unui atac ${CHAIN_WORD[p.role]}`,
  ifTargetHas: (p) => `Dacă ținta are ${p.filteredCategory}`,
  ifTargetHasOr: (p) => `Dacă ținta are ${p.categories}`,
  ifYouHave: (p) => `Dacă ai ${aCategory(p.category)}`,
  ifYouHaveA: (p) => `Dacă ai ${aCategory(p.category)} de ${p.name}`,
  other: (p) => (p.excluding === undefined ? "" : "alt "),
  ifYouHaveNo: (p) => `Dacă nu ai ${noneOf(p.category, p.other !== "")}`,
  ifYouHaveNo2: (p) => `Dacă nu ai ${noneOf(p.category, p.other !== "", p.name)}`,
  ifTargetIsCastingASpellOr: (p) =>
    p.orChant === true
      ? "Dacă ținta lansează o vrajă sau o incantație"
      : "Dacă ținta lansează o vrajă",
  ifTargetIsUsingASkill: () => "Dacă ținta folosește o abilitate",
  ifTargetHasNoOtherHex: (p) => `Dacă ținta nu are alte blesteme de ${p.name}`,
  ifTargetIsNotAdjacentToAny: () => "Dacă ținta nu este adiacentă niciunui aliat",
  ifTargetIsNotNearAnyAllies: () => "Dacă ținta nu este lângă niciun aliat",
  ifTargetHasNoAlliesWithin: (p) => `Dacă ținta nu are aliați pe o rază de ${p.radius}`,
  ifTargetIsNearAnyOfYour: () => "Dacă ținta este lângă unul dintre aliații tăi",
  ifAnyOfYourAlliesIsWithin: (p) =>
    `Dacă unul dintre aliații tăi este pe o rază de ${p.radius} de țintă`,
  ifTargetIsWithinEarshot: () => "Dacă ținta este la distanță de strigăt",
  ifTargetIsWithinOfYou: (p) => `Dacă ținta este pe o rază de ${p.radius} de tine`,
  ifTargetIsNotMoving: () => "Dacă ținta nu se mișcă",
  ifTargetIsKnockedDown: () => "Dacă ținta este doborâtă",
  ifTargetIsMoving: () => "Dacă ținta se mișcă",
  ifTargetIsAFoe: () => "Dacă ținta este un inamic",
  ifTargetIsMovingFasterThanNormal: () => "Dacă ținta se mișcă mai repede decât normal",
  ifAnyFoeIsKnockedDownIf: (p) =>
    p.knockedDown === true
      ? `Dacă un inamic ${p.where} este doborât`
      : `Dacă un inamic este ${p.where}`,
  ifYouHitOrMoreFoes: (p) => `Dacă lovești ${p.atLeast} sau mai mulți inamici`,
  ifNumberOrMore: (p) => `Dacă ${p.countAll} sunt ${p.atLeast} sau mai mulți`,
  ifAreNoMoreThan: (p) => `Dacă ${p.countAll} nu sunt mai mulți de ${p.countAll2}`,
  ifTargetHas2: (p) => `Dacă ținta are ${p.statusName}`,
  ifTargetDoesNotHave: (p) => `Dacă ținta nu are ${p.statusName}`,
  ifYouHaveMoreEnergyThanTarget: () => "Dacă ai mai multă Energie decât ținta",
  ifYouHaveLessThanEnergy: (p) => `Dacă ai mai puțin de ${count(p.amount, "Energie")}`,
  ifYouAreOvercast: () => "Dacă ești în Supraîncărcare",
  ifYouWield: (p) => `Dacă mânuiești ${NEEDED_WEAPON[p.weapon]}`,
  ifYouHoldAShield: () => "Dacă ții un scut",
  ifYouAreHoldingAnItem: () => "Dacă ții un obiect",
  ifTargetHasLessHealthThanYou: () => "Dacă ținta are mai puțină Viață decât tine",
  ifTargetHasMoreHealthThanYou: () => "Dacă ținta are mai multă Viață decât tine",
  ifTargetIsAttacking: () => "Dacă ținta atacă",
  ifTargetIsNotAttacking: () => "Dacă ținta nu atacă",
  ifTargetIsCastingASpellOr2: () => "Dacă ținta lansează o vrajă sau atacă",
  ifTargetIsASummonedCreature: () => "Dacă ținta este o creatură invocată",
  ifNoSpiritIsWithinOfYou: (p) => `Dacă niciun spirit nu este ${withinYou(p.radius, p.radius2)}`,
  ifASpiritIsWithinOfYou: (p) => `Dacă un spirit este ${withinYou(p.radius, p.radius2)}`,
  ifYouControlOrFewerS: (p) => `Dacă controlezi ${p.count} sau mai puține ${plural(p.creature)}`,
  ifASpiritOrACorpseIs: (p) =>
    `Dacă un spirit sau un cadavru este ${withinYou(p.radius, p.radius2)}`,
  ifAnAllyIsDeadWithin: (p) => `Dacă un aliat este mort ${within(p.radius, p.radius2)}`,
  ifTargetIsNearACorpseOr: () => "Dacă ținta este lângă un cadavru sau animalul său este mort",
  ifTargetIsWithinOfACorpse: (p) =>
    `Dacă ținta este pe o rază de ${p.radius} de un cadavru sau animalul său este mort`,
  composedType: (p) => (p.type === undefined ? "" : typeWord(p.type)),
  healthForEachAllyMax: (p) =>
    `, +${count(p.amount, "Viață")} pentru fiecare aliat ${p.area} (max. ${p.max})`,
  allPartyMembers: () => "Toți membrii grupului",
  allItsPartyMembers: () => "Toți membrii grupului său",
  allAlliedMinions: () => "Toți slujitorii aliați",
  yourOtherMinions: () => "Ceilalți slujitori ai tăi",
  within2: (p) => `${definiteSide(p.Who)} ${p.area ?? `pe o rază de ${p.radius}`}`,
  adjacent: (p) => `${definiteSide(p.who)} adiacenți`,
  nearby: (p) => `${definiteSide(p.who)} din apropiere`,
  within3: (p) =>
    p.area === undefined
      ? `${definiteSide(p.Who)} pe o rază de ${p.radius}`
      : `${definiteSide(p.Who)} ${p.area}`,
  loseThatSame: (p) =>
    `pierd ${CATEGORY[p.category].gender === "f" ? "aceeași" : "același"} ${CATEGORY[p.category].one}`,
  loseAllAll: (p) => `pierd ${allCategory(p.category)}`,
  onThem: () => "asupra lor",
  loseOneForEachOnThem: (p) =>
    `pierd ${indefinite(CATEGORY[p.category].one)} pentru fiecare ${p.countEach}`,
  lose: (p) => `pierd ${counted(p.count, p.count2, p.category)}`,
  enchantmentAnA: (p) =>
    p.onlyBearing !== undefined && CATEGORY[p.onlyBearing].gender === "f" ? "o" : "un",
  with4: (p) => (p.onlyBearing === undefined ? "" : ` cu ${aCategory(p.onlyBearing)}`),
  usingSkills: (p) =>
    p.onlyUsing === undefined
      ? ""
      : ` care folosesc ${p.onlyUsing === "attack" ? "abilități de atac" : plural(typeName(p.onlyUsing))}`,
  dead: (p) => (p.dead === true ? `${p.living} morți` : p.living),
  targetAndCasterAroundYouCasterAround: (p) =>
    `${p.includesCentre === true ? `Ținta și ${lowerFirst(p.reached)}` : p.reached}${p.around === "caster" ? " din jurul tău" : ""}${p.alsoAround === "caster" ? " din jurul țintei și al tău" : ""}${p.bearing}${p.using}${p.onlyIf}`,
  upTo3: (p) => `Până la ${p.maxTargets} ${indefiniteSide(lowerFirst(p.who))}`,
  inItsRange: () => "din raza sa",
  inTheArea: () => "din zonă",
  foes: () => "inamicii",
  allEveryoneYouAndAlliesAllies: (p) =>
    p.affects === "all" ? "toți" : p.includesCaster ? "tu și aliații" : "aliații",
  enemiesFoesAllEveryoneYouAndAllies: (p) => `${p.value} ${within(p.radius, p.radius2)}`,
  whenSprung: () => "când se declanșează",
  after: (p) => `după ${seconds(p.delaySeconds)}`,
  everyFor: (p) => `la fiecare ${seconds(p.everySeconds)}, timp de ${seconds(p.count)}`,
  whenItEnds: (p) => `Când se încheie, ${p.whom}: `,
  springsByItselfAsItsTimeRuns: () => "Se declanșează singură când îi expiră timpul",
  composedWhoText: (p) => `${capitalize(p.who)}: ${lowerFirst(p.text)}`,
  composedEndingText: (p) => `${p.ending}${lowerFirst(p.text)}`,
  composedConditionText: (p) => `${p.condition}: ${lowerFirst(p.text)}`,
  itsAttacksDealDamage: (p) => `Atacurile sale provoacă ${count(p.magnitude, "daune")}`,
  thisSpiritLosesHealth: (p) => `acest spirit pierde ${count(p.magnitude, "Viață")}`,
  composedCondition: (p) => `${lowerFirst(p.condition)}: `,
  itsAttacks: (p) => `Atacurile sale: ${p.when}${p.what}`,
  health3: (p) => count(p.health, "Viață"),
  health4: (p) => `${count(p.health, "Viață")} (${p.health2})`,
  level: (p) => `nivel ${p.marked}, `,
  lastsSeconds: (p) => `, durează ${p.durationSeconds} secunde`,
  composedCountNameLevelTextHealthTextLasts: (p) =>
    `${p.count} ${p.name} (${p.levelText}${p.healthText}${p.lasts})`,
  itsAttacksDealDamage2: (p) => `Atacurile sale provoacă ${count(p.value, "daune")}`,
  onlyOneAtATimeANew: () => "Doar unul odată: unul nou îl ucide pe cel vechi",
  leavesCorpseCorpsesWhenItDies: (p) =>
    `Lasă ${p.current === 1 ? `${p.corpses} cadavru` : count(p.corpses, "cadavre")} când moare`,
  whenItDiesStandsUpInIts: (p) => `Când moare, ${p.text} se ridică în locul său`,
  listSemicolon: () => "; ",
  inItsRange2: (p) => AREA_TEXT.get(p.radius) ?? "din raza sa",
  composedAffectsWhere: (p) => `${lowerAll(AURA_WHO[p.affects])} ${p.where}`,
  whenItDiesUnderHealthBeginFor: (p) =>
    `Când moare, ${p.who} sub ${p.below} Viață încep să sufere de ${p.statusName} pentru ${p.duration} secunde`,
  whenItDiesDeadPartyMembersAre: (p) =>
    `Când moare, membrii morți ai grupului ${p.where} sunt înviați cu ${p.health}% Viață și 0 Energie`,
  damageTakeDamageAreHealedForHealth: (p) =>
    p.effect === "damage"
      ? `primesc ${count(p.amount, "daune")}`
      : `sunt vindecați cu ${count(p.amount, "Viață")}`,
  max: (p) => ` (max. ${p.max})`,
  whenItDiesPerSecondItLived: (p) =>
    `Când moare, ${p.who} ${p.what} pentru fiecare secundă trăită${p.max}`,
  everySecondsHealsTheMostHurtNon: (p) =>
    `La fiecare ${p.everySeconds} secunde: vindecă cu ${count(p.heal, "Viață")} cel mai rănit aliat care nu e spirit ${p.where}`,
  whenANonSpiritDiesInIts: () => "Când o creatură care nu e spirit moare în raza sa",
  nearby2: (p) => AREA_TEXT.get(p.radius) ?? "din apropiere",
  itsConditionsSpreadToEachNonSpirit: (p) =>
    `${p.when}, afecțiunile sale se răspândesc la fiecare creatură care nu e spirit ${p.where} și are o afecțiune`,
  eachOfItsTypeInItsRange: (p) =>
    `${p.when}, fiecare creatură de tipul său din raza sa cu sub ${p.below} Viață primește ${count(p.damage, "daune")}`,
  holdingAnItem: (p) => (p.onlyWhileHoldingItem ? " care țin un obiect" : ""),
  composedWhoWhereHoldingStatus: (p) => `${p.who} ${p.where}${p.holding}: ${p.status}`,
  perFoeHit: (p) => (p.perTarget === undefined ? "" : " pentru fiecare inamic lovit"),
  forEachMeleeAttackSkillOnYour: (p) =>
    ` pentru fiecare abilitate de atac corp la corp de pe bara ta (cel mult ${p.max})`,
  withinEarshot: (p) => (p.radius === AREA_EARSHOT ? "la distanță de strigăt" : p.area),
  forEverySummonedCreatureYouControlMaximum: (p) =>
    ` pentru fiecare creatură invocată pe care o controlezi ${p.where} (maximum ${count(p.max, "Energie")})`,
  composedZeroAloneEachText: (p) => (p.zero ? `${p.alone} ${p.each}` : `${p.text}, +${p.each}`),
  maximum: (p) => ` (maximum ${p.max})`,
  forEach: (p) => `pentru fiecare ${p.countEach}${p.max}`,
  pointOfEnergyGained: () => "punct de Energie câștigat",
  pointOfEnergyRestrictedByOvercast: () => "punct de Energie restricționat de Supraîncărcare",
  skillDisabledInThisWay: () => "abilitate dezactivată astfel",
  orCasterOnYou: (p) =>
    `${categoryList(p.categories)} ${p.on === "caster" ? "asupra ta" : p.onTarget}`,
  ofYourRecharging: (p) => `dintre ${p.rechargingSkillsNoun} tale aflate în reîncărcare`,
  pointOfEnergyCasterYouHaveThey: (p) =>
    `punct de Energie pe care îl ${p.on === "caster" ? "ai" : "are"}`,
  orRemoved: (p) => `${categoryList(p.categories)} înlăturat`,
  orLost: (p) => `${categoryList(p.categories)} de ${p.name} pierdut`,
  enchantmentYouAreMaintaining: () => "farmec pe care îl întreții",
  secondItWasInEffect: () => "secundă în care a fost activ",
  foeKnockedDown: () => "inamic doborât",
  youHaveEquipped: (p) => `${typeName(p.type)} echipată`,
  adrenalineSkillTheyHave: () => "abilitate cu adrenalină pe care o are",
  foeHit: () => "inamic lovit",
  within4: (p) => `${p.perCountNoun} ${within(p.radius, p.radius2)}`,
  attacksSkillsS: (p) =>
    p.weapon !== undefined
      ? `atacuri ${WEAPON_WORD[p.weapon]}`
      : p.type === undefined
        ? "abilități"
        : plural(typeName(p.type)),
  casterYourTargetS: (p) => (p.on === "caster" ? "tale" : "ale țintei:"),
  s3: (p) => plural(p.perCountNoun),
  pointOfOvercast: () => "punct de Supraîncărcare",
  skillDisabled: () => "abilitate dezactivată",
  rechargingSkill: () => "abilitate în reîncărcare",
  pointOfEnergy: () => "punct de Energie",
  removedOr: (p) => `${categoryList(p.categories)} înlăturat`,
  removedOr2: (p) => `${categoryList(p.categories)} de ${p.name} înlăturat`,
  maintainedEnchantment: () => "farmec întreținut",
  secondHeld: () => "secundă de activare",
  adrenalineSkill: () => "abilitate cu adrenalină",
  deadAlly: () => "aliat mort",
  knockedDownFoeFoe: (p) => (p.knockedDown === true ? "inamic doborât" : "inamic"),
  ally: () => "aliat",
  neverAbove: (p) => `, niciodată peste ${p.upTo}`,
  forEachRemoved: (p) =>
    p.toTarget === true || p.perRemoved === undefined
      ? ""
      : ` pentru fiecare ${CATEGORY[p.perRemoved].one} înlăturat`,
  perPointLost: (p) => (p.perEnergyLost === undefined ? "" : " pentru fiecare punct pierdut"),
  armorPenetration: (p) => ` (${p.armorPenetration}% penetrare a armurii)`,
  dealsDamage2: (p) => `Provoacă ${damageOf(p.magnitude, p.type)}${p.perPointLost}${p.penetration}`,
  deals: () => "Provoacă",
  damage2: (p) => ` daune${typeWord(p.type)}`,
  composedCountedConditionAmount: (p) => `${p.counted}; ${lowerFirst(p.condition)}: +${p.amount}`,
  gainHealthEqualToThisSpellS: () =>
    "Câștigi Viață egală cu bonusul de Favoare divină al acestei vrăji",
  healsIfRelievedOf: (p) => `Vindecă cu ${p.amount} dacă e eliberat de ${p.name}`,
  healsForOfYourCurrentHealthMaximum: (p) =>
    `Vindecă cu ${p.magnitude} din Viața ta actuală (maximum ${count(p.max, "Viață")})`,
  youGainHealth: (p) => `Câștigi ${count(p.amount, "Viață")}`,
  yourPetGainsHealth: (p) => `Animalul tău câștigă ${count(p.amount, "Viață")}`,
  ownerHealsItsOwnerForHealsFor: (p) =>
    p.recipient === "owner" ? `Își vindecă stăpânul cu ${p.amount}` : `Vindecă cu ${p.amount}`,
  healsForEachRemovedHealsForEach: (p) =>
    p.perRemoved !== undefined
      ? `Vindecă cu ${p.amount} pentru fiecare ${CATEGORY[p.perRemoved].one} înlăturat`
      : p.perDestroyedSpirit === true
        ? `Vindecă cu ${p.amount} pentru fiecare spirit distrus`
        : p.perEnergyLost === true
          ? p.recipient === "caster"
            ? `Ești vindecat cu ${p.amount} pentru fiecare punct de Energie pierdut`
            : `Vindecă cu ${p.amount} pentru fiecare punct de Energie pierdut`
          : p.perUsedSkillEnergy === true
            ? `Vindecă cu ${p.magnitude} din costul în Energie al vrăjii`
            : p.value,
  casterYouGainHeals: (p) => (p.recipient === "caster" ? "Câștigi" : "Vindecă cu"),
  health5: () => " Viață",
  casterOnTargetFoeOnThem: (p) =>
    p.recipient === "caster" ? "asupra inamicului țintă" : "asupra lor",
  underHealth: (p) => `, sub ${p.onlyBelowHealthFraction}% Viață`,
  gainOfTheSkillSBaseEnergy: (p) =>
    `Câștigi ${p.magnitude} din costul de bază în Energie al abilității`,
  targetGainsOwnerYouGainGain: (p) => (p.toTarget === true ? "Ținta primește" : "Câștigi"),
  energy5: (p) =>
    `${p.gains} ${count(p.magnitude, "Energie")}${p.perPointLost}${p.perFoeHit}${p.perOwnCreature}${p.perRemoved}`,
  energy6: () => " Energie",
  gain2: () => "Câștigi",
  onTargetFoe: () => "asupra inamicului țintă",
  strikeStrikesOfAdrenalineAdrenaline: (p) =>
    p.units
      ? `${p.current === 1 || p.magnitude === "1" ? `${p.magnitude} lovitură` : count(p.magnitude, "lovituri")} de Adrenalină`
      : count(p.magnitude, "Adrenalină"),
  youGain2: () => "Câștigi",
  targetTargetGainsGain: (p) => (p.recipient === "target" ? "Ținta primește" : "Câștigi"),
  strikesOfAdrenaline: () => " lovituri de Adrenalină",
  targetRegainsAllEnergy: () => "Ținta își recapătă toată Energia",
  casterYouLoseTargetLoses: (p) => (p.on === "caster" ? "Pierzi" : "Ținta pierde"),
  energy7: (p) => `${p.who} ${count(p.magnitude, "Energie")}`,
  stealsUpToEnergy: (p) => `Fură până la ${count(p.magnitude, "Energie")}`,
  stealsUpToHealth: (p) => `Fură până la ${count(p.magnitude, "Viață")}`,
  youStealHealth: (p) => `Furi ${count(p.magnitude, "Viață")}`,
  youSacrificeOfYourMaximumHealth: (p) => `Sacrifici ${p.percentOfMax}% din Viața ta maximă`,
  targetFoeLosesHealth: (p) => `Inamicul țintă pierde ${count(p.magnitude, "Viață")}`,
  targetFoeLoses: () => "Inamicul țintă pierde",
  youLoseHealth: (p) => `Pierzi ${count(p.magnitude, "Viață")}`,
  forEachEnchantmentRemoved: (p) => `${p.lose} pentru fiecare farmec de ${p.whose} înlăturat`,
  loseAllButHealth: (p) => `Pierzi toată Viața cu excepția a ${p.magnitude}`,
  transferOfYourConditionsToFoes: (p) =>
    `Transferi ${p.magnitude} din afecțiunile tale la ${p.foesWithin}`,
  max2: (p) => (p.maxSeconds === undefined ? "" : ` (max. ${seconds(p.maxSeconds)})`),
  withTheTimeEachHasLeft: () => "cu timpul rămas al fiecăreia",
  withMoreTime: (p) => `cu ${p.extend}% mai mult timp${p.max}`,
  foesGetTheTargetSConditionsWith: (p) => `${p.foesWithin} primesc afecțiunile țintei, ${p.value}`,
  loseYourHealthHealForOfIt: (p) =>
    `Pierzi ${shareOf(p.fractionOfCurrent, "din Viața ta")}; te vindeci cu ${p.magnitude}% din ea`,
  whoeverOfYouAndTargetFoeHas: () =>
    "Cel care are mai multă Viață dintre tine și inamicul țintă pierde jumătate din diferență; celălalt câștigă tot atât",
  stacksOnceForEachOnThem: (p) => `. Se cumulează o dată pentru fiecare ${p.countEach}`,
  stacksOnceForEachOnThem2: (p) => p.status + p.value,
  forWord3: (p) => `Timp de ${p.durationSeconds}, ${p.what}`,
  forEachHexRemoved: (p) => ` pentru fiecare blestem de ${p.name} înlăturat)`,
  stackingOnceForEachOnThem: (p) => `, cumulându-se o dată pentru fiecare ${p.countEach}`,
  appliesCasterToYouForUntilIt: (p) =>
    `Aplică ${p.statusName}${p.on === "caster" ? " asupra ta" : ""} ` +
    (p.ends ? `pentru ${p.statusDuration} ` : "până se încheie ") +
    `(${p.status}` +
    p.value +
    p.value2,
  composedStatusNameDurationSeconds: (p) => `${p.statusName} (${p.durationSeconds})`,
  appliesOneOfAtRandom: (p) => `Aplică unul la întâmplare dintre: ${p.choices}`,
  maintainedCasterOnYouEnergyRegenerationWhile: (p) =>
    `Întreținut${p.on === "caster" ? " asupra ta" : ""}: −1 regenerare a Energiei cât timp durează. ` +
    `${capitalize(p.what)}.`,
  losesThatSame: (p) =>
    `Pierde ${CATEGORY[p.category].gender === "f" ? "aceeași" : "același"} ${CATEGORY[p.category].one}`,
  casterLoseRemoves: (p) => (p.from === "caster" ? "Pierzi" : "Înlătură"),
  oneForEachRemovedMax: (p) =>
    `${p.verb} ${indefinite(CATEGORY[p.category].one)} pentru fiecare ${CATEGORY[p.category2].one} înlăturat (max. ${p.max})`,
  oneForEachOnTarget: (p) =>
    `${p.verb} ${indefinite(CATEGORY[p.category].one)} pentru fiecare ${p.countEach}`,
  lose2: (p) => `Pierzi ${counted(p.count, p.count2, p.category)}${ofProfession(p.whose)}`,
  endsTheTargetSStance: () => "Încheie postura țintei",
  forEachSpiritWithinOfIt: (p) =>
    ` pentru fiecare spirit ${AREA_AROUND_TARGET.get(p.near) ?? `pe o rază de ${p.near2} de el`}`,
  numberUpTo: (p) => (typeof p.count === "number" && p.count > 1 ? "până la " : ""),
  and4: (p) =>
    p.orCategory === undefined
      ? ""
      : p.count === "all"
        ? ` și ${CATEGORY[p.orCategory].the}`
        : ` și ${categoryNoun(p.count, p.orCategory)}`,
  removes: (p) =>
    `Înlătură ${p.upTo}${counted(p.count, p.count2, p.category)}${ofProfession(p.whose)}${p.and}${p.perSpirit}`,
  interruptsTheTargetSSpellIfThey: () => "Întrerupe vraja țintei, dacă lansează una",
  interruptsTheTargetSSpellOrChant: () =>
    "Întrerupe vraja sau incantația țintei, dacă lansează una",
  skillInterruptsTheTargetSSkillIf: (p) =>
    p.only === "skill"
      ? "Întrerupe abilitatea țintei, dacă folosește una"
      : "Întrerupe acțiunea țintei: o abilitate sau un atac",
  youAreKnockedDownFor: (p) => `Ești doborât pentru ${seconds(p.durationSeconds)}`,
  knocksDownFor: (p) => `Doboară pentru ${seconds(p.durationSeconds)}`,
  shadowStepsToTheTarget: () => "Face un Pas prin umbră la țintă",
  youAndTheTargetShadowStepTo: () =>
    "Tu și ținta faceți un Pas prin umbră fiecare în locul celuilalt",
  corpseTeleportsYouToThatCorpseShadow: (p) =>
    p.to === "corpse"
      ? "Te teleportează la acel cadavru"
      : "Faci un Pas prin umbră într-un loc din apropiere, în direcția opusă țintei tale",
  health6: (p) => `${p.percent}% Viață`,
  upToYourCurrentHealthYourHealth: (p) =>
    p.casterLosesFractionOfCurrent === 0
      ? "până la Viața ta actuală"
      : `Viața ta după ce pierzi ${share(p.casterLosesFractionOfCurrent)} din ea`,
  perPartyMemberWithin: (p) => ` pentru fiecare membru al grupului ${within(p.radius, p.radius2)}`,
  casterAndTeleportsTheTargetToYou: (p) =>
    p.at === "caster" ? " și teleportează ținta la tine" : "",
  returnsTheTargetToLifeWithAnd: (p) =>
    `Readuce ținta la viață cu ${p.healthText} și ${p.energy}% Energie${p.per}${p.teleport}`,
  returnsEveryDeadAlliedPetToLife: (p) =>
    `Readuce la viață fiecare animal aliat mort ${p.where} cu ${p.health}% Viață`,
  youLoseAllYourRemainingEnergy: () => "Pierzi toată Energia rămasă",
  youGainFor: (p) => `Primești ${p.statusName} pentru ${seconds(p.durationSeconds)} (${p.status})`,
  yourPetGainsFor: (p) =>
    `Animalul tău primește ${p.statusName} pentru ${p.duration} (${p.status})`,
  yourPetMovesToYourTargetAnd: () => "Animalul tău merge la ținta ta și o atacă",
  teleportsTargetToYou: () => "Teleportează ținta la tine",
  destroysTargetAlliedSpirit: () => "Distruge spiritul aliat țintă",
  destroysTargetMinion: () => "Distruge slujitorul țintă",
  nearestSpiritLosesHealthTargetAllyIs: (p) =>
    `Cel mai apropiat spirit pierde ${count(p.magnitude, "Viață")}; aliatul țintă este vindecat cu ${p.healPerPoint} pe punct`,
  nearestSpiritLosesAllEnergyYouGain: (p) =>
    `Cel mai apropiat spirit pierde toată Energia; câștigi ${p.magnitude}% din ea`,
  itsOwnerGainsHealthEqualToThe: () =>
    "Stăpânul său câștigă Viață egală cu daunele pe care le provoacă",
  destroysEveryAlliedSpiritWithin: (p) =>
    `Distruge fiecare spirit aliat ${within(p.radius, p.radius2)}`,
  thisSkillRecharges: () => "Această abilitate se reîncarcă",
  secondsFaster: () => " secunde mai repede",
  thisSkillRechargesInstantly: () => "Această abilitate se reîncarcă instantaneu",
  thisSkillRechargesFaster: (p) => `Această abilitate se reîncarcă cu ${p.fraction}% mai repede`,
  usedSkillThatSkillRechargesInstantlyThis: (p) =>
    p.of === "used-skill"
      ? "Acea abilitate se reîncarcă instantaneu"
      : "Această abilitate se reîncarcă instantaneu",
  loseAllAdrenaline: () => "Pierzi toată Adrenalina",
  rechargesAllYourOtherSkills: () => "Reîncarcă toate celelalte abilități ale tale",
  rechargesAllYourStances: () => "Reîncarcă toate posturile tale",
  rechargesAllYourOtherSkills2: (p) =>
    `Reîncarcă toate celelalte abilități ale tale de ${OTHER_SKILLS[p.which] ?? p.which}`,
  rechargesAllYour: (p) => `Reîncarcă toate ${definiteHeads(p.rechargedKind)} tale`,
  allOfYourSpiritsDie: () => "Toate spiritele tale mor",
  summonsPlusOnePerCorpseExploited: (p) =>
    `Invocă ${p.text}` +
    (p.perExploitedCorpse === true ? ", plus unul pentru fiecare cadavru exploatat" : ""),
  setsATrap: () => "Așază o capcană",
  pulseTargetCreatesASymbolMarksThe: (p) =>
    p.kind === "pulse"
      ? p.anchor === "target"
        ? "Creează un simbol"
        : "Marchează terenul"
      : p.anchor === "corpse"
        ? "Creează o fântână"
        : "Creează o protecție",
  forSeconds: (p) => `${p.what} ${p.where} pentru ${p.magnitude} secunde`,
  seconds3: (p) => `${p.magnitude} secunde`,
  forEachSignetYouHaveEquipped: (p) =>
    p.perOwnSignet === true ? " pentru fiecare sigiliu pe care îl ai echipat" : "",
  allOfTheTargetSSkillsAre: (p) => `Toate abilitățile țintei sunt dezactivate pentru ${p.time}`,
  theTargetSEliteSkillIsDisabled: (p) =>
    `Abilitatea de elită a țintei este dezactivată pentru ${p.time}`,
  oneOfTheTargetSSpellsAt: (p) =>
    `Una dintre vrăjile țintei, la întâmplare, este dezactivată pentru ${p.time}`,
  allOfTheTargetSAttackSkills: (p) =>
    `Toate abilitățile de atac ale țintei sunt dezactivate pentru ${p.time}`,
  theInterruptedSkillIsDisabledFor: (p) =>
    `Abilitatea întreruptă este dezactivată pentru ${p.time}${p.perSignet}`,
  centreInterruptedHoldingThatSkillHaveIt: (p) =>
    p.which === "centre-interrupted"
      ? `care au acea abilitate o au dezactivată pentru ${p.time}`
      : `Acea abilitate și toate abilitățile aceluiași atribut sunt dezactivate pentru ${p.time}`,
  thisSkillBecomesTheOneYouRemoved: (p) =>
    `Această abilitate devine cea pe care ai înlăturat-o pentru ${p.seconds} secunde`,
  thisSkillBecomesThatRandomSpellSpell: (p) =>
    `Această abilitate devine ${p.which === "random-spell" ? "acea vrajă" : "acea abilitate"} pentru același timp`,
  thisSkillBecomesItsTargetSNon: (p) =>
    `Această abilitate devine abilitatea de elită a țintei sale care nu e formă, pentru ${p.magnitude} secunde`,
  takeControlOfTargetEnemySpirit: () => "Preiei controlul spiritului inamic țintă",
  becomeYourMinionsWhileYouBear: (p) => `Devin slujitorii tăi cât timp porți ${p.name}`,
  targetMinionWithAMasterBecomesMasterless: (p) =>
    `Slujitorul țintă cu un stăpân rămâne fără stăpân; unul fără stăpân devine al tău și este vindecat cu ${count(p.magnitude, "Viață")}`,
  leadCountsAsALeadAttackCounts: (p) =>
    p.role === "lead" ? "Contează ca atac principal" : "Contează ca atac secundar",
  targetSuffersOvercast: (p) => `Ținta suferă ${p.magnitude} Supraîncărcare`,
  thisSkillThisSkillThatSkill: (p) =>
    p.of === "this-skill" ? "Această abilitate" : "Acea abilitate",
  forEachRemoved2: (p) =>
    p.perRemoved === undefined ? "" : ` pentru fiecare ${CATEGORY[p.perRemoved].one} înlăturat`,
  takesSecondsLongerToRecharge: (p) =>
    `${p.which} are nevoie de încă ${p.magnitude} secunde ca să se reîncarce${p.each}`,
  that: (p) => ` ${relative(p.onlyIf)}`,
  ifItStrikesAFoe: (p) => `Dacă lovește un inamic${p.whom}: ${lowerFirst(p.text)}`,
  from: (p) => `${p.text} de la ${p.from}`,
  takeDamageForEachPointOfEnergy: (p) =>
    `primesc ${damageOf(p.amount, p.type)}` +
    (p.perEnergyLost === undefined ? "" : " pentru fiecare punct de Energie pierdut"),
  areInterruptedAreInterruptedIfCasting: (p) =>
    p.only === undefined ? "sunt întrerupți" : "sunt întrerupți dacă lansează",
  areKnockedDownForS: (p) => `sunt doborâți pentru ${p.durationSeconds} s`,
  foesFoeCreaturesGain: (p) =>
    p.hits === "foes" || p.hits === "foe-creatures" ? p.suffered : `primesc ${p.sufferedWhat}`,
  gainHealthEqualToThisSpellS2: () =>
    "câștigă Viață egală cu bonusul de Favoare divină al acestei vrăji",
  gain3: (p) =>
    /^vindecă cu /i.test(p.text)
      ? `sunt vindecați cu ${gainWording(p.text)}`
      : `primesc ${lowerFirst(p.text)}`,
  gainHealth: (p) => `câștigă ${count(p.amount, "Viață")}`,
  loseHealth: (p) => `pierd ${count(p.amount, "Viață")}`,
  youFromEach: (p) => `${stealsWording(p.text)} de la fiecare`,
  transferAllTheirConditionsToYou: () => "transferi asupra ta toate afecțiunile lor",
  resurrect: (p) =>
    p.kind === "resurrect"
      ? lowerFirst(p.text).replace(/^readuce ținta la viață/, "sunt readuși la viață")
      : lowerFirst(p.text),
  and5: (p) => (p.length === 0 ? (p.last ?? "") : `${p.parts} și ${p.last2}`),
  perAlliedMinionsOwnMinionsMinionOne: (p) =>
    `; ${lowerFirst(p.text)} ${p.hits === "allied-minions" || p.hits === "own-minions" ? "pe slujitor" : "fiecare"}`,
  per: (p) => ` pentru fiecare ${countedNoun(p.perCountNoun)}`,
  damage3: (p) => `${damageOf(p.amount, p.type)}${p.each}`,
  healHealsEnergy: (p) =>
    p.kind === "heal"
      ? `vindecă cu ${p.amount}${p.each}`
      : `+${count(p.amount, "Energie")}${p.each}`,
  drainsEnergy: (p) => `secătuiește ${count(p.magnitude, "Energie")}`,
  stealsEnergy: (p) => `fură ${count(p.magnitude, "Energie")}`,
  stealsHealth: (p) => `fură ${count(p.magnitude, "Viață")}`,
  resurrectsEnergy: (p) => `învie, ${p.energy}% Energie`,
  resurrectsHealth: (p) => `învie, ${p.health}% Viață`,
  resurrectsPetsHealth: (p) => `învie animalele, ${p.health}% Viață`,
  healsOfYourHealth: (p) =>
    `vindecă cu ${p.percent}% din ${shareOf(p.fractionOfCurrent, "din Viața ta")}`,
  balancesHealthWithTargetFoe: () => "echilibrează Viața cu inamicul țintă",
  allUpTo: (p) => (p.current === p.Infinity ? "toate" : `până la ${p.moving}`),
  andFoesWithinOfIt: (p) =>
    ` și inamicii ${AREA_AROUND_TARGET.get(p.copyToFoesWithin) ?? `pe o rază de ${p.copyToFoesWithin2} de el`}`,
  withOfTheirRemainingDurations: (p) => ` cu ${p.durationMultiplier}% din durata rămasă`,
  movesConditionsFromFoesWithinOfIt: (p) =>
    `Mută ${p.count === "toate" ? "toate afecțiunile" : `${p.count} afecțiuni`}${p.lasting} de la inamicii ${AREA_AROUND_TARGET.get(p.foesWithin) ?? `pe o rază de ${p.foesWithin2} de el`} pe țintă`,
  casterMovesOfYourConditionsToThe: (p) =>
    p.from === "caster"
      ? `Mută ${p.count === "toate" ? "toate afecțiunile tale" : `${p.count} dintre afecțiunile tale`}${p.lasting} pe țintă${p.copies}`
      : `Mută ${p.count === "toate" ? "toate afecțiunile țintei" : `${p.count} dintre afecțiunile țintei`}${p.lasting} pe tine`,
  youAreHealedForForEach: (p) => `${p.moves}; ești vindecat cu ${p.magnitude} pentru fiecare`,
  areDisabledForSeconds: (p) => `sunt dezactivate pentru ${p.seconds} secunde`,
  allOfYourSkills: (p) => `Toate abilitățile tale ${p.time}`,
  allOfYourOtherSkills: (p) => `Toate celelalte abilități ale tale ${p.time}`,
  allOfYourOtherNonAttackSkills: (p) =>
    `Toate celelalte abilități ale tale care nu sunt de atac ${p.time}`,
  allOfYourOtherAttackSkillsYour: (p) =>
    p.exceptWeapon === undefined
      ? `Toate celelalte abilități de atac ale tale ${p.time}`
      : `Abilitățile tale de atac care nu sunt ${WEAPON_WORD[p.exceptWeapon]} ${p.time}`,
  allOfYourNonAttackSkills: (p) => `Toate abilitățile tale care nu sunt de atac ${p.time}`,
  s4: (p) => plural(typeName(p.type)),
  yourAnd: (p) => `Toate ${definiteHeads(p.types)} tale ${p.time}`,
  allOfYourSpells: (p) => `Toate vrăjile tale ${p.time}`,
  allOfYourOther: (p) =>
    p.others
      ? `Toate celelalte ${p.name} ale tale ${p.time}`
      : `Toate ${definiteHeads(p.name)} tale ${p.time}`,
  exceptAnd: (p) => (p.length === 0 ? "" : ` cu excepția ${p.except}`),
  allOfYourNonSkills: (p) =>
    `Toate abilitățile tale care nu sunt de ${p.name}${p.exceptText} ${p.time}`,
  yourWholeParty: () => "Întregul tău grup",
  composedAffectsWhere2: (p) => `${AREA_WHO[p.affects]} ${p.where}`,
  radius: (p) => `rază ${p.radius}`,
  andAroundYou: (p) =>
    `${TARGET_TEXT[p.target]} și ${lowerAll(AREA_WHO[p.affects])} ${p.where} din jurul tău`,
  range: (p) => `distanță ${p.range}`,
  upTo4: (p) => `până la ${p.maxTargets} ${p.who}`,
  withinOfIt: (p) => AREA_AROUND_TARGET.get(p.radius) ?? `pe o rază de ${p.radius2} de el`,
  and6: (p) => `${TARGET_TEXT[p.target]} și ${p.count} ${p.where}`,
  rangeRadius: (p) => `distanță ${p.range}, rază ${p.radius}`,
  free: () => "Gratuită",
  adrenaline: (p) => count(p.amount, "Adrenalină"),
  composedAmount: (p) => ` (${p.amount})`,
  energy8: (p) => `${count(p.cost, "Energie")}${p.base}${p.overcast}`,
  overcast: (p) => `, ${p.overcast} Supraîncărcare`,
  instant: () => "Instantanee",
  composedActivationBase: (p) => (p.activation === p.base ? p.base : `${p.activation} (${p.base})`),
  dealsNoDamage: () => "Nu provoacă daune",
  dealsOnlyDamageDamage: (p) =>
    p.weaponless
      ? `Provoacă doar ${count(p.bonus, "daune")}${p.damageType}`
      : `+${count(p.bonus, "daune")}${p.damageType}`,
  damage4: (p) => `${p.condition}: +${count(p.more, "daune")}`,
  damageOnThem: (p) => `+${count(p.amount, "daune")} ${p.perCount}`,
  cannotBeBlocked2: () => "Nu poate fi blocat",
  cannotBeBlocked3: (p) => `${p.condition}: nu poate fi blocat`,
  chanceToMissWithOrLess: (p) =>
    `${p.chance}% șansă de a rata cu ${p.name} la ${p.rank} sau mai puțin`,
  resultsInACriticalHit: () => "Dă o lovitură critică",
  resultsInACriticalHit2: (p) => `${p.condition}: dă o lovitură critică`,
  hitsUpToAdjacentFoesToo: (p) => `Lovește și până la ${p.cleaveTargets} inamici adiacenți`,
  hitsEveryAdjacentFoe: (p) => `${p.condition}: lovește fiecare inamic adiacent`,
  armorPenetration2: (p) => `${p.armorPenetration}% penetrare a armurii`,
  ifBlocked: (p) => `Dacă e blocat: ${lowerFirst(p.text)}`,
  onACriticalHit: (p) => `La o lovitură critică: ${lowerFirst(p.text)}`,
  ifItFailsToHit: (p) => `Dacă nu lovește: ${lowerFirst(p.text)}`,
  asItIsUsed: (p) => `Când este folosită: ${lowerFirst(p.text)}`,
  allYourPreparationsAreRemoved: () => "Toate pregătirile tale sunt înlăturate",
  fliesAsFast: (p) => `Zboară de ${p.multiplier}× mai repede`,
  fliesAsFast2: (p) => `${p.condition}: zboară de ${p.multiplier}× mai repede`,
  only: (p) => `; ${lowerAll(p.condition)}, doar 1`,
  eachDealingLessDamage: (p) => `, fiecare provocând cu ${p.value}% mai puține daune`,
  strikesTwice: () => "Lovește de două ori",
  strikesTimes: (p) => `Lovește de ${p.count} ori`,
  shootsArrowsAtOnce: (p) => `Trage ${count(p.count, "săgeți")} deodată${p.weaker}${p.fewer}`,
  whileActivating: (p) => `În timpul activării: ${p.status}`,
  easilyInterrupted: () => "Ușor de întrerupt",
  failureChanceWithOrLess: (p) =>
    `${p.chance}% șansă de eșec cu ${p.name} la ${p.rank} sau mai puțin`,
  activatesFasterSlower: (p) =>
    `${p.condition}: se activează cu ${p.value}% mai ${p.multiplier < 1 ? "repede" : "încet"}`,
  healthGainFromDivineFavorIsDoubled: () => "Viața câștigată din Favoarea divină este dublată",
  projectilesEachCanBeDodged: (p) => `${count(p.shots, "proiectile")}: fiecare poate fi evitat`,
  aProjectileAtEachFoeEachCan: (p) =>
    p.spread === true
      ? "Câte un proiectil pentru fiecare inamic: fiecare poate fi evitat"
      : "Proiectil: poate fi evitat",
  halfTheNormalRange: () => "Jumătate din distanța normală",
  orSacrificesHealthIfNoneIsNear: (p) =>
    `, sau sacrifică ${p.elseSacrificePercent}% Viață dacă nu e niciunul în apropiere`,
  targetExploitsTheCorpseNearestYourTarget: (p) =>
    (p.near === "target"
      ? "Exploatează cadavrul cel mai apropiat de ținta ta"
      : p.all === true
        ? `Exploatează fiecare cadavru proaspăt ${within(p.radius, p.radius2)}`
        : p.pick === "random"
          ? "Exploatează un cadavru la întâmplare"
          : "Exploatează cel mai apropiat cadavru") + p.value,
  whileOnYourBarAHealthFights: (p) =>
    `Cât timp e pe bara ta, ${p.name} (${count(p.companionHealth, "Viață")}) luptă alături de tine`,
  disabledForAfterUse: (p) =>
    `Dezactivată pentru ${seconds(p.disabledAfterUseSeconds)} după folosire`,
  takeAllConditionsFromYourAlliesWith: () =>
    "Preiei toate afecțiunile aliaților tăi, cu timpul rămas al fiecăreia",
  hitOrMiss: (p) => `${p.text}, fie că lovește, fie că ratează`,
  eliteFlash: (p) => {
    const type = TYPE_TEXT[p.type].replace(/\.$/, "");
    return `${type}${p.flash ? " fulger" : ""}${p.elite ? " de elită" : ""}.`;
  },
  moraleBoost: (p) =>
    p.rechargesOnMoraleBoost === true ? "Impuls de moral" : seconds(p.rechargeSeconds),
  hexHexesS2: (p) => plural(p.kind),
} satisfies DescribeWords as DescribeWords;

/** "care provoacă daune de foc": a weapon by the damage it deals. */
function damageWeapon(type: DamageKind): string {
  return `care provoacă ${damageNoun(type)}`;
}

/** "+24 de foc armură" as "+24 armură contra daunelor de foc". */
function armorAgainst(text: string): string {
  if (!text.endsWith(" armură")) {
    return text;
  }
  const words = text.slice(0, -" armură".length).split(" ");
  const types: string[] = [];
  while (words.length > 1 && DAMAGE_LOOKUP[words[words.length - 1] ?? ""] !== undefined) {
    types.unshift(damageNoun(words.pop() ?? "").replace(/^daune/, "daunelor"));
  }
  return types.length === 0 ? text : `${words.join(" ")} armură contra ${types.join(" și ")}`;
}

/** "toate farmecele": every category noun is feminine or neuter in the plural. */
function allCategory(category: Category): string {
  return `toate ${CATEGORY[category].the}`;
}

/** Each splash side with "all" before it, in its definite plural. */
const ALL_SIDE: Readonly<Record<string, string>> = {
  inamici: "toți inamicii",
  "alți inamici": "toți ceilalți inamici",
  "creaturi inamice": "toate creaturile inamice",
  "slujitori inamici": "toți slujitorii inamici",
  aliați: "toți aliații",
  "aliați care nu sunt spirite": "toți aliații care nu sunt spirite",
  "membri ai grupului": "toți membrii grupului",
  "spiritele tale": "toate spiritele tale",
  "ceilalți slujitori ai tăi": "toți ceilalți slujitori ai tăi",
  "slujitori aliați": "toți slujitorii aliați",
};

function allSide(side: string): string {
  return ALL_SIDE[side] ?? `toți ${side}`;
}

/** Each splash side with "other" before it. */
const OTHER_SIDE: Readonly<Record<string, string>> = {
  inamici: "alți inamici",
  "creaturi inamice": "alte creaturi inamice",
  "slujitori inamici": "alți slujitori inamici",
  aliați: "alți aliați",
  "aliați care nu sunt spirite": "alți aliați care nu sunt spirite",
  "membri ai grupului": "alți membri ai grupului",
  "spiritele tale": "celelalte spirite ale tale",
  "ceilalți slujitori ai tăi": "ceilalți slujitori ai tăi",
  "slujitori aliați": "alți slujitori aliați",
};

function otherSide(side: string): string {
  return OTHER_SIDE[side] ?? `alți ${side}`;
}

/** "vrăji și sigilii" as "vrăjile și sigiliile": each head takes its definite plural. */
function definiteHeads(list: string): string {
  return list
    .split(" și ")
    .map((phrase) => {
      const [head = "", ...rest] = phrase.split(" ");
      const definite = /[ei]$/.test(head) ? `${head}le` : head;
      return [definite, ...rest].join(" ");
    })
    .join(" și ");
}

function withinYou(radius: number, shown: string): string {
  return AREA_TEXT.get(radius) ?? `pe o rază de ${shown} de tine`;
}

/** The describe.ts `whose` is "Mesmer " or "": " de Mesmer" after the noun. */
function ofProfession(whose: string): string {
  return whose === "" ? "" : ` de ${whose.trim()}`;
}

/** "3 farmece", "20 de farmece", or "toate farmecele" for a count of "all". */
function counted(shown: string, amount: number | "all", category: Category): string {
  return amount === "all"
    ? allCategory(category)
    : `${shown} ${de(shown)}${categoryNoun(amount, category)}`;
}

/** Each splash side in its definite plural, for the head of a line: "Inamicii". */
const DEFINITE_SIDE: Readonly<Record<string, string>> = {
  inamici: "inamicii",
  "alți inamici": "ceilalți inamici",
  "creaturi inamice": "creaturile inamice",
  "slujitori inamici": "slujitorii inamici",
  aliați: "aliații",
  "aliați care nu sunt spirite": "aliații care nu sunt spirite",
  "membri ai grupului": "membrii grupului",
  "slujitori aliați": "slujitorii aliați",
};

function definiteSide(who: string): string {
  const side = lowerFirst(who);
  return capitalize(DEFINITE_SIDE[side] ?? side);
}

/** "inamicii adiacenți" as "inamici adiacenți": a count takes the bare plural. */
function indefiniteSide(text: string): string {
  for (const [bare, definite] of Object.entries(DEFINITE_SIDE)) {
    if (text === definite || text.startsWith(`${definite} `)) {
      return `${bare}${text.slice(definite.length)}`;
    }
  }
  return text;
}

/** "următoarea ta vrajă", "următorul tău sigiliu": the next one, agreeing with it. */
function yourNextOne(next: string): string {
  return isFeminine(next) ? `următoarea ta ${next}` : `următorul tău ${next}`;
}
