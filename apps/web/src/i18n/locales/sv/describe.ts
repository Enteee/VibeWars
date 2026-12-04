import { EN_WORDS, type DescribeWords } from "@vibewars/game-core";

/*
 * Swedish description grammar. Terms follow the glossary in ./ui.ts:
 * hex = förbannelse, enchantment = förtrollning, condition = åkomma,
 * spell = besvärjelse, skill = förmåga, foe = fiende, ally = allierad,
 * minion = hantlangare, spirit = ande, pet = husdjur, party = grupp.
 * Nouns are lower case mid-sentence; subordinate clauses keep the verb
 * second ("om målet inte rör sig"), main clauses after a fronted clause
 * are joined with a colon rather than inverted.
 */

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

/** Nouns of the neuter gender ("ett"), matched by their last part. */
const NEUTER = /(rop|eko|sigill|skydd|föremål|lik|svärd|spjut|vapen|husdjur|mål|slag)$/;

function isNeuter(noun: string): boolean {
  const head = noun.trim().split(" ")[0] ?? "";
  return NEUTER.test(head);
}

/** "en förbannelse", "ett rop". */
function withArticle(noun: string): string {
  return `${isNeuter(noun) ? "ett" : "en"} ${noun}`;
}

/** "din förmåga", "ditt sigill". */
function yourOne(noun: string): string {
  return `${isNeuter(noun) ? "ditt" : "din"} ${noun}`;
}

/** "din nästa besvärjelse", "ditt nästa sigill", "dina nästa 3 besvärjelser". */
function yourNextOf(next: string): string {
  if (/^[\d−+]/.test(next)) {
    return `dina nästa ${next}`;
  }
  return `${isNeuter(next) ? "ditt" : "din"} nästa ${next}`;
}

const CATEGORY: Record<Category, { readonly one: string; readonly many: string }> = {
  condition: { one: "åkomma", many: "åkommor" },
  hex: { one: "förbannelse", many: "förbannelser" },
  enchantment: { one: "förtrollning", many: "förtrollningar" },
  stance: { one: "ställning", many: "ställningar" },
  preparation: { one: "förberedelse", many: "förberedelser" },
  glyph: { one: "glyf", many: "glyfer" },
  shout: { one: "rop", many: "rop" },
  chant: { one: "mässning", many: "mässningar" },
  echo: { one: "eko", many: "ekon" },
  "weapon-spell": { one: "vapenbesvärjelse", many: "vapenbesvärjelser" },
  item: { one: "föremålsbesvärjelse", many: "föremålsbesvärjelser" },
  form: { one: "form", many: "former" },
  "skill-effect": { one: "förmågeeffekt", many: "förmågeeffekter" },
  environment: { one: "miljöeffekt", many: "miljöeffekter" },
};

/** Category ids that reach a sentence raw, joined with this file's own "eller". */
function categoryIds(text: string): string {
  return text.replace(
    /\b(skill-effect|weapon-spell|environment|condition|hex|enchantment|stance|preparation|glyph|shout|chant|echo|item|form)\b/g,
    (id) => CATEGORY[id as Category].one,
  );
}

function categoryNoun(count: number | "all", category: Category): string {
  return count === 1 ? CATEGORY[category].one : CATEGORY[category].many;
}

function aCategory(category: Category): string {
  return withArticle(CATEGORY[category].one);
}

/** "någon förbannelse", "något annat rop". */
function anyOther(other: string, noun: string): string {
  const neuter = isNeuter(noun);
  const any = neuter ? "något" : "någon";
  const another = other === "" ? "" : neuter ? "annat " : "annan ";
  return `${any} ${another}${noun}`;
}

const SKILL_NOUN: Readonly<Record<string, string>> = {
  attack: "attack",
  spell: "besvärjelse",
  enchantment: "förtrollning",
  hex: "förbannelse",
  signet: "sigill",
  shout: "rop",
  stance: "ställning",
  preparation: "förberedelse",
  glyph: "glyf",
  chant: "mässning",
  echo: "eko",
  "weapon-spell": "vapenbesvärjelse",
  "nature-ritual": "naturritual",
  "binding-ritual": "bindningsritual",
  ward: "skydd",
  well: "brunn",
  "item-spell": "föremålsbesvärjelse",
  trap: "fälla",
  "pet-attack": "husdjursattack",
  form: "form",
  skill: "förmåga",
  elite: "elitförmåga",
  spirit: "ande",
  minion: "hantlangare",
};

/** A skill type id as its Swedish noun. */
function spaced(word: string): string {
  return SKILL_NOUN[word] ?? word.replaceAll("-", " ");
}

const PLURAL_WORDS: Readonly<Record<string, string>> = {
  nedslagen: "nedslagna",
  död: "döda",
  underhållen: "underhållna",
  borttagen: "borttagna",
  förlorad: "förlorade",
  inaktiverad: "inaktiverade",
  träffad: "träffade",
  hållen: "hållna",
};

const PLURAL_ENDINGS: readonly (readonly [RegExp, string])[] = [
  [/hantlangare$/, "hantlangare"],
  [/allierad$/, "allierade"],
  [/ande$/, "andar"],
  [/fiende$/, "fiender"],
  [/attack$/, "attacker"],
  [/ning$/, "ningar"],
  [/ritual$/, "ritualer"],
  [/glyf$/, "glyfer"],
  [/form$/, "former"],
  [/brunn$/, "brunnar"],
  [/eko$/, "ekon"],
  [/effekt$/, "effekter"],
  [/sekund$/, "sekunder"],
  [/varelse$/, "varelser"],
  [/(rop|sigill|skydd|föremål|lik|poäng|husdjur|slag)$/, "$1"],
  [/e$/, "er"],
  [/a$/, "or"],
];

/** A Swedish noun's plural, its leading adjectives agreeing. */
function pluralNoun(phrase: string): string {
  const words = phrase.split(" ");
  // A trailing clause ("som du har") stays; the noun before it is made plural.
  const clause = words.findIndex((word) => word === "som" || word === "på" || word === "i");
  const nounEnd = clause === -1 ? words.length : clause;
  return words
    .map((word, index) => {
      if (index > nounEnd - 1) {
        return word;
      }
      if (index < nounEnd - 1) {
        return PLURAL_WORDS[word] ?? word;
      }
      for (const [ending, plural] of PLURAL_ENDINGS) {
        if (ending.test(word)) {
          return word.replace(ending, plural);
        }
      }
      return word;
    })
    .join(" ");
}

const DAMAGE_STEM: Record<DamageKind, string> = {
  slashing: "hugg",
  piercing: "stick",
  blunt: "trubbig",
  fire: "eld",
  cold: "köld",
  lightning: "blixt",
  earth: "jord",
  chaos: "kaos",
  dark: "mörker",
  holy: "helig",
  shadow: "skugg",
  typeless: "",
};

const ADJECTIVE_STEMS: ReadonlySet<string> = new Set(["trubbig", "helig"]);

function typeWord(type: DamageKind): string {
  return type === "typeless" ? "" : ` ${DAMAGE_STEM[type]}`;
}

/** A damage stem said by `typeWord` put to its noun: "eldskada", "helig skada", "skada". */
function damageOf(stem: string): string {
  const word = stem.trim();
  if (word === "") {
    return "skada";
  }
  if (word in DAMAGE_STEM) {
    return damageNoun(word as DamageKind);
  }
  return ADJECTIVE_STEMS.has(word) ? `${word} skada` : `${word}skada`;
}

function damageNoun(type: DamageKind): string {
  return damageOf(DAMAGE_STEM[type]);
}

/** Damage named by id, the two broad kinds being adjectives. */
function damageNamed(type: DamageKind | "elemental" | "physical"): string {
  return type === "physical"
    ? "fysisk skada"
    : type === "elemental"
      ? "elementär skada"
      : damageNoun(type);
}

const NEEDED_WEAPON: Record<Weapon, string> = {
  axe: "en yxa",
  sword: "ett svärd",
  hammer: "en hammare",
  daggers: "dolkar",
  scythe: "en lie",
  spear: "ett spjut",
  bow: "en båge",
  melee: "ett närstridsvapen",
};

const WEAPON_WORD: Record<Weapon, string> = {
  axe: "yx",
  sword: "svärds",
  hammer: "hammar",
  daggers: "dolk",
  scythe: "lie",
  spear: "spjut",
  bow: "båg",
  melee: "närstrids",
};

function wielding(weapon: Weapon | undefined): string {
  return weapon === undefined ? "" : ` när du bär ${NEEDED_WEAPON[weapon]}`;
}

function weaponAttacks(weapon: Weapon | undefined): string {
  return weapon === undefined ? "attacker" : `${WEAPON_WORD[weapon]}attacker`;
}

function attackSkills(weapon: Weapon | undefined): string {
  return weapon === undefined ? "attackförmågor" : `${WEAPON_WORD[weapon]}attackförmågor`;
}

const CHAIN_NOUN: Record<ChainKind, string> = {
  lead: "inledande attack",
  "off-hand": "sidohandsattack",
  dual: "dubbelattack",
};

const CHAIN_STEM: Readonly<Record<string, string>> = {
  lead: "inlednings",
  "off-hand": "sidohands",
  dual: "dubbel",
};

const TYPE_TEXT: Words["typeText"] = {
  attack: "Attack.",
  spell: "Besvärjelse.",
  enchantment: "Förtrollningsbesvärjelse.",
  hex: "Förbannelsebesvärjelse.",
  signet: "Sigill.",
  shout: "Rop.",
  stance: "Ställning.",
  preparation: "Förberedelse.",
  glyph: "Glyf.",
  chant: "Mässning.",
  echo: "Eko.",
  "weapon-spell": "Vapenbesvärjelse.",
  "nature-ritual": "Naturritual.",
  "binding-ritual": "Bindningsritual.",
  ward: "Skyddsbesvärjelse.",
  well: "Brunnsbesvärjelse.",
  "item-spell": "Föremålsbesvärjelse.",
  trap: "Fälla.",
  "pet-attack": "Husdjursattack.",
  form: "Form.",
  skill: "Förmåga.",
};

function typeName(type: SkillKind): string {
  return lowerFirst(TYPE_TEXT[type].replace(/\.$/, ""));
}

/** A type as the first part of a compound: "förbannelse" in "icke-förbannelse". */
const TYPE_STEM: Record<SkillKind, string> = {
  attack: "attack",
  spell: "besvärjelse",
  enchantment: "förtrollning",
  hex: "förbannelse",
  signet: "sigill",
  shout: "rop",
  stance: "ställning",
  preparation: "förberedelse",
  glyph: "glyf",
  chant: "mässning",
  echo: "eko",
  "weapon-spell": "vapenbesvärjelse",
  "nature-ritual": "naturritual",
  "binding-ritual": "bindningsritual",
  ward: "skydd",
  well: "brunn",
  "item-spell": "föremålsbesvärjelse",
  trap: "fälla",
  "pet-attack": "husdjursattack",
  form: "form",
  skill: "förmåga",
};

const TYPE_NAMES: ReadonlySet<string> = new Set(
  Object.keys(TYPE_TEXT).map((type) => typeName(type as SkillKind)),
);

/**
 * A run of words before a noun said as one Swedish compound:
 * "Necromancer besvärjelse" as "Necromancer-besvärjelse", "elit attack
 * förmåga" as "elitattackförmåga", "icke-förbannelse Mesmer förmåga" as
 * "Mesmer-förmåga som inte är en förbannelse".
 */
function compound(words: string): string {
  const tokens = words
    .trim()
    .split(/\s+/)
    .filter((token) => token !== "")
    .map((token) => (token === "primary" ? "primär" : token === "elemental" ? "elementär" : token));
  let head = tokens.pop() ?? "";
  const before = tokens.at(-1);
  if (head === "förmåga" && before !== undefined && TYPE_NAMES.has(before)) {
    tokens.pop();
    head = before === "attack" ? "attackförmåga" : before;
  }
  const adjectives: string[] = [];
  const clauses: string[] = [];
  let prefix = "";
  for (const token of tokens) {
    const non = /^icke-(.+)$/.exec(token);
    if (non !== null) {
      clauses.push(` som inte är ${withArticle(non[1] ?? "")}`);
    } else if (token === "primär" || token === "elementär") {
      adjectives.push(token);
    } else {
      prefix += /^\p{Lu}/u.test(token) ? `${token}-` : token;
    }
  }
  return `${[...adjectives, `${prefix}${head}`].join(" ")}${clauses.join("")}`;
}

/** A phrase said to its holder: "sin hälsa" as "din hälsa", "på sig" as "på dig". */
function secondPerson(phrase: string): string {
  return phrase
    .replace(/\bsin\b/g, "din")
    .replace(/\bsitt\b/g, "ditt")
    .replace(/\bsina\b/g, "dina")
    .replace(/\bsig\b/g, "dig")
    .replace(/ på det$/, " på dig");
}

/** A `conditionText` whose target is you. */
function yourCondition(text: string): string {
  return text
    .replace(/^Om målet /, "Om du ")
    .replace(/\bdess husdjur\b/g, "ditt husdjur")
    .replace(/\bsin\b/g, "din")
    .replace(/\bsitt\b/g, "ditt")
    .replace(/\bsina\b/g, "dina");
}

/** An `if`'s line said the other way round. */
function negatedText(text: string): string {
  const no = /^Om (målet|du|ditt husdjur) inte (.*)$/.exec(text);
  if (no !== null) {
    return `Om ${no[1] ?? ""} ${no[2] ?? ""}`;
  }
  const less = /^Om (målet|du) har mindre än (.*)$/.exec(text);
  if (less !== null) {
    return `Om ${less[1] ?? ""} har minst ${less[2] ?? ""}`;
  }
  const plain = /^Om (målet|du|ditt husdjur) (.*)$/.exec(text);
  if (plain !== null) {
    return `Om ${plain[1] ?? ""} inte ${plain[2] ?? ""}`;
  }
  const other = /^Om (.*)$/.exec(text);
  return other !== null ? `Om inte ${other[1] ?? ""}` : `Om inte ${lowerFirst(text)}`;
}

/** A share of something: "hälften", "25 %". */
function share(fraction: number): string {
  return fraction === 0.5 ? "hälften" : `${String(Math.round(fraction * 100))} %`;
}

/** `share`, then of what: "hälften av din hälsa", "25 % av din hälsa". */
function shareOfYourHealth(fraction: number): string {
  return `${share(fraction)} av din hälsa`;
}

function damageTaken(multiplier: number): string {
  if (multiplier === 2) {
    return "dubbel";
  }
  if (multiplier === 0.5) {
    return "halv";
  }
  return `${String(Math.round(multiplier * 100))} %`;
}

const TRIGGER_WHEN: Words["triggerWhen"] = {
  "bearer-casts-spell": "kastar en besvärjelse",
  "bearer-attacks": "attackerar",
  "bearer-attack-begins": "attackerar",
  "bearer-uses-skill": "använder en förmåga",
  "bearer-applies-hex": "lägger en förbannelse",
  "bearer-hits": "träffar med en attack",
  "bearer-fails-to-hit": "missar",
  "bearer-takes-physical-damage": "tar fysisk skada",
  "bearer-takes-elemental-damage": "tar elementär skada",
  "bearer-takes-damage": "tar skada",
  "bearer-takes-damage-from-foe": "tar skada eller får liv stulet av en fiende",
  "bearer-health-drops-below": "får sin hälsa sänkt under en gräns av skada",
  "bearer-fatal-damage-negated": "får dödlig skada upphävd",
  "bearer-hit-by-attack": "träffas av en fiendes attack",
  "bearer-targeted-by-foe": "blir mål för en fiendes besvärjelse eller attack",
  "bearer-healed-by-skill": "helas av en förmåga",
  "bearer-blocks-melee": "blockerar en närstridsattack",
  "bearer-blocks-projectile": "blockerar en distansattack",
  "bearer-blocks": "blockerar",
  "bearer-interrupted": "blir avbruten",
  "bearer-knocked-down": "blir nedslagen",
  "bearer-sacrifices-health": "offrar hälsa",
  "bearer-knockdown-prevented": "får en nedslagning stoppad",
  "bearer-gains-hex-or-enchantment": "får en förbannelse eller en förtrollning",
  "bearer-gains-enchantment": "får en förtrollning",
  "bearer-loses-enchantment": "förlorar en förtrollning",
  "bearer-loses-condition": "blir av med en åkomma",
  "bearer-creates-creature": "skapar en varelse",
  "bearer-gains-condition": "får en ny åkomma",
  "bearer-chant-or-shout-ends": "får en mässning eller ett rop avslutat på sig",
  "bearer-energy-empty": "har slut på energi",
  "bearer-energy-drops-empty": "sjunker till 0 energi",
  "source-targets-bearer": "blir mål för din förmåga",
  "source-bearer-apart": "är långt ifrån dig",
  "bearer-dies": "dör",
  ends: "slutar",
  "ends-early": "slutar i förtid",
  expires: "löper ut",
};

/** A radius table in Swedish: the radii are the game's, only the words change. */
function inSwedish(
  table: ReadonlyMap<number, string>,
  swedish: Readonly<Record<string, string>>,
): ReadonlyMap<number, string> {
  return new Map([...table].map(([radius, english]) => [radius, swedish[english] ?? english]));
}

const AREA_TEXT = inSwedish(EN_WORDS.areaText, {
  adjacent: "intill",
  nearby: "i närheten",
  "in the area": "i området",
  "in earshot": "inom hörhåll",
  "in compass range": "inom kompassräckvidd",
});

/** The same radii said of you: "intill dig", "nära dig". */
const AREA_OF_YOU = inSwedish(EN_WORDS.areaText, {
  adjacent: "intill dig",
  nearby: "nära dig",
  "in the area": "i området runt dig",
  "in earshot": "inom hörhåll från dig",
  "in compass range": "inom kompassräckvidd från dig",
});

const AREA_AROUND_TARGET = inSwedish(EN_WORDS.areaAroundTarget, {
  "adjacent to it": "intill målet",
  "nearby it": "nära målet",
  "in the area around it": "i området runt målet",
  "in earshot of it": "inom hörhåll från målet",
});

const AREA_AROUND_CREATED = inSwedish(EN_WORDS.areaAroundCreated, {
  "adjacent to that creature": "intill den varelsen",
  "near that creature": "nära den varelsen",
  "in earshot of that creature": "inom hörhåll från den varelsen",
});

function within(radius: number, radius2: string): string {
  return AREA_TEXT.get(radius) ?? `inom ${radius2}`;
}

function withinOfYou(radius: number, radius2: string): string {
  return AREA_OF_YOU.get(radius) ?? `inom ${radius2} från dig`;
}

const AURA_WHO: Words["auraWho"] = {
  all: "Varelser som inte är andar",
  allies: "Allierade som inte är andar",
  foes: "Fiender som inte är andar",
};

const AREA_WHO: Words["areaWho"] = {
  enemies: "Fiender",
  allies: "Allierade",
  all: "Alla",
};

const SPLASH_SIDE: Words["splashSide"] = {
  foes: "fiender",
  "foe-creatures": "fientliga varelser",
  "foe-minions": "fientliga hantlangare",
  allies: "allierade",
  "non-spirit-allies": "allierade som inte är andar",
  party: "gruppmedlemmar",
  "own-spirits": "dina andar",
  "own-minions": "dina andra hantlangare",
  "allied-minions": "allierade hantlangare",
};

const TARGET_TEXT: Words["targetText"] = {
  self: "Du själv",
  "single-enemy": "En fiende",
  "single-ally": "En allierad",
  "single-other-ally": "En annan allierad",
  "single-any": "Ett valfritt mål",
  "single-dead-ally": "En död allierad",
  "allied-spirit": "En allierad ande",
  "enemy-spirit": "En fientlig ande",
  "enemy-minion": "En fiendes hantlangare",
  "own-minion": "En av dina hantlangare",
  "allied-minion": "En allierad hantlangare",
  "allied-summoned-creature": "En allierad framkallad varelse",
  "single-ally-not-spirit": "En allierad, inte en ande",
  companion: "Ditt husdjur",
  "living-companion": "Ditt levande husdjur",
};

const TARGETS_WORDS: Words["targetsWords"] = {
  ally: "en allierad",
  "other-ally": "en annan allierad",
  foe: "en fiende",
};

const YOUR_NEXT_SKILL = "nästa gång du använder en förmåga";
const NEXT_SKILL = "nästa gång det använder en förmåga";
const DROPPED = "När det släpps";

/** "nästa gång du blockerar en närstridsattack" answered as "om det är en närstridsattack". */
function blockAnswer(text: string): string {
  return text.replace(
    /^nästa gång (?:du|det) blockerar (en|ett) /,
    (_, article: string) => `om det är ${article} `,
  );
}

/** "Angränsande fiender", or after a possessive "Dina andar intill". */
function placed(adjective: string, after: string, who: string): string {
  return /^(dina|din|ditt) /.test(who) ? `${capitalize(who)} ${after}` : `${adjective} ${who}`;
}

/** A "Helar 50" or "Helar med 50" as the bare amount of health. */
function healedAmount(text: string): string {
  const amount = lowerFirst(text).replace(/^helar (?:med )?/, "");
  return amount.includes("hälsa") ? amount : `${amount} hälsa`;
}

/** A profession before a noun, compounded: "Dervish-förtrollning"; none says nothing. */
function owned(whose: string): string {
  return whose.trim() === "" ? "" : `${whose.trim()}-`;
}

/** Joined names before one noun: "Eldmagi- eller Vattenmagibesvärjelse". */
function namesBefore(names: string, noun: string): string {
  const parts = names
    .split(" eller ")
    .map((part) => part.trim())
    .filter((part) => part !== "")
    .map((part) => (part === "elemental" ? "elementär" : part === "primary" ? "primär" : part));
  if (parts.length === 0) {
    return noun;
  }
  if (parts.length === 1 && (parts[0] === "elementär" || parts[0] === "primär")) {
    return `${parts.join("")} ${noun}`;
  }
  return parts
    .map((part, index) => (index === parts.length - 1 ? `${part}-${noun}` : `${part}-`))
    .join(" eller ");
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
        /^Målet förlorar/,
        fromSource ? "du förlorar" : bearerIsFoe ? "det förlorar" : "du förlorar",
      )
      .replace(/som det har/, "som du har"),
  bearerWording: (text, bearerIsCaster) =>
    text
      .replace(/^Målet får/, "det får")
      .replace(/^Målet förlorar/, bearerIsCaster ? "du förlorar" : "det förlorar"),
  ifItWording: (text) => text.replace(/^Om målet/, "Om det"),
  gainWording: healedAmount,
  loseTargetWording: (text) => lowerFirst(text).replace(/^målet förlorar/, "förlorar"),
  stealsWording: (text) => lowerFirst(text),
  returnedWording: (text) => lowerFirst(text).replace(/^återuppväcker målet/, "återuppväcks"),
  yourMinionsWording: (text) => text.replace(/^Dina andra hantlangare/, "Dina hantlangare"),
  onlyIfWording: (text) => {
    const match = /^Om målet (.*)$/.exec(text);
    return match === null ? lowerFirst(text) : (match[1] ?? "");
  },
  splashOnlyClause: (condition) =>
    condition === "" ? "" : condition.startsWith("om ") ? `, ${condition}` : ` som ${condition}`,
  eachOfWording: (reached, condition) =>
    condition === ""
      ? reached
      : condition.startsWith("om ")
        ? `${reached}, ${condition}`
        : `var och en av ${reached} som ${condition}`,
  requiresWording: (text) => text.replace(/^Om /, "Bara om "),
  requirementWording: (text) =>
    text.startsWith("Om ") ? `bara ${lowerFirst(text)}` : lowerFirst(text),
  requirementLine: (text) => lowerFirst(text).replace(/\.$/, ""),
  anyOfWording: (texts) => {
    const [first, ...rest] = texts;
    return [first ?? "Aldrig", ...rest.map((text) => text.replace(/^Om /, ""))].join(" eller ");
  },
  allOfWording: (texts) => {
    const [first, ...rest] = texts;
    return [first ?? "Alltid", ...rest.map((text) => text.replace(/^Om /, ""))].join(" och ");
  },
  seconds,
  blockedAttacks: { all: "attacker", melee: "närstridsattacker", projectile: "projektiler" },
  blockedAttack: { all: "attack", melee: "närstridsattack", projectile: "projektil" },
  damageTaken,
  triggerWhen: TRIGGER_WHEN,
  secondPerson,
  arrowsWhen: { "bearer-hits": "träffar", "bearer-fails-to-hit": "missar" },
  chantOrShoutEnds: "varje gång en mässning eller ett rop slutar på det",
  energyEmpty: "om dess energi når 0",
  dropped: DROPPED,
  targetsWords: TARGETS_WORDS,
  nextSkill: NEXT_SKILL,
  yourNextSkill: YOUR_NEXT_SKILL,
  creates: "varje gång du skapar en varelse",
  areaAroundCreated: AREA_AROUND_CREATED,
  nextSkillKind: {
    "attack-skill": ["attackförmåga", "attackförmågor"],
    spell: ["besvärjelse", "besvärjelser"],
    hex: ["förbannelse", "förbannelser"],
    signet: ["sigill", "sigill"],
    "signet-at-foe": ["sigill som riktas mot en fiende", "sigill som riktas mot en fiende"],
    "shout-or-chant": ["rop eller mässning", "rop eller mässningar"],
    any: ["förmåga", "förmågor"],
  },
  lowerFirst,
  aCategory,
  negatedText,
  yourCondition,
  typeWord,
  splashSide: SPLASH_SIDE,
  auraWho: AURA_WHO,
  groundAnchorText: {
    caster: "där du står",
    corpse: "där liket ligger",
    target: "där ditt mål står",
  },
  share,
  categoryNoun,
  weaponText: {
    axe: "Yxattack",
    sword: "Svärdsattack",
    hammer: "Hammarattack",
    daggers: "Dolkattack",
    scythe: "Lieattack",
    spear: "Spjutattack",
    bow: "Bågattack",
    melee: "Närstridsattack",
  },
  chainRoleText: {
    lead: "Inledande attack.",
    "off-hand": "Sidohandsattack.",
    dual: "Dubbelattack.",
  },
  followsText: {
    lead: "Måste följa en inledande attack.",
    "off-hand": "Måste följa en sidohandsattack.",
    dual: "Måste följa en dubbelattack.",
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
  attributes: (p) => `${p.name}-attribut`,
  attributes2: () => "attribut",
  attributePrimaryS: (p) =>
    p.scope === "primary"
      ? "primärt attribut"
      : p.scope === "elemental"
        ? "elementära attribut"
        : `${p.scope}-attribut`,
  setTo: (p) => `${p.scope} satta till ${p.rank}`,
  allAttributes: () => "alla attribut",
  toAllAllAttributes: (p) => `${p.amount} på ${p.value}`,
  renewedWheneverAChantOrShoutEnds: (p) =>
    `förnyas varje gång en mässning eller ett rop slutar på ${p.selfOnly ? "dig" : "det"}`,
  renewedWheneverYouCastItCastsA: (p) =>
    `förnyas varje gång ${p.selfOnly ? "du" : "det"} kastar en besvärjelse`,
  reappliedWheneverYouCastItCastsA: (p) =>
    `läggs på igen varje gång ${p.selfOnly ? "du" : "det"} kastar en besvärjelse på en fiende`,
  renewedWheneverYouTakeItTakesElemental: (p) =>
    `förnyas varje gång ${p.selfOnly ? "du" : "det"} tar elementär skada`,
  renewedWheneverAnEnchantmentOnYouIt: (p) =>
    `förnyas varje gång en förtrollning på ${p.selfOnly ? "dig" : "det"} slutar`,
  gainAdrenalineFasterSlower: (p) =>
    `får adrenalin ${p.shown} ${p.faster > 0 ? "snabbare" : "långsammare"}`,
  onTheBearerExpireFaster: (p) => `${p.what} på bäraren löper ut ${p.stat} snabbare`,
  enchantmentsAndStances: () => "förtrollningar och ställningar",
  enchantments: () => "förtrollningar",
  stances: () => "ställningar",
  yourAttacksAgainstItHaveCriticalChance: (p) =>
    `dina attacker mot det har ${p.criticalChanceBonus} % chans till kritisk träff`,
  armorAgainstYourAttacksWhileItHas: (p) =>
    `${p.armorModifier} rustning mot dina attacker${p.onlyWhileNoOtherHex ? " så länge det inte har någon annan förbannelse" : ""}`,
  youTheBearer: (p) => (p.selfOnly ? "dig" : "bäraren"),
  endsIfYouEndsIfTheBearer: (p) =>
    p.selfOnly ? `slutar om du ${secondPerson(p.phrase)}` : `slutar om bäraren ${p.phrase}`,
  healthDegeneration: (p) => `−${p.healthPips} hälsodegeneration`,
  healthRegeneration: (p) => `+${p.healthPips} hälsoregeneration`,
  healthRegenerationForEachEnchantmentOnYou: (p) =>
    `+${p.pips} hälsoregeneration för varje förtrollning på dig (högst ${p.max})`,
  energyDegeneration: (p) => `−${p.energyPips} energidegeneration`,
  energyRegeneration: (p) => `+${p.energyPips} energiregeneration`,
  healthLostPerSkill: (p) => `−${p.amount} hälsa för varje använd förmåga`,
  healthRegenerationForEachConditionOnYou: (p) =>
    `${p.healthPipsPerCondition} hälsoregeneration för varje åkomma på dig`,
  health: () => "hälso",
  hex: () => "förbannelse",
  energy: () => "energi",
  condition: () => "åkomma",
  regenerationForEachOnYou: (p) => `${p.pips} ${p.what}regeneration för varje ${p.each} på dig`,
  armorWhileWielding: (p) => `${p.sign}${p.armorModifier} rustning${wielding(p.weapon)}`,
  armorWhileNotMoving: (p) => `${p.armorWhileStill} rustning när du står still`,
  healthPerSecondWhileMoving: (p) =>
    `${p.healthPerSecondWhileMoving} hälsa per sekund när du rör dig`,
  healthPerSecond: (p) => `+${p.healthPerSecond} hälsa per sekund`,
  healthPerSecondMoreInEarshotOf: (p) =>
    `+${p.healthPerSecondNearSpirit} hälsa per sekund till inom hörhåll från en ande`,
  spellsCastInEarshotOfASpirit: (p) =>
    `besvärjelser som kastas inom hörhåll från en ande laddas om ${p.faster} % snabbare`,
  chanceToDoubleStrikeWhileWielding: (p) =>
    `+${p.chance} % chans till dubbelslag${wielding(p.weapon)}`,
  armorNotBelow: (p) => `−${p.amount} rustning (inte under ${p.floor})`,
  movesAtSpeed: (p) => `rör sig med ${p.speed} % fart`,
  movesAtSpeedWhileEnchanted: (p) => `rör sig med ${p.speed} % fart när det är förtrollat`,
  speedBoostsHaveNoEffect: () => "farthöjningar har ingen verkan",
  cannotGainAdrenaline: () => "kan inte få adrenalin",
  whenThisEndsYouReturnToWhere: () => "när detta slutar återvänder du dit där du kastade det",
  whenThisEndsYouShadowStepTo: (p) =>
    `när detta slutar tar du ett skuggsteg till den allierade du kastade det på, och alla dina förmågor inaktiveras i ${p.seconds} sekunder`,
  ofAttacksMiss: (p) => `${p.attackMissChance} % av attackerna missar`,
  maximumHealthAtMost: (p) => `−${p.fraction} % maximal hälsa (högst ${p.cap})`,
  maximumHealth: (p) => `+${p.maxHealthBonus} maximal hälsa`,
  maximumHealthPerEnchantment: (p) =>
    `+${p.maxHealthBonusPerEnchantment} maximal hälsa per förtrollning`,
  maximumEnergy: (p) => `+${p.maxEnergyBonus} maximal energi`,
  maximumHealthPerPointOfMaximumEnergy: (p) => `+${p.per} maximal hälsa per poäng maximal energi`,
  yourMinionsDealDamage: (p) => `dina hantlangare orsakar ${p.minionDamageBonus} skada`,
  loseMaximumHealthEachTimeAMinion: (p) =>
    `förlorar ${p.minionHitHealthLossPercent} % maximal hälsa varje gång en av dina hantlangare träffar`,
  conditionsYouWouldReceiveGoToYour: () =>
    "åkommor du skulle få går i stället till din närmaste hantlangare",
  healing: (p) => `${p.more ? "+" : "−"}${p.change} helning`,
  weaponDamage: (p) => `${p.change} % vapenskada`,
  dealsDamage: (p) => `orsakar ${p.more ? "+" : "−"}${p.change} skada`,
  noDeathPenalty: () => "inget dödsstraff",
  whenTheBearerDiesSoDoesIts: () => "när bäraren dör, dör även dess kastare",
  alliesYouResurrectReturnWithHealthAnd: (p) =>
    `allierade du återuppväcker kommer tillbaka med +${p.health} hälsa och +${p.energy} energi`,
  youDieTheBearerDiesWhenIt: (p) =>
    p.selfOnly ? "du dör när det slutar" : "bäraren dör när det slutar",
  leavesAnExploitedCorpse: () => "lämnar ett utnyttjat lik",
  takeFromPhysicalDamage: (p) => `tar ${p.sign}${p.amount} av fysisk skada`,
  elementalDamageTakenIsDamage: (p) =>
    `elementär skada du tar blir ${damageNoun(p.elementalDamageTakenAs)}`,
  physicalDamageTakenIsDamage: (p) =>
    `fysisk skada du tar blir ${damageNoun(p.physicalDamageTakenAs)}`,
  physicalDamageDealtIsDamage: (p) =>
    `fysisk skada du orsakar blir ${damageNoun(p.physicalDamageDealtAs)}`,
  elementalDamageDealtIsDamage: (p) =>
    `elementär skada du orsakar blir ${damageNoun(p.elementalDamageDealtAs)}`,
  takeFromSpiritsAttacks: (p) => `tar ${p.damageFromSpiritAttacks} av andars attacker`,
  attacksAttacksDealDamage: (p) =>
    `${weaponAttacks(p.weapon)} orsakar ${damageNoun(p.attackDamageType)}`,
  attacksHaveArmorPenetration: (p) =>
    `attacker har ${p.attackArmorPenetration} % rustningsgenomträngning`,
  attacksAttacksDealLessMoreDamage: (p) =>
    `${weaponAttacks(p.weapon)} orsakar ${p.amount} ${p.delta < 0 ? "mindre" : "mer"} skada`,
  and: () => " och ",
  immuneToAnd: (p) => `immun mot ${p.names}`,
  setOnFire: () => "antänd",
  or: () => " eller ",
  cannotBeOr: (p) => `kan inte bli ${p.names}`,
  attacksFromAttacks: (p) =>
    `${p.adrenalineGain}${p.adrenalineGainFasterFrom === "attacks" ? " av attacker" : ""}`,
  yourEliteEliteSkillSUse: (p) => `dina ${pluralNoun(spaced(p.skillType))} använder ${p.name}`,
  uses: (p) => `${spaced(p.skillType)} använder`,
  sUse: (p) => `${p.uses} ${pluralNoun(spaced(p.skillType))} använder`,
  yourNext: (p) => `${yourNextOf(p.next)} ${p.name}`,
  spellsTakeAsLongToCast: (p) => `besvärjelser tar ${p.castTimeMultiplier}× så lång tid att kasta`,
  skillsButAttacksTakeAsLongTo: (p) =>
    `förmågor utom attacker tar ${p.skillActivationMultiplier}× så lång tid att aktivera`,
  spellsAreInterruptedByAttacks: () => "besvärjelser avbryts av attacker",
  slowerFaster: (p) => (p.attackDurationMultiplier > 1 ? "långsammare" : "snabbare"),
  attacksWhileWielding: (p) => `attackerar ${p.change} % ${p.way}${wielding(p.weapon)}`,
  conditionsYouApplyLastLongerWhileWielding: (p) =>
    `åkommor du orsakar varar ${p.longer} % längre${wielding(p.weapon)}`,
  enchantmentsYouMaintainCostTheUpkeep: (p) =>
    `förtrollningar du upprätthåller kostar ${p.upkeepMultiplier}× underhållet`,
  spellsThatCauseOvercastCauseMoreAs: (p) =>
    `besvärjelser som orsakar överbelastning orsakar ${p.overcastSurcharge} mer när de fullbordas`,
  arrowsMoveAsFast: (p) => `pilar färdas ${p.projectileSpeedMultiplier}× så snabbt`,
  cannotCastSpells: () => "kan inte kasta besvärjelser",
  cannotAttack: () => "kan inte attackera",
  cannotUseResurrectionSkills: () => "kan inte använda återuppväckningsförmågor",
  cannotBeTheTargetOfEnemySpells: (p) =>
    p.whileCasting
      ? "kan inte bli mål för fientliga besvärjelser medan det kastar besvärjelser"
      : "kan inte bli mål för fientliga besvärjelser",
  cannotBeTheTargetOfSpells: () => "kan inte bli mål för besvärjelser",
  hostileSpellsTargetingYouFail: () => "fientliga besvärjelser riktade mot dig misslyckas",
  attacksAgainstYouMiss: () => "attacker mot dig missar",
  strippedOfAllEnchantmentsAndCannotBe: () =>
    "förlorar alla förtrollningar och kan inte förtrollas",
  cannotBeTheTargetOfEnchantments: () => "kan inte bli mål för förtrollningar",
  cannotUseShoutsOrChants: () => "kan inte använda rop eller mässningar",
  cannotUseSignets: () => "kan inte använda sigill",
  cannotBlockItsCasterSAttacks: () => "kan inte blockera dess kastares attacker",
  cannotBeBlockedByBlindedFoes: () => "kan inte blockeras av förblindade fiender",
  cannotBlock: () => "kan inte blockera",
  renewedForSecondsIfMovingAsIt: (p) =>
    `förnyas i ${p.renewsWhileMoving} sekunder om det rör sig när det skulle sluta`,
  cannotBeKnockedDown: () => "kan inte slås ned",
  cannotBeKnockedDownByAFoe: () => "kan inte slås ned av en fiende",
  endsIfItPreventsAKnockdown: () => "slutar om det stoppar en nedslagning",
  youDoNotSufferExtraDamageFrom: () => "du tar ingen extra skada av en kritisk attack",
  cannotLandCriticalHits: () => "kan inte göra kritiska träffar",
  immuneToCriticalHits: () => "immun mot kritiska träffar",
  spellsHaveDoubleTheDivineFavorBonus: (p) =>
    `${p.attribute}-besvärjelser har dubbel bonus från Gudomlig gunst`,
  attackSkillAttackSkills: (p) =>
    p.once
      ? p.attackSkillsOnly === true
        ? "attackförmåga"
        : { all: "attack", melee: "närstridsattack", projectile: "projektil" }[p.against]
      : p.attackSkillsOnly === true
        ? "attackförmågor"
        : { all: "attacker", melee: "närstridsattacker", projectile: "projektiler" }[p.against],
  whileBelowHealth: (p) => ` under ${p.blockBelowHealth} % hälsa`,
  whileUnderOr: (p) => ` under ${categoryIds(p.value)}`,
  fromFoesUnderOr: (p) => ` från fiender under ${categoryIds(p.value)}`,
  whileAttacking: (p) => (p.blockWhileAttacking ? " medan du attackerar" : ""),
  blocksTheNextChanceToBlock: (p) =>
    p.once
      ? `blockerar nästa ${p.what}${p.attacker}${p.below}${p.under}${p.attacking}`
      : `${p.chance} % chans att blockera ${p.what}${p.attacker}${p.below}${p.under}${p.attacking}`,
  within: (p) => within(p.radius, p.radius2),
  alliesTo: (p) => `allierade ${p.around} ${p.bearer}: ${p.status}`,
  whileWielding: (p) => wielding(p.weapon),
  whileHoldingAWeaponOtherThan: (p) => ` när du håller ett annat vapen än ${NEEDED_WEAPON[p.not]}`,
  againstFoesThatAreNotMoving: (p) =>
    p.criticalChanceBonusVersus === undefined ? "" : " mot fiender som inte rör sig",
  criticalChance: (p) => `${p.chance} % chans till kritisk träff${p.holding}${p.versus}`,
  gainEnergyPerCriticalHit: (p) => `får ${p.energyPerCritical} energi per kritisk träff`,
  wheneverYouSuccessfullyLandACriticalHit: (p) =>
    `varje gång du gör en kritisk träff får du ${p.healthPerCritical} hälsa`,
  refreshesEveryTimeYouLandACritical: () => "förnyas varje gång du gör en kritisk träff",
  theNextTimeYouLandACritical: (p) =>
    p.endsWhenFired ? "nästa gång du gör en kritisk träff" : "varje gång du gör en kritisk träff",
  with: (p) =>
    p.weapon === undefined ? p.critical : `${p.critical} med ${NEEDED_WEAPON[p.weapon]}`,
  removeStatusFromYourTarget: (p) =>
    p.kind === "remove-status"
      ? `${p.when}: ${lowerFirst(p.text)} från ditt mål`
      : `${p.when}: ${lowerFirst(p.text)}`,
  ifOneIsRemovedYouLoseEnergy: (p) =>
    `om en tas bort förlorar du ${p.energyIfRemoved} energi, annars slutar detta`,
  endsAfterIncomingAttackS: (p) =>
    `slutar efter ${p.endsAfterAttacks} ${p.endsAfterAttacks2 === 1 ? "inkommande attack" : "inkommande attacker"}`,
  endsAfterYourNextAttackSHit: (p) =>
    p.endsAfterAttackCount2 === 1
      ? "slutar efter din nästa attack, träff, miss eller blockering"
      : `slutar efter dina nästa ${p.endsAfterAttackCount} attacker, träff, miss eller blockering`,
  noEffectWhileUnderOr: (p) => `ingen verkan under ${categoryIds(p.suppressedWhileUnder)}`,
  yourNextAttackSCannotBeBlocked: (p) =>
    p.unblockableAttacks2 === 1
      ? "din nästa attack kan inte blockeras"
      : `dina nästa ${p.unblockableAttacks} attacker kan inte blockeras`,
  attacksCannotBeBlocked: (p) => `${weaponAttacks(p.weapon)} kan inte blockeras`,
  whileYouWieldAnAWeapon: (p) => `när du bär ett vapen med ${damageNoun(p.weaponDamage)}: ${p.hit}`,
  forEachEnchantmentRemovedSCasterLoses: (p) =>
    `för varje borttagen ${p.name}-förtrollning förlorar kastaren av ${p.name2} ${p.percentOfMax} % maximal hälsa`,
  with2: (p) => (p.weapon === undefined ? "" : ` med ${NEEDED_WEAPON[p.weapon]}`),
  endsAfterHitS: (p) => `slutar efter ${p.count} ${p.count2 === 1 ? "träff" : "träffar"}${p.how}`,
  spellSpells: (p) => (p.one ? "besvärjelse" : `${p.count} besvärjelser`),
  yourNextCostsCostLessEnergy: (p) =>
    `${yourNextOf(p.next)} kostar ${p.costReduction} mindre energi`,
  yourNextRechargesRechargeFaster: (p) =>
    `${yourNextOf(p.next)} laddas om ${p.rechargeFaster} % snabbare`,
  forYourNext: (p) => `för ${yourNextOf(p.next)}`,
  theirProjectilesMoveAsFast: (p) =>
    `deras projektiler färdas ${p.projectileSpeedMultiplier}× så snabbt`,
  noOvercast: () => "ingen överbelastning",
  spreadsToAdjacentCombatants: () => "sprids till angränsande stridande",
  nextAttackSkillDamage: (p) => `nästa attackförmåga: ${p.condition}: +${p.more} skada`,
  attacks: () => "attackerar",
  makesAMeleeAttack: () => "gör en närstridsattack",
  moves: () => "rör sig",
  takesDamage: (p) => `tar ${p.damageTakenMultiplier} skada`,
  takesDamageFromTheNextAttack: (p) =>
    `tar ${damageTaken(p.attackDamageTakenMultiplier)} skada av nästa attack`,
  damageTaken2: (p) => `−${p.damageReduction} skada tagen`,
  damageTakenPerRankOfAtMost: (p) =>
    `−${p.now} skada tagen (${p.perRank} per nivå i ${p.attribute}, högst ${p.max})`,
  damageTakenMoreEachHit: (p) => `−${p.step} skada tagen, ${p.step} mer för varje träff`,
  theNextHitDealsLessDamage: (p) => `nästa träff orsakar ${p.nextDamageReduction} mindre skada`,
  damageTakenWhileCastingS: (p) =>
    `−${p.amount} skada tagen medan du kastar ${pluralNoun(spaced(p.skillType))}`,
  lessDamage: (p) => `${p.value} % mindre ${damageNoun(p.type)}`,
  lessDamageFromFoesWithAHex: (p) =>
    `${p.fraction} % mindre skada från fiender med en ${p.name}-förbannelse`,
  lessDamageFromFoesSufferingFrom: (p) =>
    `${p.fraction} % mindre skada från fiender som lider av ${p.name}`,
  damageTakenFromFoesWithLessHealth: (p) =>
    `−${p.damageReductionFromWeakerFoe} skada tagen från fiender med mindre hälsa`,
  damageTakenFromFoesWithACondition: (p) =>
    `−${p.damageReductionFromConditionedFoe} skada tagen från fiender med en åkomma`,
  lessDamageFromSpells: (p) => `${p.less} % mindre skada från besvärjelser`,
  damageOverInASecondIsHealed: (p) => `skada över ${p.cap} på en sekund helas`,
  physicalItsPhysicalDamageTheDamageIt: (p) =>
    p.from === "physical" ? "dess fysiska skada" : "skadan det tar av attacker",
  whichTakesLessOfIt: (p) => `, som tar ${p.reduction} mindre av den`,
  goesToItsCaster: (p) => `${share(p.fraction)} av ${p.hits} går till dess kastare${p.less}`,
  theDamageYouTakeGoesToYour: (p) =>
    `${share(p.redirectsDamageToMinion)} av skadan du tar går till din närmaste hantlangare`,
  damageFromASingleHitIsCapped: (p) =>
    `skadan från en enskild träff begränsas till ${p.maxDamageFractionPerHit} % av maximal hälsa`,
  eachHitItCapsCostsTheCaster: (p) =>
    `varje träff det begränsar kostar kastaren ${p.casterEnergyPerReduction} energi, och det slutar när kastaren inte kan betala`,
  damageFromASingleAttackIsCapped: (p) =>
    `skadan från en enskild attack begränsas till ${p.attackDamageCapFraction} % av maximal hälsa`,
  lifeStolen: (p) => `−${p.lifeStealReduction} stulet liv`,
  yourHealthSacrificesAreLarger: (p) => `dina hälsooffer är ${p.sacrificeMultiplier} % större`,
  knockdownsLastAtLeastS: (p) => `nedslagningar varar minst ${p.knockdownMinSeconds} s`,
  itsSpiritLosesHealthEachTime: (p) => `dess ande förlorar ${p.sourceLosesHealth} hälsa varje gång`,
  reappliedAsItWouldEndWhileYou: (p) =>
    `läggs på igen när det skulle sluta, så länge ${p.selfOnly ? "du" : "det"} har en annan förbannelse`,
  chantsAndShoutsLastLongerOnIt: (p) => `mässningar och rop varar ${p.longer} % längre på det`,
  attacksDealLessMoreDamage: (p) =>
    `attacker orsakar ${p.attackDamageDelta} ${p.attackDamageDelta2 < 0 ? "mindre" : "mer"} skada`,
  movesFaster: (p) => `rör sig ${p.moveSpeedMultiplier} % snabbare`,
  healthRegenerationDegeneration: (p) =>
    `${p.healthPips} hälso${p.healthPips2 > 0 ? "regeneration" : "degeneration"}`,
  armor: (p) => `${p.armorModifier} rustning`,
  attacksFaster: (p) => `attackerar ${p.value} % snabbare`,
  aOr: (p) => withArticle(categoryIds(p.categories)),
  listComma: () => ", ",
  whileUnderOr2: (p) => `under ${categoryIds(p.under)}: ${p.gains}`,
  once: () => "en gång",
  times: (p) => `${p.stat} gånger`,
  endsAfterItTakesEffect: (p) => `slutar efter att ha verkat ${p.times}`,
  theNextHexFailsAndItsCaster: (p) =>
    `nästa förbannelse misslyckas och dess kastare tar ${p.damage} skada`,
  theNextSpellItCastsAtFoe: (p) =>
    `nästa besvärjelse det kastar på ${p.on === "foe-targeted" ? "en fiende" : "en allierad"} misslyckas: ${p.what}`,
  theNextTouchSkillsUsedAgainstYou: (p) =>
    `de nästa ${p.failsFoeTouchSkills} beröringsförmågorna som används mot dig misslyckas`,
  foesWithinFoes: (p) => (p.area === undefined ? `fiender inom ${p.radius}` : `fiender ${p.area}`),
  moreEachSecond: (p) => `, ${p.growth} mer varje sekund`,
  eachSecondItAndTakeDamage: (p) =>
    `varje sekund tar ${p.hitsBearer ? "det och " : ""}${p.foes} ${p.damage} ${damageOf(p.kind)}${p.more}`,
  second: () => "sekund",
  seconds2: (p) => `${p.every} sekunder`,
  everySecondSeconds: (p) => `varje ${p.value}: ${p.what}`,
  itsSpiritLosesHealthForEachOne: (p) => `dess ande förlorar ${p.amount} hälsa för varje skadad`,
  itsSpiritLosesHealthForEachOne2: (p) => `dess ande förlorar ${p.amount} hälsa för varje helad`,
  everyAttack: () => "varje attack",
  theNextAttack: () => "nästa attack",
  theNextAttacks: (p) => `de nästa ${p.times} attackerna`,
  typelessAsDamage: (p) => (p.type === "typeless" ? "" : ` som ${damageNoun(p.type)}`),
  ofTheDamageOfThatHitIt: (p) =>
    `${p.share} % av skadan från ${p.attacks} som träffar det går tillbaka till angriparen${p.kind}, upp till ${p.max}`,
  eachAttackItLandsHasAChance: (p) =>
    `varje attack det träffar med har ${p.chance} % chans att i stället skada det självt, upp till ${p.max}`,
  theNextDamageOrLifeStealHeals: (p) =>
    `nästa skada eller livsstöld helar i stället lika mycket, upp till ${p.reversesNextDamage}`,
  theNextDamageIsNegatedAndIts: (p) =>
    `nästa skada upphävs och dess källa tar lika mycket i stället, upp till ${p.cap}`,
  meleeAttacksNeitherHitNorFailTo: (p) =>
    `närstridsattacker varken träffar eller missar, utan orsakar i stället ${p.damage} skada var`,
  allDamageHealsForThatMuchInstead: (p) =>
    `all skada helar i stället lika mycket, upp till ${p.cap} per träff`,
  theNextDamageOrLifeStealThat: (p) =>
    `nästa skada eller livsstöld som skulle döda ${p.selfOnly ? "dig" : "det"} upphävs`,
  whenOneAllySIsSpentIt: () => "när en allierads är förbrukad slutar det på alla andra",
  gainMoreStrikeStrikesOfAdrenalinePer: (p) =>
    `får ${p.extraStrikesPerHit} slag adrenalin mer per träff`,
  skillsRechargeFaster: (p) => `förmågor laddas om ${p.skillRechargeFaster} % snabbare`,
  skillsCostMoreLessEnergy: (p) =>
    `förmågor kostar ${p.change} % ${p.change2 > 0 ? "mer" : "mindre"} energi`,
  spellsAndBindingRitualsRechargeFaster: (p) =>
    `besvärjelser och bindningsritualer laddas om ${p.faster} % snabbare`,
  spellsRechargeFaster: (p) => `besvärjelser laddas om ${p.spellRechargeFaster} % snabbare`,
  bindingRitualsRechargeFaster: (p) => `bindningsritualer laddas om ${p.faster} % snabbare`,
  enchantmentsRechargeFaster: (p) => `${p.name}-förtrollningar laddas om ${p.faster} % snabbare`,
  hexTheTargetSYour: (p) => (p.category === "hex" ? "målets" : "dina"),
  skillsHaveArmorPenetration: (p) => `${p.name}-förmågor har ${p.pierce} % rustningsgenomträngning`,
  yourTheBearerSSkillsCannotBe: (p) =>
    `${p.selfOnly ? "dina förmågor" : "bärarens förmågor"} kan inte avbrytas`,
  theNextTimeYouWouldBeInterrupted: () => "nästa gång du skulle avbrytas händer det inte",
  youCannotBeInterruptedEachTimeYou: (p) =>
    `du kan inte avbrytas; varje gång du skulle avbrytas förlorar du ${p.amount} energi, annars slutar detta`,
  youCannotBeInterruptedEachTimeYou2: (p) =>
    `du kan inte avbrytas; varje gång du skulle avbrytas förlorar du 1 ${p.profession}-förtrollning, annars slutar detta`,
  conditionsOnExpireFaster: (p) => `åkommor på ${p.bearer} löper ut ${p.faster} snabbare`,
  hexesOnExpireFaster: (p) => `förbannelser på ${p.bearer} löper ut ${p.faster} % snabbare`,
  theNextHexOnLastsLonger: (p) =>
    `nästa ${compound(`${p.of} förbannelse`)} på ${p.bearer} varar ${p.longer} längre`,
  hexesCastOnTakeAsLongTo: (p) =>
    `förbannelser som kastas på ${p.bearer} tar ${p.times}× så lång tid att kasta`,
  otherAlliesSpellsOnTakeAsLong: (p) =>
    `andra allierades besvärjelser på ${p.bearer} tar ${p.times}× så lång tid att kasta`,
  yourSpellsOnTakeAsLongTo: (p) =>
    `dina besvärjelser på ${p.bearer} tar ${p.times}× så lång tid att kasta`,
  enchantmentsCastOnCostLessEnergyMinimum: (p) =>
    `förtrollningar som kastas på ${p.bearer} kostar ${p.less} mindre energi, minst 1`,
  hitsWithAnAttack: () => "träffar med en attack",
  failsToHit: () => "missar",
  hitsWithAnAttackSkill: () => "träffar med en attackförmåga",
  skillEffectEndsIfYouUseA: (p) =>
    p.selfOnly || p.category === "skill-effect"
      ? "slutar om du använder en förmåga"
      : "slutar om bäraren använder en förmåga",
  endsIfYouUseAnAdrenalSkill: () => "slutar om du använder en adrenalinförmåga",
  endsIfYouUseANonAdrenal: () => "slutar om du använder en förmåga utan adrenalin",
  endsIfYouUseANonSkill: (p) =>
    `slutar om du använder en förmåga som inte är ${withArticle(p.kind)}`,
  endsIfYouUseAnAttackSkill: () => "slutar om du använder en attackförmåga",
  endsIfYouUseASkillOn: () => "slutar om du använder en förmåga på det",
  endsIfYouUseASkillThat: (p) =>
    `slutar om du använder en förmåga som inte är ${withArticle(p.NEXT_SKILL_KIND)}`,
  hexHexedEnchanted: (p) => (p.category === "hex" ? "förbannat" : "förtrollat"),
  becomesOr: (p) => `blir ${p.gained}`,
  theBearerIsDestroyedWhenItExpires: () => "bäraren förintas när det löper ut",
  theMinionsYouItTookBecomeMasterless: (p) =>
    `hantlangarna ${p.selfOnly ? "du" : "det"} tog blir herrelösa när det slutar`,
  whenTheBearerDiesRisesWhereIt: (p) =>
    p.masterless === true
      ? `när bäraren dör reser sig ${p.stands} där den föll, herrelös`
      : `när det dör ställer sig ${p.stands} upp på dess plats`,
  composedKindBoundWhenOn: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.on],
  endsIfItEndsIfYou: (p) =>
    p.onFoe ? `slutar om det ${p.when}` : `slutar om du ${secondPerson(p.when)}`,
  all: (p) => (p.once && p.against === "all" ? blockAnswer(p.text) : p.text),
  whileHoldingAnItem: (p) =>
    p.onlyWhileHoldingItem && !p.holdingSaid ? `${p.stats} när du håller ett föremål` : p.stats,
  composedIndexText: (p) => (p.index === 0 ? p.text : capitalize(p.text)),
  listSentence: () => ". ",
  physicalAttacks: (p) =>
    p.weapon !== undefined
      ? weaponAttacks(p.weapon)
      : p.physicalOnly
        ? "fysiska attacker"
        : "attacker",
  attackSkillsPhysicalAttacks: (p) => (p.attackSkillsOnly ? attackSkills(p.weapon) : p.value),
  foesYourHitGetFor: (p) =>
    `fiender som dina ${p.attacks} träffar får ${p.statusName} i ${p.durationSeconds}`,
  foesYourHitTake: (p) => `fiender som dina ${p.attacks} träffar tar ${p.riderDamage}`,
  foesYourHitLose: (p) =>
    `fiender som dina ${p.attacks} träffar förlorar ${p.count} ${categoryNoun(p.count2, p.category)}`,
  andSoDoFoesAdjacentToThem: (p) => `${p.pop}, och likaså fiender intill dem`,
  stealUpToHealth: (p) => `${p.attacks} stjäl upp till ${p.amount} hälsa`,
  yourPetSAttacksHealYouFor: (p) => `ditt husdjurs attacker helar dig med ${p.amount}`,
  yourInterruptFoesTheyHit: (p) => `dina ${p.attacks} avbryter fiender de träffar`,
  your: (p) => `dina ${p.attacks}: ${p.text}`,
  attackSkillsPhysicalAttacks2: (p) =>
    p.attackSkillsOnly
      ? attackSkills(p.weapon)
      : p.weapon === undefined
        ? "fysiska attacker"
        : weaponAttacks(p.weapon),
  foesThatBlockYourGetFor: (p) =>
    `fiender som blockerar dina ${p.attacks} får ${p.statusName} i ${p.durationSeconds}`,
  foesThatBlockYour: (p) => `fiender som blockerar dina ${p.attacks}: ${lowerFirst(p.text)}`,
  damage: (p) => `${p.amount} ${damageNoun(p.type)}`,
  physical: () => "fysisk",
  elemental: () => "elementär",
  armor2: () => "rustning",
  listSpace: () => " ",
  listColon: () => ": ",
  fullStop: () => ".",
  againstProjectileAttacks: (p) => (p.projectile ? `${p.text} mot distansattacker` : p.text),
  thatAllyIsHealedFor: (p) => `den allierade helas med ${p.amount}`,
  youLoseItsCasterLoses: (p) => (p.bearerIsCaster ? "du förlorar" : "dess kastare förlorar"),
  energy2: (p) => `${p.who} ${p.amount} energi`,
  orSpell: (p) => namesBefore(p.value, "besvärjelse"),
  wheneverYouCastItCastsAnA: (p) =>
    `varje gång ${p.bearerIsCaster ? "du" : "det"} kastar ${withArticle(p.spell)} på en allierad: ${p.value}`,
  composedKindBoundWhenEvent: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.event],
  youOrItOr: (p) => (p.bearerIsCaster ? `du ${p.phrases}` : `det ${p.phrases2}`),
  whenItOrOrAtOnce: (p) =>
    p.length === 0 ? p.death : `när det ${p.others}, eller genast ${p.death}`,
  whenItOr: (p) => `när det ${p.on}`,
  composedBearerIsCaster: (p) => (p.bearerIsCaster ? YOUR_NEXT_SKILL : NEXT_SKILL),
  theNextTime: (p) => `nästa gång ${p.doer}`,
  composedEventWhenOf: (p) =>
    p.event === "bearer-hits" ? "träffar" : p.event === "bearer-fails-to-hit" ? "missar" : p.whenOf,
  wheneverYourArrowsOr: (p) => `varje gång dina pilar ${p.on}`,
  wheneverOnACreatureWithLessHealth: (p) =>
    `varje gång ${p.doer}${p.victimHasLessHealth === undefined ? "" : " på en varelse med mindre hälsa"}`,
  and2: () => " och ",
  andAnd: (p) => (p.when === undefined ? p.each : `${p.when}: ${p.each}`),
  youItAnd: (p) => `${p.when}: ${p.bearerIsCaster ? "du" : "det"} och ${p.answer}`,
  youAndAllPartyMembersAreHealed: (p) =>
    `${DROPPED}: du och alla gruppmedlemmar helas med ${p.healed}`,
  composedWhat: (p) => `${DROPPED}: ${p.what}`,
  meleeHitsWithAMeleeAttackHits: (p) =>
    p.weapon === "melee"
      ? "träffar med en närstridsattack"
      : `träffar med ${NEEDED_WEAPON[p.weapon]}`,
  meleeIsHitByAFoeS: (p) =>
    p.weapon === "melee"
      ? "träffas av en fiendes närstridsattack"
      : `träffas av en fiendes attack med ${NEEDED_WEAPON[p.weapon]}`,
  with3: (p) => `${TRIGGER_WHEN[p.event]} med ${NEEDED_WEAPON[p.weapon]}`,
  youGainEnergy: (p) => `du får ${p.amount} energi`,
  allYourSkillsAreRecharged: () => "alla dina förmågor laddas om",
  yourPartyIsHealedFor: (p) => `din grupp helas med ${p.amount}`,
  takeDamage: (p) => `${lowerFirst(p.upTo)} tar ${p.amount} ${damageNoun(p.type)}`,
  areHealedFor: (p) => `${lowerFirst(p.upTo)} helas med ${p.amount}`,
  composedUpToText: (p) => `${lowerFirst(p.upTo)}: ${lowerFirst(p.text)}`,
  ifTargetFoeDiesWhileHexedWith: (p) =>
    p.bearerIsFoe
      ? "om målet dör medan det är förbannat av detta"
      : "om en allierad dör medan den är förtrollad av detta",
  and3: (p) => `${p.who}, ${p.flatMap}`,
  hasASpellInterrupted: () => "får en besvärjelse avbruten",
  isStruckForDamageWhileUsingA: (p) =>
    `träffas av ${damageNamed(p.damageType)} medan det använder en förmåga`,
  takesDamageFromAFoe: (p) => `tar ${damageNamed(p.damageType)} från en fiende`,
  takesMoreThanDamageFromAFoe: (p) => `tar mer än ${p.minDamage} skada från en fiende`,
  hasItsHealthDroppedBelowByDamage: (p) => `får sin hälsa sänkt under ${p.healthBelow} % av skada`,
  isMoreThanFromYou: (p) => `är mer än ${p.apartBeyond} ifrån dig`,
  hitsWithAAttack: (p) => `träffar med en ${CHAIN_NOUN[p.chainRole]}`,
  isHitByAnAttackAAttack: (p) =>
    `träffas av ${p.role === undefined ? "en attack" : `en ${CHAIN_NOUN[p.role]}`} från sin kastare`,
  blocksAAttack: (p) =>
    `blockerar en ${p.blocked === "melee" ? "närstridsattack" : p.blocked === "projectile" ? "distansattack" : `${p.blocked}attack`}`,
  losesAEnchantment: (p) => `förlorar en ${p.name}-förtrollning`,
  hex2: (p) => `${p.scopeAdjective} förbannelse`,
  appliesAnAToAFoe: (p) => `lägger ${withArticle(compound(p.words))} på en fiende`,
  spell: (p) => (p.type === undefined ? "besvärjelse" : typeName(p.type)),
  onAllyAnAllyAFoe: (p) => ` på ${p.targets === "ally" ? "en allierad" : "en fiende"}`,
  castsAnA: (p) => `kastar ${withArticle(compound(p.words))}${p.on}`,
  non: (p) => `icke-${TYPE_STEM[p.notType]}`,
  elite: () => "elit",
  adrenal: () => "adrenalin",
  skill: () => "förmåga",
  isTargetedByYour: (p) => `blir mål för ${yourOne(compound(p.words))}`,
  on: (p) => (p.targets === undefined ? "" : ` på ${TARGETS_WORDS[p.targets]}`),
  usesAnA: (p) => `använder ${withArticle(compound(p.words))}${p.on}`,
  health2: (p) => `${p.amount} hälsa`,
  energy3: (p) => `${p.amount} energi`,
  takeDamage2: (p) => `tar ${p.amount} ${damageNoun(p.type)}`,
  loseAllAllS: (p) =>
    `förlorar ${p.value} ${p.count === 1 ? CATEGORY[p.category].one : CATEGORY[p.category].many}`,
  all2: (p) => `alla ${p.side}`,
  upTo: (p) => `upp till ${p.maxTargets} ${p.side}`,
  withinOfThatCreature: (p) =>
    AREA_AROUND_CREATED.get(p.radius) ?? `inom ${p.radius2} från den varelsen`,
  gain: (p) => `får ${p.answer}`,
  youGain: (p) => `${p.when}: ${p.gains ? `du får ${p.answers}` : p.answers}`,
  onIt: () => "på det",
  damageOnIt: (p) => `${p.value}${p.amount} ${damageNoun(p.type)} ${p.perCount}`,
  composedWhenWhat: (p) => `${p.when}: ${p.what}`,
  itsAdjacentAllies: () => "dess angränsande allierade",
  itsAlliesWithin: (p) => `dess allierade ${p.area ?? `inom ${p.radius}`}`,
  itsAdjacentAlliesItsAlliesWithin: (p) =>
    !p.bearerIsFoe ? `${lowerFirst(p.foesWithin)}${p.only}` : p.value,
  bearerBlocksMeleeMeleeProjectile: (p) =>
    p.on === "bearer-blocks-melee" ? "närstrids" : "distans",
  whenYouBlockYouAndAlliesAre: (p) =>
    `när du blockerar helas du och allierade ${p.area} med ${p.amount}`,
  eachBlockCostsYouEnergyOrThis: (p) =>
    `varje blockering kostar dig ${p.amount} energi, annars slutar detta`,
  youGainEnergyForEachSuccessfulAttack: (p) =>
    `du får ${p.amount} energi för varje ${p.kind}attack du blockerar`,
  wheneverYouBlockAAttackThisWay: (p) =>
    `varje gång du blockerar en ${p.kind}attack på detta sätt tar angriparen ${p.amount} ${damageNoun(p.type)}`,
  withinOfYouFoes: (p) => `fiender ${withinOfYou(p.radius, p.radius2)}`,
  ifYouBlockAAttackSufferFrom: (p) =>
    `om du blockerar en ${p.kind}attack drabbas ${p.foes} av ${p.statusName} i ${p.resolveMagnitudeAtRanks} sekunder`,
  ifYouBlockAAttack: (p) => `om du blockerar en ${p.kind}attack, ${p.foes}: ${lowerFirst(p.text)}`,
  stealsHealthFromThatFoe: (p) => `stjäl ${p.amount} hälsa från den fienden`,
  loses: (p) => `förlorar ${p.count} ${categoryNoun(p.count2, p.category)}`,
  itTakesDamage: (p) => `det tar ${p.amount} ${damageNoun(p.type)}`,
  takeDamage3: (p) => `${p.splashed} tar ${p.amount} ${damageNoun(p.type)}`,
  thatAttackIsInterruptedAndAnd: (p) => `${p.when}: den attacken avbryts och ${p.hurt}`,
  itIsInterruptedAndYouLoseEnergy: (p) =>
    `${p.when}: den avbryts och du förlorar ${p.amount} energi, annars slutar detta`,
  ofThatSkillSBaseEnergyCost: (p) => `${p.share} av den förmågans grundkostnad i energi`,
  energy4: (p) => `${p.amount} energi`,
  youAreHealedAreHealedIsHealed: (p) => (p.bearerIsCaster && p.length === 0 ? "du helas" : "helas"),
  forOfThatSkillSEnergyCost: (p) => `${p.healed} med ${p.share} av den förmågans energikostnad`,
  forWord: (p) => `${p.healed} med ${p.amount}`,
  plus: () => " plus ",
  youGainGainsPlus: (p) => `${p.bearerIsCaster ? "du får" : "får"} ${p.gains}`,
  theNearestOf: (p) => `den närmaste av ${p.splashed}`,
  upTo2: (p) => `upp till ${p.maxTargets} ${p.splashed}`,
  itAndLoseEnergy: (p) => `det och ${p.others} förlorar ${p.amount} energi`,
  bearerFoesFoesOtherFoes: (p) => (p.to === "bearer-foes" ? "fiender" : "andra fiender"),
  inTheAreaSufferItToo: (p) => `${p.who} i området drabbas också`,
  ifASpellItThatSkill: (p) => (p.spellsOnly ? "om det är en besvärjelse, den" : "den förmågan"),
  takesThisSkillSSlotForSeconds: (p) =>
    `${p.which} tar den här förmågans plats i ${p.seconds} sekunder`,
  youEnterTheSameStance: () => "du intar samma ställning",
  youLoseEnergyOrThisEnds: (p) => `du förlorar ${p.amount} energi, annars slutar detta`,
  thatAttackIsInterrupted: (p) => `${p.when}: den attacken avbryts`,
  takes: (p) => `tar ${p.dealt} ${p.when}`,
  bearerFatalDamageNegatedAnd: (p) =>
    p.on === "bearer-fatal-damage-negated" ? "och" : `${p.when}:`,
  theFoeWhoDealtItTakesDamage: (p) =>
    `${p.then} fienden som orsakade den tar ${p.amount} ${damageNoun(p.type)}`,
  thatAttackerIsHealedFor: (p) => `${p.when}: den angriparen helas med ${p.amount}`,
  bearerGainsEnchantmentEnchantmentHexOrEnchantment: (p) =>
    p.on === "bearer-gains-enchantment" ? "förtrollning" : "förbannelse eller förtrollning",
  theCasterOfThatTakesDamage: (p) =>
    `${p.when}: kastaren av den ${p.gained} tar ${p.amount} ${damageNoun(p.type)}`,
  theHealerTakesDamage: (p) => `${p.when}: helaren tar ${p.amount} ${damageNoun(p.type)}`,
  ofThatTarget: (p) => `${lowerFirst(p.upTo)} av det målet ${p.what}${p.paid}`,
  healsItsCasterFor: (p) => `helar dess kastare med ${p.amount} ${p.when}`,
  itsCasterGainsEnergy: (p) => `dess kastare får ${p.amount} energi ${p.when}`,
  theNextSkillYouUseItUses: (p) =>
    `nästa förmåga ${p.bearerIsCaster ? "du" : "det"} använder tar ${p.seconds} sekunder längre att ladda om`,
  itsCasterStealsHealth: (p) => `dess kastare stjäl ${p.amount} hälsa ${p.when}`,
  theNearestOfTakes: (p) => `den närmaste av ${p.allies} tar`,
  take: (p) => `${p.allies} tar`,
  upToTake: (p) => `upp till ${p.maxTargets} ${p.allies} tar`,
  composedAlliesText: (p) => `${p.allies}: ${lowerFirst(p.text)}`,
  onAFoe: (p) => `${p.when} på en fiende`,
  adjacentToYou: () => "intill dig",
  withinAroundYou: (p) =>
    p.area === undefined ? `inom ${p.radius} runt dig` : `${p.area} runt dig`,
  otherAdjacentToYouWithinAroundYou: (p) =>
    `${p.includesCentre === true ? "" : "andra "}${SPLASH_SIDE[p.hits]} ${p.value}`,
  takeDamage4: (p) => `${p.yours}, ${p.reached} tar ${p.amount} ${damageNoun(p.type)}`,
  composedYoursReachedText: (p) => `${p.yours}, ${p.reached}: ${lowerFirst(p.text)}`,
  composedBearerIsCasterSaid: (p) =>
    p.bearerIsCaster ? yourCondition(p.said) : p.said.replace(/^Om målet/, "Om det"),
  composedWhenConditionText: (p) => `${p.when}, ${lowerFirst(p.condition)}: ${lowerFirst(p.text)}`,
  bearer: (p) => lowerFirst(p.target === "bearer" ? p.bearer : p.text),
  nextAttackSkill: (p) => `nästa attackförmåga: ${p.statusName} ${p.durationSeconds}`,
  nextAttackSkill2: (p) => `nästa attackförmåga: ${p.text}`,
  skillTargetAroundItsTarget: (p) => (p.at === "skill-target" ? " (runt dess mål)" : ""),
  withYourNext: (p) => `med ${yourNextOf(p.next)}${p.around}: ${lowerFirst(p.text)}`,
  costsCostEnergy: (p) => `kostar ${p.energyBase} energi`,
  costsCostLessEnergy: (p) => `kostar ${p.energyPercentOff} mindre energi`,
  costsCostLessEnergyMinimum: (p) =>
    `kostar ${p.energyDiscount} mindre energi (minst ${p.energyFloor})`,
  costsCostMoreEnergy: (p) => `kostar ${p.energySurcharge} mer energi`,
  castsCastInstantly: () => "kastas omedelbart",
  castsCastFaster: (p) => `kastas ${p.activationMultiplier} snabbare`,
  takesTakeAsLongToCast: (p) => `tar ${p.activationMultiplier}× så lång tid att kasta`,
  castsCastFaster2: (p) => `kastas ${p.activationSecondsLess} snabbare`,
  rechargesRechargeFaster: (p) => `laddas om ${p.rechargeFaster} snabbare`,
  rechargesRechargeSlower: (p) => `laddas om ${p.rechargeSlower} långsammare`,
  lastsLastLongerShorter: (p) =>
    `varar ${p.durationMultiplier} ${p.durationMultiplier2 > 1 ? "längre" : "kortare"}`,
  healsHealLessMoreNotTheDivine: (p) =>
    `helar ${p.value} ${p.healMultiplier < 1 ? "mindre" : "mer"}${p.sparesDivineFavor ? ", inte bonusen från Gudomlig gunst" : ""}`,
  isAreNotEasilyInterrupted: () => "avbryts inte lätt",
  overcastYouBy: (p) => `ger dig ${p.overcastPerUse} överbelastning`,
  andAttack: (p) =>
    `${p.chainRoles
      .split(" och ")
      .map((role) => CHAIN_STEM[role] ?? role)
      .join("- och ")}attack`,
  attackSkillSkill: (p) =>
    p.weapon !== undefined
      ? `${WEAPON_WORD[p.weapon]}attackförmåga`
      : p.type === undefined
        ? "förmåga"
        : spaced(p.type),
  hexHexesS: (p) => (p.one ? p.kind : pluralNoun(p.kind)),
  thatTargetsAFoeThatTargetA: () => "som riktas mot en fiende",
  thatTargetsYouThatTargetYou: () => "som riktas mot dig",
  halfRanged: () => "halvräckvidds-",
  notFlashEnchantments: (p) => (p.notFlash ? " (inte blixtförtrollningar)" : ""),
  whileHoldingAnItem2: (p) => (p.whileHoldingItem ? "när du håller ett föremål: " : ""),
  nextNext: (p) =>
    p.whose === "dina"
      ? p.one
        ? "nästa"
        : `nästa ${p.uses}`
      : p.one
        ? `${p.whose} nästa`
        : `${p.whose} nästa ${p.uses}`,
  cannotBeInterrupted: () => "kan inte avbrytas",
  cannotBeBlocked: () => "kan inte blockeras",
  costsLessEnergy: (p) => `kostar ${p.energyDiscount} mindre energi`,
  castsInstantly: () => "kastas omedelbart",
  rechargesInstantly: () => "laddas om omedelbart",
  s2: (p) => `${p.value} s`,
  takesSLongerToRecharge: (p) => `tar ${p.extraRechargeSeconds} längre att ladda om`,
  yourNextAnd: (p) => `${yourNextOf(p.NEXT_SKILL_KIND)} ${p.does}`,
  youLoseAllEnergyAsItIs: () => "du förlorar all energi när den kastas",
  youGainOfItsEnergyCost: (p) => `du får tillbaka ${p.energyGainOfCost} av dess energikostnad`,
  itRechargesFaster: (p) => `den laddas om ${p.fraction} % snabbare`,
  rechargesInstantly2: (p) => `${p.name} laddas om omedelbart`,
  forYourNextSkill: () => "för din nästa förmåga",
  ifItIsAAnd: (p) => `om den är ${withArticle(p.kind)}: ${p.does}`,
  suffer: (p) => `drabbas av ${p.sufferedWhat}`,
  forWord2: (p) => `${p.statusName} i ${p.durationSeconds} (${p.status})`,
  a: (p) => withArticle(compound(`${p.owners} ${CATEGORY[p.category].one}`)),
  ifItInterruptsASkill: () => "Om det avbryter en förmåga",
  ifThatActionWasASpell: () => "Om den handlingen var en besvärjelse",
  ifThatActionWasAnAttack: () => "Om den handlingen var en attack",
  ifItKillsTheTarget: () => "Om det dödar målet",
  ifItResurrects: () => "Om det återuppväcker någon",
  ifASpiritDiedInThisWay: () => "Om en ande dog på detta sätt",
  ifWasRemoved: (p) => `Om ${aCategory(p.category)} togs bort`,
  ifItRemoves: (p) => `Om det tar bort ${aCategory(p.category)}`,
  ifTargetIsBelowHealth: (p) => `Om målet har under ${p.fraction} % hälsa`,
  ifTargetIsAboveHealth: (p) => `Om målet har över ${p.fraction} % hälsa`,
  ifYouHaveLessThanHealth: (p) => `Om du har mindre än ${p.fraction} % hälsa`,
  ifYouHaveLessHealthThanYour: () => "Om du har mindre hälsa än ditt husdjur",
  ifYourPetHasLessHealthThan: () => "Om ditt husdjur har mindre hälsa än du",
  ifItFollowsOffHandAnOff: (p) => `Om det följer en ${CHAIN_NOUN[p.role]}`,
  ifTargetHas: (p) => `Om målet har ${p.filteredCategory}`,
  ifTargetHasOr: (p) => `Om målet har ${p.categories}`,
  ifYouHave: (p) => `Om du har ${aCategory(p.category)}`,
  ifYouHaveA: (p) => `Om du har ${withArticle(`${p.name}-${CATEGORY[p.category].one}`)}`,
  other: (p) => (p.excluding === undefined ? "" : "annan "),
  ifYouHaveNo: (p) => `Om du inte har ${anyOther(p.other, CATEGORY[p.category].one)}`,
  ifYouHaveNo2: (p) =>
    `Om du inte har ${anyOther(p.other, `${p.name}-${CATEGORY[p.category].one}`)}`,
  ifTargetIsCastingASpellOr: (p) =>
    p.orChant === true
      ? "Om målet kastar en besvärjelse eller mässning"
      : "Om målet kastar en besvärjelse",
  ifTargetIsUsingASkill: () => "Om målet använder en förmåga",
  ifTargetHasNoOtherHex: (p) => `Om målet inte har någon annan ${p.name}-förbannelse`,
  ifTargetIsNotAdjacentToAny: () => "Om målet inte står intill någon allierad",
  ifTargetIsNotNearAnyAllies: () => "Om målet inte står nära några allierade",
  ifTargetHasNoAlliesWithin: (p) => `Om målet inte har några allierade inom ${p.radius}`,
  ifTargetIsNearAnyOfYour: () => "Om målet står nära någon av dina allierade",
  ifAnyOfYourAlliesIsWithin: (p) => `Om någon av dina allierade är inom ${p.radius} från målet`,
  ifTargetIsWithinEarshot: () => "Om målet är inom hörhåll",
  ifTargetIsWithinOfYou: (p) => `Om målet är inom ${p.radius} från dig`,
  ifTargetIsNotMoving: () => "Om målet inte rör sig",
  ifTargetIsKnockedDown: () => "Om målet ligger nedslaget",
  ifTargetIsMoving: () => "Om målet rör sig",
  ifTargetIsAFoe: () => "Om målet är en fiende",
  ifTargetIsMovingFasterThanNormal: () => "Om målet rör sig snabbare än normalt",
  ifAnyFoeIsKnockedDownIf: (p) =>
    p.knockedDown === true
      ? `Om någon fiende ${p.where} ligger nedslagen`
      : `Om någon fiende är ${p.where}`,
  ifYouHitOrMoreFoes: (p) => `Om du träffar ${p.atLeast} eller fler fiender`,
  ifNumberOrMore: (p) => `Om antalet ${pluralNoun(p.countAll)} är ${p.atLeast} eller fler`,
  ifAreNoMoreThan: (p) =>
    `Om antalet ${pluralNoun(p.countAll)} inte är fler än ${pluralNoun(p.countAll2)}`,
  ifTargetHas2: (p) => `Om målet lider av ${p.statusName}`,
  ifTargetDoesNotHave: (p) => `Om målet inte lider av ${p.statusName}`,
  ifYouHaveMoreEnergyThanTarget: () => "Om du har mer energi än målet",
  ifYouHaveLessThanEnergy: (p) => `Om du har mindre än ${p.amount} energi`,
  ifYouAreOvercast: () => "Om du är överbelastad",
  ifYouWield: (p) => `Om du bär ${NEEDED_WEAPON[p.weapon]}`,
  ifYouHoldAShield: () => "Om du håller en sköld",
  ifYouAreHoldingAnItem: () => "Om du håller ett föremål",
  ifTargetHasLessHealthThanYou: () => "Om målet har mindre hälsa än du",
  ifTargetHasMoreHealthThanYou: () => "Om målet har mer hälsa än du",
  ifTargetIsAttacking: () => "Om målet attackerar",
  ifTargetIsNotAttacking: () => "Om målet inte attackerar",
  ifTargetIsCastingASpellOr2: () => "Om målet kastar en besvärjelse eller attackerar",
  ifTargetIsASummonedCreature: () => "Om målet är en framkallad varelse",
  ifNoSpiritIsWithinOfYou: (p) => `Om ingen ande är ${withinOfYou(p.radius, p.radius2)}`,
  ifASpiritIsWithinOfYou: (p) => `Om en ande är ${withinOfYou(p.radius, p.radius2)}`,
  ifYouControlOrFewerS: (p) =>
    `Om du styr ${p.count} eller färre ${pluralNoun(spaced(p.creature))}`,
  ifASpiritOrACorpseIs: (p) => `Om en ande eller ett lik är ${withinOfYou(p.radius, p.radius2)}`,
  ifAnAllyIsDeadWithin: (p) => `Om en allierad ligger död ${within(p.radius, p.radius2)}`,
  ifTargetIsNearACorpseOr: () => "Om målet är nära ett lik eller dess husdjur är dött",
  ifTargetIsWithinOfACorpse: (p) =>
    `Om målet är inom ${p.radius} från ett lik eller dess husdjur är dött`,
  composedType: (p) => (p.type === undefined ? "" : typeWord(p.type)),
  healthForEachAllyMax: (p) => `, +${p.amount} hälsa för varje allierad ${p.area} (högst ${p.max})`,
  allPartyMembers: () => "Alla gruppmedlemmar",
  allItsPartyMembers: () => "Alla dess gruppmedlemmar",
  allAlliedMinions: () => "Alla allierade hantlangare",
  yourOtherMinions: () => "Dina andra hantlangare",
  within2: (p) => `${p.Who} ${p.area ?? `inom ${p.radius}`}`,
  adjacent: (p) => placed("Angränsande", "intill", p.who),
  nearby: (p) => `${capitalize(p.who)} i närheten`,
  within3: (p) => (p.area === undefined ? `${p.Who} inom ${p.radius}` : `${p.Who} ${p.area}`),
  loseThatSame: (p) => `förlorar samma ${CATEGORY[p.category].one}`,
  loseAllAll: (p) => `förlorar alla ${categoryNoun("all", p.category)}`,
  onThem: () => "på dem",
  loseOneForEachOnThem: (p) =>
    `förlorar ${isNeuter(CATEGORY[p.category].one) ? "ett" : "en"} ${CATEGORY[p.category].one} för varje ${categoryIds(p.countEach)}`,
  lose: (p) => `förlorar ${p.count} ${categoryNoun(p.count2, p.category)}`,
  enchantmentAnA: (p) =>
    p.onlyBearing === undefined ? "" : isNeuter(CATEGORY[p.onlyBearing].one) ? "ett" : "en",
  with4: (p) => (p.onlyBearing === undefined ? "" : ` med ${aCategory(p.onlyBearing)}`),
  usingSkills: (p) =>
    p.onlyUsing === undefined ? "" : ` som använder ${pluralNoun(TYPE_STEM[p.onlyUsing])}`,
  dead: (p) => (p.dead === true ? `Döda ${lowerFirst(p.living)}` : p.living),
  targetAndCasterAroundYouCasterAround: (p) =>
    `${p.includesCentre === true ? `Målet och ${lowerFirst(p.reached)}` : p.reached}${p.around === "caster" ? " runt dig" : ""}${p.alsoAround === "caster" ? " runt målet och dig" : ""}${p.bearing}${p.using}${p.onlyIf}`,
  upTo3: (p) => `Upp till ${p.maxTargets} ${lowerFirst(p.who)}`,
  inItsRange: () => "inom dess räckvidd",
  inTheArea: () => "i området",
  foes: () => "fiender",
  allEveryoneYouAndAlliesAllies: (p) =>
    p.affects === "all" ? "alla" : p.includesCaster ? "du och allierade" : "allierade",
  enemiesFoesAllEveryoneYouAndAllies: (p) => `${p.value} ${within(p.radius, p.radius2)}`,
  whenSprung: () => "när den utlöses",
  after: (p) => `efter ${seconds(p.delaySeconds)}`,
  everyFor: (p) => `var ${seconds(p.everySeconds)} i ${seconds(p.count)}`,
  whenItEnds: (p) => `När det slutar, ${p.whom}: `,
  springsByItselfAsItsTimeRuns: () => "Utlöses av sig själv när tiden går ut",
  composedWhoText: (p) => `${capitalize(p.who)}: ${lowerFirst(p.text)}`,
  composedEndingText: (p) => `${p.ending}${lowerFirst(p.text)}`,
  composedConditionText: (p) => `${p.condition}: ${lowerFirst(p.text)}`,
  itsAttacksDealDamage: (p) => `Dess attacker orsakar ${p.magnitude} skada`,
  thisSpiritLosesHealth: (p) => `denna ande förlorar ${p.magnitude} hälsa`,
  composedCondition: (p) => `${lowerFirst(p.condition)}: `,
  itsAttacks: (p) => `Dess attacker: ${p.when}${p.what}`,
  health3: (p) => `${p.health} hälsa`,
  health4: (p) => `${p.health} hälsa (${p.health2})`,
  level: (p) => `nivå ${p.marked}, `,
  lastsSeconds: (p) => `, varar ${p.durationSeconds} sekunder`,
  composedCountNameLevelTextHealthTextLasts: (p) =>
    `${p.count} ${p.name} (${p.levelText}${p.healthText}${p.lasts})`,
  itsAttacksDealDamage2: (p) => `Dess attacker orsakar ${p.value} skada`,
  onlyOneAtATimeANew: () => "Bara en åt gången: en ny dödar den gamla",
  leavesCorpseCorpsesWhenItDies: (p) => `Lämnar ${p.corpses} lik när den dör`,
  whenItDiesStandsUpInIts: (p) => `När den dör ställer sig ${p.text} upp på dess plats`,
  listSemicolon: () => "; ",
  inItsRange2: (p) => AREA_TEXT.get(p.radius) ?? "inom dess räckvidd",
  composedAffectsWhere: (p) => `${lowerFirst(AURA_WHO[p.affects])} ${p.where}`,
  whenItDiesUnderHealthBeginFor: (p) =>
    `När den dör börjar ${p.who} under ${p.below} hälsa ${p.statusName} i ${p.duration} sekunder`,
  whenItDiesDeadPartyMembersAre: (p) =>
    `När den dör återuppväcks döda gruppmedlemmar ${p.where} med ${p.health} % hälsa och ingen energi`,
  damageTakeDamageAreHealedForHealth: (p) =>
    p.effect === "damage" ? `tar ${p.amount} skada` : `helas med ${p.amount} hälsa`,
  max: (p) => ` (högst ${p.max})`,
  whenItDiesPerSecondItLived: (p) => `När den dör: ${p.who} ${p.what} per sekund den levde${p.max}`,
  everySecondsHealsTheMostHurtNon: (p) =>
    `Var ${p.everySeconds} sekund: helar den mest skadade allierade ${p.where} som inte är en ande med ${p.heal} hälsa`,
  whenANonSpiritDiesInIts: () => "När något som inte är en ande dör inom dess räckvidd",
  nearby2: (p) => AREA_TEXT.get(p.radius) ?? "i närheten",
  itsConditionsSpreadToEachNonSpirit: (p) =>
    `${p.when}: dess åkommor sprids till varje varelse ${p.where} som inte är en ande och har en åkomma`,
  eachOfItsTypeInItsRange: (p) =>
    `${p.when}: varje varelse av dess sort inom dess räckvidd med under ${p.below} hälsa tar ${p.damage} skada`,
  holdingAnItem: (p) => (p.onlyWhileHoldingItem ? " som håller ett föremål" : ""),
  composedWhoWhereHoldingStatus: (p) => `${p.who} ${p.where}${p.holding}: ${p.status}`,
  perFoeHit: (p) => (p.perTarget === undefined ? "" : " per träffad fiende"),
  forEachMeleeAttackSkillOnYour: (p) =>
    ` för varje närstridsattackförmåga på din rad (högst ${p.max})`,
  withinEarshot: (p) => p.area,
  forEverySummonedCreatureYouControlMaximum: (p) =>
    ` för varje framkallad varelse du styr ${p.where} (högst ${p.max} energi)`,
  composedZeroAloneEachText: (p) => (p.zero ? `${p.alone} ${p.each}` : `${p.text}, +${p.each}`),
  maximum: (p) => ` (högst ${p.max})`,
  forEach: (p) => `för varje ${p.countEach}${p.max}`,
  pointOfEnergyGained: () => "energipoäng som fås",
  pointOfEnergyRestrictedByOvercast: () => "energipoäng som begränsas av överbelastning",
  skillDisabledInThisWay: () => "förmåga som inaktiveras på detta sätt",
  orCasterOnYou: (p) => `${categoryIds(p.categories)} ${p.on === "caster" ? "på dig" : p.onTarget}`,
  ofYourRecharging: (p) => `av dina ${p.rechargingSkillsNoun} som laddas om`,
  pointOfEnergyCasterYouHaveThey: (p) =>
    `energipoäng ${p.on === "caster" ? "som du har" : "som det har"}`,
  orRemoved: (p) => `borttagen ${categoryIds(p.categories)}`,
  orLost: (p) => `förlorad ${namesBefore(p.name, categoryIds(p.categories))}`,
  enchantmentYouAreMaintaining: () => "förtrollning du upprätthåller",
  secondItWasInEffect: () => "sekund det verkade",
  foeKnockedDown: () => "nedslagen fiende",
  youHaveEquipped: (p) => `${spaced(p.type)} på din rad`,
  adrenalineSkillTheyHave: () => "adrenalinförmåga det har",
  foeHit: () => "träffad fiende",
  within4: (p) => `${categoryIds(p.perCountNoun)} ${within(p.radius, p.radius2)}`,
  attacksSkillsS: (p) =>
    p.weapon !== undefined
      ? weaponAttacks(p.weapon)
      : p.type === undefined
        ? "förmågor"
        : pluralNoun(spaced(p.type)),
  casterYourTargetS: (p) => (p.on === "caster" ? "dina" : "målets"),
  s3: (p) => pluralNoun(categoryIds(p.perCountNoun)),
  pointOfOvercast: () => "poäng överbelastning",
  skillDisabled: () => "inaktiverad förmåga",
  rechargingSkill: () => "förmåga som laddas om",
  pointOfEnergy: () => "energipoäng",
  removedOr: (p) => `borttagen ${categoryIds(p.categories)}`,
  removedOr2: (p) => `borttagen ${namesBefore(p.name, categoryIds(p.categories))}`,
  maintainedEnchantment: () => "upprätthållen förtrollning",
  secondHeld: () => "sekund den hålls",
  adrenalineSkill: () => "adrenalinförmåga",
  deadAlly: () => "död allierad",
  knockedDownFoeFoe: (p) => (p.knockedDown === true ? "nedslagen fiende" : "fiende"),
  ally: () => "allierad",
  neverAbove: (p) => `, aldrig över ${p.upTo}`,
  forEachRemoved: (p) =>
    p.toTarget === true || p.perRemoved === undefined
      ? ""
      : ` för varje borttagen ${CATEGORY[p.perRemoved].one}`,
  perPointLost: (p) => (p.perEnergyLost === undefined ? "" : " per förlorad poäng"),
  armorPenetration: (p) => ` (${p.armorPenetration} % rustningsgenomträngning)`,
  dealsDamage2: (p) =>
    `Orsakar ${p.magnitude} ${damageNoun(p.type)}${p.perPointLost}${p.penetration}`,
  deals: () => "Orsakar",
  damage2: (p) => ` ${damageNoun(p.type)}`,
  composedCountedConditionAmount: (p) => `${p.counted}; ${lowerFirst(p.condition)}: +${p.amount}`,
  gainHealthEqualToThisSpellS: () =>
    "Du får hälsa lika med denna besvärjelses bonus från Gudomlig gunst",
  healsIfRelievedOf: (p) => `Helar ${p.amount} om det befrias från ${p.name}`,
  healsForOfYourCurrentHealthMaximum: (p) =>
    `Helar ${p.magnitude} av din nuvarande hälsa (högst ${p.max} hälsa)`,
  youGainHealth: (p) => `Du får ${p.amount} hälsa`,
  yourPetGainsHealth: (p) => `Ditt husdjur får ${p.amount} hälsa`,
  ownerHealsItsOwnerForHealsFor: (p) =>
    p.recipient === "owner" ? `Helar sin ägare med ${p.amount}` : `Helar ${p.amount}`,
  healsForEachRemovedHealsForEach: (p) =>
    p.perRemoved !== undefined
      ? `Helar ${p.amount} för varje borttagen ${CATEGORY[p.perRemoved].one}`
      : p.perDestroyedSpirit === true
        ? `Helar ${p.amount} för varje förintad ande`
        : p.perEnergyLost === true
          ? `${p.recipient === "caster" ? "Du helas med" : "Helar"} ${p.amount} för varje förlorad energipoäng`
          : p.perUsedSkillEnergy === true
            ? `Helar ${p.magnitude} av besvärjelsens energikostnad`
            : p.value,
  casterYouGainHeals: (p) => (p.recipient === "caster" ? "Du får" : "Helar"),
  health5: () => " hälsa",
  casterOnTargetFoeOnThem: (p) => (p.recipient === "caster" ? "på målet" : "på dem"),
  underHealth: (p) => `, under ${p.onlyBelowHealthFraction} % hälsa`,
  gainOfTheSkillSBaseEnergy: (p) => `Du får ${p.magnitude} av förmågans grundkostnad i energi`,
  targetGainsOwnerYouGainGain: (p) =>
    p.toTarget === true ? "Målet får" : p.recipient === "owner" ? "Du får" : "Du får",
  energy5: (p) =>
    `${p.gains} ${p.magnitude} energi${p.perPointLost}${p.perFoeHit}${p.perOwnCreature}${p.perRemoved}`,
  energy6: () => " energi",
  gain2: () => "Du får",
  onTargetFoe: () => "på målet",
  strikeStrikesOfAdrenalineAdrenaline: (p) =>
    p.units ? `${p.magnitude} slag adrenalin` : `${p.magnitude} adrenalin`,
  youGain2: () => "Du får",
  targetTargetGainsGain: (p) => (p.recipient === "target" ? "Målet får" : "Du får"),
  strikesOfAdrenaline: () => " slag adrenalin",
  targetRegainsAllEnergy: () => "Målet återfår all energi",
  casterYouLoseTargetLoses: (p) => (p.on === "caster" ? "Du förlorar" : "Målet förlorar"),
  energy7: (p) => `${p.who} ${p.magnitude} energi`,
  stealsUpToEnergy: (p) => `Stjäl upp till ${p.magnitude} energi`,
  stealsUpToHealth: (p) => `Stjäl upp till ${p.magnitude} hälsa`,
  youStealHealth: (p) => `Du stjäl ${p.magnitude} hälsa`,
  youSacrificeOfYourMaximumHealth: (p) => `Du offrar ${p.percentOfMax} % av din maximala hälsa`,
  targetFoeLosesHealth: (p) => `Målet förlorar ${p.magnitude} hälsa`,
  targetFoeLoses: () => "Målet förlorar",
  youLoseHealth: (p) => `Du förlorar ${p.magnitude} hälsa`,
  forEachEnchantmentRemoved: (p) => `${p.lose} för varje borttagen ${owned(p.whose)}förtrollning`,
  loseAllButHealth: (p) => `Du förlorar all hälsa utom ${p.magnitude}`,
  transferOfYourConditionsToFoes: (p) =>
    `För över ${p.magnitude} av dina åkommor till ${p.foesWithin}`,
  max2: (p) => (p.maxSeconds === undefined ? "" : ` (högst ${seconds(p.maxSeconds)})`),
  withTheTimeEachHasLeft: () => "med den tid var och en har kvar",
  withMoreTime: (p) => `med ${p.extend} % mer tid${p.max}`,
  foesGetTheTargetSConditionsWith: (p) => `${p.foesWithin} får målets åkommor, ${p.value}`,
  loseYourHealthHealForOfIt: (p) =>
    `Du förlorar ${shareOfYourHealth(p.fractionOfCurrent)}; du helas med ${p.magnitude} % av det`,
  whoeverOfYouAndTargetFoeHas: () =>
    "Den av dig och målet som har mest hälsa förlorar halva skillnaden; den andra får lika mycket",
  stacksOnceForEachOnThem: (p) => `. Staplas en gång för varje ${categoryIds(p.countEach)}`,
  stacksOnceForEachOnThem2: (p) => p.status + p.value,
  forWord3: (p) => `I ${p.durationSeconds}: ${p.what}`,
  forEachHexRemoved: (p) => ` för varje borttagen ${p.name}-förbannelse)`,
  stackingOnceForEachOnThem: (p) => `, staplas en gång för varje ${categoryIds(p.countEach)}`,
  appliesCasterToYouForUntilIt: (p) =>
    `Ger ${p.on === "caster" ? "dig " : ""}${p.statusName} ` +
    (p.ends ? `i ${p.statusDuration} ` : "tills det slutar ") +
    `(${p.status}` +
    p.value +
    p.value2,
  composedStatusNameDurationSeconds: (p) => `${p.statusName} (${p.durationSeconds})`,
  appliesOneOfAtRandom: (p) => `Ger en av dessa, slumpvis: ${p.choices}`,
  maintainedCasterOnYouEnergyRegenerationWhile: (p) =>
    `Upprätthålls${p.on === "caster" ? " på dig" : ""}: −1 energiregeneration så länge det varar. ` +
    `${capitalize(p.what)}.`,
  losesThatSame: (p) => `Förlorar samma ${CATEGORY[p.category].one}`,
  casterLoseRemoves: (p) => (p.from === "caster" ? "Du förlorar" : "Tar bort"),
  oneForEachRemovedMax: (p) =>
    `${p.verb} ${withArticle(CATEGORY[p.category].one)} för varje borttagen ${CATEGORY[p.category2].one} (högst ${p.max})`,
  oneForEachOnTarget: (p) =>
    `${p.verb} ${withArticle(CATEGORY[p.category].one)} för varje ${categoryIds(p.countEach)}`,
  lose2: (p) => `Du förlorar ${p.count} ${owned(p.whose)}${categoryNoun(p.count2, p.category)}`,
  endsTheTargetSStance: () => "Avslutar målets ställning",
  forEachSpiritWithinOfIt: (p) =>
    ` för varje ande ${AREA_AROUND_TARGET.get(p.near) ?? `inom ${p.near2} från målet`}`,
  numberUpTo: (p) => (typeof p.count === "number" && p.count > 1 ? "upp till " : ""),
  and4: (p) => (p.orCategory === undefined ? "" : ` och ${categoryNoun(p.count, p.orCategory)}`),
  removes: (p) =>
    `Tar bort ${p.upTo}${p.count} ${owned(p.whose)}${categoryNoun(p.count2, p.category)}${p.and}${p.perSpirit}`,
  interruptsTheTargetSSpellIfThey: () =>
    "Avbryter målets besvärjelse, om det håller på att kasta en",
  interruptsTheTargetSSpellOrChant: () =>
    "Avbryter målets besvärjelse eller mässning, om det håller på att kasta en",
  skillInterruptsTheTargetSSkillIf: (p) =>
    p.only === "skill"
      ? "Avbryter målets förmåga, om det håller på att använda en"
      : "Avbryter målets handling: en förmåga eller en attack",
  youAreKnockedDownFor: (p) => `Du slås ned i ${seconds(p.durationSeconds)}`,
  knocksDownFor: (p) => `Slår ned i ${seconds(p.durationSeconds)}`,
  shadowStepsToTheTarget: () => "Tar ett skuggsteg till målet",
  youAndTheTargetShadowStepTo: () => "Du och målet tar skuggsteg till varandras platser",
  corpseTeleportsYouToThatCorpseShadow: (p) =>
    p.to === "corpse"
      ? "Teleporterar dig till det liket"
      : "Tar ett skuggsteg till en plats i närheten rakt bort från ditt mål",
  health6: (p) => `${p.percent} % hälsa`,
  upToYourCurrentHealthYourHealth: (p) =>
    p.casterLosesFractionOfCurrent === 0
      ? "upp till din nuvarande hälsa"
      : `din hälsa efter att du förlorat ${shareOfYourHealth(p.casterLosesFractionOfCurrent)}`,
  perPartyMemberWithin: (p) => ` per gruppmedlem ${within(p.radius, p.radius2)}`,
  casterAndTeleportsTheTargetToYou: (p) =>
    p.at === "caster" ? " och teleporterar målet till dig" : "",
  returnsTheTargetToLifeWithAnd: (p) =>
    `Återuppväcker målet med ${p.healthText} och ${p.energy} % energi${p.per}${p.teleport}`,
  returnsEveryDeadAlliedPetToLife: (p) =>
    `Återuppväcker varje dött allierat husdjur ${p.where} med ${p.health} % hälsa`,
  youLoseAllYourRemainingEnergy: () => "Du förlorar all din återstående energi",
  youGainFor: (p) => `Du får ${p.statusName} i ${seconds(p.durationSeconds)} (${p.status})`,
  yourPetGainsFor: (p) => `Ditt husdjur får ${p.statusName} i ${p.duration} (${p.status})`,
  yourPetMovesToYourTargetAnd: () => "Ditt husdjur springer till ditt mål och attackerar det",
  teleportsTargetToYou: () => "Teleporterar målet till dig",
  destroysTargetAlliedSpirit: () => "Förintar den allierade anden du riktar in dig på",
  destroysTargetMinion: () => "Förintar hantlangaren du riktar in dig på",
  nearestSpiritLosesHealthTargetAllyIs: (p) =>
    `Närmaste ande förlorar ${p.magnitude} hälsa; ` +
    `den allierade du riktar in dig på helas med ${p.healPerPoint} per poäng`,
  nearestSpiritLosesAllEnergyYouGain: (p) =>
    `Närmaste ande förlorar all energi; du får ${p.magnitude} % av den`,
  itsOwnerGainsHealthEqualToThe: () => "Dess ägare får hälsa lika med skadan den orsakar",
  destroysEveryAlliedSpiritWithin: (p) =>
    `Förintar varje allierad ande ${within(p.radius, p.radius2)}`,
  thisSkillRecharges: () => "Den här förmågan laddas om",
  secondsFaster: () => " sekunder snabbare",
  thisSkillRechargesInstantly: () => "Den här förmågan laddas om omedelbart",
  thisSkillRechargesFaster: (p) => `Den här förmågan laddas om ${p.fraction} % snabbare`,
  usedSkillThatSkillRechargesInstantlyThis: (p) =>
    p.of === "used-skill"
      ? "Den förmågan laddas om omedelbart"
      : "Den här förmågan laddas om omedelbart",
  loseAllAdrenaline: () => "Du förlorar all adrenalin",
  rechargesAllYourOtherSkills: () => "Laddar om alla dina andra förmågor",
  rechargesAllYourStances: () => "Laddar om alla dina ställningar",
  rechargesAllYourOtherSkills2: (p) =>
    `Laddar om alla dina andra ${p.which === "attack" ? "attackförmågor" : pluralNoun(spaced(p.which))}`,
  rechargesAllYour: (p) => `Laddar om alla dina ${p.rechargedKind}`,
  allOfYourSpiritsDie: () => "Alla dina andar dör",
  summonsPlusOnePerCorpseExploited: (p) =>
    `Framkallar ${p.text}` + (p.perExploitedCorpse === true ? ", plus en per utnyttjat lik" : ""),
  setsATrap: () => "Gillrar en fälla",
  pulseTargetCreatesASymbolMarksThe: (p) =>
    p.kind === "pulse"
      ? p.anchor === "target"
        ? "Skapar en symbol"
        : "Märker marken"
      : p.anchor === "corpse"
        ? "Skapar en brunn"
        : "Skapar ett skydd",
  forSeconds: (p) => `${p.what} ${p.where} i ${p.magnitude} sekunder`,
  seconds3: (p) => `${p.magnitude} sekunder`,
  forEachSignetYouHaveEquipped: (p) =>
    p.perOwnSignet === true ? " för varje sigill du har på raden" : "",
  allOfTheTargetSSkillsAre: (p) => `Alla målets förmågor inaktiveras i ${p.time}`,
  theTargetSEliteSkillIsDisabled: (p) => `Målets elitförmåga inaktiveras i ${p.time}`,
  oneOfTheTargetSSpellsAt: (p) => `En slumpvis vald av målets besvärjelser inaktiveras i ${p.time}`,
  allOfTheTargetSAttackSkills: (p) => `Alla målets attackförmågor inaktiveras i ${p.time}`,
  theInterruptedSkillIsDisabledFor: (p) =>
    `Den avbrutna förmågan inaktiveras i ${p.time}${p.perSignet}`,
  centreInterruptedHoldingThatSkillHaveIt: (p) =>
    p.which === "centre-interrupted"
      ? `som har den förmågan får den inaktiverad i ${p.time}`
      : `Den förmågan och alla förmågor med samma attribut inaktiveras i ${p.time}`,
  thisSkillBecomesTheOneYouRemoved: (p) =>
    `Den här förmågan blir den du tog bort i ${p.seconds} sekunder`,
  thisSkillBecomesThatRandomSpellSpell: (p) =>
    `Den här förmågan blir ${p.which === "random-spell" ? "den besvärjelsen" : "den förmågan"} lika länge`,
  thisSkillBecomesItsTargetSNon: (p) =>
    `Den här förmågan blir målets elitförmåga som inte är en form i ${p.magnitude} sekunder`,
  takeControlOfTargetEnemySpirit: () => "Du tar kontroll över den fientliga anden",
  becomeYourMinionsWhileYouBear: (p) => `Blir dina hantlangare så länge du bär ${p.name}`,
  targetMinionWithAMasterBecomesMasterless: (p) =>
    `En hantlangare med en herre blir herrelös; en herrelös blir din och helas med ${p.magnitude} hälsa`,
  leadCountsAsALeadAttackCounts: (p) =>
    p.role === "lead" ? "Räknas som en inledande attack" : "Räknas som en sidohandsattack",
  targetSuffersOvercast: (p) => `Målet drabbas av ${p.magnitude} överbelastning`,
  thisSkillThisSkillThatSkill: (p) => (p.of === "this-skill" ? "Den här förmågan" : "Den förmågan"),
  forEachRemoved2: (p) =>
    p.perRemoved === undefined ? "" : ` för varje borttagen ${categoryNoun(p.value, p.perRemoved)}`,
  takesSecondsLongerToRecharge: (p) =>
    `${p.which} tar ${p.magnitude} sekunder längre att ladda om${p.each}`,
  that: (p) => ` som ${p.onlyIf}`,
  ifItStrikesAFoe: (p) => `Om den träffar en fiende${p.whom}: ${lowerFirst(p.text)}`,
  from: (p) => `${p.text} från ${p.from}`,
  takeDamageForEachPointOfEnergy: (p) =>
    `tar ${p.amount} ${damageNoun(p.type)}` +
    (p.perEnergyLost === undefined ? "" : " för varje förlorad energipoäng"),
  areInterruptedAreInterruptedIfCasting: (p) =>
    p.only === undefined ? "avbryts" : "avbryts om de håller på att kasta",
  areKnockedDownForS: (p) => `slås ned i ${p.durationSeconds} s`,
  foesFoeCreaturesGain: (p) =>
    p.hits === "foes" || p.hits === "foe-creatures" ? p.suffered : `får ${p.sufferedWhat}`,
  gainHealthEqualToThisSpellS2: () =>
    "får hälsa lika med denna besvärjelses bonus från Gudomlig gunst",
  gain3: (p) => `får ${healedAmount(p.text)}`,
  gainHealth: (p) => `får ${p.amount} hälsa`,
  loseHealth: (p) => `förlorar ${p.amount} hälsa`,
  youFromEach: (p) => `du ${lowerFirst(p.text)} från var och en`,
  transferAllTheirConditionsToYou: () => "för över alla deras åkommor till dig",
  resurrect: (p) =>
    p.kind === "resurrect"
      ? lowerFirst(p.text).replace(/^återuppväcker målet/, "återuppväcks")
      : lowerFirst(p.text),
  and5: (p) => (p.length === 0 ? (p.last ?? "") : `${p.parts} och ${p.last2}`),
  perAlliedMinionsOwnMinionsMinionOne: (p) =>
    `; ${lowerFirst(p.text)} per ${p.hits === "allied-minions" || p.hits === "own-minions" ? "hantlangare" : "mål"}`,
  per: (p) => ` per ${categoryIds(p.perCountNoun)}`,
  damage3: (p) => `${p.amount} ${damageNoun(p.type)}${p.each}`,
  healHealsEnergy: (p) =>
    p.kind === "heal" ? `helar ${p.amount}${p.each}` : `+${p.amount} energi${p.each}`,
  drainsEnergy: (p) => `dränerar ${p.magnitude} energi`,
  stealsEnergy: (p) => `stjäl ${p.magnitude} energi`,
  stealsHealth: (p) => `stjäl ${p.magnitude} hälsa`,
  resurrectsEnergy: (p) => `återuppväcker, ${p.energy} % energi`,
  resurrectsHealth: (p) => `återuppväcker, ${p.health} % hälsa`,
  resurrectsPetsHealth: (p) => `återuppväcker husdjur, ${p.health} % hälsa`,
  healsOfYourHealth: (p) => `helar ${p.percent} % av ${shareOfYourHealth(p.fractionOfCurrent)}`,
  balancesHealthWithTargetFoe: () => "jämnar ut hälsan med målet",
  allUpTo: (p) => (p.current === p.Infinity ? "alla" : `upp till ${p.moving}`),
  andFoesWithinOfIt: (p) =>
    ` och fiender ${AREA_AROUND_TARGET.get(p.copyToFoesWithin) ?? `inom ${p.copyToFoesWithin2} från målet`}`,
  withOfTheirRemainingDurations: (p) => ` med ${p.durationMultiplier} % av sin återstående tid`,
  movesConditionsFromFoesWithinOfIt: (p) =>
    `Flyttar ${p.count} åkommor${p.lasting} från fiender ${AREA_AROUND_TARGET.get(p.foesWithin) ?? `inom ${p.foesWithin2} från målet`} till målet`,
  casterMovesOfYourConditionsToThe: (p) =>
    p.from === "caster"
      ? `Flyttar ${p.count === "alla" ? "alla dina" : `${p.count} av dina`} åkommor${p.lasting} till målet${p.copies}`
      : `Flyttar ${p.count} av målets åkommor${p.lasting} till dig`,
  youAreHealedForForEach: (p) => `${p.moves}; du helas med ${p.magnitude} för varje`,
  areDisabledForSeconds: (p) => `inaktiveras i ${p.seconds} sekunder`,
  allOfYourSkills: (p) => `Alla dina förmågor ${p.time}`,
  allOfYourOtherSkills: (p) => `Alla dina andra förmågor ${p.time}`,
  allOfYourOtherNonAttackSkills: (p) => `Alla dina andra förmågor utom attacker ${p.time}`,
  allOfYourOtherAttackSkillsYour: (p) =>
    p.exceptWeapon === undefined
      ? `Alla dina andra attackförmågor ${p.time}`
      : `Dina attackförmågor som inte är ${WEAPON_WORD[p.exceptWeapon]}attacker ${p.time}`,
  allOfYourNonAttackSkills: (p) => `Alla dina förmågor utom attacker ${p.time}`,
  s4: (p) => pluralNoun(typeName(p.type)),
  yourAnd: (p) => `Dina ${p.types} ${p.time}`,
  allOfYourSpells: (p) => `Alla dina besvärjelser ${p.time}`,
  allOfYourOther: (p) => `Alla dina ${p.others ? "andra " : ""}${p.name} ${p.time}`,
  exceptAnd: (p) => (p.length === 0 ? "" : ` utom ${p.except}`),
  allOfYourNonSkills: (p) =>
    `Alla dina förmågor som inte är ${p.name}-förmågor${p.exceptText} ${p.time}`,
  yourWholeParty: () => "Hela din grupp",
  composedAffectsWhere2: (p) => `${AREA_WHO[p.affects]} ${p.where}`,
  radius: (p) => `radie ${p.radius}`,
  andAroundYou: (p) =>
    `${TARGET_TEXT[p.target]}, och ${lowerFirst(AREA_WHO[p.affects])} ${p.where} runt dig`,
  range: (p) => `räckvidd ${p.range}`,
  upTo4: (p) => `upp till ${p.maxTargets} ${p.who}`,
  withinOfIt: (p) => AREA_AROUND_TARGET.get(p.radius) ?? `inom ${p.radius2} från målet`,
  and6: (p) => `${TARGET_TEXT[p.target]}, och ${p.count} ${p.where}`,
  rangeRadius: (p) => `räckvidd ${p.range}, radie ${p.radius}`,
  free: () => "Gratis",
  adrenaline: (p) => `${p.amount} adrenalin`,
  composedAmount: (p) => ` (${p.amount})`,
  energy8: (p) => `${p.cost} energi${p.base}${p.overcast}`,
  overcast: (p) => `, ${p.overcast} överbelastning`,
  instant: () => "Omedelbar",
  composedActivationBase: (p) => (p.activation === p.base ? p.base : `${p.activation} (${p.base})`),
  dealsNoDamage: () => "Orsakar ingen skada",
  dealsOnlyDamageDamage: (p) =>
    p.weaponless
      ? `Orsakar bara ${p.bonus} ${damageOf(p.damageType)}`
      : `+${p.bonus} ${damageOf(p.damageType)}`,
  damage4: (p) => `${p.condition}: +${p.more} skada`,
  damageOnThem: (p) => `+${p.amount} skada ${p.perCount}`,
  cannotBeBlocked2: () => "Kan inte blockeras",
  cannotBeBlocked3: (p) => `${p.condition}: kan inte blockeras`,
  chanceToMissWithOrLess: (p) =>
    `${p.chance} % chans att missa med ${p.name} ${p.rank} eller lägre`,
  resultsInACriticalHit: () => "Ger en kritisk träff",
  resultsInACriticalHit2: (p) => `${p.condition}: ger en kritisk träff`,
  hitsUpToAdjacentFoesToo: (p) => `Träffar också upp till ${p.cleaveTargets} angränsande fiender`,
  hitsEveryAdjacentFoe: (p) => `${p.condition}: träffar varje angränsande fiende`,
  armorPenetration2: (p) => `${p.armorPenetration} % rustningsgenomträngning`,
  ifBlocked: (p) => `Om den blockeras: ${lowerFirst(p.text)}`,
  onACriticalHit: (p) => `Vid kritisk träff: ${lowerFirst(p.text)}`,
  ifItFailsToHit: (p) => `Om den missar: ${lowerFirst(p.text)}`,
  asItIsUsed: (p) => `När den används: ${lowerFirst(p.text)}`,
  allYourPreparationsAreRemoved: () => "Alla dina förberedelser tas bort",
  fliesAsFast: (p) => `Flyger ${p.multiplier}× så snabbt`,
  fliesAsFast2: (p) => `${p.condition}: flyger ${p.multiplier}× så snabbt`,
  only: (p) => `; ${lowerFirst(p.condition)}, bara 1`,
  eachDealingLessDamage: (p) => `, som var och en orsakar ${p.value} % mindre skada`,
  strikesTwice: () => "Slår två gånger",
  strikesTimes: (p) => `Slår ${p.count} gånger`,
  shootsArrowsAtOnce: (p) => `Skjuter ${p.count} pilar på en gång${p.weaker}${p.fewer}`,
  whileActivating: (p) => `Under aktiveringen: ${p.status}`,
  easilyInterrupted: () => "Avbryts lätt",
  failureChanceWithOrLess: (p) =>
    `${p.chance} % chans att misslyckas med ${p.name} ${p.rank} eller lägre`,
  activatesFasterSlower: (p) =>
    `${p.condition}: aktiveras ${p.value} % ${p.multiplier < 1 ? "snabbare" : "långsammare"}`,
  healthGainFromDivineFavorIsDoubled: () => "Hälsa från Gudomlig gunst fördubblas",
  projectilesEachCanBeDodged: (p) => `${p.shots} projektiler: var och en kan undvikas`,
  aProjectileAtEachFoeEachCan: (p) =>
    p.spread === true
      ? "En projektil mot varje fiende: var och en kan undvikas"
      : "Projektil: kan undvikas",
  halfTheNormalRange: () => "Halva den normala räckvidden",
  orSacrificesHealthIfNoneIsNear: (p) =>
    `, eller offrar ${p.elseSacrificePercent} % hälsa om inget finns nära`,
  targetExploitsTheCorpseNearestYourTarget: (p) =>
    (p.near === "target"
      ? "Utnyttjar liket närmast ditt mål"
      : p.all === true
        ? `Utnyttjar varje färskt lik ${within(p.radius, p.radius2)}`
        : p.pick === "random"
          ? "Utnyttjar ett slumpvis valt lik"
          : "Utnyttjar närmaste lik") + p.value,
  whileOnYourBarAHealthFights: (p) =>
    `Så länge den är på din rad strider ${withArticle(p.name)} (${p.companionHealth} hälsa) vid din sida`,
  disabledForAfterUse: (p) =>
    `Inaktiverad i ${seconds(p.disabledAfterUseSeconds)} efter användning`,
  takeAllConditionsFromYourAlliesWith: () =>
    "Du tar alla åkommor från dina allierade, med den tid var och en har kvar",
  hitOrMiss: (p) => `${p.text}, träff eller miss`,
  eliteFlash: (p) => {
    const prefix = `${p.elite ? "Elit" : ""}${p.flash ? (p.elite ? "blixt" : "Blixt") : ""}`;
    return prefix === "" ? TYPE_TEXT[p.type] : `${prefix}${lowerFirst(TYPE_TEXT[p.type])}`;
  },
  moraleBoost: (p) =>
    p.rechargesOnMoraleBoost === true ? "Moralhöjning" : seconds(p.rechargeSeconds),
  hexHexesS2: (p) => pluralNoun(p.kind),
} satisfies DescribeWords as DescribeWords;
