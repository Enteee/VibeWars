import { EN_WORDS, type DescribeWords } from "@vibewars/game-core";

type Words = DescribeWords;
type Category = Parameters<Words["categoryNoun"]>[1];
type Weapon = Parameters<Words["whileWielding"]>[0]["weapon"];
type DamageKind = Parameters<Words["typeWord"]>[0];
type ChainKind = keyof Words["chainRoleText"];
type SkillKind = keyof Words["typeText"];

function capitalize(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

function lowerFirst(text: string): string {
  return `${text.charAt(0).toLowerCase()}${text.slice(1)}`;
}

function seconds(value: number): string {
  // Whole seconds read better than "2,0 s"; fractions keep one decimal.
  return Number.isInteger(value) ? `${String(value)} s` : `${value.toFixed(1).replace(".", ",")} s`;
}

/** Danish nouns of neuter gender ("et"), by their last compound part. */
const NEUTER =
  /(angreb|signet|råb|ekko|ritual|værn|sværd|spyd|våben|kæledyr|væsen|lig|point|sekund|træf|mål|projektil|symbol|slag)$/;

function isNeuter(noun: string): boolean {
  return NEUTER.test(noun.trim().split(" ").pop() ?? "");
}

/** "en forbandelse", "et signet". */
function an(noun: string): string {
  return `${isNeuter(noun) ? "et" : "en"} ${noun}`;
}

/** "én forbandelse", "ét signet". */
function oneOf(noun: string): string {
  return `${isNeuter(noun) ? "ét" : "én"} ${noun}`;
}

/** "hver tilstand på dig", "hvert energipoint, du har": the first noun decides. */
function eachOf(phrase: string): string {
  // A participle may come first: "hvert vundet energipoint".
  const [first = "", second = ""] = phrase
    .trim()
    .split(" ")
    .map((word) => word.replace(/[,.;:]$/, ""));
  return `${isNeuter(first) || (/(et|t)$/.test(first) && isNeuter(second)) ? "hvert" : "hver"} ${phrase}`;
}

/** "den samme forbandelse", "det samme signet". */
function theSame(noun: string): string {
  return `${isNeuter(noun) ? "det" : "den"} samme ${noun}`;
}

/** "den næste forbandelse", "det næste angreb". */
function theNext(noun: string): string {
  return `${isNeuter(noun) ? "det" : "den"} næste ${noun}`;
}

/**
 * "din næste besværgelse", "dit næste signet", "dine næste 3 besværgelser":
 * a counted run is plural, else the first noun decides.
 */
function yourNextOf(next: string): string {
  const first = next.trim().split(" ")[0] ?? "";
  if (/\d/.test(first)) {
    return `dine næste ${next}`;
  }
  return `${isNeuter(first) ? "dit" : "din"} næste ${next}`;
}

const CATEGORY: Record<Category, { readonly one: string; readonly many: string }> = {
  condition: { one: "tilstand", many: "tilstande" },
  hex: { one: "forbandelse", many: "forbandelser" },
  enchantment: { one: "fortryllelse", many: "fortryllelser" },
  stance: { one: "kampstilling", many: "kampstillinger" },
  preparation: { one: "forberedelse", many: "forberedelser" },
  glyph: { one: "glyf", many: "glyffer" },
  shout: { one: "råb", many: "råb" },
  chant: { one: "sang", many: "sange" },
  echo: { one: "ekko", many: "ekkoer" },
  "weapon-spell": { one: "våbenbesværgelse", many: "våbenbesværgelser" },
  item: { one: "genstand", many: "genstande" },
  form: { one: "skikkelse", many: "skikkelser" },
  "skill-effect": { one: "evneeffekt", many: "evneeffekter" },
  environment: { one: "miljøeffekt", many: "miljøeffekter" },
};

/** Category ids that reach a sentence raw, joined with this file's own "eller". */
function categoryIds(text: string): string {
  return text.replace(
    /\b(skill-effect|weapon-spell|condition|hex|enchantment|stance|preparation|glyph|shout|chant|echo|item|form|environment)\b/g,
    (id) => CATEGORY[id as Category].one,
  );
}

function categoryNoun(count: number | "all", category: Category): string {
  return count === 1 ? CATEGORY[category].one : CATEGORY[category].many;
}

function aCategory(category: Category): string {
  return an(CATEGORY[category].one);
}

const SKILL_NOUN: Readonly<Record<string, string>> = {
  attack: "angreb",
  spell: "besværgelse",
  enchantment: "fortryllelse",
  hex: "forbandelse",
  signet: "signet",
  shout: "råb",
  stance: "kampstilling",
  preparation: "forberedelse",
  glyph: "glyf",
  chant: "sang",
  echo: "ekko",
  "weapon-spell": "våbenbesværgelse",
  "nature-ritual": "naturritual",
  "binding-ritual": "bindingsritual",
  ward: "værn",
  well: "brønd",
  "item-spell": "genstandsbesværgelse",
  trap: "fælde",
  "pet-attack": "kæledyrsangreb",
  form: "skikkelse",
  skill: "evne",
  elite: "eliteevne",
};

/** A skill type id as its Danish noun; anything else passes, its hyphens spaced. */
function spaced(word: string): string {
  return SKILL_NOUN[word] ?? word.replaceAll("-", " ");
}

const PLURAL_ENDINGS: readonly (readonly [RegExp, string])[] = [
  [/(angreb|råb|værn|point|lig|kæledyr|træf|slag)$/, "$1"],
  [/else$/, "elser"],
  [/evne$/, "evner"],
  [/signet$/, "signetter"],
  [/ing$/, "inger"],
  [/glyf$/, "glyffer"],
  [/sang$/, "sange"],
  [/ekko$/, "ekkoer"],
  [/ritual$/, "ritualer"],
  [/brønd$/, "brønde"],
  [/fælde$/, "fælder"],
  [/tilstand$/, "tilstande"],
  [/genstand$/, "genstande"],
  [/effekt$/, "effekter"],
  [/fjende$/, "fjender"],
  [/ånd$/, "ånder"],
  [/undersåt$/, "undersåtter"],
  [/allieret$/, "allierede"],
  [/væsen$/, "væsner"],
  [/sekund$/, "sekunder"],
  [/projektil$/, "projektiler"],
];

/** A Danish noun's plural. */
function pluralNoun(noun: string): string {
  for (const [ending, plural] of PLURAL_ENDINGS) {
    if (ending.test(noun)) {
      return noun.replace(ending, plural);
    }
  }
  return noun;
}

const DAMAGE_STEM: Record<DamageKind, string> = {
  slashing: "hug",
  piercing: "stik",
  blunt: "slag",
  fire: "ild",
  cold: "kulde",
  lightning: "lyn",
  earth: "jord",
  chaos: "kaos",
  dark: "mørke",
  holy: "hellig",
  shadow: "skygge",
  typeless: "",
};

const ADJECTIVE_STEMS: ReadonlySet<string> = new Set(["hellig"]);

function typeWord(type: DamageKind): string {
  return type === "typeless" ? "" : ` ${DAMAGE_STEM[type]}`;
}

/** A damage stem said by `typeWord` put to its noun: "ildskade", "hellig skade", "skade". */
function damageOf(stem: string): string {
  const word = stem.trim();
  if (word === "") {
    return "skade";
  }
  return ADJECTIVE_STEMS.has(word) ? `${word} skade` : `${word}skade`;
}

function damageNoun(type: DamageKind): string {
  return damageOf(DAMAGE_STEM[type]);
}

/** Damage named by id, the two broad kinds included. */
function damageNamed(type: DamageKind | "elemental" | "physical"): string {
  return type === "physical"
    ? "fysisk skade"
    : type === "elemental"
      ? "elementarskade"
      : damageNoun(type);
}

/** A weapon of a damage type: "et ildvåben", "et helligt våben". */
function weaponOf(type: string): string {
  const stem = type in DAMAGE_STEM ? DAMAGE_STEM[type as DamageKind] : type;
  return ADJECTIVE_STEMS.has(stem) ? `et ${stem}t våben` : `et ${stem}våben`;
}

const NEEDED_WEAPON: Record<Weapon, string> = {
  axe: "en økse",
  sword: "et sværd",
  hammer: "en hammer",
  daggers: "dolke",
  scythe: "en le",
  spear: "et spyd",
  bow: "en bue",
  melee: "et nærkampsvåben",
};

const WEAPON_WORD: Record<Weapon, string> = {
  axe: "økse",
  sword: "sværd",
  hammer: "hammer",
  daggers: "dolk",
  scythe: "le",
  spear: "spyd",
  bow: "bue",
  melee: "nærkamps",
};

function wielding(weapon: Weapon | undefined): string {
  return weapon === undefined
    ? ""
    : weapon === "daggers"
      ? " med dolke i hænderne"
      : ` med ${NEEDED_WEAPON[weapon]} i hånden`;
}

function weaponAttacks(weapon: Weapon | undefined): string {
  return weapon === undefined ? "angreb" : `${WEAPON_WORD[weapon]}angreb`;
}

function attackSkills(weapon: Weapon | undefined): string {
  return weapon === undefined ? "angrebsevner" : `${WEAPON_WORD[weapon]}angrebsevner`;
}

const CHAIN_STEM: Record<ChainKind, string> = {
  lead: "åbnings",
  "off-hand": "venstrehånds",
  dual: "dobbelt",
};

const CHAIN_ARTICLED: Record<ChainKind, string> = {
  lead: "et åbningsangreb",
  "off-hand": "et venstrehåndsangreb",
  dual: "et dobbeltangreb",
};

const TYPE_TEXT: Words["typeText"] = {
  attack: "Angreb.",
  spell: "Besværgelse.",
  enchantment: "Fortryllelsesbesværgelse.",
  hex: "Forbandelsesbesværgelse.",
  signet: "Signet.",
  shout: "Råb.",
  stance: "Kampstilling.",
  preparation: "Forberedelse.",
  glyph: "Glyf.",
  chant: "Sang.",
  echo: "Ekko.",
  "weapon-spell": "Våbenbesværgelse.",
  "nature-ritual": "Naturritual.",
  "binding-ritual": "Bindingsritual.",
  ward: "Værnbesværgelse.",
  well: "Brøndbesværgelse.",
  "item-spell": "Genstandsbesværgelse.",
  trap: "Fælde.",
  "pet-attack": "Kæledyrsangreb.",
  form: "Skikkelse.",
  skill: "Evne.",
};

/** A skill type as a noun mid-line: "fortryllelsesbesværgelse". */
function typeName(type: SkillKind): string {
  return lowerFirst(TYPE_TEXT[type].replace(/\.$/, ""));
}

/** A type as the first part of a compound: "forbandelses" of "Forbandelsesbesværgelse". */
const TYPE_STEM: Record<SkillKind, string> = {
  attack: "angrebs",
  spell: "besværgelses",
  enchantment: "fortryllelses",
  hex: "forbandelses",
  signet: "signet",
  shout: "råb",
  stance: "kampstillings",
  preparation: "forberedelses",
  glyph: "glyf",
  chant: "sang",
  echo: "ekko",
  "weapon-spell": "våbenbesværgelses",
  "nature-ritual": "naturritual",
  "binding-ritual": "bindingsritual",
  ward: "værn",
  well: "brønd",
  "item-spell": "genstands",
  trap: "fælde",
  "pet-attack": "kæledyrs",
  form: "skikkelses",
  skill: "evne",
};

/** An attribute scope word in Danish: "primær", "elementar", or a name. */
function scopeWord(scope: string): string {
  return scope === "primary" ? "primær" : scope === "elemental" ? "elementar" : scope;
}

/**
 * A run of words as one Danish compound: "Mesmer-evne", "eliteevne",
 * "ikke-forbandelses-Mesmer-evne".
 */
function compound(words: string): string {
  return words
    .replace(/\bprimary\b/g, "primær")
    .replace(/\belemental\b/g, "elementar")
    .trim()
    .split(/\s+/)
    .join("-")
    .replace(/\b(elite|adrenalin|primær|elementar)-/g, "$1");
}

/** A skill's words as one noun: "signet evne" is just "signet", "Mesmer evne" "Mesmer-evne". */
function skillWords(words: string): string {
  const typed = /^(.*\S) evne$/.exec(words.trim());
  const last = typed?.[1]?.split(/\s+/).pop() ?? "";
  return typed !== null && Object.values(SKILL_NOUN).includes(last)
    ? compound(typed[1] ?? "")
    : compound(words);
}

/** A profession or attribute before a noun, compounded: "Dervish-"; none says nothing. */
function owned(whose: string): string {
  return whose.trim() === "" ? "" : `${whose.trim()}-`;
}

/** A 3rd-person phrase said to its holder: Danish verbs keep their form, the pronouns change. */
function secondPerson(phrase: string): string {
  return phrase
    .replace(/\bsig\b/g, "dig")
    .replace(/\bsit\b/g, "dit")
    .replace(/\bsin\b/g, "din")
    .replace(/\bsine\b/g, "dine");
}

/** A `conditionText` with "målet" made "du", its pronouns following. */
function yourCondition(text: string): string {
  const match = /^Hvis målet (.*)$/.exec(text);
  if (match === null) {
    return text;
  }
  return `Hvis du ${secondPerson(match[1] ?? "").replace(/\bdets\b/g, "dit")}`;
}

/**
 * An `if`'s line said the other way round: "Hvis målet har en fortryllelse"
 * becomes "Hvis målet ikke har en fortryllelse"; in a Danish subclause the
 * "ikke" stands before the verb.
 */
function negatedText(text: string): string {
  const no = /^Hvis (målet|du|det) ikke (.*)$/.exec(text);
  if (no !== null) {
    return `Hvis ${no[1] ?? ""} ${no[2] ?? ""}`;
  }
  const less = /^Hvis (målet|du|det) har mindre end (.*)$/.exec(text);
  if (less !== null) {
    return `Hvis ${less[1] ?? ""} har mindst ${less[2] ?? ""}`;
  }
  const plain = /^Hvis (målet|du|det) (\S+) (.*)$/.exec(text);
  if (plain !== null) {
    return `Hvis ${plain[1] ?? ""} ikke ${plain[2] ?? ""} ${plain[3] ?? ""}`;
  }
  const none = /^Hvis ingen (.*)$/.exec(text);
  if (none !== null) {
    return `Hvis en ${none[1] ?? ""}`;
  }
  return `Medmindre ${lowerFirst(text.replace(/^Hvis /, ""))}`;
}

/** A share as GW1 words it: "halvdelen", or "25%"; the entry adds "af". */
function share(fraction: number): string {
  return fraction === 0.5 ? "halvdelen" : `${String(Math.round(fraction * 100))}%`;
}

function damageTaken(multiplier: number): string {
  if (multiplier === 2) {
    return "dobbelt";
  }
  if (multiplier === 0.5) {
    return "halv";
  }
  return `${String(Math.round(multiplier * 100))}%`;
}

const TRIGGER_WHEN: Words["triggerWhen"] = {
  "bearer-casts-spell": "kaster en besværgelse",
  "bearer-attacks": "angriber",
  "bearer-attack-begins": "angriber",
  "bearer-uses-skill": "bruger en evne",
  "bearer-applies-hex": "lægger en forbandelse",
  "bearer-hits": "rammer med et angreb",
  "bearer-fails-to-hit": "ikke rammer",
  "bearer-takes-physical-damage": "tager fysisk skade",
  "bearer-takes-elemental-damage": "tager elementarskade",
  "bearer-takes-damage": "tager skade",
  "bearer-takes-damage-from-foe": "tager skade eller får liv stjålet af en fjende",
  "bearer-health-drops-below": "falder under en livsgrænse på grund af skade",
  "bearer-fatal-damage-negated": "får dødelig skade ophævet",
  "bearer-hit-by-attack": "bliver ramt af en fjendes angreb",
  "bearer-targeted-by-foe": "bliver mål for en fjendes besværgelse eller angreb",
  "bearer-healed-by-skill": "bliver helet af en evne",
  "bearer-blocks-melee": "blokerer et nærkampsangreb",
  "bearer-blocks-projectile": "blokerer et projektilangreb",
  "bearer-blocks": "blokerer",
  "bearer-interrupted": "bliver afbrudt",
  "bearer-knocked-down": "bliver væltet",
  "bearer-sacrifices-health": "ofrer liv",
  "bearer-knockdown-prevented": "undgår at blive væltet",
  "bearer-gains-hex-or-enchantment": "får en forbandelse eller en fortryllelse",
  "bearer-gains-enchantment": "får en fortryllelse",
  "bearer-loses-enchantment": "mister en fortryllelse",
  "bearer-loses-condition": "mister en tilstand",
  "bearer-creates-creature": "skaber et væsen",
  "bearer-gains-condition": "får en ny tilstand",
  "bearer-chant-or-shout-ends": "får en sang eller et råb på sig afsluttet",
  "bearer-energy-empty": "ikke har mere energi",
  "bearer-energy-drops-empty": "falder til 0 energi",
  "source-targets-bearer": "bliver mål for din evne",
  "source-bearer-apart": "er langt fra dig",
  "bearer-dies": "dør",
  ends: "slutter",
  "ends-early": "slutter for tidligt",
  expires: "udløber",
};

/** A radius table in Danish: the radii are the game's, only the words change. */
function inDanish(
  table: ReadonlyMap<number, string>,
  danish: Readonly<Record<string, string>>,
): ReadonlyMap<number, string> {
  return new Map([...table].map(([radius, english]) => [radius, danish[english] ?? english]));
}

const AREA_TEXT = inDanish(EN_WORDS.areaText, {
  adjacent: "helt tæt på",
  nearby: "i nærheden",
  "in the area": "i området",
  "in earshot": "inden for hørevidde",
  "in compass range": "inden for kompasrækkevidde",
});

const EARSHOT = "inden for hørevidde";

const AREA_AROUND_TARGET = inDanish(EN_WORDS.areaAroundTarget, {
  "adjacent to it": "helt tæt på målet",
  "nearby it": "i nærheden af målet",
  "in the area around it": "i området omkring målet",
  "in earshot of it": "inden for hørevidde af målet",
});

const AREA_AROUND_CREATED = inDanish(EN_WORDS.areaAroundCreated, {
  "adjacent to that creature": "helt tæt på det væsen",
  "near that creature": "i nærheden af det væsen",
  "in earshot of that creature": "inden for hørevidde af det væsen",
});

/** Where round you, said with "dig": "i nærheden af dig". */
const AREA_OF_YOU = inDanish(EN_WORDS.areaText, {
  adjacent: "helt tæt på dig",
  nearby: "i nærheden af dig",
  "in the area": "i området omkring dig",
  "in earshot": "inden for hørevidde af dig",
  "in compass range": "inden for kompasrækkevidde af dig",
});

const AURA_WHO: Words["auraWho"] = {
  all: "Væsner undtagen ånder",
  allies: "Allierede undtagen ånder",
  foes: "Fjender undtagen ånder",
};

const AREA_WHO: Words["areaWho"] = {
  enemies: "Fjender",
  allies: "Allierede",
  all: "Alle",
};

const SPLASH_SIDE: Words["splashSide"] = {
  foes: "fjender",
  "foe-creatures": "fjendtlige væsner",
  "foe-minions": "fjendtlige undersåtter",
  allies: "allierede",
  "non-spirit-allies": "allierede undtagen ånder",
  party: "gruppemedlemmer",
  "own-spirits": "dine ånder",
  "own-minions": "dine andre undersåtter",
  "allied-minions": "allierede undersåtter",
};

const TARGET_TEXT: Words["targetText"] = {
  self: "Dig selv",
  "single-enemy": "Én fjende",
  "single-ally": "Én allieret",
  "single-other-ally": "En anden allieret",
  "single-any": "Et vilkårligt mål",
  "single-dead-ally": "En død allieret",
  "allied-spirit": "En allieret ånd",
  "enemy-spirit": "En fjendtlig ånd",
  "enemy-minion": "En fjendes undersåt",
  "own-minion": "En af dine undersåtter",
  "allied-minion": "En allieret undersåt",
  "allied-summoned-creature": "Et allieret tilkaldt væsen",
  "single-ally-not-spirit": "Én allieret, ikke en ånd",
  companion: "Dit kæledyr",
  "living-companion": "Dit levende kæledyr",
};

const TARGETS_WORDS: Words["targetsWords"] = {
  ally: "en allieret",
  "other-ally": "en anden allieret",
  foe: "en fjende",
};

const YOUR_NEXT_SKILL = "næste gang du bruger en evne";
const NEXT_SKILL = "næste gang det bruger en evne";
const DROPPED = "når den slippes";

function within(radius: number, radius2: string): string {
  return AREA_TEXT.get(radius) ?? `inden for ${radius2}`;
}

/** An area word said round someone: "i nærheden af bæreren", not "i nærheden omkring bæreren". */
function around(where: string, who: string): string {
  for (const [radius, text] of AREA_TEXT) {
    const near = AREA_OF_YOU.get(radius);
    if (text === where && near !== undefined) {
      return near.replace(/dig$/, who);
    }
  }
  return `${where} omkring ${who}`;
}

/** "fjender helt tæt på" said round someone: "fjender helt tæt på det mål". */
function aroundTail(phrase: string, who: string): string {
  for (const text of AREA_TEXT.values()) {
    if (phrase.endsWith(` ${text}`)) {
      return `${phrase.slice(0, -text.length)}${around(text, who)}`;
    }
  }
  return `${phrase} omkring ${who}`;
}

function aroundYou(where: string): string {
  return around(where, "dig");
}

function withinOfYou(radius: number, radius2: string): string {
  return AREA_OF_YOU.get(radius) ?? `inden for ${radius2} af dig`;
}

/** "næste gang du blokerer et nærkampsangreb" answered as "hvis det er et nærkampsangreb". */
function blockAnswer(text: string): string {
  return text.replace(
    /^næste gang (?:du|det) blokerer (en|et) (.+)$/,
    (_, article: string, noun: string) => `hvis det er ${article} ${noun}`,
  );
}

/** "andre fjender", but "dine andre ånder": a possessive goes first. */
function others(side: string): string {
  if (side.startsWith("dine ")) {
    return side.includes(" andre ") ? side : side.replace(/^dine /, "dine andre ");
  }
  return `andre ${side}`;
}

const OTHER_SKILLS: Readonly<Record<string, string>> = { attack: "angrebs", signet: "signet" };

const COUNTED: Readonly<Record<string, string>> = {
  enchantment: "fortryllelse",
  hex: "forbandelse",
  condition: "tilstand",
};

const counted = (text: string): string =>
  text.replace(/\b(enchantment|hex|condition)\b/g, (word) => COUNTED[word] ?? word);

/** "+30 fire rustning" as "+30 rustning mod ildskade". */
const kindedArmor = (text: string): string =>
  text.replace(/^(\S+) (\S+) rustning$/, (whole, amount: string, kind: string) =>
    kind === "fysisk"
      ? `${amount} rustning mod fysisk skade`
      : kind === "elementar"
        ? `${amount} rustning mod elementarskade`
        : kind in DAMAGE_STEM
          ? `${amount} rustning mod ${damageNoun(kind as DamageKind)}`
          : whole,
  );

/** A "Heler 50" or "Heler med 50" as the bare amount of health. */
function healedAmount(text: string): string {
  const amount = lowerFirst(text).replace(/^heler (?:sin ejer )?(?:med )?/, "");
  return /\bliv\b/.test(amount) ? amount : `${amount} liv`;
}

/** "alle" for a count of all. */
function countWord(count: string): string {
  return count === "all" ? "alle" : count;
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
        /^Det fjendtlige mål mister/,
        fromSource ? "du mister" : bearerIsFoe ? "det mister" : "du mister",
      )
      .replace(/energipoint, det har/, "energipoint, du har"),
  bearerWording: (text, bearerIsCaster) =>
    text
      .replace(/^Målet får/, "det får")
      .replace(/^Målet mister/, bearerIsCaster ? "du mister" : "det mister"),
  ifItWording: (text) => text.replace(/^Hvis målet/, "Hvis det"),
  gainWording: healedAmount,
  loseTargetWording: (text) => lowerFirst(text).replace(/^målet mister/, "mister"),
  stealsWording: (text) => lowerFirst(text),
  returnedWording: (text) => lowerFirst(text).replace(/^genopliver målet/, "genoplives"),
  yourMinionsWording: (text) => text.replace(/^Dine andre undersåtter/, "Dine undersåtter"),
  onlyIfWording: (text) => {
    const match = /^Hvis målet (.*)$/.exec(text);
    return match === null
      ? lowerFirst(text)
      : (match[1] ?? "").replaceAll(" eller målet ", " eller ").replaceAll(" og målet ", " og ");
  },
  splashOnlyClause: (condition) =>
    condition === "" ? "" : condition.startsWith("hvis ") ? `, ${condition}` : `, der ${condition}`,
  eachOfWording: (reached, condition) =>
    condition === ""
      ? reached
      : condition.startsWith("hvis ")
        ? `${reached}, ${condition}`
        : `${reached}, der ${condition}`,
  requiresWording: (text) => text.replace(/^Hvis /, "Kun hvis "),
  requirementWording: (text) =>
    text.startsWith("Hvis ") ? `kun ${lowerFirst(text)}` : lowerFirst(text),
  requirementLine: (text) => lowerFirst(text).replace(/\.$/, ""),
  anyOfWording: (texts) => {
    const [first, ...rest] = texts;
    return [first ?? "Aldrig", ...rest.map((text) => text.replace(/^Hvis /, ""))].join(" eller ");
  },
  allOfWording: (texts) => {
    const [first, ...rest] = texts;
    return [first ?? "Altid", ...rest.map((text) => text.replace(/^Hvis /, ""))].join(" og ");
  },
  seconds,
  blockedAttacks: { all: "angreb", melee: "nærkampsangreb", projectile: "projektiler" },
  blockedAttack: { all: "angreb", melee: "nærkampsangreb", projectile: "projektil" },
  damageTaken,
  triggerWhen: TRIGGER_WHEN,
  secondPerson,
  arrowsWhen: { "bearer-hits": "rammer", "bearer-fails-to-hit": "ikke rammer" },
  chantOrShoutEnds: "hver gang en sang eller et råb slutter på det",
  energyEmpty: "hvis dets energi når 0",
  dropped: DROPPED,
  targetsWords: TARGETS_WORDS,
  nextSkill: NEXT_SKILL,
  yourNextSkill: YOUR_NEXT_SKILL,
  creates: "hver gang du skaber et væsen",
  areaAroundCreated: AREA_AROUND_CREATED,
  nextSkillKind: {
    "attack-skill": ["angrebsevne", "angrebsevner"],
    spell: ["besværgelse", "besværgelser"],
    hex: ["forbandelse", "forbandelser"],
    signet: ["signet", "signetter"],
    "signet-at-foe": ["signet, der rettes mod en fjende", "signetter, der rettes mod en fjende"],
    "shout-or-chant": ["råb eller sang", "råb eller sange"],
    any: ["evne", "evner"],
  },
  lowerFirst,
  aCategory,
  negatedText,
  yourCondition,
  typeWord,
  splashSide: SPLASH_SIDE,
  auraWho: AURA_WHO,
  groundAnchorText: {
    caster: "på dit sted",
    corpse: "på ligets sted",
    target: "på dit måls sted",
  },
  share,
  categoryNoun,
  weaponText: {
    axe: "Økseangreb",
    sword: "Sværdangreb",
    hammer: "Hammerangreb",
    daggers: "Dolkangreb",
    scythe: "Leangreb",
    spear: "Spydangreb",
    bow: "Bueangreb",
    melee: "Nærkampsangreb",
  },
  chainRoleText: {
    lead: "Åbningsangreb.",
    "off-hand": "Venstrehåndsangreb.",
    dual: "Dobbeltangreb.",
  },
  followsText: {
    lead: "Skal følge et åbningsangreb.",
    "off-hand": "Skal følge et venstrehåndsangreb.",
    dual: "Skal følge et dobbeltangreb.",
  },
  neededWeapon: NEEDED_WEAPON,
  weaponWord: WEAPON_WORD,
  typeText: TYPE_TEXT,
  areaText: AREA_TEXT,
  areaAroundTarget: AREA_AROUND_TARGET,
  targetText: TARGET_TEXT,
  areaWho: AREA_WHO,
  s: () => " s",
  onTarget: () => "på målet",
  composedLastsAtBase: (p) => (p.lasts === p.at ? p.base : `${seconds(p.lasts)} (${p.base})`),
  attributes: (p) => `${p.name}-egenskaber`,
  attributes2: () => "egenskaber",
  attributePrimaryS: (p) =>
    p.scope === "primary" ? "primær egenskab" : `${scopeWord(p.scope)}egenskaber`,
  setTo: (p) => `${p.scope} sat til ${p.rank}`,
  allAttributes: () => "alle egenskaber",
  toAllAllAttributes: (p) => `${p.amount} til ${p.value}`,
  renewedWheneverAChantOrShoutEnds: (p) =>
    `fornyes, hver gang en sang eller et råb slutter på ${p.selfOnly ? "dig" : "det"}`,
  renewedWheneverYouCastItCastsA: (p) =>
    `fornyes, hver gang ${p.selfOnly ? "du" : "det"} kaster en besværgelse`,
  reappliedWheneverYouCastItCastsA: (p) =>
    `lægges på igen, hver gang ${p.selfOnly ? "du" : "det"} kaster en besværgelse på en fjende`,
  renewedWheneverYouTakeItTakesElemental: (p) =>
    `fornyes, hver gang ${p.selfOnly ? "du" : "det"} tager elementarskade`,
  renewedWheneverAnEnchantmentOnYouIt: (p) =>
    `fornyes, hver gang en fortryllelse på ${p.selfOnly ? "dig" : "det"} slutter`,
  gainAdrenalineFasterSlower: (p) =>
    `får adrenalin ${p.shown} ${p.faster > 0 ? "hurtigere" : "langsommere"}`,
  onTheBearerExpireFaster: (p) => `${p.what} på bæreren udløber ${p.stat} hurtigere`,
  enchantmentsAndStances: () => "fortryllelser og kampstillinger",
  enchantments: () => "fortryllelser",
  stances: () => "kampstillinger",
  yourAttacksAgainstItHaveCriticalChance: (p) =>
    `dine angreb mod det har ${p.criticalChanceBonus}% chance for kritisk træf`,
  armorAgainstYourAttacksWhileItHas: (p) =>
    `${p.armorModifier} rustning mod dine angreb${p.onlyWhileNoOtherHex ? ", så længe det ikke har andre forbandelser" : ""}`,
  youTheBearer: (p) => (p.selfOnly ? "dig" : "bæreren"),
  endsIfYouEndsIfTheBearer: (p) =>
    p.selfOnly ? `slutter, hvis du ${secondPerson(p.phrase)}` : `slutter, hvis bæreren ${p.phrase}`,
  healthDegeneration: (p) => `−${p.healthPips} livsdegeneration`,
  healthRegeneration: (p) => `+${p.healthPips} livsregeneration`,
  healthRegenerationForEachEnchantmentOnYou: (p) =>
    `+${p.pips} livsregeneration for hver fortryllelse på dig (højst ${p.max})`,
  energyDegeneration: (p) => `−${p.energyPips} energidegeneration`,
  energyRegeneration: (p) => `+${p.energyPips} energiregeneration`,
  healthLostPerSkill: (p) => `−${p.amount} liv for hver brugt evne`,
  healthRegenerationForEachConditionOnYou: (p) =>
    `${p.healthPipsPerCondition} livsregeneration for hver tilstand på dig`,
  health: () => "livs",
  hex: () => "forbandelse",
  energy: () => "energi",
  condition: () => "tilstand",
  regenerationForEachOnYou: (p) => `${p.pips} ${p.what}regeneration for hver ${p.each} på dig`,
  armorWhileWielding: (p) => `${p.sign}${p.armorModifier} rustning${wielding(p.weapon)}`,
  armorWhileNotMoving: (p) => `${p.armorWhileStill} rustning, når det står stille`,
  healthPerSecondWhileMoving: (p) =>
    `${p.healthPerSecondWhileMoving} liv pr. sekund under bevægelse`,
  healthPerSecond: (p) => `+${p.healthPerSecond} liv pr. sekund`,
  healthPerSecondMoreInEarshotOf: (p) =>
    `+${p.healthPerSecondNearSpirit} liv mere pr. sekund inden for hørevidde af en ånd`,
  spellsCastInEarshotOfASpirit: (p) =>
    `besværgelser, der kastes inden for hørevidde af en ånd, genoplades ${p.faster}% hurtigere`,
  chanceToDoubleStrikeWhileWielding: (p) =>
    `+${p.chance}% chance for at slå to gange${wielding(p.weapon)}`,
  armorNotBelow: (p) => `−${p.amount} rustning (ikke under ${p.floor})`,
  movesAtSpeed: (p) => `bevæger sig med ${p.speed}% fart`,
  movesAtSpeedWhileEnchanted: (p) => `bevæger sig med ${p.speed}% fart, så længe det er fortryllet`,
  speedBoostsHaveNoEffect: () => "fartforøgelser har ingen virkning",
  cannotGainAdrenaline: () => "kan ikke få adrenalin",
  whenThisEndsYouReturnToWhere: () =>
    "når dette slutter, vender du tilbage til der, hvor du kastede det",
  whenThisEndsYouShadowStepTo: (p) =>
    `når dette slutter, skyggespringer du til den allierede, du kastede det på, og alle dine evner deaktiveres i ${p.seconds} sekunder`,
  ofAttacksMiss: (p) => `${p.attackMissChance}% af angrebene misser`,
  maximumHealthAtMost: (p) => `−${p.fraction}% maksimalt liv (højst ${p.cap})`,
  maximumHealth: (p) => `+${p.maxHealthBonus} maksimalt liv`,
  maximumHealthPerEnchantment: (p) =>
    `+${p.maxHealthBonusPerEnchantment} maksimalt liv pr. fortryllelse`,
  maximumEnergy: (p) => `+${p.maxEnergyBonus} maksimal energi`,
  maximumHealthPerPointOfMaximumEnergy: (p) => `+${p.per} maksimalt liv pr. point maksimal energi`,
  yourMinionsDealDamage: (p) => `dine undersåtter påfører ${p.minionDamageBonus} skade`,
  loseMaximumHealthEachTimeAMinion: (p) =>
    `mister ${p.minionHitHealthLossPercent}% maksimalt liv, hver gang en af dine undersåtter rammer`,
  conditionsYouWouldReceiveGoToYour: () =>
    "tilstande, du ville få, går i stedet til din nærmeste undersåt",
  healing: (p) => `${p.more ? "+" : "−"}${p.change} heling`,
  weaponDamage: (p) => `${p.change}% våbenskade`,
  dealsDamage: (p) => `påfører ${p.more ? "+" : "−"}${p.change} skade`,
  noDeathPenalty: () => "ingen dødsstraf",
  whenTheBearerDiesSoDoesIts: () => "når bæreren dør, dør dens kaster også",
  alliesYouResurrectReturnWithHealthAnd: (p) =>
    `allierede, du genopliver, vender tilbage med +${p.health} liv og +${p.energy} energi`,
  youDieTheBearerDiesWhenIt: (p) =>
    p.selfOnly ? "du dør, når det slutter" : "bæreren dør, når det slutter",
  leavesAnExploitedCorpse: () => "efterlader et udnyttet lig",
  takeFromPhysicalDamage: (p) => `tager ${p.sign}${p.amount} fra fysisk skade`,
  elementalDamageTakenIsDamage: (p) =>
    `modtaget elementarskade er ${damageNoun(p.elementalDamageTakenAs)}`,
  physicalDamageTakenIsDamage: (p) =>
    `modtaget fysisk skade er ${damageNoun(p.physicalDamageTakenAs)}`,
  physicalDamageDealtIsDamage: (p) =>
    `påført fysisk skade er ${damageNoun(p.physicalDamageDealtAs)}`,
  elementalDamageDealtIsDamage: (p) =>
    `påført elementarskade er ${damageNoun(p.elementalDamageDealtAs)}`,
  takeFromSpiritsAttacks: (p) => `tager ${p.damageFromSpiritAttacks} fra ånders angreb`,
  attacksAttacksDealDamage: (p) =>
    `${weaponAttacks(p.weapon)} påfører ${damageNoun(p.attackDamageType)}`,
  attacksHaveArmorPenetration: (p) =>
    `angreb har ${p.attackArmorPenetration}% rustningsgennemtrængning`,
  attacksAttacksDealLessMoreDamage: (p) =>
    `${weaponAttacks(p.weapon)} påfører ${p.amount} ${p.delta < 0 ? "mindre" : "mere"} skade`,
  and: () => " og ",
  immuneToAnd: (p) => `immun over for ${p.names}`,
  setOnFire: () => "sat i brand",
  or: () => " eller ",
  cannotBeOr: (p) => `kan ikke blive ${p.names}`,
  attacksFromAttacks: (p) =>
    `${p.adrenalineGain}${p.adrenalineGainFasterFrom === "attacks" ? " fra angreb" : ""}`,
  yourEliteEliteSkillSUse: (p) =>
    `dine ${p.skillType === "elite" ? "eliteevner" : pluralNoun(spaced(p.skillType))} bruger ${p.name}`,
  uses: (p) => `${spaced(p.skillType)} bruger`,
  sUse: (p) => `${p.uses} ${pluralNoun(spaced(p.skillType))} bruger`,
  yourNext: (p) => `${yourNextOf(p.next)} ${p.name}`,
  spellsTakeAsLongToCast: (p) => `besværgelser tager ${p.castTimeMultiplier}× så lang tid at kaste`,
  skillsButAttacksTakeAsLongTo: (p) =>
    `evner undtagen angreb tager ${p.skillActivationMultiplier}× så lang tid at aktivere`,
  spellsAreInterruptedByAttacks: () => "besværgelser afbrydes af angreb",
  slowerFaster: (p) => (p.attackDurationMultiplier > 1 ? "langsommere" : "hurtigere"),
  attacksWhileWielding: (p) => `angriber ${p.change}% ${p.way}${wielding(p.weapon)}`,
  conditionsYouApplyLastLongerWhileWielding: (p) =>
    `tilstande, du påfører, varer ${p.longer}% længere${wielding(p.weapon)}`,
  enchantmentsYouMaintainCostTheUpkeep: (p) =>
    `fortryllelser, du vedligeholder, koster ${p.upkeepMultiplier}× vedligeholdelsen`,
  spellsThatCauseOvercastCauseMoreAs: (p) =>
    `besværgelser, der giver overbelastning, giver ${p.overcastSurcharge} mere, når de fuldføres`,
  arrowsMoveAsFast: (p) => `pile flyver ${p.projectileSpeedMultiplier}× så hurtigt`,
  cannotCastSpells: () => "kan ikke kaste besværgelser",
  cannotAttack: () => "kan ikke angribe",
  cannotUseResurrectionSkills: () => "kan ikke bruge genoplivningsevner",
  cannotBeTheTargetOfEnemySpells: (p) =>
    p.whileCasting
      ? "kan ikke være mål for fjendtlige besværgelser, mens det kaster besværgelser"
      : "kan ikke være mål for fjendtlige besværgelser",
  cannotBeTheTargetOfSpells: () => "kan ikke være mål for besværgelser",
  hostileSpellsTargetingYouFail: () => "fjendtlige besværgelser rettet mod dig mislykkes",
  attacksAgainstYouMiss: () => "angreb mod dig misser",
  strippedOfAllEnchantmentsAndCannotBe: () => "mister alle fortryllelser og kan ikke fortrylles",
  cannotBeTheTargetOfEnchantments: () => "kan ikke være mål for fortryllelser",
  cannotUseShoutsOrChants: () => "kan ikke bruge råb eller sange",
  cannotUseSignets: () => "kan ikke bruge signetter",
  cannotBlockItsCasterSAttacks: () => "kan ikke blokere kasterens angreb",
  cannotBeBlockedByBlindedFoes: () => "kan ikke blokeres af blændede fjender",
  cannotBlock: () => "kan ikke blokere",
  renewedForSecondsIfMovingAsIt: (p) =>
    `fornyes i ${p.renewsWhileMoving} sekunder, hvis det bevæger sig, når det ville slutte`,
  cannotBeKnockedDown: () => "kan ikke væltes",
  cannotBeKnockedDownByAFoe: () => "kan ikke væltes af en fjende",
  endsIfItPreventsAKnockdown: () => "slutter, hvis det forhindrer en væltning",
  youDoNotSufferExtraDamageFrom: () => "du tager ikke ekstra skade fra kritiske angreb",
  cannotLandCriticalHits: () => "kan ikke ramme kritisk",
  immuneToCriticalHits: () => "immun over for kritiske træf",
  spellsHaveDoubleTheDivineFavorBonus: (p) =>
    `${p.attribute}-besværgelser får dobbelt bonus fra Guddommelig gunst`,
  attackSkillAttackSkills: (p) =>
    p.once
      ? p.attackSkillsOnly === true
        ? "angrebsevne"
        : { all: "angreb", melee: "nærkampsangreb", projectile: "projektil" }[p.against]
      : p.attackSkillsOnly === true
        ? "angrebsevner"
        : { all: "angreb", melee: "nærkampsangreb", projectile: "projektiler" }[p.against],
  whileBelowHealth: (p) => ` ved under ${p.blockBelowHealth}% liv`,
  whileUnderOr: (p) => ` under påvirkning af ${p.value}`,
  fromFoesUnderOr: (p) => ` fra fjender under påvirkning af ${p.value}`,
  whileAttacking: (p) => (p.blockWhileAttacking ? " under angreb" : ""),
  blocksTheNextChanceToBlock: (p) =>
    p.once
      ? `blokerer ${theNext(p.what)}${p.attacker}${p.below}${p.under}${p.attacking}`
      : `${p.chance}% chance for at blokere ${p.what}${p.attacker}${p.below}${p.under}${p.attacking}`,
  within: (p) => within(p.radius, p.radius2),
  alliesTo: (p) => `allierede ${around(p.around, p.bearer)}: ${p.status}`,
  whileWielding: (p) => wielding(p.weapon),
  whileHoldingAWeaponOtherThan: (p) => ` med et andet våben end ${NEEDED_WEAPON[p.not]} i hånden`,
  againstFoesThatAreNotMoving: (p) =>
    p.criticalChanceBonusVersus === undefined ? "" : " mod fjender, der står stille",
  criticalChance: (p) => `${p.chance}% chance for kritisk træf${p.holding}${p.versus}`,
  gainEnergyPerCriticalHit: (p) => `får ${p.energyPerCritical} energi pr. kritisk træf`,
  wheneverYouSuccessfullyLandACriticalHit: (p) =>
    `hver gang du rammer kritisk, får du ${p.healthPerCritical} liv`,
  refreshesEveryTimeYouLandACritical: () => "fornyes, hver gang du rammer kritisk",
  theNextTimeYouLandACritical: (p) =>
    p.endsWhenFired ? "næste gang du rammer kritisk" : "hver gang du rammer kritisk",
  with: (p) =>
    p.weapon === undefined ? p.critical : `${p.critical} med ${NEEDED_WEAPON[p.weapon]}`,
  removeStatusFromYourTarget: (p) =>
    p.kind === "remove-status"
      ? `${p.when}: ${lowerFirst(p.text)} fra dit mål`
      : `${p.when}: ${lowerFirst(p.text)}`,
  ifOneIsRemovedYouLoseEnergy: (p) =>
    `hvis én fjernes, mister du ${p.energyIfRemoved} energi, ellers slutter det`,
  endsAfterIncomingAttackS: (p) => `slutter efter ${p.endsAfterAttacks} indkommende angreb`,
  endsAfterYourNextAttackSHit: (p) =>
    p.endsAfterAttackCount2 === 1
      ? "slutter efter dit næste angreb, uanset om det rammer, misser eller blokeres"
      : `slutter efter dine næste ${p.endsAfterAttackCount} angreb, uanset om de rammer, misser eller blokeres`,
  noEffectWhileUnderOr: (p) => `ingen virkning under påvirkning af ${p.suppressedWhileUnder}`,
  yourNextAttackSCannotBeBlocked: (p) =>
    p.unblockableAttacks2 === 1
      ? "dit næste angreb kan ikke blokeres"
      : `dine næste ${p.unblockableAttacks} angreb kan ikke blokeres`,
  attacksCannotBeBlocked: (p) => `${weaponAttacks(p.weapon)} kan ikke blokeres`,
  whileYouWieldAnAWeapon: (p) => `${p.hit}, mens du fører ${weaponOf(p.weaponDamage)}`,
  forEachEnchantmentRemovedSCasterLoses: (p) =>
    `for hver fjernet ${p.name}-fortryllelse mister kasteren af ${p.name2} ${p.percentOfMax}% af sit maksimale liv`,
  with2: (p) => (p.weapon === undefined ? "" : ` med ${NEEDED_WEAPON[p.weapon]}`),
  endsAfterHitS: (p) => `slutter efter ${p.count} træf${p.how}`,
  spellSpells: (p) => (p.one ? "besværgelse" : `${p.count} besværgelser`),
  yourNextCostsCostLessEnergy: (p) =>
    `${yourNextOf(p.next)} koster ${p.costReduction} mindre energi`,
  yourNextRechargesRechargeFaster: (p) =>
    `${yourNextOf(p.next)} genoplades ${p.rechargeFaster}% hurtigere`,
  forYourNext: (p) => `til ${yourNextOf(p.next)}`,
  theirProjectilesMoveAsFast: (p) =>
    `deres projektiler flyver ${p.projectileSpeedMultiplier}× så hurtigt`,
  noOvercast: () => "ingen overbelastning",
  spreadsToAdjacentCombatants: () => "spreder sig til kæmpere helt tæt på",
  nextAttackSkillDamage: (p) => `næste angrebsevne: ${p.condition}: +${p.more} skade`,
  attacks: () => "angriber",
  makesAMeleeAttack: () => "udfører et nærkampsangreb",
  moves: () => "bevæger sig",
  takesDamage: (p) => `tager ${p.damageTakenMultiplier} skade`,
  takesDamageFromTheNextAttack: (p) =>
    `tager ${damageTaken(p.attackDamageTakenMultiplier)} skade fra det næste angreb`,
  damageTaken2: (p) => `−${p.damageReduction} modtaget skade`,
  damageTakenPerRankOfAtMost: (p) =>
    `−${p.now} modtaget skade (${p.perRank} pr. rang i ${p.attribute}, højst ${p.max})`,
  damageTakenMoreEachHit: (p) => `−${p.step} modtaget skade, ${p.step} mere for hvert træf`,
  theNextHitDealsLessDamage: (p) => `det næste træf påfører ${p.nextDamageReduction} mindre skade`,
  damageTakenWhileCastingS: (p) =>
    `−${p.amount} modtaget skade under kastning af ${pluralNoun(spaced(p.skillType))}`,
  lessDamage: (p) => `${p.value}% mindre ${damageNoun(p.type)}`,
  lessDamageFromFoesWithAHex: (p) =>
    `${p.fraction}% mindre skade fra fjender med en ${p.name}-forbandelse`,
  lessDamageFromFoesSufferingFrom: (p) =>
    `${p.fraction}% mindre skade fra fjender, der lider af ${p.name}`,
  damageTakenFromFoesWithLessHealth: (p) =>
    `−${p.damageReductionFromWeakerFoe} modtaget skade fra fjender med mindre liv`,
  damageTakenFromFoesWithACondition: (p) =>
    `−${p.damageReductionFromConditionedFoe} modtaget skade fra fjender med en tilstand`,
  lessDamageFromSpells: (p) => `${p.less}% mindre skade fra besværgelser`,
  damageOverInASecondIsHealed: (p) => `skade over ${p.cap} på et sekund heles`,
  physicalItsPhysicalDamageTheDamageIt: (p) =>
    p.from === "physical" ? "dets fysiske skade" : "den skade, det tager fra angreb",
  whichTakesLessOfIt: (p) => `, som tager ${p.reduction} mindre af den`,
  goesToItsCaster: (p) => `${share(p.fraction)} af ${p.hits} går til kasteren${p.less}`,
  theDamageYouTakeGoesToYour: (p) =>
    `${share(p.redirectsDamageToMinion)} af den skade, du tager, går til din nærmeste undersåt`,
  damageFromASingleHitIsCapped: (p) =>
    `skade fra et enkelt træf er begrænset til ${p.maxDamageFractionPerHit}% af det maksimale liv`,
  eachHitItCapsCostsTheCaster: (p) =>
    `hvert træf, det begrænser, koster kasteren ${p.casterEnergyPerReduction} energi, og det slutter, når kasteren ikke kan betale`,
  damageFromASingleAttackIsCapped: (p) =>
    `skade fra et enkelt angreb er begrænset til ${p.attackDamageCapFraction}% af det maksimale liv`,
  lifeStolen: (p) => `−${p.lifeStealReduction} stjålet liv`,
  yourHealthSacrificesAreLarger: (p) => `dine livsofre er ${p.sacrificeMultiplier}% større`,
  knockdownsLastAtLeastS: (p) => `væltninger varer mindst ${p.knockdownMinSeconds} s`,
  itsSpiritLosesHealthEachTime: (p) => `dens ånd mister ${p.sourceLosesHealth} liv hver gang`,
  reappliedAsItWouldEndWhileYou: (p) =>
    `lægges på igen, når det ville slutte, så længe ${p.selfOnly ? "du" : "det"} har en anden forbandelse`,
  chantsAndShoutsLastLongerOnIt: (p) => `sange og råb varer ${p.longer}% længere på det`,
  attacksDealLessMoreDamage: (p) =>
    `angreb påfører ${p.attackDamageDelta} ${p.attackDamageDelta2 < 0 ? "mindre" : "mere"} skade`,
  movesFaster: (p) => `bevæger sig ${p.moveSpeedMultiplier}% hurtigere`,
  healthRegenerationDegeneration: (p) =>
    `${p.healthPips} livs${p.healthPips2 > 0 ? "regeneration" : "degeneration"}`,
  armor: (p) => `${p.armorModifier} rustning`,
  attacksFaster: (p) => `angriber ${p.value}% hurtigere`,
  aOr: (p) => {
    const said = categoryIds(p.categories);
    return `${isNeuter(said.split(" ")[0] ?? "") ? "et" : "en"} ${said}`;
  },
  listComma: () => ", ",
  whileUnderOr2: (p) => `under påvirkning af ${p.under}: ${p.gains}`,
  once: () => "én gang",
  times: (p) => `${p.stat} gange`,
  endsAfterItTakesEffect: (p) => `slutter, når det har virket ${p.times}`,
  theNextHexFailsAndItsCaster: (p) =>
    `den næste forbandelse mislykkes, og dens kaster tager ${p.damage} skade`,
  theNextSpellItCastsAtFoe: (p) =>
    `den næste besværgelse, det kaster på ${p.on === "foe-targeted" ? "en fjende" : "en allieret"}, mislykkes: ${p.what}`,
  theNextTouchSkillsUsedAgainstYou: (p) =>
    `de næste ${p.failsFoeTouchSkills} berøringsevner, der bruges mod dig, mislykkes`,
  foesWithinFoes: (p) =>
    p.area === undefined ? `fjender inden for ${p.radius}` : `fjender ${p.area}`,
  moreEachSecond: (p) => `, ${p.growth} mere hvert sekund`,
  eachSecondItAndTakeDamage: (p) =>
    `hvert sekund tager ${p.hitsBearer ? "det og " : ""}${p.foes} ${p.damage} ${p.kind === "" ? damageOf("") : damageNoun(p.kind.trim() as DamageKind)}${p.more}`,
  second: () => "sekund",
  seconds2: (p) => `${p.every} sekunders`,
  everySecondSeconds: (p) =>
    p.value === "sekund" ? `hvert sekund: ${p.what}` : `med ${p.value} mellemrum: ${p.what}`,
  itsSpiritLosesHealthForEachOne: (p) =>
    `dens ånd mister ${p.amount} liv for hvert væsen, der skades`,
  itsSpiritLosesHealthForEachOne2: (p) =>
    `dens ånd mister ${p.amount} liv for hvert væsen, der heles`,
  everyAttack: () => "hvert angreb",
  theNextAttack: () => "det næste angreb",
  theNextAttacks: (p) => `de næste ${p.times} angreb`,
  typelessAsDamage: (p) => (p.type === "typeless" ? "" : ` som ${damageNoun(p.type)}`),
  ofTheDamageOfThatHitIt: (p) =>
    `${p.share}% af skaden fra ${p.attacks}, der rammer det, går tilbage til angriberen${p.kind}, op til ${p.max}`,
  eachAttackItLandsHasAChance: (p) =>
    `hvert angreb, det lander, har ${p.chance}% chance for i stedet at påføre det selv skaden, op til ${p.max}`,
  theNextDamageOrLifeStealHeals: (p) =>
    `den næste skade eller det næste livstyveri heler i stedet lige så meget, op til ${p.reversesNextDamage}`,
  theNextDamageIsNegatedAndIts: (p) =>
    `den næste skade ophæves, og kilden tager i stedet lige så meget, op til ${p.cap}`,
  meleeAttacksNeitherHitNorFailTo: (p) =>
    `nærkampsangreb hverken rammer eller misser, men påfører i stedet hver ${p.damage} skade`,
  allDamageHealsForThatMuchInstead: (p) =>
    `al skade heler i stedet lige så meget, op til ${p.cap} pr. træf`,
  theNextDamageOrLifeStealThat: (p) =>
    `den næste skade eller det næste livstyveri, der ville dræbe ${p.selfOnly ? "dig" : "det"}, ophæves`,
  whenOneAllySIsSpentIt: () => "når den er brugt op hos én allieret, slutter den hos alle de andre",
  gainMoreStrikeStrikesOfAdrenalinePer: (p) =>
    `får ${p.extraStrikesPerHit} adrenalinslag mere pr. træf`,
  skillsRechargeFaster: (p) => `evner genoplades ${p.skillRechargeFaster}% hurtigere`,
  skillsCostMoreLessEnergy: (p) =>
    `evner koster ${p.change}% ${p.change2 > 0 ? "mere" : "mindre"} energi`,
  spellsAndBindingRitualsRechargeFaster: (p) =>
    `besværgelser og bindingsritualer genoplades ${p.faster}% hurtigere`,
  spellsRechargeFaster: (p) => `besværgelser genoplades ${p.spellRechargeFaster}% hurtigere`,
  bindingRitualsRechargeFaster: (p) => `bindingsritualer genoplades ${p.faster}% hurtigere`,
  enchantmentsRechargeFaster: (p) => `${p.name}-fortryllelser genoplades ${p.faster}% hurtigere`,
  hexTheTargetSYour: (p) => (p.category === "hex" ? "målets" : "dine"),
  skillsHaveArmorPenetration: (p) => `${p.name}-evner har ${p.pierce}% rustningsgennemtrængning`,
  yourTheBearerSSkillsCannotBe: (p) =>
    `${p.selfOnly ? "dine evner" : "bærerens evner"} kan ikke afbrydes`,
  theNextTimeYouWouldBeInterrupted: () => "næste gang du ville blive afbrudt, sker det ikke",
  youCannotBeInterruptedEachTimeYou: (p) =>
    `du kan ikke afbrydes; hver gang det ville ske, mister du ${p.amount} energi, ellers slutter dette`,
  youCannotBeInterruptedEachTimeYou2: (p) =>
    `du kan ikke afbrydes; hver gang det ville ske, mister du 1 ${p.profession}-fortryllelse, ellers slutter dette`,
  conditionsOnExpireFaster: (p) => `tilstande på ${p.bearer} udløber ${p.faster} hurtigere`,
  hexesOnExpireFaster: (p) => `forbandelser på ${p.bearer} udløber ${p.faster}% hurtigere`,
  theNextHexOnLastsLonger: (p) =>
    `den næste ${owned(p.of)}forbandelse på ${p.bearer} varer ${p.longer} længere`,
  hexesCastOnTakeAsLongTo: (p) =>
    `forbandelser, der kastes på ${p.bearer}, tager ${p.times}× så lang tid at kaste`,
  otherAlliesSpellsOnTakeAsLong: (p) =>
    `andre allieredes besværgelser på ${p.bearer} tager ${p.times}× så lang tid at kaste`,
  yourSpellsOnTakeAsLongTo: (p) =>
    `dine besværgelser på ${p.bearer} tager ${p.times}× så lang tid at kaste`,
  enchantmentsCastOnCostLessEnergyMinimum: (p) =>
    `fortryllelser, der kastes på ${p.bearer}, koster ${p.less} mindre energi, mindst 1`,
  hitsWithAnAttack: () => "rammer med et angreb",
  failsToHit: () => "ikke rammer",
  hitsWithAnAttackSkill: () => "rammer med en angrebsevne",
  skillEffectEndsIfYouUseA: (p) =>
    p.selfOnly || p.category === "skill-effect"
      ? "slutter, hvis du bruger en evne"
      : "slutter, hvis bæreren bruger en evne",
  endsIfYouUseAnAdrenalSkill: () => "slutter, hvis du bruger en adrenalinevne",
  endsIfYouUseANonAdrenal: () => "slutter, hvis du bruger en evne uden adrenalin",
  endsIfYouUseANonSkill: (p) => `slutter, hvis du bruger en evne, der ikke er ${an(p.kind)}`,
  endsIfYouUseAnAttackSkill: () => "slutter, hvis du bruger en angrebsevne",
  endsIfYouUseASkillOn: () => "slutter, hvis du bruger en evne på det",
  endsIfYouUseASkillThat: (p) =>
    `slutter, hvis du bruger en evne, der ikke er ${an(p.NEXT_SKILL_KIND)}`,
  hexHexedEnchanted: (p) => (p.category === "hex" ? "forbandet" : "fortryllet"),
  becomesOr: (p) => `bliver ${p.gained}`,
  theBearerIsDestroyedWhenItExpires: () => "bæreren ødelægges, når det udløber",
  theMinionsYouItTookBecomeMasterless: (p) =>
    `de undersåtter, ${p.selfOnly ? "du" : "det"} overtog, bliver herreløse, når det slutter`,
  whenTheBearerDiesRisesWhereIt: (p) =>
    p.masterless === true
      ? `når bæreren dør, rejser ${p.stands} sig herreløs, hvor den faldt`
      : `når det dør, rejser ${p.stands} sig i dets sted`,
  composedKindBoundWhenOn: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.on],
  endsIfItEndsIfYou: (p) =>
    p.onFoe ? `slutter, hvis det ${p.when}` : `slutter, hvis du ${secondPerson(p.when)}`,
  all: (p) => (p.once && p.against === "all" ? blockAnswer(p.text) : p.text),
  whileHoldingAnItem: (p) =>
    p.onlyWhileHoldingItem && !p.holdingSaid ? `${p.stats}, mens der holdes en genstand` : p.stats,
  composedIndexText: (p) => (p.index === 0 ? p.text : capitalize(p.text)),
  listSentence: () => ". ",
  physicalAttacks: (p) =>
    p.weapon !== undefined ? weaponAttacks(p.weapon) : p.physicalOnly ? "fysiske angreb" : "angreb",
  attackSkillsPhysicalAttacks: (p) => (p.attackSkillsOnly ? attackSkills(p.weapon) : p.value),
  foesYourHitGetFor: (p) =>
    `fjender, som dine ${p.attacks} rammer, får ${p.statusName} i ${p.durationSeconds}`,
  foesYourHitTake: (p) => `fjender, som dine ${p.attacks} rammer, tager ${p.riderDamage}`,
  foesYourHitLose: (p) =>
    `fjender, som dine ${p.attacks} rammer, mister ${p.count} ${categoryNoun(p.count2, p.category)}`,
  andSoDoFoesAdjacentToThem: (p) => `${p.pop}, og det samme gør fjender helt tæt på dem`,
  stealUpToHealth: (p) => `${p.attacks} stjæler op til ${p.amount} liv`,
  yourPetSAttacksHealYouFor: (p) => `dit kæledyrs angreb heler dig med ${p.amount}`,
  yourInterruptFoesTheyHit: (p) => `dine ${p.attacks} afbryder de fjender, de rammer`,
  your: (p) => `dine ${p.attacks}: ${p.text}`,
  attackSkillsPhysicalAttacks2: (p) =>
    p.attackSkillsOnly
      ? attackSkills(p.weapon)
      : p.weapon === undefined
        ? "fysiske angreb"
        : weaponAttacks(p.weapon),
  foesThatBlockYourGetFor: (p) =>
    `fjender, der blokerer dine ${p.attacks}, får ${p.statusName} i ${p.durationSeconds}`,
  foesThatBlockYour: (p) => `fjender, der blokerer dine ${p.attacks}: ${lowerFirst(p.text)}`,
  damage: (p) => `${p.amount} ${damageNoun(p.type)}`,
  physical: () => "fysisk",
  elemental: () => "elementar",
  armor2: () => "rustning",
  listSpace: () => " ",
  listColon: () => ": ",
  fullStop: () => ".",
  againstProjectileAttacks: (p) =>
    p.projectile ? `${kindedArmor(p.text)} mod projektilangreb` : kindedArmor(p.text),
  thatAllyIsHealedFor: (p) => `den allierede heles med ${p.amount}`,
  youLoseItsCasterLoses: (p) => (p.bearerIsCaster ? "du mister" : "kasteren mister"),
  energy2: (p) => `${p.who} ${p.amount} energi`,
  orSpell: (p) => `${p.value}-besværgelse`,
  wheneverYouCastItCastsAnA: (p) =>
    `hver gang ${p.bearerIsCaster ? "du" : "det"} kaster ${an(compound(p.spell))} på en allieret: ${p.value}`,
  composedKindBoundWhenEvent: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.event],
  youOrItOr: (p) => (p.bearerIsCaster ? `du ${p.phrases}` : `det ${p.phrases2}`),
  whenItOrOrAtOnce: (p) =>
    p.length === 0 ? p.death : `når det ${p.others}, eller straks ${p.death}`,
  whenItOr: (p) => `når det ${p.on}`,
  composedBearerIsCaster: (p) => (p.bearerIsCaster ? YOUR_NEXT_SKILL : NEXT_SKILL),
  theNextTime: (p) => `næste gang ${p.doer}`,
  composedEventWhenOf: (p) =>
    p.event === "bearer-hits"
      ? "rammer"
      : p.event === "bearer-fails-to-hit"
        ? "ikke rammer"
        : p.whenOf,
  wheneverYourArrowsOr: (p) => `hver gang dine pile ${p.on}`,
  wheneverOnACreatureWithLessHealth: (p) =>
    `hver gang ${p.doer}${p.victimHasLessHealth === undefined ? "" : " på et væsen med mindre liv"}`,
  and2: () => " og ",
  andAnd: (p) => (p.when === undefined ? p.each : `${p.when}: ${p.each}`),
  youItAnd: (p) => `${p.when}: ${p.bearerIsCaster ? "du" : "det"} og ${p.answer}`,
  youAndAllPartyMembersAreHealed: (p) =>
    `${DROPPED}: du og alle gruppemedlemmer heles med ${p.healed}`,
  composedWhat: (p) => `${DROPPED}: ${p.what}`,
  meleeHitsWithAMeleeAttackHits: (p) =>
    p.weapon === "melee" ? "rammer med et nærkampsangreb" : `rammer med ${NEEDED_WEAPON[p.weapon]}`,
  meleeIsHitByAFoeS: (p) =>
    p.weapon === "melee"
      ? "bliver ramt af en fjendes nærkampsangreb"
      : `bliver ramt af en fjendes angreb med ${NEEDED_WEAPON[p.weapon]}`,
  with3: (p) => `${TRIGGER_WHEN[p.event]} med ${NEEDED_WEAPON[p.weapon]}`,
  youGainEnergy: (p) => `du får ${p.amount} energi`,
  allYourSkillsAreRecharged: () => "alle dine evner genoplades",
  yourPartyIsHealedFor: (p) => `din gruppe heles med ${p.amount}`,
  takeDamage: (p) => `${lowerFirst(p.upTo)} tager ${p.amount} ${damageNoun(p.type)}`,
  areHealedFor: (p) => `${lowerFirst(p.upTo)} heles med ${p.amount}`,
  composedUpToText: (p) => `${lowerFirst(p.upTo)}: ${lowerFirst(p.text)}`,
  ifTargetFoeDiesWhileHexedWith: (p) =>
    p.bearerIsFoe
      ? "hvis målfjenden dør, mens den er forbandet med dette"
      : "hvis en allieret dør, mens den er fortryllet med dette",
  and3: (p) => `${p.who}: ${p.flatMap}`,
  hasASpellInterrupted: () => "får en besværgelse afbrudt",
  isStruckForDamageWhileUsingA: (p) =>
    `bliver ramt af ${damageNamed(p.damageType)} under brug af en evne`,
  takesDamageFromAFoe: (p) => `tager ${damageNamed(p.damageType)} fra en fjende`,
  takesMoreThanDamageFromAFoe: (p) => `tager mere end ${p.minDamage} skade fra en fjende`,
  hasItsHealthDroppedBelowByDamage: (p) => `falder under ${p.healthBelow}% liv på grund af skade`,
  isMoreThanFromYou: (p) => `er mere end ${p.apartBeyond} fra dig`,
  hitsWithAAttack: (p) => `rammer med ${CHAIN_ARTICLED[p.chainRole]}`,
  isHitByAnAttackAAttack: (p) =>
    `bliver ramt af ${p.role === undefined ? "et angreb" : CHAIN_ARTICLED[p.role]} fra sin kaster`,
  blocksAAttack: (p) =>
    `blokerer et ${p.blocked === "melee" ? "nærkamps" : p.blocked === "projectile" ? "projektil" : `${p.blocked}-`}angreb`,
  losesAEnchantment: (p) => `mister en ${p.name}-fortryllelse`,
  hex2: (p) => `${owned(scopeWord(p.scopeAdjective))}forbandelse`,
  appliesAnAToAFoe: (p) => `lægger ${an(compound(p.words))} på en fjende`,
  spell: (p) => (p.type === undefined ? "besværgelse" : typeName(p.type)),
  onAllyAnAllyAFoe: (p) => ` på ${p.targets === "ally" ? "en allieret" : "en fjende"}`,
  castsAnA: (p) => `kaster ${an(compound(p.words))}${p.on}`,
  non: (p) => `ikke-${TYPE_STEM[p.notType]}`,
  elite: () => "elite",
  adrenal: () => "adrenalin",
  skill: () => "evne",
  isTargetedByYour: (p) => {
    const words = skillWords(p.words);
    return `bliver mål for ${isNeuter(words) ? "dit" : "din"} ${words}`;
  },
  on: (p) => (p.targets === undefined ? "" : ` på ${TARGETS_WORDS[p.targets]}`),
  usesAnA: (p) => `bruger ${an(skillWords(p.words))}${p.on}`,
  health2: (p) => `${p.amount} liv`,
  energy3: (p) => `${p.amount} energi`,
  takeDamage2: (p) => `tager ${p.amount} ${damageNoun(p.type)}`,
  loseAllAllS: (p) =>
    `mister ${p.value} ${p.count === 1 ? CATEGORY[p.category].one : CATEGORY[p.category].many}`,
  all2: (p) => `alle ${p.side}`,
  upTo: (p) => `op til ${p.maxTargets} ${p.side}`,
  withinOfThatCreature: (p) =>
    AREA_AROUND_CREATED.get(p.radius) ?? `inden for ${p.radius2} af det væsen`,
  gain: (p) => `får ${p.answer}`,
  youGain: (p) => `${p.when}: ${p.gains ? `du får ${p.answers}` : p.answers}`,
  onIt: () => "på det",
  damageOnIt: (p) => `${p.value}${p.amount} ${damageNoun(p.type)} ${p.perCount}`,
  composedWhenWhat: (p) => `${p.when}: ${p.what}`,
  itsAdjacentAllies: () => "dets allierede helt tæt på",
  itsAlliesWithin: (p) => `dets allierede ${p.area ?? `inden for ${p.radius}`}`,
  itsAdjacentAlliesItsAlliesWithin: (p) =>
    !p.bearerIsFoe ? `${lowerFirst(p.foesWithin)}${p.only}` : p.value,
  bearerBlocksMeleeMeleeProjectile: (p) =>
    p.on === "bearer-blocks-melee" ? "nærkamps" : "projektil",
  whenYouBlockYouAndAlliesAre: (p) =>
    `når du blokerer, heles du og allierede ${p.area} med ${p.amount}`,
  eachBlockCostsYouEnergyOrThis: (p) =>
    `hver blokering koster dig ${p.amount} energi, ellers slutter dette`,
  youGainEnergyForEachSuccessfulAttack: (p) =>
    `du får ${p.amount} energi for hvert blokeret ${p.kind}angreb`,
  wheneverYouBlockAAttackThisWay: (p) =>
    `hver gang du blokerer et ${p.kind}angreb på denne måde, tager angriberen ${p.amount} ${damageNoun(p.type)}`,
  withinOfYouFoes: (p) => `fjender ${withinOfYou(p.radius, p.radius2)}`,
  ifYouBlockAAttackSufferFrom: (p) =>
    `hvis du blokerer et ${p.kind}angreb, lider ${p.foes} af ${p.statusName} i ${p.resolveMagnitudeAtRanks} sekunder`,
  ifYouBlockAAttack: (p) =>
    `hvis du blokerer et ${p.kind}angreb, gælder for ${p.foes}: ${lowerFirst(p.text)}`,
  stealsHealthFromThatFoe: (p) => `stjæler ${p.amount} liv fra den fjende`,
  loses: (p) => `mister ${p.count} ${categoryNoun(p.count2, p.category)}`,
  itTakesDamage: (p) => `det tager ${p.amount} ${damageNoun(p.type)}`,
  takeDamage3: (p) => `${p.splashed} tager ${p.amount} ${damageNoun(p.type)}`,
  thatAttackIsInterruptedAndAnd: (p) => `${p.when}, afbrydes det angreb, og ${p.hurt}`,
  itIsInterruptedAndYouLoseEnergy: (p) =>
    `${p.when}, afbrydes det, og du mister ${p.amount} energi, ellers slutter dette`,
  ofThatSkillSBaseEnergyCost: (p) => `${p.share} af den evnes grundpris i energi`,
  energy4: (p) => `${p.amount} energi`,
  youAreHealedAreHealedIsHealed: (p) => (p.bearerIsCaster && p.length === 0 ? "du heles" : "heles"),
  forOfThatSkillSEnergyCost: (p) => `${p.healed} med ${p.share} af den evnes energipris`,
  forWord: (p) => `${p.healed} med ${p.amount}`,
  plus: () => " plus ",
  youGainGainsPlus: (p) => `${p.bearerIsCaster ? "du får" : "får"} ${p.gains}`,
  theNearestOf: (p) => `den nærmeste af ${p.splashed}`,
  upTo2: (p) => `op til ${p.maxTargets} ${p.splashed}`,
  itAndLoseEnergy: (p) => `det og ${p.others} mister ${p.amount} energi`,
  bearerFoesFoesOtherFoes: (p) => (p.to === "bearer-foes" ? "fjender" : "andre fjender"),
  inTheAreaSufferItToo: (p) => `${p.who} i området rammes også`,
  ifASpellItThatSkill: (p) =>
    p.spellsOnly ? "hvis det er en besværgelse, indtager den" : "den evne indtager",
  takesThisSkillSSlotForSeconds: (p) => `${p.which} denne evnes plads i ${p.seconds} sekunder`,
  youEnterTheSameStance: () => "du går ind i den samme kampstilling",
  youLoseEnergyOrThisEnds: (p) => `du mister ${p.amount} energi, ellers slutter dette`,
  thatAttackIsInterrupted: (p) => `${p.when}, afbrydes det angreb`,
  takes: (p) => `tager ${p.dealt} ${p.when}`,
  bearerFatalDamageNegatedAnd: (p) =>
    p.on === "bearer-fatal-damage-negated" ? "og" : `${p.when},`,
  theFoeWhoDealtItTakesDamage: (p) =>
    p.then === "og"
      ? `og fjenden, der påførte den, tager ${p.amount} ${damageNoun(p.type)}`
      : `${p.then} tager fjenden, der påførte den, ${p.amount} ${damageNoun(p.type)}`,
  thatAttackerIsHealedFor: (p) => `${p.when}, heles den angriber med ${p.amount}`,
  bearerGainsEnchantmentEnchantmentHexOrEnchantment: (p) =>
    p.on === "bearer-gains-enchantment" ? "fortryllelse" : "forbandelse eller fortryllelse",
  theCasterOfThatTakesDamage: (p) =>
    `${p.when}, tager kasteren af den ${p.gained} ${p.amount} ${damageNoun(p.type)}`,
  theHealerTakesDamage: (p) => `${p.when}, tager helbrederen ${p.amount} ${damageNoun(p.type)}`,
  ofThatTarget: (p) => `${aroundTail(lowerFirst(p.upTo), "det mål")} ${p.what}${p.paid}`,
  healsItsCasterFor: (p) => `heler kasteren med ${p.amount} ${p.when}`,
  itsCasterGainsEnergy: (p) => `kasteren får ${p.amount} energi ${p.when}`,
  theNextSkillYouUseItUses: (p) =>
    `den næste evne, ${p.bearerIsCaster ? "du" : "det"} bruger, tager ${p.seconds} sekunder længere at genoplade`,
  itsCasterStealsHealth: (p) => `kasteren stjæler ${p.amount} liv ${p.when}`,
  theNearestOfTakes: (p) => `den nærmeste af ${p.allies} tager`,
  take: (p) => `${p.allies} tager`,
  upToTake: (p) => `op til ${p.maxTargets} ${p.allies} tager`,
  composedAlliesText: (p) => `${p.allies}: ${lowerFirst(p.text)}`,
  onAFoe: (p) => `${p.when} på en fjende`,
  adjacentToYou: () => "helt tæt på dig",
  withinAroundYou: (p) => aroundYou(p.area ?? `inden for ${p.radius}`),
  otherAdjacentToYouWithinAroundYou: (p) =>
    `${p.includesCentre === true ? SPLASH_SIDE[p.hits] : others(SPLASH_SIDE[p.hits])} ${p.value}`,
  takeDamage4: (p) => `${p.yours}, tager ${p.reached} ${p.amount} ${damageNoun(p.type)}`,
  composedYoursReachedText: (p) => `${p.yours}, ${p.reached}: ${lowerFirst(p.text)}`,
  composedBearerIsCasterSaid: (p) =>
    p.bearerIsCaster ? yourCondition(p.said) : p.said.replace(/^Hvis målet/, "Hvis det"),
  composedWhenConditionText: (p) => `${p.when}, ${p.condition}: ${lowerFirst(p.text)}`,
  bearer: (p) => lowerFirst(p.target === "bearer" ? p.bearer : p.text),
  nextAttackSkill: (p) => `næste angrebsevne: ${p.statusName} ${p.durationSeconds}`,
  nextAttackSkill2: (p) => `næste angrebsevne: ${p.text}`,
  skillTargetAroundItsTarget: (p) => (p.at === "skill-target" ? " (omkring dens mål)" : ""),
  withYourNext: (p) => `med ${yourNextOf(p.next)}${p.around}: ${lowerFirst(p.text)}`,
  costsCostEnergy: (p) => `koster ${p.energyBase} energi`,
  costsCostLessEnergy: (p) => `koster ${p.energyPercentOff} mindre energi`,
  costsCostLessEnergyMinimum: (p) =>
    `koster ${p.energyDiscount} mindre energi (mindst ${p.energyFloor})`,
  costsCostMoreEnergy: (p) => `koster ${p.energySurcharge} mere energi`,
  castsCastInstantly: () => "kastes øjeblikkeligt",
  castsCastFaster: (p) => `kastes ${p.activationMultiplier} hurtigere`,
  takesTakeAsLongToCast: (p) => `tager ${p.activationMultiplier}× så lang tid at kaste`,
  castsCastFaster2: (p) => `kastes ${p.activationSecondsLess} hurtigere`,
  rechargesRechargeFaster: (p) => `genoplades ${p.rechargeFaster} hurtigere`,
  rechargesRechargeSlower: (p) => `genoplades ${p.rechargeSlower} langsommere`,
  lastsLastLongerShorter: (p) =>
    `varer ${p.durationMultiplier} ${p.durationMultiplier2 > 1 ? "længere" : "kortere"}`,
  healsHealLessMoreNotTheDivine: (p) =>
    `heler ${p.value} ${p.healMultiplier < 1 ? "mindre" : "mere"}${p.sparesDivineFavor ? ", men ikke bonussen fra Guddommelig gunst" : ""}`,
  isAreNotEasilyInterrupted: () => "afbrydes ikke let",
  overcastYouBy: (p) => `giver dig ${p.overcastPerUse} overbelastning`,
  andAttack: (p) =>
    `${p.chainRoles
      .replace(/\boff-hand\b/g, CHAIN_STEM["off-hand"])
      .replace(/\bdual\b/g, CHAIN_STEM.dual)
      .replace(/\blead\b/g, CHAIN_STEM.lead)
      .replaceAll(" og ", "- og ")}angreb`,
  attackSkillSkill: (p) =>
    p.weapon !== undefined
      ? `${WEAPON_WORD[p.weapon]}angrebsevne`
      : p.type === undefined
        ? "evne"
        : spaced(p.type),
  hexHexesS: (p) => (p.one ? p.kind : pluralNoun(p.kind)),
  thatTargetsAFoeThatTargetA: () => "rettet mod en fjende",
  thatTargetsYouThatTargetYou: () => "rettet mod dig",
  halfRanged: () => "kortrækkende",
  notFlashEnchantments: (p) => (p.notFlash ? " (ikke lynfortryllelser)" : ""),
  whileHoldingAnItem2: (p) => (p.whileHoldingItem ? "mens du holder en genstand: " : ""),
  nextNext: (p) =>
    p.one ? `${p.whose === "dine" ? "din" : p.whose} næste` : `${p.whose} næste ${p.uses}`,
  cannotBeInterrupted: () => "kan ikke afbrydes",
  cannotBeBlocked: () => "kan ikke blokeres",
  costsLessEnergy: (p) => `koster ${p.energyDiscount} mindre energi`,
  castsInstantly: () => "kastes øjeblikkeligt",
  rechargesInstantly: () => "genoplades øjeblikkeligt",
  s2: (p) => `${p.value} s`,
  takesSLongerToRecharge: (p) => `tager ${p.extraRechargeSeconds} længere at genoplade`,
  yourNextAnd: (p) => `${yourNextOf(p.NEXT_SKILL_KIND)} ${p.does}`,
  youLoseAllEnergyAsItIs: () => "du mister al energi, når den kastes",
  youGainOfItsEnergyCost: (p) => `du får ${p.energyGainOfCost} af dens energipris`,
  itRechargesFaster: (p) => `den genoplades ${p.fraction}% hurtigere`,
  rechargesInstantly2: (p) => `${p.name} genoplades øjeblikkeligt`,
  forYourNextSkill: () => "til din næste evne",
  ifItIsAAnd: (p) => `hvis det er ${an(p.kind)}: ${p.does}`,
  suffer: (p) => `lider af ${p.sufferedWhat}`,
  forWord2: (p) => `${p.statusName} i ${p.durationSeconds} (${p.status})`,
  a: (p) =>
    `${an(CATEGORY[p.category].one).split(" ")[0] ?? "en"} ${compound(p.owners)}-${CATEGORY[p.category].one}`,
  ifItInterruptsASkill: () => "Hvis den afbryder en evne",
  ifThatActionWasASpell: () => "Hvis den handling var en besværgelse",
  ifThatActionWasAnAttack: () => "Hvis den handling var et angreb",
  ifItKillsTheTarget: () => "Hvis den dræber målet",
  ifItResurrects: () => "Hvis den genopliver nogen",
  ifASpiritDiedInThisWay: () => "Hvis en ånd døde på denne måde",
  ifWasRemoved: (p) => `Hvis ${aCategory(p.category)} blev fjernet`,
  ifItRemoves: (p) => `Hvis den fjerner ${aCategory(p.category)}`,
  ifTargetIsBelowHealth: (p) => `Hvis målet er under ${p.fraction}% liv`,
  ifTargetIsAboveHealth: (p) => `Hvis målet er over ${p.fraction}% liv`,
  ifYouHaveLessThanHealth: (p) => `Hvis du har mindre end ${p.fraction}% liv`,
  ifYouHaveLessHealthThanYour: () => "Hvis du har mindre liv end dit kæledyr",
  ifYourPetHasLessHealthThan: () => "Hvis dit kæledyr har mindre liv end dig",
  ifItFollowsOffHandAnOff: (p) => `Hvis den følger ${CHAIN_ARTICLED[p.role]}`,
  ifTargetHas: (p) => `Hvis målet har ${p.filteredCategory}`,
  ifTargetHasOr: (p) => `Hvis målet har ${p.categories}`,
  ifYouHave: (p) => `Hvis du har ${aCategory(p.category)}`,
  ifYouHaveA: (p) =>
    `Hvis du har ${an(CATEGORY[p.category].one).split(" ")[0] ?? "en"} ${p.name}-${CATEGORY[p.category].one}`,
  other: (p) => (p.excluding === undefined ? "" : "andre "),
  ifYouHaveNo: (p) =>
    `Hvis du ikke har ${p.other === "" ? an(CATEGORY[p.category].one) : `andre ${CATEGORY[p.category].many}`}`,
  ifYouHaveNo2: (p) =>
    `Hvis du ikke har ${p.other === "" ? an(`${p.name}-${CATEGORY[p.category].one}`) : `andre ${p.name}-${CATEGORY[p.category].many}`}`,
  ifTargetIsCastingASpellOr: (p) =>
    p.orChant === true
      ? "Hvis målet kaster en besværgelse eller synger en sang"
      : "Hvis målet kaster en besværgelse",
  ifTargetIsUsingASkill: () => "Hvis målet bruger en evne",
  ifTargetHasNoOtherHex: (p) => `Hvis målet ikke har andre ${owned(p.name)}forbandelser`,
  ifTargetIsNotAdjacentToAny: () => "Hvis målet ikke er helt tæt på nogen allierede",
  ifTargetIsNotNearAnyAllies: () => "Hvis målet ikke er i nærheden af nogen allierede",
  ifTargetHasNoAlliesWithin: (p) => `Hvis målet ikke har nogen allierede inden for ${p.radius}`,
  ifTargetIsNearAnyOfYour: () => "Hvis målet er i nærheden af en af dine allierede",
  ifAnyOfYourAlliesIsWithin: (p) => `Hvis en af dine allierede er inden for ${p.radius} af målet`,
  ifTargetIsWithinEarshot: () => "Hvis målet er inden for hørevidde",
  ifTargetIsWithinOfYou: (p) => `Hvis målet er inden for ${p.radius} af dig`,
  ifTargetIsNotMoving: () => "Hvis målet ikke bevæger sig",
  ifTargetIsKnockedDown: () => "Hvis målet er væltet",
  ifTargetIsMoving: () => "Hvis målet bevæger sig",
  ifTargetIsAFoe: () => "Hvis målet er en fjende",
  ifTargetIsMovingFasterThanNormal: () => "Hvis målet bevæger sig hurtigere end normalt",
  ifAnyFoeIsKnockedDownIf: (p) =>
    p.knockedDown === true ? `Hvis en fjende ${p.where} er væltet` : `Hvis en fjende er ${p.where}`,
  ifYouHitOrMoreFoes: (p) => `Hvis du rammer ${p.atLeast} eller flere fjender`,
  ifNumberOrMore: (p) => `Hvis antallet af ${p.countAll} er ${p.atLeast} eller flere`,
  ifAreNoMoreThan: (p) =>
    `Hvis antallet af ${p.countAll} ikke er større end antallet af ${p.countAll2}`,
  ifTargetHas2: (p) => `Hvis målet lider af ${p.statusName}`,
  ifTargetDoesNotHave: (p) => `Hvis målet ikke lider af ${p.statusName}`,
  ifYouHaveMoreEnergyThanTarget: () => "Hvis du har mere energi end målet",
  ifYouHaveLessThanEnergy: (p) => `Hvis du har mindre end ${p.amount} energi`,
  ifYouAreOvercast: () => "Hvis du er overbelastet",
  ifYouWield: (p) => `Hvis du fører ${NEEDED_WEAPON[p.weapon]}`,
  ifYouHoldAShield: () => "Hvis du holder et skjold",
  ifYouAreHoldingAnItem: () => "Hvis du holder en genstand",
  ifTargetHasLessHealthThanYou: () => "Hvis målet har mindre liv end dig",
  ifTargetHasMoreHealthThanYou: () => "Hvis målet har mere liv end dig",
  ifTargetIsAttacking: () => "Hvis målet angriber",
  ifTargetIsNotAttacking: () => "Hvis målet ikke angriber",
  ifTargetIsCastingASpellOr2: () => "Hvis målet kaster en besværgelse eller angriber",
  ifTargetIsASummonedCreature: () => "Hvis målet er et tilkaldt væsen",
  ifNoSpiritIsWithinOfYou: (p) => `Hvis ingen ånd er ${withinOfYou(p.radius, p.radius2)}`,
  ifASpiritIsWithinOfYou: (p) => `Hvis en ånd er ${withinOfYou(p.radius, p.radius2)}`,
  ifYouControlOrFewerS: (p) =>
    `Hvis du kontrollerer ${p.count} eller færre ${p.creature === "spirit" ? "ånder" : p.creature === "minion" ? "undersåtter" : pluralNoun(spaced(p.creature))}`,
  ifASpiritOrACorpseIs: (p) => `Hvis en ånd eller et lig er ${withinOfYou(p.radius, p.radius2)}`,
  ifAnAllyIsDeadWithin: (p) => `Hvis en allieret ${within(p.radius, p.radius2)} er død`,
  ifTargetIsNearACorpseOr: () => "Hvis målet er i nærheden af et lig, eller dets kæledyr er dødt",
  ifTargetIsWithinOfACorpse: (p) =>
    `Hvis målet er inden for ${p.radius} af et lig, eller dets kæledyr er dødt`,
  composedType: (p) => (p.type === undefined ? "" : typeWord(p.type)),
  healthForEachAllyMax: (p) => `, +${p.amount} liv for hver allieret ${p.area} (maks. ${p.max})`,
  allPartyMembers: () => "Alle gruppemedlemmer",
  allItsPartyMembers: () => "Alle dets gruppemedlemmer",
  allAlliedMinions: () => "Alle allierede undersåtter",
  yourOtherMinions: () => "Dine andre undersåtter",
  within2: (p) => `${p.Who} ${p.area ?? `inden for ${p.radius}`}`,
  adjacent: (p) =>
    p.who.startsWith("dine ")
      ? `${capitalize(p.who)} helt tæt på`
      : `${capitalize(p.who)} helt tæt på`,
  nearby: (p) => `${capitalize(p.who)} i nærheden`,
  within3: (p) => (p.area === undefined ? `${p.Who} inden for ${p.radius}` : `${p.Who} ${p.area}`),
  loseThatSame: (p) => `mister ${theSame(CATEGORY[p.category].one)}`,
  loseAllAll: (p) => `mister alle ${categoryNoun("all", p.category)}`,
  onThem: () => "på dem",
  loseOneForEachOnThem: (p) =>
    `mister ${oneOf(CATEGORY[p.category].one)} for ${eachOf(p.countEach)}`,
  lose: (p) => `mister ${countWord(p.count)} ${categoryNoun(p.count2, p.category)}`,
  enchantmentAnA: (p) =>
    p.onlyBearing === undefined ? "" : isNeuter(CATEGORY[p.onlyBearing].one) ? "et" : "en",
  with4: (p) => (p.onlyBearing === undefined ? "" : ` med ${aCategory(p.onlyBearing)}`),
  usingSkills: (p) =>
    p.onlyUsing === undefined ? "" : `, der bruger ${pluralNoun(typeName(p.onlyUsing))}`,
  dead: (p) => (p.dead === true ? `Døde ${lowerFirst(p.living)}` : p.living),
  targetAndCasterAroundYouCasterAround: (p) =>
    `${p.includesCentre === true ? `Målet og ${lowerFirst(p.reached)}` : p.reached}${p.around === "caster" ? " omkring dig" : ""}${p.alsoAround === "caster" ? " omkring målet og dig" : ""}${p.bearing}${p.using}${p.onlyIf}`,
  upTo3: (p) => `Op til ${p.maxTargets} ${lowerFirst(p.who)}`,
  inItsRange: () => "inden for dens rækkevidde",
  inTheArea: () => "i området",
  foes: () => "fjender",
  allEveryoneYouAndAlliesAllies: (p) =>
    p.affects === "all" ? "alle" : p.includesCaster ? "du og allierede" : "allierede",
  enemiesFoesAllEveryoneYouAndAllies: (p) => `${p.value} ${within(p.radius, p.radius2)}`,
  whenSprung: () => "når den udløses",
  after: (p) => `efter ${seconds(p.delaySeconds)}`,
  everyFor: (p) => `med ${seconds(p.everySeconds)} mellemrum i ${seconds(p.count)}`,
  whenItEnds: (p) => `Når den slutter, for ${p.whom}: `,
  springsByItselfAsItsTimeRuns: () => "Udløses af sig selv, når tiden løber ud",
  composedWhoText: (p) => `${capitalize(p.who)}: ${lowerFirst(p.text)}`,
  composedEndingText: (p) => `${p.ending}${lowerFirst(p.text)}`,
  composedConditionText: (p) => `${p.condition}: ${lowerFirst(p.text)}`,
  itsAttacksDealDamage: (p) => `Dens angreb påfører ${p.magnitude} skade`,
  thisSpiritLosesHealth: (p) => `denne ånd mister ${p.magnitude} liv`,
  composedCondition: (p) => `${lowerFirst(p.condition)}: `,
  itsAttacks: (p) => `Dens angreb: ${p.when}${p.what}`,
  health3: (p) => `${p.health} liv`,
  health4: (p) => `${p.health} liv (${p.health2})`,
  level: (p) => `niveau ${p.marked}, `,
  lastsSeconds: (p) => `, varer ${p.durationSeconds} sekunder`,
  composedCountNameLevelTextHealthTextLasts: (p) =>
    `${p.count} ${p.name} (${p.levelText}${p.healthText}${p.lasts})`,
  itsAttacksDealDamage2: (p) => `Dens angreb påfører ${p.value} skade`,
  onlyOneAtATimeANew: () => "Kun én ad gangen: en ny dræber den gamle",
  leavesCorpseCorpsesWhenItDies: (p) => `Efterlader ${p.corpses} lig, når den dør`,
  whenItDiesStandsUpInIts: (p) => `Når den dør, rejser ${p.text} sig i dens sted`,
  listSemicolon: () => "; ",
  inItsRange2: (p) => AREA_TEXT.get(p.radius) ?? "inden for dens rækkevidde",
  composedAffectsWhere: (p) => `${lowerFirst(AURA_WHO[p.affects])} ${p.where}`,
  whenItDiesUnderHealthBeginFor: (p) =>
    `Når den dør, får ${p.who} under ${p.below} liv ${p.statusName} i ${p.duration} sekunder`,
  whenItDiesDeadPartyMembersAre: (p) =>
    `Når den dør, genoplives døde gruppemedlemmer ${p.where} med ${p.health}% liv og ingen energi`,
  damageTakeDamageAreHealedForHealth: (p) =>
    p.effect === "damage" ? `tager ${p.amount} skade` : `heles med ${p.amount} liv`,
  max: (p) => ` (maks. ${p.max})`,
  whenItDiesPerSecondItLived: (p) =>
    `Når den dør: ${p.who} ${p.what} for hvert sekund, den levede${p.max}`,
  everySecondsHealsTheMostHurtNon: (p) =>
    `Med ${p.everySeconds} sekunders mellemrum: heler den mest sårede allierede ${p.where}, der ikke er en ånd, med ${p.heal} liv`,
  whenANonSpiritDiesInIts: () => "Når et væsen, der ikke er en ånd, dør inden for dens rækkevidde",
  nearby2: (p) => AREA_TEXT.get(p.radius) ?? "i nærheden",
  itsConditionsSpreadToEachNonSpirit: (p) =>
    `${p.when}, spredes dens tilstande til hvert væsen ${p.where}, der ikke er en ånd og har en tilstand`,
  eachOfItsTypeInItsRange: (p) =>
    `${p.when}, tager hvert væsen af dens type inden for dens rækkevidde med under ${p.below} liv ${p.damage} skade`,
  holdingAnItem: (p) => (p.onlyWhileHoldingItem ? ", der holder en genstand" : ""),
  composedWhoWhereHoldingStatus: (p) => `${p.who} ${p.where}${p.holding}: ${p.status}`,
  perFoeHit: (p) => (p.perTarget === undefined ? "" : " pr. ramt fjende"),
  forEachMeleeAttackSkillOnYour: (p) =>
    ` for hver nærkampsangrebsevne på din bjælke (højst ${p.max})`,
  withinEarshot: (p) => (p.area === EARSHOT ? EARSHOT : p.area),
  forEverySummonedCreatureYouControlMaximum: (p) =>
    ` for hvert tilkaldt væsen, du kontrollerer ${p.where} (maks. ${p.max} energi)`,
  composedZeroAloneEachText: (p) => (p.zero ? `${p.alone} ${p.each}` : `${p.text}, +${p.each}`),
  maximum: (p) => ` (maks. ${p.max})`,
  forEach: (p) => `for ${eachOf(p.countEach)}${p.max}`,
  pointOfEnergyGained: () => "vundet energipoint",
  pointOfEnergyRestrictedByOvercast: () => "energipoint, som overbelastning spærrer",
  skillDisabledInThisWay: () => "evne, der deaktiveres på denne måde",
  orCasterOnYou: (p) => `${categoryIds(p.categories)} ${p.on === "caster" ? "på dig" : p.onTarget}`,
  ofYourRecharging: (p) => `af dine ${p.rechargingSkillsNoun} under genopladning`,
  pointOfEnergyCasterYouHaveThey: (p) => `energipoint, ${p.on === "caster" ? "du" : "det"} har`,
  orRemoved: (p) => `fjernet ${categoryIds(p.categories)}`,
  orLost: (p) => `mistet ${p.name}-${categoryIds(p.categories)}`,
  enchantmentYouAreMaintaining: () => "fortryllelse, du vedligeholder",
  secondItWasInEffect: () => "sekund, den virkede",
  foeKnockedDown: () => "væltet fjende",
  youHaveEquipped: (p) => `${spaced(p.type)} på din bjælke`,
  adrenalineSkillTheyHave: () => "adrenalinevne, det har",
  foeHit: () => "ramt fjende",
  within4: (p) => `${p.perCountNoun} ${within(p.radius, p.radius2)}`,
  attacksSkillsS: (p) =>
    p.weapon !== undefined
      ? weaponAttacks(p.weapon)
      : p.type === undefined
        ? "evner"
        : pluralNoun(spaced(p.type)),
  casterYourTargetS: (p) => (p.on === "caster" ? "dine" : "målets"),
  s3: (p) => pluralNoun(p.perCountNoun),
  pointOfOvercast: () => "point overbelastning",
  skillDisabled: () => "deaktiveret evne",
  rechargingSkill: () => "evne, der genoplades",
  pointOfEnergy: () => "energipoint",
  removedOr: (p) => `fjernet ${categoryIds(p.categories)}`,
  removedOr2: (p) => `fjernet ${p.name}-${categoryIds(p.categories)}`,
  maintainedEnchantment: () => "vedligeholdt fortryllelse",
  secondHeld: () => "sekund, den holdes",
  adrenalineSkill: () => "adrenalinevne",
  deadAlly: () => "død allieret",
  knockedDownFoeFoe: (p) => (p.knockedDown === true ? "væltet fjende" : "fjende"),
  ally: () => "allieret",
  neverAbove: (p) => `, aldrig over ${p.upTo}`,
  forEachRemoved: (p) =>
    p.toTarget === true || p.perRemoved === undefined
      ? ""
      : ` for hver fjernet ${CATEGORY[p.perRemoved].one}`,
  perPointLost: (p) => (p.perEnergyLost === undefined ? "" : " pr. mistet point"),
  armorPenetration: (p) => ` (${p.armorPenetration}% rustningsgennemtrængning)`,
  dealsDamage2: (p) =>
    `Påfører ${p.magnitude} ${damageNoun(p.type)}${p.perPointLost}${p.penetration}`,
  deals: () => "Påfører",
  damage2: (p) => ` ${damageNoun(p.type)}`,
  composedCountedConditionAmount: (p) => `${p.counted}; ${lowerFirst(p.condition)}: +${p.amount}`,
  gainHealthEqualToThisSpellS: () =>
    "Du får liv svarende til denne besværgelses bonus fra Guddommelig gunst",
  healsIfRelievedOf: (p) => `Heler ${p.amount}, hvis den befries for ${p.name}`,
  healsForOfYourCurrentHealthMaximum: (p) =>
    `Heler ${p.magnitude} af dit nuværende liv (højst ${p.max} liv)`,
  youGainHealth: (p) => `Du får ${p.amount} liv`,
  yourPetGainsHealth: (p) => `Dit kæledyr får ${p.amount} liv`,
  ownerHealsItsOwnerForHealsFor: (p) =>
    p.recipient === "owner" ? `Heler sin ejer med ${p.amount}` : `Heler ${p.amount}`,
  healsForEachRemovedHealsForEach: (p) =>
    p.perRemoved !== undefined
      ? `Heler ${p.amount} for hver fjernet ${CATEGORY[p.perRemoved].one}`
      : p.perDestroyedSpirit === true
        ? `Heler ${p.amount} for hver ødelagt ånd`
        : p.perEnergyLost === true
          ? `${p.recipient === "caster" ? "Du heles med" : "Heler"} ${p.amount} for hvert mistet energipoint`
          : p.perUsedSkillEnergy === true
            ? `Heler ${p.magnitude} af besværgelsens energipris`
            : p.value,
  casterYouGainHeals: (p) => (p.recipient === "caster" ? "Du får" : "Heler"),
  health5: () => " liv",
  casterOnTargetFoeOnThem: (p) => (p.recipient === "caster" ? "på målfjenden" : "på dem"),
  underHealth: (p) => `, under ${p.onlyBelowHealthFraction}% liv`,
  gainOfTheSkillSBaseEnergy: (p) => `Du får ${p.magnitude} af evnens grundpris i energi`,
  targetGainsOwnerYouGainGain: (p) => (p.toTarget === true ? "Målet får" : "Du får"),
  energy5: (p) =>
    `${p.gains} ${p.magnitude} energi${p.perPointLost}${p.perFoeHit}${p.perOwnCreature}${p.perRemoved}`,
  energy6: () => " energi",
  gain2: () => "Du får",
  onTargetFoe: () => "på målfjenden",
  strikeStrikesOfAdrenalineAdrenaline: (p) =>
    p.units ? `${p.magnitude} adrenalinslag` : `${p.magnitude} adrenalin`,
  youGain2: () => "Du får",
  targetTargetGainsGain: (p) => (p.recipient === "target" ? "Målet får" : "Du får"),
  strikesOfAdrenaline: () => " adrenalinslag",
  targetRegainsAllEnergy: () => "Målet får al sin energi tilbage",
  casterYouLoseTargetLoses: (p) => (p.on === "caster" ? "Du mister" : "Målet mister"),
  energy7: (p) => `${p.who} ${p.magnitude} energi`,
  stealsUpToEnergy: (p) => `Stjæler op til ${p.magnitude} energi`,
  stealsUpToHealth: (p) => `Stjæler op til ${p.magnitude} liv`,
  youStealHealth: (p) => `Du stjæler ${p.magnitude} liv`,
  youSacrificeOfYourMaximumHealth: (p) => `Du ofrer ${p.percentOfMax}% af dit maksimale liv`,
  targetFoeLosesHealth: (p) => `Det fjendtlige mål mister ${p.magnitude} liv`,
  targetFoeLoses: () => "Det fjendtlige mål mister",
  youLoseHealth: (p) => `Du mister ${p.magnitude} liv`,
  forEachEnchantmentRemoved: (p) => `${p.lose} for hver fjernet ${p.whose}-fortryllelse`,
  loseAllButHealth: (p) => `Du mister alt liv undtagen ${p.magnitude}`,
  transferOfYourConditionsToFoes: (p) =>
    `Overfører ${p.magnitude} af dine tilstande til ${lowerFirst(p.foesWithin)}`,
  max2: (p) => (p.maxSeconds === undefined ? "" : ` (maks. ${seconds(p.maxSeconds)})`),
  withTheTimeEachHasLeft: () => "hver med den tid, den har tilbage",
  withMoreTime: (p) => `med ${p.extend}% mere tid${p.max}`,
  foesGetTheTargetSConditionsWith: (p) => `${p.foesWithin} får målets tilstande, ${p.value}`,
  loseYourHealthHealForOfIt: (p) =>
    `Du mister ${share(p.fractionOfCurrent)} af dit liv; du heles med ${p.magnitude}% af det`,
  whoeverOfYouAndTargetFoeHas: () =>
    "Den af dig og målfjenden, der har mest liv, mister halvdelen af forskellen; den anden får lige så meget",
  stacksOnceForEachOnThem: (p) => `. Lægges sammen én gang for ${eachOf(p.countEach)}`,
  stacksOnceForEachOnThem2: (p) => p.status + p.value,
  forWord3: (p) => `I ${p.durationSeconds}: ${p.what}`,
  forEachHexRemoved: (p) => ` for hver fjernet ${p.name}-forbandelse)`,
  stackingOnceForEachOnThem: (p) => `, lagt sammen én gang for ${eachOf(p.countEach)}`,
  appliesCasterToYouForUntilIt: (p) =>
    `Påfører ${p.on === "caster" ? "dig " : ""}${p.statusName} ` +
    (p.ends ? `i ${p.statusDuration} ` : "indtil det slutter ") +
    `(${p.status}` +
    p.value +
    p.value2,
  composedStatusNameDurationSeconds: (p) => `${p.statusName} (${p.durationSeconds})`,
  appliesOneOfAtRandom: (p) => `Påfører én af følgende, valgt tilfældigt: ${p.choices}`,
  maintainedCasterOnYouEnergyRegenerationWhile: (p) =>
    `Vedligeholdt${p.on === "caster" ? " på dig" : ""}: −1 energiregeneration, så længe det varer. ` +
    `${capitalize(p.what)}.`,
  losesThatSame: (p) => `Mister ${theSame(CATEGORY[p.category].one)}`,
  casterLoseRemoves: (p) => (p.from === "caster" ? "Du mister" : "Fjerner"),
  oneForEachRemovedMax: (p) =>
    `${p.verb} ${oneOf(CATEGORY[p.category].one)} for hver fjernet ${CATEGORY[p.category2].one} (maks. ${p.max})`,
  oneForEachOnTarget: (p) =>
    `${p.verb} ${oneOf(CATEGORY[p.category].one)} for ${eachOf(p.countEach)}`,
  lose2: (p) =>
    `Du mister ${countWord(p.count)} ${owned(p.whose)}${categoryNoun(p.count2, p.category)}`,
  endsTheTargetSStance: () => "Afslutter målets kampstilling",
  forEachSpiritWithinOfIt: (p) =>
    ` for hver ånd ${AREA_AROUND_TARGET.get(p.near) ?? `inden for ${p.near2} af målet`}`,
  numberUpTo: (p) => (typeof p.count === "number" && p.count > 1 ? "op til " : ""),
  and4: (p) => (p.orCategory === undefined ? "" : ` og ${categoryNoun(p.count, p.orCategory)}`),
  removes: (p) =>
    `Fjerner ${p.upTo}${countWord(p.count)} ${owned(p.whose)}${categoryNoun(p.count2, p.category)}${p.and}${p.perSpirit}`,
  interruptsTheTargetSSpellIfThey: () =>
    "Afbryder målets besværgelse, hvis det er i gang med at kaste en",
  interruptsTheTargetSSpellOrChant: () =>
    "Afbryder målets besværgelse eller sang, hvis det er i gang med en",
  skillInterruptsTheTargetSSkillIf: (p) =>
    p.only === "skill"
      ? "Afbryder målets evne, hvis det er i gang med at bruge en"
      : "Afbryder målets handling: en evne eller et angreb",
  youAreKnockedDownFor: (p) => `Du væltes i ${seconds(p.durationSeconds)}`,
  knocksDownFor: (p) => `Vælter i ${seconds(p.durationSeconds)}`,
  shadowStepsToTheTarget: () => "Skyggespringer til målet",
  youAndTheTargetShadowStepTo: () => "Du og målet skyggespringer til hinandens plads",
  corpseTeleportsYouToThatCorpseShadow: (p) =>
    p.to === "corpse"
      ? "Teleporterer dig til det lig"
      : "Skyggespringer til et sted i nærheden, direkte væk fra dit mål",
  health6: (p) => `${p.percent}% liv`,
  upToYourCurrentHealthYourHealth: (p) =>
    p.casterLosesFractionOfCurrent === 0
      ? "op til dit nuværende liv"
      : `dit liv (efter du har mistet ${share(p.casterLosesFractionOfCurrent)} af det)`,
  perPartyMemberWithin: (p) => ` pr. gruppemedlem ${within(p.radius, p.radius2)}`,
  casterAndTeleportsTheTargetToYou: (p) =>
    p.at === "caster" ? ", og teleporterer målet til dig" : "",
  returnsTheTargetToLifeWithAnd: (p) =>
    `Genopliver målet med ${p.healthText} og ${p.energy}% energi${p.per}${p.teleport}`,
  returnsEveryDeadAlliedPetToLife: (p) =>
    `Genopliver alle døde allierede kæledyr ${p.where} med ${p.health}% liv`,
  youLoseAllYourRemainingEnergy: () => "Du mister al din resterende energi",
  youGainFor: (p) => `Du får ${p.statusName} i ${seconds(p.durationSeconds)} (${p.status})`,
  yourPetGainsFor: (p) => `Dit kæledyr får ${p.statusName} i ${p.duration} (${p.status})`,
  yourPetMovesToYourTargetAnd: () => "Dit kæledyr løber hen til dit mål og angriber det",
  teleportsTargetToYou: () => "Teleporterer målet til dig",
  destroysTargetAlliedSpirit: () => "Ødelægger den allierede ånd, du sigter på",
  destroysTargetMinion: () => "Ødelægger den undersåt, du sigter på",
  nearestSpiritLosesHealthTargetAllyIs: (p) =>
    `Den nærmeste ånd mister ${p.magnitude} liv; ` +
    `den allierede, du sigter på, heles med ${p.healPerPoint} pr. point`,
  nearestSpiritLosesAllEnergyYouGain: (p) =>
    `Den nærmeste ånd mister al sin energi; du får ${p.magnitude}% af den`,
  itsOwnerGainsHealthEqualToThe: () => "Dens ejer får liv svarende til den skade, den påfører",
  destroysEveryAlliedSpiritWithin: (p) =>
    `Ødelægger alle allierede ånder ${within(p.radius, p.radius2)}`,
  thisSkillRecharges: () => "Denne evne genoplades",
  secondsFaster: () => " sekunder hurtigere",
  thisSkillRechargesInstantly: () => "Denne evne genoplades øjeblikkeligt",
  thisSkillRechargesFaster: (p) => `Denne evne genoplades ${p.fraction}% hurtigere`,
  usedSkillThatSkillRechargesInstantlyThis: (p) =>
    p.of === "used-skill"
      ? "Den evne genoplades øjeblikkeligt"
      : "Denne evne genoplades øjeblikkeligt",
  loseAllAdrenaline: () => "Du mister al adrenalin",
  rechargesAllYourOtherSkills: () => "Genoplader alle dine andre evner",
  rechargesAllYourStances: () => "Genoplader alle dine kampstillinger",
  rechargesAllYourOtherSkills2: (p) =>
    `Genoplader alle dine andre ${OTHER_SKILLS[p.which] ?? p.which}evner`,
  rechargesAllYour: (p) => `Genoplader alle dine ${p.rechargedKind}`,
  allOfYourSpiritsDie: () => "Alle dine ånder dør",
  summonsPlusOnePerCorpseExploited: (p) =>
    `Tilkalder ${p.text}` + (p.perExploitedCorpse === true ? ", plus én pr. udnyttet lig" : ""),
  setsATrap: () => "Sætter en fælde",
  pulseTargetCreatesASymbolMarksThe: (p) =>
    p.kind === "pulse"
      ? p.anchor === "target"
        ? "Skaber et symbol"
        : "Markerer jorden"
      : p.anchor === "corpse"
        ? "Skaber en brønd"
        : "Skaber et værn",
  forSeconds: (p) => `${p.what} ${p.where} i ${p.magnitude} sekunder`,
  seconds3: (p) => `${p.magnitude} sekunder`,
  forEachSignetYouHaveEquipped: (p) =>
    p.perOwnSignet === true ? " for hvert signet, du har på bjælken" : "",
  allOfTheTargetSSkillsAre: (p) => `Alle målets evner deaktiveres i ${p.time}`,
  theTargetSEliteSkillIsDisabled: (p) => `Målets eliteevne deaktiveres i ${p.time}`,
  oneOfTheTargetSSpellsAt: (p) => `En tilfældig af målets besværgelser deaktiveres i ${p.time}`,
  allOfTheTargetSAttackSkills: (p) => `Alle målets angrebsevner deaktiveres i ${p.time}`,
  theInterruptedSkillIsDisabledFor: (p) =>
    `Den afbrudte evne deaktiveres i ${p.time}${p.perSignet}`,
  centreInterruptedHoldingThatSkillHaveIt: (p) =>
    p.which === "centre-interrupted"
      ? `der har den evne, får den deaktiveret i ${p.time}`
      : `Den evne og alle evner med samme egenskab deaktiveres i ${p.time}`,
  thisSkillBecomesTheOneYouRemoved: (p) =>
    `Denne evne bliver til den, du fjernede, i ${p.seconds} sekunder`,
  thisSkillBecomesThatRandomSpellSpell: (p) =>
    `Denne evne bliver til ${p.which === "random-spell" ? "den besværgelse" : "den evne"} lige så længe`,
  thisSkillBecomesItsTargetSNon: (p) =>
    `Denne evne bliver til målets eliteevne, der ikke er en skikkelse, i ${p.magnitude} sekunder`,
  takeControlOfTargetEnemySpirit: () => "Du overtager den fjendtlige ånd, du sigter på",
  becomeYourMinionsWhileYouBear: (p) => `Bliver dine undersåtter, så længe du bærer ${p.name}`,
  targetMinionWithAMasterBecomesMasterless: (p) =>
    `En målundersåt med en herre bliver herreløs; en herreløs bliver din og heles med ${p.magnitude} liv`,
  leadCountsAsALeadAttackCounts: (p) =>
    p.role === "lead" ? "Tæller som et åbningsangreb" : "Tæller som et venstrehåndsangreb",
  targetSuffersOvercast: (p) => `Målet får ${p.magnitude} overbelastning`,
  thisSkillThisSkillThatSkill: (p) => (p.of === "this-skill" ? "Denne evne" : "Den evne"),
  forEachRemoved2: (p) =>
    p.perRemoved === undefined ? "" : ` for hver fjernet ${CATEGORY[p.perRemoved].one}`,
  takesSecondsLongerToRecharge: (p) =>
    `${p.which} tager ${p.magnitude} sekunder længere at genoplade${p.each}`,
  that: (p) => `, der ${p.onlyIf}`,
  ifItStrikesAFoe: (p) => `Hvis den rammer en fjende${p.whom}: ${lowerFirst(p.text)}`,
  from: (p) => `${p.text} fra ${p.from}`,
  takeDamageForEachPointOfEnergy: (p) =>
    `tager ${p.amount} ${damageNoun(p.type)}` +
    (p.perEnergyLost === undefined ? "" : " for hvert mistet energipoint"),
  areInterruptedAreInterruptedIfCasting: (p) =>
    p.only === undefined ? "afbrydes" : "afbrydes, hvis de er i gang med at kaste",
  areKnockedDownForS: (p) => `væltes i ${p.durationSeconds} s`,
  foesFoeCreaturesGain: (p) =>
    p.hits === "foes" || p.hits === "foe-creatures" ? p.suffered : `får ${p.sufferedWhat}`,
  gainHealthEqualToThisSpellS2: () =>
    "får liv svarende til denne besværgelses bonus fra Guddommelig gunst",
  gain3: (p) => `får ${healedAmount(p.text)}`,
  gainHealth: (p) => `får ${p.amount} liv`,
  loseHealth: (p) => `mister ${p.amount} liv`,
  youFromEach: (p) => `du ${lowerFirst(p.text)} fra hver`,
  transferAllTheirConditionsToYou: () => "overfører alle deres tilstande til dig",
  resurrect: (p) =>
    p.kind === "resurrect"
      ? lowerFirst(p.text).replace(/^genopliver målet/, "genoplives")
      : lowerFirst(p.text),
  and5: (p) => (p.length === 0 ? (p.last ?? "") : `${p.parts} og ${p.last2}`),
  perAlliedMinionsOwnMinionsMinionOne: (p) =>
    `; ${lowerFirst(p.text)} pr. ${p.hits === "allied-minions" || p.hits === "own-minions" ? "undersåt" : "mål"}`,
  per: (p) => ` pr. ${counted(p.perCountNoun)}`,
  damage3: (p) => `${p.amount} ${damageNoun(p.type)}${p.each}`,
  healHealsEnergy: (p) =>
    p.kind === "heal" ? `heler ${p.amount}${p.each}` : `+${p.amount} energi${p.each}`,
  drainsEnergy: (p) => `dræner ${p.magnitude} energi`,
  stealsEnergy: (p) => `stjæler ${p.magnitude} energi`,
  stealsHealth: (p) => `stjæler ${p.magnitude} liv`,
  resurrectsEnergy: (p) => `genopliver, ${p.energy}% energi`,
  resurrectsHealth: (p) => `genopliver, ${p.health}% liv`,
  resurrectsPetsHealth: (p) => `genopliver kæledyr, ${p.health}% liv`,
  healsOfYourHealth: (p) => `heler ${p.percent}% af ${share(p.fractionOfCurrent)} af dit liv`,
  balancesHealthWithTargetFoe: () => "udligner liv med målfjenden",
  allUpTo: (p) => (p.current === p.Infinity ? "alle" : `op til ${p.moving}`),
  andFoesWithinOfIt: (p) =>
    ` og fjender ${AREA_AROUND_TARGET.get(p.copyToFoesWithin) ?? `inden for ${p.copyToFoesWithin2} af målet`}`,
  withOfTheirRemainingDurations: (p) =>
    ` med ${p.durationMultiplier}% af deres resterende varighed`,
  movesConditionsFromFoesWithinOfIt: (p) =>
    `Flytter ${p.count} tilstande${p.lasting} fra fjender ${AREA_AROUND_TARGET.get(p.foesWithin) ?? `inden for ${p.foesWithin2} af målet`} til målet`,
  casterMovesOfYourConditionsToThe: (p) =>
    p.from === "caster"
      ? `Flytter ${p.count === "alle" ? "alle dine" : `${p.count} af dine`} tilstande${p.lasting} til målet${p.copies}`
      : `Flytter ${p.count === "alle" ? "alle målets" : `${p.count} af målets`} tilstande${p.lasting} til dig`,
  youAreHealedForForEach: (p) => `${p.moves}; du heles med ${p.magnitude} for hver`,
  areDisabledForSeconds: (p) => `deaktiveres i ${p.seconds} sekunder`,
  allOfYourSkills: (p) => `Alle dine evner ${p.time}`,
  allOfYourOtherSkills: (p) => `Alle dine andre evner ${p.time}`,
  allOfYourOtherNonAttackSkills: (p) => `Alle dine andre evner, der ikke er angreb, ${p.time}`,
  allOfYourOtherAttackSkillsYour: (p) =>
    p.exceptWeapon === undefined
      ? `Alle dine andre angrebsevner ${p.time}`
      : `Dine angrebsevner, der ikke er ${WEAPON_WORD[p.exceptWeapon]}angreb, ${p.time}`,
  allOfYourNonAttackSkills: (p) => `Alle dine evner, der ikke er angreb, ${p.time}`,
  s4: (p) => pluralNoun(typeName(p.type)),
  yourAnd: (p) => `Dine ${p.types} ${p.time}`,
  allOfYourSpells: (p) => `Alle dine besværgelser ${p.time}`,
  allOfYourOther: (p) => `Alle dine ${p.others ? "andre " : ""}${p.name} ${p.time}`,
  exceptAnd: (p) => (p.length === 0 ? "" : ` undtagen ${p.except}`),
  allOfYourNonSkills: (p) => `Alle dine ikke-${p.name}-evner${p.exceptText} ${p.time}`,
  yourWholeParty: () => "Hele din gruppe",
  composedAffectsWhere2: (p) => `${AREA_WHO[p.affects]} ${p.where}`,
  radius: (p) => `radius ${p.radius}`,
  andAroundYou: (p) =>
    `${TARGET_TEXT[p.target]}, og ${lowerFirst(AREA_WHO[p.affects])} ${aroundYou(p.where)}`,
  range: (p) => `rækkevidde ${p.range}`,
  upTo4: (p) => `op til ${p.maxTargets} ${p.who}`,
  withinOfIt: (p) => AREA_AROUND_TARGET.get(p.radius) ?? `inden for ${p.radius2} af målet`,
  and6: (p) => `${TARGET_TEXT[p.target]}, og ${p.count} ${p.where}`,
  rangeRadius: (p) => `rækkevidde ${p.range}, radius ${p.radius}`,
  free: () => "Gratis",
  adrenaline: (p) => `${p.amount} adrenalin`,
  composedAmount: (p) => ` (${p.amount})`,
  energy8: (p) => `${p.cost} energi${p.base}${p.overcast}`,
  overcast: (p) => `, ${p.overcast} overbelastning`,
  instant: () => "Øjeblikkelig",
  composedActivationBase: (p) => (p.activation === p.base ? p.base : `${p.activation} (${p.base})`),
  dealsNoDamage: () => "Påfører ingen skade",
  dealsOnlyDamageDamage: (p) =>
    p.weaponless
      ? `Påfører kun ${p.bonus} ${damageOf(p.damageType)}`
      : `+${p.bonus} ${damageOf(p.damageType)}`,
  damage4: (p) => `${p.condition}: +${p.more} skade`,
  damageOnThem: (p) => `+${p.amount} skade ${p.perCount}`,
  cannotBeBlocked2: () => "Kan ikke blokeres",
  cannotBeBlocked3: (p) => `${p.condition}: kan ikke blokeres`,
  chanceToMissWithOrLess: (p) =>
    `${p.chance}% chance for at misse med ${p.name} ${p.rank} eller lavere`,
  resultsInACriticalHit: () => "Giver et kritisk træf",
  resultsInACriticalHit2: (p) => `${p.condition}: giver et kritisk træf`,
  hitsUpToAdjacentFoesToo: (p) => `Rammer også op til ${p.cleaveTargets} fjender helt tæt på`,
  hitsEveryAdjacentFoe: (p) => `${p.condition}: rammer alle fjender helt tæt på`,
  armorPenetration2: (p) => `${p.armorPenetration}% rustningsgennemtrængning`,
  ifBlocked: (p) => `Hvis det blokeres: ${lowerFirst(p.text)}`,
  onACriticalHit: (p) => `Ved kritisk træf: ${lowerFirst(p.text)}`,
  ifItFailsToHit: (p) => `Hvis det ikke rammer: ${lowerFirst(p.text)}`,
  asItIsUsed: (p) => `Når den bruges: ${lowerFirst(p.text)}`,
  allYourPreparationsAreRemoved: () => "Alle dine forberedelser fjernes",
  fliesAsFast: (p) => `Flyver ${p.multiplier}× så hurtigt`,
  fliesAsFast2: (p) => `${p.condition}: flyver ${p.multiplier}× så hurtigt`,
  only: (p) => `; ${lowerFirst(p.condition)}, kun 1`,
  eachDealingLessDamage: (p) => `, der hver påfører ${p.value}% mindre skade`,
  strikesTwice: () => "Slår to gange",
  strikesTimes: (p) => `Slår ${p.count} gange`,
  shootsArrowsAtOnce: (p) => `Skyder ${p.count} pile på én gang${p.weaker}${p.fewer}`,
  whileActivating: (p) => `Under aktivering: ${p.status}`,
  easilyInterrupted: () => "Let at afbryde",
  failureChanceWithOrLess: (p) =>
    `${p.chance}% risiko for at mislykkes med ${p.name} ${p.rank} eller lavere`,
  activatesFasterSlower: (p) =>
    `${p.condition}: aktiveres ${p.value}% ${p.multiplier < 1 ? "hurtigere" : "langsommere"}`,
  healthGainFromDivineFavorIsDoubled: () => "Liv fra Guddommelig gunst fordobles",
  projectilesEachCanBeDodged: (p) => `${p.shots} projektiler: hvert kan undviges`,
  aProjectileAtEachFoeEachCan: (p) =>
    p.spread === true
      ? "Et projektil mod hver fjende: hvert kan undviges"
      : "Projektil: kan undviges",
  halfTheNormalRange: () => "Halv normal rækkevidde",
  orSacrificesHealthIfNoneIsNear: (p) =>
    `, eller ofrer ${p.elseSacrificePercent}% liv, hvis der ikke er noget i nærheden`,
  targetExploitsTheCorpseNearestYourTarget: (p) =>
    (p.near === "target"
      ? "Udnytter det lig, der ligger nærmest dit mål"
      : p.all === true
        ? `Udnytter hvert friskt lig ${within(p.radius, p.radius2)}`
        : p.pick === "random"
          ? "Udnytter et tilfældigt lig"
          : "Udnytter det nærmeste lig") + p.value,
  whileOnYourBarAHealthFights: (p) =>
    `Mens den er på din bjælke, kæmper ${an(p.name)} (${p.companionHealth} liv) ved din side`,
  disabledForAfterUse: (p) => `Deaktiveret i ${seconds(p.disabledAfterUseSeconds)} efter brug`,
  takeAllConditionsFromYourAlliesWith: () =>
    "Du tager alle tilstande fra dine allierede, hver med den tid, den har tilbage",
  hitOrMiss: (p) => `${p.text}, uanset om det rammer eller ej`,
  eliteFlash: (p) => {
    const flash = p.flash ? `Lyn${lowerFirst(TYPE_TEXT[p.type])}` : TYPE_TEXT[p.type];
    return p.elite ? `Elite-${lowerFirst(flash)}` : flash;
  },
  moraleBoost: (p) =>
    p.rechargesOnMoraleBoost === true ? "Moralløft" : seconds(p.rechargeSeconds),
  hexHexesS2: (p) => pluralNoun(p.kind),
} satisfies DescribeWords as DescribeWords;
