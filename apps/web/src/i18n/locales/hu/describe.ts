import { AREA_EARSHOT, EN_WORDS, type DescribeWords } from "@vibewars/game-core";

type Words = DescribeWords;
type Category = Parameters<Words["categoryNoun"]>[1];
type Weapon = Parameters<Words["whileWielding"]>[0]["weapon"];
type DamageKind = Parameters<Words["typeWord"]>[0];
type SkillKind = keyof Words["typeText"];

/*
 * Hungarian is agglutinative: a case is a suffix, and a suffix must agree
 * with the vowels of the word it joins. Every entry here is phrased so the
 * suffixes sit on words this file owns ("5 másodpercig", "50%-kal",
 * "minden ellenség után"), never on a name or a number that arrives from
 * outside. Where a word of our own needs a suffix chosen at run time, the
 * helpers below pick it by vowel harmony. A noun after a numeral stays
 * singular ("3 átok"), so counts never change the noun.
 */

/** A scaled number travels between these marks; they are skipped when a word is read. */
function plainText(text: string): string {
  // eslint-disable-next-line no-control-regex
  return text.replace(/\u0001[^\u0001\u0002]*\u0001/g, "").replace(/\u0002/g, "");
}

function capitalize(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

function lowerFirst(text: string): string {
  return `${text.charAt(0).toLowerCase()}${text.slice(1)}`;
}

const BACK = /[aáoóuú]/;
const ROUND = /[öőüű]/;
const VOWEL = /[aáeéiíoóöőuúüű]/i;

/** A word's vowel class: "back" (ház), "front" (kert) or "round" (föld). */
function harmony(word: string): "back" | "front" | "round" {
  const vowels = word.toLowerCase().match(/[aáeéiíoóöőuúüű]/g) ?? [];
  for (let index = vowels.length - 1; index >= 0; index -= 1) {
    const vowel = vowels[index] ?? "";
    if (BACK.test(vowel)) {
      return "back";
    }
    if (ROUND.test(vowel)) {
      return "round";
    }
    if (vowel === "e" || vowel === "é") {
      return "front";
    }
  }
  return vowels.length === 0 ? "front" : "back";
}

/** The last word of a phrase and what comes before it. */
function splitLast(phrase: string): readonly [string, string] {
  const at = phrase.lastIndexOf(" ");
  return at < 0 ? ["", phrase] : [phrase.slice(0, at + 1), phrase.slice(at + 1)];
}

function onLast(phrase: string, change: (word: string) => string): string {
  const [head, word] = splitLast(phrase);
  return `${head}${change(word)}`;
}

const ACCUSATIVE: Readonly<Record<string, string>> = {
  átok: "átkot",
  kút: "kutat",
  tárgy: "tárgyat",
  holttest: "holttestet",
  "Elit-készség": "Elit-készséget",
  íj: "íjat",
};

/** A noun phrase as an object: "átok" to "átkot", "készség" to "készséget". */
function acc(phrase: string): string {
  // "1 sebzés minden … után": the damage takes the case, not what follows it.
  const damage = /^(.*?\S*sebzés)( .+)$/s.exec(phrase);
  if (damage !== null && !/sebzés\s*$/.test(phrase)) {
    return `${acc(damage[1] ?? "")}${damage[2] ?? ""}`;
  }
  return onLast(phrase, (word) => {
    const known = ACCUSATIVE[word] ?? ACCUSATIVE[word.toLowerCase()];
    if (known !== undefined) {
      return word === capitalize(word) && word !== word.toLowerCase() ? capitalize(known) : known;
    }
    // "your" forms: "bűbájaid" to "bűbájaidat", "készséged" to "készségedet".
    if (/[aá]id$/.test(word) || /[oaáó]d$/.test(word)) {
      return `${word}at`;
    }
    if (word.endsWith("id") || /[eéöő]d$/.test(word)) {
      return `${word}et`;
    }
    if (word.endsWith("a")) {
      return `${word.slice(0, -1)}át`;
    }
    if (word.endsWith("e")) {
      return `${word.slice(0, -1)}ét`;
    }
    if (
      VOWEL.test(word.slice(-1)) ||
      (/(j|l|ly|n|ny|r|s|sz|z|zs)$/.test(word) && !word.endsWith("cs"))
    ) {
      return `${word}t`;
    }
    const kind = harmony(word);
    return `${word}${kind === "back" ? "ot" : kind === "round" ? "öt" : "et"}`;
  });
}

const PLURAL: Readonly<Record<string, string>> = {
  átok: "átkok",
  kút: "kutak",
  tárgy: "tárgyak",
  holttest: "holttestek",
};

/** A noun phrase in the plural: "átok" to "átkok", "szellem" to "szellemek". */
function plural(phrase: string): string {
  return onLast(phrase, (word) => {
    const known = PLURAL[word];
    if (known !== undefined) {
      return known;
    }
    if (word.endsWith("a")) {
      return `${word.slice(0, -1)}ák`;
    }
    if (word.endsWith("e")) {
      return `${word.slice(0, -1)}ék`;
    }
    if (VOWEL.test(word.slice(-1))) {
      return `${word}k`;
    }
    const kind = harmony(word);
    return `${word}${kind === "back" ? "ok" : kind === "round" ? "ök" : "ek"}`;
  });
}

const YOURS: Readonly<Record<string, string>> = { átok: "átkod", kút: "kutad" };

/** "your" on one: "készség" to "készséged". */
function yours(phrase: string): string {
  return onLast(phrase, (word) => {
    const known = YOURS[word];
    if (known !== undefined) {
      return known;
    }
    if (word.endsWith("a")) {
      return `${word.slice(0, -1)}ád`;
    }
    if (word.endsWith("e")) {
      return `${word.slice(0, -1)}éd`;
    }
    if (VOWEL.test(word.slice(-1))) {
      return `${word}d`;
    }
    const kind = harmony(word);
    return `${word}${kind === "back" ? "od" : kind === "round" ? "öd" : "ed"}`;
  });
}

const YOURS_MANY: Readonly<Record<string, string>> = {
  átok: "átkaid",
  átkok: "átkaid",
  pecsét: "pecsétjeid",
  pecsétek: "pecsétjeid",
};

/** "your" on many, from one or from its plural: "támadások" to "támadásaid". */
function yoursMany(phrase: string): string {
  return onLast(phrase, (word) => {
    const known = YOURS_MANY[word];
    if (known !== undefined) {
      return known;
    }
    const one = /[^aáeé]([oöe])k$/.test(word) ? word.slice(0, -2) : word.replace(/([áé])k$/, "$1");
    const stem = one.replace(/á$/, "a").replace(/é$/, "e");
    if (stem.endsWith("a")) {
      return `${stem.slice(0, -1)}áid`;
    }
    if (stem.endsWith("e")) {
      return `${stem.slice(0, -1)}éid`;
    }
    if (VOWEL.test(stem.slice(-1))) {
      return `${stem}id`;
    }
    return `${stem}${harmony(stem) === "back" ? "aid" : "eid"}`;
  });
}

/** The spoken last word of a numeral, as the key its suffixes are chosen by. */
function numeralTail(number: string): number {
  const digits = /(\d+)(?:[.,](\d+))?\s*$/.exec(plainText(number).replace(/[%×]/g, "").trim());
  if (digits === null) {
    return 0;
  }
  if (digits[2] !== undefined) {
    return -1;
  }
  const whole = digits[1] ?? "0";
  const value = Number(whole);
  if (value === 0) {
    return 0;
  }
  if (value % 10 !== 0) {
    return value % 10;
  }
  if (value % 100 !== 0) {
    return value % 100;
  }
  return value % 1000 !== 0 ? 100 : 1000;
}

/** "-szor/-szer/-ször" after a numeral: "3-szor", "5-ször", "2-szer". */
function times(number: string): string {
  const tail = numeralTail(number);
  const suffix = [3, 6, 8, 20, 60, 80, 100].includes(tail) ? "szor" : tail === 5 ? "ször" : "szer";
  return `${decimal(number)}-${suffix}`;
}

/** "-val/-vel" after a numeral, assimilated: "3-mal", "5-tel", "10-zel". */
function by(number: string): string {
  if (plainText(number).trim().endsWith("%")) {
    return `${number}-kal`;
  }
  const tail = numeralTail(number);
  const suffix: Readonly<Record<number, string>> = {
    [-1]: "del",
    0: "val",
    1: "gyel",
    2: "vel",
    3: "mal",
    4: "gyel",
    5: "tel",
    6: "tal",
    7: "tel",
    8: "cal",
    9: "cel",
    10: "zel",
    20: "szal",
    30: "cal",
    40: "nel",
    50: "nel",
    60: "nal",
    70: "nel",
    80: "nal",
    90: "nel",
    100: "zal",
    1000: "rel",
  };
  return `${decimal(number)}-${suffix[tail] ?? "val"}`;
}

/** "a" or "az", as the next word starts with a consonant or a vowel. */
function az(next: string): string {
  const text = plainText(next)
    .trimStart()
    .replace(/^[−+-]/, "");
  const digits = /^(\d+)/.exec(text)?.[1];
  if (digits !== undefined) {
    const vowelSound =
      digits.startsWith("5") || (digits.startsWith("1") && [1, 4, 7].includes(digits.length));
    return `${vowelSound ? "az" : "a"} ${next}`;
  }
  return `${VOWEL.test(text.charAt(0)) ? "az" : "a"} ${next}`;
}

function seconds(value: number): string {
  // Whole seconds read better than "2,0 mp"; fractions keep one decimal.
  return Number.isInteger(value)
    ? `${String(value)} mp`
    : `${value.toFixed(1).replace(".", ",")} mp`;
}

/** A duration said "for": "5 mp" to "5 mp-ig", the first second count taking it. */
function lastingFor(duration: string): string {
  if (/mp(?=\s|$|\))/.test(plainText(duration))) {
    return duration.replace(SECONDS_UNIT, "mp$1-ig");
  }
  return /\d\s*$/.test(plainText(duration)) ? `${duration} másodpercig` : `${duration} ideig`;
}

/** The end of a scaled number, so a suffix can follow it outside the number. */
const MARK_END = String.fromCharCode(2);
const SECONDS_UNIT = new RegExp(`mp(${MARK_END}?)(?=\\s|$|\\))`);

/** Seconds said "by": "2 mp-cel", "2 másodperccel". */
function secondsBy(count: string): string {
  return /mp\s*$/.test(plainText(count)) ? `${count}-cel` : `${decimal(count)} másodperccel`;
}

/** A raw number with a Hungarian decimal comma. */
function decimal(number: string): string {
  return number.replace(/(\d)\.(\d)/g, "$1,$2");
}

/** A plain number of seconds said "for": "5 másodpercig". */
function forSeconds(count: string): string {
  return /mp\s*$/.test(plainText(count)) ? lastingFor(count) : `${decimal(count)} másodpercig`;
}

/** Category ids that reach a sentence raw, put in Hungarian. */
function categoryIds(text: string): string {
  return text.replace(
    /\b(skill-effect|weapon-spell|condition|hex|enchantment|stance|preparation|glyph|shout|chant|echo|item|form|environment)\b/g,
    (id) => CATEGORY[id as Category],
  );
}

/** The raw scopes an attribute scope may say: "primary", "elemental". */
function scopeWords(text: string): string {
  return text.replace(/\bprimary\b/g, "elsődleges").replace(/\belemental\b/g, "elemi");
}

const CATEGORY: Record<Category, string> = {
  condition: "kór",
  hex: "átok",
  enchantment: "bűbáj",
  stance: "állás",
  preparation: "előkészület",
  glyph: "glifa",
  shout: "kiáltás",
  chant: "kántálás",
  echo: "visszhang",
  "weapon-spell": "fegyvervarázslat",
  item: "tárgy",
  form: "alak",
  "skill-effect": "készséghatás",
  environment: "környezeti hatás",
};

/** A count of a category: a numeral keeps the noun singular, "all" makes it plural. */
function categoryNoun(count: number | "all", category: Category): string {
  return count === "all" ? plural(CATEGORY[category]) : CATEGORY[category];
}

function aCategory(category: Category): string {
  return `egy ${CATEGORY[category]}`;
}

const SKILL_NOUN: Readonly<Record<string, string>> = {
  attack: "támadás",
  spell: "varázslat",
  enchantment: "bűbáj",
  hex: "átok",
  signet: "pecsét",
  shout: "kiáltás",
  stance: "állás",
  preparation: "előkészület",
  glyph: "glifa",
  chant: "kántálás",
  echo: "visszhang",
  "weapon-spell": "fegyvervarázslat",
  "nature-ritual": "természetrítus",
  "binding-ritual": "kötőrítus",
  ward: "védőkör",
  well: "kút",
  "item-spell": "tárgyvarázslat",
  trap: "csapda",
  "pet-attack": "társállat-támadás",
  form: "alak",
  skill: "készség",
  elite: "Elit-készség",
  condition: "kór",
};

/** A skill type id as its Hungarian noun; anything else as it came, unhyphened. */
function spaced(word: string): string {
  return SKILL_NOUN[word] ?? word.replaceAll("-", " ");
}

const TYPE_TEXT: Words["typeText"] = {
  attack: "Támadás.",
  spell: "Varázslat.",
  enchantment: "Bűbájvarázslat.",
  hex: "Átokvarázslat.",
  signet: "Pecsét.",
  shout: "Kiáltás.",
  stance: "Állás.",
  preparation: "Előkészület.",
  glyph: "Glifa.",
  chant: "Kántálás.",
  echo: "Visszhang.",
  "weapon-spell": "Fegyvervarázslat.",
  "nature-ritual": "Természetrítus.",
  "binding-ritual": "Kötőrítus.",
  ward: "Védőkör-varázslat.",
  well: "Kútvarázslat.",
  "item-spell": "Tárgyvarázslat.",
  trap: "Csapda.",
  "pet-attack": "Társállat-támadás.",
  form: "Alak.",
  skill: "Készség.",
};

function typeName(type: SkillKind): string {
  return TYPE_TEXT[type].replace(/\.$/, "").toLowerCase();
}

/** A type as the word "non-" negates: "nem átok". */
const TYPE_FIRST_WORD: Record<SkillKind, string> = {
  attack: "támadó",
  spell: "varázslat",
  enchantment: "bűbáj",
  hex: "átok",
  signet: "pecsét",
  shout: "kiáltás",
  stance: "állás",
  preparation: "előkészület",
  glyph: "glifa",
  chant: "kántálás",
  echo: "visszhang",
  "weapon-spell": "fegyvervarázslat",
  "nature-ritual": "természetrítus",
  "binding-ritual": "kötőrítus",
  ward: "védőkör",
  well: "kút",
  "item-spell": "tárgyvarázslat",
  trap: "csapda",
  "pet-attack": "társállat",
  form: "alak",
  skill: "készség",
};

const DAMAGE_STEM: Record<DamageKind, string> = {
  slashing: "vágó",
  piercing: "szúró",
  blunt: "zúzó",
  fire: "tűz",
  cold: "hideg",
  lightning: "villám",
  earth: "föld",
  chaos: "káosz",
  dark: "sötét",
  holy: "szent",
  shadow: "árnyék",
  typeless: "",
};

function typeWord(type: DamageKind): string {
  return type === "typeless" ? "" : ` ${DAMAGE_STEM[type]}`;
}

/** A damage stem said by `typeWord`, or a raw English type, as its noun: "tűzsebzés", "sebzés". */
function damageOf(stem: string): string {
  const word = stem.trim();
  const known = DAMAGE_STEM[word as DamageKind] as string | undefined;
  const hungarian = known ?? word;
  return hungarian === "" ? "sebzés" : `${hungarian}sebzés`;
}

/** A damage kind by id, the two broad kinds as adjectives. */
function damageNamed(type: DamageKind | "elemental" | "physical"): string {
  return type === "physical"
    ? "fizikai sebzés"
    : type === "elemental"
      ? "elemi sebzés"
      : damageOf(DAMAGE_STEM[type]);
}

/** "63 tűzsebzés". */
function damageAmount(amount: string, type: DamageKind): string {
  return `${amount} ${damageOf(DAMAGE_STEM[type])}`;
}

const NEEDED_WEAPON: Record<Weapon, string> = {
  axe: "balta",
  sword: "kard",
  hammer: "kalapács",
  daggers: "tőrök",
  scythe: "kasza",
  spear: "lándzsa",
  bow: "íj",
  melee: "közelharci fegyver",
};

/** "with an axe": "baltával". */
const WITH_WEAPON: Record<Weapon, string> = {
  axe: "baltával",
  sword: "karddal",
  hammer: "kalapáccsal",
  daggers: "tőrökkel",
  scythe: "kaszával",
  spear: "lándzsával",
  bow: "íjjal",
  melee: "közelharci fegyverrel",
};

/** "wielding an axe" as a phrase that takes no further suffix. */
function wielding(weapon: Weapon | undefined): string {
  return weapon === undefined
    ? ""
    : weapon === "daggers"
      ? ", ha tőröket forgatsz"
      : `, ha ${acc(NEEDED_WEAPON[weapon])} forgatsz`;
}

const WEAPON_WORD: Record<Weapon, string> = {
  axe: "balta",
  sword: "kard",
  hammer: "kalapács",
  daggers: "tőr",
  scythe: "kasza",
  spear: "lándzsa",
  bow: "íj",
  melee: "közelharci",
};

/** A weapon's attacks as a compound: "baltatámadások", "közelharci támadások". */
function weaponAttack(weapon: Weapon | undefined): string {
  return weapon === undefined
    ? "támadás"
    : weapon === "melee"
      ? "közelharci támadás"
      : `${WEAPON_WORD[weapon]}támadás`;
}

/** Raw weapon or chain words that reach a sentence, put in Hungarian. */
function weaponIds(text: string): string {
  return text
    .replace(/\b(axe|sword|hammer|daggers|dagger|scythe|spear|bow|melee)\b/g, (id) =>
      id === "dagger" ? "tőr" : WEAPON_WORD[id as Weapon],
    )
    .replace(/\boff-hand\b/g, "mellékkezes")
    .replace(/\blead\b/g, "nyitó")
    .replace(/\bdual\b/g, "kettős")
    .replace(/\bprojectile\b/g, "távolsági");
}

const CHAIN_ADJECTIVE: Readonly<Record<string, string>> = {
  lead: "nyitó",
  "off-hand": "mellékkezes",
  dual: "kettős",
};

function share(fraction: number): string {
  return fraction === 0.5 ? "fele" : `${String(Math.round(fraction * 100))}%-a`;
}

/** `share` before the noun it is of: "a fele", "25%-a". */
function shareOf(fraction: number, what: string): string {
  return fraction === 0.5 ? `${what} fele` : `${what} ${String(Math.round(fraction * 100))}%-a`;
}

function damageTaken(multiplier: number): string {
  if (multiplier === 2) {
    return "dupla";
  }
  if (multiplier === 0.5) {
    return "fele";
  }
  return `${String(Math.round(multiplier * 100))}%`;
}

const TRIGGER_WHEN: Words["triggerWhen"] = {
  "bearer-casts-spell": "varázslatot használ",
  "bearer-attacks": "támad",
  "bearer-attack-begins": "támad",
  "bearer-uses-skill": "készséget használ",
  "bearer-applies-hex": "átkot alkalmaz",
  "bearer-hits": "támadással talál",
  "bearer-fails-to-hit": "nem talál",
  "bearer-takes-physical-damage": "fizikai sebzést szenved",
  "bearer-takes-elemental-damage": "elemi sebzést szenved",
  "bearer-takes-damage": "sebzést szenved",
  "bearer-takes-damage-from-foe": "sebzést vagy életerőlopást szenved el egy ellenségtől",
  "bearer-health-drops-below": "életereje sebzés miatt egy határ alá esik",
  "bearer-fatal-damage-negated": "elkerül egy halálos sebzést",
  "bearer-hit-by-attack": "egy ellenség támadása eltalálja",
  "bearer-targeted-by-foe": "egy ellenség varázslatának vagy támadásának célpontja lesz",
  "bearer-healed-by-skill": "egy készség gyógyítja",
  "bearer-blocks-melee": "hárít egy közelharci támadást",
  "bearer-blocks-projectile": "hárít egy lövedéket",
  "bearer-blocks": "hárít",
  "bearer-interrupted": "megszakítják",
  "bearer-knocked-down": "leütik",
  "bearer-sacrifices-health": "életerőt áldoz fel",
  "bearer-knockdown-prevented": "elkerül egy leütést",
  "bearer-gains-hex-or-enchantment": "átkot vagy bűbájt kap",
  "bearer-gains-enchantment": "bűbájt kap",
  "bearer-loses-enchantment": "elveszít egy bűbájt",
  "bearer-loses-condition": "elveszít egy kórt",
  "bearer-creates-creature": "lényt hoz létre",
  "bearer-gains-condition": "új kórt kap",
  "bearer-chant-or-shout-ends": "egy kántálás vagy kiáltás véget ér rajta",
  "bearer-energy-empty": "elfogy az energiája",
  "bearer-energy-drops-empty": "energiája 0-ra csökken",
  "source-targets-bearer": "a készséged célpontja lesz",
  "source-bearer-apart": "messze kerül tőled",
  "bearer-dies": "meghal",
  ends: "véget ér",
  "ends-early": "idő előtt véget ér",
  expires: "lejár",
};

/** A third-person verb said to "you", and said of "they". */
const VERBS: Readonly<Record<string, readonly [string, string]>> = {
  használ: ["használsz", "használnak"],
  támad: ["támadsz", "támadnak"],
  alkalmaz: ["alkalmazol", "alkalmaznak"],
  talál: ["találsz", "találnak"],
  szenved: ["szenvedsz", "szenvednek"],
  elkerül: ["elkerülsz", "elkerülnek"],
  eltalálja: ["eltalál", "eltalálja őket"],
  lesz: ["leszel", "lesznek"],
  gyógyítja: ["gyógyít", "gyógyítja őket"],
  hárít: ["hárítasz", "hárítanak"],
  megszakítják: ["megszakítanak", "megszakítják őket"],
  leütik: ["leütnek", "leütik őket"],
  áldoz: ["áldozol", "áldoznak"],
  kap: ["kapsz", "kapnak"],
  elveszít: ["elveszítesz", "elveszítenek"],
  hoz: ["hozol", "hoznak"],
  kerül: ["kerülsz", "kerülnek"],
  meghal: ["meghalsz", "meghalnak"],
  ér: ["érsz", "érnek"],
  lejár: ["lejársz", "lejárnak"],
  van: ["vagy", "vannak"],
  nincs: ["nem vagy", "nincsenek"],
  mozog: ["mozogsz", "mozognak"],
  varázsol: ["varázsolsz", "varázsolnak"],
  tart: ["tartasz", "tartanak"],
  forgat: ["forgatsz", "forgatnak"],
  irányít: ["irányítasz", "irányítanak"],
  veszi: ["veszed", "veszik"],
  áll: ["állsz", "állnak"],
  célozza: ["célzod", "célozzák"],
  hajt: ["hajtasz", "hajtanak"],
  fekszik: ["fekszel", "fekszenek"],
  esik: ["esik", "esik"],
};

/** Possessives and places that turn to "you" instead of the verb. */
const YOUR_FORMS: readonly (readonly [RegExp, string])[] = [
  [/(?<!\p{L})rajta(?!\p{L})/gu, "rajtad"],
  [/(?<!\p{L})életereje(?!\p{L})/gu, "életerőd"],
  [/(?<!\p{L})energiája(?!\p{L})/gu, "energiád"],
  [/(?<!\p{L})varázslata(?!\p{L})/gu, "varázslatod"],
  [/(?<!\p{L})neki(?!\p{L})/gu, "neked"],
];

function conjugate(phrase: string, person: 0 | 1): string {
  return phrase.replace(/[a-záéíóöőúüű]+/gi, (word) => VERBS[word]?.[person] ?? word);
}

/** "varázslatot használ" said to its holder: "varázslatot használsz". */
function secondPerson(phrase: string): string {
  let swapped = phrase;
  for (const [pattern, said] of YOUR_FORMS) {
    swapped = swapped.replace(pattern, said);
  }
  return swapped === phrase ? conjugate(phrase, 0) : swapped;
}

/**
 * A condition "Ha a célpont …" said of someone else: "it" drops the
 * subject, "you" and "they" change the verb and the places.
 */
function personal(text: string, who: "it" | "you" | "they"): string {
  const match = /^(Ha|ha) (.*)$/s.exec(text);
  if (match === null) {
    return text;
  }
  const [, lead = "Ha", rest = ""] = match;
  const placed = rest
    .replace(/\ba célponton\b/, who === "you" ? "rajtad" : who === "they" ? "rajtuk" : "rajta")
    .replace(/\ba célpontnak\b/, who === "you" ? "neked" : who === "they" ? "nekik" : "neki")
    .replace(
      /\ba célpont életereje\b/,
      who === "you" ? "az életerőd" : who === "they" ? "az életerejük" : "az életereje",
    )
    .replace(/\ba célpont társállata\b/, who === "you" ? "a társállatod" : "a társállata")
    .replace(/\ba célpontra\b/, who === "you" ? "rád" : who === "they" ? "rájuk" : "rá");
  const bare = placed.startsWith("a célpont ");
  const subjectless = bare ? placed.slice("a célpont ".length) : placed;
  if (who === "it" || !bare) {
    return `${lead} ${subjectless}`;
  }
  return `${lead} ${conjugate(subjectless, who === "you" ? 0 : 1)}`;
}

/** Conditions under one "Ha", the target named once: "Ha a célpont mozog vagy támad". */
function joinedConditions(texts: readonly string[], none: string, joint: string): string {
  const [first, ...rest] = texts;
  const sameSubject = (text: string): boolean => text.startsWith("Ha a célpont ");
  return [
    first ?? none,
    ...rest.map((text) =>
      first !== undefined && sameSubject(first) && sameSubject(text)
        ? text.slice("Ha a célpont ".length)
        : text.replace(/^Ha /, ""),
    ),
  ].join(joint);
}

const TYPE_NAMES = new Set(
  Object.values(TYPE_TEXT).map((text) => text.replace(/\.$/, "").toLowerCase()),
);

/** "pecsét készség" said as "pecsét", "támadás készség" as "támadókészség". */
function skillWords(words: string): string {
  return words.replace(/(\S+) készség$/, (whole, kind: string) =>
    kind === "támadás" ? "támadókészség" : TYPE_NAMES.has(kind) ? kind : whole,
  );
}

/** The "if" a condition leads with. */
function dropIf(text: string): string {
  return text.replace(/^(?:Ha|ha) /, "");
}

function negatedText(text: string): string {
  const rules: readonly (readonly [RegExp, string])[] = [
    [/^Ha (.+) (\S+%) alatt van$/, "Ha $1 legalább $2"],
    [/^Ha (.+) (\S+%) fölött van$/, "Ha $1 legfeljebb $2"],
    [/^Ha (a célpontnak|neked) kevesebb /, "Ha $1 legalább annyi "],
    [/^Ha (a célpontnak|neked) több /, "Ha $1 legfeljebb annyi "],
    [/^Ha (több|kevesebb) /, "Ha nem $1 "],
    [/^Ha (a célpont|te) nincs /, "Ha $1 "],
    [/^Ha (a célponton|rajtad) nincs /, "Ha $1 van "],
    [/^Ha (a célponton|rajtad) van (?:egy )?/, "Ha $1 nincs "],
    [/^Ha (van) /, "Ha nincs "],
    [/^Ha (nincs) /, "Ha van "],
    [/^Ha (a célpont|te) nem /, "Ha $1 "],
    [/^Ha (a célpont) (.+) van$/, "Ha $1 nincs $2"],
    [/^Ha (a célpont) /, "Ha $1 nem "],
  ];
  for (const [pattern, said] of rules) {
    if (pattern.test(text)) {
      return text.replace(pattern, said);
    }
  }
  return `Kivéve, ${lowerFirst(text)}`;
}

/** "Ha a célpont …" of the caster's own: "Ha …-sz". */
function yourCondition(text: string): string {
  return text.startsWith("Ha a célpont") ? personal(text, "you") : text;
}

/** GW1's words for the area radii, as adverbs. */
function inHungarian(
  table: ReadonlyMap<number, string>,
  hungarian: Readonly<Record<string, string>>,
): ReadonlyMap<number, string> {
  return new Map([...table].map(([radius, english]) => [radius, hungarian[english] ?? english]));
}

const AREA_TEXT = inHungarian(EN_WORDS.areaText, {
  adjacent: "a szomszédban",
  nearby: "a közelben",
  "in the area": "a területen",
  "in earshot": "hallótávolságon belül",
  "in compass range": "iránytű-távolságon belül",
});

/** The same radii as adjectives before a noun: "közeli ellenségek". */
const AREA_ADJECTIVE = inHungarian(EN_WORDS.areaText, {
  adjacent: "szomszédos",
  nearby: "közeli",
  "in the area": "a területen lévő",
  "in earshot": "hallótávolságon belüli",
  "in compass range": "iránytű-távolságon belüli",
});

const AREA_AROUND_TARGET = inHungarian(EN_WORDS.areaAroundTarget, {
  "adjacent to it": "vele szomszédos",
  "nearby it": "a közelében lévő",
  "in the area around it": "a körülötte lévő területen álló",
  "in earshot of it": "a hallótávolságán belüli",
});

/** The same, said after whom it reaches: "a közelében". */
const AREA_AROUND_TARGET_ADVERB = inHungarian(EN_WORDS.areaAroundTarget, {
  "adjacent to it": "mellette",
  "nearby it": "a közelében",
  "in the area around it": "a körülötte lévő területen",
  "in earshot of it": "a hallótávolságán belül",
});

const AREA_AROUND_CREATED = inHungarian(EN_WORDS.areaAroundCreated, {
  "adjacent to that creature": "annak a lénynek a szomszédságában",
  "near that creature": "annak a lénynek a közelében",
  "in earshot of that creature": "annak a lénynek a hallótávolságán belül",
});

/** "near you": the area words already say it round you. */
function nearYou(radius: number, radius2: string): string {
  return AREA_TEXT.get(radius) ?? `tőled ${radius2} egységen belül`;
}

/** The creatures a count of yours counts, by id. */
const CREATURE: Readonly<Record<string, string>> = {
  minion: "szolga",
  spirit: "szellem",
  creature: "lény",
};

/** "all your other attack skills": the raw kinds a recharge names. */
const OTHER_SKILLS: Readonly<Record<string, string>> = {
  attack: "támadókészségedet",
  signet: "pecsétedet",
};

/** A phrase "to" someone: "ellenségek" to "ellenségeknek". */
function dative(phrase: string): string {
  return onLast(phrase, (word) =>
    /[aá]$/.test(word)
      ? `${word.replace(/a$/, "á")}nak`
      : /[eé]$/.test(word)
        ? `${word.replace(/e$/, "é")}nek`
        : `${word}${harmony(word) === "back" ? "nak" : "nek"}`,
  );
}

/** "per" one: "szövetséges" to "szövetségesenként". */
function perEach(phrase: string): string {
  return onLast(phrase, (word) => {
    if (/[aá]$/.test(word)) {
      return `${word.replace(/a$/, "á")}nként`;
    }
    if (/[eé]$/.test(word)) {
      return `${word.replace(/e$/, "é")}nként`;
    }
    if (VOWEL.test(word.slice(-1))) {
      return `${word}nként`;
    }
    const kind = harmony(word);
    return `${word}${kind === "back" ? "onként" : kind === "round" ? "önként" : "enként"}`;
  });
}

/** A heal said after "kap" in a splash: "50 életerőnyit gyógyít" to "50 életerőnyit". */
function gainWording(text: string): string {
  const amount = lowerFirst(text)
    .replace(/^gyógyít /, "")
    .replace(/ gyógyít(?= |$)/, "");
  return amount.includes("életerő") ? amount : `${amount} életerőt`;
}

/** A steal said of the caster: "lop" to "lopsz". */
function stealsWording(text: string): string {
  return lowerFirst(text)
    .replace(/(?<!\p{L})lop(?!\p{L})/u, "lopsz")
    .replace(/(?<!\p{L})szív el(?!\p{L})/u, "szívsz el");
}

/** A resurrection said of those a splash reaches. */
function returnedWording(text: string): string {
  return lowerFirst(text).replace(/^feltámasztja a célpontot/, "feltámadnak");
}

/** An area as an adverb: "a közelben", "300 egységen belül". */
function within(radius: number, radius2: string): string {
  return AREA_TEXT.get(radius) ?? `${radius2} egységen belül`;
}

/** An area as an adjective: "közeli", "300 egységen belüli". */
function withinAdjective(radius: number, radius2: string): string {
  return AREA_ADJECTIVE.get(radius) ?? `${radius2} egységen belüli`;
}

/** An adverb area said as an adjective, when it is one of ours. */
function adjectiveOf(area: string): string {
  for (const [radius, adverb] of AREA_TEXT) {
    if (adverb === area) {
      return AREA_ADJECTIVE.get(radius) ?? area;
    }
  }
  return area.replace(/egységen belül$/, "egységen belüli").replace(/ belül$/, " belüli");
}

const AURA_WHO: Words["auraWho"] = {
  all: "Nem szellem lények",
  allies: "Nem szellem szövetségesek",
  foes: "Nem szellem ellenségek",
};

const AREA_WHO: Words["areaWho"] = {
  enemies: "Ellenségek",
  allies: "Szövetségesek",
  all: "Mindenki",
};

const SPLASH_SIDE: Words["splashSide"] = {
  foes: "ellenségek",
  "foe-creatures": "ellenséges lények",
  "foe-minions": "ellenséges szolgák",
  allies: "szövetségesek",
  "non-spirit-allies": "nem szellem szövetségesek",
  party: "osztagtagok",
  "own-spirits": "szellemeid",
  "own-minions": "egyéb szolgáid",
  "allied-minions": "szövetséges szolgák",
};

const TARGET_TEXT: Words["targetText"] = {
  self: "Önmagad",
  "single-enemy": "Egy ellenség",
  "single-ally": "Egy szövetséges",
  "single-other-ally": "Egy másik szövetséges",
  "single-any": "Bármely célpont",
  "single-dead-ally": "Egy halott szövetséges",
  "allied-spirit": "Egy szövetséges szellem",
  "enemy-spirit": "Egy ellenséges szellem",
  "enemy-minion": "Egy ellenség szolgája",
  "own-minion": "Egy szolgád",
  "allied-minion": "Egy szövetséges szolga",
  "allied-summoned-creature": "Egy szövetséges megidézett lény",
  "single-ally-not-spirit": "Egy szövetséges, nem szellem",
  companion: "A társállatod",
  "living-companion": "Az élő társállatod",
};

/** "on an ally": the place a used skill aims, onto. */
const TARGETS_WORDS: Words["targetsWords"] = {
  ally: "egy szövetségesre",
  "other-ally": "egy másik szövetségesre",
  foe: "egy ellenségre",
};

const NEXT_SKILL = "a következő alkalommal, amikor készséget használ";
const YOUR_NEXT_SKILL = "a következő alkalommal, amikor készséget használsz";
const DROPPED = "eldobáskor";

const NEXT_SKILL_KIND: Words["nextSkillKind"] = {
  "attack-skill": ["támadókészség", "támadókészség"],
  spell: ["varázslat", "varázslat"],
  hex: ["átok", "átok"],
  signet: ["pecsét", "pecsét"],
  "signet-at-foe": ["ellenségre irányuló pecsét", "ellenségre irányuló pecsét"],
  "shout-or-chant": ["kiáltás vagy kántálás", "kiáltás vagy kántálás"],
  any: ["készség", "készség"],
};

/** A "who" of a splash that may be said possessively already: "szellemeid". */
function isYours(who: string): boolean {
  return /(?:id|od|ed|öd|ád|éd)$/.test(who.trim().split(" ")[0] ?? "") || who.startsWith("többi ");
}

/** "a(z)" before a "who" unless it already says whose: "az ellenségek", "szellemeid". */
function the(who: string): string {
  return isYours(who) ? who : article(who);
}

/** "a(z)" before a phrase that has none yet. */
function article(phrase: string): string {
  return /^az? /.test(phrase) ? phrase : az(phrase);
}

/** "the next time you block a melee attack" answered as "if it is a melee attack". */
function blockAnswer(text: string): string {
  return text.replace(
    /^a következő alkalommal, amikor (?:hárítasz|hárít) egy (\S+ )?(\S+?)t(?=\b|:|,)/,
    (_, adjective: string | undefined, noun: string) =>
      `ha az egy ${adjective ?? ""}${noun.replace(/á$/, "a").replace(/é$/, "e")}`,
  );
}

const ONE: Readonly<Record<string, string>> = {
  ellenségek: "ellenség",
  szövetségesek: "szövetséges",
  lények: "lény",
  szolgák: "szolga",
  osztagtagok: "osztagtag",
  szellemek: "szellem",
  szellemeid: "szellemed",
  szolgáid: "szolgád",
  Ellenségek: "Ellenség",
  Szövetségesek: "Szövetséges",
  Szellemeid: "Szellemed",
  Szolgáid: "Szolgád",
  Osztagtagok: "Osztagtag",
};

/** A plural "who" after a numeral or "az összes", where Hungarian wants one. */
function one(who: string): string {
  return who.replace(
    /(?<!\p{L})(ellenségek|szövetségesek|lények|szolgák|osztagtagok|szellemek|szellemeid|szolgáid|Ellenségek|Szövetségesek|Szellemeid|Szolgáid|Osztagtagok)(?!\p{L})/u,
    (word) => ONE[word] ?? word,
  );
}

/** Whether a "who" takes a singular verb: after a numeral, "legfeljebb", "az összes", "minden". */
function singular(who: string): boolean {
  const text = plainText(who).trim().toLowerCase();
  return (
    /^(legfeljebb|az összes|minden|egy|a célpont|az a|a legközelebbi|ő)(?!\p{L})/u.test(text) ||
    /^\d/.test(text) ||
    !/(?:ek|ok|ök|ák|ék|id|ei|ai|ái|éi|jai|jei)(?:,|$| )/.test(text)
  );
}

/** A verb agreeing with `who`: "szenved" or "szenvednek". */
function agree(who: string, one: string, many: string): string {
  return singular(who) ? one : many;
}

/** "on the bearer" from `youTheBearer`: "rajtad", "a viselőn". */
function onBearer(bearer: string): string {
  return bearer === "te" ? "a rajtad" : `${bearer}n`;
}

/** "onto the bearer": "rád", "a viselőre". */
function ontoBearer(bearer: string): string {
  return bearer === "te" ? "a rád" : `${bearer}re`;
}

const ARROWS_WHEN: Words["arrowsWhen"] = {
  "bearer-hits": "találnak",
  "bearer-fails-to-hit": "nem találnak",
};

export default {
  capitalize,
  lowerAll: (text) => text.toLowerCase(),
  spaced,
  typeName,
  typeFirstWord: (type) => TYPE_FIRST_WORD[type],
  blockAnswerWording: blockAnswer,
  loseWording: (text, fromSource, bearerIsFoe) =>
    text
      .replace(
        /^A célzott ellenség veszít/,
        fromSource ? "veszítesz" : bearerIsFoe ? "veszít" : "veszíts",
      )
      .replace(/energiapontja/, "energiapontod"),
  bearerWording: (text, bearerIsCaster) =>
    text
      .replace(/^A célpont kap/, "kap")
      .replace(/^A célpont veszít/, bearerIsCaster ? "veszítesz" : "veszít"),
  ifItWording: (text) => (text.startsWith("Ha a célpont") ? personal(text, "it") : text),
  gainWording,
  loseTargetWording: (text) => lowerFirst(text).replace(/^a célpont veszít/, "veszítenek"),
  stealsWording,
  returnedWording,
  yourMinionsWording: (text) => text.replace(/^Egyéb szolgáid/, "Szolgáid"),
  onlyIfWording: (text) =>
    text.startsWith("Ha ") ? dropIf(personal(text, "they")) : lowerFirst(text),
  splashOnlyClause: (condition) => (condition === "" ? "" : `, ha ${condition}`),
  eachOfWording: (reached, condition) =>
    condition === "" ? reached : `${reached} közül mindegyik, ha ${condition}`,
  requiresWording: (text) => text.replace(/^Ha /, "Csak ha "),
  requirementWording: (text) =>
    text.startsWith("Ha ") ? `csak ${lowerFirst(text)}` : lowerFirst(text),
  requirementLine: (text) => lowerFirst(text).replace(/\.$/, ""),
  anyOfWording: (texts) => joinedConditions(texts, "Soha", " vagy "),
  allOfWording: (texts) => joinedConditions(texts, "Mindig", " és "),
  seconds,
  blockedAttacks: { all: "támadások", melee: "közelharci támadások", projectile: "lövedékek" },
  blockedAttack: { all: "támadás", melee: "közelharci támadás", projectile: "lövedék" },
  damageTaken,
  triggerWhen: TRIGGER_WHEN,
  secondPerson,
  arrowsWhen: ARROWS_WHEN,
  chantOrShoutEnds: "valahányszor kántálás vagy kiáltás ér véget rajta",
  energyEmpty: "ha az energiája eléri a 0-t",
  dropped: DROPPED,
  targetsWords: TARGETS_WORDS,
  nextSkill: NEXT_SKILL,
  yourNextSkill: YOUR_NEXT_SKILL,
  creates: "valahányszor lényt hozol létre",
  areaAroundCreated: AREA_AROUND_CREATED,
  nextSkillKind: NEXT_SKILL_KIND,
  lowerFirst,
  aCategory,
  negatedText,
  yourCondition,
  typeWord,
  splashSide: SPLASH_SIDE,
  auraWho: AURA_WHO,
  groundAnchorText: {
    caster: "a helyeden",
    corpse: "a helyén",
    target: "a célpontod helyén",
  },
  share,
  categoryNoun,
  weaponText: {
    axe: "Baltatámadás",
    sword: "Kardtámadás",
    hammer: "Kalapácstámadás",
    daggers: "Tőrtámadás",
    scythe: "Kaszatámadás",
    spear: "Lándzsatámadás",
    bow: "Íjtámadás",
    melee: "Közelharci támadás",
  },
  chainRoleText: {
    lead: "Nyitótámadás.",
    "off-hand": "Mellékkezes támadás.",
    dual: "Kettős támadás.",
  },
  followsText: {
    lead: "Nyitótámadást kell követnie.",
    "off-hand": "Mellékkezes támadást kell követnie.",
    dual: "Kettős támadást kell követnie.",
  },
  neededWeapon: NEEDED_WEAPON,
  weaponWord: WEAPON_WORD,
  typeText: TYPE_TEXT,
  areaText: AREA_TEXT,
  areaAroundTarget: AREA_AROUND_TARGET,
  targetText: TARGET_TEXT,
  areaWho: AREA_WHO,
  s: () => " mp",
  onTarget: () => "a célponton",
  composedLastsAtBase: (p) => (p.lasts === p.at ? p.base : `${seconds(p.lasts)} (${p.base})`),
  attributes: (p) => `${p.name} tulajdonságok`,
  attributes2: () => "tulajdonságok",
  attributePrimaryS: (p) =>
    p.scope === "primary" ? "elsődleges tulajdonság" : `${scopeWords(p.scope)} tulajdonságok`,
  setTo: (p) => `${scopeWords(p.scope)} értéke ${p.rank}`,
  allAttributes: () => "minden tulajdonság",
  toAllAllAttributes: (p) => `${capitalize(scopeWords(p.value))}: ${p.amount}`,
  renewedWheneverAChantOrShoutEnds: (p) =>
    `megújul, valahányszor kántálás vagy kiáltás ér véget ${p.selfOnly ? "rajtad" : "rajta"}`,
  renewedWheneverYouCastItCastsA: (p) =>
    `megújul, valahányszor ${p.selfOnly ? "varázslatot használsz" : "varázslatot használ"}`,
  reappliedWheneverYouCastItCastsA: (p) =>
    `újra hatni kezd, valahányszor ${p.selfOnly ? "varázslatot használsz" : "varázslatot használ"} egy ellenségre`,
  renewedWheneverYouTakeItTakesElemental: (p) =>
    `megújul, valahányszor ${p.selfOnly ? "elemi sebzést szenvedsz" : "elemi sebzést szenved"}`,
  renewedWheneverAnEnchantmentOnYouIt: (p) =>
    `megújul, valahányszor egy bűbáj véget ér ${p.selfOnly ? "rajtad" : "rajta"}`,
  gainAdrenalineFasterSlower: (p) =>
    `${by(p.shown)} ${p.faster > 0 ? "gyorsabban" : "lassabban"} nyer adrenalint`,
  onTheBearerExpireFaster: (p) =>
    `a viselőn lévő ${categoryIds(p.what)} ${by(p.stat)} gyorsabban járnak le`,
  enchantmentsAndStances: () => "bűbájok és állások",
  enchantments: () => "bűbájok",
  stances: () => "állások",
  yourAttacksAgainstItHaveCriticalChance: (p) =>
    `ellene a támadásaid ${p.criticalChanceBonus}% eséllyel kritikusak`,
  armorAgainstYourAttacksWhileItHas: (p) =>
    `${p.armorModifier} páncél a támadásaid ellen${p.onlyWhileNoOtherHex ? ", amíg nincs rajta más átok" : ""}`,
  youTheBearer: (p) => (p.selfOnly ? "te" : "a viselő"),
  endsIfYouEndsIfTheBearer: (p) =>
    p.selfOnly ? `véget ér, ha ${secondPerson(p.phrase)}` : `véget ér, ha a viselő ${p.phrase}`,
  healthDegeneration: (p) => `−${p.healthPips} életerő-degeneráció`,
  healthRegeneration: (p) => `+${p.healthPips} életerő-regeneráció`,
  healthRegenerationForEachEnchantmentOnYou: (p) =>
    `+${p.pips} életerő-regeneráció minden rajtad lévő bűbáj után (legfeljebb ${p.max})`,
  energyDegeneration: (p) => `−${p.energyPips} energia-degeneráció`,
  energyRegeneration: (p) => `+${p.energyPips} energia-regeneráció`,
  healthLostPerSkill: (p) => `−${p.amount} életerő minden használt készség után`,
  healthRegenerationForEachConditionOnYou: (p) =>
    `${p.healthPipsPerCondition} életerő-regeneráció minden rajtad lévő kór után`,
  health: () => "életerő",
  hex: () => "átok",
  energy: () => "energia",
  condition: () => "kór",
  regenerationForEachOnYou: (p) =>
    `${p.pips} ${p.what}-regeneráció minden rajtad lévő ${categoryIds(p.each)} után`,
  armorWhileWielding: (p) => `${p.sign}${p.armorModifier} páncél${wielding(p.weapon)}`,
  armorWhileNotMoving: (p) => `${p.armorWhileStill} páncél, amíg nem mozogsz`,
  healthPerSecondWhileMoving: (p) =>
    `${p.healthPerSecondWhileMoving} életerő másodpercenként, amíg mozog`,
  healthPerSecond: (p) => `+${p.healthPerSecond} életerő másodpercenként`,
  healthPerSecondMoreInEarshotOf: (p) =>
    `még +${p.healthPerSecondNearSpirit} életerő másodpercenként egy szellem hallótávolságán belül`,
  spellsCastInEarshotOfASpirit: (p) =>
    `a szellem hallótávolságán belül használt varázslatok ${p.faster}%-kal gyorsabban töltődnek újra`,
  chanceToDoubleStrikeWhileWielding: (p) =>
    `+${p.chance}% esély dupla csapásra${wielding(p.weapon)}`,
  armorNotBelow: (p) => `−${p.amount} páncél (de legalább ${p.floor})`,
  movesAtSpeed: (p) => `${p.speed}%-os sebességgel mozog`,
  movesAtSpeedWhileEnchanted: (p) => `${p.speed}%-os sebességgel mozog, amíg bűbáj van rajta`,
  speedBoostsHaveNoEffect: () => "a gyorsítások hatástalanok",
  cannotGainAdrenaline: () => "nem nyerhet adrenalint",
  whenThisEndsYouReturnToWhere: () => "amikor véget ér, visszatérsz oda, ahol használtad",
  whenThisEndsYouShadowStepTo: (p) =>
    `amikor véget ér, árnyéklépéssel ahhoz a szövetségeshez kerülsz, akire használtad, és minden készséged ${forSeconds(p.seconds)} letiltódik`,
  ofAttacksMiss: (p) => `a támadások ${p.attackMissChance}%-a célt téveszt`,
  maximumHealthAtMost: (p) => `−${p.fraction}% maximális életerő (legfeljebb ${p.cap})`,
  maximumHealth: (p) => `+${p.maxHealthBonus} maximális életerő`,
  maximumHealthPerEnchantment: (p) =>
    `+${p.maxHealthBonusPerEnchantment} maximális életerő bűbájonként`,
  maximumEnergy: (p) => `+${p.maxEnergyBonus} maximális energia`,
  maximumHealthPerPointOfMaximumEnergy: (p) =>
    `+${p.per} maximális életerő minden maximális energiapont után`,
  yourMinionsDealDamage: (p) => `a szolgáid sebzése: ${p.minionDamageBonus}`,
  loseMaximumHealthEachTimeAMinion: (p) =>
    `a maximális életerőd ${p.minionHitHealthLossPercent}%-át veszíted el, valahányszor egy szolgád talál`,
  conditionsYouWouldReceiveGoToYour: () =>
    "a rád kerülő kórok helyetted a legközelebbi szolgádra kerülnek",
  healing: (p) => `${p.more ? "+" : "−"}${p.change} gyógyítás`,
  weaponDamage: (p) => `${p.change}% fegyversebzés`,
  dealsDamage: (p) => `${p.more ? "+" : "−"}${p.change} sebzést okoz`,
  noDeathPenalty: () => "nincs halálbüntetés",
  whenTheBearerDiesSoDoesIts: () => "ha a viselő meghal, a használója is meghal",
  alliesYouResurrectReturnWithHealthAnd: (p) =>
    `az általad feltámasztott szövetségesek +${p.health} életerővel és +${p.energy} energiával térnek vissza`,
  youDieTheBearerDiesWhenIt: (p) =>
    p.selfOnly ? "meghalsz, amikor véget ér" : "a viselő meghal, amikor véget ér",
  leavesAnExploitedCorpse: () => "elhasznált holttestet hagy hátra",
  takeFromPhysicalDamage: (p) => `${p.sign}${p.amount} elszenvedett fizikai sebzés`,
  elementalDamageTakenIsDamage: (p) =>
    `az elszenvedett elemi sebzés ${damageNamed(p.elementalDamageTakenAs)}`,
  physicalDamageTakenIsDamage: (p) =>
    `az elszenvedett fizikai sebzés ${damageNamed(p.physicalDamageTakenAs)}`,
  physicalDamageDealtIsDamage: (p) =>
    `az okozott fizikai sebzés ${damageNamed(p.physicalDamageDealtAs)}`,
  elementalDamageDealtIsDamage: (p) =>
    `az okozott elemi sebzés ${damageNamed(p.elementalDamageDealtAs)}`,
  takeFromSpiritsAttacks: (p) =>
    `${p.damageFromSpiritAttacks} elszenvedett sebzés a szellemek támadásaitól`,
  attacksAttacksDealDamage: (p) =>
    `${az(plural(weaponAttack(p.weapon)))} ${acc(damageNamed(p.attackDamageType))} okoznak`,
  attacksHaveArmorPenetration: (p) =>
    `a támadások ${p.attackArmorPenetration}%-os páncélátütéssel bírnak`,
  attacksAttacksDealLessMoreDamage: (p) =>
    `${az(plural(weaponAttack(p.weapon)))} ${by(p.amount)} ${p.delta < 0 ? "kevesebb" : "több"} sebzést okoznak`,
  and: () => " és ",
  immuneToAnd: (p) => `immunis rájuk: ${p.names}`,
  setOnFire: () => "felgyújtás",
  or: () => " vagy ",
  cannotBeOr: (p) => `nem érheti: ${p.names}`,
  attacksFromAttacks: (p) =>
    `${p.adrenalineGain}${p.adrenalineGainFasterFrom === "attacks" ? " a támadásokból" : ""}`,
  yourEliteEliteSkillSUse: (p) =>
    `${p.skillType === "elite" ? "Elit-készségeid" : yoursMany(spaced(p.skillType))} használata: ${p.name}`,
  uses: (p) => `${spaced(p.skillType)}-használat`,
  sUse: (p) => `a következő ${p.uses} ${spaced(p.skillType)} használata`,
  yourNext: (p) => `a következő ${p.next} ${p.name}`,
  spellsTakeAsLongToCast: (p) =>
    `a varázslatok használata ${times(p.castTimeMultiplier)} annyi ideig tart`,
  skillsButAttacksTakeAsLongTo: (p) =>
    `a nem támadó készségek aktiválása ${times(p.skillActivationMultiplier)} annyi ideig tart`,
  spellsAreInterruptedByAttacks: () => "a támadások megszakítják a varázslatait",
  slowerFaster: (p) => (p.attackDurationMultiplier > 1 ? "lassabban" : "gyorsabban"),
  attacksWhileWielding: (p) => `${p.change}%-kal ${p.way} támad${wielding(p.weapon)}`,
  conditionsYouApplyLastLongerWhileWielding: (p) =>
    `az általad okozott kórok ${p.longer}%-kal tovább tartanak${wielding(p.weapon)}`,
  enchantmentsYouMaintainCostTheUpkeep: (p) =>
    `a fenntartott bűbájaid fenntartási költsége ${times(p.upkeepMultiplier)} akkora`,
  spellsThatCauseOvercastCauseMoreAs: (p) =>
    `a túlterhelést okozó varázslatok befejezésükkor még ${p.overcastSurcharge} túlterhelést okoznak`,
  arrowsMoveAsFast: (p) =>
    `a nyílvesszők ${times(p.projectileSpeedMultiplier)} olyan gyorsan repülnek`,
  cannotCastSpells: () => "nem használhat varázslatot",
  cannotAttack: () => "nem támadhat",
  cannotUseResurrectionSkills: () => "nem használhat feltámasztó készséget",
  cannotBeTheTargetOfEnemySpells: (p) =>
    p.whileCasting
      ? "varázslás közben nem lehet ellenséges varázslatok célpontja"
      : "nem lehet ellenséges varázslatok célpontja",
  cannotBeTheTargetOfSpells: () => "nem lehet varázslatok célpontja",
  hostileSpellsTargetingYouFail: () => "a rád irányuló ellenséges varázslatok kudarcot vallanak",
  attacksAgainstYouMiss: () => "az ellened irányuló támadások célt tévesztenek",
  strippedOfAllEnchantmentsAndCannotBe: () => "elveszíti az összes bűbáját, és nem kaphat bűbájt",
  cannotBeTheTargetOfEnchantments: () => "nem lehet bűbájok célpontja",
  cannotUseShoutsOrChants: () => "nem használhat kiáltást vagy kántálást",
  cannotUseSignets: () => "nem használhat pecsétet",
  cannotBlockItsCasterSAttacks: () => "nem háríthatja a használója támadásait",
  cannotBeBlockedByBlindedFoes: () => "a megvakított ellenségek nem háríthatják",
  cannotBlock: () => "nem háríthat",
  renewedForSecondsIfMovingAsIt: (p) =>
    `${forSeconds(p.renewsWhileMoving)} megújul, ha lejártakor mozgásban vagy`,
  cannotBeKnockedDown: () => "nem lehet leütni",
  cannotBeKnockedDownByAFoe: () => "ellenség nem ütheti le",
  endsIfItPreventsAKnockdown: () => "véget ér, ha megakadályoz egy leütést",
  youDoNotSufferExtraDamageFrom: () => "a kritikus támadások nem okoznak neked többletsebzést",
  cannotLandCriticalHits: () => "nem vihet be kritikus találatot",
  immuneToCriticalHits: () => "immunis a kritikus találatokra",
  spellsHaveDoubleTheDivineFavorBonus: (p) =>
    `${capitalize(az(`${p.attribute} varázslatok`))} kétszeres Isteni kegy bónuszt kapnak`,
  attackSkillAttackSkills: (p) =>
    p.once
      ? p.attackSkillsOnly === true
        ? "támadókészséget"
        : { all: "támadást", melee: "közelharci támadást", projectile: "lövedéket" }[p.against]
      : p.attackSkillsOnly === true
        ? "támadókészségeket"
        : { all: "támadásokat", melee: "közelharci támadásokat", projectile: "lövedékeket" }[
            p.against
          ],
  whileBelowHealth: (p) => `, ${p.blockBelowHealth}% életerő alatt`,
  whileUnderOr: (p) => `, amíg ${categoryIds(p.value)} hatása alatt áll`,
  fromFoesUnderOr: (p) =>
    ` azoktól az ellenségektől, akik ${categoryIds(p.value)} hatása alatt állnak`,
  whileAttacking: (p) => (p.blockWhileAttacking ? ", amíg támadsz" : ""),
  blocksTheNextChanceToBlock: (p) =>
    p.once
      ? `hárítja a következő ${p.what}${p.attacker}${p.below}${p.under}${p.attacking}`
      : `${p.chance}% eséllyel hárítja a ${p.what}${p.attacker}${p.below}${p.under}${p.attacking}`,
  within: (p) => within(p.radius, p.radius2),
  alliesTo: (p) =>
    `szövetségesek ${p.around}, ${p.bearer === "te" ? "körülötted" : "a viselő körül"}: ${p.status}`,
  whileWielding: (p) => wielding(p.weapon),
  whileHoldingAWeaponOtherThan: (p) =>
    `, ha nem ${acc(NEEDED_WEAPON[p.not])}, hanem más fegyvert forgatsz`,
  againstFoesThatAreNotMoving: (p) =>
    p.criticalChanceBonusVersus === undefined ? "" : " a nem mozgó ellenségek ellen",
  criticalChance: (p) => `${p.chance}% kritikus esély${p.holding}${p.versus}`,
  gainEnergyPerCriticalHit: (p) => `${p.energyPerCritical} energia minden kritikus találatért`,
  wheneverYouSuccessfullyLandACriticalHit: (p) =>
    `valahányszor kritikus találatot viszel be, ${p.healthPerCritical} életerőt kapsz`,
  refreshesEveryTimeYouLandACritical: () => "megújul, valahányszor kritikus találatot viszel be",
  theNextTimeYouLandACritical: (p) =>
    p.endsWhenFired
      ? "a következő alkalommal, amikor kritikus találatot viszel be"
      : "valahányszor kritikus találatot viszel be",
  with: (p) => (p.weapon === undefined ? p.critical : `${p.critical} ${WITH_WEAPON[p.weapon]}`),
  removeStatusFromYourTarget: (p) =>
    p.kind === "remove-status"
      ? `${p.when}: ${lowerFirst(p.text)} a célpontodról`
      : `${p.when}: ${lowerFirst(p.text)}`,
  ifOneIsRemovedYouLoseEnergy: (p) =>
    `ha egyet eltávolítanak, ${p.energyIfRemoved} energiát veszítesz, különben véget ér`,
  endsAfterIncomingAttackS: (p) => `${p.endsAfterAttacks} bejövő támadás után véget ér`,
  endsAfterYourNextAttackSHit: (p) =>
    `a következő ${p.endsAfterAttackCount} támadásod után véget ér, akár talál, akár célt téveszt, akár hárítják`,
  noEffectWhileUnderOr: (p) =>
    `hatástalan, amíg ${categoryIds(p.suppressedWhileUnder)} hatása alatt áll`,
  yourNextAttackSCannotBeBlocked: (p) =>
    `a következő ${p.unblockableAttacks} támadásod nem hárítható`,
  attacksCannotBeBlocked: (p) => `${az(plural(weaponAttack(p.weapon)))} nem háríthatók`,
  whileYouWieldAnAWeapon: (p) =>
    `ha ${acc(damageNamed(p.weaponDamage))} okozó fegyvert forgatsz, ${p.hit}`,
  forEachEnchantmentRemovedSCasterLoses: (p) =>
    `minden eltávolított ${p.name} bűbáj után ${az(p.name2)} használója elveszíti maximális életereje ${p.percentOfMax}%-át`,
  with2: (p) => (p.weapon === undefined ? "" : ` ${WITH_WEAPON[p.weapon]}`),
  endsAfterHitS: (p) =>
    `${p.count} találat után véget ér${p.how === "" ? "" : ` (${p.how.trim()})`}`,
  spellSpells: (p) => (p.one ? "varázslat" : `${p.count} varázslat`),
  yourNextCostsCostLessEnergy: (p) =>
    `a következő ${yours(p.next)} ${by(p.costReduction)} kevesebb energiába kerül`,
  yourNextRechargesRechargeFaster: (p) =>
    `a következő ${yours(p.next)} ${p.rechargeFaster}%-kal gyorsabban töltődik újra`,
  forYourNext: (p) => `a következő ${yours(p.next)} esetén`,
  theirProjectilesMoveAsFast: (p) =>
    `a lövedékeik ${times(p.projectileSpeedMultiplier)} olyan gyorsan repülnek`,
  noOvercast: () => "nincs túlterhelés",
  spreadsToAdjacentCombatants: () => "átterjed a szomszédos harcolókra",
  nextAttackSkillDamage: (p) => `következő támadókészség: ${p.condition}: +${p.more} sebzés`,
  attacks: () => "támad",
  makesAMeleeAttack: () => "közelharci támadást hajt végre",
  moves: () => "mozog",
  takesDamage: (p) => `${p.damageTakenMultiplier} sebzést szenved`,
  takesDamageFromTheNextAttack: (p) =>
    `${damageTaken(p.attackDamageTakenMultiplier)} sebzést szenved a következő támadástól`,
  damageTaken2: (p) => `−${p.damageReduction} elszenvedett sebzés`,
  damageTakenPerRankOfAtMost: (p) =>
    `−${p.now} elszenvedett sebzés (${p.perRank} ${p.attribute}-szintenként, legfeljebb ${p.max})`,
  damageTakenMoreEachHit: (p) =>
    `−${p.step} elszenvedett sebzés, minden találattal további ${p.step}`,
  theNextHitDealsLessDamage: (p) =>
    `a következő találat ${by(p.nextDamageReduction)} kevesebbet sebez`,
  damageTakenWhileCastingS: (p) =>
    `−${p.amount} elszenvedett sebzés ${plural(spaced(p.skillType))} használata közben`,
  lessDamage: (p) => `${p.value}%-kal kevesebb ${damageNamed(p.type)}`,
  lessDamageFromFoesWithAHex: (p) =>
    `${p.fraction}%-kal kevesebb sebzés azoktól az ellenségektől, akiken ${p.name} átok van`,
  lessDamageFromFoesSufferingFrom: (p) =>
    `${p.fraction}%-kal kevesebb sebzés azoktól az ellenségektől, akiken ez van: ${p.name}`,
  damageTakenFromFoesWithLessHealth: (p) =>
    `−${p.damageReductionFromWeakerFoe} elszenvedett sebzés a kevesebb életerejű ellenségektől`,
  damageTakenFromFoesWithACondition: (p) =>
    `−${p.damageReductionFromConditionedFoe} elszenvedett sebzés a kórban szenvedő ellenségektől`,
  lessDamageFromSpells: (p) => `${p.less}%-kal kevesebb sebzés a varázslatoktól`,
  damageOverInASecondIsHealed: (p) =>
    `az egy másodpercen belül ${p.cap} fölött elszenvedett sebzés meggyógyul`,
  physicalItsPhysicalDamageTheDamageIt: (p) =>
    p.from === "physical" ? "a fizikai sebzésének" : "a támadásokból elszenvedett sebzésének",
  whichTakesLessOfIt: (p) => `, aki ${by(p.reduction)} kevesebbet szenved el belőle`,
  goesToItsCaster: (p) => `${p.hits} ${share(p.fraction)} a használójára száll át${p.less}`,
  theDamageYouTakeGoesToYour: (p) =>
    `${shareOf(p.redirectsDamageToMinion, "az elszenvedett sebzésed")} a legközelebbi szolgádra száll át`,
  damageFromASingleHitIsCapped: (p) =>
    `egyetlen találat sebzése legfeljebb a maximális életerő ${p.maxDamageFractionPerHit}%-a`,
  eachHitItCapsCostsTheCaster: (p) =>
    `minden így korlátozott találat ${p.casterEnergyPerReduction} energiájába kerül a használójának, és véget ér, ha a használója nem tud fizetni`,
  damageFromASingleAttackIsCapped: (p) =>
    `egyetlen támadás sebzése legfeljebb a maximális életerő ${p.attackDamageCapFraction}%-a`,
  lifeStolen: (p) => `−${p.lifeStealReduction} ellopott életerő`,
  yourHealthSacrificesAreLarger: (p) =>
    `az életerő-áldozataid ${p.sacrificeMultiplier}%-kal nagyobbak`,
  knockdownsLastAtLeastS: (p) =>
    `a leütések legalább ${forSeconds(p.knockdownMinSeconds)} tartanak`,
  itsSpiritLosesHealthEachTime: (p) =>
    `a szelleme minden alkalommal ${p.sourceLosesHealth} életerőt veszít`,
  reappliedAsItWouldEndWhileYou: (p) =>
    `amikor lejárna, újra hatni kezd, ha ${p.selfOnly ? "rajtad" : "rajta"} másik átok is van`,
  chantsAndShoutsLastLongerOnIt: (p) =>
    `a kántálások és kiáltások ${p.longer}%-kal tovább tartanak rajta`,
  attacksDealLessMoreDamage: (p) =>
    `a támadások ${by(p.attackDamageDelta)} ${p.attackDamageDelta2 < 0 ? "kevesebb" : "több"} sebzést okoznak`,
  movesFaster: (p) => `${p.moveSpeedMultiplier}%-kal gyorsabban mozog`,
  healthRegenerationDegeneration: (p) =>
    `${p.healthPips} életerő-${p.healthPips2 > 0 ? "regeneráció" : "degeneráció"}`,
  armor: (p) => `${p.armorModifier} páncél`,
  attacksFaster: (p) => `${p.value}%-kal gyorsabban támad`,
  aOr: (p) => `egy ${categoryIds(p.categories)}`,
  listComma: () => ", ",
  whileUnderOr2: (p) => `amíg ${categoryIds(p.under)} hatása alatt áll: ${p.gains}`,
  once: () => "egyszer",
  times: (p) => times(p.stat),
  endsAfterItTakesEffect: (p) => `véget ér, miután ${p.times} hatott`,
  theNextHexFailsAndItsCaster: (p) =>
    `a következő átok kudarcot vall, és a használója ${p.damage} sebzést szenved`,
  theNextSpellItCastsAtFoe: (p) =>
    `a következő varázslata, amelyet ${p.on === "foe-targeted" ? "ellenségre" : "szövetségesre"} használ, kudarcot vall: ${p.what}`,
  theNextTouchSkillsUsedAgainstYou: (p) =>
    `a következő ${p.failsFoeTouchSkills} ellened használt érintéses készség kudarcot vall`,
  foesWithinFoes: (p) =>
    p.area === undefined
      ? `${p.radius} egységen belüli ellenségek`
      : `${adjectiveOf(p.area)} ellenségek`,
  moreEachSecond: (p) => `, másodpercenként ${by(p.growth)} több`,
  eachSecondItAndTakeDamage: (p) =>
    `másodpercenként ${p.hitsBearer ? "ő és " : ""}${az(p.foes)} ${acc(`${p.damage} ${damageOf(p.kind)}`)} szenvednek${p.more}`,
  second: () => "másodpercben",
  seconds2: (p) => `${p.every} másodpercben`,
  everySecondSeconds: (p) => `minden ${p.value}: ${p.what}`,
  itsSpiritLosesHealthForEachOne: (p) =>
    `a szelleme ${p.amount} életerőt veszít minden megsebzett után`,
  itsSpiritLosesHealthForEachOne2: (p) =>
    `a szelleme ${p.amount} életerőt veszít minden meggyógyított után`,
  everyAttack: () => "minden",
  theNextAttack: () => "a következő",
  theNextAttacks: (p) => `a következő ${p.times}`,
  typelessAsDamage: (p) => (p.type === "typeless" ? "" : ` ${damageNamed(p.type)}ként`),
  ofTheDamageOfThatHitIt: (p) =>
    `${capitalize(p.attacks)} őt eltaláló támadás sebzésének ${p.share}%-a visszaszáll a támadóra${p.kind}, legfeljebb ${p.max}`,
  eachAttackItLandsHasAChance: (p) =>
    `minden általa bevitt támadás ${p.chance}% eséllyel helyette őt sebzi, legfeljebb ${p.max}`,
  theNextDamageOrLifeStealHeals: (p) =>
    `a következő sebzés vagy életerőlopás helyette ugyanannyit gyógyít, legfeljebb ${p.reversesNextDamage} életerőt`,
  theNextDamageIsNegatedAndIts: (p) =>
    `a következő sebzés semmissé válik, és helyette a forrása szenvedi el, legfeljebb ${p.cap}`,
  meleeAttacksNeitherHitNorFailTo: (p) =>
    `a közelharci támadások se nem találnak, se nem tévesztenek célt, helyette egyenként ${p.damage} sebzést okoznak`,
  allDamageHealsForThatMuchInstead: (p) =>
    `minden sebzés helyette ugyanannyit gyógyít, találatonként legfeljebb ${p.cap} életerőt`,
  theNextDamageOrLifeStealThat: (p) =>
    `a következő sebzés vagy életerőlopás, amely ${p.selfOnly ? "megölne" : "megölné"}, semmissé válik`,
  whenOneAllySIsSpentIt: () => "amikor az egyik szövetségesén elfogy, az összes többin is véget ér",
  gainMoreStrikeStrikesOfAdrenalinePer: (p) =>
    `találatonként ${p.extraStrikesPerHit} ütésnyivel több adrenalint nyer`,
  skillsRechargeFaster: (p) =>
    `a készségek ${p.skillRechargeFaster}%-kal gyorsabban töltődnek újra`,
  skillsCostMoreLessEnergy: (p) =>
    `a készségek ${p.change}%-kal ${p.change2 > 0 ? "több" : "kevesebb"} energiába kerülnek`,
  spellsAndBindingRitualsRechargeFaster: (p) =>
    `a varázslatok és kötőrítusok ${p.faster}%-kal gyorsabban töltődnek újra`,
  spellsRechargeFaster: (p) =>
    `a varázslatok ${p.spellRechargeFaster}%-kal gyorsabban töltődnek újra`,
  bindingRitualsRechargeFaster: (p) => `a kötőrítusok ${p.faster}%-kal gyorsabban töltődnek újra`,
  enchantmentsRechargeFaster: (p) =>
    `${az(`${p.name} bűbájok`)} ${p.faster}%-kal gyorsabban töltődnek újra`,
  hexTheTargetSYour: (p) =>
    p.category === "hex" ? "a célpont által használt" : "az általad használt",
  skillsHaveArmorPenetration: (p) =>
    `${az(`${p.name} készségek`)} ${p.pierce}%-os páncélátütéssel bírnak`,
  yourTheBearerSSkillsCannotBe: (p) =>
    p.selfOnly ? "a készségeid nem szakíthatók meg" : "a viselő készségei nem szakíthatók meg",
  theNextTimeYouWouldBeInterrupted: () =>
    "a következő alkalommal, amikor megszakítanának, nem szakítanak meg",
  youCannotBeInterruptedEachTimeYou: (p) =>
    `nem szakíthatnak meg; valahányszor megszakítanának, ${p.amount} energiát veszítesz, különben ez véget ér`,
  youCannotBeInterruptedEachTimeYou2: (p) =>
    `nem szakíthatnak meg; valahányszor megszakítanának, elveszítesz 1 ${p.profession} bűbájt, különben ez véget ér`,
  conditionsOnExpireFaster: (p) =>
    `${onBearer(p.bearer)} lévő kórok ${by(p.faster)} gyorsabban járnak le`,
  hexesOnExpireFaster: (p) =>
    `${onBearer(p.bearer)} lévő átkok ${p.faster}%-kal gyorsabban járnak le`,
  theNextHexOnLastsLonger: (p) =>
    `a következő ${p.of === "" ? "" : `${p.of} `}átok ${p.bearer === "te" ? "rajtad" : "a viselőn"} ${by(p.longer)} tovább tart`,
  hexesCastOnTakeAsLongTo: (p) =>
    `${ontoBearer(p.bearer)} használt átkok használata ${times(p.times)} annyi ideig tart`,
  otherAlliesSpellsOnTakeAsLong: (p) =>
    `más szövetségesek ${ontoBearer(p.bearer)} használt varázslatainak használata ${times(p.times)} annyi ideig tart`,
  yourSpellsOnTakeAsLongTo: (p) =>
    `${ontoBearer(p.bearer)} használt varázslataid használata ${times(p.times)} annyi ideig tart`,
  enchantmentsCastOnCostLessEnergyMinimum: (p) =>
    `${ontoBearer(p.bearer)} használt bűbájok ${by(p.less)} kevesebb energiába kerülnek, de legalább 1-be`,
  hitsWithAnAttack: () => "támadással talál",
  failsToHit: () => "nem talál",
  hitsWithAnAttackSkill: () => "támadókészséggel talál",
  skillEffectEndsIfYouUseA: (p) =>
    p.selfOnly || p.category === "skill-effect"
      ? "véget ér, ha készséget használsz"
      : "véget ér, ha a viselő készséget használ",
  endsIfYouUseAnAdrenalSkill: () => "véget ér, ha adrenalinos készséget használsz",
  endsIfYouUseANonAdrenal: () => "véget ér, ha nem adrenalinos készséget használsz",
  endsIfYouUseANonSkill: (p) => `véget ér, ha olyan készséget használsz, amely nem ${p.kind}`,
  endsIfYouUseAnAttackSkill: () => "véget ér, ha támadókészséget használsz",
  endsIfYouUseASkillOn: () => "véget ér, ha készséget használsz rá",
  endsIfYouUseASkillThat: (p) =>
    `véget ér, ha olyan készséget használsz, amely nem ${p.NEXT_SKILL_KIND}`,
  hexHexedEnchanted: (p) => (p.category === "hex" ? "átkot" : "bűbájt"),
  becomesOr: (p) => `${p.gained} kap`,
  theBearerIsDestroyedWhenItExpires: () => "a viselő elpusztul, amikor lejár",
  theMinionsYouItTookBecomeMasterless: (p) =>
    `${p.selfOnly ? "az általad" : "az általa"} átvett szolgák gazdátlanná válnak, amikor véget ér`,
  whenTheBearerDiesRisesWhereIt: (p) =>
    p.masterless === true
      ? `amikor a viselő meghal, a helyén feltámad: ${p.stands}, gazdátlanul`
      : `amikor meghal, a helyén feláll: ${p.stands}`,
  composedKindBoundWhenOn: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.on],
  endsIfItEndsIfYou: (p) =>
    p.onFoe ? `véget ér, ha ${p.when}` : `véget ér, ha ${secondPerson(p.when)}`,
  all: (p) => (p.once && p.against === "all" ? blockAnswer(p.text) : p.text),
  whileHoldingAnItem: (p) =>
    p.onlyWhileHoldingItem && !p.holdingSaid ? `${p.stats}, amíg tárgyat tartasz` : p.stats,
  composedIndexText: (p) => (p.index === 0 ? p.text : capitalize(p.text)),
  listSentence: () => ". ",
  physicalAttacks: (p) =>
    p.weapon !== undefined
      ? plural(weaponAttack(p.weapon))
      : p.physicalOnly
        ? "fizikai támadások"
        : "támadások",
  attackSkillsPhysicalAttacks: (p) =>
    p.attackSkillsOnly
      ? p.weapon === undefined
        ? "támadókészségek"
        : `${WEAPON_WORD[p.weapon]}-támadókészségek`
      : p.value,
  foesYourHitGetFor: (p) =>
    `${az(yoursMany(p.attacks))} által eltalált ellenségekre ${lastingFor(p.durationSeconds)} hat: ${p.statusName}`,
  foesYourHitTake: (p) =>
    `${az(yoursMany(p.attacks))} által eltalált ellenségek ${acc(p.riderDamage)} szenvednek`,
  foesYourHitLose: (p) =>
    `${az(yoursMany(p.attacks))} által eltalált ellenségek ${p.count} ${acc(CATEGORY[p.category])} veszítenek`,
  andSoDoFoesAdjacentToThem: (p) => `${p.pop}, és a velük szomszédos ellenségek is`,
  stealUpToHealth: (p) => `${az(p.attacks)} legfeljebb ${p.amount} életerőt lopnak`,
  yourPetSAttacksHealYouFor: (p) =>
    `a társállatod támadásai ${p.amount} életerőnyit gyógyítanak rajtad`,
  yourInterruptFoesTheyHit: (p) =>
    `${az(yoursMany(p.attacks))} megszakítják az eltalált ellenségeket`,
  your: (p) => `${az(yoursMany(p.attacks))}: ${lowerFirst(p.text)}`,
  attackSkillsPhysicalAttacks2: (p) =>
    p.attackSkillsOnly
      ? p.weapon === undefined
        ? "támadókészségek"
        : `${WEAPON_WORD[p.weapon]}-támadókészségek`
      : p.weapon === undefined
        ? "fizikai támadások"
        : plural(weaponAttack(p.weapon)),
  foesThatBlockYourGetFor: (p) =>
    `azokra az ellenségekre, akik hárítják ${az(yoursMany(p.attacks))}, ${lastingFor(p.durationSeconds)} hat: ${p.statusName}`,
  foesThatBlockYour: (p) =>
    `azok az ellenségek, akik hárítják ${az(yoursMany(p.attacks))}: ${lowerFirst(p.text)}`,
  damage: (p) => damageAmount(p.amount, p.type),
  physical: () => "fizikai",
  elemental: () => "elemi",
  armor2: () => "páncél",
  listSpace: () => " ",
  listColon: () => ": ",
  fullStop: () => ".",
  againstProjectileAttacks: (p) =>
    p.projectile ? `${p.text} a távolsági támadások ellen` : p.text,
  thatAllyIsHealedFor: (p) => `az a szövetséges ${p.amount} életerőnyit gyógyul`,
  youLoseItsCasterLoses: (p) => (p.bearerIsCaster ? "veszítesz" : "a használója veszít"),
  energy2: (p) => `${p.who} ${p.amount} energiát`,
  orSpell: (p) => `${scopeWords(p.value)} varázslat`,
  wheneverYouCastItCastsAnA: (p) =>
    `valahányszor ${acc(p.spell)} ${p.bearerIsCaster ? "használsz" : "használ"} egy szövetségesre, ${p.value}`,
  composedKindBoundWhenEvent: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.event],
  youOrItOr: (p) => (p.bearerIsCaster ? p.phrases : p.phrases2),
  whenItOrOrAtOnce: (p) =>
    p.length === 0 ? p.death : `amikor ${p.others}, vagy azonnal, ${p.death}`,
  whenItOr: (p) => `amikor ${p.on}`,
  composedBearerIsCaster: (p) => (p.bearerIsCaster ? YOUR_NEXT_SKILL : NEXT_SKILL),
  theNextTime: (p) => `a következő alkalommal, amikor ${p.doer}`,
  composedEventWhenOf: (p) => ARROWS_WHEN[p.event] ?? p.whenOf,
  wheneverYourArrowsOr: (p) => `valahányszor a nyílvesszőid ${p.on}`,
  wheneverOnACreatureWithLessHealth: (p) =>
    `valahányszor ${p.doer}${p.victimHasLessHealth === undefined ? "" : " egy nála kevesebb életerejű lényre"}`,
  and2: () => ", és ",
  andAnd: (p) => (p.when === undefined ? p.each : `${p.when}: ${p.each}`),
  youItAnd: (p) => `${p.when}: ${p.bearerIsCaster ? "te" : "ő"} és ${p.answer}`,
  youAndAllPartyMembersAreHealed: (p) =>
    `${DROPPED}: te és az osztagod minden tagja ${p.healed} életerőnyit gyógyul`,
  composedWhat: (p) => `${DROPPED}: ${p.what}`,
  meleeHitsWithAMeleeAttackHits: (p) =>
    p.weapon === "melee" ? "közelharci támadással talál" : `${WITH_WEAPON[p.weapon]} talál`,
  meleeIsHitByAFoeS: (p) => `egy ellenség ${weaponAttack(p.weapon)}a eltalálja`,
  with3: (p) => `${WITH_WEAPON[p.weapon]} ${TRIGGER_WHEN[p.event]}`,
  youGainEnergy: (p) => `${p.amount} energiát kapsz`,
  allYourSkillsAreRecharged: () => "minden készséged újratöltődik",
  yourPartyIsHealedFor: (p) => `az osztagod ${p.amount} életerőnyit gyógyul`,
  takeDamage: (p) =>
    `${lowerFirst(p.upTo)} ${acc(damageAmount(p.amount, p.type))} ${agree(p.upTo, "szenved", "szenvednek")}`,
  areHealedFor: (p) =>
    `${lowerFirst(p.upTo)} ${p.amount} életerőnyit ${agree(p.upTo, "gyógyul", "gyógyulnak")}`,
  composedUpToText: (p) => `${lowerFirst(p.upTo)}: ${lowerFirst(p.text)}`,
  ifTargetFoeDiesWhileHexedWith: (p) =>
    p.bearerIsFoe
      ? "ha a célzott ellenség meghal, amíg ez az átok rajta van"
      : "ha egy szövetséges meghal, amíg ez a bűbáj rajta van",
  and3: (p) => `${p.who}, ${p.flatMap}`,
  hasASpellInterrupted: () => "egy varázslata megszakad",
  isStruckForDamageWhileUsingA: (p) =>
    `${acc(damageNamed(p.damageType))} szenved, miközben készséget használ`,
  takesDamageFromAFoe: (p) => `${acc(damageNamed(p.damageType))} szenved egy ellenségtől`,
  takesMoreThanDamageFromAFoe: (p) => `több mint ${p.minDamage} sebzést szenved egy ellenségtől`,
  hasItsHealthDroppedBelowByDamage: (p) => `életereje sebzés miatt ${p.healthBelow}% alá esik`,
  isMoreThanFromYou: (p) => `több mint ${p.apartBeyond} egységnyire kerül tőled`,
  hitsWithAAttack: (p) => `${CHAIN_ADJECTIVE[p.chainRole] ?? ""} támadással talál`.trim(),
  isHitByAnAttackAAttack: (p) =>
    `a használója egy ${p.role === undefined ? "" : `${CHAIN_ADJECTIVE[p.role] ?? ""} `}támadása eltalálja`,
  blocksAAttack: (p) => `hárít egy ${weaponIds(p.blocked)} támadást`,
  losesAEnchantment: (p) => `elveszít egy ${p.name} bűbájt`,
  hex2: (p) => `${scopeWords(p.scopeAdjective)} átok`.trim(),
  appliesAnAToAFoe: (p) => `${acc(p.words)} alkalmaz egy ellenségre`,
  spell: (p) => (p.type === undefined ? "varázslat" : typeName(p.type)),
  onAllyAnAllyAFoe: (p) => (p.targets === "ally" ? " egy szövetségesre" : " egy ellenségre"),
  castsAnA: (p) => `${acc(scopeWords(p.words))} használ${p.on}`,
  non: (p) => `nem ${TYPE_FIRST_WORD[p.notType]}`,
  elite: () => "Elit",
  adrenal: () => "adrenalinos",
  skill: () => "készség",
  isTargetedByYour: (p) => `egyik ${yours(skillWords(scopeWords(p.words)))} célba veszi`,
  on: (p) => (p.targets === undefined ? "" : ` ${TARGETS_WORDS[p.targets]}`),
  usesAnA: (p) => `${acc(skillWords(scopeWords(p.words)))} használ${p.on}`,
  health2: (p) => `${p.amount} életerőt`,
  energy3: (p) => `${p.amount} energiát`,
  takeDamage2: (p) => `${acc(damageAmount(p.amount, p.type))} szenved`,
  loseAllAllS: (p) =>
    p.value === "all"
      ? `elveszíti az összes ${acc(CATEGORY[p.category])}`
      : `elveszít ${p.value} ${acc(CATEGORY[p.category])}`,
  all2: (p) => `az összes ${one(p.side)}`,
  upTo: (p) => `legfeljebb ${p.maxTargets} ${one(p.side)}`,
  withinOfThatCreature: (p) =>
    AREA_AROUND_CREATED.get(p.radius) ?? `attól a lénytől ${p.radius2} egységen belül`,
  gain: (p) => `${p.answer} kap`,
  youGain: (p) => `${p.when}: ${p.gains ? `${p.answers} kapsz` : p.answers}`,
  onIt: () => "rajta",
  damageOnIt: (p) => `${p.value}${p.amount} ${damageOf(DAMAGE_STEM[p.type])} ${p.perCount}`,
  composedWhenWhat: (p) => `${p.when}: ${p.what}`,
  itsAdjacentAllies: () => "a vele szomszédos szövetségesei",
  itsAlliesWithin: (p) =>
    `${article(p.area === undefined ? `${p.radius} egységen belüli` : adjectiveOf(p.area))} szövetségesei`,
  itsAdjacentAlliesItsAlliesWithin: (p) =>
    !p.bearerIsFoe ? `${lowerFirst(p.foesWithin)}${p.only}` : `${p.value}${p.only}`,
  bearerBlocksMeleeMeleeProjectile: (p) =>
    p.on === "bearer-blocks-melee" ? "közelharci támadás" : "lövedék",
  whenYouBlockYouAndAlliesAre: (p) =>
    `amikor hárítasz, te és a ${adjectiveOf(p.area)} szövetségesek ${p.amount} életerőnyit gyógyultok`,
  eachBlockCostsYouEnergyOrThis: (p) =>
    `minden hárítás ${p.amount} energiádba kerül, különben ez véget ér`,
  youGainEnergyForEachSuccessfulAttack: (p) =>
    `${p.amount} energiát kapsz minden sikeresen hárított ${p.kind} után`,
  wheneverYouBlockAAttackThisWay: (p) =>
    `valahányszor így hárítasz egy ${acc(p.kind)}, a támadó ${acc(damageAmount(p.amount, p.type))} szenved`,
  withinOfYouFoes: (p) =>
    `${AREA_ADJECTIVE.get(p.radius) ?? `tőled ${p.radius2} egységen belüli`} ellenségek`,
  ifYouBlockAAttackSufferFrom: (p) =>
    `ha hárítasz egy ${acc(p.kind)}, ${az(p.foes)} ${forSeconds(p.resolveMagnitudeAtRanks)} szenvednek ettől: ${p.statusName}`,
  ifYouBlockAAttack: (p) => `ha hárítasz egy ${acc(p.kind)}, ${az(p.foes)}: ${lowerFirst(p.text)}`,
  stealsHealthFromThatFoe: (p) => `${p.amount} életerőt lop attól az ellenségtől`,
  loses: (p) => `${p.count} ${acc(CATEGORY[p.category])} veszít`,
  itTakesDamage: (p) => `${acc(damageAmount(p.amount, p.type))} szenved`,
  takeDamage3: (p) =>
    `${p.splashed} ${acc(damageAmount(p.amount, p.type))} ${agree(p.splashed, "szenved", "szenvednek")}`,
  thatAttackIsInterruptedAndAnd: (p) => `${p.when}, az a támadás megszakad, és ${p.hurt}`,
  itIsInterruptedAndYouLoseEnergy: (p) =>
    `${p.when}, megszakad, és ${p.amount} energiát veszítesz, különben ez véget ér`,
  ofThatSkillSBaseEnergyCost: (p) => `${p.share} annak a készségnek az alap energiaköltségéből`,
  energy4: (p) => `${p.amount} energiát`,
  youAreHealedAreHealedIsHealed: (p) =>
    p.bearerIsCaster && p.length === 0 ? "gyógyulsz" : p.bearerIsCaster ? "gyógyulsz" : "gyógyul",
  forOfThatSkillSEnergyCost: (p) => `${p.healed} a készség energiaköltségének ${p.share}-ával`,
  forWord: (p) => `${p.amount} életerőnyit ${p.healed}`,
  plus: () => " plusz ",
  youGainGainsPlus: (p) => `${p.gains} ${p.bearerIsCaster ? "kapsz" : "kap"}`,
  theNearestOf: (p) => `${the(p.splashed)} közül a legközelebbi`,
  upTo2: (p) => `legfeljebb ${p.maxTargets} ${one(p.splashed)}`,
  itAndLoseEnergy: (p) => `ő és ${the(p.others)} ${p.amount} energiát veszítenek`,
  bearerFoesFoesOtherFoes: (p) => (p.to === "bearer-foes" ? "ellenségek" : "más ellenségek"),
  inTheAreaSufferItToo: (p) => `a területen lévő ${p.who} is elszenvedik`,
  ifASpellItThatSkill: (p) => (p.spellsOnly ? "ha varázslat, akkor az" : "az a készség"),
  takesThisSkillSSlotForSeconds: (p) =>
    `${p.which} ${forSeconds(p.seconds)} átveszi ennek a készségnek a helyét`,
  youEnterTheSameStance: () => "ugyanabba az állásba helyezkedsz",
  youLoseEnergyOrThisEnds: (p) => `${p.amount} energiát veszítesz, különben ez véget ér`,
  thatAttackIsInterrupted: (p) => `${p.when}, az a támadás megszakad`,
  takes: (p) => `${acc(p.dealt)} szenved, ${p.when}`,
  bearerFatalDamageNegatedAnd: (p) =>
    p.on === "bearer-fatal-damage-negated" ? "és" : `${p.when},`,
  theFoeWhoDealtItTakesDamage: (p) =>
    `${p.then} az ellenség, aki okozta, ${acc(damageAmount(p.amount, p.type))} szenved`,
  thatAttackerIsHealedFor: (p) => `${p.when}, az a támadó ${p.amount} életerőnyit gyógyul`,
  bearerGainsEnchantmentEnchantmentHexOrEnchantment: (p) =>
    p.on === "bearer-gains-enchantment" ? "bűbáj" : "átok vagy bűbáj",
  theCasterOfThatTakesDamage: (p) =>
    `${p.when}, ${az(p.gained)} használója ${acc(damageAmount(p.amount, p.type))} szenved`,
  theHealerTakesDamage: (p) =>
    `${p.when}, a gyógyító ${acc(damageAmount(p.amount, p.type))} szenved`,
  ofThatTarget: (p) => `${lowerFirst(p.upTo)} annál a célpontnál: ${p.what}${p.paid}`,
  healsItsCasterFor: (p) => `${p.amount} életerőnyit gyógyít a használóján, ${p.when}`,
  itsCasterGainsEnergy: (p) => `a használója ${p.amount} energiát kap, ${p.when}`,
  theNextSkillYouUseItUses: (p) =>
    `a következő készség, amelyet ${p.bearerIsCaster ? "használsz" : "használ"}, ${p.seconds} másodperccel lassabban töltődik újra`,
  itsCasterStealsHealth: (p) => `a használója ${p.amount} életerőt lop, ${p.when}`,
  theNearestOfTakes: (p) => `${the(p.allies)} közül a legközelebbit éri`,
  take: (p) => `${acc(the(p.allies))} éri`,
  upToTake: (p) => `legfeljebb ${p.maxTargets} ${acc(one(p.allies))} éri`,
  composedAlliesText: (p) => `${p.allies}: ${lowerFirst(p.text)}`,
  onAFoe: (p) => `${p.when} egy ellenségre`,
  adjacentToYou: () => "melletted",
  withinAroundYou: (p) =>
    p.area === undefined ? `körülötted ${p.radius} egységen belül` : `körülötted, ${p.area}`,
  otherAdjacentToYouWithinAroundYou: (p) =>
    `${p.includesCentre === true ? SPLASH_SIDE[p.hits] : `a többi ${one(SPLASH_SIDE[p.hits])}`} ${p.value}`,
  takeDamage4: (p) =>
    `${p.yours}, ${p.reached} ${acc(damageAmount(p.amount, p.type))} ${agree(p.reached, "szenved", "szenvednek")}`,
  composedYoursReachedText: (p) => `${p.yours}, ${p.reached}: ${lowerFirst(p.text)}`,
  composedBearerIsCasterSaid: (p) =>
    p.bearerIsCaster
      ? yourCondition(p.said)
      : p.said.startsWith("Ha a célpont")
        ? personal(p.said, "it")
        : p.said,
  composedWhenConditionText: (p) => `${p.when}, ${p.condition}: ${lowerFirst(p.text)}`,
  bearer: (p) => lowerFirst(p.target === "bearer" ? p.bearer : p.text),
  nextAttackSkill: (p) =>
    `következő támadókészség: ${p.statusName}, ${lastingFor(p.durationSeconds)}`,
  nextAttackSkill2: (p) => `következő támadókészség: ${p.text}`,
  skillTargetAroundItsTarget: (p) => (p.at === "skill-target" ? " (a célpontja körül)" : ""),
  withYourNext: (p) => `a következő ${yours(p.next)} esetén${p.around}: ${lowerFirst(p.text)}`,
  costsCostEnergy: (p) => `${p.energyBase} energiába ${p.one ? "kerül" : "kerülnek"}`,
  costsCostLessEnergy: (p) =>
    `${by(p.energyPercentOff)} kevesebb energiába ${p.one ? "kerül" : "kerülnek"}`,
  costsCostLessEnergyMinimum: (p) =>
    `${by(p.energyDiscount)} kevesebb energiába ${p.one ? "kerül" : "kerülnek"} (legalább ${p.energyFloor})`,
  costsCostMoreEnergy: (p) =>
    `${by(p.energySurcharge)} több energiába ${p.one ? "kerül" : "kerülnek"}`,
  castsCastInstantly: (p) => `azonnal ${p.one ? "hat" : "hatnak"}`,
  castsCastFaster: (p) =>
    `${by(p.activationMultiplier)} gyorsabban ${p.one ? "aktiválódik" : "aktiválódnak"}`,
  takesTakeAsLongToCast: (p) => `aktiválása ${times(p.activationMultiplier)} annyi ideig tart`,
  castsCastFaster2: (p) =>
    `${secondsBy(p.activationSecondsLess)} gyorsabban ${p.one ? "aktiválódik" : "aktiválódnak"}`,
  rechargesRechargeFaster: (p) =>
    `${by(p.rechargeFaster)} gyorsabban ${p.one ? "töltődik" : "töltődnek"} újra`,
  rechargesRechargeSlower: (p) =>
    `${by(p.rechargeSlower)} lassabban ${p.one ? "töltődik" : "töltődnek"} újra`,
  lastsLastLongerShorter: (p) =>
    `${by(p.durationMultiplier)} ${p.durationMultiplier2 > 1 ? "tovább" : "rövidebb ideig"} ${p.one ? "tart" : "tartanak"}`,
  healsHealLessMoreNotTheDivine: (p) =>
    `${by(p.value)} ${p.healMultiplier < 1 ? "kevesebbet" : "többet"} ${p.one ? "gyógyít" : "gyógyítanak"}${p.sparesDivineFavor ? ", az Isteni kegy bónuszát kivéve" : ""}`,
  isAreNotEasilyInterrupted: (p) => `nem ${p.one ? "szakítható" : "szakíthatók"} meg könnyen`,
  overcastYouBy: (p) => `${p.overcastPerUse} túlterhelést okoz`,
  andAttack: (p) => `${weaponIds(p.chainRoles)} támadás`,
  attackSkillSkill: (p) =>
    p.weapon !== undefined
      ? `${weaponIds(p.weapon)}-támadókészség`
      : p.type === undefined
        ? "készség"
        : spaced(p.type),
  hexHexesS: (p) => (p.one ? p.kind : plural(p.kind)),
  thatTargetsAFoeThatTargetA: (p) =>
    p.one ? ", amely ellenségre irányul" : ", amelyek ellenségre irányulnak",
  thatTargetsYouThatTargetYou: (p) => (p.one ? ", amely rád irányul" : ", amelyek rád irányulnak"),
  halfRanged: () => "félhatótávú",
  notFlashEnchantments: (p) => (p.notFlash ? " (villámbűbájok nem)" : ""),
  whileHoldingAnItem2: (p) => (p.whileHoldingItem ? "amíg tárgyat tartasz, " : ""),
  nextNext: (p) => (p.one ? `${p.whose} következő` : `${p.whose} következő ${p.uses}`),
  cannotBeInterrupted: () => "nem szakítható meg",
  cannotBeBlocked: () => "nem hárítható",
  costsLessEnergy: (p) => `${by(p.energyDiscount)} kevesebb energiába kerül`,
  castsInstantly: () => "azonnal hat",
  rechargesInstantly: () => "azonnal újratöltődik",
  s2: (p) => `${p.value} mp`,
  takesSLongerToRecharge: (p) => `${secondsBy(p.extraRechargeSeconds)} lassabban töltődik újra`,
  yourNextAnd: (p) => `a következő ${yours(p.NEXT_SKILL_KIND)}: ${p.does}`,
  youLoseAllEnergyAsItIs: () => "használatakor minden energiádat elveszíted",
  youGainOfItsEnergyCost: (p) => `visszakapod az energiaköltsége ${p.energyGainOfCost} részét`,
  itRechargesFaster: (p) => `${p.fraction}%-kal gyorsabban töltődik újra`,
  rechargesInstantly2: (p) => `${p.name}: azonnal újratöltődik`,
  forYourNextSkill: () => "a következő készségedre",
  ifItIsAAnd: (p) => `ha ${p.kind}, ${p.does}`,
  suffer: (p) => `elszenvedik: ${p.sufferedWhat}`,
  forWord2: (p) => `${p.statusName}, ${lastingFor(p.durationSeconds)} (${p.status})`,
  a: (p) => `egy ${p.owners} ${spaced(p.category)}`,
  ifItInterruptsASkill: () => "Ha megszakít egy készséget",
  ifThatActionWasASpell: () => "Ha az a cselekvés varázslat volt",
  ifThatActionWasAnAttack: () => "Ha az a cselekvés támadás volt",
  ifItKillsTheTarget: () => "Ha megöli a célpontot",
  ifItResurrects: () => "Ha feltámaszt",
  ifASpiritDiedInThisWay: () => "Ha így egy szellem meghalt",
  ifWasRemoved: (p) => `Ha eltávolítottak ${acc(aCategory(p.category))}`,
  ifItRemoves: (p) => `Ha eltávolít ${acc(aCategory(p.category))}`,
  ifTargetIsBelowHealth: (p) => `Ha a célpont életereje ${p.fraction}% alatt van`,
  ifTargetIsAboveHealth: (p) => `Ha a célpont életereje ${p.fraction}% fölött van`,
  ifYouHaveLessThanHealth: (p) => `Ha az életerőd ${p.fraction}% alatt van`,
  ifYouHaveLessHealthThanYour: () => "Ha kevesebb életerőd van, mint a társállatodnak",
  ifYourPetHasLessHealthThan: () => "Ha a társállatodnak kevesebb életereje van, mint neked",
  ifItFollowsOffHandAnOff: (p) => `Ha ${CHAIN_ADJECTIVE[p.role] ?? p.role} támadást követ`,
  ifTargetHas: (p) => `Ha a célponton van ${p.filteredCategory}`,
  ifTargetHasOr: (p) => `Ha a célponton van ${p.categories}`,
  ifYouHave: (p) => `Ha rajtad van ${aCategory(p.category)}`,
  ifYouHaveA: (p) => `Ha rajtad van egy ${p.name} ${CATEGORY[p.category]}`,
  other: (p) => (p.excluding === undefined ? "" : "más "),
  ifYouHaveNo: (p) => `Ha nincs rajtad ${p.other}${CATEGORY[p.category]}`,
  ifYouHaveNo2: (p) => `Ha nincs rajtad ${p.other}${p.name} ${CATEGORY[p.category]}`,
  ifTargetIsCastingASpellOr: (p) =>
    p.orChant === true
      ? "Ha a célpont varázslatot vagy kántálást használ"
      : "Ha a célpont varázslatot használ",
  ifTargetIsUsingASkill: () => "Ha a célpont készséget használ",
  ifTargetHasNoOtherHex: (p) => `Ha a célponton nincs más ${p.name} átok`,
  ifTargetIsNotAdjacentToAny: () => "Ha a célpont nincs szövetséges mellett",
  ifTargetIsNotNearAnyAllies: () => "Ha a célpont nincs szövetségesek közelében",
  ifTargetHasNoAlliesWithin: (p) => `Ha a célponttól ${p.radius} egységen belül nincs szövetséges`,
  ifTargetIsNearAnyOfYour: () => "Ha a célpont valamelyik szövetségesed közelében van",
  ifAnyOfYourAlliesIsWithin: (p) =>
    `Ha valamelyik szövetségesed ${p.radius} egységen belül van a célponttól`,
  ifTargetIsWithinEarshot: () => "Ha a célpont hallótávolságon belül van",
  ifTargetIsWithinOfYou: (p) => `Ha a célpont tőled ${p.radius} egységen belül van`,
  ifTargetIsNotMoving: () => "Ha a célpont nem mozog",
  ifTargetIsKnockedDown: () => "Ha a célpont a földön fekszik",
  ifTargetIsMoving: () => "Ha a célpont mozog",
  ifTargetIsAFoe: () => "Ha a célpont ellenség",
  ifTargetIsMovingFasterThanNormal: () => "Ha a célpont a szokásosnál gyorsabban mozog",
  ifAnyFoeIsKnockedDownIf: (p) =>
    p.knockedDown === true
      ? `Ha bármelyik ${adjectiveOf(p.where)} ellenség a földön fekszik`
      : `Ha bármelyik ellenség ${p.where} van`,
  ifYouHitOrMoreFoes: (p) => `Ha legalább ${p.atLeast} ellenséget eltalálsz`,
  ifNumberOrMore: (p) =>
    `Ha ${/^az? /.test(p.countAll) ? p.countAll : az(p.countAll)} száma legalább ${p.atLeast}`,
  ifAreNoMoreThan: (p) =>
    `Ha ${/^az? /.test(p.countAll) ? p.countAll : az(p.countAll)} száma nem több, mint ${/^az? /.test(p.countAll2) ? p.countAll2 : az(p.countAll2)} száma`,
  ifTargetHas2: (p) => `Ha a célpont ${p.statusName} hatása alatt áll`,
  ifTargetDoesNotHave: (p) => `Ha a célpont nem áll ${p.statusName} hatása alatt`,
  ifYouHaveMoreEnergyThanTarget: () => "Ha több energiád van, mint a célpontnak",
  ifYouHaveLessThanEnergy: (p) => `Ha kevesebb mint ${p.amount} energiád van`,
  ifYouAreOvercast: () => "Ha túlterhelt vagy",
  ifYouWield: (p) => `Ha ${acc(NEEDED_WEAPON[p.weapon])} forgatsz`,
  ifYouHoldAShield: () => "Ha pajzsot tartasz",
  ifYouAreHoldingAnItem: () => "Ha tárgyat tartasz",
  ifTargetHasLessHealthThanYou: () => "Ha a célpontnak kevesebb életereje van, mint neked",
  ifTargetHasMoreHealthThanYou: () => "Ha a célpontnak több életereje van, mint neked",
  ifTargetIsAttacking: () => "Ha a célpont támad",
  ifTargetIsNotAttacking: () => "Ha a célpont nem támad",
  ifTargetIsCastingASpellOr2: () => "Ha a célpont varázsol vagy támad",
  ifTargetIsASummonedCreature: () => "Ha a célpont megidézett lény",
  ifNoSpiritIsWithinOfYou: (p) => `Ha nincs szellem ${nearYou(p.radius, p.radius2)}`,
  ifASpiritIsWithinOfYou: (p) => `Ha van szellem ${nearYou(p.radius, p.radius2)}`,
  ifYouControlOrFewerS: (p) =>
    `Ha legfeljebb ${p.count} ${acc(CREATURE[p.creature] ?? p.creature)} irányítasz`,
  ifASpiritOrACorpseIs: (p) => `Ha van szellem vagy holttest ${nearYou(p.radius, p.radius2)}`,
  ifAnAllyIsDeadWithin: (p) => `Ha van halott szövetséges ${within(p.radius, p.radius2)}`,
  ifTargetIsNearACorpseOr: () =>
    "Ha a célpont egy holttest közelében van, vagy halott a társállata",
  ifTargetIsWithinOfACorpse: (p) =>
    `Ha a célpont ${p.radius} egységen belül van egy holttesttől, vagy halott a társállata`,
  composedType: (p) => (p.type === undefined ? "" : typeWord(p.type)),
  healthForEachAllyMax: (p) =>
    `, +${p.amount} életerő minden ${adjectiveOf(p.area)} szövetséges után (legfeljebb ${p.max})`,
  allPartyMembers: () => "Az osztag tagjai",
  allItsPartyMembers: () => "Az osztagának tagjai",
  allAlliedMinions: () => "A szövetséges szolgák",
  yourOtherMinions: () => "Egyéb szolgáid",
  within2: (p) => `${p.Who} ${p.area ?? `${p.radius} egységen belül`}`,
  adjacent: (p) => (isYours(p.who) ? `${capitalize(p.who)} a szomszédban` : `Szomszédos ${p.who}`),
  nearby: (p) => (isYours(p.who) ? `${capitalize(p.who)} a közelben` : `Közeli ${p.who}`),
  within3: (p) =>
    p.area === undefined
      ? `${p.Who} ${p.radius} egységen belül`
      : isYours(p.Who)
        ? `${p.Who} ${p.area}`
        : `${capitalize(adjectiveOf(p.area))} ${lowerFirst(p.Who)}`,
  loseThatSame: (p) => `ugyanazt ${az(acc(CATEGORY[p.category]))} veszítik el`,
  loseAllAll: (p) => `elveszítik az összes ${acc(CATEGORY[p.category])}`,
  onThem: () => "rajtuk",
  loseOneForEachOnThem: (p) =>
    `minden ${categoryIds(p.countEach)} után elveszítenek egy ${acc(CATEGORY[p.category])}`,
  lose: (p) => `${p.count} ${acc(CATEGORY[p.category])} veszítenek`,
  enchantmentAnA: () => "egy",
  with4: (p) => (p.onlyBearing === undefined ? "" : `, akiken ${categoryIds(p.onlyBearing)} van`),
  usingSkills: (p) =>
    p.onlyUsing === undefined
      ? ""
      : `, akik ${p.onlyUsing === "attack" ? "támadókészségeket" : acc(plural(typeName(p.onlyUsing)))} használnak`,
  dead: (p) => (p.dead === true ? `Halott ${lowerFirst(p.living)}` : p.living),
  targetAndCasterAroundYouCasterAround: (p) =>
    `${p.includesCentre === true ? `A célpont és ${lowerFirst(p.reached)}` : p.reached}${p.around === "caster" ? " körülötted" : ""}${p.alsoAround === "caster" ? " a célpont körül és körülötted" : ""}${p.bearing}${p.using}${p.onlyIf === "" ? "" : `, ha${p.onlyIf}`}`,
  upTo3: (p) => `Legfeljebb ${p.maxTargets} ${lowerFirst(one(p.who))}`,
  inItsRange: () => "a hatótávolságában",
  inTheArea: () => "a területen",
  foes: () => "ellenségek",
  allEveryoneYouAndAlliesAllies: (p) =>
    p.affects === "all" ? "mindenki" : p.includesCaster ? "te és a szövetségesek" : "szövetségesek",
  enemiesFoesAllEveryoneYouAndAllies: (p) => `${p.value} ${within(p.radius, p.radius2)}`,
  whenSprung: () => "amikor kioldódik",
  after: (p) => `${seconds(p.delaySeconds)} után`,
  everyFor: (p) => `${seconds(p.everySeconds)}-enként, ${lastingFor(seconds(p.count))}`,
  whenItEnds: (p) => `Amikor véget ér, ${p.whom}: `,
  springsByItselfAsItsTimeRuns: () => "Magától kioldódik, amikor lejár az ideje",
  composedWhoText: (p) => `${capitalize(p.who)}: ${lowerFirst(p.text)}`,
  composedEndingText: (p) => `${p.ending}${lowerFirst(p.text)}`,
  composedConditionText: (p) => `${p.condition}: ${lowerFirst(p.text)}`,
  itsAttacksDealDamage: (p) => `Támadásai ${p.magnitude} sebzést okoznak`,
  thisSpiritLosesHealth: (p) => `ez a szellem ${p.magnitude} életerőt veszít`,
  composedCondition: (p) => `${lowerFirst(p.condition)}: `,
  itsAttacks: (p) => `Támadásai: ${p.when}${p.what}`,
  health3: (p) => `${p.health} életerő`,
  health4: (p) => `${p.health} életerő (${p.health2})`,
  level: (p) => `${p.marked}. szint, `,
  lastsSeconds: (p) => `, ${forSeconds(p.durationSeconds)} marad`,
  composedCountNameLevelTextHealthTextLasts: (p) =>
    `${p.count} ${p.name} (${p.levelText}${p.healthText}${p.lasts})`,
  itsAttacksDealDamage2: (p) => `Támadásai ${p.value} sebzést okoznak`,
  onlyOneAtATimeANew: () => "Egyszerre csak egy lehet: az új megöli a régit",
  leavesCorpseCorpsesWhenItDies: (p) => `Halálakor ${p.corpses} holttestet hagy hátra`,
  whenItDiesStandsUpInIts: (p) => `Amikor meghal, a helyén feláll: ${p.text}`,
  listSemicolon: () => "; ",
  inItsRange2: (p) => AREA_TEXT.get(p.radius) ?? "a hatótávolságában",
  composedAffectsWhere: (p) => `${AURA_WHO[p.affects].toLowerCase()} ${p.where}`,
  whenItDiesUnderHealthBeginFor: (p) =>
    `Amikor meghal, ${lowerFirst(p.who)}, akiknek az életereje ${p.below} alatt van, ${forSeconds(p.duration)} ezt kapják: ${p.statusName}`,
  whenItDiesDeadPartyMembersAre: (p) =>
    `Amikor meghal, a halott osztagtagok ${p.where} ${p.health}% életerővel és nulla energiával feltámadnak`,
  damageTakeDamageAreHealedForHealth: (p) =>
    p.effect === "damage" ? `${p.amount} sebzést szenvednek` : `${p.amount} életerőnyit gyógyulnak`,
  max: (p) => ` (legfeljebb ${p.max})`,
  whenItDiesPerSecondItLived: (p) =>
    `Amikor meghal, ${lowerFirst(p.who)} ${p.what} minden másodpercért, amíg élt${p.max}`,
  everySecondsHealsTheMostHurtNon: (p) =>
    `${p.everySeconds} másodpercenként: ${p.heal} életerőnyit gyógyítja a legsebesültebb nem szellem szövetségest ${p.where}`,
  whenANonSpiritDiesInIts: () => "Amikor egy nem szellem meghal a hatótávolságában",
  nearby2: (p) => AREA_TEXT.get(p.radius) ?? "a közelben",
  itsConditionsSpreadToEachNonSpirit: (p) =>
    `${p.when}, kórai átterjednek minden nem szellemre ${p.where}, amelyen van kór`,
  eachOfItsTypeInItsRange: (p) =>
    `${p.when}, minden vele azonos fajtájú a hatótávolságában, akinek az életereje ${p.below} alatt van, ${p.damage} sebzést szenved`,
  holdingAnItem: (p) => (p.onlyWhileHoldingItem ? ", amíg tárgyat tartanak" : ""),
  composedWhoWhereHoldingStatus: (p) => `${p.who} ${p.where}${p.holding}: ${p.status}`,
  perFoeHit: (p) => (p.perTarget === undefined ? "" : " eltalált ellenségenként"),
  forEachMeleeAttackSkillOnYour: (p) =>
    ` minden sávodon lévő közelharci támadókészség után (legfeljebb ${p.max})`,
  withinEarshot: (p) => (p.radius === AREA_EARSHOT ? "hallótávolságon belül" : p.area),
  forEverySummonedCreatureYouControlMaximum: (p) =>
    ` minden általad irányított megidézett lény után ${p.where} (legfeljebb ${p.max} energia)`,
  composedZeroAloneEachText: (p) => (p.zero ? `${p.alone} ${p.each}` : `${p.text}, +${p.each}`),
  maximum: (p) => ` (legfeljebb ${p.max})`,
  forEach: (p) => `minden ${categoryIds(p.countEach)} után${p.max}`,
  pointOfEnergyGained: () => "kapott energiapont",
  pointOfEnergyRestrictedByOvercast: () => "túlterhelés által lekötött energiapont",
  skillDisabledInThisWay: () => "így letiltott készség",
  orCasterOnYou: (p) =>
    `${p.on === "caster" ? "rajtad" : p.onTarget} lévő ${categoryIds(p.categories)}`,
  ofYourRecharging: (p) => `újratöltődő ${yours(p.rechargingSkillsNoun)}`,
  pointOfEnergyCasterYouHaveThey: (p) => (p.on === "caster" ? "energiapontod" : "energiapontja"),
  orRemoved: (p) => `eltávolított ${categoryIds(p.categories)}`,
  orLost: (p) => `elveszített ${p.name} ${categoryIds(p.categories)}`,
  enchantmentYouAreMaintaining: () => "általad fenntartott bűbáj",
  secondItWasInEffect: () => "hatásban töltött másodperc",
  foeKnockedDown: () => "leütött ellenség",
  youHaveEquipped: (p) => `felszerelt ${spaced(p.type)}`,
  adrenalineSkillTheyHave: () => "adrenalinkészsége",
  foeHit: () => "eltalált ellenség",
  within4: (p) => `${withinAdjective(p.radius, p.radius2)} ${categoryIds(p.perCountNoun)}`,
  attacksSkillsS: (p) =>
    p.weapon !== undefined
      ? weaponAttack(p.weapon)
      : p.type === undefined
        ? "készség"
        : spaced(p.type),
  casterYourTargetS: (p) => (p.on === "caster" ? "a rajtad lévő" : "a célponton lévő"),
  s3: (p) => plural(categoryIds(p.perCountNoun)),
  pointOfOvercast: () => "túlterhelési pont",
  skillDisabled: () => "letiltott készség",
  rechargingSkill: () => "újratöltődő készség",
  pointOfEnergy: () => "energiapont",
  removedOr: (p) => `eltávolított ${categoryIds(p.categories)}`,
  removedOr2: (p) => `eltávolított ${p.name} ${categoryIds(p.categories)}`,
  maintainedEnchantment: () => "fenntartott bűbáj",
  secondHeld: () => "megtartott másodperc",
  adrenalineSkill: () => "adrenalinkészség",
  deadAlly: () => "halott szövetséges",
  knockedDownFoeFoe: (p) => (p.knockedDown === true ? "leütött ellenség" : "ellenség"),
  ally: () => "szövetséges",
  neverAbove: (p) => `, de legfeljebb ${p.upTo}`,
  forEachRemoved: (p) =>
    p.toTarget === true || p.perRemoved === undefined
      ? ""
      : ` minden eltávolított ${categoryIds(p.perRemoved)} után`,
  perPointLost: (p) => (p.perEnergyLost === undefined ? "" : " minden elvesztett pont után"),
  armorPenetration: (p) => ` (${p.armorPenetration}% páncélátütés)`,
  dealsDamage2: (p) =>
    `${acc(damageAmount(p.magnitude, p.type))} okoz${p.perPointLost}${p.penetration}`,
  deals: () => "Sebzést okoz:",
  damage2: (p) => ` ${damageOf(DAMAGE_STEM[p.type])}`,
  composedCountedConditionAmount: (p) => `${p.counted}; ${lowerFirst(p.condition)}: +${p.amount}`,
  gainHealthEqualToThisSpellS: () => "A varázslat Isteni kegy bónuszával egyenlő életerőt kapsz",
  healsIfRelievedOf: (p) => `${p.amount} életerőnyit gyógyít, ha megszabadul ettől: ${p.name}`,
  healsForOfYourCurrentHealthMaximum: (p) =>
    `Jelenlegi életerőd ${p.magnitude} részét gyógyítja (legfeljebb ${p.max} életerőt)`,
  youGainHealth: (p) => `${p.amount} életerőt kapsz`,
  yourPetGainsHealth: (p) => `A társállatod ${p.amount} életerőt kap`,
  ownerHealsItsOwnerForHealsFor: (p) =>
    p.recipient === "owner"
      ? `${p.amount} életerőnyit gyógyítja a gazdáját`
      : `${p.amount} életerőnyit gyógyít`,
  healsForEachRemovedHealsForEach: (p) =>
    p.perRemoved !== undefined
      ? `${p.amount} életerőnyit gyógyít minden eltávolított ${categoryIds(p.perRemoved)} után`
      : p.perDestroyedSpirit === true
        ? `${p.amount} életerőnyit gyógyít minden elpusztított szellem után`
        : p.perEnergyLost === true
          ? `${p.amount} életerőnyit ${p.recipient === "caster" ? "gyógyulsz" : "gyógyít"} minden elvesztett energiapont után`
          : p.perUsedSkillEnergy === true
            ? `A varázslat energiaköltségének ${p.magnitude} részét gyógyítja`
            : p.value,
  casterYouGainHeals: (p) => (p.recipient === "caster" ? "Kapsz" : "Gyógyít"),
  health5: () => " életerőt",
  casterOnTargetFoeOnThem: (p) => (p.recipient === "caster" ? "a célzott ellenségen" : "rajtuk"),
  underHealth: (p) => `, ${p.onlyBelowHealthFraction}% életerő alatt`,
  gainOfTheSkillSBaseEnergy: (p) =>
    `Visszakapod a készség alap energiaköltségének ${p.magnitude} részét`,
  targetGainsOwnerYouGainGain: (p) => (p.toTarget === true ? "A célpont kap" : "Kapsz"),
  energy5: (p) =>
    `${p.gains === "Kapsz" ? `${p.magnitude} energiát kapsz` : `${p.gains} ${p.magnitude} energiát`}${p.perPointLost}${p.perFoeHit}${p.perOwnCreature}${p.perRemoved}`,
  energy6: () => " energiát",
  gain2: () => "Kapsz",
  onTargetFoe: () => "a célzott ellenségen",
  strikeStrikesOfAdrenalineAdrenaline: (p) =>
    p.units ? `${p.magnitude} ütésnyi adrenalint` : `${p.magnitude} adrenalint`,
  youGain2: () => "Kapsz",
  targetTargetGainsGain: (p) => (p.recipient === "target" ? "A célpont kap" : "Kapsz"),
  strikesOfAdrenaline: () => " ütésnyi adrenalint",
  targetRegainsAllEnergy: () => "A célpont visszanyeri az összes energiáját",
  casterYouLoseTargetLoses: (p) => (p.on === "caster" ? "Veszítesz" : "A célpont veszít"),
  energy7: (p) => `${p.who} ${p.magnitude} energiát`,
  stealsUpToEnergy: (p) => `Legfeljebb ${p.magnitude} energiát lop`,
  stealsUpToHealth: (p) => `Legfeljebb ${p.magnitude} életerőt lop`,
  youStealHealth: (p) => `${p.magnitude} életerőt lopsz`,
  youSacrificeOfYourMaximumHealth: (p) => `Feláldozod maximális életerőd ${p.percentOfMax}%-át`,
  targetFoeLosesHealth: (p) => `A célzott ellenség veszít ${p.magnitude} életerőt`,
  targetFoeLoses: () => "A célzott ellenség veszít",
  youLoseHealth: (p) => `${p.magnitude} életerőt veszítesz`,
  forEachEnchantmentRemoved: (p) =>
    `${p.lose} minden eltávolított ${p.whose === "" ? "" : `${p.whose} `}bűbáj után`.replace(
      /\s+bűbáj/,
      " bűbáj",
    ),
  loseAllButHealth: (p) => `Elveszíted az életerődet ${p.magnitude} kivételével`,
  transferOfYourConditionsToFoes: (p) =>
    `${p.magnitude} kórodat átadod ${dative(lowerFirst(p.foesWithin))}`,
  max2: (p) => (p.maxSeconds === undefined ? "" : ` (legfeljebb ${seconds(p.maxSeconds)})`),
  withTheTimeEachHasLeft: () => "mindegyik hátralévő idejével",
  withMoreTime: (p) => `${p.extend}%-kal több idővel${p.max}`,
  foesGetTheTargetSConditionsWith: (p) => `${p.foesWithin} megkapják a célpont kórait, ${p.value}`,
  loseYourHealthHealForOfIt: (p) =>
    `Elveszíted ${p.fractionOfCurrent === 0.5 ? "az életerőd felét" : `az életerőd ${String(Math.round(p.fractionOfCurrent * 100))}%-át`}, és ${p.magnitude}%-át visszagyógyítod`,
  whoeverOfYouAndTargetFoeHas: () =>
    "Közületek, te és a célzott ellenség közül, akinek több életereje van, elveszíti a különbség felét; a másik ugyanennyit kap",
  stacksOnceForEachOnThem: (p) => `. Minden ${categoryIds(p.countEach)} után egyszer halmozódik`,
  stacksOnceForEachOnThem2: (p) => p.status + p.value,
  forWord3: (p) => `${capitalize(lastingFor(p.durationSeconds))} ${lowerFirst(p.what)}`,
  forEachHexRemoved: (p) => ` minden eltávolított ${p.name} átok után)`,
  stackingOnceForEachOnThem: (p) => `, minden ${categoryIds(p.countEach)} után egyszer halmozódva`,
  appliesCasterToYouForUntilIt: (p) =>
    `${p.on === "caster" ? "Rád alkalmazza" : "Alkalmazza"}: ${p.statusName}, ` +
    (p.ends ? `${lastingFor(p.statusDuration)} ` : "amíg véget nem ér ") +
    `(${p.status}` +
    p.value +
    p.value2,
  composedStatusNameDurationSeconds: (p) => `${p.statusName} (${p.durationSeconds})`,
  appliesOneOfAtRandom: (p) => `Véletlenszerűen alkalmazza az egyiket: ${p.choices}`,
  maintainedCasterOnYouEnergyRegenerationWhile: (p) =>
    `Fenntartott${p.on === "caster" ? ", rajtad" : ""}: −1 energia-regeneráció, amíg tart. ` +
    `${capitalize(p.what)}.`,
  losesThatSame: (p) => `Ugyanazt ${az(acc(categoryIds(p.category)))} veszíti el`,
  casterLoseRemoves: (p) => (p.from === "caster" ? "Elveszítesz" : "Eltávolít"),
  oneForEachRemovedMax: (p) =>
    `${p.verb} egy ${acc(categoryIds(p.category))} minden eltávolított ${categoryIds(p.category2)} után (legfeljebb ${p.max})`,
  oneForEachOnTarget: (p) =>
    `${p.verb} egy ${acc(categoryIds(p.category))} minden ${categoryIds(p.countEach)} után`,
  lose2: (p) => `Elveszítesz ${p.count} ${p.whose}${acc(categoryNoun(p.count2, p.category))}`,
  endsTheTargetSStance: () => "Véget vet a célpont állásának",
  forEachSpiritWithinOfIt: (p) =>
    ` minden ${AREA_AROUND_TARGET.get(p.near) ?? `tőle ${p.near2} egységen belüli`} szellem után`,
  numberUpTo: (p) => (typeof p.count === "number" && p.count > 1 ? "legfeljebb " : ""),
  and4: (p) =>
    p.orCategory === undefined ? "" : ` és ${acc(categoryNoun(p.count, p.orCategory))}`,
  removes: (p) =>
    p.count2 === "all"
      ? `Eltávolítja az összes ${p.whose}${acc(CATEGORY[p.category])}${p.and}${p.perSpirit}`
      : `Eltávolít ${p.upTo}${p.count} ${p.whose}${acc(categoryNoun(p.count2, p.category))}${p.and}${p.perSpirit}`,
  interruptsTheTargetSSpellIfThey: () => "Megszakítja a célpont varázslatát, ha éppen varázsol",
  interruptsTheTargetSSpellOrChant: () =>
    "Megszakítja a célpont varázslatát vagy kántálását, ha éppen használ egyet",
  skillInterruptsTheTargetSSkillIf: (p) =>
    p.only === "skill"
      ? "Megszakítja a célpont készségét, ha éppen használ egyet"
      : "Megszakítja a célpont cselekvését: egy készséget vagy egy támadást",
  youAreKnockedDownFor: (p) => `${seconds(p.durationSeconds)}-re a földre kerülsz`,
  knocksDownFor: (p) => `${seconds(p.durationSeconds)}-re leüt`,
  shadowStepsToTheTarget: () => "Árnyéklépéssel a célponthoz kerülsz",
  youAndTheTargetShadowStepTo: () => "Te és a célpont árnyéklépéssel helyet cseréltek",
  corpseTeleportsYouToThatCorpseShadow: (p) =>
    p.to === "corpse"
      ? "Ahhoz a holttesthez teleportál"
      : "Árnyéklépéssel egy közeli helyre kerülsz, egyenesen távolodva a célpontodtól",
  health6: (p) => `${p.percent}% életerővel`,
  upToYourCurrentHealthYourHealth: (p) =>
    p.casterLosesFractionOfCurrent === 0
      ? "legfeljebb a jelenlegi életerőddel"
      : `annyi életerővel, amennyit elveszítesz (${shareOf(p.casterLosesFractionOfCurrent, "a jelenlegi életerőd")})`,
  perPartyMemberWithin: (p) => ` minden ${withinAdjective(p.radius, p.radius2)} osztagtag után`,
  casterAndTeleportsTheTargetToYou: (p) =>
    p.at === "caster" ? ", és magadhoz teleportálja a célpontot" : "",
  returnsTheTargetToLifeWithAnd: (p) =>
    `Feltámasztja a célpontot ${p.healthText} és ${p.energy}% energiával${p.per}${p.teleport}`,
  returnsEveryDeadAlliedPetToLife: (p) =>
    `Feltámaszt minden ${adjectiveOf(p.where)} halott szövetséges társállatot ${p.health}% életerővel`,
  youLoseAllYourRemainingEnergy: () => "Elveszíted az összes megmaradt energiádat",
  youGainFor: (p) =>
    `${capitalize(lastingFor(seconds(p.durationSeconds)))} rád hat: ${p.statusName} (${p.status})`,
  yourPetGainsFor: (p) =>
    `A társállatodra ${lastingFor(p.duration)} hat: ${p.statusName} (${p.status})`,
  yourPetMovesToYourTargetAnd: () => "A társállatod a célpontodhoz megy, és megtámadja",
  teleportsTargetToYou: () => "Magadhoz teleportálja a célpontot",
  destroysTargetAlliedSpirit: () => "Elpusztítja a célzott szövetséges szellemet",
  destroysTargetMinion: () => "Elpusztítja a célzott szolgát",
  nearestSpiritLosesHealthTargetAllyIs: (p) =>
    `A legközelebbi szellem ${p.magnitude} életerőt veszít; ` +
    `a célzott szövetséges pontonként ${p.healPerPoint} életerőnyit gyógyul`,
  nearestSpiritLosesAllEnergyYouGain: (p) =>
    `A legközelebbi szellem elveszíti az összes energiáját; te megkapod ${p.magnitude}%-át`,
  itsOwnerGainsHealthEqualToThe: () => "A gazdája az általa okozott sebzéssel egyenlő életerőt kap",
  destroysEveryAlliedSpiritWithin: (p) =>
    `Elpusztít minden ${withinAdjective(p.radius, p.radius2)} szövetséges szellemet`,
  thisSkillRecharges: () => "Ez a készség",
  secondsFaster: () => " másodperccel gyorsabban töltődik újra",
  thisSkillRechargesInstantly: () => "Ez a készség azonnal újratöltődik",
  thisSkillRechargesFaster: (p) => `Ez a készség ${p.fraction}%-kal gyorsabban töltődik újra`,
  usedSkillThatSkillRechargesInstantlyThis: (p) =>
    p.of === "used-skill"
      ? "Az a készség azonnal újratöltődik"
      : "Ez a készség azonnal újratöltődik",
  loseAllAdrenaline: () => "Elveszíted az összes adrenalinodat",
  rechargesAllYourOtherSkills: () => "Újratölti az összes többi készségedet",
  rechargesAllYourStances: () => "Újratölti az összes állásodat",
  rechargesAllYourOtherSkills2: (p) =>
    `Újratölti az összes többi ${OTHER_SKILLS[p.which] ?? acc(yours(spaced(p.which)))}`,
  rechargesAllYour: (p) => `Újratölti ${az(acc(yoursMany(p.rechargedKind)))}`,
  allOfYourSpiritsDie: () => "Az összes szellemed meghal",
  summonsPlusOnePerCorpseExploited: (p) =>
    `Megidéz: ${p.text}` +
    (p.perExploitedCorpse === true ? ", plusz egyet minden elhasznált holttest után" : ""),
  setsATrap: () => "Csapdát állít",
  pulseTargetCreatesASymbolMarksThe: (p) =>
    p.kind === "pulse"
      ? p.anchor === "target"
        ? "Jelet hoz létre"
        : "Megjelöli a talajt"
      : p.anchor === "corpse"
        ? "Kutat hoz létre"
        : "Védőkört hoz létre",
  forSeconds: (p) => `${p.what} ${p.where} ${forSeconds(p.magnitude)}`,
  seconds3: (p) => `${p.magnitude} másodpercre`,
  forEachSignetYouHaveEquipped: (p) =>
    p.perOwnSignet === true ? " minden felszerelt pecséted után" : "",
  allOfTheTargetSSkillsAre: (p) => `A célpont minden készsége ${p.time} letiltódik`,
  theTargetSEliteSkillIsDisabled: (p) => `A célpont Elit-készsége ${p.time} letiltódik`,
  oneOfTheTargetSSpellsAt: (p) =>
    `A célpont egyik véletlenszerűen választott varázslata ${p.time} letiltódik`,
  allOfTheTargetSAttackSkills: (p) => `A célpont minden támadókészsége ${p.time} letiltódik`,
  theInterruptedSkillIsDisabledFor: (p) =>
    `A megszakított készség ${p.time}${p.perSignet} letiltódik`,
  centreInterruptedHoldingThatSkillHaveIt: (p) =>
    p.which === "centre-interrupted"
      ? `akiknél megvan az a készség, azoknál ${p.time} letiltódik`
      : `Az a készség és minden azonos tulajdonságú készség ${p.time} letiltódik`,
  thisSkillBecomesTheOneYouRemoved: (p) =>
    `Ez a készség ${forSeconds(p.seconds)} az általad eltávolított készséggé válik`,
  thisSkillBecomesThatRandomSpellSpell: (p) =>
    `Ez a készség ugyanennyi időre azzá a ${p.which === "random-spell" ? "varázslattá" : "készséggé"} válik`,
  thisSkillBecomesItsTargetSNon: (p) =>
    `Ez a készség ${forSeconds(p.magnitude)} a célpontja nem alak típusú Elit-készségévé válik`,
  takeControlOfTargetEnemySpirit: () =>
    "Átveszed az irányítást a célzott ellenséges szellem felett",
  becomeYourMinionsWhileYouBear: (p) => `A szolgáiddá válnak, amíg rajtad van: ${p.name}`,
  targetMinionWithAMasterBecomesMasterless: (p) =>
    `A gazdával rendelkező célzott szolga gazdátlanná válik; a gazdátlan a tiéd lesz, és ${p.magnitude} életerőnyit gyógyul`,
  leadCountsAsALeadAttackCounts: (p) =>
    p.role === "lead" ? "Nyitótámadásnak számít" : "Mellékkezes támadásnak számít",
  targetSuffersOvercast: (p) => `A célpont ${p.magnitude} túlterhelést szenved`,
  thisSkillThisSkillThatSkill: (p) => (p.of === "this-skill" ? "Ez a készség" : "Az a készség"),
  forEachRemoved2: (p) =>
    p.perRemoved === undefined ? "" : ` minden eltávolított ${categoryIds(p.perRemoved)} után`,
  takesSecondsLongerToRecharge: (p) =>
    `${p.which} ${p.magnitude} másodperccel lassabban töltődik újra${p.each}`,
  that: (p) => `, ha ${p.onlyIf}`,
  ifItStrikesAFoe: (p) => `Ha eltalál egy ellenséget${p.whom}: ${lowerFirst(p.text)}`,
  from: (p) => `${p.text} (${lowerFirst(p.from)})`,
  takeDamageForEachPointOfEnergy: (p) =>
    `${acc(damageAmount(p.amount, p.type))} szenvednek` +
    (p.perEnergyLost === undefined ? "" : " minden elvesztett energiapont után"),
  areInterruptedAreInterruptedIfCasting: (p) =>
    p.only === undefined ? "megszakadnak" : "megszakadnak, ha varázsolnak",
  areKnockedDownForS: (p) => `${p.durationSeconds} mp-re a földre kerülnek`,
  foesFoeCreaturesGain: (p) =>
    p.hits === "foes" || p.hits === "foe-creatures" ? p.suffered : `megkapják: ${p.sufferedWhat}`,
  gainHealthEqualToThisSpellS2: () => "a varázslat Isteni kegy bónuszával egyenlő életerőt kapnak",
  gain3: (p) => `${gainWording(p.text)} kapnak`,
  gainHealth: (p) => `${p.amount} életerőt kapnak`,
  loseHealth: (p) => `${p.amount} életerőt veszítenek`,
  youFromEach: (p) => `${stealsWording(p.text)} mindegyiktől`,
  transferAllTheirConditionsToYou: () => "minden kórukat átveszed",
  resurrect: (p) => (p.kind === "resurrect" ? returnedWording(p.text) : lowerFirst(p.text)),
  and5: (p) => (p.length === 0 ? (p.last ?? "") : `${p.parts} és ${p.last2}`),
  perAlliedMinionsOwnMinionsMinionOne: (p) =>
    `; ${lowerFirst(p.text)} ${p.hits === "allied-minions" || p.hits === "own-minions" ? "szolgánként" : "fejenként"}`,
  per: (p) => ` ${perEach(categoryIds(p.perCountNoun))}`,
  damage3: (p) => `${damageAmount(p.amount, p.type)}${p.each}`,
  healHealsEnergy: (p) =>
    p.kind === "heal"
      ? `${p.amount} életerőnyit gyógyít${p.each}`
      : `+${p.amount} energia${p.each}`,
  drainsEnergy: (p) => `${p.magnitude} energiát szív el`,
  stealsEnergy: (p) => `${p.magnitude} energiát lop`,
  stealsHealth: (p) => `${p.magnitude} életerőt lop`,
  resurrectsEnergy: (p) => `feltámaszt, ${p.energy}% energiával`,
  resurrectsHealth: (p) => `feltámaszt, ${p.health}% életerővel`,
  resurrectsPetsHealth: (p) => `feltámasztja a társállatokat, ${p.health}% életerővel`,
  healsOfYourHealth: (p) =>
    `${p.fractionOfCurrent === 0.5 ? "életerőd felének" : `életerőd ${String(Math.round(p.fractionOfCurrent * 100))}%-ának`} ${p.percent}%-át gyógyítja`,
  balancesHealthWithTargetFoe: () => "kiegyenlíti az életerőt a célzott ellenséggel",
  allUpTo: (p) => (p.current === p.Infinity ? "az összes" : `legfeljebb ${p.moving}`),
  andFoesWithinOfIt: (p) =>
    ` és ${article(AREA_AROUND_TARGET.get(p.copyToFoesWithin) ?? `tőle ${p.copyToFoesWithin2} egységen belüli`)} ellenségekre`,
  withOfTheirRemainingDurations: (p) => ` hátralévő idejük ${p.durationMultiplier}%-ával`,
  movesConditionsFromFoesWithinOfIt: (p) =>
    `${capitalize(`${p.count} kórt`)}${p.lasting} átvisz ${article(AREA_AROUND_TARGET.get(p.foesWithin) ?? `tőle ${p.foesWithin2} egységen belüli`)} ellenségekről a célpontra`,
  casterMovesOfYourConditionsToThe: (p) =>
    p.from === "caster"
      ? `${p.count} kórodat${p.lasting} átteszed a célpontra${p.copies}`
      : `A célpont ${p.count} kórát${p.lasting} magadra veszed`,
  youAreHealedForForEach: (p) => `${p.moves}; mindegyikért ${p.magnitude} életerőnyit gyógyulsz`,
  areDisabledForSeconds: (p) => `${p.seconds} másodpercre letiltódik`,
  allOfYourSkills: (p) => `Minden készséged ${p.time}`,
  allOfYourOtherSkills: (p) => `Minden többi készséged ${p.time}`,
  allOfYourOtherNonAttackSkills: (p) => `Minden többi nem támadó készséged ${p.time}`,
  allOfYourOtherAttackSkillsYour: (p) =>
    p.exceptWeapon === undefined
      ? `Minden többi támadókészséged ${p.time}`
      : `Minden nem ${WEAPON_WORD[p.exceptWeapon]}-támadókészséged ${p.time}`,
  allOfYourNonAttackSkills: (p) => `Minden nem támadó készséged ${p.time}`,
  s4: (p) => yours(typeName(p.type)),
  yourAnd: (p) => `Minden ${p.types} ${p.time}`,
  allOfYourSpells: (p) => `Minden varázslatod ${p.time}`,
  allOfYourOther: (p) => `Minden ${p.others ? "többi " : ""}${p.name} készséged ${p.time}`,
  exceptAnd: (p) => (p.length === 0 ? "" : ` (kivéve: ${p.except})`),
  allOfYourNonSkills: (p) => `Minden nem ${p.name} készséged${p.exceptText} ${p.time}`,
  yourWholeParty: () => "Az egész osztagod",
  composedAffectsWhere2: (p) => `${AREA_WHO[p.affects]} ${p.where}`,
  radius: (p) => `${p.radius} sugár`,
  andAroundYou: (p) =>
    `${TARGET_TEXT[p.target]}, és ${AREA_WHO[p.affects].toLowerCase()} ${p.where} körülötted`,
  range: (p) => `${p.range} hatótáv`,
  upTo4: (p) => `legfeljebb ${p.maxTargets} ${one(p.who)}`,
  withinOfIt: (p) => AREA_AROUND_TARGET_ADVERB.get(p.radius) ?? `tőle ${p.radius2} egységen belül`,
  and6: (p) => `${TARGET_TEXT[p.target]}, és ${p.count} ${p.where}`,
  rangeRadius: (p) => `${p.range} hatótáv, ${p.radius} sugár`,
  free: () => "Ingyenes",
  adrenaline: (p) => `${p.amount} adrenalin`,
  composedAmount: (p) => ` (${p.amount})`,
  energy8: (p) => `${p.cost} energia${p.base}${p.overcast}`,
  overcast: (p) => `, ${p.overcast} túlterhelés`,
  instant: () => "Azonnali",
  composedActivationBase: (p) => (p.activation === p.base ? p.base : `${p.activation} (${p.base})`),
  dealsNoDamage: () => "Nem sebez",
  dealsOnlyDamageDamage: (p) =>
    p.weaponless
      ? `Csak ${acc(`${p.bonus} ${damageOf(p.damageType)}`)} okoz`
      : `+${p.bonus} ${damageOf(p.damageType)}`,
  damage4: (p) => `${p.condition}: +${p.more} sebzés`,
  damageOnThem: (p) => `+${p.amount} sebzés ${p.perCount}`,
  cannotBeBlocked2: () => "Nem hárítható",
  cannotBeBlocked3: (p) => `${p.condition}: nem hárítható`,
  chanceToMissWithOrLess: (p) =>
    `${p.chance}% esély a célt tévesztésre, ha ${p.name} legfeljebb ${p.rank}`,
  resultsInACriticalHit: () => "Kritikus találatot ér el",
  resultsInACriticalHit2: (p) => `${p.condition}: kritikus találatot ér el`,
  hitsUpToAdjacentFoesToo: (p) => `Legfeljebb ${p.cleaveTargets} szomszédos ellenséget is eltalál`,
  hitsEveryAdjacentFoe: (p) => `${p.condition}: minden szomszédos ellenséget eltalál`,
  armorPenetration2: (p) => `${p.armorPenetration}% páncélátütés`,
  ifBlocked: (p) => `Ha hárítják: ${lowerFirst(p.text)}`,
  onACriticalHit: (p) => `Kritikus találatnál: ${lowerFirst(p.text)}`,
  ifItFailsToHit: (p) => `Ha nem talál: ${lowerFirst(p.text)}`,
  asItIsUsed: (p) => `Használatakor: ${lowerFirst(p.text)}`,
  allYourPreparationsAreRemoved: () => "Minden előkészületed megszűnik",
  fliesAsFast: (p) => `×${decimal(p.multiplier)} sebességgel repül`,
  fliesAsFast2: (p) => `${p.condition}: ×${decimal(p.multiplier)} sebességgel repül`,
  only: (p) => `; ${p.condition.toLowerCase()}, csak 1`,
  eachDealingLessDamage: (p) => `, mindegyik ${p.value}%-kal kevesebbet sebez`,
  strikesTwice: () => "Kétszer üt",
  strikesTimes: (p) => `${times(p.count)} üt`,
  shootsArrowsAtOnce: (p) => `${p.count} nyílvesszőt lő ki egyszerre${p.weaker}${p.fewer}`,
  whileActivating: (p) => `Aktiválás közben: ${p.status}`,
  easilyInterrupted: () => "Könnyen megszakítható",
  failureChanceWithOrLess: (p) => `${p.chance}% kudarcesély, ha ${p.name} legfeljebb ${p.rank}`,
  activatesFasterSlower: (p) =>
    `${p.condition}: ${p.value}%-kal ${p.multiplier < 1 ? "gyorsabban" : "lassabban"} aktiválódik`,
  healthGainFromDivineFavorIsDoubled: () =>
    "Az Isteni kegyből származó életerő-nyereség megduplázódik",
  projectilesEachCanBeDodged: (p) => `${p.shots} lövedék: mindegyik elől ki lehet térni`,
  aProjectileAtEachFoeEachCan: (p) =>
    p.spread === true
      ? "Egy-egy lövedék minden ellenségre: mindegyik elől ki lehet térni"
      : "Lövedék: ki lehet térni előle",
  halfTheNormalRange: () => "A szokásos hatótáv fele",
  orSacrificesHealthIfNoneIsNear: (p) =>
    `, vagy ${p.elseSacrificePercent}% életerőt áldoz fel, ha nincs egy sem a közelben`,
  targetExploitsTheCorpseNearestYourTarget: (p) =>
    (p.near === "target"
      ? "Elhasználja a célpontodhoz legközelebbi holttestet"
      : p.all === true
        ? `Elhasznál minden friss holttestet ${within(p.radius, p.radius2)}`
        : p.pick === "random"
          ? "Elhasznál egy véletlenszerű holttestet"
          : "Elhasználja a legközelebbi holttestet") + p.value,
  whileOnYourBarAHealthFights: (p) =>
    `Amíg a sávodon van, egy ${p.name} (${p.companionHealth} életerő) harcol melletted`,
  disabledForAfterUse: (p) => `Használat után ${seconds(p.disabledAfterUseSeconds)}-re letiltódik`,
  takeAllConditionsFromYourAlliesWith: () =>
    "Átveszed a szövetségeseid összes kórát, mindegyik hátralévő idejével",
  hitOrMiss: (p) => `${p.text}, akár talál, akár nem`,
  eliteFlash: (p) => {
    const base = p.flash ? `Villám${lowerFirst(TYPE_TEXT[p.type])}` : TYPE_TEXT[p.type];
    return p.elite ? `Elit ${lowerFirst(base)}` : base;
  },
  moraleBoost: (p) =>
    p.rechargesOnMoraleBoost === true ? "Morálnövelés" : seconds(p.rechargeSeconds),
  hexHexesS2: (p) => plural(p.kind),
} satisfies DescribeWords as DescribeWords;
