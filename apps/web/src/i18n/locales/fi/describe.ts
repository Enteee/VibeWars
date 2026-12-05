import { EN_WORDS, type DescribeWords } from "@vibewars/game-core";

type Words = DescribeWords;
type Category = Parameters<Words["categoryNoun"]>[1];
type Weapon = Parameters<Words["whileWielding"]>[0]["weapon"];
type DamageKind = Parameters<Words["typeWord"]>[0];
type ChainKind = keyof Words["chainRoleText"];
type SkillKind = keyof Words["typeText"];

/*
 * Finnish has fifteen cases, and a name or a number cannot take one: the
 * sentences here are built so that every ending falls on a word of this
 * file. A skill or status name stands in the nominative after a noun that
 * carries the case ("vaikutuksen Verenvuoto", "taidon Pyrähdys"), and a
 * count is followed by its noun in the partitive ("63 vahinkoa"), which
 * Finnish uses after every number but one.
 */

function lowerFirst(text: string): string {
  return `${text.charAt(0).toLowerCase()}${text.slice(1)}`;
}

function capitalize(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

function seconds(value: number): string {
  // Whole seconds read better than "2,0 s"; fractions keep one decimal.
  return Number.isInteger(value) ? `${String(value)} s` : `${value.toFixed(1).replace(".", ",")} s`;
}

/** Whether a formatted amount is exactly one, which alone takes the nominative. */
function isOne(amount: number | string): boolean {
  return String(amount).trim() === "1";
}

/** "1 energiapiste" but "5 energiaa": the noun a count takes. */
function counted(amount: number | string, one: string, many: string): string {
  return `${String(amount)} ${isOne(amount) ? one : many}`;
}

/**
 * The nouns this file inflects, as nominative, genitive, partitive,
 * nominative plural and partitive plural. A compound inflects on its last
 * part, so "Mesmer-kirous" and "lumousloitsu" are found here too.
 */
const FORMS: readonly (readonly [string, string, string, string, string])[] = [
  ["vaiva", "vaivan", "vaivaa", "vaivat", "vaivoja"],
  ["kirous", "kirouksen", "kirousta", "kiroukset", "kirouksia"],
  ["lumous", "lumouksen", "lumousta", "lumoukset", "lumouksia"],
  ["asento", "asennon", "asentoa", "asennot", "asentoja"],
  ["valmistelu", "valmistelun", "valmistelua", "valmistelut", "valmisteluja"],
  ["glyfi", "glyfin", "glyfiä", "glyfit", "glyfejä"],
  ["huuto", "huudon", "huutoa", "huudot", "huutoja"],
  ["laulu", "laulun", "laulua", "laulut", "lauluja"],
  ["kaiku", "kaiun", "kaikua", "kaiut", "kaikuja"],
  ["loitsu", "loitsun", "loitsua", "loitsut", "loitsuja"],
  ["esine", "esineen", "esinettä", "esineet", "esineitä"],
  ["muoto", "muodon", "muotoa", "muodot", "muotoja"],
  ["vaikutus", "vaikutuksen", "vaikutusta", "vaikutukset", "vaikutuksia"],
  ["hyökkäys", "hyökkäyksen", "hyökkäystä", "hyökkäykset", "hyökkäyksiä"],
  ["sinetti", "sinetin", "sinettiä", "sinetit", "sinettejä"],
  ["riitti", "riitin", "riittiä", "riitit", "riittejä"],
  ["merkki", "merkin", "merkkiä", "merkit", "merkkejä"],
  ["kaivo", "kaivon", "kaivoa", "kaivot", "kaivoja"],
  ["ansa", "ansan", "ansaa", "ansat", "ansoja"],
  ["taito", "taidon", "taitoa", "taidot", "taitoja"],
  ["ammus", "ammuksen", "ammusta", "ammukset", "ammuksia"],
  ["olento", "olennon", "olentoa", "olennot", "olentoja"],
  ["henki", "hengen", "henkeä", "henget", "henkiä"],
  ["kätyri", "kätyrin", "kätyriä", "kätyrit", "kätyreitä"],
  ["vihollinen", "vihollisen", "vihollista", "viholliset", "vihollisia"],
  ["liittolainen", "liittolaisen", "liittolaista", "liittolaiset", "liittolaisia"],
  ["jäsen", "jäsenen", "jäsentä", "jäsenet", "jäseniä"],
  ["ruumis", "ruumiin", "ruumista", "ruumiit", "ruumiita"],
  ["lemmikki", "lemmikin", "lemmikkiä", "lemmikit", "lemmikkejä"],
  ["piste", "pisteen", "pistettä", "pisteet", "pisteitä"],
  ["sekunti", "sekunnin", "sekuntia", "sekunnit", "sekunteja"],
  ["osuma", "osuman", "osumaa", "osumat", "osumia"],
  ["kohde", "kohteen", "kohdetta", "kohteet", "kohteita"],
];

/** Adjectives that agree with the noun they stand before. */
const ADJECTIVES: readonly (readonly [string, string, string, string, string])[] = [
  ["kuollut", "kuolleen", "kuollutta", "kuolleet", "kuolleita"],
  ["kaatunut", "kaatuneen", "kaatunutta", "kaatuneet", "kaatuneita"],
  ["muu", "muun", "muuta", "muut", "muita"],
  ["oma", "oman", "omaa", "omat", "omia"],
  ["oleva", "olevan", "olevaa", "olevat", "olevia"],
  ["viereinen", "viereisen", "viereistä", "viereiset", "viereisiä"],
  ["fyysinen", "fyysisen", "fyysistä", "fyysiset", "fyysisiä"],
  ["pidetty", "pidetyn", "pidettyä", "pidetyt", "pidettyjä"],
  ["saatu", "saadun", "saatua", "saadut", "saatuja"],
  ["kaadettu", "kaadetun", "kaadettua", "kaadetut", "kaadettuja"],
  ["osuttu", "osutun", "osuttua", "osutut", "osuttuja"],
  ["latautuva", "latautuvan", "latautuvaa", "latautuvat", "latautuvia"],
  ["poistettu", "poistetun", "poistettua", "poistetut", "poistettuja"],
  ["menetetty", "menetetyn", "menetettyä", "menetetyt", "menetettyjä"],
  ["ylläpidetty", "ylläpidetyn", "ylläpidettyä", "ylläpidetyt", "ylläpidettyjä"],
  ["poiskytketty", "poiskytketyn", "poiskytkettyä", "poiskytketyt", "poiskytkettyjä"],
];

/** Which of `FORMS`' five a word is wanted in. */
const NOM = 0;
const GEN = 1;
const PART = 2;
const PLURAL = 3;
const PART_PLURAL = 4;
type Form = typeof NOM | typeof GEN | typeof PART | typeof PLURAL | typeof PART_PLURAL;

/** One word, in any of its forms, put in `form`; a word not known stays as it is. */
function inflectWord(
  word: string,
  form: Form,
  table: readonly (readonly [string, string, string, string, string])[],
): string {
  let best: { readonly at: number; readonly length: number; readonly forms: readonly string[] } = {
    at: -1,
    length: 0,
    forms: [],
  };
  for (const forms of table) {
    for (const said of forms) {
      if (said.length > best.length && word.toLowerCase().endsWith(said)) {
        best = { at: word.length - said.length, length: said.length, forms };
      }
    }
  }
  return best.at < 0 ? word : `${word.slice(0, best.at)}${best.forms[form] ?? ""}`;
}

/** Whether a word ends in a form of a noun of `FORMS`. */
function isNoun(word: string): boolean {
  return FORMS.some((forms) => forms.some((said) => word.toLowerCase().endsWith(said)));
}

/**
 * A noun phrase in `form`: its head, the last noun this file knows, and the
 * adjectives before it; a place after it ("viholliset lähellä") stays.
 */
function inflectPhrase(text: string, form: Form): string {
  const words = text.split(" ");
  const known = words.map(isNoun).lastIndexOf(true);
  const head = known < 0 ? words.length - 1 : known;
  return words
    .map((word, index) =>
      index === head
        ? inflectWord(word, form, FORMS)
        : index < head && ADJECTIVES.some((forms) => forms.includes(word.toLowerCase()))
          ? inflectWord(word, form, ADJECTIVES)
          : word,
    )
    .join(" ");
}

/** Each of a " ja " or " tai " list in `form`. */
function inflect(text: string, form: Form): string {
  return text
    .split(/( ja | tai |, )/)
    .map((part) => (/^( ja | tai |, )$/.test(part) ? part : inflectPhrase(part, form)))
    .join("");
}

const genitive = (text: string): string => inflect(text, GEN);
const partitive = (text: string): string => inflect(text, PART);
const pluralNoun = (text: string): string => inflect(text, PLURAL);
const partitivePlural = (text: string): string => inflect(text, PART_PLURAL);
const nominative = (text: string): string => inflect(text, NOM);

/** A name or names before a Finnish noun, compounded: "Mesmer-kirous", "Sata terää -taito". */
function owned(whose: string, noun: string): string {
  const owner = whose.trim();
  return owner === "" ? noun : owner.includes(" ") ? `${owner} -${noun}` : `${owner}-${noun}`;
}

/**
 * Words joined by spaces with a Finnish noun last, made one compound:
 * "Mesmer Hallintamagia loitsu" is "Mesmer Hallintamagia -loitsu". A
 * leading "ei-kirous" says what it is not, after it.
 */
function compound(words: string, inflected: (noun: string) => string = (noun) => noun): string {
  const parts = words.trim().split(" ");
  const not = parts.filter((part) => part.startsWith("ei-"));
  const rest = parts
    .filter((part) => !part.startsWith("ei-"))
    .map((part) => (part === "elemental" ? "elementti" : part));
  let head = rest.pop() ?? "";
  // "kirousloitsu taito" says "taito" twice: the type is the skill.
  if (
    head === "taito" &&
    /(?:loitsu|kirous|lumous|sinetti|huuto|asento|valmistelu|glyfi|laulu|kaiku|riitti|merkki|kaivo|ansa|hyökkäys|muoto)$/.test(
      rest.at(-1) ?? "",
    )
  ) {
    head = rest.pop() ?? head;
  }
  // Finnish words before the noun join it ("eliittitaito"); names stand before a hyphen.
  const finnish = (part: string): boolean => /^\p{Ll}/u.test(part) && part !== "primary";
  head = `${rest.filter(finnish).join("")}${head}`;
  const named = owned(
    rest
      .filter((part) => !finnish(part))
      .join(" ")
      .replace(/\bprimary\b/g, "ensisijaisen ominaisuuden"),
    inflected(head),
  );
  return not.length === 0
    ? named
    : `${named} (ei ${not.map((part) => part.slice("ei-".length)).join(" eikä ")})`;
}

/** "taito" said as yours, in the genitive: "taitosi". */
function yourGenitive(noun: string): string {
  return `${genitive(noun).replace(/n$/, "")}si`;
}

/** A plural said as yours: "hyökkäykset" is "hyökkäyksesi", each of a " ja " list. */
function yours(text: string): string {
  return text
    .split(/( ja | tai )/)
    .map((part) => (/^( ja | tai )$/.test(part) ? part : part.replace(/t$/, "si")))
    .join("");
}

/** A plural said as yours, as an object in the partitive: "hyökkäyksiäsi". */
function yoursObject(text: string): string {
  return `${partitivePlural(text)}si`;
}

/** A count of a noun as an object: "1 kirouksen", "2 kirousta", "kaikki kiroukset". */
function objectOf(count: number | string, count2: number | "all", noun: string): string {
  return count2 === "all"
    ? `${String(count)} ${pluralNoun(noun)}`
    : `${String(count)} ${count2 === 1 ? genitive(noun) : partitive(noun)}`;
}

const CATEGORY: Record<Category, string> = {
  condition: "vaiva",
  hex: "kirous",
  enchantment: "lumous",
  stance: "asento",
  preparation: "valmistelu",
  glyph: "glyfi",
  shout: "huuto",
  chant: "laulu",
  echo: "kaiku",
  "weapon-spell": "aseloitsu",
  item: "esine",
  form: "muoto",
  "skill-effect": "taitovaikutus",
  environment: "ympäristövaikutus",
};

/** Category ids that reach a sentence raw, joined with this file's own "tai". */
function categoryIds(text: string): string {
  return text.replace(
    /(skill-effect|weapon-spell|environment|condition|enchantment|preparation|stance|glyph|shout|chant|echo|item|form|hex)/g,
    (id) => CATEGORY[id as Category],
  );
}

function categoryNoun(count: number | "all", category: Category): string {
  return count === 1 ? CATEGORY[category] : pluralNoun(CATEGORY[category]);
}

/** A category after a count, as the object of a verb: "1 kirouksen", "2 kirousta", "kaikki kiroukset". */
function countedObject(count: number | string, count2: number | "all", category: Category): string {
  if (count2 === "all") {
    return `${String(count)} ${pluralNoun(CATEGORY[category])}`;
  }
  return `${String(count)} ${count2 === 1 ? genitive(CATEGORY[category]) : partitive(CATEGORY[category])}`;
}

function aCategory(category: Category): string {
  return CATEGORY[category];
}

const SKILL_NOUN: Readonly<Record<string, string>> = {
  attack: "hyökkäys",
  spell: "loitsu",
  enchantment: "lumous",
  hex: "kirous",
  signet: "sinetti",
  shout: "huuto",
  stance: "asento",
  preparation: "valmistelu",
  glyph: "glyfi",
  chant: "laulu",
  echo: "kaiku",
  "weapon-spell": "aseloitsu",
  "nature-ritual": "luontoriitti",
  "binding-ritual": "sidontariitti",
  ward: "suojamerkki",
  well: "kaivo",
  "item-spell": "esineloitsu",
  trap: "ansa",
  "pet-attack": "lemmikkihyökkäys",
  form: "muoto",
  skill: "taito",
  elite: "eliittitaito",
  spirit: "henki",
  minion: "kätyri",
};

/** A skill type id as its Finnish noun; what this file does not know passes as it came. */
function spaced(word: string): string {
  return SKILL_NOUN[word] ?? word.replaceAll("-", " ");
}

const DAMAGE_STEM: Record<DamageKind, string> = {
  slashing: "viilto",
  piercing: "pisto",
  blunt: "murskaus",
  fire: "tuli",
  cold: "kylmyys",
  lightning: "salama",
  earth: "maa",
  chaos: "kaaos",
  dark: "pimeys",
  holy: "pyhä",
  shadow: "varjo",
  typeless: "",
};

function typeWord(type: DamageKind): string {
  return type === "typeless" ? "" : ` ${DAMAGE_STEM[type]}`;
}

/** A damage stem said by `typeWord`, as a noun in `form`: "tulivahinkoa", or plain "vahinkoa". */
function damageOf(stem: string, form: "nom" | "gen" | "part" = "part"): string {
  const word = stem.trim();
  const noun = { nom: "vahinko", gen: "vahingon", part: "vahinkoa" }[form];
  if (word === "pyhä") {
    return `${{ nom: "pyhä", gen: "pyhän", part: "pyhää" }[form]} ${noun}`;
  }
  return `${word}${noun}`;
}

/** Damage of a type in the partitive, the case it takes after a count: "tulivahinkoa". */
function damageNoun(type: DamageKind, form: "nom" | "gen" | "part" = "part"): string {
  return damageOf(DAMAGE_STEM[type], form);
}

/** Damage named by id, the two broad kinds being adjectives. */
function damageNamed(
  type: DamageKind | "elemental" | "physical",
  form: "nom" | "gen" | "part" = "part",
): string {
  return type === "physical"
    ? { nom: "fyysinen vahinko", gen: "fyysisen vahingon", part: "fyysistä vahinkoa" }[form]
    : type === "elemental"
      ? damageOf("elementti", form)
      : damageNoun(type, form);
}

/** "63 tulivahinkoa", "1 vahinko". */
function damageAmount(amount: number | string, type: DamageKind): string {
  return `${String(amount)} ${damageNoun(type, isOne(amount) ? "nom" : "part")}`;
}

/** A weapon as what a hand holds: "kirves kädessä". */
const HELD: Record<Weapon, string> = {
  axe: "kirves kädessä",
  sword: "miekka kädessä",
  hammer: "vasara kädessä",
  daggers: "tikarit käsissä",
  scythe: "viikate kädessä",
  spear: "keihäs kädessä",
  bow: "jousi kädessä",
  melee: "lähitaisteluase kädessä",
};

const NEEDED_WEAPON: Record<Weapon, string> = {
  axe: "kirves",
  sword: "miekka",
  hammer: "vasara",
  daggers: "tikarit",
  scythe: "viikate",
  spear: "keihäs",
  bow: "jousi",
  melee: "lähitaisteluase",
};

/** The weapon as what is wielded, in the partitive: "käytät kirvestä". */
const WIELDED_WEAPON: Record<Weapon, string> = {
  axe: "kirvestä",
  sword: "miekkaa",
  hammer: "vasaraa",
  daggers: "tikareita",
  scythe: "viikatetta",
  spear: "keihästä",
  bow: "jousta",
  melee: "lähitaisteluasetta",
};

/** The weapon as what one hits with: "kirveellä". */
const WITH_WEAPON: Record<Weapon, string> = {
  axe: "kirveellä",
  sword: "miekalla",
  hammer: "vasaralla",
  daggers: "tikareilla",
  scythe: "viikatteella",
  spear: "keihäällä",
  bow: "jousella",
  melee: "lähitaisteluaseella",
};

const WEAPON_WORD: Record<Weapon, string> = {
  axe: "kirves",
  sword: "miekka",
  hammer: "vasara",
  daggers: "tikari",
  scythe: "viikate",
  spear: "keihäs",
  bow: "jousi",
  melee: "lähitaistelu",
};

function wielding(weapon: Weapon | undefined): string {
  return weapon === undefined ? "" : `, ${HELD[weapon]}`;
}

function weaponAttacks(weapon: Weapon | undefined): string {
  return weapon === undefined ? "hyökkäykset" : `${WEAPON_WORD[weapon]}hyökkäykset`;
}

function attackSkills(weapon: Weapon | undefined): string {
  return weapon === undefined ? "hyökkäystaidot" : `${WEAPON_WORD[weapon]}hyökkäystaidot`;
}

/** A chain role as the first part of a compound: "avaushyökkäys". */
const CHAIN_STEM: Record<ChainKind, string> = {
  lead: "avaus",
  "off-hand": "sivukäden ",
  dual: "kaksois",
};

const TYPE_TEXT: Words["typeText"] = {
  attack: "Hyökkäys.",
  spell: "Loitsu.",
  enchantment: "Lumousloitsu.",
  hex: "Kirousloitsu.",
  signet: "Sinetti.",
  shout: "Huuto.",
  stance: "Asento.",
  preparation: "Valmistelu.",
  glyph: "Glyfi.",
  chant: "Laulu.",
  echo: "Kaiku.",
  "weapon-spell": "Aseloitsu.",
  "nature-ritual": "Luontoriitti.",
  "binding-ritual": "Sidontariitti.",
  ward: "Suojamerkkiloitsu.",
  well: "Kaivoloitsu.",
  "item-spell": "Esineloitsu.",
  trap: "Ansa.",
  "pet-attack": "Lemmikkihyökkäys.",
  form: "Muoto.",
  skill: "Taito.",
};

function typeName(type: SkillKind): string {
  return lowerFirst(TYPE_TEXT[type].replace(/\.$/, ""));
}

/** A type's first word, as the first part of a compound: "kirous" of "Kirousloitsu". */
const TYPE_STEM: Record<SkillKind, string> = {
  attack: "hyökkäys",
  spell: "loitsu",
  enchantment: "lumous",
  hex: "kirous",
  signet: "sinetti",
  shout: "huuto",
  stance: "asento",
  preparation: "valmistelu",
  glyph: "glyfi",
  chant: "laulu",
  echo: "kaiku",
  "weapon-spell": "aseloitsu",
  "nature-ritual": "luontoriitti",
  "binding-ritual": "sidontariitti",
  ward: "suojamerkki",
  well: "kaivo",
  "item-spell": "esineloitsu",
  trap: "ansa",
  "pet-attack": "lemmikkihyökkäys",
  form: "muoto",
  skill: "taito",
};

/**
 * Verbs a phrase of this file may lead with: third person, second person,
 * third person plural, and the stem a negation takes.
 */
const VERBS: readonly (readonly [string, string, string, string])[] = [
  ["on", "olet", "ovat", "ole"],
  ["hyökkää", "hyökkäät", "hyökkäävät", "hyökkää"],
  ["loitsii", "loitsit", "loitsivat", "loitsi"],
  ["käyttää", "käytät", "käyttävät", "käytä"],
  ["langettaa", "langetat", "langettavat", "langeta"],
  ["osuu", "osut", "osuvat", "osu"],
  ["ottaa", "otat", "ottavat", "ota"],
  ["putoaa", "putoat", "putoavat", "putoa"],
  ["välttää", "vältät", "välttävät", "vältä"],
  ["saa", "saat", "saavat", "saa"],
  ["joutuu", "joudut", "joutuvat", "joudu"],
  ["torjuu", "torjut", "torjuvat", "torju"],
  ["kaatuu", "kaadut", "kaatuvat", "kaadu"],
  ["uhraa", "uhraat", "uhraavat", "uhraa"],
  ["menettää", "menetät", "menettävät", "menetä"],
  ["luo", "luot", "luovat", "luo"],
  ["jää", "jäät", "jäävät", "jää"],
  ["kuolee", "kuolet", "kuolevat", "kuole"],
  ["päättyy", "päädyt", "päättyvät", "pääty"],
  ["raukeaa", "raukeat", "raukeavat", "raukea"],
  ["tekee", "teet", "tekevät", "tee"],
  ["liikkuu", "liikut", "liikkuvat", "liiku"],
  ["iskee", "isket", "iskevät", "iske"],
  ["pitää", "pidät", "pitävät", "pidä"],
  ["kantaa", "kannat", "kantavat", "kanna"],
  ["hallitsee", "hallitset", "hallitsevat", "hallitse"],
  ["kohdistaa", "kohdistat", "kohdistavat", "kohdista"],
  ["aiheuttaa", "aiheutat", "aiheuttavat", "aiheuta"],
  ["tappaa", "tapat", "tappavat", "tapa"],
  ["poistaa", "poistat", "poistavat", "poista"],
  ["muuttuu", "muutut", "muuttuvat", "muutu"],
  ["parantuu", "parannut", "parantuvat", "parannu"],
  ["keskeyttää", "keskeytät", "keskeyttävät", "keskeytä"],
  ["menee", "menet", "menevät", "mene"],
  ["seisoo", "seisot", "seisovat", "seiso"],
  ["herättää", "herätät", "herättävät", "herätä"],
  ["kärsii", "kärsit", "kärsivät", "kärsi"],
  ["ei", "et", "eivät", "ei"],
];

function verbAs(verb: string, from: number, to: number): string | undefined {
  return VERBS.find((forms) => forms[from] === verb)?.[to];
}

/** "loitsii loitsun" said to its holder: "loitsit loitsun". */
function secondPerson(phrase: string): string {
  const [verb = "", ...rest] = phrase.split(" ");
  const you = verbAs(verb, 0, 1);
  return [you ?? verb, ...rest]
    .join(" ")
    .replace(/ siihen$/, " sinuun")
    .replace(/ siinä$/, " sinussa")
    .replace(/\bsen loitsijan\b/g, "loitsijasi")
    .replace(/\bloitsijansa\b/g, "loitsijasi")
    .replace(/\bloitsiessaan\b/g, "loitsiessasi")
    .replace(/\bkäyttäessään\b/g, "käyttäessäsi")
    .replace(/\bhyökätessään\b/g, "hyökätessäsi");
}

/** "liikkuu" said of many: "liikkuvat", the participles after it agreeing. */
function theyPerson(phrase: string): string {
  const [verb = "", ...rest] = phrase.split(" ");
  return [verbAs(verb, 0, 2) ?? verb, ...rest]
    .join(" ")
    .replace(/\bkaatunut\b/g, "kaatuneet")
    .replace(/\bkirottu\b/g, "kirottuja")
    .replace(/\blumottu\b/g, "lumottuja")
    .replace(/\bvihollinen\b/g, "vihollisia")
    .replace(/\bkutsuttu olento\b/g, "kutsuttuja olentoja");
}

/** A `conditionText` of the target's, said of you. */
function yourCondition(text: string): string {
  const had = /^Jos kohteella (.*)$/.exec(text);
  if (had !== null) {
    return `Jos sinulla ${had[1] ?? ""}`;
  }
  const affected = /^Jos kohteeseen (.*)$/.exec(text);
  if (affected !== null) {
    return `Jos sinuun ${affected[1] ?? ""}`;
  }
  const own = /^Jos kohteen (.*)$/.exec(text);
  if (own !== null) {
    return `Jos sinun ${own[1] ?? ""}`;
  }
  const did = /^Jos kohde (\S+)(.*)$/.exec(text);
  if (did !== null) {
    const verb = did[1] ?? "";
    return `Jos ${verbAs(verb, 0, 1) ?? verb}${(did[2] ?? "").replace(/ sinusta\b/, " itsestäsi")}`;
  }
  return text;
}

/** A `conditionText` of the target's, said of "it". */
function ifIt(text: string): string {
  return text
    .replace(/^Jos kohteella /, "Jos sillä ")
    .replace(/^Jos kohteeseen /, "Jos siihen ")
    .replace(/^Jos kohteen /, "Jos sen ")
    .replace(/^Jos kohde /, "Jos se ");
}

function negatedText(text: string): string {
  // "Jos kohde ei liiku" turned round: "Jos kohde liikkuu".
  const not = /^Jos (kohde|se) ei (\S+)(.*)$/.exec(text);
  if (not !== null) {
    const verb = VERBS.find((forms) => forms[3] === not[2])?.[0];
    if (verb !== undefined) {
      return `Jos ${not[1] ?? ""} ${verb}${not[3] ?? ""}`;
    }
  }
  const youNot = /^Jos et (\S+)(.*)$/.exec(text);
  if (youNot !== null) {
    const verb = VERBS.find((forms) => forms[3] === youNot[1])?.[1];
    if (verb !== undefined) {
      return `Jos ${verb}${youNot[2] ?? ""}`;
    }
  }
  const lacks = /^Jos (kohteella|sillä|sinulla) ei ole (.*)$/.exec(text);
  if (lacks !== null) {
    return `Jos ${lacks[1] ?? ""} on ${nominative(lacks[2] ?? "")}`;
  }
  const less = /^Jos (kohteella|sillä|sinulla) on vähemmän kuin (.*)$/.exec(text);
  if (less !== null) {
    return `Jos ${less[1] ?? ""} on vähintään ${less[2] ?? ""}`;
  }
  const has = /^Jos (kohteella|sillä|sinulla) on (.*)$/.exec(text);
  if (has !== null) {
    const what = has[2] ?? "";
    const object = partitive(what);
    return object === what ? `Paitsi ${lowerFirst(text)}` : `Jos ${has[1] ?? ""} ei ole ${object}`;
  }
  const affected = /^Jos (kohteeseen|siihen|sinuun) vaikuttaa (.*)$/.exec(text);
  if (affected !== null) {
    return `Jos ${affected[1] ?? ""} ei vaikuta ${affected[2] ?? ""}`;
  }
  const is = /^Jos (kohde|se) (\S+)(.*)$/.exec(text);
  if (is !== null) {
    const stem = verbAs(is[2] ?? "", 0, 3);
    if (stem !== undefined) {
      return `Jos ${is[1] ?? ""} ei ${stem}${is[3] ?? ""}`;
    }
  }
  const you = /^Jos (\S+)(.*)$/.exec(text);
  if (you !== null) {
    const stem = verbAs(you[1] ?? "", 1, 3);
    if (stem !== undefined) {
      return `Jos et ${stem}${you[2] ?? ""}`;
    }
  }
  return `Paitsi ${lowerFirst(text)}`;
}

function share(fraction: number): string {
  return fraction === 0.5 ? "puolet" : `${String(Math.round(fraction * 100))} %`;
}

/** `share`, then of what: "puolet terveydestäsi", "25 % terveydestäsi". */
function shareOfYourHealth(fraction: number): string {
  return `${share(fraction)} terveydestäsi`;
}

function damageTaken(multiplier: number): string {
  if (multiplier === 2) {
    return "kaksinkertaisesti";
  }
  if (multiplier === 0.5) {
    return "puolet";
  }
  return `${String(Math.round(multiplier * 100))} %`;
}

const TRIGGER_WHEN: Words["triggerWhen"] = {
  "bearer-casts-spell": "loitsii loitsun",
  "bearer-attacks": "hyökkää",
  "bearer-attack-begins": "hyökkää",
  "bearer-uses-skill": "käyttää taidon",
  "bearer-applies-hex": "langettaa kirouksen",
  "bearer-hits": "osuu hyökkäyksellä",
  "bearer-fails-to-hit": "ei osu",
  "bearer-takes-physical-damage": "ottaa fyysistä vahinkoa",
  "bearer-takes-elemental-damage": "ottaa elementtivahinkoa",
  "bearer-takes-damage": "ottaa vahinkoa",
  "bearer-takes-damage-from-foe": "ottaa viholliselta vahinkoa tai menettää terveyttä elämänimuun",
  "bearer-health-drops-below": "putoaa vahingon vuoksi terveysrajan alle",
  "bearer-fatal-damage-negated": "välttää kuolettavan vahingon",
  "bearer-hit-by-attack": "saa osuman vihollisen hyökkäyksestä",
  "bearer-targeted-by-foe": "joutuu vihollisen loitsun tai hyökkäyksen kohteeksi",
  "bearer-healed-by-skill": "saa parannusta taidosta",
  "bearer-blocks-melee": "torjuu lähitaisteluhyökkäyksen",
  "bearer-blocks-projectile": "torjuu ammushyökkäyksen",
  "bearer-blocks": "torjuu",
  "bearer-interrupted": "joutuu keskeytetyksi",
  "bearer-knocked-down": "kaatuu maahan",
  "bearer-sacrifices-health": "uhraa terveyttä",
  "bearer-knockdown-prevented": "välttää kaatumisen",
  "bearer-gains-hex-or-enchantment": "saa kirouksen tai lumouksen",
  "bearer-gains-enchantment": "saa lumouksen",
  "bearer-loses-enchantment": "menettää lumouksen",
  "bearer-loses-condition": "menettää vaivan",
  "bearer-creates-creature": "luo olennon",
  "bearer-gains-condition": "saa uuden vaivan",
  "bearer-chant-or-shout-ends": "menettää laulun tai huudon sen päättyessä",
  "bearer-energy-empty": "jää ilman energiaa",
  "bearer-energy-drops-empty": "putoaa nollaan energiaan",
  "source-targets-bearer": "joutuu taitosi kohteeksi",
  "source-bearer-apart": "on kaukana sinusta",
  "bearer-dies": "kuolee",
  ends: "päättyy",
  "ends-early": "päättyy ennenaikaisesti",
  expires: "raukeaa",
};

/** A radius table in Finnish: the radii are the game's, only the words change. */
function inFinnish(
  table: ReadonlyMap<number, string>,
  finnish: Readonly<Record<string, string>>,
): ReadonlyMap<number, string> {
  return new Map([...table].map(([radius, english]) => [radius, finnish[english] ?? english]));
}

const AREA_TEXT = inFinnish(EN_WORDS.areaText, {
  adjacent: "vieressä",
  nearby: "lähellä",
  "in the area": "alueella",
  "in earshot": "kuuloetäisyydellä",
  "in compass range": "kompassin kantamalla",
});

const AREA_AROUND_TARGET = inFinnish(EN_WORDS.areaAroundTarget, {
  "adjacent to it": "kohteen vieressä",
  "nearby it": "kohteen lähellä",
  "in the area around it": "kohteen ympäristössä",
  "in earshot of it": "kohteen kuuloetäisyydellä",
});

const AREA_AROUND_CREATED = inFinnish(EN_WORDS.areaAroundCreated, {
  "adjacent to that creature": "tuon olennon vieressä",
  "near that creature": "tuon olennon lähellä",
  "in earshot of that creature": "tuon olennon kuuloetäisyydellä",
});

const AURA_WHO: Words["auraWho"] = {
  all: "Muut olennot kuin henget",
  allies: "Muut liittolaiset kuin henget",
  foes: "Muut viholliset kuin henget",
};

const AREA_WHO: Words["areaWho"] = {
  enemies: "Viholliset",
  allies: "Liittolaiset",
  all: "Kaikki",
};

const SPLASH_SIDE: Words["splashSide"] = {
  foes: "viholliset",
  "foe-creatures": "vihollisolennot",
  "foe-minions": "vihollisten kätyrit",
  allies: "liittolaiset",
  "non-spirit-allies": "muut liittolaiset kuin henget",
  party: "ryhmän jäsenet",
  "own-spirits": "henkesi",
  "own-minions": "muut kätyrisi",
  "allied-minions": "liittolaisten kätyrit",
};

const TARGET_TEXT: Words["targetText"] = {
  self: "Sinä itse",
  "single-enemy": "Yksi vihollinen",
  "single-ally": "Yksi liittolainen",
  "single-other-ally": "Toinen liittolainen",
  "single-any": "Mikä tahansa yksi kohde",
  "single-dead-ally": "Kuollut liittolainen",
  "allied-spirit": "Liittolaisen henki",
  "enemy-spirit": "Vihollisen henki",
  "enemy-minion": "Vihollisen kätyri",
  "own-minion": "Yksi kätyreistäsi",
  "allied-minion": "Liittolaisen kätyri",
  "allied-summoned-creature": "Liittolaisen kutsuma olento",
  "single-ally-not-spirit": "Yksi liittolainen, ei henki",
  companion: "Lemmikkisi",
  "living-companion": "Elävä lemmikkisi",
};

const TARGETS_WORDS: Words["targetsWords"] = {
  ally: "liittolaiseen",
  "other-ally": "toiseen liittolaiseen",
  foe: "viholliseen",
};

const YOUR_NEXT_SKILL = "seuraavan kerran kun käytät taidon";
const NEXT_SKILL = "seuraavan kerran kun se käyttää taidon";
const DROPPED = "Pudotusvaikutus";

function within(radius: number, radius2: string): string {
  return AREA_TEXT.get(radius) ?? `${radius2} säteellä`;
}

/** "seuraavan kerran kun torjut lähitaisteluhyökkäyksen" answered as "jos se on lähitaisteluhyökkäys". */
function blockAnswer(text: string): string {
  return text.replace(
    /^seuraavan kerran kun (?:torjut|se torjuu) (\S+?)(?=:|$)/,
    (_, noun: string) => `jos se on ${nominative(noun)}`,
  );
}

const OTHER_SKILLS: Readonly<Record<string, string>> = {
  attack: "hyökkäystaitosi",
  signet: "sinettisi",
};

const PER_NOUN: Readonly<Record<string, string>> = {
  enchantment: "lumous",
  hex: "kirous",
  condition: "vaiva",
};
const perNoun = (text: string): string =>
  text.replace(/\b(enchantment|hex|condition)\b/g, (word) => PER_NOUN[word] ?? word);

/** "+10 tuli panssaria" said with what it holds against: "+10 panssaria tulivahinkoa vastaan". */
const kindedArmor = (text: string): string =>
  text.replace(/^(\S+) (\S+) panssaria$/, (whole, amount: string, kind: string) =>
    kind === "fyysistä"
      ? `${amount} panssaria fyysistä vahinkoa vastaan`
      : kind === "elementti"
        ? `${amount} panssaria elementtivahinkoa vastaan`
        : kind in DAMAGE_STEM
          ? `${amount} panssaria ${damageNoun(kind as DamageKind)} vastaan`
          : whole,
  );

/** A heal said as an amount of Health: "parantaa 50 terveyttä" is "50 terveyttä". */
function healthOf(text: string): string {
  const amount = lowerFirst(text).replace(/^parantaa /, "");
  return amount.includes("terveyttä") || amount.includes("terveys")
    ? amount
    : `${amount} terveyttä`;
}

/** Who "the bearer" is in a status's own line, before its case is chosen. */
type Bearer = "sinä" | "kantaja";

function bearerAs(bearer: string, form: "gen" | "ill" | "ine" | "ela"): string {
  const you = bearer === "sinä";
  switch (form) {
    case "gen":
      return you ? "sinun" : "kantajan";
    case "ill":
      return you ? "sinuun" : "kantajaan";
    case "ine":
      return you ? "sinussa" : "kantajassa";
    case "ela":
      return you ? "sinusta" : "kantajasta";
  }
}

/** "vieressä" round the bearer: "vieressäsi", "kantajan vieressä". */
function aroundBearer(bearer: string, around: string): string {
  return bearer === "sinä" ? `${around}si` : `kantajan ${around}`;
}

/** "Viereiset viholliset", or after a possessive "Henkesi vieressä". */
function placed(adjective: string, after: string, who: string): string {
  return (who.split(" ")[0] ?? "").endsWith("si")
    ? `${capitalize(who)} ${after}`
    : `${adjective} ${lowerFirst(who)}`;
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
      .replace(
        /^Kohdevihollinen menettää/,
        fromSource ? "menetät" : bearerIsFoe ? "se menettää" : "menetät",
      )
      .replace(/\bsen energiapiste\b/, "energiapisteesi"),
  bearerWording: (text, bearerIsCaster) =>
    text
      .replace(/^Kohde saa/, "se saa")
      .replace(/^Kohde menettää/, bearerIsCaster ? "menetät" : "se menettää"),
  ifItWording: ifIt,
  gainWording: healthOf,
  loseTargetWording: (text) =>
    lowerFirst(text)
      .replace(/^kohdevihollinen menettää/, "menettävät")
      .replace(/^kohde menettää/, "menettävät"),
  stealsWording: (text) => lowerFirst(text).replace(/^varastaa /, "varastat "),
  returnedWording: (text) =>
    lowerFirst(text).replace(/^herättää kohteen henkiin/, "heräävät henkiin"),
  yourMinionsWording: (text) => text.replace(/^Muut kätyrisi/, "Kätyrisi"),
  onlyIfWording: (text) => {
    const has = /^Jos kohteella (.*)$/.exec(text);
    if (has !== null) {
      return `(joilla ${has[1] ?? ""})`;
    }
    const affected = /^Jos kohteeseen (.*)$/.exec(text);
    if (affected !== null) {
      return `(joihin ${affected[1] ?? ""})`;
    }
    const own = /^Jos kohteen (.*)$/.exec(text);
    if (own !== null) {
      return `(joiden ${own[1] ?? ""})`;
    }
    const did = /^Jos kohde (.*)$/.exec(text);
    return did === null ? lowerFirst(text) : `(jotka ${theyPerson(did[1] ?? "")})`;
  },
  splashOnlyClause: (condition) => (condition === "" ? "" : ` ${condition}`),
  eachOfWording: (reached, condition) => (condition === "" ? reached : `${reached} ${condition}`),
  requiresWording: (text) => text.replace(/^Jos /, "Vain jos "),
  requirementWording: (text) =>
    text.startsWith("Jos ") ? `vain ${lowerFirst(text)}` : lowerFirst(text),
  requirementLine: (text) => lowerFirst(text).replace(/\.$/, ""),
  anyOfWording: (texts) => {
    const [first, ...rest] = texts;
    return [first ?? "Ei koskaan", ...rest.map((text) => text.replace(/^Jos /, ""))].join(" tai ");
  },
  allOfWording: (texts) => {
    const [first, ...rest] = texts;
    return [first ?? "Aina", ...rest.map((text) => text.replace(/^Jos /, ""))].join(" ja ");
  },
  seconds,
  blockedAttacks: {
    all: "hyökkäykset",
    melee: "lähitaisteluhyökkäykset",
    projectile: "ammukset",
  },
  blockedAttack: { all: "hyökkäys", melee: "lähitaisteluhyökkäys", projectile: "ammus" },
  damageTaken,
  triggerWhen: TRIGGER_WHEN,
  secondPerson,
  arrowsWhen: { "bearer-hits": "osuvat", "bearer-fails-to-hit": "eivät osu" },
  chantOrShoutEnds: "aina kun laulu tai huuto päättyy siinä",
  energyEmpty: "jos sen energia putoaa nollaan",
  dropped: DROPPED,
  targetsWords: TARGETS_WORDS,
  nextSkill: NEXT_SKILL,
  yourNextSkill: YOUR_NEXT_SKILL,
  creates: "aina kun luot olennon",
  areaAroundCreated: AREA_AROUND_CREATED,
  nextSkillKind: {
    "attack-skill": ["hyökkäystaito", "hyökkäystaidot"],
    spell: ["loitsu", "loitsut"],
    hex: ["kirous", "kiroukset"],
    signet: ["sinetti", "sinetit"],
    "signet-at-foe": ["viholliseen kohdistuva sinetti", "viholliseen kohdistuvat sinetit"],
    "shout-or-chant": ["huuto tai laulu", "huudot tai laulut"],
    any: ["taito", "taidot"],
  },
  lowerFirst,
  aCategory,
  negatedText,
  yourCondition,
  typeWord,
  splashSide: SPLASH_SIDE,
  auraWho: AURA_WHO,
  groundAnchorText: {
    caster: "sijaintiisi",
    corpse: "sen sijaintiin",
    target: "kohteesi sijaintiin",
  },
  share,
  categoryNoun,
  weaponText: {
    axe: "Kirveshyökkäys",
    sword: "Miekkahyökkäys",
    hammer: "Vasarahyökkäys",
    daggers: "Tikarihyökkäys",
    scythe: "Viikatehyökkäys",
    spear: "Keihäshyökkäys",
    bow: "Jousihyökkäys",
    melee: "Lähitaisteluhyökkäys",
  },
  chainRoleText: {
    lead: "Avaushyökkäys.",
    "off-hand": "Sivukäden hyökkäys.",
    dual: "Kaksoishyökkäys.",
  },
  followsText: {
    lead: "Täytyy tulla avaushyökkäyksen jälkeen.",
    "off-hand": "Täytyy tulla sivukäden hyökkäyksen jälkeen.",
    dual: "Täytyy tulla kaksoishyökkäyksen jälkeen.",
  },
  neededWeapon: NEEDED_WEAPON,
  weaponWord: WEAPON_WORD,
  typeText: TYPE_TEXT,
  areaText: AREA_TEXT,
  areaAroundTarget: AREA_AROUND_TARGET,
  targetText: TARGET_TEXT,
  areaWho: AREA_WHO,
  s: () => " s",
  onTarget: () => "kohteessa",
  composedLastsAtBase: (p) => (p.lasts === p.at ? p.base : `${seconds(p.lasts)} (${p.base})`),
  attributes: (p) => owned(p.name, "ominaisuudet"),
  attributes2: () => "ominaisuudet",
  attributePrimaryS: (p) =>
    p.scope === "primary" ? "ensisijainen ominaisuus" : "elementtiominaisuudet",
  setTo: (p) => `${p.scope} asetettu arvoon ${p.rank}`,
  allAttributes: () => "kaikki ominaisuudet",
  toAllAllAttributes: (p) => `${p.value} ${p.amount}`,
  renewedWheneverAChantOrShoutEnds: (p) =>
    `uusiutuu aina, kun laulu tai huuto päättyy ${p.selfOnly ? "sinussa" : "siinä"}`,
  renewedWheneverYouCastItCastsA: (p) =>
    `uusiutuu aina, kun ${p.selfOnly ? "loitsit" : "se loitsii"} loitsun`,
  reappliedWheneverYouCastItCastsA: (p) =>
    `asettuu uudelleen aina, kun ${p.selfOnly ? "loitsit" : "se loitsii"} loitsun viholliseen`,
  renewedWheneverYouTakeItTakesElemental: (p) =>
    `uusiutuu aina, kun ${p.selfOnly ? "otat" : "se ottaa"} elementtivahinkoa`,
  renewedWheneverAnEnchantmentOnYouIt: (p) =>
    `uusiutuu aina, kun ${p.selfOnly ? "sinussa" : "siinä"} oleva lumous päättyy`,
  gainAdrenalineFasterSlower: (p) =>
    `saa adrenaliinia ${p.shown} ${p.faster > 0 ? "nopeammin" : "hitaammin"}`,
  onTheBearerExpireFaster: (p) => `kantajan ${p.what} raukeavat ${p.stat} nopeammin`,
  enchantmentsAndStances: () => "lumoukset ja asennot",
  enchantments: () => "lumoukset",
  stances: () => "asennot",
  yourAttacksAgainstItHaveCriticalChance: (p) =>
    `hyökkäyksilläsi sitä vastaan on ${p.criticalChanceBonus} % mahdollisuus kriittiseen osumaan`,
  armorAgainstYourAttacksWhileItHas: (p) =>
    `${p.armorModifier} panssaria hyökkäyksiäsi vastaan${p.onlyWhileNoOtherHex ? ", kun sillä ei ole muita kirouksia" : ""}`,
  youTheBearer: (p): Bearer => (p.selfOnly ? "sinä" : "kantaja"),
  endsIfYouEndsIfTheBearer: (p) =>
    p.selfOnly ? `päättyy, jos ${secondPerson(p.phrase)}` : `päättyy, jos kantaja ${p.phrase}`,
  healthDegeneration: (p) => `−${p.healthPips} terveyden hupeneminen`,
  healthRegeneration: (p) => `+${p.healthPips} terveyden palautuminen`,
  healthRegenerationForEachEnchantmentOnYou: (p) =>
    `+${p.pips} terveyden palautuminen jokaista sinussa olevaa lumousta kohden (enintään ${p.max})`,
  energyDegeneration: (p) => `−${p.energyPips} energian hupeneminen`,
  energyRegeneration: (p) => `+${p.energyPips} energian palautuminen`,
  healthLostPerSkill: (p) => `−${p.amount} terveyttä jokaista käytettyä taitoa kohden`,
  healthRegenerationForEachConditionOnYou: (p) =>
    `${p.healthPipsPerCondition} terveyden palautuminen jokaista sinussa olevaa vaivaa kohden`,
  health: () => "terveyden",
  hex: () => "kirous",
  energy: () => "energian",
  condition: () => "vaiva",
  regenerationForEachOnYou: (p) =>
    `${p.pips} ${p.what} palautuminen jokaista sinussa olevaa ${partitive(p.each)} kohden`,
  armorWhileWielding: (p) => `${p.sign}${p.armorModifier} panssaria${wielding(p.weapon)}`,
  armorWhileNotMoving: (p) => `${p.armorWhileStill} panssaria paikallaan ollessa`,
  healthPerSecondWhileMoving: (p) =>
    `${p.healthPerSecondWhileMoving} terveyttä sekunnissa liikkuessa`,
  healthPerSecond: (p) => `+${p.healthPerSecond} terveyttä sekunnissa`,
  healthPerSecondMoreInEarshotOf: (p) =>
    `+${p.healthPerSecondNearSpirit} terveyttä sekunnissa lisää hengen kuuloetäisyydellä`,
  spellsCastInEarshotOfASpirit: (p) =>
    `hengen kuuloetäisyydellä loitsitut loitsut latautuvat ${p.faster} % nopeammin`,
  chanceToDoubleStrikeWhileWielding: (p) =>
    `+${p.chance} % mahdollisuus kaksoisiskuun${wielding(p.weapon)}`,
  armorNotBelow: (p) => `−${p.amount} panssaria (ei alle ${p.floor})`,
  movesAtSpeed: (p) => `liikkuu ${p.speed} % nopeudella`,
  movesAtSpeedWhileEnchanted: (p) => `liikkuu ${p.speed} % nopeudella ollessaan lumottu`,
  speedBoostsHaveNoEffect: () => "nopeuden lisäykset eivät vaikuta",
  cannotGainAdrenaline: () => "ei voi saada adrenaliinia",
  whenThisEndsYouReturnToWhere: () => "kun tämä päättyy, palaat paikkaan, jossa loitsit sen",
  whenThisEndsYouShadowStepTo: (p) =>
    `kun tämä päättyy, siirryt varjoaskeleella liittolaisen luo, johon loitsit sen, ja kaikki taitosi ovat poissa käytöstä ${p.seconds} sekunnin ajan`,
  ofAttacksMiss: (p) => `${p.attackMissChance} % hyökkäyksistä menee ohi`,
  maximumHealthAtMost: (p) => `−${p.fraction} % enimmäisterveydestä (enintään ${p.cap})`,
  maximumHealth: (p) => `+${p.maxHealthBonus} enimmäisterveyttä`,
  maximumHealthPerEnchantment: (p) =>
    `+${p.maxHealthBonusPerEnchantment} enimmäisterveyttä jokaista lumousta kohden`,
  maximumEnergy: (p) => `+${p.maxEnergyBonus} enimmäisenergiaa`,
  maximumHealthPerPointOfMaximumEnergy: (p) =>
    `+${p.per} enimmäisterveyttä jokaista enimmäisenergian pistettä kohden`,
  yourMinionsDealDamage: (p) => `kätyrisi tekevät ${p.minionDamageBonus} vahinkoa`,
  loseMaximumHealthEachTimeAMinion: (p) =>
    `menettää ${p.minionHitHealthLossPercent} % enimmäisterveydestä aina, kun kätyrisi osuu`,
  conditionsYouWouldReceiveGoToYour: () =>
    "sinuun osuvat vaivat siirtyvät sen sijaan lähimpään kätyriisi",
  healing: (p) => `${p.more ? "+" : "−"}${p.change} parannusta`,
  weaponDamage: (p) => `${p.change} % aseen vahinkoa`,
  dealsDamage: (p) => `tekee ${p.more ? "+" : "−"}${p.change} vahinkoa`,
  noDeathPenalty: () => "ei kuolemanrangaistusta",
  whenTheBearerDiesSoDoesIts: () => "kun kantaja kuolee, kuolee myös sen loitsija",
  alliesYouResurrectReturnWithHealthAnd: (p) =>
    `herättämäsi liittolaiset palaavat henkiin +${p.health} terveydellä ja +${p.energy} energialla`,
  youDieTheBearerDiesWhenIt: (p) =>
    p.selfOnly ? "kuolet, kun se päättyy" : "kantaja kuolee, kun se päättyy",
  leavesAnExploitedCorpse: () => "jättää jälkeensä hyödynnetyn ruumiin",
  takeFromPhysicalDamage: (p) => `ottaa ${p.sign}${p.amount} fyysisestä vahingosta`,
  elementalDamageTakenIsDamage: (p) =>
    `otettu elementtivahinko on ${damageNoun(p.elementalDamageTakenAs, "nom")}`,
  physicalDamageTakenIsDamage: (p) =>
    `otettu fyysinen vahinko on ${damageNoun(p.physicalDamageTakenAs, "nom")}`,
  physicalDamageDealtIsDamage: (p) =>
    `tehty fyysinen vahinko on ${damageNoun(p.physicalDamageDealtAs, "nom")}`,
  elementalDamageDealtIsDamage: (p) =>
    `tehty elementtivahinko on ${damageNoun(p.elementalDamageDealtAs, "nom")}`,
  takeFromSpiritsAttacks: (p) => `ottaa ${p.damageFromSpiritAttacks} henkien hyökkäyksistä`,
  attacksAttacksDealDamage: (p) =>
    `${weaponAttacks(p.weapon)} tekevät ${damageNoun(p.attackDamageType)}`,
  attacksHaveArmorPenetration: (p) =>
    `hyökkäykset läpäisevät ${p.attackArmorPenetration} % panssarista`,
  attacksAttacksDealLessMoreDamage: (p) =>
    `${weaponAttacks(p.weapon)} tekevät ${p.amount} ${p.delta < 0 ? "vähemmän" : "enemmän"} vahinkoa`,
  and: () => " ja ",
  immuneToAnd: (p) => `immuuni näille: ${p.names}`,
  setOnFire: () => "sytytetty tuleen",
  or: () => " tai ",
  cannotBeOr: (p) => `ei voi joutua tilaan: ${p.names}`,
  attacksFromAttacks: (p) =>
    `${p.adrenalineGain}${p.adrenalineGainFasterFrom === "attacks" ? " hyökkäyksistä" : ""}`,
  yourEliteEliteSkillSUse: (p) =>
    `${p.skillType === "elite" ? "eliittitaitosi" : `${pluralNoun(spaced(p.skillType)).replace(/t$/, "")}si`} käyttävät ominaisuutta ${p.name}`,
  uses: (p) => `seuraava ${spaced(p.skillType)}si käyttää`,
  sUse: (p) => `seuraavat ${p.uses} ${partitive(spaced(p.skillType))}si käyttävät`,
  yourNext: (p) => `${p.next} ominaisuutta ${p.name}`,
  spellsTakeAsLongToCast: (p) => `loitsujen loitsiminen kestää ${p.castTimeMultiplier}× pidempään`,
  skillsButAttacksTakeAsLongTo: (p) =>
    `muiden taitojen kuin hyökkäysten aktivointi kestää ${p.skillActivationMultiplier}× pidempään`,
  spellsAreInterruptedByAttacks: () => "hyökkäykset keskeyttävät loitsut",
  slowerFaster: (p) => (p.attackDurationMultiplier > 1 ? "hitaammin" : "nopeammin"),
  attacksWhileWielding: (p) => `hyökkää ${p.change} % ${p.way}${wielding(p.weapon)}`,
  conditionsYouApplyLastLongerWhileWielding: (p) =>
    `aiheuttamasi vaivat kestävät ${p.longer} % pidempään${wielding(p.weapon)}`,
  enchantmentsYouMaintainCostTheUpkeep: (p) =>
    `ylläpitämiesi lumousten ylläpito maksaa ${p.upkeepMultiplier}× enemmän`,
  spellsThatCauseOvercastCauseMoreAs: (p) =>
    `ylikuormitusta aiheuttavat loitsut aiheuttavat valmistuessaan ${p.overcastSurcharge} enemmän`,
  arrowsMoveAsFast: (p) => `nuolet lentävät ${p.projectileSpeedMultiplier}× nopeammin`,
  cannotCastSpells: () => "ei voi loitsia loitsuja",
  cannotAttack: () => "ei voi hyökätä",
  cannotUseResurrectionSkills: () => "ei voi käyttää henkiinherätystaitoja",
  cannotBeTheTargetOfEnemySpells: (p) =>
    p.whileCasting
      ? "ei voi joutua vihollisen loitsujen kohteeksi loitsiessaan"
      : "ei voi joutua vihollisen loitsujen kohteeksi",
  cannotBeTheTargetOfSpells: () => "ei voi joutua loitsujen kohteeksi",
  hostileSpellsTargetingYouFail: () => "sinuun kohdistuvat vihamieliset loitsut epäonnistuvat",
  attacksAgainstYouMiss: () => "sinuun kohdistuvat hyökkäykset menevät ohi",
  strippedOfAllEnchantmentsAndCannotBe: () => "menettää kaikki lumoukset eikä sitä voi lumota",
  cannotBeTheTargetOfEnchantments: () => "ei voi joutua lumousten kohteeksi",
  cannotUseShoutsOrChants: () => "ei voi käyttää huutoja eikä lauluja",
  cannotUseSignets: () => "ei voi käyttää sinettejä",
  cannotBlockItsCasterSAttacks: () => "ei voi torjua loitsijansa hyökkäyksiä",
  cannotBeBlockedByBlindedFoes: () => "sokaistuneet viholliset eivät voi torjua sitä",
  cannotBlock: () => "ei voi torjua",
  renewedForSecondsIfMovingAsIt: (p) =>
    `uusiutuu ${p.renewsWhileMoving} sekunniksi, jos kantaja liikkuu sen päättyessä`,
  cannotBeKnockedDown: () => "ei voi kaatua maahan",
  cannotBeKnockedDownByAFoe: () => "vihollinen ei voi kaataa sitä maahan",
  endsIfItPreventsAKnockdown: () => "päättyy, jos se estää kaatumisen",
  youDoNotSufferExtraDamageFrom: () => "et ota lisävahinkoa kriittisistä hyökkäyksistä",
  cannotLandCriticalHits: () => "ei voi tehdä kriittisiä osumia",
  immuneToCriticalHits: () => "immuuni kriittisille osumille",
  spellsHaveDoubleTheDivineFavorBonus: (p) =>
    `${owned(p.attribute, "loitsuilla")} on kaksinkertainen Jumalallisen suosion bonus`,
  attackSkillAttackSkills: (p) =>
    p.once
      ? p.attackSkillsOnly === true
        ? "hyökkäystaidon"
        : { all: "hyökkäyksen", melee: "lähitaisteluhyökkäyksen", projectile: "ammuksen" }[
            p.against
          ]
      : p.attackSkillsOnly === true
        ? "hyökkäystaitoja"
        : { all: "hyökkäyksiä", melee: "lähitaisteluhyökkäyksiä", projectile: "ammuksia" }[
            p.against
          ],
  whileBelowHealth: (p) => ` terveyden ollessa alle ${p.blockBelowHealth} %`,
  whileUnderOr: (p) => `, kun siihen vaikuttaa ${p.value}`,
  fromFoesUnderOr: (p) => ` vihollisilta, joihin vaikuttaa ${p.value}`,
  whileAttacking: (p) => (p.blockWhileAttacking ? " hyökätessään" : ""),
  blocksTheNextChanceToBlock: (p) =>
    p.once
      ? `torjuu seuraavan ${p.what}${p.attacker}${p.below}${p.under}${p.attacking}`
      : `torjuu ${p.what}${p.attacker}${p.below}${p.under}${p.attacking} (todennäköisyys ${p.chance} %)`,
  within: (p) => within(p.radius, p.radius2),
  alliesTo: (p) => `liittolaiset ${aroundBearer(p.bearer, p.around)}: ${p.status}`,
  whileWielding: (p) => wielding(p.weapon),
  whileHoldingAWeaponOtherThan: (p) => `, kun kädessä on muu ase kuin ${NEEDED_WEAPON[p.not]}`,
  againstFoesThatAreNotMoving: (p) =>
    p.criticalChanceBonusVersus === undefined ? "" : " paikallaan pysyviä vihollisia vastaan",
  criticalChance: (p) => `${p.chance} % mahdollisuus kriittiseen osumaan${p.holding}${p.versus}`,
  gainEnergyPerCriticalHit: (p) =>
    `saa ${counted(p.energyPerCritical, "energiapisteen", "energiaa")} jokaisesta kriittisestä osumasta`,
  wheneverYouSuccessfullyLandACriticalHit: (p) =>
    `aina kun teet kriittisen osuman, saat ${p.healthPerCritical} terveyttä`,
  refreshesEveryTimeYouLandACritical: () => "uusiutuu aina, kun teet kriittisen osuman",
  theNextTimeYouLandACritical: (p) =>
    p.endsWhenFired
      ? "seuraavan kerran kun teet kriittisen osuman"
      : "aina kun teet kriittisen osuman",
  with: (p) => (p.weapon === undefined ? p.critical : `${p.critical} ${WITH_WEAPON[p.weapon]}`),
  removeStatusFromYourTarget: (p) =>
    p.kind === "remove-status"
      ? `${p.when}: ${lowerFirst(p.text)} kohteestasi`
      : `${p.when}: ${lowerFirst(p.text)}`,
  ifOneIsRemovedYouLoseEnergy: (p) =>
    `jos yksi poistetaan, menetät ${counted(p.energyIfRemoved, "energiapisteen", "energiaa")} tai se päättyy`,
  endsAfterIncomingAttackS: (p) =>
    p.endsAfterAttacks2 === 1
      ? "päättyy yhden siihen kohdistuvan hyökkäyksen jälkeen"
      : `päättyy, kun siihen on kohdistunut ${p.endsAfterAttacks} hyökkäystä`,
  endsAfterYourNextAttackSHit: (p) =>
    p.endsAfterAttackCount2 === 1
      ? "päättyy seuraavan hyökkäyksesi jälkeen, osui se, meni ohi tai torjuttiin"
      : `päättyy seuraavien ${p.endsAfterAttackCount} hyökkäyksesi jälkeen, osuivat ne, menivät ohi tai torjuttiin`,
  noEffectWhileUnderOr: (p) => `ei vaikutusta, kun siihen vaikuttaa ${p.suppressedWhileUnder}`,
  yourNextAttackSCannotBeBlocked: (p) =>
    p.unblockableAttacks2 === 1
      ? "seuraavaa hyökkäystäsi ei voi torjua"
      : `seuraavia ${p.unblockableAttacks} hyökkäystäsi ei voi torjua`,
  attacksCannotBeBlocked: (p) => `${weaponAttacks(p.weapon)} eivät ole torjuttavissa`,
  whileYouWieldAnAWeapon: (p) =>
    `kun käytät asetta, joka tekee ${damageNoun(p.weaponDamage)}, ${p.hit}`,
  forEachEnchantmentRemovedSCasterLoses: (p) =>
    `jokaista poistettua ${owned(p.name, "lumousta")} kohden loitsun ${p.name2} loitsija menettää ${p.percentOfMax} % enimmäisterveydestään`,
  with2: (p) => (p.weapon === undefined ? "" : ` ${WITH_WEAPON[p.weapon]}`),
  endsAfterHitS: (p) =>
    p.count2 === 1
      ? `päättyy yhden osuman jälkeen${p.how}`
      : `päättyy ${p.count} osuman jälkeen${p.how}`,
  spellSpells: (p) => (p.one ? "loitsusi" : `${p.count} loitsuasi`),
  yourNextCostsCostLessEnergy: (p) =>
    `${p.one ? "seuraava" : "seuraavat"} ${p.next} ${p.one ? "maksaa" : "maksavat"} ${p.costReduction} energiaa vähemmän`,
  yourNextRechargesRechargeFaster: (p) =>
    `${p.one ? "seuraava" : "seuraavat"} ${p.next} ${p.one ? "latautuu" : "latautuvat"} ${p.rechargeFaster} % nopeammin`,
  forYourNext: (p) =>
    p.next === "loitsusi"
      ? "vaikuttaa seuraavaan loitsuusi"
      : `vaikuttaa seuraaviin ${p.next.replace(/ loitsuasi$/, "")} loitsuusi`,
  theirProjectilesMoveAsFast: (p) =>
    `niiden ammukset lentävät ${p.projectileSpeedMultiplier}× nopeammin`,
  noOvercast: () => "ei ylikuormitusta",
  spreadsToAdjacentCombatants: () => "leviää viereisiin taistelijoihin",
  nextAttackSkillDamage: (p) => `seuraava hyökkäystaito: ${p.condition}: +${p.more} vahinkoa`,
  attacks: () => "hyökkää",
  makesAMeleeAttack: () => "tekee lähitaisteluhyökkäyksen",
  moves: () => "liikkuu",
  takesDamage: (p) =>
    p.damageTakenMultiplier === "kaksinkertaisesti"
      ? "ottaa kaksinkertaisen vahingon"
      : `ottaa ${p.damageTakenMultiplier} vahingosta`,
  takesDamageFromTheNextAttack: (p) =>
    p.attackDamageTakenMultiplier === 2
      ? "ottaa seuraavasta hyökkäyksestä kaksinkertaisen vahingon"
      : `ottaa seuraavasta hyökkäyksestä ${damageTaken(p.attackDamageTakenMultiplier)} vahingosta`,
  damageTaken2: (p) => `−${p.damageReduction} otettua vahinkoa`,
  damageTakenPerRankOfAtMost: (p) =>
    `−${p.now} otettua vahinkoa (${p.perRank} per ominaisuuden ${p.attribute} taso, enintään ${p.max})`,
  damageTakenMoreEachHit: (p) => `−${p.step} otettua vahinkoa, ${p.step} lisää jokaisella osumalla`,
  theNextHitDealsLessDamage: (p) =>
    `seuraava osuma tekee ${p.nextDamageReduction} vähemmän vahinkoa`,
  damageTakenWhileCastingS: (p) =>
    `−${p.amount} otettua vahinkoa ${partitivePlural(spaced(p.skillType))} loitsiessa`,
  lessDamage: (p) => `${p.value} % vähemmän ${damageNoun(p.type)}`,
  lessDamageFromFoesWithAHex: (p) =>
    `${p.fraction} % vähemmän vahinkoa vihollisilta, joilla on ${owned(p.name, "kirous")}`,
  lessDamageFromFoesSufferingFrom: (p) =>
    `${p.fraction} % vähemmän vahinkoa vihollisilta, joihin vaikuttaa ${p.name}`,
  damageTakenFromFoesWithLessHealth: (p) =>
    `−${p.damageReductionFromWeakerFoe} otettua vahinkoa vihollisilta, joilla on vähemmän terveyttä`,
  damageTakenFromFoesWithACondition: (p) =>
    `−${p.damageReductionFromConditionedFoe} otettua vahinkoa vihollisilta, joilla on vaiva`,
  lessDamageFromSpells: (p) => `${p.less} % vähemmän vahinkoa loitsuista`,
  damageOverInASecondIsHealed: (p) =>
    `sekunnissa otettu vahinko, joka ylittää ${p.cap}, parannetaan`,
  physicalItsPhysicalDamageTheDamageIt: (p) =>
    p.from === "physical"
      ? "sen ottamasta fyysisestä vahingosta"
      : "vahingosta, jonka se ottaa hyökkäyksistä",
  whichTakesLessOfIt: (p) => `, joka ottaa siitä ${p.reduction} vähemmän`,
  goesToItsCaster: (p) => `${share(p.fraction)} ${p.hits} siirtyy sen loitsijalle${p.less}`,
  theDamageYouTakeGoesToYour: (p) =>
    `${share(p.redirectsDamageToMinion)} ottamastasi vahingosta siirtyy lähimmälle kätyrillesi`,
  damageFromASingleHitIsCapped: (p) =>
    `yksittäisen osuman vahinko on enintään ${p.maxDamageFractionPerHit} % enimmäisterveydestä`,
  eachHitItCapsCostsTheCaster: (p) =>
    `jokainen sen rajoittama osuma maksaa loitsijalle ${counted(p.casterEnergyPerReduction, "energiapisteen", "energiaa")}, ja se päättyy, kun loitsija ei voi maksaa`,
  damageFromASingleAttackIsCapped: (p) =>
    `yksittäisen hyökkäyksen vahinko on enintään ${p.attackDamageCapFraction} % enimmäisterveydestä`,
  lifeStolen: (p) => `−${p.lifeStealReduction} varastettua elämää`,
  yourHealthSacrificesAreLarger: (p) =>
    `terveysuhrauksesi ovat ${p.sacrificeMultiplier} % suurempia`,
  knockdownsLastAtLeastS: (p) => `kaatumiset kestävät vähintään ${p.knockdownMinSeconds} s`,
  itsSpiritLosesHealthEachTime: (p) =>
    `sen henki menettää joka kerta ${p.sourceLosesHealth} terveyttä`,
  reappliedAsItWouldEndWhileYou: (p) =>
    `asettuu uudelleen päättyessään, jos ${p.selfOnly ? "sinulla" : "sillä"} on toinen kirous`,
  chantsAndShoutsLastLongerOnIt: (p) => `laulut ja huudot kestävät siinä ${p.longer} % pidempään`,
  attacksDealLessMoreDamage: (p) =>
    `hyökkäykset tekevät ${p.attackDamageDelta} ${p.attackDamageDelta2 < 0 ? "vähemmän" : "enemmän"} vahinkoa`,
  movesFaster: (p) => `liikkuu ${p.moveSpeedMultiplier} % nopeammin`,
  healthRegenerationDegeneration: (p) =>
    `${p.healthPips} terveyden ${p.healthPips2 > 0 ? "palautuminen" : "hupeneminen"}`,
  armor: (p) => `${p.armorModifier} panssaria`,
  attacksFaster: (p) => `hyökkää ${p.value} % nopeammin`,
  aOr: (p) => categoryIds(p.categories),
  listComma: () => ", ",
  whileUnderOr2: (p) => `kun siihen vaikuttaa ${p.under}: ${p.gains}`,
  once: () => "kerran",
  times: (p) => `${p.stat} kertaa`,
  endsAfterItTakesEffect: (p) => `päättyy, kun se on vaikuttanut ${p.times}`,
  theNextHexFailsAndItsCaster: (p) =>
    `seuraava kirous epäonnistuu, ja sen loitsija ottaa ${p.damage} vahinkoa`,
  theNextSpellItCastsAtFoe: (p) =>
    `seuraava loitsu, jonka se loitsii ${p.on === "foe-targeted" ? "viholliseen" : "liittolaiseen"}, epäonnistuu: ${p.what}`,
  theNextTouchSkillsUsedAgainstYou: (p) =>
    `seuraavat ${p.failsFoeTouchSkills} sinuun käytettyä kosketustaitoa epäonnistuvat`,
  foesWithinFoes: (p) =>
    p.area === undefined ? `viholliset ${p.radius} säteellä` : `viholliset ${p.area}`,
  moreEachSecond: (p) => `, ${p.growth} lisää joka sekunti`,
  eachSecondItAndTakeDamage: (p) =>
    `joka sekunti ${p.hitsBearer ? "se ja " : ""}${p.foes} ottavat ${p.damage} ${damageOf(p.kind)}${p.more}`,
  second: () => "sekunti",
  seconds2: (p) => `${p.every} sekuntia`,
  everySecondSeconds: (p) =>
    p.value === "sekunti" ? `joka sekunti: ${p.what}` : `${p.value} välein: ${p.what}`,
  itsSpiritLosesHealthForEachOne: (p) =>
    `sen henki menettää ${p.amount} terveyttä jokaista vahingoitettua kohden`,
  itsSpiritLosesHealthForEachOne2: (p) =>
    `sen henki menettää ${p.amount} terveyttä jokaista parannettua kohden`,
  everyAttack: () => "jokaisen siihen osuvan hyökkäyksen",
  theNextAttack: () => "seuraavan siihen osuvan hyökkäyksen",
  theNextAttacks: (p) => `seuraavien ${p.times} siihen osuvan hyökkäyksen`,
  typelessAsDamage: (p) =>
    p.type === "typeless"
      ? ""
      : p.type === "holy"
        ? " pyhänä vahinkona"
        : ` ${DAMAGE_STEM[p.type]}vahinkona`,
  ofTheDamageOfThatHitIt: (p) =>
    `${p.attacks} vahingosta ${p.share} % palautuu hyökkääjälle${p.kind}, enintään ${p.max}`,
  eachAttackItLandsHasAChance: (p) =>
    `jokaisella sen osuvalla hyökkäyksellä on ${p.chance} % mahdollisuus tehdä vahinkonsa sen sijaan sille itselleen, enintään ${p.max}`,
  theNextDamageOrLifeStealHeals: (p) =>
    `seuraava vahinko tai elämänimu parantaa sen sijaan saman verran, enintään ${p.reversesNextDamage}`,
  theNextDamageIsNegatedAndIts: (p) =>
    `seuraava vahinko mitätöidään, ja sen lähde ottaa saman verran sen sijaan, enintään ${p.cap}`,
  meleeAttacksNeitherHitNorFailTo: (p) =>
    `lähitaisteluhyökkäykset eivät osu eivätkä mene ohi, vaan tekevät kukin ${p.damage} vahinkoa sen sijaan`,
  allDamageHealsForThatMuchInstead: (p) =>
    `kaikki vahinko parantaa sen sijaan saman verran, enintään ${p.cap} osumaa kohden`,
  theNextDamageOrLifeStealThat: (p) =>
    `seuraava vahinko tai elämänimu, joka tappaisi ${p.selfOnly ? "sinut" : "sen"}, mitätöidään`,
  whenOneAllySIsSpentIt: () =>
    "kun yhden liittolaisen vaikutus kuluu loppuun, se päättyy kaikilta muilta",
  gainMoreStrikeStrikesOfAdrenalinePer: (p) =>
    `saa jokaisesta osumasta ${p.extraStrikesPerHit} ${p.extraStrikesPerHit2 === 1 ? "adrenaliini-iskun" : "adrenaliini-iskua"} enemmän`,
  skillsRechargeFaster: (p) => `taidot latautuvat ${p.skillRechargeFaster} % nopeammin`,
  skillsCostMoreLessEnergy: (p) =>
    `taidot maksavat ${p.change} % ${p.change2 > 0 ? "enemmän" : "vähemmän"} energiaa`,
  spellsAndBindingRitualsRechargeFaster: (p) =>
    `loitsut ja sidontariitit latautuvat ${p.faster} % nopeammin`,
  spellsRechargeFaster: (p) => `loitsut latautuvat ${p.spellRechargeFaster} % nopeammin`,
  bindingRitualsRechargeFaster: (p) => `sidontariitit latautuvat ${p.faster} % nopeammin`,
  enchantmentsRechargeFaster: (p) =>
    `${owned(p.name, "lumoukset")} latautuvat ${p.faster} % nopeammin`,
  hexTheTargetSYour: (p) => (p.category === "hex" ? "kohteen" : "omat"),
  skillsHaveArmorPenetration: (p) =>
    `${owned(p.name, "taidot")} läpäisevät ${p.pierce} % panssarista`,
  yourTheBearerSSkillsCannotBe: (p) =>
    `${p.selfOnly ? "taitojasi" : "kantajan taitoja"} ei voi keskeyttää`,
  theNextTimeYouWouldBeInterrupted: () =>
    "seuraavan kerran kun sinut keskeytettäisiin, niin ei käy",
  youCannotBeInterruptedEachTimeYou: (p) =>
    `sinua ei voi keskeyttää; aina kun sinut keskeytettäisiin, menetät ${counted(p.amount, "energiapisteen", "energiaa")} tai tämä päättyy`,
  youCannotBeInterruptedEachTimeYou2: (p) =>
    `sinua ei voi keskeyttää; aina kun sinut keskeytettäisiin, menetät yhden ${owned(p.profession, "lumouksen")} tai tämä päättyy`,
  conditionsOnExpireFaster: (p) =>
    `${p.bearer === "sinä" ? "vaivasi raukeavat" : "kantajan vaivat raukeavat"} ${p.faster} nopeammin`,
  hexesOnExpireFaster: (p) =>
    `${p.bearer === "sinä" ? "kirouksesi raukeavat" : "kantajan kiroukset raukeavat"} ${p.faster} % nopeammin`,
  theNextHexOnLastsLonger: (p) =>
    `seuraava ${bearerAs(p.bearer, "ill")} langetettu ${owned(p.of, "kirous")} kestää ${p.longer} pidempään`,
  hexesCastOnTakeAsLongTo: (p) =>
    `kirousten loitsiminen ${bearerAs(p.bearer, "ill")} kestää ${p.times}× pidempään`,
  otherAlliesSpellsOnTakeAsLong: (p) =>
    `muiden liittolaisten loitsujen loitsiminen ${bearerAs(p.bearer, "ill")} kestää ${p.times}× pidempään`,
  yourSpellsOnTakeAsLongTo: (p) =>
    `loitsujesi loitsiminen ${bearerAs(p.bearer, "ill")} kestää ${p.times}× pidempään`,
  enchantmentsCastOnCostLessEnergyMinimum: (p) =>
    `${bearerAs(p.bearer, "ill")} loitsitut lumoukset maksavat ${p.less} energiaa vähemmän, vähintään 1`,
  hitsWithAnAttack: () => "osuu hyökkäyksellä",
  failsToHit: () => "ei osu",
  hitsWithAnAttackSkill: () => "osuu hyökkäystaidolla",
  skillEffectEndsIfYouUseA: (p) =>
    p.selfOnly || p.category === "skill-effect"
      ? "päättyy, jos käytät taidon"
      : "päättyy, jos kantaja käyttää taidon",
  endsIfYouUseAnAdrenalSkill: () => "päättyy, jos käytät adrenaliinitaidon",
  endsIfYouUseANonAdrenal: () => "päättyy, jos käytät muun kuin adrenaliinitaidon",
  endsIfYouUseANonSkill: (p) => `päättyy, jos käytät muun taidon kuin ${genitive(p.kind)}`,
  endsIfYouUseAnAttackSkill: () => "päättyy, jos käytät hyökkäystaidon",
  endsIfYouUseASkillOn: () => "päättyy, jos käytät siihen taidon",
  endsIfYouUseASkillThat: (p) => `päättyy, jos käytät taidon, joka ei ole ${p.NEXT_SKILL_KIND}`,
  hexHexedEnchanted: (p) => (p.category === "hex" ? "kirouksen" : "lumouksen"),
  becomesOr: (p) => `saa ${p.gained}`,
  theBearerIsDestroyedWhenItExpires: () => "kantaja tuhoutuu, kun se raukeaa",
  theMinionsYouItTookBecomeMasterless: (p) =>
    `kätyrit, jotka ${p.selfOnly ? "otit" : "se otti"} haltuun, jäävät isännättömiksi, kun se päättyy`,
  whenTheBearerDiesRisesWhereIt: (p) =>
    p.masterless === true
      ? `kun kantaja kuolee, sen paikalle nousee isännättömänä: ${p.stands}`
      : `kun se kuolee, sen paikalle nousee: ${p.stands}`,
  composedKindBoundWhenOn: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.on],
  endsIfItEndsIfYou: (p) =>
    p.onFoe ? `päättyy, jos se ${p.when}` : `päättyy, jos ${secondPerson(p.when)}`,
  all: (p) => (p.once && p.against === "all" ? blockAnswer(p.text) : p.text),
  whileHoldingAnItem: (p) =>
    p.onlyWhileHoldingItem && !p.holdingSaid ? `${p.stats}, kun pitelet esinettä` : p.stats,
  composedIndexText: (p) => (p.index === 0 ? p.text : capitalize(p.text)),
  listSentence: () => ". ",
  physicalAttacks: (p) =>
    p.weapon !== undefined
      ? weaponAttacks(p.weapon)
      : p.physicalOnly
        ? "fyysiset hyökkäykset"
        : "hyökkäykset",
  attackSkillsPhysicalAttacks: (p) => (p.attackSkillsOnly ? attackSkills(p.weapon) : p.value),
  foesYourHitGetFor: (p) =>
    `viholliset, joihin ${yours(p.attacks)} osuvat, saavat vaikutuksen ${p.statusName} ${p.durationSeconds} ajaksi`,
  foesYourHitTake: (p) => `viholliset, joihin ${yours(p.attacks)} osuvat, ottavat ${p.riderDamage}`,
  foesYourHitLose: (p) =>
    `viholliset, joihin ${yours(p.attacks)} osuvat, menettävät ${countedObject(p.count, p.count2, p.category)}`,
  andSoDoFoesAdjacentToThem: (p) => `${p.pop}, ja niin myös niiden viereiset viholliset`,
  stealUpToHealth: (p) => `${p.attacks} varastavat enintään ${p.amount} terveyttä`,
  yourPetSAttacksHealYouFor: (p) => `lemmikkisi hyökkäykset parantavat sinua ${p.amount} terveyttä`,
  yourInterruptFoesTheyHit: (p) => `${yours(p.attacks)} keskeyttävät viholliset, joihin ne osuvat`,
  your: (p) => `${yours(p.attacks)}: ${lowerFirst(p.text)}`,
  attackSkillsPhysicalAttacks2: (p) =>
    p.attackSkillsOnly
      ? attackSkills(p.weapon)
      : p.weapon === undefined
        ? "fyysiset hyökkäykset"
        : weaponAttacks(p.weapon),
  foesThatBlockYourGetFor: (p) =>
    `viholliset, jotka torjuvat ${yoursObject(p.attacks)}, saavat vaikutuksen ${p.statusName} ${p.durationSeconds} ajaksi`,
  foesThatBlockYour: (p) =>
    `viholliset, jotka torjuvat ${yoursObject(p.attacks)}: ${lowerFirst(p.text)}`,
  damage: (p) => damageAmount(p.amount, p.type),
  physical: () => "fyysistä",
  elemental: () => "elementti",
  armor2: () => "panssaria",
  listSpace: () => " ",
  listColon: () => ": ",
  fullStop: () => ".",
  againstProjectileAttacks: (p) =>
    p.projectile
      ? `${kindedArmor(p.text)} ammushyökkäyksiä vastaan`.replace(
          " vastaan ammushyökkäyksiä vastaan",
          " ja ammushyökkäyksiä vastaan",
        )
      : kindedArmor(p.text),
  thatAllyIsHealedFor: (p) => `tuo liittolainen saa ${healthOf(p.amount)}`,
  youLoseItsCasterLoses: (p) => (p.bearerIsCaster ? "menetät" : "sen loitsija menettää"),
  energy2: (p) => `${p.who} ${counted(p.amount, "energiapisteen", "energiaa")}`,
  orSpell: (p) => owned(p.value, "loitsu"),
  wheneverYouCastItCastsAnA: (p) =>
    `aina kun ${p.bearerIsCaster ? "loitsit" : "se loitsii"} ${genitive(compound(p.spell))} liittolaiseen, ${p.value}`,
  composedKindBoundWhenEvent: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.event],
  youOrItOr: (p) => (p.bearerIsCaster ? p.phrases : `se ${p.phrases2}`),
  whenItOrOrAtOnce: (p) => (p.length === 0 ? p.death : `kun se ${p.others}, tai heti ${p.death}`),
  whenItOr: (p) => `kun se ${p.on}`,
  composedBearerIsCaster: (p) => (p.bearerIsCaster ? YOUR_NEXT_SKILL : NEXT_SKILL),
  theNextTime: (p) => `seuraavan kerran kun ${p.doer}`,
  composedEventWhenOf: (p) =>
    p.event === "bearer-hits"
      ? "osuvat"
      : p.event === "bearer-fails-to-hit"
        ? "eivät osu"
        : p.whenOf,
  wheneverYourArrowsOr: (p) => `aina kun nuolesi ${p.on}`,
  wheneverOnACreatureWithLessHealth: (p) =>
    `aina kun ${p.doer}${p.victimHasLessHealth === undefined ? "" : " olentoon, jolla on vähemmän terveyttä"}`,
  and2: () => " ja ",
  andAnd: (p) => (p.when === undefined ? p.each : `${p.when}: ${p.each}`),
  youItAnd: (p) => `${p.when}: ${p.bearerIsCaster ? "sinä" : "se"} ja ${p.answer}`,
  youAndAllPartyMembersAreHealed: (p) =>
    `${DROPPED}: sinä ja kaikki ryhmän jäsenet saatte ${healthOf(p.healed)}`,
  composedWhat: (p) => `${DROPPED}: ${p.what}`,
  meleeHitsWithAMeleeAttackHits: (p) =>
    p.weapon === "melee" ? "osuu lähitaisteluhyökkäyksellä" : `osuu ${WITH_WEAPON[p.weapon]}`,
  meleeIsHitByAFoeS: (p) =>
    p.weapon === "melee"
      ? "saa osuman vihollisen lähitaisteluhyökkäyksestä"
      : `saa osuman vihollisen hyökkäyksestä ${WITH_WEAPON[p.weapon]}`,
  with3: (p) => `${TRIGGER_WHEN[p.event]} ${WITH_WEAPON[p.weapon]}`,
  youGainEnergy: (p) => `saat ${counted(p.amount, "energiapisteen", "energiaa")}`,
  allYourSkillsAreRecharged: () => "kaikki taitosi latautuvat",
  yourPartyIsHealedFor: (p) => `ryhmäsi saa ${healthOf(p.amount)}`,
  takeDamage: (p) => `${lowerFirst(p.upTo)} ottavat ${damageAmount(p.amount, p.type)}`,
  areHealedFor: (p) => `${lowerFirst(p.upTo)} saavat ${healthOf(p.amount)}`,
  composedUpToText: (p) => `${lowerFirst(p.upTo)}: ${lowerFirst(p.text)}`,
  ifTargetFoeDiesWhileHexedWith: (p) =>
    p.bearerIsFoe
      ? "jos kohdevihollinen kuolee tämän kirouksen alaisena"
      : "jos liittolainen kuolee tämän lumouksen alaisena",
  and3: (p) => `${p.who}, ${p.flatMap}`,
  hasASpellInterrupted: () => "joutuu keskeytetyksi loitsiessaan",
  isStruckForDamageWhileUsingA: (p) => `ottaa ${damageNamed(p.damageType)} käyttäessään taitoa`,
  takesDamageFromAFoe: (p) => `ottaa viholliselta ${damageNamed(p.damageType)}`,
  takesMoreThanDamageFromAFoe: (p) => `ottaa viholliselta yli ${p.minDamage} vahinkoa`,
  hasItsHealthDroppedBelowByDamage: (p) =>
    `putoaa vahingon vuoksi alle ${p.healthBelow} % terveyteen`,
  isMoreThanFromYou: (p) => `on yli ${p.apartBeyond} päässä sinusta`,
  hitsWithAAttack: (p) => `osuu ${CHAIN_STEM[p.chainRole]}hyökkäyksellä`,
  isHitByAnAttackAAttack: (p) =>
    `saa osuman loitsijansa ${p.role === undefined ? "hyökkäyksestä" : `${CHAIN_STEM[p.role]}hyökkäyksestä`}`,
  blocksAAttack: (p) =>
    `torjuu ${p.blocked === "melee" ? "lähitaisteluhyökkäyksen" : p.blocked === "projectile" ? "ammushyökkäyksen" : genitive(p.blocked)}`,
  losesAEnchantment: (p) => `menettää ${owned(p.name, "lumouksen")}`,
  hex2: (p) => compound(`${p.scopeAdjective} kirous`),
  appliesAnAToAFoe: (p) => `langettaa ${compound(p.words, genitive)} viholliseen`,
  spell: (p) => (p.type === undefined ? "loitsu" : typeName(p.type)),
  onAllyAnAllyAFoe: (p) => ` ${p.targets === "ally" ? "liittolaiseen" : "viholliseen"}`,
  castsAnA: (p) => `loitsii ${compound(p.words, genitive)}${p.on}`,
  non: (p) => `ei-${TYPE_STEM[p.notType]}`,
  elite: () => "eliitti",
  adrenal: () => "adrenaliini",
  skill: () => "taito",
  isTargetedByYour: (p) => `joutuu ${compound(p.words, yourGenitive)} kohteeksi`,
  on: (p) => (p.targets === undefined ? "" : ` ${TARGETS_WORDS[p.targets]}`),
  usesAnA: (p) => `käyttää ${compound(p.words, genitive)}${p.on}`,
  health2: (p) => counted(p.amount, "terveyspisteen", "terveyttä"),
  energy3: (p) => counted(p.amount, "energiapisteen", "energiaa"),
  takeDamage2: (p) => `ottavat ${damageAmount(p.amount, p.type)}`,
  loseAllAllS: (p) =>
    `menettävät ${p.value} ${p.count === 1 ? genitive(CATEGORY[p.category]) : /\d/.test(p.value) ? partitive(CATEGORY[p.category]) : pluralNoun(CATEGORY[p.category])}`,
  all2: (p) => `kaikki ${p.side}`,
  upTo: (p) => `enintään ${p.maxTargets} ${partitive(p.side)}`,
  withinOfThatCreature: (p) =>
    AREA_AROUND_CREATED.get(p.radius) ?? `${p.radius2} säteellä tuosta olennosta`,
  gain: (p) => `saavat ${p.answer}`,
  youGain: (p) => `${p.when}: ${p.gains ? `saat ${p.answers}` : p.answers}`,
  onIt: () => "siinä",
  damageOnIt: (p) => `${p.value}${damageAmount(p.amount, p.type)} ${p.perCount}`,
  composedWhenWhat: (p) => `${p.when}: ${p.what}`,
  itsAdjacentAllies: () => "sen viereiset liittolaiset",
  itsAlliesWithin: (p) => `sen liittolaiset ${p.area ?? `${p.radius} säteellä`}`,
  itsAdjacentAlliesItsAlliesWithin: (p) =>
    !p.bearerIsFoe ? `${lowerFirst(p.foesWithin)}${p.only}` : p.value,
  bearerBlocksMeleeMeleeProjectile: (p) =>
    p.on === "bearer-blocks-melee" ? "lähitaistelu" : "ammus",
  whenYouBlockYouAndAlliesAre: (p) =>
    `kun torjut, sinä ja liittolaiset ${p.area} saatte ${healthOf(p.amount)}`,
  eachBlockCostsYouEnergyOrThis: (p) =>
    `jokainen torjunta maksaa sinulle ${counted(p.amount, "energiapisteen", "energiaa")} tai tämä päättyy`,
  youGainEnergyForEachSuccessfulAttack: (p) =>
    `saat ${counted(p.amount, "energiapisteen", "energiaa")} jokaisesta onnistuneesti torjutusta ${p.kind}hyökkäyksestä`,
  wheneverYouBlockAAttackThisWay: (p) =>
    `aina kun torjut näin ${p.kind}hyökkäyksen, hyökkääjä ottaa ${damageAmount(p.amount, p.type)}`,
  withinOfYouFoes: (p) =>
    `viholliset ${AREA_TEXT.get(p.radius) ?? `${p.radius2} säteellä sinusta`}`,
  ifYouBlockAAttackSufferFrom: (p) =>
    `jos torjut ${p.kind}hyökkäyksen, ${p.foes} saavat vaikutuksen ${p.statusName} ${p.resolveMagnitudeAtRanks} sekunnin ajaksi`,
  ifYouBlockAAttack: (p) => `jos torjut ${p.kind}hyökkäyksen, ${p.foes}: ${lowerFirst(p.text)}`,
  stealsHealthFromThatFoe: (p) => `varastaa tuolta viholliselta ${p.amount} terveyttä`,
  loses: (p) => `menettää ${countedObject(p.count, p.count2, p.category)}`,
  itTakesDamage: (p) => `se ottaa ${damageAmount(p.amount, p.type)}`,
  takeDamage3: (p) => `${p.splashed} ottavat ${damageAmount(p.amount, p.type)}`,
  thatAttackIsInterruptedAndAnd: (p) => `${p.when}, tuo hyökkäys keskeytyy ja ${p.hurt}`,
  itIsInterruptedAndYouLoseEnergy: (p) =>
    `${p.when}, se keskeytyy ja menetät ${counted(p.amount, "energiapisteen", "energiaa")} tai tämä päättyy`,
  ofThatSkillSBaseEnergyCost: (p) => `${p.share} tuon taidon perusenergiakustannuksesta`,
  energy4: (p) => counted(p.amount, "energiapisteen", "energiaa"),
  youAreHealedAreHealedIsHealed: (p) =>
    p.bearerIsCaster && p.length === 0 ? "saat" : p.bearerIsCaster ? "saatte" : "saa",
  forOfThatSkillSEnergyCost: (p) =>
    `${p.healed} terveyttä ${p.share} tuon taidon energiakustannuksesta`,
  forWord: (p) => `${p.healed} ${healthOf(p.amount)}`,
  plus: () => " sekä ",
  youGainGainsPlus: (p) => `${p.bearerIsCaster ? "saat" : "saa"} ${p.gains}`,
  theNearestOf: (p) => `lähin ${nominative(p.splashed)}`,
  upTo2: (p) => `enintään ${p.maxTargets} ${partitive(p.splashed)}`,
  itAndLoseEnergy: (p) =>
    `se ja ${p.others} menettävät ${counted(p.amount, "energiapisteen", "energiaa")}`,
  bearerFoesFoesOtherFoes: (p) => (p.to === "bearer-foes" ? "viholliset" : "muut viholliset"),
  inTheAreaSufferItToo: (p) => `${p.who} alueella kärsivät siitä myös`,
  ifASpellItThatSkill: (p) => (p.spellsOnly ? "jos se on loitsu, se" : "tuo taito"),
  takesThisSkillSSlotForSeconds: (p) =>
    `${p.which} vie tämän taidon paikan ${p.seconds} sekunniksi`,
  youEnterTheSameStance: () => "otat saman asennon",
  youLoseEnergyOrThisEnds: (p) =>
    `menetät ${counted(p.amount, "energiapisteen", "energiaa")} tai tämä päättyy`,
  thatAttackIsInterrupted: (p) => `${p.when}, tuo hyökkäys keskeytyy`,
  takes: (p) => `ottaa ${p.dealt} ${p.when}`,
  bearerFatalDamageNegatedAnd: (p) =>
    p.on === "bearer-fatal-damage-negated" ? "ja" : `${p.when},`,
  theFoeWhoDealtItTakesDamage: (p) =>
    `${p.then} vahingon tehnyt vihollinen ottaa ${damageAmount(p.amount, p.type)}`,
  thatAttackerIsHealedFor: (p) => `${p.when}, tuo hyökkääjä saa ${healthOf(p.amount)}`,
  bearerGainsEnchantmentEnchantmentHexOrEnchantment: (p) =>
    p.on === "bearer-gains-enchantment" ? "lumouksen" : "kirouksen tai lumouksen",
  theCasterOfThatTakesDamage: (p) =>
    `${p.when}, tuon ${p.gained} loitsija ottaa ${damageAmount(p.amount, p.type)}`,
  theHealerTakesDamage: (p) => `${p.when}, parantaja ottaa ${damageAmount(p.amount, p.type)}`,
  ofThatTarget: (p) => {
    const who = lowerFirst(p.upTo);
    const near = who.replace(
      /(?<!\p{L})(vieressä|lähellä|alueella|kuuloetäisyydellä)(?!\p{L})/u,
      "tuon kohteen $1",
    );
    return `${near === who ? `${who} tuon kohteen ympärillä` : near} ${p.what}${p.paid}`;
  },
  healsItsCasterFor: (p) => `parantaa loitsijaansa ${healthOf(p.amount)} ${p.when}`,
  itsCasterGainsEnergy: (p) =>
    `sen loitsija saa ${counted(p.amount, "energiapisteen", "energiaa")} ${p.when}`,
  theNextSkillYouUseItUses: (p) =>
    `seuraava taito, jonka ${p.bearerIsCaster ? "käytät" : "se käyttää"}, latautuu ${p.seconds} sekuntia hitaammin`,
  itsCasterStealsHealth: (p) => `sen loitsija varastaa ${p.amount} terveyttä ${p.when}`,
  theNearestOfTakes: (p) => `lähin ${nominative(p.allies)} ottaa`,
  take: (p) => `${p.allies} ottavat`,
  upToTake: (p) => `enintään ${p.maxTargets} ${partitive(p.allies)} ottaa`,
  composedAlliesText: (p) => `${p.allies}: ${lowerFirst(p.text)}`,
  onAFoe: (p) => `${p.when} viholliseen`,
  adjacentToYou: () => "vieressäsi",
  withinAroundYou: (p) =>
    p.area === undefined ? `${p.radius} säteellä ympärilläsi` : `${p.area}si`,
  otherAdjacentToYouWithinAroundYou: (p) =>
    `${p.includesCentre === true ? "" : "muut "}${SPLASH_SIDE[p.hits].replace(/^muut /, "")} ${p.value}`,
  takeDamage4: (p) => `${p.yours}, ${p.reached} ottavat ${damageAmount(p.amount, p.type)}`,
  composedYoursReachedText: (p) => `${p.yours}, ${p.reached}: ${lowerFirst(p.text)}`,
  composedBearerIsCasterSaid: (p) => (p.bearerIsCaster ? yourCondition(p.said) : ifIt(p.said)),
  composedWhenConditionText: (p) => `${p.when}, ${lowerFirst(p.condition)}: ${lowerFirst(p.text)}`,
  bearer: (p) => lowerFirst(p.target === "bearer" ? p.bearer : p.text),
  nextAttackSkill: (p) =>
    `seuraava hyökkäystaito: vaikutus ${p.statusName} ${p.durationSeconds} ajaksi`,
  nextAttackSkill2: (p) => `seuraava hyökkäystaito: ${p.text}`,
  skillTargetAroundItsTarget: (p) => (p.at === "skill-target" ? " (sen kohteen ympärillä)" : ""),
  withYourNext: (p) => `seuraava ${p.next}si${p.around}: ${lowerFirst(p.text)}`,
  costsCostEnergy: (p) => `${p.one ? "maksaa" : "maksavat"} ${p.energyBase} energiaa`,
  costsCostLessEnergy: (p) =>
    `${p.one ? "maksaa" : "maksavat"} ${p.energyPercentOff} vähemmän energiaa`,
  costsCostLessEnergyMinimum: (p) =>
    `${p.one ? "maksaa" : "maksavat"} ${p.energyDiscount} energiaa vähemmän (vähintään ${p.energyFloor})`,
  costsCostMoreEnergy: (p) =>
    `${p.one ? "maksaa" : "maksavat"} ${p.energySurcharge} energiaa enemmän`,
  castsCastInstantly: (p) => `${p.one ? "aktivoituu" : "aktivoituvat"} välittömästi`,
  castsCastFaster: (p) =>
    `${p.one ? "aktivoituu" : "aktivoituvat"} ${p.activationMultiplier} nopeammin`,
  takesTakeAsLongToCast: (p) =>
    `${p.one ? "aktivoituu" : "aktivoituvat"} ${p.activationMultiplier}× hitaammin`,
  castsCastFaster2: (p) =>
    `${p.one ? "aktivoituu" : "aktivoituvat"} ${p.activationSecondsLess} nopeammin`,
  rechargesRechargeFaster: (p) =>
    `${p.one ? "latautuu" : "latautuvat"} ${p.rechargeFaster} nopeammin`,
  rechargesRechargeSlower: (p) =>
    `${p.one ? "latautuu" : "latautuvat"} ${p.rechargeSlower} hitaammin`,
  lastsLastLongerShorter: (p) =>
    `${p.one ? "kestää" : "kestävät"} ${p.durationMultiplier} ${p.durationMultiplier2 > 1 ? "pidempään" : "lyhyemmän ajan"}`,
  healsHealLessMoreNotTheDivine: (p) =>
    `${p.one ? "parantaa" : "parantavat"} ${p.value} ${p.healMultiplier < 1 ? "vähemmän" : "enemmän"}${p.sparesDivineFavor ? ", Jumalallisen suosion bonusta lukuun ottamatta" : ""}`,
  isAreNotEasilyInterrupted: (p) => (p.one ? "ei keskeydy helposti" : "eivät keskeydy helposti"),
  overcastYouBy: (p) => `ylikuormittavat sinua ${p.overcastPerUse}`,
  andAttack: (p) =>
    `${p.chainRoles
      .replace(/\boff-hand\b/g, "sivukäsi")
      .replace(/\bdual\b/g, "kaksois")
      .replace(/\blead\b/g, "avaus")
      .replaceAll(" ja ", "- ja ")}hyökkäys`,
  attackSkillSkill: (p) =>
    p.weapon !== undefined
      ? `${WEAPON_WORD[p.weapon]}hyökkäystaito`
      : p.type === undefined
        ? "taito"
        : spaced(p.type),
  hexHexesS: (p) => (p.one ? p.kind : pluralNoun(p.kind)),
  thatTargetsAFoeThatTargetA: (p) =>
    p.one ? "(viholliseen kohdistuva)" : "(viholliseen kohdistuvat)",
  thatTargetsYouThatTargetYou: (p) => (p.one ? "(sinuun kohdistuva)" : "(sinuun kohdistuvat)"),
  halfRanged: () => "puolen kantaman",
  notFlashEnchantments: (p) => (p.notFlash ? " (pikalumouksia lukuun ottamatta)" : ""),
  whileHoldingAnItem2: (p) => (p.whileHoldingItem ? "kun pitelet esinettä, " : ""),
  nextNext: (p) =>
    p.one
      ? p.whose === "omat"
        ? "seuraava oma"
        : `${p.whose} seuraava`
      : p.whose === "omat"
        ? `seuraavat (${p.uses}) omat`
        : `${p.whose} seuraavat (${p.uses})`,
  cannotBeInterrupted: () => "ei voi keskeyttää",
  cannotBeBlocked: () => "ei voi torjua",
  costsLessEnergy: (p) => `maksaa ${p.energyDiscount} energiaa vähemmän`,
  castsInstantly: () => "aktivoituu välittömästi",
  rechargesInstantly: () => "latautuu välittömästi",
  s2: (p) => `${p.value} s`,
  takesSLongerToRecharge: (p) => `latautuu ${p.extraRechargeSeconds} hitaammin`,
  yourNextAnd: (p) => `seuraava ${p.NEXT_SKILL_KIND}si ${p.does}`,
  youLoseAllEnergyAsItIs: () => "menetät kaiken energian, kun se loitsitaan",
  youGainOfItsEnergyCost: (p) => `saat ${p.energyGainOfCost} sen energiakustannuksesta`,
  itRechargesFaster: (p) => `se latautuu ${p.fraction} % nopeammin`,
  rechargesInstantly2: (p) => `${p.name} latautuu välittömästi`,
  forYourNextSkill: () => "seuraavaan taitoosi",
  ifItIsAAnd: (p) => `jos se on ${p.kind}, ${p.does}`,
  suffer: (p) => `saavat vaikutuksen ${p.sufferedWhat}`,
  forWord2: (p) => `${p.statusName} ${p.durationSeconds} ajaksi (${p.status})`,
  a: (p) => owned(p.owners, CATEGORY[p.category]),
  ifItInterruptsASkill: () => "Jos se keskeyttää taidon",
  ifThatActionWasASpell: () => "Jos tuo toiminto oli loitsu",
  ifThatActionWasAnAttack: () => "Jos tuo toiminto oli hyökkäys",
  ifItKillsTheTarget: () => "Jos se tappaa kohteen",
  ifItResurrects: () => "Jos se herättää henkiin",
  ifASpiritDiedInThisWay: () => "Jos henki kuoli tällä tavoin",
  ifWasRemoved: (p) => `Jos ${CATEGORY[p.category]} poistettiin`,
  ifItRemoves: (p) => `Jos se poistaa ${genitive(CATEGORY[p.category])}`,
  ifTargetIsBelowHealth: (p) => `Jos kohteella on alle ${p.fraction} % terveyttä`,
  ifTargetIsAboveHealth: (p) => `Jos kohteella on yli ${p.fraction} % terveyttä`,
  ifYouHaveLessThanHealth: (p) => `Jos sinulla on vähemmän kuin ${p.fraction} % terveyttä`,
  ifYouHaveLessHealthThanYour: () => "Jos sinulla on vähemmän terveyttä kuin lemmikilläsi",
  ifYourPetHasLessHealthThan: () => "Jos lemmikilläsi on vähemmän terveyttä kuin sinulla",
  ifItFollowsOffHandAnOff: (p) => `Jos se tulee ${CHAIN_STEM[p.role]}hyökkäyksen jälkeen`,
  ifTargetHas: (p) => `Jos kohteella on ${p.filteredCategory}`,
  ifTargetHasOr: (p) => `Jos kohteella on ${p.categories}`,
  ifYouHave: (p) => `Jos sinulla on ${aCategory(p.category)}`,
  ifYouHaveA: (p) => `Jos sinulla on ${owned(p.name, CATEGORY[p.category])}`,
  other: (p) => (p.excluding === undefined ? "" : "muuta "),
  ifYouHaveNo: (p) => `Jos sinulla ei ole ${p.other}${partitive(CATEGORY[p.category])}`,
  ifYouHaveNo2: (p) =>
    `Jos sinulla ei ole ${p.other}${partitive(owned(p.name, CATEGORY[p.category]))}`,
  ifTargetIsCastingASpellOr: (p) =>
    p.orChant === true ? "Jos kohde loitsii loitsua tai laulua" : "Jos kohde loitsii loitsua",
  ifTargetIsUsingASkill: () => "Jos kohde käyttää taitoa",
  ifTargetHasNoOtherHex: (p) => `Jos kohteella ei ole muuta ${partitive(owned(p.name, "kirous"))}`,
  ifTargetIsNotAdjacentToAny: () => "Jos kohteen vieressä ei ole liittolaisia",
  ifTargetIsNotNearAnyAllies: () => "Jos kohteen lähellä ei ole liittolaisia",
  ifTargetHasNoAlliesWithin: (p) => `Jos kohteella ei ole liittolaisia ${p.radius} säteellä`,
  ifTargetIsNearAnyOfYour: () => "Jos kohde on jonkun liittolaisesi lähellä",
  ifAnyOfYourAlliesIsWithin: (p) => `Jos joku liittolaisistasi on ${p.radius} säteellä kohteesta`,
  ifTargetIsWithinEarshot: () => "Jos kohde on kuuloetäisyydellä",
  ifTargetIsWithinOfYou: (p) => `Jos kohde on ${p.radius} säteellä sinusta`,
  ifTargetIsNotMoving: () => "Jos kohde ei liiku",
  ifTargetIsKnockedDown: () => "Jos kohde on kaatunut",
  ifTargetIsMoving: () => "Jos kohde liikkuu",
  ifTargetIsAFoe: () => "Jos kohde on vihollinen",
  ifTargetIsMovingFasterThanNormal: () => "Jos kohde liikkuu tavallista nopeammin",
  ifAnyFoeIsKnockedDownIf: (p) =>
    p.knockedDown === true
      ? `Jos jokin vihollinen ${p.where} on kaatunut`
      : `Jos jokin vihollinen on ${p.where}`,
  ifYouHitOrMoreFoes: (p) => `Jos osut vähintään ${p.atLeast} viholliseen`,
  ifNumberOrMore: (p) => `Jos ${partitivePlural(p.countAll)} on vähintään ${p.atLeast}`,
  ifAreNoMoreThan: (p) =>
    `Jos ${partitivePlural(p.countAll)} on enintään yhtä monta kuin ${partitivePlural(p.countAll2)}`,
  ifTargetHas2: (p) => `Jos kohteeseen vaikuttaa ${p.statusName}`,
  ifTargetDoesNotHave: (p) => `Jos kohteeseen ei vaikuta ${p.statusName}`,
  ifYouHaveMoreEnergyThanTarget: () => "Jos sinulla on enemmän energiaa kuin kohteella",
  ifYouHaveLessThanEnergy: (p) => `Jos sinulla on vähemmän kuin ${p.amount} energiaa`,
  ifYouAreOvercast: () => "Jos olet ylikuormittunut",
  ifYouWield: (p) => `Jos käytät ${WIELDED_WEAPON[p.weapon]}`,
  ifYouHoldAShield: () => "Jos pitelet kilpeä",
  ifYouAreHoldingAnItem: () => "Jos pitelet esinettä",
  ifTargetHasLessHealthThanYou: () => "Jos kohteella on vähemmän terveyttä kuin sinulla",
  ifTargetHasMoreHealthThanYou: () => "Jos kohteella on enemmän terveyttä kuin sinulla",
  ifTargetIsAttacking: () => "Jos kohde hyökkää",
  ifTargetIsNotAttacking: () => "Jos kohde ei hyökkää",
  ifTargetIsCastingASpellOr2: () => "Jos kohde loitsii loitsua tai hyökkää",
  ifTargetIsASummonedCreature: () => "Jos kohde on kutsuttu olento",
  ifNoSpiritIsWithinOfYou: (p) =>
    `Jos ${AREA_TEXT.has(p.radius) ? `${AREA_TEXT.get(p.radius) ?? ""}si` : `${p.radius2} säteellä sinusta`} ei ole henkeä`,
  ifASpiritIsWithinOfYou: (p) =>
    `Jos ${AREA_TEXT.has(p.radius) ? `${AREA_TEXT.get(p.radius) ?? ""}si` : `${p.radius2} säteellä sinusta`} on henki`,
  ifYouControlOrFewerS: (p) =>
    `Jos hallitset enintään ${p.count} ${partitive(p.creature === "spirit" ? "henki" : p.creature === "minion" ? "kätyri" : spaced(p.creature))}`,
  ifASpiritOrACorpseIs: (p) =>
    `Jos ${AREA_TEXT.has(p.radius) ? `${AREA_TEXT.get(p.radius) ?? ""}si` : `${p.radius2} säteellä sinusta`} on henki tai ruumis`,
  ifAnAllyIsDeadWithin: (p) => `Jos liittolainen on kuollut ${within(p.radius, p.radius2)}`,
  ifTargetIsNearACorpseOr: () => "Jos kohde on ruumiin lähellä tai sen lemmikki on kuollut",
  ifTargetIsWithinOfACorpse: (p) =>
    `Jos kohde on ${p.radius} säteellä ruumiista tai sen lemmikki on kuollut`,
  composedType: (p) => (p.type === undefined ? "" : typeWord(p.type)),
  healthForEachAllyMax: (p) =>
    `, +${p.amount} terveyttä jokaista liittolaista kohden ${p.area} (enintään ${p.max})`,
  allPartyMembers: () => "Kaikki ryhmän jäsenet",
  allItsPartyMembers: () => "Kaikki sen ryhmän jäsenet",
  allAlliedMinions: () => "Kaikki liittolaisten kätyrit",
  yourOtherMinions: () => "Muut kätyrisi",
  within2: (p) => `${p.Who} ${p.area ?? `${p.radius} säteellä`}`,
  adjacent: (p) => placed("Viereiset", "vieressä", p.who),
  nearby: (p) => placed("Lähellä olevat", "lähellä", p.who),
  within3: (p) => (p.area === undefined ? `${p.Who} ${p.radius} säteellä` : `${p.Who} ${p.area}`),
  loseThatSame: (p) => `menettävät saman ${genitive(CATEGORY[p.category])}`,
  loseAllAll: (p) => `menettävät kaikki ${categoryNoun("all", p.category)}`,
  onThem: () => "niissä",
  loseOneForEachOnThem: (p) =>
    `menettävät yhden ${genitive(CATEGORY[p.category])} per ${p.countEach}`,
  lose: (p) => `menettävät ${countedObject(p.count, p.count2, p.category)}`,
  enchantmentAnA: (p) => (p.onlyBearing === undefined ? "" : CATEGORY[p.onlyBearing]),
  with4: (p) => (p.onlyBearing === undefined ? "" : ` (joilla on ${CATEGORY[p.onlyBearing]})`),
  usingSkills: (p) =>
    p.onlyUsing === undefined ? "" : ` (jotka käyttävät ${TYPE_STEM[p.onlyUsing]}taitoja)`,
  dead: (p) => (p.dead === true ? `Kuolleet ${lowerFirst(p.living)}` : p.living),
  targetAndCasterAroundYouCasterAround: (p) => {
    const reached = p.includesCentre === true ? `Kohde ja ${lowerFirst(p.reached)}` : p.reached;
    const aroundYou = reached.replace(
      /(?<!\p{L})(vieressä|lähellä|alueella|kuuloetäisyydellä)(?!\p{L})/u,
      "$1si",
    );
    const around =
      p.around === "caster"
        ? aroundYou === reached
          ? `${reached} ympärilläsi`
          : aroundYou
        : reached;
    return `${around}${p.alsoAround === "caster" ? " sekä kohteen että sinun ympärilläsi" : ""}${p.bearing}${p.using}${p.onlyIf}`;
  },
  upTo3: (p) => `Enintään ${p.maxTargets} ${partitive(lowerFirst(p.who))}`,
  inItsRange: () => "sen kantamalla",
  inTheArea: () => "alueella",
  foes: () => "viholliset",
  allEveryoneYouAndAlliesAllies: (p) =>
    p.affects === "all" ? "kaikki" : p.includesCaster ? "sinä ja liittolaiset" : "liittolaiset",
  enemiesFoesAllEveryoneYouAndAllies: (p) => `${p.value} ${within(p.radius, p.radius2)}`,
  whenSprung: () => "lauetessa",
  after: (p) => `${seconds(p.delaySeconds)} kuluttua`,
  everyFor: (p) => `${seconds(p.everySeconds)} välein ${seconds(p.count)} ajan`,
  whenItEnds: (p) => `Kun se päättyy, ${p.whom}: `,
  springsByItselfAsItsTimeRuns: () => "Laukeaa itsestään, kun sen aika loppuu",
  composedWhoText: (p) => `${capitalize(p.who)}: ${lowerFirst(p.text)}`,
  composedEndingText: (p) => `${p.ending}${lowerFirst(p.text)}`,
  composedConditionText: (p) => `${p.condition}: ${lowerFirst(p.text)}`,
  itsAttacksDealDamage: (p) => `Sen hyökkäykset tekevät ${p.magnitude} vahinkoa`,
  thisSpiritLosesHealth: (p) => `tämä henki menettää ${p.magnitude} terveyttä`,
  composedCondition: (p) => `${lowerFirst(p.condition)}: `,
  itsAttacks: (p) => `Sen hyökkäykset: ${p.when}${p.what}`,
  health3: (p) => `${p.health} terveyttä`,
  health4: (p) => `${p.health} terveyttä (${p.health2})`,
  level: (p) => `taso ${p.marked}, `,
  lastsSeconds: (p) => `, kestää ${p.durationSeconds} sekuntia`,
  composedCountNameLevelTextHealthTextLasts: (p) =>
    `${p.count} × ${p.name} (${p.levelText}${p.healthText}${p.lasts})`,
  itsAttacksDealDamage2: (p) => `Sen hyökkäykset tekevät ${p.value} vahinkoa`,
  onlyOneAtATimeANew: () => "Vain yksi kerrallaan: uusi tappaa vanhan",
  leavesCorpseCorpsesWhenItDies: (p) =>
    p.current === 1
      ? `Jättää kuollessaan ${p.corpses} ruumiin`
      : `Jättää kuollessaan ${p.corpses} ruumista`,
  whenItDiesStandsUpInIts: (p) => `Kun se kuolee, sen paikalle nousee: ${p.text}`,
  listSemicolon: () => "; ",
  inItsRange2: (p) => AREA_TEXT.get(p.radius) ?? "sen kantamalla",
  composedAffectsWhere: (p) => `${lowerFirst(AURA_WHO[p.affects])} ${p.where}`,
  whenItDiesUnderHealthBeginFor: (p) =>
    `Kun se kuolee, ${p.who}, joilla on alle ${p.below} terveyttä, saavat vaikutuksen ${p.statusName} ${p.duration} sekunnin ajaksi`,
  whenItDiesDeadPartyMembersAre: (p) =>
    `Kun se kuolee, kuolleet ryhmän jäsenet ${p.where} heräävät henkiin ${p.health} % terveydellä ja ilman energiaa`,
  damageTakeDamageAreHealedForHealth: (p) =>
    p.effect === "damage" ? `ottavat ${p.amount} vahinkoa` : `saavat ${p.amount} terveyttä`,
  max: (p) => ` (enintään ${p.max})`,
  whenItDiesPerSecondItLived: (p) =>
    `Kun se kuolee, ${p.who} ${p.what} jokaista sen elämää sekuntia kohden${p.max}`,
  everySecondsHealsTheMostHurtNon: (p) =>
    `${p.everySeconds} sekunnin välein: parantaa ${p.heal} terveyttä eniten haavoittunutta liittolaista ${p.where}, joka ei ole henki`,
  whenANonSpiritDiesInIts: () => "Kun jokin muu kuin henki kuolee sen kantamalla",
  nearby2: (p) => AREA_TEXT.get(p.radius) ?? "lähellä",
  itsConditionsSpreadToEachNonSpirit: (p) =>
    `${p.when}, sen vaivat leviävät jokaiseen ${p.where} olevaan olentoon, joka ei ole henki ja jolla on vaiva`,
  eachOfItsTypeInItsRange: (p) =>
    `${p.when}, jokainen sen kantamalla oleva samanlainen, jolla on alle ${p.below} terveyttä, ottaa ${p.damage} vahinkoa`,
  holdingAnItem: (p) => (p.onlyWhileHoldingItem ? " (jotka pitelevät esinettä)" : ""),
  composedWhoWhereHoldingStatus: (p) => `${p.who} ${p.where}${p.holding}: ${p.status}`,
  perFoeHit: (p) => (p.perTarget === undefined ? "" : " per osuttu vihollinen"),
  forEachMeleeAttackSkillOnYour: (p) =>
    ` jokaista taitopalkkisi lähitaisteluhyökkäystaitoa kohden (enintään ${p.max})`,
  withinEarshot: (p) => p.area,
  forEverySummonedCreatureYouControlMaximum: (p) =>
    ` jokaista hallitsemaasi kutsuttua olentoa kohden ${p.where} (enintään ${p.max} energiaa)`,
  composedZeroAloneEachText: (p) => (p.zero ? `${p.alone} ${p.each}` : `${p.text}, +${p.each}`),
  maximum: (p) => ` (enintään ${p.max})`,
  forEach: (p) => `per ${p.countEach}${p.max}`,
  pointOfEnergyGained: () => "saatu energiapiste",
  pointOfEnergyRestrictedByOvercast: () => "ylikuormituksen lukitsema energiapiste",
  skillDisabledInThisWay: () => "näin poiskytketty taito",
  orCasterOnYou: (p) =>
    `${categoryIds(p.categories)} ${p.on === "caster" ? "sinussa" : p.onTarget}`,
  ofYourRecharging: (p) =>
    `latautuva ${compound(nominative(p.rechargingSkillsNoun), (noun) => `${noun}si`)}`,
  pointOfEnergyCasterYouHaveThey: (p) =>
    p.on === "caster" ? "energiapisteesi" : "sen energiapiste",
  orRemoved: (p) => `poistettu ${categoryIds(p.categories)}`,
  orLost: (p) => `menetetty ${owned(p.name, categoryIds(p.categories))}`,
  enchantmentYouAreMaintaining: () => "ylläpitämäsi lumous",
  secondItWasInEffect: () => "sekunti, jonka se oli voimassa",
  foeKnockedDown: () => "kaadettu vihollinen",
  youHaveEquipped: (p) => `varustamasi ${spaced(p.type)}`,
  adrenalineSkillTheyHave: () => "sen adrenaliinitaito",
  foeHit: () => "osuttu vihollinen",
  within4: (p) => `${p.perCountNoun} ${within(p.radius, p.radius2)}`,
  attacksSkillsS: (p) =>
    p.weapon !== undefined
      ? weaponAttacks(p.weapon)
      : p.type === undefined
        ? "taidot"
        : pluralNoun(spaced(p.type)),
  casterYourTargetS: (p) => (p.on === "caster" ? "omat" : "kohteen"),
  s3: (p) => pluralNoun(p.perCountNoun),
  pointOfOvercast: () => "ylikuormituspiste",
  skillDisabled: () => "poiskytketty taito",
  rechargingSkill: () => "latautuva taito",
  pointOfEnergy: () => "energiapiste",
  removedOr: (p) => `poistettu ${categoryIds(p.categories)}`,
  removedOr2: (p) => `poistettu ${owned(p.name, categoryIds(p.categories))}`,
  maintainedEnchantment: () => "ylläpidetty lumous",
  secondHeld: () => "pidetty sekunti",
  adrenalineSkill: () => "adrenaliinitaito",
  deadAlly: () => "kuollut liittolainen",
  knockedDownFoeFoe: (p) => (p.knockedDown === true ? "kaatunut vihollinen" : "vihollinen"),
  ally: () => "liittolainen",
  neverAbove: (p) => `, ei koskaan yli ${p.upTo}`,
  forEachRemoved: (p) =>
    p.toTarget === true || p.perRemoved === undefined
      ? ""
      : ` per poistettu ${CATEGORY[p.perRemoved]}`,
  perPointLost: (p) => (p.perEnergyLost === undefined ? "" : " per menetetty piste"),
  armorPenetration: (p) => ` (läpäisee ${p.armorPenetration} % panssarista)`,
  dealsDamage2: (p) =>
    `Tekee ${damageAmount(p.magnitude, p.type)}${p.perPointLost}${p.penetration}`,
  deals: () => "Tekee",
  damage2: (p) => ` ${damageNoun(p.type)}`,
  composedCountedConditionAmount: (p) => `${p.counted}; ${lowerFirst(p.condition)}: +${p.amount}`,
  gainHealthEqualToThisSpellS: () =>
    "Saat terveyttä tämän loitsun Jumalallisen suosion bonuksen verran",
  healsIfRelievedOf: (p) => `Parantaa ${p.amount} terveyttä, jos vaikutus ${p.name} poistuu`,
  healsForOfYourCurrentHealthMaximum: (p) =>
    `Parantaa ${p.magnitude} nykyisestä terveydestäsi (enintään ${p.max} terveyttä)`,
  youGainHealth: (p) => `Saat ${p.amount} terveyttä`,
  yourPetGainsHealth: (p) => `Lemmikkisi saa ${p.amount} terveyttä`,
  ownerHealsItsOwnerForHealsFor: (p) =>
    p.recipient === "owner"
      ? `Parantaa omistajaansa ${p.amount} terveyttä`
      : `Parantaa ${p.amount} terveyttä`,
  healsForEachRemovedHealsForEach: (p) =>
    p.perRemoved !== undefined
      ? `Parantaa ${p.amount} terveyttä per poistettu ${CATEGORY[p.perRemoved]}`
      : p.perDestroyedSpirit === true
        ? `Parantaa ${p.amount} terveyttä per tuhottu henki`
        : p.perEnergyLost === true
          ? `${p.recipient === "caster" ? "Saat" : "Parantaa"} ${p.amount} terveyttä per menetetty energiapiste`
          : p.perUsedSkillEnergy === true
            ? `Parantaa terveyttä ${p.magnitude} loitsun energiakustannuksen verran`
            : p.value,
  casterYouGainHeals: (p) => (p.recipient === "caster" ? "Saat" : "Parantaa"),
  health5: () => " terveyttä",
  casterOnTargetFoeOnThem: (p) => (p.recipient === "caster" ? "kohdevihollisessa" : "niissä"),
  underHealth: (p) => `, kun terveyttä on alle ${p.onlyBelowHealthFraction} %`,
  gainOfTheSkillSBaseEnergy: (p) => `Saat ${p.magnitude} taidon perusenergiakustannuksesta`,
  targetGainsOwnerYouGainGain: (p) => (p.toTarget === true ? "Kohde saa" : "Saat"),
  energy5: (p) =>
    `${p.gains} ${p.magnitude} energiaa${p.perPointLost}${p.perFoeHit}${p.perOwnCreature}${p.perRemoved}`,
  energy6: () => " energiaa",
  gain2: () => "Saat",
  onTargetFoe: () => "kohdevihollisessa",
  strikeStrikesOfAdrenalineAdrenaline: (p) =>
    p.units
      ? `${p.magnitude} ${p.current === 1 ? "adrenaliini-iskun" : "adrenaliini-iskua"}`
      : `${p.magnitude} adrenaliinia`,
  youGain2: () => "Saat",
  targetTargetGainsGain: (p) => (p.recipient === "target" ? "Kohde saa" : "Saat"),
  strikesOfAdrenaline: () => " adrenaliini-iskua",
  targetRegainsAllEnergy: () => "Kohde saa takaisin kaiken energiansa",
  casterYouLoseTargetLoses: (p) => (p.on === "caster" ? "Menetät" : "Kohde menettää"),
  energy7: (p) => `${p.who} ${p.magnitude} energiaa`,
  stealsUpToEnergy: (p) => `Varastaa enintään ${p.magnitude} energiaa`,
  stealsUpToHealth: (p) => `Varastaa enintään ${p.magnitude} terveyttä`,
  youStealHealth: (p) => `Varastat ${p.magnitude} terveyttä`,
  youSacrificeOfYourMaximumHealth: (p) => `Uhraat ${p.percentOfMax} % enimmäisterveydestäsi`,
  targetFoeLosesHealth: (p) => `Kohdevihollinen menettää ${p.magnitude} terveyttä`,
  targetFoeLoses: () => "Kohdevihollinen menettää",
  youLoseHealth: (p) => `Menetät ${p.magnitude} terveyttä`,
  forEachEnchantmentRemoved: (p) => `${p.lose} per poistettu ${owned(p.whose, "lumous")}`,
  loseAllButHealth: (p) => `Menetät kaiken terveytesi paitsi ${p.magnitude}`,
  transferOfYourConditionsToFoes: (p) => `Siirtää ${p.magnitude} vaivoistasi: ${p.foesWithin}`,
  max2: (p) => (p.maxSeconds === undefined ? "" : ` (enintään ${seconds(p.maxSeconds)})`),
  withTheTimeEachHasLeft: () => "kunkin jäljellä olevalla ajalla",
  withMoreTime: (p) => `${p.extend} % pidemmällä ajalla${p.max}`,
  foesGetTheTargetSConditionsWith: (p) => `${p.foesWithin} saavat kohteen vaivat, ${p.value}`,
  loseYourHealthHealForOfIt: (p) =>
    `Menetät ${shareOfYourHealth(p.fractionOfCurrent)}; parannut ${p.magnitude} % siitä`,
  whoeverOfYouAndTargetFoeHas: () =>
    "Se, kummalla sinusta ja kohdeviholliselta on enemmän terveyttä, menettää puolet erotuksesta; toinen saa saman verran",
  stacksOnceForEachOnThem: (p) => `. Kasautuu kerran per ${p.countEach}`,
  stacksOnceForEachOnThem2: (p) => p.status + p.value,
  forWord3: (p) => `${p.durationSeconds} ajan: ${p.what}`,
  forEachHexRemoved: (p) => ` per poistettu ${owned(p.name, "kirous")})`,
  stackingOnceForEachOnThem: (p) => `, kasautuu kerran per ${p.countEach}`,
  appliesCasterToYouForUntilIt: (p) =>
    `Asettaa ${p.on === "caster" ? "itsellesi " : ""}vaikutuksen ${p.statusName} ` +
    (p.ends ? `${p.statusDuration} ajaksi ` : "sen päättymiseen asti ") +
    `(${p.status}` +
    p.value +
    p.value2,
  composedStatusNameDurationSeconds: (p) => `${p.statusName} (${p.durationSeconds})`,
  appliesOneOfAtRandom: (p) => `Asettaa satunnaisesti yhden näistä: ${p.choices}`,
  maintainedCasterOnYouEnergyRegenerationWhile: (p) =>
    `Ylläpidetty${p.on === "caster" ? " sinussa" : ""}: −1 energian palautuminen niin kauan kuin se kestää. ` +
    `${capitalize(p.what)}.`,
  losesThatSame: (p) => `Menettää saman ${genitive(CATEGORY[p.category])}`,
  casterLoseRemoves: (p) => (p.from === "caster" ? "Menetät vaikutuksen" : "Poistaa vaikutuksen"),
  oneForEachRemovedMax: (p) =>
    `${p.verb.replace(/ vaikutuksen$/, "")} yhden ${genitive(CATEGORY[p.category])} per poistettu ${CATEGORY[p.category2]} (enintään ${p.max})`,
  oneForEachOnTarget: (p) =>
    `${p.verb.replace(/ vaikutuksen$/, "")} yhden ${genitive(CATEGORY[p.category])} per ${p.countEach}`,
  lose2: (p) => `Menetät ${objectOf(p.count, p.count2, owned(p.whose, CATEGORY[p.category]))}`,
  endsTheTargetSStance: () => "Päättää kohteen asennon",
  forEachSpiritWithinOfIt: (p) =>
    ` per henki ${AREA_AROUND_TARGET.get(p.near) ?? `${p.near2} säteellä kohteesta`}`,
  numberUpTo: (p) => (typeof p.count === "number" && p.count > 1 ? "enintään " : ""),
  and4: (p) =>
    p.orCategory === undefined
      ? ""
      : ` ja ${p.count === 1 ? genitive(CATEGORY[p.orCategory]) : p.count === "all" ? pluralNoun(CATEGORY[p.orCategory]) : partitive(CATEGORY[p.orCategory])}`,
  removes: (p) =>
    `Poistaa ${p.upTo}${objectOf(p.count, p.count2, owned(p.whose, CATEGORY[p.category]))}${p.and}${p.perSpirit}`,
  interruptsTheTargetSSpellIfThey: () => "Keskeyttää kohteen loitsun, jos se loitsii",
  interruptsTheTargetSSpellOrChant: () => "Keskeyttää kohteen loitsun tai laulun, jos se loitsii",
  skillInterruptsTheTargetSSkillIf: (p) =>
    p.only === "skill"
      ? "Keskeyttää kohteen taidon, jos se käyttää taitoa"
      : "Keskeyttää kohteen toiminnon: taidon tai hyökkäyksen",
  youAreKnockedDownFor: (p) => `Kaadut maahan ${seconds(p.durationSeconds)} ajaksi`,
  knocksDownFor: (p) => `Kaataa maahan ${seconds(p.durationSeconds)} ajaksi`,
  shadowStepsToTheTarget: () => "Siirtyy varjoaskeleella kohteen luo",
  youAndTheTargetShadowStepTo: () => "Sinä ja kohde vaihdatte paikkaa varjoaskeleella",
  corpseTeleportsYouToThatCorpseShadow: (p) =>
    p.to === "corpse"
      ? "Teleporttaa sinut tuon ruumiin luo"
      : "Siirryt varjoaskeleella läheiseen paikkaan suoraan poispäin kohteestasi",
  health6: (p) => `${p.percent} % terveyttä`,
  upToYourCurrentHealthYourHealth: (p) =>
    p.casterLosesFractionOfCurrent === 0
      ? "enintään nykyisen terveytesi verran"
      : `terveytesi verran sen jälkeen, kun olet menettänyt ${shareOfYourHealth(p.casterLosesFractionOfCurrent)}`,
  perPartyMemberWithin: (p) => ` per ryhmän jäsen ${within(p.radius, p.radius2)}`,
  casterAndTeleportsTheTargetToYou: (p) =>
    p.at === "caster" ? ", ja teleporttaa kohteen luoksesi" : "",
  returnsTheTargetToLifeWithAnd: (p) =>
    `Herättää kohteen henkiin: ${p.healthText} ja ${p.energy} % energiaa${p.per}${p.teleport}`,
  returnsEveryDeadAlliedPetToLife: (p) =>
    `Herättää henkiin jokaisen kuolleen liittolaislemmikin ${p.where}: ${p.health} % terveyttä`,
  youLoseAllYourRemainingEnergy: () => "Menetät kaiken jäljellä olevan energiasi",
  youGainFor: (p) =>
    `Saat vaikutuksen ${p.statusName} ${seconds(p.durationSeconds)} ajaksi (${p.status})`,
  yourPetGainsFor: (p) =>
    `Lemmikkisi saa vaikutuksen ${p.statusName} ${p.duration} ajaksi (${p.status})`,
  yourPetMovesToYourTargetAnd: () => "Lemmikkisi siirtyy kohteesi luo ja hyökkää sen kimppuun",
  teleportsTargetToYou: () => "Teleporttaa kohteen luoksesi",
  destroysTargetAlliedSpirit: () => "Tuhoaa kohteena olevan liittolaisen hengen",
  destroysTargetMinion: () => "Tuhoaa kohteena olevan kätyrin",
  nearestSpiritLosesHealthTargetAllyIs: (p) =>
    `Lähin henki menettää ${p.magnitude} terveyttä; kohdeliittolainen saa ${p.healPerPoint} terveyttä jokaista pistettä kohden`,
  nearestSpiritLosesAllEnergyYouGain: (p) =>
    `Lähin henki menettää kaiken energiansa; saat ${p.magnitude} % siitä`,
  itsOwnerGainsHealthEqualToThe: () => "Sen omistaja saa terveyttä tehdyn vahingon verran",
  destroysEveryAlliedSpiritWithin: (p) =>
    `Tuhoaa jokaisen liittolaisen hengen ${within(p.radius, p.radius2)}`,
  thisSkillRecharges: () => "Tämä taito latautuu",
  secondsFaster: () => " sekuntia nopeammin",
  thisSkillRechargesInstantly: () => "Tämä taito latautuu välittömästi",
  thisSkillRechargesFaster: (p) => `Tämä taito latautuu ${p.fraction} % nopeammin`,
  usedSkillThatSkillRechargesInstantlyThis: (p) =>
    p.of === "used-skill" ? "Tuo taito latautuu välittömästi" : "Tämä taito latautuu välittömästi",
  loseAllAdrenaline: () => "Menetät kaiken adrenaliinin",
  rechargesAllYourOtherSkills: () => "Lataa kaikki muut taitosi",
  rechargesAllYourStances: () => "Lataa kaikki asentosi",
  rechargesAllYourOtherSkills2: (p) =>
    `Lataa kaikki muut ${OTHER_SKILLS[p.which] ?? `${spaced(p.which)}taitosi`}`,
  rechargesAllYour: (p) => `Lataa kaikki ${yours(p.rechargedKind)}`,
  allOfYourSpiritsDie: () => "Kaikki henkesi kuolevat",
  summonsPlusOnePerCorpseExploited: (p) =>
    `Kutsuu: ${p.text}` +
    (p.perExploitedCorpse === true
      ? ", sekä yhden lisää jokaista hyödynnettyä ruumista kohden"
      : ""),
  setsATrap: () => "Asettaa ansan",
  pulseTargetCreatesASymbolMarksThe: (p) =>
    p.kind === "pulse"
      ? p.anchor === "target"
        ? "Luo symbolin"
        : "Merkitsee maan"
      : p.anchor === "corpse"
        ? "Luo kaivon"
        : "Luo suojamerkin",
  forSeconds: (p) => `${p.what} ${p.where} ${p.magnitude} sekunnin ajaksi`,
  seconds3: (p) => `${p.magnitude} sekunnin ajan`,
  forEachSignetYouHaveEquipped: (p) =>
    p.perOwnSignet === true ? " jokaista varustamaasi sinettiä kohden" : "",
  allOfTheTargetSSkillsAre: (p) => `Kaikki kohteen taidot ovat poissa käytöstä ${p.time}`,
  theTargetSEliteSkillIsDisabled: (p) => `Kohteen eliittitaito on poissa käytöstä ${p.time}`,
  oneOfTheTargetSSpellsAt: (p) =>
    `Yksi kohteen loitsuista, satunnaisesti valittu, on poissa käytöstä ${p.time}`,
  allOfTheTargetSAttackSkills: (p) =>
    `Kaikki kohteen hyökkäystaidot ovat poissa käytöstä ${p.time}`,
  theInterruptedSkillIsDisabledFor: (p) =>
    `Keskeytetty taito on poissa käytöstä ${p.time}${p.perSignet}`,
  centreInterruptedHoldingThatSkillHaveIt: (p) =>
    p.which === "centre-interrupted"
      ? `(joilla on tuo taito): se on poissa käytöstä ${p.time}`
      : `Tuo taito ja kaikki saman ominaisuuden taidot ovat poissa käytöstä ${p.time}`,
  thisSkillBecomesTheOneYouRemoved: (p) =>
    `Tämä taito muuttuu poistamaksesi taidoksi ${p.seconds} sekunnin ajaksi`,
  thisSkillBecomesThatRandomSpellSpell: (p) =>
    `Tämä taito muuttuu ${p.which === "random-spell" ? "tuoksi loitsuksi" : "tuoksi taidoksi"} yhtä pitkäksi ajaksi`,
  thisSkillBecomesItsTargetSNon: (p) =>
    `Tämä taito muuttuu kohteen eliittitaidoksi, joka ei ole muoto, ${p.magnitude} sekunnin ajaksi`,
  takeControlOfTargetEnemySpirit: () => "Otat hallintaasi kohteena olevan vihollisen hengen",
  becomeYourMinionsWhileYouBear: (p) =>
    `Muuttuvat kätyreiksesi niin kauan kuin sinuun vaikuttaa ${p.name}`,
  targetMinionWithAMasterBecomesMasterless: (p) =>
    `Kohteena oleva kätyri, jolla on isäntä, jää isännättömäksi; isännätön kätyri siirtyy sinulle ja saa ${p.magnitude} terveyttä`,
  leadCountsAsALeadAttackCounts: (p) =>
    p.role === "lead" ? "Lasketaan avaushyökkäykseksi" : "Lasketaan sivukäsihyökkäykseksi",
  targetSuffersOvercast: (p) => `Kohde kärsii ${p.magnitude} ylikuormitusta`,
  thisSkillThisSkillThatSkill: (p) => (p.of === "this-skill" ? "Tämä taito" : "Tuo taito"),
  forEachRemoved2: (p) =>
    p.perRemoved === undefined ? "" : ` per poistettu ${CATEGORY[p.perRemoved]}`,
  takesSecondsLongerToRecharge: (p) =>
    `${p.which} latautuu ${p.magnitude} sekuntia hitaammin${p.each}`,
  that: (p) => ` ${p.onlyIf}`,
  ifItStrikesAFoe: (p) => `Jos se osuu viholliseen${p.whom}: ${lowerFirst(p.text)}`,
  from: (p) => `${p.text}, lähteenä ${p.from}`,
  takeDamageForEachPointOfEnergy: (p) =>
    `ottavat ${damageAmount(p.amount, p.type)}` +
    (p.perEnergyLost === undefined ? "" : " per menetetty energiapiste"),
  areInterruptedAreInterruptedIfCasting: (p) =>
    p.only === undefined ? "keskeytyvät" : "keskeytyvät, jos ne loitsivat",
  areKnockedDownForS: (p) => `kaatuvat maahan ${p.durationSeconds} s ajaksi`,
  foesFoeCreaturesGain: (p) =>
    p.hits === "foes" || p.hits === "foe-creatures"
      ? p.suffered
      : `saavat vaikutuksen ${p.sufferedWhat}`,
  gainHealthEqualToThisSpellS2: () =>
    "saavat terveyttä tämän loitsun Jumalallisen suosion bonuksen verran",
  gain3: (p) => `saavat ${healthOf(p.text)}`,
  gainHealth: (p) => `saavat ${p.amount} terveyttä`,
  loseHealth: (p) => `menettävät ${p.amount} terveyttä`,
  youFromEach: (p) => `${lowerFirst(p.text).replace(/^varastaa /, "varastat ")} jokaiselta`,
  transferAllTheirConditionsToYou: () => "siirrät kaikki niiden vaivat itseesi",
  resurrect: (p) =>
    p.kind === "resurrect"
      ? lowerFirst(p.text).replace(/^herättää kohteen henkiin/, "heräävät henkiin")
      : lowerFirst(p.text),
  and5: (p) => (p.length === 0 ? (p.last ?? "") : `${p.parts} ja ${p.last2}`),
  perAlliedMinionsOwnMinionsMinionOne: (p) =>
    `; ${lowerFirst(p.text)} ${p.hits === "allied-minions" || p.hits === "own-minions" ? "per kätyri" : "kutakin kohden"}`,
  per: (p) => ` per ${perNoun(p.perCountNoun)}`,
  damage3: (p) => `${damageAmount(p.amount, p.type)}${p.each}`,
  healHealsEnergy: (p) =>
    p.kind === "heal"
      ? `parantaa ${p.amount} terveyttä${p.each}`
      : `+${p.amount} energiaa${p.each}`,
  drainsEnergy: (p) => `imee ${p.magnitude} energiaa`,
  stealsEnergy: (p) => `varastaa ${p.magnitude} energiaa`,
  stealsHealth: (p) => `varastaa ${p.magnitude} terveyttä`,
  resurrectsEnergy: (p) => `herättää henkiin, ${p.energy} % energiaa`,
  resurrectsHealth: (p) => `herättää henkiin, ${p.health} % terveyttä`,
  resurrectsPetsHealth: (p) => `herättää lemmikit henkiin, ${p.health} % terveyttä`,
  healsOfYourHealth: (p) =>
    `parantaa ${p.percent} % määrästä ${shareOfYourHealth(p.fractionOfCurrent)}`,
  balancesHealthWithTargetFoe: () => "tasaa terveyden kohdevihollisen kanssa",
  allUpTo: (p) => (p.current === p.Infinity ? "kaikki" : `enintään ${p.moving}`),
  andFoesWithinOfIt: (p) =>
    ` ja viholliset ${AREA_AROUND_TARGET.get(p.copyToFoesWithin) ?? `${p.copyToFoesWithin2} säteellä kohteesta`}`,
  withOfTheirRemainingDurations: (p) =>
    ` (${p.durationMultiplier} % niiden jäljellä olevasta kestosta)`,
  movesConditionsFromFoesWithinOfIt: (p) =>
    `Siirtää ${p.count} vaivaa${p.lasting} vihollisilta ${AREA_AROUND_TARGET.get(p.foesWithin) ?? `${p.foesWithin2} säteellä kohteesta`} kohteeseen`,
  casterMovesOfYourConditionsToThe: (p) =>
    p.from === "caster"
      ? `Siirtää ${p.count === "kaikki" ? "kaikki vaivasi" : `${p.count} vaivoistasi`}${p.lasting} kohteeseen${p.copies}`
      : `Siirtää ${p.count} kohteen vaivoista${p.lasting} sinuun`,
  youAreHealedForForEach: (p) => `${p.moves}; saat ${p.magnitude} terveyttä jokaista kohden`,
  areDisabledForSeconds: (p) => `ovat poissa käytöstä ${p.seconds} sekunnin ajan`,
  allOfYourSkills: (p) => `Kaikki taitosi ${p.time}`,
  allOfYourOtherSkills: (p) => `Kaikki muut taitosi ${p.time}`,
  allOfYourOtherNonAttackSkills: (p) => `Kaikki muut taitosi paitsi hyökkäystaidot ${p.time}`,
  allOfYourOtherAttackSkillsYour: (p) =>
    p.exceptWeapon === undefined
      ? `Kaikki muut hyökkäystaitosi ${p.time}`
      : `Muut kuin ${WEAPON_WORD[p.exceptWeapon]}hyökkäystaitosi ${p.time}`,
  allOfYourNonAttackSkills: (p) => `Kaikki taitosi paitsi hyökkäystaidot ${p.time}`,
  s4: (p) => pluralNoun(typeName(p.type)),
  yourAnd: (p) => `${capitalize(yours(p.types))} ${p.time}`,
  allOfYourSpells: (p) => `Kaikki loitsusi ${p.time}`,
  allOfYourOther: (p) => `Kaikki ${p.others ? "muut " : ""}${yours(p.name)} ${p.time}`,
  exceptAnd: (p) => (p.length === 0 ? "" : ` (paitsi ${p.except})`),
  allOfYourNonSkills: (p) =>
    `Kaikki taitosi paitsi ${owned(p.name, "taidot")}${p.exceptText} ${p.time}`,
  yourWholeParty: () => "Koko ryhmäsi",
  composedAffectsWhere2: (p) => `${AREA_WHO[p.affects]} ${p.where}`,
  radius: (p) => `säde ${p.radius}`,
  andAroundYou: (p) => {
    const where = p.where.replace(/\b(vieressä|lähellä|alueella|kuuloetäisyydellä)$/, "$1si");
    return `${TARGET_TEXT[p.target]} sekä ${lowerFirst(AREA_WHO[p.affects])} ${where === p.where ? `${p.where} ympärilläsi` : where}`;
  },
  range: (p) => `kantama ${p.range}`,
  upTo4: (p) => `enintään ${p.maxTargets} ${partitive(p.who)}`,
  withinOfIt: (p) => AREA_AROUND_TARGET.get(p.radius) ?? `${p.radius2} säteellä kohteesta`,
  and6: (p) => `${TARGET_TEXT[p.target]} sekä ${p.count} ${p.where}`,
  rangeRadius: (p) => `kantama ${p.range}, säde ${p.radius}`,
  free: () => "Ilmainen",
  adrenaline: (p) => `${p.amount} adrenaliinia`,
  composedAmount: (p) => ` (${p.amount})`,
  energy8: (p) => `${p.cost} energiaa${p.base}${p.overcast}`,
  overcast: (p) => `, ${p.overcast} ylikuormitusta`,
  instant: () => "Välitön",
  composedActivationBase: (p) => (p.activation === p.base ? p.base : `${p.activation} (${p.base})`),
  dealsNoDamage: () => "Ei tee vahinkoa",
  dealsOnlyDamageDamage: (p) =>
    p.weaponless
      ? `Tekee vain ${p.bonus} ${damageOf(p.damageType)}`
      : `+${p.bonus} ${damageOf(p.damageType)}`,
  damage4: (p) => `${p.condition}: +${p.more} vahinkoa`,
  damageOnThem: (p) => `+${p.amount} vahinkoa ${p.perCount}`,
  cannotBeBlocked2: () => "Ei voi torjua",
  cannotBeBlocked3: (p) => `${p.condition}: ei voi torjua`,
  chanceToMissWithOrLess: (p) =>
    `${p.chance} % mahdollisuus mennä ohi, kun ominaisuus ${p.name} on ${p.rank} tai alle`,
  resultsInACriticalHit: () => "On aina kriittinen osuma",
  resultsInACriticalHit2: (p) => `${p.condition}: on kriittinen osuma`,
  hitsUpToAdjacentFoesToo: (p) => `Osuu myös enintään ${p.cleaveTargets} viereiseen viholliseen`,
  hitsEveryAdjacentFoe: (p) => `${p.condition}: osuu jokaiseen viereiseen viholliseen`,
  armorPenetration2: (p) => `Läpäisee ${p.armorPenetration} % panssarista`,
  ifBlocked: (p) => `Jos torjutaan: ${lowerFirst(p.text)}`,
  onACriticalHit: (p) => `Kriittisellä osumalla: ${lowerFirst(p.text)}`,
  ifItFailsToHit: (p) => `Jos se ei osu: ${lowerFirst(p.text)}`,
  asItIsUsed: (p) => `Käytettäessä: ${lowerFirst(p.text)}`,
  allYourPreparationsAreRemoved: () => "Kaikki valmistelusi poistetaan",
  fliesAsFast: (p) => `Lentää ${p.multiplier}× nopeammin`,
  fliesAsFast2: (p) => `${p.condition}: lentää ${p.multiplier}× nopeammin`,
  only: (p) => `; ${lowerFirst(p.condition)}, vain 1`,
  eachDealingLessDamage: (p) => `, kukin ${p.value} % heikompi`,
  strikesTwice: () => "Iskee kahdesti",
  strikesTimes: (p) => `Iskee ${p.count} kertaa`,
  shootsArrowsAtOnce: (p) => `Ampuu ${p.count} nuolta kerralla${p.weaker}${p.fewer}`,
  whileActivating: (p) => `Aktivoinnin aikana: ${p.status}`,
  easilyInterrupted: () => "Keskeytyy helposti",
  failureChanceWithOrLess: (p) =>
    `${p.chance} % mahdollisuus epäonnistua, kun ominaisuus ${p.name} on ${p.rank} tai alle`,
  activatesFasterSlower: (p) =>
    `${p.condition}: aktivoituu ${p.value} % ${p.multiplier < 1 ? "nopeammin" : "hitaammin"}`,
  healthGainFromDivineFavorIsDoubled: () =>
    "Jumalallisesta suosiosta saatu terveys kaksinkertaistuu",
  projectilesEachCanBeDodged: (p) => `${p.shots} ammusta: jokaista voi väistää`,
  aProjectileAtEachFoeEachCan: (p) =>
    p.spread === true
      ? "Ammus jokaista vihollista kohti: jokaista voi väistää"
      : "Ammus: sitä voi väistää",
  halfTheNormalRange: () => "Puolet tavallisesta kantamasta",
  orSacrificesHealthIfNoneIsNear: (p) =>
    `, tai uhraa ${p.elseSacrificePercent} % terveydestä, jos lähellä ei ole yhtään`,
  targetExploitsTheCorpseNearestYourTarget: (p) =>
    (p.near === "target"
      ? "Hyödyntää kohdettasi lähimmän ruumiin"
      : p.all === true
        ? `Hyödyntää jokaisen tuoreen ruumiin ${within(p.radius, p.radius2)}`
        : p.pick === "random"
          ? "Hyödyntää satunnaisen ruumiin"
          : "Hyödyntää lähimmän ruumiin") + p.value,
  whileOnYourBarAHealthFights: (p) =>
    `Kun tämä on taitopalkissasi, rinnallasi taistelee ${p.name} (${p.companionHealth} terveyttä)`,
  disabledForAfterUse: (p) =>
    `Poissa käytöstä ${seconds(p.disabledAfterUseSeconds)} käytön jälkeen`,
  takeAllConditionsFromYourAlliesWith: () =>
    "Otat kaikki liittolaistesi vaivat itsellesi niiden jäljellä olevalla ajalla",
  hitOrMiss: (p) => `${p.text}, osui tai ei`,
  eliteFlash: (p) =>
    capitalize(
      `${p.elite ? "eliitti" : ""}${p.flash ? (p.elite ? "-pika" : "pika") : ""}${p.elite || p.flash ? lowerFirst(TYPE_TEXT[p.type]) : TYPE_TEXT[p.type]}`,
    ),
  moraleBoost: (p) =>
    p.rechargesOnMoraleBoost === true ? "Moraalinnousu" : seconds(p.rechargeSeconds),
  hexHexesS2: (p) => pluralNoun(spaced(p.kind)),
} satisfies DescribeWords as DescribeWords;
