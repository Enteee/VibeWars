import { EN_WORDS, type DescribeWords } from "@vibewars/game-core";

// Glossary: see the header of ./ui.ts (Enerji, Adrenalin, Can, lanet, tılsım,
// rahatsızlık, büyü, saldırı, elit, dolum, beceri, grup, düşman, yoldaş, uşak, ruh).
// Turkish is verb-final: an entry puts its own verb last, and a phrase the
// composer glues to another is kept a whole clause ("X: Y") where it can.
// Suffixes never go onto an inserted name; on a number they follow an
// apostrophe and agree with how the number is read aloud ("%50'nin").

type Words = DescribeWords;
type Category = Parameters<Words["categoryNoun"]>[1];
type Weapon = Parameters<Words["whileWielding"]>[0]["weapon"];
type DamageKind = Parameters<Words["typeWord"]>[0];
type SkillKind = keyof Words["typeText"];

const MARK = "\u0001";
const END = "\u0002";

/** A number's attribute marks, gone: what is read aloud. */
function plainText(text: string): string {
  return text
    .split(MARK)
    .filter((_, index) => index % 2 === 0)
    .join("")
    .replaceAll(END, "");
}

const DIGIT_WORD = ["sıfır", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz"];
const TENS_WORD = [
  "",
  "on",
  "yirmi",
  "otuz",
  "kırk",
  "elli",
  "altmış",
  "yetmiş",
  "seksen",
  "doksan",
];

/** The last word a number is read with: "50" is "elli", "100" "yüz". */
function spokenLast(text: string): string {
  const digits = plainText(text).replace(/\D/g, "");
  if (digits === "") {
    return plainText(text).trim().split(" ").pop() ?? "";
  }
  const last = Number(digits.charAt(digits.length - 1));
  if (last !== 0 || digits.length === 1) {
    return DIGIT_WORD[last] ?? "";
  }
  const tens = Number(digits.charAt(digits.length - 2));
  if (tens !== 0) {
    return TENS_WORD[tens] ?? "";
  }
  const zeros = /0+$/.exec(digits)?.[0].length ?? 0;
  return zeros === 2 ? "yüz" : zeros < 6 ? "bin" : "milyon";
}

function lastVowel(word: string): string {
  return /[aeıioöuü](?=[^aeıioöuü]*$)/i.exec(word)?.[0].toLocaleLowerCase("tr") ?? "e";
}

/** The two-way vowel a suffix takes after `word`. */
function twoWay(word: string): string {
  return /[aıou]/.test(lastVowel(word)) ? "a" : "e";
}

/** The four-way vowel a suffix takes after `word`. */
function fourWay(word: string): string {
  const vowel = lastVowel(word);
  return /[aı]/.test(vowel) ? "ı" : /[ei]/.test(vowel) ? "i" : /[ou]/.test(vowel) ? "u" : "ü";
}

type Case = "gen" | "acc" | "dat" | "loc" | "abl" | "poss" | "possAcc";

/** The case ending `word` takes, by harmony: "elli" → "nin", "beş" → "ten". */
function caseEnding(word: string, kind: Case): string {
  const vowelEnd = /[aeıioöuü]$/i.test(word);
  const hard = /[çfhkpsşt]$/i.test(word);
  switch (kind) {
    case "gen":
      return `${vowelEnd ? "n" : ""}${fourWay(word)}n`;
    case "acc":
      return `${vowelEnd ? "y" : ""}${fourWay(word)}`;
    case "dat":
      return `${vowelEnd ? "y" : ""}${twoWay(word)}`;
    case "loc":
      return `${hard ? "t" : "d"}${twoWay(word)}`;
    case "abl":
      return `${hard ? "t" : "d"}${twoWay(word)}n`;
    case "poss":
      return `${vowelEnd ? "s" : ""}${fourWay(word)}`;
    case "possAcc":
      return `${vowelEnd ? "s" : ""}${fourWay(word)}n${fourWay(word)}`;
  }
}

/** A number with a case ending, after an apostrophe: "%50'nin", "3'ten". */
function num(text: string, kind: Case): string {
  return `${text}'${caseEnding(spokenLast(text), kind)}`;
}

function capitalize(text: string): string {
  return `${text.charAt(0).toLocaleUpperCase("tr")}${text.slice(1)}`;
}

function lowerAll(text: string): string {
  return text.toLocaleLowerCase("tr");
}

/** Words that keep their capital mid-sentence: the glossary's stats, and names. */
const KEEP_CAPITAL =
  /^(Can|Canı|Canın|Canını|Canından|Enerji|Enerjisi|Enerjini|Enerjiyi|Adrenalin|Aşırı Yük|Gölge Adımı|İlahi Lütuf)\b/;

function lowerFirst(text: string): string {
  if (KEEP_CAPITAL.test(text) || /^\S[A-ZÇĞİÖŞÜ]/.test(text)) {
    return text;
  }
  return `${text.charAt(0).toLocaleLowerCase("tr")}${text.slice(1)}`;
}

/**
 * A subject and its verb, `object` put between them: "Kazanırsın" and
 * "5 Enerji" become "5 Enerji kazanırsın", "Hedef kazanır" "Hedef 5
 * Enerji kazanır".
 */
function sov(subjectVerb: string, object: string): string {
  const words = subjectVerb.trim().replace(/:$/, "").split(" ");
  const verb = words.pop() ?? "";
  const lead = words.length === 0 ? capitalize(object) : `${words.join(" ")} ${object}`;
  const capital = /^[A-ZÇĞİÖŞÜ]/.test(subjectVerb.trim());
  const said = `${lead} ${lowerAll(verb)}`;
  return capital ? capitalize(said) : lowerFirst(said);
}

function seconds(value: number): string {
  // Whole seconds read better than "2,0 sn"; fractions keep one decimal.
  return Number.isInteger(value)
    ? `${String(value)} sn`
    : `${value.toFixed(1).replace(".", ",")} sn`;
}

/** "%50" the Turkish way round: the sign before the number. */
function pct(value: string): string {
  // A scaled number arrives marked, "\u0001attribute\u0001-33\u0002": its sign goes first.
  const close = value.startsWith(MARK) ? value.indexOf(MARK, 1) + 1 : 0;
  const mark = value.slice(0, close);
  const body = value.slice(close);
  const sign = /^[+−-]/.test(body) ? body.charAt(0) : "";
  return `${sign}%${mark}${body.slice(sign.length)}`;
}

/** A value the composer already gave its "%", moved to the front: "33%" → "%33". */
function pctFirst(value: string): string {
  if (value.endsWith(`%${END}`)) {
    return pct(`${value.slice(0, -2)}${END}`);
  }
  return value.endsWith("%") ? pct(value.slice(0, -1)) : value;
}

const CATEGORY: Record<Category, { readonly one: string; readonly many: string }> = {
  condition: { one: "rahatsızlık", many: "rahatsızlıklar" },
  hex: { one: "lanet", many: "lanetler" },
  enchantment: { one: "tılsım", many: "tılsımlar" },
  stance: { one: "duruş", many: "duruşlar" },
  preparation: { one: "hazırlık", many: "hazırlıklar" },
  glyph: { one: "glif", many: "glifler" },
  shout: { one: "haykırış", many: "haykırışlar" },
  chant: { one: "ilahi", many: "ilahiler" },
  echo: { one: "yankı", many: "yankılar" },
  "weapon-spell": { one: "silah büyüsü", many: "silah büyüleri" },
  item: { one: "eşya", many: "eşyalar" },
  form: { one: "biçim", many: "biçimler" },
  "skill-effect": { one: "beceri etkisi", many: "beceri etkileri" },
  environment: { one: "ortam etkisi", many: "ortam etkileri" },
};

/** Category ids that reach a sentence raw. */
function categoryIds(text: string): string {
  return text.replace(
    /\b(skill-effect|weapon-spell|environment|condition|hex|enchantment|stance|preparation|glyph|shout|chant|echo|item|form)\b/g,
    (id) => CATEGORY[id as Category].one,
  );
}

/** A Turkish noun after a number stays singular; "all" of it is plural. */
function categoryNoun(count: number | "all", category: Category): string {
  return count === "all" ? CATEGORY[category].many : CATEGORY[category].one;
}

function aCategory(category: Category): string {
  return `bir ${CATEGORY[category].one}`;
}

/** A phrase after a number, its plural undone: "düşmanlar" → "düşman", "grup üyeleri" → "grup üyesi". */
function singular(phrase: string): string {
  return phrase
    .replace(/üyeleri$/, "üyesi")
    .replace(/l[ae]rı$|l[ae]ri$/, (end) => (end.startsWith("la") ? "ı" : "i"))
    .replace(/l[ae]r$/, "");
}

/** Attribute scopes that reach a sentence raw: "elemental", "primary". */
function scopes(text: string): string {
  return text.replace(/\belemental\b/g, "element").replace(/\bprimary\b/g, "birincil");
}

/** A line said of those a splash reaches: its "hedef" gone, "Hedef 3 Enerji kaybeder" → "3 Enerji kaybeder". */
function theirs(text: string): string {
  return lowerFirst(text.replace(/^Hedef (düşman )?(?=\S+ )/, ""));
}

/** A plural noun: "lanet" → "lanetler", "silah büyüsü" → "silah büyüleri". */
function plural(noun: string): string {
  const known = Object.values(CATEGORY).find(({ one }) => one === noun);
  if (known !== undefined) {
    return known.many;
  }
  if (/sı$|si$|su$|sü$/.test(noun)) {
    return `${noun.slice(0, -2)}${twoWay(noun) === "a" ? "ları" : "leri"}`;
  }
  return `${noun}${twoWay(noun) === "a" ? "lar" : "ler"}`;
}

const SKILL_NOUN: Readonly<Record<string, string>> = {
  attack: "saldırı",
  spell: "büyü",
  enchantment: "tılsım",
  hex: "lanet",
  signet: "mühür",
  shout: "haykırış",
  stance: "duruş",
  preparation: "hazırlık",
  glyph: "glif",
  chant: "ilahi",
  echo: "yankı",
  "weapon-spell": "silah büyüsü",
  "nature-ritual": "doğa ritüeli",
  "binding-ritual": "bağlama ritüeli",
  ward: "koruma büyüsü",
  well: "kuyu büyüsü",
  "item-spell": "eşya büyüsü",
  trap: "tuzak",
  "pet-attack": "yoldaş saldırısı",
  form: "biçim",
  skill: "beceri",
  elite: "elit beceri",
};

/** A skill type id as its Turkish noun. */
function spaced(word: string): string {
  return SKILL_NOUN[word] ?? word.replaceAll("-", " ");
}

const TYPE_TEXT: Words["typeText"] = {
  attack: "Saldırı.",
  spell: "Büyü.",
  enchantment: "Tılsım Büyüsü.",
  hex: "Lanet Büyüsü.",
  signet: "Mühür.",
  shout: "Haykırış.",
  stance: "Duruş.",
  preparation: "Hazırlık.",
  glyph: "Glif.",
  chant: "İlahi.",
  echo: "Yankı.",
  "weapon-spell": "Silah Büyüsü.",
  "nature-ritual": "Doğa Ritüeli.",
  "binding-ritual": "Bağlama Ritüeli.",
  ward: "Koruma Büyüsü.",
  well: "Kuyu Büyüsü.",
  "item-spell": "Eşya Büyüsü.",
  trap: "Tuzak.",
  "pet-attack": "Yoldaş Saldırısı.",
  form: "Biçim.",
  skill: "Beceri.",
};

/** A skill type mid-line: "tılsım büyüsü". */
function typeName(type: SkillKind): string {
  return lowerAll(TYPE_TEXT[type].replace(/\.$/, ""));
}

/** A type's first word: "lanet" of "Lanet Büyüsü.". */
function typeFirstWord(type: SkillKind): string {
  return lowerAll((TYPE_TEXT[type].split(" ")[0] ?? "").replace(/\.$/, ""));
}

const DAMAGE_STEM: Record<DamageKind, string> = {
  slashing: "kesme",
  piercing: "delme",
  blunt: "ezme",
  fire: "ateş",
  cold: "soğuk",
  lightning: "yıldırım",
  earth: "toprak",
  chaos: "kaos",
  dark: "karanlık",
  holy: "kutsal",
  shadow: "gölge",
  typeless: "",
};

/** A damage type as the word before "hasar": " ateş"; typeless damage is not named. */
function typeWord(type: DamageKind): string {
  return type === "typeless" ? "" : ` ${DAMAGE_STEM[type]}`;
}

/** A stem from `typeWord`, or a raw English type id, as Turkish: " ateş". */
function stemOf(word: string): string {
  const trimmed = word.trim();
  if (trimmed === "") {
    return "";
  }
  const stem = (DAMAGE_STEM as Readonly<Record<string, string>>)[trimmed] ?? trimmed;
  return stem === "" ? "" : ` ${stem}`;
}

/** "50 ateş hasarı", "50 hasar": `amount`, then the damage its stem names. */
function damageOf(amount: string, stem: string): string {
  const word = stemOf(stem);
  return word === "" ? `${amount} hasar` : `${amount}${word} hasarı`.trimStart();
}

/** A damage type by id, as a noun: "ateş hasarı", "fiziksel hasar". */
function damageNamed(type: string): string {
  if (type === "physical") {
    return "fiziksel hasar";
  }
  if (type === "elemental") {
    return "element hasarı";
  }
  return damageOf("", type).trim();
}

const NEEDED_WEAPON: Record<Weapon, string> = {
  axe: "balta",
  sword: "kılıç",
  hammer: "çekiç",
  daggers: "hançer",
  scythe: "tırpan",
  spear: "mızrak",
  bow: "yay",
  melee: "yakın dövüş silahı",
};

/** "baltayla", "hançerlerle": the weapon, said as what is used. */
const WITH_WEAPON: Record<Weapon, string> = {
  axe: "baltayla",
  sword: "kılıçla",
  hammer: "çekiçle",
  daggers: "hançerlerle",
  scythe: "tırpanla",
  spear: "mızrakla",
  bow: "yay ile",
  melee: "yakın dövüş silahıyla",
};

/** "elinde balta varken". */
function wielding(weapon: Weapon | undefined): string {
  return weapon === undefined
    ? ""
    : weapon === "daggers"
      ? " (elinde hançerler varken)"
      : ` (elinde ${NEEDED_WEAPON[weapon]} varken)`;
}

const WEAPON_WORD: Record<Weapon, string> = {
  axe: "balta",
  sword: "kılıç",
  hammer: "çekiç",
  daggers: "hançer",
  scythe: "tırpan",
  spear: "mızrak",
  bow: "yay",
  melee: "yakın dövüş",
};

/** "balta saldırıları", "saldırılar". */
function weaponAttacks(weapon: string | undefined): string {
  if (weapon === undefined || weapon === "") {
    return "saldırılar";
  }
  const word = (WEAPON_WORD as Readonly<Record<string, string>>)[weapon] ?? weapon;
  return `${word} saldırıları`;
}

/** A radius table in Turkish: the radii are the game's, only the words change. */
function inTurkish(
  table: ReadonlyMap<number, string>,
  turkish: Readonly<Record<string, string>>,
): ReadonlyMap<number, string> {
  return new Map([...table].map(([radius, english]) => [radius, turkish[english] ?? english]));
}

/** Area words, each said before the noun it places: "yakındaki düşmanlar". */
const AREA_TEXT = inTurkish(EN_WORDS.areaText, {
  adjacent: "bitişik",
  nearby: "yakındaki",
  "in the area": "alandaki",
  "in earshot": "duyma mesafesindeki",
  "in compass range": "pusula menzilindeki",
});

const AREA_AROUND_TARGET = inTurkish(EN_WORDS.areaAroundTarget, {
  "adjacent to it": "ona bitişik",
  "nearby it": "onun yakınındaki",
  "in the area around it": "onun çevresindeki",
  "in earshot of it": "onun duyma mesafesindeki",
});

const AREA_AROUND_CREATED = inTurkish(EN_WORDS.areaAroundCreated, {
  "adjacent to that creature": "o yaratığa bitişik",
  "near that creature": "o yaratığın yakınındaki",
  "in earshot of that creature": "o yaratığın duyma mesafesindeki",
});

/** An area word or a raw distance, before a noun. */
function areaOr(radius: number, radius2: string): string {
  return AREA_TEXT.get(radius) ?? `${radius2} mesafe içindeki`;
}

/** An area word said as where a thing is: "yakındaki" → "yakında". */
function placeOf(area: string): string {
  return area === "bitişik" ? "bitişiğinde" : area.replace(/ki$/, "");
}

const TARGET_TEXT: Words["targetText"] = {
  self: "Kendin",
  "single-enemy": "Bir düşman",
  "single-ally": "Bir müttefik",
  "single-other-ally": "Başka bir müttefik",
  "single-any": "Herhangi bir hedef",
  "single-dead-ally": "Ölü bir müttefik",
  "allied-spirit": "Müttefik bir ruh",
  "enemy-spirit": "Düşman bir ruh",
  "enemy-minion": "Bir düşmanın uşağı",
  "own-minion": "Uşaklarından biri",
  "allied-minion": "Müttefik bir uşak",
  "allied-summoned-creature": "Müttefik bir çağrılmış yaratık",
  "single-ally-not-spirit": "Ruh olmayan bir müttefik",
  companion: "Yoldaşın",
  "living-companion": "Yaşayan yoldaşın",
};

const AREA_WHO: Words["areaWho"] = {
  enemies: "Düşmanlar",
  allies: "Müttefikler",
  all: "Herkes",
};

const SPLASH_SIDE: Words["splashSide"] = {
  foes: "düşmanlar",
  "foe-creatures": "düşman yaratıklar",
  "foe-minions": "düşman uşaklar",
  allies: "müttefikler",
  "non-spirit-allies": "ruh olmayan müttefikler",
  party: "grup üyeleri",
  "own-spirits": "ruhların",
  "own-minions": "diğer uşakların",
  "allied-minions": "müttefik uşaklar",
};

const AURA_WHO: Words["auraWho"] = {
  all: "Ruh olmayan yaratıklar",
  allies: "Ruh olmayan müttefikler",
  foes: "Ruh olmayan düşmanlar",
};

/** What the bearer does that a trigger answers, already said as "when it does". */
const TRIGGER_WHEN: Words["triggerWhen"] = {
  "bearer-casts-spell": "büyü yaptığında",
  "bearer-attacks": "saldırdığında",
  "bearer-attack-begins": "saldırdığında",
  "bearer-uses-skill": "beceri kullandığında",
  "bearer-applies-hex": "lanet uyguladığında",
  "bearer-hits": "saldırıyla isabet ettiğinde",
  "bearer-fails-to-hit": "ıskaladığında",
  "bearer-takes-physical-damage": "fiziksel hasar aldığında",
  "bearer-takes-elemental-damage": "element hasarı aldığında",
  "bearer-takes-damage": "hasar aldığında",
  "bearer-takes-damage-from-foe": "bir düşmandan hasar aldığında ya da Can çalındığında",
  "bearer-health-drops-below": "Canı hasarla bir sınırın altına düştüğünde",
  "bearer-fatal-damage-negated": "ölümcül hasar engellendiğinde",
  "bearer-hit-by-attack": "bir düşmanın saldırısı isabet ettiğinde",
  "bearer-targeted-by-foe": "bir düşmanın büyüsüne ya da saldırısına hedef olduğunda",
  "bearer-healed-by-skill": "bir beceriyle iyileştirildiğinde",
  "bearer-blocks-melee": "yakın dövüş saldırısı blokladığında",
  "bearer-blocks-projectile": "mermi saldırısı blokladığında",
  "bearer-blocks": "blokladığında",
  "bearer-interrupted": "kesintiye uğradığında",
  "bearer-knocked-down": "yere serildiğinde",
  "bearer-sacrifices-health": "Can feda ettiğinde",
  "bearer-knockdown-prevented": "yere serilmesi engellendiğinde",
  "bearer-gains-hex-or-enchantment": "bir lanet ya da tılsım kazandığında",
  "bearer-gains-enchantment": "bir tılsım kazandığında",
  "bearer-loses-enchantment": "bir tılsım kaybettiğinde",
  "bearer-loses-condition": "bir rahatsızlık kaybettiğinde",
  "bearer-creates-creature": "bir yaratık oluşturduğunda",
  "bearer-gains-condition": "yeni bir rahatsızlık kazandığında",
  "bearer-chant-or-shout-ends": "üzerindeki bir ilahi ya da haykırış bittiğinde",
  "bearer-energy-empty": "Enerjisi kalmadığında",
  "bearer-energy-drops-empty": "Enerjisi 0'a düştüğünde",
  "source-targets-bearer": "senin becerinin hedefi olduğunda",
  "source-bearer-apart": "senden uzaklaştığında",
  "bearer-dies": "öldüğünde",
  ends: "bittiğinde",
  "ends-early": "erken bittiğinde",
  expires: "süresi dolduğunda",
};

/**
 * A `triggerWhen` phrase said to its holder: "-dığında" reads the same for
 * "it" and "you", only the possessives change ("Canı" → "Canın").
 */
function secondPerson(phrase: string): string {
  return phrase
    .replace(/\bCanı\b/g, "Canın")
    .replace(/\bEnerjisi\b/g, "Enerjin")
    .replace(/\byere serilmesi\b/g, "yere serilmen")
    .replace(/\büzerindeki\b/g, "üzerindeki")
    .replace(/^senin becerinin hedefi olduğunda$/, "becerinin hedefi olduğunda")
    .replace(/^senden uzaklaştığında$/, "uzaklaştığında");
}

const ARROWS_WHEN: Words["arrowsWhen"] = {
  "bearer-hits": "isabet ettiğinde",
  "bearer-fails-to-hit": "ıskaladığında",
};

const YOUR_NEXT_SKILL = "bir dahaki beceri kullanışında";
const NEXT_SKILL = "bir dahaki sefere beceri kullandığında";
const DROPPED = "bırakma etkisi";

const NEXT_SKILL_KIND: Words["nextSkillKind"] = {
  "attack-skill": ["saldırı becerisi", "saldırı becerisi"],
  spell: ["büyü", "büyü"],
  hex: ["lanet", "lanet"],
  signet: ["mühür", "mühür"],
  "signet-at-foe": ["düşmanı hedef alan mühür", "düşmanı hedef alan mühür"],
  "shout-or-chant": ["haykırış ya da ilahi", "haykırış ya da ilahi"],
  any: ["beceri", "beceri"],
};

/** GW1's words for a share of health: "yarısı", or "%25'i". */
function share(fraction: number): string {
  return fraction === 0.5 ? "yarısı" : num(pct(String(Math.round(fraction * 100))), "poss");
}

/** A damage-taken multiplier: "iki kat", "yarı", or "%160". */
function damageTaken(multiplier: number): string {
  if (multiplier === 2) {
    return "iki kat";
  }
  if (multiplier === 0.5) {
    return "yarı";
  }
  return pct(String(Math.round(multiplier * 100)));
}

/** A condition line in Turkish starts "Eğer"; its verb, at the end, carries the "if". */
function dropIf(text: string): string {
  return text.replace(/^(Eğer|eğer) /, "");
}

/**
 * An `if`'s line said the other way round, from the line itself: "varsa"
 * and "yoksa" swap, a "-yorsa" verb takes its "-mı-", any other "-sa"
 * becomes "değilse".
 */
function negatedText(text: string): string {
  const rules: readonly (readonly [RegExp, string | ((...match: string[]) => string)])[] = [
    [/ varsa$/, " yoksa"],
    [/ yoksa$/, " varsa"],
    [/ değilse$/, "sa"],
    [/ediyorsa$/, "etmiyorsa"],
    [/etmiyorsa$/, "ediyorsa"],
    [/m([ıiuü])yorsa$/, (_, vowel = "") => `${vowel}yorsa`],
    [/([ıiuü])yorsa$/, (_, vowel = "") => `m${vowel}yorsa`],
    [/(\S+?)y?(sa|se)$/, (_, word = "") => `${word} değilse`],
  ];
  for (const [pattern, replacement] of rules) {
    if (pattern.test(text)) {
      return typeof replacement === "string"
        ? text.replace(pattern, replacement)
        : text.replace(pattern, replacement);
    }
  }
  return `Şu durum dışında: ${dropIf(text)}`;
}

/** A condition about the target, said of you: "hedefte" → "sende", "-sa" → "-san". */
function yourCondition(text: string): string {
  if (text.startsWith("Eğer hedefte ")) {
    return text.replace(/^Eğer hedefte /, "Eğer sende ");
  }
  if (text.startsWith("Eğer hedefin Canı ")) {
    return text.replace(/^Eğer hedefin Canı /, "Eğer Canın ");
  }
  if (text.startsWith("Eğer hedef ")) {
    return text.replace(/^Eğer hedef /, "Eğer ").replace(/(sa|se)$/, "$1n");
  }
  return text;
}

/** "Hedef düşman 30 Can kaybeder" → "30 Can kaybeder", the verb as `person` says it. */
function withoutSubject(text: string, subject: RegExp, person: "it" | "you"): string {
  const rest = text.replace(subject, "");
  return person === "you" ? toYou(rest) : rest;
}

/** A third-person aorist at a phrase's end, said to you: "kaybeder" → "kaybedersin". */
function toYou(text: string): string {
  return text.replace(/(\S+r)$/, (verb) => `${verb}s${fourWay(verb)}n`);
}

/** "büyü" → "büyün", "lanet" → "lanetin": a noun as yours. */
function yours(noun: string): string {
  if (/ \S+(sı|si|su|sü)$/.test(noun)) {
    return `${noun.slice(0, -2)}n`;
  }
  return /[aeıioöuü]$/.test(noun) ? `${noun}n` : `${noun}${fourWay(noun)}n`;
}

/** You or the bearer (from `youTheBearer`), in a case: "senin", "taşıyıcıya". */
function bearerIn(bearer: string, kind: "gen" | "dat"): string {
  if (bearer === "sen") {
    return kind === "gen" ? "senin" : "sana";
  }
  if (bearer === "taşıyıcı") {
    return kind === "gen" ? "taşıyıcının" : "taşıyıcıya";
  }
  return `${bearer}'${caseEnding(bearer, kind)}`;
}

/** An area word round someone: "taşıyıcıya bitişik", "senin yakınındaki". */
function aroundOf(area: string, bearer: string): string {
  switch (area) {
    case "bitişik":
      return `${bearerIn(bearer, "dat")} bitişik`;
    case "yakındaki":
      return `${bearerIn(bearer, "gen")} yakınındaki`;
    case "alandaki":
      return `${bearerIn(bearer, "gen")} çevresindeki`;
    default:
      return `${bearerIn(bearer, "gen")} ${area}`;
  }
}

/** A noun this file says, in the dative: "niteliklere", "niteliğe", "büyülerine". */
function dativeOf(noun: string): string {
  if (noun.endsWith("k")) {
    return `${noun.slice(0, -1)}ğ${twoWay(noun)}`;
  }
  if (/(leri|ları|si|sı|ü|u)$/.test(noun) && noun.includes(" ")) {
    return `${noun}n${twoWay(noun)}`;
  }
  return `${noun}${caseEnding(noun, "dat")}`;
}

/**
 * A noun as the head of a compound, which is also its accusative:
 * "tılsım" → "tılsımı", "rahatsızlık" → "rahatsızlığı", "büyü" → "büyüsü".
 */
function headOf(noun: string): string {
  if (/ \S+(sı|si|su|sü|ları|leri)$/.test(noun)) {
    return noun;
  }
  if (noun.endsWith("k")) {
    return `${noun.slice(0, -1)}ğ${fourWay(noun)}`;
  }
  return /[aeıioöuü]$/.test(noun) ? `${noun}s${fourWay(noun)}` : `${noun}${fourWay(noun)}`;
}

/** A plural in the accusative: "lanetler" → "lanetleri". */
function accPlural(noun: string): string {
  return /l[ae]r$/.test(noun) ? `${noun}${fourWay(noun)}` : noun;
}

/** "saldırılar" → "saldırılarınla", "saldırı becerileri" → "saldırı becerilerinle". */
function withYour(noun: string): string {
  if (/[aeıioöuü]$/.test(noun)) {
    return `${noun}n${twoWay(noun) === "a" ? "la" : "le"}`;
  }
  return `${noun}${fourWay(noun)}n${twoWay(noun) === "a" ? "la" : "le"}`;
}

/** A phrase in the ablative: "bitişik düşmanlar" → "bitişik düşmanlardan". */
function ablativeOf(phrase: string): string {
  const last = phrase.trim().split(" ").pop() ?? "";
  return `${phrase.trim()}${caseEnding(last, "abl")}`;
}

/** A share in the accusative: "yarısını", "%25'ini". */
function shareAcc(fraction: number): string {
  return fraction === 0.5 ? "yarısını" : num(pct(String(Math.round(fraction * 100))), "possAcc");
}

/** "Nekromant büyü" → "Nekromant büyüsü": a compound's head takes its "-sI". */
function compound(words: string, head: string, headed: string): string {
  return words.includes(" ") && words.endsWith(` ${head}`)
    ? `${words.slice(0, -head.length)}${headed}`
    : words;
}

const BLOCKED_ATTACKS: Words["blockedAttacks"] = {
  all: "saldırıları",
  melee: "yakın dövüş saldırılarını",
  projectile: "mermileri",
};

const BLOCKED_ATTACK: Words["blockedAttack"] = {
  all: "saldırıyı",
  melee: "yakın dövüş saldırısını",
  projectile: "mermiyi",
};

/** Damage said in Turkish: "50 ateş hasarı". */
function damage(amount: string, type: DamageKind): string {
  return damageOf(amount, typeWord(type));
}

const TARGETS_WORDS: Words["targetsWords"] = {
  ally: "bir müttefiği",
  "other-ally": "başka bir müttefiği",
  foe: "bir düşmanı",
};

/** A chain role, said as what it hits with: "öncü saldırıyla". */
const CHAIN_WITH: Readonly<Record<string, string>> = {
  lead: "öncü saldırıyla",
  "off-hand": "yan el saldırısıyla",
  dual: "çift saldırıyla",
};

/** A chain role's attack as a noun: "yan el saldırısı". */
const CHAIN_NOUN: Readonly<Record<string, string>> = {
  lead: "öncü saldırısı",
  "off-hand": "yan el saldırısı",
  dual: "çift saldırısı",
};

/** A chain role's attack in the genitive: "yan el saldırısının". */
const CHAIN_GEN: Readonly<Record<string, string>> = {
  lead: "öncü saldırının",
  "off-hand": "yan el saldırısının",
  dual: "çift saldırının",
};

/** A chain role as an adjective: "öncü". */
const CHAIN_ADJ: Readonly<Record<string, string>> = {
  lead: "öncü",
  "off-hand": "yan el",
  dual: "çift",
};

/** "balta saldırı becerileri", "saldırı becerileri". */
function attackSkillsOf(weapon: string | undefined): string {
  if (weapon === undefined || weapon === "") {
    return "saldırı becerileri";
  }
  const word = (WEAPON_WORD as Readonly<Record<string, string>>)[weapon] ?? weapon;
  return `${word} saldırı becerileri`;
}

/** A block's answer, said without its "next time" (#2500). */
function blockAnswer(text: string): string {
  return text.replace(/^bir dahaki sefere /, "");
}

/** A condition on the bearer, said without "hedef": "Eğer yere serilmişse". */
function ifIt(text: string): string {
  return text
    .replace(/^Eğer hedefte /, "Eğer onda ")
    .replace(/^Eğer hedefin /, "Eğer ")
    .replace(/^Eğer hedef /, "Eğer ");
}

/** A heal said after "kazanır": "40 Can iyileştirir" → "40 Can". */
function gainWording(text: string): string {
  return lowerFirst(text).replace(/ iyileştirir$/, "");
}

/** A resurrection said of those a splash reaches. */
function returnedWording(text: string): string {
  return lowerFirst(text).replace(/^hedefi hayata döndürür/, "hayata dönerler");
}

export default {
  capitalize,
  lowerAll,
  spaced,
  typeName,
  typeFirstWord,
  blockAnswerWording: blockAnswer,
  loseWording: (text, fromSource, bearerIsFoe) => {
    const rest = text
      .replace(/^Hedef düşman /, "")
      .replace(/sahip oldukları Enerji/, "sahip olduğun Enerji");
    return fromSource ? toYou(rest) : bearerIsFoe ? rest : rest;
  },
  bearerWording: (text, bearerIsCaster) =>
    /^Hedef (düşman )?/.test(text)
      ? withoutSubject(
          text,
          /^Hedef (düşman )?/,
          bearerIsCaster && text.endsWith("kaybeder") ? "you" : "it",
        )
      : text,
  ifItWording: ifIt,
  gainWording,
  loseTargetWording: (text) => lowerFirst(text).replace(/^hedef (düşman )?/, ""),
  stealsWording: (text) => toYou(lowerFirst(text)),
  returnedWording,
  yourMinionsWording: (text) => text.replace(/^Diğer uşakların/, "Uşakların"),
  onlyIfWording: (text) =>
    lowerFirst(dropIf(text))
      .replace(/^hedefte /, "üzerlerinde ")
      .replace(/^hedefin /, "")
      .replace(/^hedef /, "")
      .replaceAll(" ya da hedefte ", " ya da üzerlerinde ")
      .replaceAll(" ya da hedef ", " ya da "),
  splashOnlyClause: (condition) => (condition === "" ? "" : ` (${condition})`),
  eachOfWording: (reached, condition) =>
    condition === "" ? reached : `${reached} (her biri, ${condition})`,
  requiresWording: (text) => text.replace(/^Eğer /, "Yalnızca "),
  requirementWording: (text) =>
    text.startsWith("Eğer ") ? `yalnızca ${lowerFirst(dropIf(text))}` : lowerFirst(text),
  requirementLine: (text) => lowerFirst(text).replace(/\.$/, ""),
  anyOfWording: (texts) => {
    const [first, ...rest] = texts;
    return [first ?? "Hiçbir zaman", ...rest.map(dropIf)].join(" ya da ");
  },
  allOfWording: (texts) => {
    const [first, ...rest] = texts;
    return [first ?? "Her zaman", ...rest.map(dropIf)].join(" ve ");
  },
  seconds,
  blockedAttacks: BLOCKED_ATTACKS,
  blockedAttack: BLOCKED_ATTACK,
  damageTaken,
  triggerWhen: TRIGGER_WHEN,
  secondPerson,
  arrowsWhen: ARROWS_WHEN,
  chantOrShoutEnds: "üzerinde bir ilahi ya da haykırış her bittiğinde",
  energyEmpty: "Enerjisi 0'a düşerse",
  dropped: DROPPED,
  targetsWords: TARGETS_WORDS,
  nextSkill: NEXT_SKILL,
  yourNextSkill: YOUR_NEXT_SKILL,
  creates: "her yaratık oluşturduğunda",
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
    caster: "bulunduğun yerde",
    corpse: "onun bulunduğu yerde",
    target: "hedefinin bulunduğu yerde",
  },
  share,
  categoryNoun,
  weaponText: {
    axe: "Balta saldırısı",
    sword: "Kılıç saldırısı",
    hammer: "Çekiç saldırısı",
    daggers: "Hançer saldırısı",
    scythe: "Tırpan saldırısı",
    spear: "Mızrak saldırısı",
    bow: "Yay saldırısı",
    melee: "Yakın dövüş saldırısı",
  },
  chainRoleText: {
    lead: "Öncü saldırı.",
    "off-hand": "Yan el saldırısı.",
    dual: "Çift saldırı.",
  },
  followsText: {
    lead: "Bir öncü saldırının ardından gelmelidir.",
    "off-hand": "Bir yan el saldırısının ardından gelmelidir.",
    dual: "Bir çift saldırının ardından gelmelidir.",
  },
  neededWeapon: { ...NEEDED_WEAPON, daggers: "hançerler" },
  weaponWord: WEAPON_WORD,
  typeText: TYPE_TEXT,
  areaText: AREA_TEXT,
  areaAroundTarget: AREA_AROUND_TARGET,
  targetText: TARGET_TEXT,
  areaWho: AREA_WHO,
  s: () => "",
  onTarget: () => "hedefteki",
  composedLastsAtBase: (p) => (p.lasts === p.at ? p.base : `${seconds(p.lasts)} (${p.base})`),
  attributes: (p) => `${p.name} nitelikleri`,
  attributes2: () => "nitelikler",
  attributePrimaryS: (p) =>
    p.scope === "primary" ? "birincil nitelik" : `${scopes(p.scope)} nitelikleri`,
  setTo: (p) => `${p.scope}: ${p.rank} olur`,
  allAttributes: () => "tüm nitelikler",
  toAllAllAttributes: (p) => `${p.value} ${p.amount}`,
  renewedWheneverAChantOrShoutEnds: () =>
    "üzerinde bir ilahi ya da haykırış her bittiğinde yenilenir",
  renewedWheneverYouCastItCastsA: () => "her büyü yaptığında yenilenir",
  reappliedWheneverYouCastItCastsA: () => "bir düşmana her büyü yaptığında yeniden uygulanır",
  renewedWheneverYouTakeItTakesElemental: () => "her element hasarı aldığında yenilenir",
  renewedWheneverAnEnchantmentOnYouIt: () => "üzerindeki bir tılsım her bittiğinde yenilenir",
  gainAdrenalineFasterSlower: (p) =>
    `Adrenalin ${pctFirst(p.shown)} daha ${p.faster > 0 ? "hızlı" : "yavaş"} kazanılır`,
  onTheBearerExpireFaster: (p) =>
    `taşıyıcının üzerindeki ${p.what} ${pctFirst(p.stat)} daha hızlı sona erer`,
  enchantmentsAndStances: () => "tılsımlar ve duruşlar",
  enchantments: () => "tılsımlar",
  stances: () => "duruşlar",
  yourAttacksAgainstItHaveCriticalChance: (p) =>
    `ona yaptığın saldırıların ${pct(p.criticalChanceBonus)} kritik vuruş şansı vardır`,
  armorAgainstYourAttacksWhileItHas: (p) =>
    `saldırılarına karşı ${p.armorModifier} zırh${p.onlyWhileNoOtherHex ? " (başka laneti yokken)" : ""}`,
  youTheBearer: (p) => (p.selfOnly ? "sen" : "taşıyıcı"),
  endsIfYouEndsIfTheBearer: (p) =>
    p.selfOnly ? `${secondPerson(p.phrase)} biter` : `taşıyıcı ${p.phrase} biter`,
  healthDegeneration: (p) => `−${p.healthPips} Can azalması`,
  healthRegeneration: (p) => `+${p.healthPips} Can yenilenmesi`,
  healthRegenerationForEachEnchantmentOnYou: (p) =>
    `üzerindeki her tılsım için +${p.pips} Can yenilenmesi (en fazla ${p.max})`,
  energyDegeneration: (p) => `−${p.energyPips} Enerji azalması`,
  energyRegeneration: (p) => `+${p.energyPips} Enerji yenilenmesi`,
  healthLostPerSkill: (p) => `kullanılan her beceri için −${p.amount} Can`,
  healthRegenerationForEachConditionOnYou: (p) =>
    `üzerindeki her rahatsızlık için ${p.healthPipsPerCondition} Can yenilenmesi`,
  health: () => "Can",
  hex: () => "lanet",
  energy: () => "Enerji",
  condition: () => "rahatsızlık",
  regenerationForEachOnYou: (p) => `üzerindeki her ${p.each} için ${p.pips} ${p.what} yenilenmesi`,
  armorWhileWielding: (p) => `${p.sign}${p.armorModifier} zırh${wielding(p.weapon)}`,
  armorWhileNotMoving: (p) => `hareket etmezken ${p.armorWhileStill} zırh`,
  healthPerSecondWhileMoving: (p) => `hareket ederken saniyede ${p.healthPerSecondWhileMoving} Can`,
  healthPerSecond: (p) => `saniyede +${p.healthPerSecond} Can`,
  healthPerSecondMoreInEarshotOf: (p) =>
    `bir ruhun duyma mesafesindeyken saniyede +${p.healthPerSecondNearSpirit} Can daha`,
  spellsCastInEarshotOfASpirit: (p) =>
    `bir ruhun duyma mesafesinde yapılan büyüler ${pct(p.faster)} daha hızlı dolar`,
  chanceToDoubleStrikeWhileWielding: (p) =>
    `+${pct(p.chance)} çift vuruş şansı${wielding(p.weapon)}`,
  armorNotBelow: (p) => `−${p.amount} zırh (en az ${p.floor})`,
  movesAtSpeed: (p) => `${pct(p.speed)} hızla hareket eder`,
  movesAtSpeedWhileEnchanted: (p) => `tılsımlıyken ${pct(p.speed)} hızla hareket eder`,
  speedBoostsHaveNoEffect: () => "hız artışlarının etkisi olmaz",
  cannotGainAdrenaline: () => "Adrenalin kazanamaz",
  whenThisEndsYouReturnToWhere: () => "bu bittiğinde, onu yaptığın yere geri dönersin",
  whenThisEndsYouShadowStepTo: (p) =>
    `bu bittiğinde, onu yaptığın müttefike Gölge Adımı atarsın ve tüm becerilerin ${p.seconds} saniye boyunca devre dışı kalır`,
  ofAttacksMiss: (p) => `saldırıların ${num(pct(p.attackMissChance), "poss")} ıskalar`,
  maximumHealthAtMost: (p) => `−${pct(p.fraction)} azami Can (en fazla ${p.cap})`,
  maximumHealth: (p) => `+${p.maxHealthBonus} azami Can`,
  maximumHealthPerEnchantment: (p) => `tılsım başına +${p.maxHealthBonusPerEnchantment} azami Can`,
  maximumEnergy: (p) => `+${p.maxEnergyBonus} azami Enerji`,
  maximumHealthPerPointOfMaximumEnergy: (p) => `azami Enerjinin her puanı için +${p.per} azami Can`,
  yourMinionsDealDamage: (p) => `uşakların ${p.minionDamageBonus} hasar verir`,
  loseMaximumHealthEachTimeAMinion: (p) =>
    `uşaklarından biri her isabet ettiğinde −${pct(p.minionHitHealthLossPercent)} azami Can`,
  conditionsYouWouldReceiveGoToYour: () =>
    "sana gelecek rahatsızlıklar bunun yerine en yakın uşağına gider",
  healing: (p) => `${p.more ? "+" : "−"}${pctFirst(p.change)} iyileştirme`,
  weaponDamage: (p) => `${pct(p.change)} silah hasarı`,
  dealsDamage: (p) => `${p.more ? "+" : "−"}${pctFirst(p.change)} hasar verir`,
  noDeathPenalty: () => "ölüm cezası yok",
  whenTheBearerDiesSoDoesIts: () => "taşıyıcı öldüğünde, onu yapan da ölür",
  alliesYouResurrectReturnWithHealthAnd: (p) =>
    `dirilttiğin müttefikler +${pctFirst(p.health)} Can ve +${pctFirst(p.energy)} Enerji ile döner`,
  youDieTheBearerDiesWhenIt: (p) =>
    p.selfOnly ? "bittiğinde ölürsün" : "bittiğinde taşıyıcı ölür",
  leavesAnExploitedCorpse: () => "kullanılmış bir ceset bırakır",
  takeFromPhysicalDamage: (p) => `alınan fiziksel hasar ${p.sign}${p.amount}`,
  elementalDamageTakenIsDamage: (p) =>
    `alınan element hasarı ${damageNamed(p.elementalDamageTakenAs)} olur`,
  physicalDamageTakenIsDamage: (p) =>
    `alınan fiziksel hasar ${damageNamed(p.physicalDamageTakenAs)} olur`,
  physicalDamageDealtIsDamage: (p) =>
    `verilen fiziksel hasar ${damageNamed(p.physicalDamageDealtAs)} olur`,
  elementalDamageDealtIsDamage: (p) =>
    `verilen element hasarı ${damageNamed(p.elementalDamageDealtAs)} olur`,
  takeFromSpiritsAttacks: (p) =>
    `ruhların saldırılarından alınan hasar: ${pctFirst(p.damageFromSpiritAttacks)}`,
  attacksAttacksDealDamage: (p) =>
    `${weaponAttacks(p.weapon)} ${damageNamed(p.attackDamageType)} verir`,
  attacksHaveArmorPenetration: (p) =>
    `saldırılar zırhın ${num(pct(p.attackArmorPenetration), "poss")} deler`,
  attacksAttacksDealLessMoreDamage: (p) =>
    `${weaponAttacks(p.weapon)} ${p.amount} daha ${p.delta < 0 ? "az" : "fazla"} hasar verir`,
  and: () => " ve ",
  immuneToAnd: (p) => `${p.names} etkisine bağışıktır`,
  setOnFire: () => "tutuşma",
  or: () => " ya da ",
  cannotBeOr: (p) => `${p.names} etkisi alamaz`,
  attacksFromAttacks: (p) =>
    p.adrenalineGainFasterFrom === "attacks"
      ? `saldırılardan ${lowerFirst(p.adrenalineGain)}`
      : p.adrenalineGain,
  yourEliteEliteSkillSUse: (p) =>
    `${p.skillType === "elite" ? "elit becerilerin" : yours(plural(spaced(p.skillType)))} ${p.name} niteliğini kullanır`,
  uses: (p) => `${spaced(p.skillType)} kullanır`,
  sUse: (p) => `${p.uses} ${spaced(p.skillType)} kullanır`,
  yourNext: (p) =>
    p.next.endsWith(" kullanır")
      ? `sonraki ${yours(p.next.slice(0, -" kullanır".length))} ${p.name} niteliğini kullanır`
      : `sonraki ${p.next} ${p.name}`,
  spellsTakeAsLongToCast: (p) => `büyülerin yapılması ${p.castTimeMultiplier} kat uzun sürer`,
  skillsButAttacksTakeAsLongTo: (p) =>
    `saldırılar dışındaki becerilerin etkinleşmesi ${p.skillActivationMultiplier} kat uzun sürer`,
  spellsAreInterruptedByAttacks: () => "büyüler saldırılarla kesintiye uğrar",
  slowerFaster: (p) => (p.attackDurationMultiplier > 1 ? "daha yavaş" : "daha hızlı"),
  attacksWhileWielding: (p) => `${pct(p.change)} ${p.way} saldırır${wielding(p.weapon)}`,
  conditionsYouApplyLastLongerWhileWielding: (p) =>
    `uyguladığın rahatsızlıklar ${pct(p.longer)} daha uzun sürer${wielding(p.weapon)}`,
  enchantmentsYouMaintainCostTheUpkeep: (p) =>
    `sürdürdüğün tılsımların bakım bedeli ${p.upkeepMultiplier} kat olur`,
  spellsThatCauseOvercastCauseMoreAs: (p) =>
    `Aşırı Yük yaratan büyüler tamamlanırken ${p.overcastSurcharge} daha fazla Aşırı Yük yaratır`,
  arrowsMoveAsFast: (p) => `oklar ${p.projectileSpeedMultiplier} kat hızlı gider`,
  cannotCastSpells: () => "büyü yapamaz",
  cannotAttack: () => "saldıramaz",
  cannotUseResurrectionSkills: () => "diriltme becerilerini kullanamaz",
  cannotBeTheTargetOfEnemySpells: (p) =>
    p.whileCasting
      ? "büyü yaparken düşman büyülerinin hedefi olamaz"
      : "düşman büyülerinin hedefi olamaz",
  cannotBeTheTargetOfSpells: () => "büyülerin hedefi olamaz",
  hostileSpellsTargetingYouFail: () => "seni hedef alan düşmanca büyüler başarısız olur",
  attacksAgainstYouMiss: () => "sana yapılan saldırılar ıskalar",
  strippedOfAllEnchantmentsAndCannotBe: () => "tüm tılsımlarından arındırılır ve tılsımlanamaz",
  cannotBeTheTargetOfEnchantments: () => "tılsımların hedefi olamaz",
  cannotUseShoutsOrChants: () => "haykırış ya da ilahi kullanamaz",
  cannotUseSignets: () => "mühür kullanamaz",
  cannotBlockItsCasterSAttacks: () => "onu yapanın saldırılarını bloklayamaz",
  cannotBeBlockedByBlindedFoes: () => "kör düşmanlar tarafından bloklanamaz",
  cannotBlock: () => "bloklayamaz",
  renewedForSecondsIfMovingAsIt: (p) =>
    `biteceği sırada hareket ediliyorsa ${p.renewsWhileMoving} saniye için yenilenir`,
  cannotBeKnockedDown: () => "yere serilemez",
  cannotBeKnockedDownByAFoe: () => "bir düşman tarafından yere serilemez",
  endsIfItPreventsAKnockdown: () => "bir yere serilmeyi engellediğinde biter",
  youDoNotSufferExtraDamageFrom: () => "kritik saldırılardan ek hasar almazsın",
  cannotLandCriticalHits: () => "kritik vuruş yapamaz",
  immuneToCriticalHits: () => "kritik vuruşlara bağışıktır",
  spellsHaveDoubleTheDivineFavorBonus: (p) =>
    `${p.attribute} büyülerinde İlahi Lütuf bonusu iki katına çıkar`,
  attackSkillAttackSkills: (p) =>
    p.once
      ? p.attackSkillsOnly === true
        ? "saldırı becerisini"
        : BLOCKED_ATTACK[p.against]
      : p.attackSkillsOnly === true
        ? "saldırı becerilerini"
        : BLOCKED_ATTACKS[p.against],
  whileBelowHealth: (p) => `Can ${num(pct(p.blockBelowHealth), "gen")} altındayken`,
  whileUnderOr: (p) => `${categoryIds(p.value)} etkisi altındayken`,
  fromFoesUnderOr: (p) => `${p.value} etkisindeki düşmanlardan gelen `,
  whileAttacking: (p) => (p.blockWhileAttacking ? "saldırırken" : ""),
  blocksTheNextChanceToBlock: (p) => {
    const lead = [p.below, p.under, p.attacking].map((part) => part.trim()).filter(Boolean);
    const pre = lead.length === 0 ? "" : `${lead.join(", ")}, `;
    return p.once
      ? `${pre}${p.attacker}bir sonraki ${p.what} bloklar`
      : `${pre}${p.attacker}${p.what} ${pct(p.chance)} ihtimalle bloklar`;
  },
  within: (p) => areaOr(p.radius, p.radius2),
  alliesTo: (p) => `${aroundOf(p.around, p.bearer)} müttefikler: ${p.status}`,
  whileWielding: (p) => wielding(p.weapon),
  whileHoldingAWeaponOtherThan: (p) => ` (elinde ${NEEDED_WEAPON[p.not]} dışında bir silah varken)`,
  againstFoesThatAreNotMoving: (p) =>
    p.criticalChanceBonusVersus === undefined ? "" : " (hareket etmeyen düşmanlara karşı)",
  criticalChance: (p) => `${pct(p.chance)} kritik vuruş şansı${p.holding}${p.versus}`,
  gainEnergyPerCriticalHit: (p) => `kritik vuruş başına ${p.energyPerCritical} Enerji kazanılır`,
  wheneverYouSuccessfullyLandACriticalHit: (p) =>
    `her kritik vuruş yaptığında ${p.healthPerCritical} Can kazanırsın`,
  refreshesEveryTimeYouLandACritical: () => "her kritik vuruş yaptığında yenilenir",
  theNextTimeYouLandACritical: (p) =>
    p.endsWhenFired ? "bir dahaki kritik vuruşunda" : "her kritik vuruşunda",
  with: (p) => (p.weapon === undefined ? p.critical : `${WITH_WEAPON[p.weapon]} ${p.critical}`),
  removeStatusFromYourTarget: (p) =>
    p.kind === "remove-status"
      ? `${p.when}: hedefinden ${lowerFirst(p.text)}`
      : `${p.when}: ${lowerFirst(p.text)}`,
  ifOneIsRemovedYouLoseEnergy: (p) =>
    `biri kaldırılırsa ${p.energyIfRemoved} Enerji kaybedersin ya da bu biter`,
  endsAfterIncomingAttackS: (p) => `gelen ${p.endsAfterAttacks} saldırıdan sonra biter`,
  endsAfterYourNextAttackSHit: (p) =>
    `sonraki ${p.endsAfterAttackCount} saldırından sonra biter (isabet, ıskalama ya da blok)`,
  noEffectWhileUnderOr: (p) =>
    `${categoryIds(p.suppressedWhileUnder)} etkisi altındayken etkisizdir`,
  yourNextAttackSCannotBeBlocked: (p) => `sonraki ${p.unblockableAttacks} saldırın bloklanamaz`,
  attacksCannotBeBlocked: (p) => `${weaponAttacks(p.weapon)} bloklanamaz`,
  whileYouWieldAnAWeapon: (p) =>
    `elinde ${damageNamed(p.weaponDamage)} veren bir silah varken, ${p.hit}`,
  forEachEnchantmentRemovedSCasterLoses: (p) =>
    `kaldırılan her ${p.name} tılsımı için, ${p.name2} büyüsünü yapan azami Canından ${pct(p.percentOfMax)} kaybeder`,
  with2: (p) => (p.weapon === undefined ? "" : ` (${WITH_WEAPON[p.weapon]})`),
  endsAfterHitS: (p) => `${p.count} isabetten sonra biter${p.how}`,
  spellSpells: (p) => (p.one ? "büyü" : `${p.count} büyü`),
  yourNextCostsCostLessEnergy: (p) =>
    `sonraki ${yours(p.next)} ${p.costReduction} daha az Enerji tutar`,
  yourNextRechargesRechargeFaster: (p) =>
    `sonraki ${yours(p.next)} ${pct(p.rechargeFaster)} daha hızlı dolar`,
  forYourNext: (p) => `sonraki ${yours(p.next)} için`,
  theirProjectilesMoveAsFast: (p) => `mermileri ${p.projectileSpeedMultiplier} kat hızlı gider`,
  noOvercast: () => "Aşırı Yük yok",
  spreadsToAdjacentCombatants: () => "bitişik savaşanlara yayılır",
  nextAttackSkillDamage: (p) => `sonraki saldırı becerisi: ${p.condition}: +${p.more} hasar`,
  attacks: () => "saldırdığında",
  makesAMeleeAttack: () => "yakın dövüş saldırısı yaptığında",
  moves: () => "hareket ettiğinde",
  takesDamage: (p) => `${p.damageTakenMultiplier} hasar alır`,
  takesDamageFromTheNextAttack: (p) =>
    `bir sonraki saldırıdan ${damageTaken(p.attackDamageTakenMultiplier)} hasar alır`,
  damageTaken2: (p) => `alınan hasar −${p.damageReduction}`,
  damageTakenPerRankOfAtMost: (p) =>
    `alınan hasar −${p.now} (${p.attribute} rütbesi başına ${p.perRank}, en fazla ${p.max})`,
  damageTakenMoreEachHit: (p) => `alınan hasar −${p.step}, her isabette ${p.step} daha`,
  theNextHitDealsLessDamage: (p) =>
    `bir sonraki isabet ${p.nextDamageReduction} daha az hasar verir`,
  damageTakenWhileCastingS: (p) => `${spaced(p.skillType)} yaparken alınan hasar −${p.amount}`,
  lessDamage: (p) => `${pct(p.value)} daha az ${damageNamed(p.type)} alır`,
  lessDamageFromFoesWithAHex: (p) =>
    `${p.name} laneti olan düşmanlardan ${pct(p.fraction)} daha az hasar alır`,
  lessDamageFromFoesSufferingFrom: (p) =>
    `${p.name} etkisindeki düşmanlardan ${pct(p.fraction)} daha az hasar alır`,
  damageTakenFromFoesWithLessHealth: (p) =>
    `daha az Canı olan düşmanlardan alınan hasar −${p.damageReductionFromWeakerFoe}`,
  damageTakenFromFoesWithACondition: (p) =>
    `rahatsızlığı olan düşmanlardan alınan hasar −${p.damageReductionFromConditionedFoe}`,
  lessDamageFromSpells: (p) => `büyülerden ${pct(p.less)} daha az hasar alır`,
  damageOverInASecondIsHealed: (p) => `bir saniyede ${p.cap} üzerindeki hasar iyileştirilir`,
  physicalItsPhysicalDamageTheDamageIt: (p) =>
    p.from === "physical" ? "fiziksel hasarının" : "saldırılardan aldığı hasarın",
  whichTakesLessOfIt: (p) => `; o da bundan ${p.reduction} daha az alır`,
  goesToItsCaster: (p) => `${p.hits} ${share(p.fraction)} onu yapana gider${p.less}`,
  theDamageYouTakeGoesToYour: (p) =>
    `aldığın hasarın ${share(p.redirectsDamageToMinion)} en yakın uşağına gider`,
  damageFromASingleHitIsCapped: (p) =>
    `tek bir isabetin hasarı en fazla azami Canın ${num(pct(p.maxDamageFractionPerHit), "poss")} olabilir`,
  eachHitItCapsCostsTheCaster: (p) =>
    `sınırladığı her isabet onu yapana ${p.casterEnergyPerReduction} Enerjiye mal olur; ödeyemezse biter`,
  damageFromASingleAttackIsCapped: (p) =>
    `tek bir saldırının hasarı en fazla azami Canın ${num(pct(p.attackDamageCapFraction), "poss")} olabilir`,
  lifeStolen: (p) => `çalınan Can −${p.lifeStealReduction}`,
  yourHealthSacrificesAreLarger: (p) => `Can fedaların ${pct(p.sacrificeMultiplier)} daha büyüktür`,
  knockdownsLastAtLeastS: (p) => `yere serilmeler en az ${p.knockdownMinSeconds} sn sürer`,
  itsSpiritLosesHealthEachTime: (p) => `ruhu her seferinde ${p.sourceLosesHealth} Can kaybeder`,
  reappliedAsItWouldEndWhileYou: (p) =>
    p.selfOnly
      ? "biteceği sırada başka bir lanetin varsa yeniden uygulanır"
      : "biteceği sırada onda başka bir lanet varsa yeniden uygulanır",
  chantsAndShoutsLastLongerOnIt: (p) =>
    `üzerindeki ilahi ve haykırışlar ${pct(p.longer)} daha uzun sürer`,
  attacksDealLessMoreDamage: (p) =>
    `saldırılar ${p.attackDamageDelta} daha ${p.attackDamageDelta2 < 0 ? "az" : "fazla"} hasar verir`,
  movesFaster: (p) => `${pct(p.moveSpeedMultiplier)} daha hızlı hareket eder`,
  healthRegenerationDegeneration: (p) =>
    `${p.healthPips} Can ${p.healthPips2 > 0 ? "yenilenmesi" : "azalması"}`,
  armor: (p) => `${p.armorModifier} zırh`,
  attacksFaster: (p) => `${pct(p.value)} daha hızlı saldırır`,
  aOr: (p) => `bir ${categoryIds(p.categories)}`,
  listComma: () => ", ",
  whileUnderOr2: (p) => `${categoryIds(p.under)} etkisi altındayken: ${p.gains}`,
  once: () => "bir kez",
  times: (p) => `${p.stat} kez`,
  endsAfterItTakesEffect: (p) => `${p.times} etki ettikten sonra biter`,
  theNextHexFailsAndItsCaster: (p) =>
    `bir sonraki lanet başarısız olur ve onu yapan ${p.damage} hasar alır`,
  theNextSpellItCastsAtFoe: (p) =>
    `${p.on === "foe-targeted" ? "bir düşmana" : "bir müttefike"} yapacağı bir sonraki büyü başarısız olur: ${p.what}`,
  theNextTouchSkillsUsedAgainstYou: (p) =>
    `sana karşı kullanılan sonraki ${p.failsFoeTouchSkills} dokunma becerisi başarısız olur`,
  foesWithinFoes: (p) =>
    p.area === undefined ? `${p.radius} mesafe içindeki düşmanlar` : `${p.area} düşmanlar`,
  moreEachSecond: (p) => `, her saniye ${p.growth} daha`,
  eachSecondItAndTakeDamage: (p) =>
    `her saniye ${p.hitsBearer ? "o ve " : ""}${p.foes} ${damageOf(p.damage, p.kind)} alır${p.more}`,
  second: () => "saniye",
  seconds2: (p) => `${p.every} saniye`,
  everySecondSeconds: (p) => `her ${p.value}${p.value.endsWith("saniye") ? "de" : ""}: ${p.what}`,
  itsSpiritLosesHealthForEachOne: (p) =>
    `ruhu, hasar verilen her biri için ${p.amount} Can kaybeder`,
  itsSpiritLosesHealthForEachOne2: (p) =>
    `ruhu, iyileştirilen her biri için ${p.amount} Can kaybeder`,
  everyAttack: () => "her saldırının",
  theNextAttack: () => "bir sonraki saldırının",
  theNextAttacks: (p) => `sonraki ${p.times} saldırının`,
  typelessAsDamage: (p) => (p.type === "typeless" ? "" : ` (${damageNamed(p.type)} olarak)`),
  ofTheDamageOfThatHitIt: (p) =>
    `ona isabet eden ${p.attacks} hasarının ${num(pct(p.share), "poss")} saldırana geri döner${p.kind}, en fazla ${p.max}`,
  eachAttackItLandsHasAChance: (p) =>
    `isabet ettirdiği her saldırı ${pct(p.chance)} ihtimalle hasarını bunun yerine ona verir, en fazla ${p.max}`,
  theNextDamageOrLifeStealHeals: (p) =>
    `bir sonraki hasar ya da Can çalma bunun yerine o kadar iyileştirir, en fazla ${p.reversesNextDamage}`,
  theNextDamageIsNegatedAndIts: (p) =>
    `bir sonraki hasar engellenir ve kaynağı bunun yerine o kadar hasar alır, en fazla ${p.cap}`,
  meleeAttacksNeitherHitNorFailTo: (p) =>
    `yakın dövüş saldırıları ne isabet eder ne ıskalar; bunun yerine her biri ${p.damage} hasar verir`,
  allDamageHealsForThatMuchInstead: (p) =>
    `tüm hasar bunun yerine o kadar iyileştirir, isabet başına en fazla ${p.cap}`,
  theNextDamageOrLifeStealThat: (p) =>
    `${p.selfOnly ? "seni" : "onu"} öldürecek bir sonraki hasar ya da Can çalma engellenir`,
  whenOneAllySIsSpentIt: () => "bir müttefikteki tükendiğinde, diğer herkeste de biter",
  gainMoreStrikeStrikesOfAdrenalinePer: (p) =>
    `isabet başına ${p.extraStrikesPerHit} vuruşluk Adrenalin daha kazanılır`,
  skillsRechargeFaster: (p) => `beceriler ${pct(p.skillRechargeFaster)} daha hızlı dolar`,
  skillsCostMoreLessEnergy: (p) =>
    `beceriler ${pct(p.change)} daha ${p.change2 > 0 ? "fazla" : "az"} Enerji tutar`,
  spellsAndBindingRitualsRechargeFaster: (p) =>
    `büyüler ve bağlama ritüelleri ${pct(p.faster)} daha hızlı dolar`,
  spellsRechargeFaster: (p) => `büyüler ${pct(p.spellRechargeFaster)} daha hızlı dolar`,
  bindingRitualsRechargeFaster: (p) => `bağlama ritüelleri ${pct(p.faster)} daha hızlı dolar`,
  enchantmentsRechargeFaster: (p) => `${p.name} tılsımları ${pct(p.faster)} daha hızlı dolar`,
  hexTheTargetSYour: (p) => (p.category === "hex" ? "hedef için" : "tüm"),
  skillsHaveArmorPenetration: (p) =>
    `${p.name} becerileri zırhın ${num(pct(p.pierce), "poss")} deler`,
  yourTheBearerSSkillsCannotBe: (p) =>
    `${p.selfOnly ? "becerilerin" : "taşıyıcının becerileri"} kesintiye uğratılamaz`,
  theNextTimeYouWouldBeInterrupted: () =>
    "bir dahaki sefere kesintiye uğrayacağında, kesintiye uğramazsın",
  youCannotBeInterruptedEachTimeYou: (p) =>
    `kesintiye uğratılamazsın; her uğrayacağında ${p.amount} Enerji kaybedersin ya da bu biter`,
  youCannotBeInterruptedEachTimeYou2: (p) =>
    `kesintiye uğratılamazsın; her uğrayacağında 1 ${p.profession} tılsımı kaybedersin ya da bu biter`,
  conditionsOnExpireFaster: (p) =>
    `${bearerIn(p.bearer, "gen")} üzerindeki rahatsızlıklar ${pctFirst(p.faster)} daha hızlı sona erer`,
  hexesOnExpireFaster: (p) =>
    `${bearerIn(p.bearer, "gen")} üzerindeki lanetler ${pct(p.faster)} daha hızlı sona erer`,
  theNextHexOnLastsLonger: (p) =>
    `${bearerIn(p.bearer, "gen")} üzerindeki bir sonraki ${p.of === "" ? "lanet" : `${p.of} laneti`} ${pctFirst(p.longer)} daha uzun sürer`,
  hexesCastOnTakeAsLongTo: (p) =>
    `${bearerIn(p.bearer, "dat")} yapılan lanetler ${p.times} kat daha uzun sürede yapılır`,
  otherAlliesSpellsOnTakeAsLong: (p) =>
    `diğer müttefiklerin ${bearerIn(p.bearer, "dat")} yaptığı büyüler ${p.times} kat daha uzun sürede yapılır`,
  yourSpellsOnTakeAsLongTo: (p) =>
    `${bearerIn(p.bearer, "dat")} yaptığın büyüler ${p.times} kat daha uzun sürede yapılır`,
  enchantmentsCastOnCostLessEnergyMinimum: (p) =>
    `${bearerIn(p.bearer, "dat")} yapılan tılsımlar ${p.less} daha az Enerji tutar (en az 1)`,
  hitsWithAnAttack: () => "saldırıyla isabet ettiğinde",
  failsToHit: () => "ıskaladığında",
  hitsWithAnAttackSkill: () => "saldırı becerisiyle isabet ettiğinde",
  skillEffectEndsIfYouUseA: (p) =>
    p.selfOnly || p.category === "skill-effect"
      ? "beceri kullandığında biter"
      : "taşıyıcı beceri kullandığında biter",
  endsIfYouUseAnAdrenalSkill: () => "adrenalinli bir beceri kullandığında biter",
  endsIfYouUseANonAdrenal: () => "adrenalinsiz bir beceri kullandığında biter",
  endsIfYouUseANonSkill: (p) => `${p.kind} olmayan bir beceri kullandığında biter`,
  endsIfYouUseAnAttackSkill: () => "saldırı becerisi kullandığında biter",
  endsIfYouUseASkillOn: () => "ona beceri kullandığında biter",
  endsIfYouUseASkillThat: (p) => `${p.NEXT_SKILL_KIND} olmayan bir beceri kullandığında biter`,
  hexHexedEnchanted: (p) => (p.category === "hex" ? "lanetlendiğinde" : "tılsımlandığında"),
  becomesOr: (p) => p.gained,
  theBearerIsDestroyedWhenItExpires: () => "süresi dolduğunda taşıyıcı yok olur",
  theMinionsYouItTookBecomeMasterless: (p) =>
    `${p.selfOnly ? "aldığın" : "aldığı"} uşaklar, bu bittiğinde sahipsiz kalır`,
  whenTheBearerDiesRisesWhereIt: (p) =>
    p.masterless === true
      ? `taşıyıcı öldüğünde, düştüğü yerde ${p.stands} sahipsiz olarak kalkar`
      : `öldüğünde, yerinde ${p.stands} ayağa kalkar`,
  composedKindBoundWhenOn: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.on],
  endsIfItEndsIfYou: (p) => (p.onFoe ? `${p.when} biter` : `${secondPerson(p.when)} biter`),
  all: (p) => (p.once && p.against === "all" ? blockAnswer(p.text) : p.text),
  whileHoldingAnItem: (p) =>
    p.onlyWhileHoldingItem && !p.holdingSaid ? `${p.stats} (elinde eşya varken)` : p.stats,
  composedIndexText: (p) => (p.index === 0 ? p.text : capitalize(p.text)),
  listSentence: () => ". ",
  physicalAttacks: (p) =>
    p.weapon !== undefined
      ? weaponAttacks(p.weapon)
      : p.physicalOnly
        ? "fiziksel saldırılar"
        : "saldırılar",
  attackSkillsPhysicalAttacks: (p) => (p.attackSkillsOnly ? attackSkillsOf(p.weapon) : p.value),
  foesYourHitGetFor: (p) =>
    `${withYour(p.attacks)} isabet ettiğin düşmanlar ${p.durationSeconds} boyunca ${p.statusName} etkisi alır`,
  foesYourHitTake: (p) => `${withYour(p.attacks)} isabet ettiğin düşmanlar ${p.riderDamage} alır`,
  foesYourHitLose: (p) =>
    `${withYour(p.attacks)} isabet ettiğin düşmanlar ${p.count} ${categoryNoun(p.count2, p.category)} kaybeder`,
  andSoDoFoesAdjacentToThem: (p) => `${p.pop}; onlara bitişik düşmanlar da`,
  stealUpToHealth: (p) => `${p.attacks} en fazla ${p.amount} Can çalar`,
  yourPetSAttacksHealYouFor: (p) => `yoldaşının saldırıları seni ${p.amount} iyileştirir`,
  yourInterruptFoesTheyHit: (p) =>
    `${yours(p.attacks)} isabet ettikleri düşmanları kesintiye uğratır`,
  your: (p) => `${yours(p.attacks)}: ${lowerFirst(p.text)}`,
  attackSkillsPhysicalAttacks2: (p) =>
    p.attackSkillsOnly
      ? attackSkillsOf(p.weapon)
      : p.weapon === undefined
        ? "fiziksel saldırılar"
        : weaponAttacks(p.weapon),
  foesThatBlockYourGetFor: (p) =>
    `${yours(p.attacks)}${fourWay(p.attacks)} bloklayan düşmanlar ${p.durationSeconds} boyunca ${p.statusName} etkisi alır`,
  foesThatBlockYour: (p) =>
    `${yours(p.attacks)}${fourWay(p.attacks)} bloklayan düşmanlar: ${lowerFirst(p.text)}`,
  damage: (p) => damage(p.amount, p.type),
  physical: () => "fiziksel",
  elemental: () => "element",
  armor2: () => "zırh",
  listSpace: () => " ",
  listColon: () => ": ",
  fullStop: () => ".",
  againstProjectileAttacks: (p) =>
    p.projectile ? `${p.text} (mermi saldırılarına karşı)` : p.text,
  thatAllyIsHealedFor: (p) => `o müttefik ${p.amount} iyileşir`,
  youLoseItsCasterLoses: (p) => (p.bearerIsCaster ? "kaybedersin" : "onu yapan kaybeder"),
  energy2: (p) => sov(p.who, `${p.amount} Enerji`),
  orSpell: (p) => `${p.value} büyüsü`,
  wheneverYouCastItCastsAnA: (p) => `bir müttefike her ${p.spell} yaptığında, ${p.value}`,
  composedKindBoundWhenEvent: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.event],
  youOrItOr: (p) => (p.bearerIsCaster ? p.phrases : p.phrases2),
  whenItOrOrAtOnce: (p) => (p.length === 0 ? p.death : `${p.others}; ya da hemen, ${p.death}`),
  whenItOr: (p) => p.on,
  composedBearerIsCaster: (p) => (p.bearerIsCaster ? YOUR_NEXT_SKILL : NEXT_SKILL),
  theNextTime: (p) => `bir dahaki sefere ${p.doer}`,
  composedEventWhenOf: (p) => ARROWS_WHEN[p.event] ?? p.whenOf,
  wheneverYourArrowsOr: (p) => `okların her ${p.on}`,
  wheneverOnACreatureWithLessHealth: (p) =>
    `her ${p.doer}${p.victimHasLessHealth === undefined ? "" : " (daha az Canı olan bir yaratığa)"}`,
  and2: () => " ve ",
  andAnd: (p) => (p.when === undefined ? p.each : `${p.when}: ${p.each}`),
  youItAnd: (p) => `${p.when}: ${p.bearerIsCaster ? "sen" : "o"} ve ${p.answer}`,
  youAndAllPartyMembersAreHealed: (p) => `${DROPPED}: sen ve tüm grup üyeleri ${p.healed} iyileşir`,
  composedWhat: (p) => `${DROPPED}: ${p.what}`,
  meleeHitsWithAMeleeAttackHits: (p) =>
    p.weapon === "melee"
      ? "yakın dövüş saldırısıyla isabet ettiğinde"
      : `${WITH_WEAPON[p.weapon]} isabet ettiğinde`,
  meleeIsHitByAFoeS: (p) =>
    p.weapon === "melee"
      ? "bir düşmanın yakın dövüş saldırısı isabet ettiğinde"
      : `bir düşmanın ${WEAPON_WORD[p.weapon]} saldırısı isabet ettiğinde`,
  with3: (p) => `${WITH_WEAPON[p.weapon]} ${TRIGGER_WHEN[p.event].replace(/^saldırıyla /, "")}`,
  youGainEnergy: (p) => `${p.amount} Enerji kazanırsın`,
  allYourSkillsAreRecharged: () => "tüm becerilerin dolar",
  yourPartyIsHealedFor: (p) => `grubun ${p.amount} iyileşir`,
  takeDamage: (p) => `${lowerFirst(p.upTo)} ${damage(p.amount, p.type)} alır`,
  areHealedFor: (p) => `${lowerFirst(p.upTo)} ${p.amount} iyileşir`,
  composedUpToText: (p) => `${lowerFirst(p.upTo)}: ${theirs(p.text)}`,
  ifTargetFoeDiesWhileHexedWith: (p) =>
    p.bearerIsFoe
      ? "hedef düşman bu lanet üzerindeyken ölürse"
      : "bir müttefik bu tılsım üzerindeyken ölürse",
  and3: (p) => `${p.who}, ${p.flatMap}`,
  hasASpellInterrupted: () => "bir büyüsü kesintiye uğradığında",
  isStruckForDamageWhileUsingA: (p) => `beceri kullanırken ${damageNamed(p.damageType)} aldığında`,
  takesDamageFromAFoe: (p) => `bir düşmandan ${damageNamed(p.damageType)} aldığında`,
  takesMoreThanDamageFromAFoe: (p) =>
    `bir düşmandan ${num(p.minDamage, "abl")} fazla hasar aldığında`,
  hasItsHealthDroppedBelowByDamage: (p) =>
    `Canı hasarla ${num(pct(p.healthBelow), "gen")} altına düştüğünde`,
  isMoreThanFromYou: (p) => `senden ${p.apartBeyond} mesafeden fazla uzaklaştığında`,
  hitsWithAAttack: (p) => `${CHAIN_WITH[p.chainRole] ?? p.chainRole} isabet ettiğinde`,
  isHitByAnAttackAAttack: (p) =>
    p.role === undefined
      ? "onu yapanın bir saldırısı isabet ettiğinde"
      : `onu yapanın bir ${CHAIN_NOUN[p.role] ?? p.role} isabet ettiğinde`,
  blocksAAttack: (p) =>
    `bir ${p.blocked === "melee" ? "yakın dövüş" : p.blocked === "projectile" ? "mermi" : p.blocked} saldırısını blokladığında`,
  losesAEnchantment: (p) => `bir ${p.name} tılsımı kaybettiğinde`,
  hex2: (p) => `${scopes(p.scopeAdjective)} laneti`.trimStart(),
  appliesAnAToAFoe: (p) => `bir düşmana ${p.words} uyguladığında`,
  spell: (p) => (p.type === undefined ? "büyü" : typeName(p.type)),
  onAllyAnAllyAFoe: (p) => (p.targets === "ally" ? " bir müttefike" : " bir düşmana"),
  castsAnA: (p) =>
    `${p.on.trim() === "" ? "" : `${p.on.trim()} `}${compound(scopes(p.words), "büyü", "büyüsü")} yaptığında`,
  non: (p) => `${typeFirstWord(p.notType)} olmayan`,
  elite: () => "elit",
  adrenal: () => "adrenalinli",
  skill: () => "beceri",
  isTargetedByYour: (p) => `${p.words}nin hedefi olduğunda`,
  on: (p) => (p.targets === undefined ? "" : ` ${TARGETS_WORDS[p.targets]} hedef alan`),
  usesAnA: (p) =>
    `${p.on.trim() === "" ? "" : `${p.on.trim()} `}bir ${compound(scopes(p.words), "beceri", "becerisi")} kullandığında`,
  health2: (p) => `${p.amount} Can`,
  energy3: (p) => `${p.amount} Enerji`,
  takeDamage2: (p) => `${damage(p.amount, p.type)} alır`,
  loseAllAllS: (p) =>
    p.value === "all"
      ? `tüm ${accPlural(CATEGORY[p.category].many)} kaybeder`
      : `${p.value} ${CATEGORY[p.category].one} kaybeder`,
  all2: (p) => `tüm ${p.side}`,
  upTo: (p) => `en fazla ${p.maxTargets} ${singular(p.side)}`,
  withinOfThatCreature: (p) =>
    AREA_AROUND_CREATED.get(p.radius) ?? `o yaratığın ${p.radius2} mesafe içindeki`,
  gain: (p) => `${p.answer} kazanır`,
  youGain: (p) => `${p.when}: ${p.gains ? `${p.answers} kazanırsın` : p.answers}`,
  onIt: () => "onun üzerindeki",
  damageOnIt: (p) => `${p.value}${damage(p.amount, p.type)} ${p.perCount}`,
  composedWhenWhat: (p) => `${p.when}: ${p.what}`,
  itsAdjacentAllies: () => "bitişik müttefikleri",
  itsAlliesWithin: (p) => `${p.area ?? `${p.radius} mesafe içindeki`} müttefikleri`,
  itsAdjacentAlliesItsAlliesWithin: (p) =>
    !p.bearerIsFoe ? `${lowerFirst(p.foesWithin)}${p.only}` : p.value,
  bearerBlocksMeleeMeleeProjectile: (p) =>
    p.on === "bearer-blocks-melee" ? "yakın dövüş" : "mermi",
  whenYouBlockYouAndAlliesAre: (p) =>
    `blokladığında, sen ve ${p.area} müttefikler ${p.amount} iyileşir`,
  eachBlockCostsYouEnergyOrThis: (p) =>
    `her blok sana ${p.amount} Enerjiye mal olur ya da bu biter`,
  youGainEnergyForEachSuccessfulAttack: (p) =>
    `bloklanan her başarılı ${p.kind} saldırısı için ${p.amount} Enerji kazanırsın`,
  wheneverYouBlockAAttackThisWay: (p) =>
    `bu şekilde her ${p.kind} saldırısı blokladığında, saldıran ${damage(p.amount, p.type)} alır`,
  withinOfYouFoes: (p) =>
    `${AREA_TEXT.get(p.radius) ?? `senin ${p.radius2} mesafe içindeki`} düşmanlar`,
  ifYouBlockAAttackSufferFrom: (p) =>
    `bir ${p.kind} saldırısını bloklarsan, ${p.foes} ${p.resolveMagnitudeAtRanks} saniye boyunca ${p.statusName} etkisi altına girer`,
  ifYouBlockAAttack: (p) =>
    `bir ${p.kind} saldırısını bloklarsan, ${p.foes}: ${lowerFirst(p.text)}`,
  stealsHealthFromThatFoe: (p) => `o düşmandan ${p.amount} Can çalar`,
  loses: (p) => `${p.count} ${categoryNoun(p.count2, p.category)} kaybeder`,
  itTakesDamage: (p) => `${damage(p.amount, p.type)} alır`,
  takeDamage3: (p) => `${p.splashed} ${damage(p.amount, p.type)} alır`,
  thatAttackIsInterruptedAndAnd: (p) => `${p.when}, o saldırı kesintiye uğrar ve ${p.hurt}`,
  itIsInterruptedAndYouLoseEnergy: (p) =>
    `${p.when}, kesintiye uğrar ve ${p.amount} Enerji kaybedersin ya da bu biter`,
  ofThatSkillSBaseEnergyCost: (p) =>
    `o becerinin temel Enerji bedelinin ${pctFirst(p.share)} kadarını`,
  energy4: (p) => `${p.amount} Enerji`,
  youAreHealedAreHealedIsHealed: (p) => (p.bearerIsCaster ? "iyileşirsin" : "iyileşir"),
  forOfThatSkillSEnergyCost: (p) =>
    `o becerinin Enerji bedelinin ${pctFirst(p.share)} kadar ${p.healed}`,
  forWord: (p) => `${p.amount} ${p.healed}`,
  plus: () => " artı ",
  youGainGainsPlus: (p) => `${p.gains} ${p.bearerIsCaster ? "kazanırsın" : "kazanır"}`,
  theNearestOf: (p) => `${p.splashed} arasından en yakını`,
  upTo2: (p) => `en fazla ${p.maxTargets} ${singular(p.splashed)}`,
  itAndLoseEnergy: (p) => `o ve ${p.others} ${p.amount} Enerji kaybeder`,
  bearerFoesFoesOtherFoes: (p) => (p.to === "bearer-foes" ? "düşmanlar" : "diğer düşmanlar"),
  inTheAreaSufferItToo: (p) => `alandaki ${p.who} da bundan etkilenir`,
  ifASpellItThatSkill: (p) => (p.spellsOnly ? "büyüyse, o" : "o beceri"),
  takesThisSkillSSlotForSeconds: (p) =>
    `${p.which} ${p.seconds} saniye boyunca bu becerinin yerini alır`,
  youEnterTheSameStance: () => "aynı duruşa girersin",
  youLoseEnergyOrThisEnds: (p) => `${p.amount} Enerji kaybedersin ya da bu biter`,
  thatAttackIsInterrupted: (p) => `${p.when}, o saldırı kesintiye uğrar`,
  takes: (p) => `${p.when} ${p.dealt} alır`,
  bearerFatalDamageNegatedAnd: (p) =>
    p.on === "bearer-fatal-damage-negated" ? "ve" : `${p.when},`,
  theFoeWhoDealtItTakesDamage: (p) => `${p.then} onu veren düşman ${damage(p.amount, p.type)} alır`,
  thatAttackerIsHealedFor: (p) => `${p.when}, o saldıran ${p.amount} iyileşir`,
  bearerGainsEnchantmentEnchantmentHexOrEnchantment: (p) =>
    p.on === "bearer-gains-enchantment" ? "tılsım" : "lanet ya da tılsım",
  theCasterOfThatTakesDamage: (p) =>
    `${p.when}, o ${p.gained}ı yapan ${damage(p.amount, p.type)} alır`,
  theHealerTakesDamage: (p) => `${p.when}, iyileştiren ${damage(p.amount, p.type)} alır`,
  ofThatTarget: (p) => `${lowerFirst(p.upTo)} (o hedefin) ${p.what}${p.paid}`,
  healsItsCasterFor: (p) => `${p.when} onu yapanı ${p.amount} iyileştirir`,
  itsCasterGainsEnergy: (p) => `${p.when} onu yapan ${p.amount} Enerji kazanır`,
  theNextSkillYouUseItUses: (p) =>
    `${p.bearerIsCaster ? "kullandığın" : "kullandığı"} bir sonraki becerinin dolumu ${p.seconds} saniye uzar`,
  itsCasterStealsHealth: (p) => `${p.when} onu yapan ${p.amount} Can çalar`,
  theNearestOfTakes: (p) => `${p.allies} arasından en yakını:`,
  take: (p) => `${p.allies}:`,
  upToTake: (p) => `en fazla ${p.maxTargets} ${singular(p.allies)}:`,
  composedAlliesText: (p) => `${p.allies}: ${theirs(p.text)}`,
  onAFoe: (p) => `${p.when} (bir düşmana)`,
  adjacentToYou: () => "sana bitişik",
  withinAroundYou: (p) =>
    p.area === undefined ? `senin ${p.radius} mesafe içindeki` : aroundOf(p.area, "sen"),
  otherAdjacentToYouWithinAroundYou: (p) =>
    `${p.value} ${p.includesCentre === true ? "" : "diğer "}${SPLASH_SIDE[p.hits]}`,
  takeDamage4: (p) => `${p.yours}, ${p.reached} ${damage(p.amount, p.type)} alır`,
  composedYoursReachedText: (p) => `${p.yours}, ${p.reached}: ${theirs(p.text)}`,
  composedBearerIsCasterSaid: (p) => (p.bearerIsCaster ? yourCondition(p.said) : ifIt(p.said)),
  composedWhenConditionText: (p) => `${p.when}, ${lowerFirst(p.condition)}: ${lowerFirst(p.text)}`,
  bearer: (p) => lowerFirst(p.target === "bearer" ? p.bearer : p.text),
  nextAttackSkill: (p) => `sonraki saldırı becerisi: ${p.durationSeconds} boyunca ${p.statusName}`,
  nextAttackSkill2: (p) => `sonraki saldırı becerisi: ${p.text}`,
  skillTargetAroundItsTarget: (p) => (p.at === "skill-target" ? " (hedefinin çevresinde)" : ""),
  withYourNext: (p) => `sonraki ${p.next}${p.around} için: ${lowerFirst(p.text)}`,
  costsCostEnergy: (p) => `${p.energyBase} Enerji tutar`,
  costsCostLessEnergy: (p) => `${pctFirst(p.energyPercentOff)} daha az Enerji tutar`,
  costsCostLessEnergyMinimum: (p) =>
    `${p.energyDiscount} daha az Enerji tutar (en az ${p.energyFloor})`,
  costsCostMoreEnergy: (p) => `${p.energySurcharge} daha fazla Enerji tutar`,
  castsCastInstantly: () => "anında yapılır",
  castsCastFaster: (p) => `${pctFirst(p.activationMultiplier)} daha hızlı yapılır`,
  takesTakeAsLongToCast: (p) => `${p.activationMultiplier} kat daha uzun sürede yapılır`,
  castsCastFaster2: (p) => `${p.activationSecondsLess} daha hızlı yapılır`,
  rechargesRechargeFaster: (p) => `${pctFirst(p.rechargeFaster)} daha hızlı dolar`,
  rechargesRechargeSlower: (p) => `${pctFirst(p.rechargeSlower)} daha yavaş dolar`,
  lastsLastLongerShorter: (p) =>
    `${pctFirst(p.durationMultiplier)} daha ${p.durationMultiplier2 > 1 ? "uzun" : "kısa"} sürer`,
  healsHealLessMoreNotTheDivine: (p) =>
    `${pctFirst(p.value)} daha ${p.healMultiplier < 1 ? "az" : "fazla"} iyileştirir${p.sparesDivineFavor ? " (İlahi Lütuf bonusu hariç)" : ""}`,
  isAreNotEasilyInterrupted: () => "kolay kesintiye uğramaz",
  overcastYouBy: (p) => `sana ${p.overcastPerUse} Aşırı Yük verir`,
  andAttack: (p) =>
    `${p.chainRoles.replace(/\b(off-hand|lead|dual)\b/g, (role) => CHAIN_ADJ[role] ?? role)} saldırı`,
  attackSkillSkill: (p) =>
    p.weapon !== undefined
      ? `${(WEAPON_WORD as Readonly<Record<string, string>>)[p.weapon] ?? p.weapon} saldırı becerisi`
      : p.type === undefined
        ? "beceri"
        : spaced(p.type),
  hexHexesS: (p) => (p.one ? spaced(p.kind) : plural(spaced(p.kind))),
  thatTargetsAFoeThatTargetA: () => "(düşmanı hedef alan)",
  thatTargetsYouThatTargetYou: () => "(seni hedef alan)",
  halfRanged: () => "yarı menzilli",
  notFlashEnchantments: (p) => (p.notFlash ? " (anlık tılsımlar hariç)" : ""),
  whileHoldingAnItem2: (p) => (p.whileHoldingItem ? "elinde eşya varken, " : ""),
  nextNext: (p) => {
    const whose = p.whose === "tüm" ? "" : `${p.whose} `;
    return p.one ? `${whose}bir sonraki` : `${whose}sonraki ${p.uses}`;
  },
  cannotBeInterrupted: () => "kesintiye uğratılamaz",
  cannotBeBlocked: () => "bloklanamaz",
  costsLessEnergy: (p) => `${p.energyDiscount} daha az Enerji tutar`,
  castsInstantly: () => "anında yapılır",
  rechargesInstantly: () => "anında dolar",
  s2: (p) => `${p.value} sn`,
  takesSLongerToRecharge: (p) => `dolumu ${p.extraRechargeSeconds} daha uzun sürer`,
  yourNextAnd: (p) => `sonraki ${yours(p.NEXT_SKILL_KIND)} ${p.does}`,
  youLoseAllEnergyAsItIs: () => "yapılırken tüm Enerjini kaybedersin",
  youGainOfItsEnergyCost: (p) =>
    `Enerji bedelinin ${num(pctFirst(p.energyGainOfCost), "possAcc")} kazanırsın`,
  itRechargesFaster: (p) => `${pct(p.fraction)} daha hızlı dolar`,
  rechargesInstantly2: (p) => `${p.name} anında dolar`,
  forYourNextSkill: () => "sonraki becerin için",
  ifItIsAAnd: (p) => `bu bir ${p.kind} ise, ${p.does}`,
  suffer: (p) => `${p.sufferedWhat} etkisi altına girer`,
  forWord2: (p) => `${p.durationSeconds} boyunca ${p.statusName} (${p.status})`,
  a: (p) => `bir ${p.owners} ${headOf(CATEGORY[p.category].one)}`,
  ifItInterruptsASkill: () => "Eğer bir beceriyi kesintiye uğratırsa",
  ifThatActionWasASpell: () => "Eğer o eylem bir büyüyse",
  ifThatActionWasAnAttack: () => "Eğer o eylem bir saldırıysa",
  ifItKillsTheTarget: () => "Eğer hedefi öldürürse",
  ifItResurrects: () => "Eğer diriltirse",
  ifASpiritDiedInThisWay: () => "Eğer bu şekilde bir ruh öldüyse",
  ifWasRemoved: (p) => `Eğer ${aCategory(p.category)} kaldırıldıysa`,
  ifItRemoves: (p) => `Eğer ${aCategory(p.category)} kaldırırsa`,
  ifTargetIsBelowHealth: (p) => `Eğer hedefin Canı ${num(pct(p.fraction), "gen")} altındaysa`,
  ifTargetIsAboveHealth: (p) => `Eğer hedefin Canı ${num(pct(p.fraction), "gen")} üstündeyse`,
  ifYouHaveLessThanHealth: (p) => `Eğer Canın ${num(pct(p.fraction), "abl")} azsa`,
  ifYouHaveLessHealthThanYour: () => "Eğer Canın yoldaşınınkinden azsa",
  ifYourPetHasLessHealthThan: () => "Eğer yoldaşının Canı seninkinden azsa",
  ifItFollowsOffHandAnOff: (p) => `Eğer bir ${CHAIN_GEN[p.role] ?? p.role} ardından geliyorsa`,
  ifTargetHas: (p) => `Eğer hedefte ${p.filteredCategory} varsa`,
  ifTargetHasOr: (p) => `Eğer hedefte ${p.categories} varsa`,
  ifYouHave: (p) => `Eğer sende ${aCategory(p.category)} varsa`,
  ifYouHaveA: (p) => `Eğer sende bir ${p.name} ${headOf(categoryIds(p.category))} varsa`,
  other: (p) => (p.excluding === undefined ? "" : "başka "),
  ifYouHaveNo: (p) => `Eğer sende ${p.other}${categoryIds(p.category)} yoksa`,
  ifYouHaveNo2: (p) => `Eğer sende ${p.other}${p.name} ${headOf(categoryIds(p.category))} yoksa`,
  ifTargetIsCastingASpellOr: (p) =>
    p.orChant === true ? "Eğer hedef büyü ya da ilahi yapıyorsa" : "Eğer hedef büyü yapıyorsa",
  ifTargetIsUsingASkill: () => "Eğer hedef beceri kullanıyorsa",
  ifTargetHasNoOtherHex: (p) => `Eğer hedefte başka ${p.name} laneti yoksa`,
  ifTargetIsNotAdjacentToAny: () => "Eğer hedef hiçbir müttefike bitişik değilse",
  ifTargetIsNotNearAnyAllies: () => "Eğer hedef hiçbir müttefikin yakınında değilse",
  ifTargetHasNoAlliesWithin: (p) => `Eğer hedefin ${p.radius} mesafe içinde hiç müttefiki yoksa`,
  ifTargetIsNearAnyOfYour: () => "Eğer hedef müttefiklerinden birinin yakınındaysa",
  ifAnyOfYourAlliesIsWithin: (p) =>
    `Eğer müttefiklerinden biri hedefe ${p.radius} mesafe içindeyse`,
  ifTargetIsWithinEarshot: () => "Eğer hedef duyma mesafesindeyse",
  ifTargetIsWithinOfYou: (p) => `Eğer hedef sana ${p.radius} mesafe içindeyse`,
  ifTargetIsNotMoving: () => "Eğer hedef hareket etmiyorsa",
  ifTargetIsKnockedDown: () => "Eğer hedef yere serilmişse",
  ifTargetIsMoving: () => "Eğer hedef hareket ediyorsa",
  ifTargetIsAFoe: () => "Eğer hedef bir düşmansa",
  ifTargetIsMovingFasterThanNormal: () => "Eğer hedef normalden hızlı hareket ediyorsa",
  ifAnyFoeIsKnockedDownIf: (p) =>
    p.knockedDown === true
      ? `Eğer ${p.where} bir düşman yere serilmişse`
      : `Eğer ${p.where} bir düşman varsa`,
  ifYouHitOrMoreFoes: (p) => `Eğer ${p.atLeast} ya da daha fazla düşmana isabet ettirirsen`,
  ifNumberOrMore: (p) => `Eğer ${p.countAll} sayısı ${p.atLeast} ya da daha fazlaysa`,
  ifAreNoMoreThan: (p) => `Eğer ${p.countAll}, ${p.countAll2} sayısını geçmiyorsa`,
  ifTargetHas2: (p) => `Eğer hedefte ${p.statusName} varsa`,
  ifTargetDoesNotHave: (p) => `Eğer hedefte ${p.statusName} yoksa`,
  ifYouHaveMoreEnergyThanTarget: () => "Eğer Enerjin hedefinkinden fazlaysa",
  ifYouHaveLessThanEnergy: (p) => `Eğer Enerjin ${num(p.amount, "abl")} azsa`,
  ifYouAreOvercast: () => "Eğer Aşırı Yük altındaysan",
  ifYouWield: (p) =>
    `Eğer elinde ${p.weapon === "daggers" ? "hançerler" : NEEDED_WEAPON[p.weapon]} varsa`,
  ifYouHoldAShield: () => "Eğer elinde kalkan varsa",
  ifYouAreHoldingAnItem: () => "Eğer elinde eşya varsa",
  ifTargetHasLessHealthThanYou: () => "Eğer hedefin Canı seninkinden azsa",
  ifTargetHasMoreHealthThanYou: () => "Eğer hedefin Canı seninkinden fazlaysa",
  ifTargetIsAttacking: () => "Eğer hedef saldırıyorsa",
  ifTargetIsNotAttacking: () => "Eğer hedef saldırmıyorsa",
  ifTargetIsCastingASpellOr2: () => "Eğer hedef büyü yapıyor ya da saldırıyorsa",
  ifTargetIsASummonedCreature: () => "Eğer hedef çağrılmış bir yaratıksa",
  ifNoSpiritIsWithinOfYou: (p) =>
    `Eğer ${placeOf(aroundOf(areaOr(p.radius, p.radius2), "sen"))} hiç ruh yoksa`,
  ifASpiritIsWithinOfYou: (p) =>
    `Eğer ${placeOf(aroundOf(areaOr(p.radius, p.radius2), "sen"))} bir ruh varsa`,
  ifYouControlOrFewerS: (p) => `Eğer ${p.count} ya da daha az ${p.creature} kontrol ediyorsan`,
  ifASpiritOrACorpseIs: (p) =>
    `Eğer ${placeOf(aroundOf(areaOr(p.radius, p.radius2), "sen"))} bir ruh ya da ceset varsa`,
  ifAnAllyIsDeadWithin: (p) => `Eğer ${areaOr(p.radius, p.radius2)} ölü bir müttefik varsa`,
  ifTargetIsNearACorpseOr: () => "Eğer hedef bir cesedin yakınındaysa ya da yoldaşı ölmüşse",
  ifTargetIsWithinOfACorpse: (p) =>
    `Eğer hedef bir cesede ${p.radius} mesafe içindeyse ya da yoldaşı ölmüşse`,
  composedType: (p) => (p.type === undefined ? "" : typeWord(p.type)),
  healthForEachAllyMax: (p) => `, ${p.area} her müttefik için +${p.amount} Can (en fazla ${p.max})`,
  allPartyMembers: () => "Tüm grup üyeleri",
  allItsPartyMembers: () => "Onun tüm grup üyeleri",
  allAlliedMinions: () => "Tüm müttefik uşaklar",
  yourOtherMinions: () => "Diğer uşakların",
  within2: (p) => capitalize(`${p.area ?? `${p.radius} mesafe içindeki`} ${lowerFirst(p.Who)}`),
  adjacent: (p) => `Bitişik ${p.who}`,
  nearby: (p) => `Yakındaki ${p.who}`,
  within3: (p) => capitalize(`${p.area ?? `${p.radius} mesafe içindeki`} ${lowerFirst(p.Who)}`),
  loseThatSame: (p) => `aynı ${headOf(CATEGORY[p.category].one)} kaybeder`,
  loseAllAll: (p) => `tüm ${accPlural(categoryNoun("all", p.category))} kaybeder`,
  onThem: () => "üzerlerindeki",
  loseOneForEachOnThem: (p) => `${p.countEach} başına bir ${categoryIds(p.category)} kaybeder`,
  lose: (p) => `${p.count} ${categoryNoun(p.count2, p.category)} kaybeder`,
  enchantmentAnA: () => "bir",
  with4: (p) =>
    p.onlyBearing === undefined ? "" : ` (${p.article} ${categoryIds(p.onlyBearing)} taşıyan)`,
  usingSkills: (p) =>
    p.onlyUsing === undefined ? "" : ` (${typeName(p.onlyUsing)} becerisi kullanan)`,
  dead: (p) => (p.dead === true ? `Ölü ${lowerFirst(p.living)}` : p.living),
  targetAndCasterAroundYouCasterAround: (p) =>
    `${p.includesCentre === true ? `Hedef ve ${lowerFirst(p.reached)}` : p.reached}${p.around === "caster" ? " (senin çevrende)" : ""}${p.alsoAround === "caster" ? " (hedefin ve senin çevrende)" : ""}${p.bearing}${p.using}${p.onlyIf}`,
  upTo3: (p) => `En fazla ${p.maxTargets} ${singular(lowerFirst(p.who))}`,
  inItsRange: () => "menzilindeki",
  inTheArea: () => "alandaki",
  foes: () => "düşmanlar",
  allEveryoneYouAndAlliesAllies: (p) =>
    p.affects === "all" ? "herkes" : p.includesCaster ? "sen ve müttefikler" : "müttefikler",
  enemiesFoesAllEveryoneYouAndAllies: (p) => `${areaOr(p.radius, p.radius2)} ${p.value}`,
  whenSprung: () => "tetiklendiğinde",
  after: (p) => `${seconds(p.delaySeconds)} sonra`,
  everyFor: (p) => `${seconds(p.count)} boyunca her ${seconds(p.everySeconds)}`,
  whenItEnds: (p) => `Bittiğinde, ${p.whom}: `,
  springsByItselfAsItsTimeRuns: () => "Süresi dolarken kendiliğinden tetiklenir",
  composedWhoText: (p) => `${capitalize(p.who)}: ${lowerFirst(p.text)}`,
  composedEndingText: (p) => `${p.ending}${lowerFirst(p.text)}`,
  composedConditionText: (p) => `${p.condition}: ${lowerFirst(p.text)}`,
  itsAttacksDealDamage: (p) => `Saldırıları ${p.magnitude} hasar verir`,
  thisSpiritLosesHealth: (p) => `bu ruh ${p.magnitude} Can kaybeder`,
  composedCondition: (p) => `${lowerFirst(p.condition)}: `,
  itsAttacks: (p) => `Saldırıları: ${p.when}${p.what}`,
  health3: (p) => `${p.health} Can`,
  health4: (p) => `${p.health} Can (${p.health2})`,
  level: (p) => `seviye ${p.marked}, `,
  lastsSeconds: (p) => `, ${p.durationSeconds} saniye sürer`,
  composedCountNameLevelTextHealthTextLasts: (p) =>
    `${p.count} ${p.name} (${p.levelText}${p.healthText}${p.lasts})`,
  itsAttacksDealDamage2: (p) => `Saldırıları ${p.value} hasar verir`,
  onlyOneAtATimeANew: () => "Aynı anda yalnızca bir tane: yenisi eskisini öldürür",
  leavesCorpseCorpsesWhenItDies: (p) => `Öldüğünde ${p.corpses} ceset bırakır`,
  whenItDiesStandsUpInIts: (p) => `Öldüğünde, yerinde ${p.text} ayağa kalkar`,
  listSemicolon: () => "; ",
  inItsRange2: (p) => AREA_TEXT.get(p.radius) ?? "menzilindeki",
  composedAffectsWhere: (p) => `${p.where} ${lowerAll(AURA_WHO[p.affects])}`,
  whenItDiesUnderHealthBeginFor: (p) =>
    `Öldüğünde, Canı ${num(pctFirst(p.below), "gen")} altındaki ${p.who} ${p.duration} saniye boyunca ${p.statusName} etkisi altına girer`,
  whenItDiesDeadPartyMembersAre: (p) =>
    `Öldüğünde, ${p.where} ölü grup üyeleri %${p.health} Can ve sıfır Enerjiyle diriltilir`,
  damageTakeDamageAreHealedForHealth: (p) =>
    p.effect === "damage" ? `${p.amount} hasar alır` : `${p.amount} Can iyileşir`,
  max: (p) => ` (en fazla ${p.max})`,
  whenItDiesPerSecondItLived: (p) =>
    `Öldüğünde, ${p.who} yaşadığı her saniye için ${p.what}${p.max}`,
  everySecondsHealsTheMostHurtNon: (p) =>
    `Her ${p.everySeconds} saniyede: ${p.where} en yaralı ruh olmayan müttefiki ${p.heal} Can iyileştirir`,
  whenANonSpiritDiesInIts: () => "Menzilinde ruh olmayan biri öldüğünde",
  nearby2: (p) => AREA_TEXT.get(p.radius) ?? "yakındaki",
  itsConditionsSpreadToEachNonSpirit: (p) =>
    `${p.when}, rahatsızlıkları ${p.where} rahatsızlığı olan her ruh olmayan yaratığa yayılır`,
  eachOfItsTypeInItsRange: (p) =>
    `${p.when}, menzilindeki ve Canı ${pctFirst(p.below)} altında olan her türdeşi ${p.damage} hasar alır`,
  holdingAnItem: (p) => (p.onlyWhileHoldingItem ? " (elinde eşya olan)" : ""),
  composedWhoWhereHoldingStatus: (p) =>
    capitalize(`${p.where} ${lowerFirst(p.who)}${p.holding}: ${p.status}`),
  perFoeHit: (p) => (p.perTarget === undefined ? "" : " (isabet edilen düşman başına)"),
  forEachMeleeAttackSkillOnYour: (p) =>
    ` (çubuğundaki her yakın dövüş saldırı becerisi için, en fazla ${p.max})`,
  withinEarshot: (p) =>
    AREA_TEXT.get(p.radius) === "duyma mesafesindeki" ? "duyma mesafesindeki" : p.area,
  forEverySummonedCreatureYouControlMaximum: (p) =>
    ` (${p.where} kontrol ettiğin her çağrılmış yaratık için, en fazla ${p.max} Enerji)`,
  composedZeroAloneEachText: (p) => (p.zero ? sov(p.alone, p.each) : `${p.text}, +${p.each}`),
  maximum: (p) => ` (en fazla ${p.max})`,
  forEach: (p) => `${p.countEach} başına${p.max}`,
  pointOfEnergyGained: () => "kazanılan Enerji puanı",
  pointOfEnergyRestrictedByOvercast: () => "Aşırı Yük ile kısıtlanan Enerji puanı",
  skillDisabledInThisWay: () => "bu şekilde devre dışı kalan beceri",
  orCasterOnYou: (p) =>
    `${p.on === "caster" ? "üzerindeki" : p.onTarget} ${categoryIds(p.categories)}`,
  ofYourRecharging: (p) => `dolmakta olan ${yours(p.rechargingSkillsNoun)}`,
  pointOfEnergyCasterYouHaveThey: (p) =>
    p.on === "caster" ? "sahip olduğun Enerji puanı" : "sahip oldukları Enerji puanı",
  orRemoved: (p) => `kaldırılan ${categoryIds(p.categories)}`,
  orLost: (p) => `kaybedilen ${p.name} ${headOf(categoryIds(p.categories))}`,
  enchantmentYouAreMaintaining: () => "sürdürdüğün tılsım",
  secondItWasInEffect: () => "etkide kaldığı saniye",
  foeKnockedDown: () => "yere serilen düşman",
  youHaveEquipped: (p) => `donattığın ${p.type}`,
  adrenalineSkillTheyHave: () => "sahip oldukları Adrenalin becerisi",
  foeHit: () => "isabet edilen düşman",
  within4: (p) => `${areaOr(p.radius, p.radius2)} ${p.perCountNoun}`,
  attacksSkillsS: (p) =>
    p.weapon !== undefined
      ? `${WEAPON_WORD[p.weapon]} saldırıları`
      : p.type === undefined
        ? "beceriler"
        : plural(spaced(p.type)),
  casterYourTargetS: (p) => (p.on === "caster" ? "senin üzerindeki" : "hedefin üzerindeki"),
  s3: (p) => plural(p.perCountNoun),
  pointOfOvercast: () => "Aşırı Yük puanı",
  skillDisabled: () => "devre dışı beceri",
  rechargingSkill: () => "dolmakta olan beceri",
  pointOfEnergy: () => "Enerji puanı",
  removedOr: (p) => `kaldırılan ${categoryIds(p.categories)}`,
  removedOr2: (p) => `kaldırılan ${p.name} ${headOf(categoryIds(p.categories))}`,
  maintainedEnchantment: () => "sürdürülen tılsım",
  secondHeld: () => "tutulan saniye",
  adrenalineSkill: () => "Adrenalin becerisi",
  deadAlly: () => "ölü müttefik",
  knockedDownFoeFoe: (p) => (p.knockedDown === true ? "yere serilmiş düşman" : "düşman"),
  ally: () => "müttefik",
  neverAbove: (p) => `, en fazla ${p.upTo}`,
  forEachRemoved: (p) =>
    p.toTarget === true || p.perRemoved === undefined
      ? ""
      : ` (kaldırılan her ${categoryIds(p.perRemoved)} için)`,
  perPointLost: (p) => (p.perEnergyLost === undefined ? "" : " (kaybedilen her puan için)"),
  armorPenetration: (p) => ` (${pct(p.armorPenetration)} zırh delme)`,
  dealsDamage2: (p) => `${damage(p.magnitude, p.type)} verir${p.perPointLost}${p.penetration}`,
  deals: () => "Verir",
  damage2: (p) => (p.type === "typeless" ? " hasar" : `${typeWord(p.type)} hasarı`),
  composedCountedConditionAmount: (p) => `${p.counted}; ${lowerFirst(p.condition)}: +${p.amount}`,
  gainHealthEqualToThisSpellS: () => "Bu büyünün İlahi Lütuf bonusu kadar Can kazanırsın",
  healsIfRelievedOf: (p) => `${p.name} etkisinden kurtulursa ${p.amount} Can iyileştirir`,
  healsForOfYourCurrentHealthMaximum: (p) =>
    `Mevcut Canının ${pctFirst(p.magnitude)} kadar iyileştirir (en fazla ${p.max} Can)`,
  youGainHealth: (p) => `${p.amount} Can kazanırsın`,
  yourPetGainsHealth: (p) => `Yoldaşın ${p.amount} Can kazanır`,
  ownerHealsItsOwnerForHealsFor: (p) =>
    p.recipient === "owner"
      ? `Sahibini ${p.amount} Can iyileştirir`
      : `${p.amount} Can iyileştirir`,
  healsForEachRemovedHealsForEach: (p) =>
    p.perRemoved !== undefined
      ? `Kaldırılan her ${categoryIds(p.perRemoved)} için ${p.amount} Can iyileştirir`
      : p.perDestroyedSpirit === true
        ? `Yok edilen her ruh için ${p.amount} Can iyileştirir`
        : p.perEnergyLost === true
          ? `Kaybedilen her Enerji puanı için ${p.amount} Can ${p.recipient === "caster" ? "iyileşirsin" : "iyileştirir"}`
          : p.perUsedSkillEnergy === true
            ? `Büyünün Enerji bedelinin ${pctFirst(p.magnitude)} kadar iyileştirir`
            : p.value,
  casterYouGainHeals: (p) => (p.recipient === "caster" ? "Kazanırsın" : "İyileştirir"),
  health5: () => " Can",
  casterOnTargetFoeOnThem: (p) => (p.recipient === "caster" ? "hedef düşmandaki" : "üzerlerindeki"),
  underHealth: (p) => `, Can ${num(pct(p.onlyBelowHealthFraction), "gen")} altındayken`,
  gainOfTheSkillSBaseEnergy: (p) =>
    `Becerinin temel Enerji bedelinin ${pctFirst(p.magnitude)} kadarını kazanırsın`,
  targetGainsOwnerYouGainGain: (p) => (p.toTarget === true ? "Hedef kazanır" : "Kazanırsın"),
  energy5: (p) =>
    `${sov(p.gains, `${p.magnitude} Enerji`)}${p.perPointLost}${p.perFoeHit}${p.perOwnCreature}${p.perRemoved}`,
  energy6: () => " Enerji",
  gain2: () => "Kazanırsın",
  onTargetFoe: () => "hedef düşmandaki",
  strikeStrikesOfAdrenalineAdrenaline: (p) =>
    p.units ? `${p.magnitude} vuruşluk Adrenalin` : `${p.magnitude} Adrenalin`,
  youGain2: () => "Kazanırsın:",
  targetTargetGainsGain: (p) => (p.recipient === "target" ? "Hedef kazanır:" : "Kazanırsın:"),
  strikesOfAdrenaline: () => " vuruşluk Adrenalin",
  targetRegainsAllEnergy: () => "Hedef tüm Enerjisini geri kazanır",
  casterYouLoseTargetLoses: (p) => (p.on === "caster" ? "Kaybedersin" : "Hedef kaybeder"),
  energy7: (p) => sov(p.who, `${p.magnitude} Enerji`),
  stealsUpToEnergy: (p) => `En fazla ${p.magnitude} Enerji çalar`,
  stealsUpToHealth: (p) => `En fazla ${p.magnitude} Can çalar`,
  youStealHealth: (p) => `${p.magnitude} Can çalarsın`,
  youSacrificeOfYourMaximumHealth: (p) =>
    `Azami Canının ${num(pct(p.percentOfMax), "possAcc")} feda edersin`,
  targetFoeLosesHealth: (p) => `Hedef düşman ${p.magnitude} Can kaybeder`,
  targetFoeLoses: () => "Hedef düşman kaybeder",
  youLoseHealth: (p) => `${p.magnitude} Can kaybedersin`,
  forEachEnchantmentRemoved: (p) => `Kaldırılan her ${p.whose} tılsımı için ${lowerFirst(p.lose)}`,
  loseAllButHealth: (p) => `${p.magnitude} Can dışında tüm Canını kaybedersin`,
  transferOfYourConditionsToFoes: (p) =>
    `Rahatsızlıklarından ${p.magnitude} tanesini ${dativeOf(lowerFirst(p.foesWithin))} aktarır`,
  max2: (p) => (p.maxSeconds === undefined ? "" : ` (en fazla ${seconds(p.maxSeconds)})`),
  withTheTimeEachHasLeft: () => "her birinin kalan süresiyle",
  withMoreTime: (p) => `${pct(p.extend)} daha fazla süreyle${p.max}`,
  foesGetTheTargetSConditionsWith: (p) =>
    `${p.foesWithin}, ${p.value} hedefin rahatsızlıklarını alır`,
  loseYourHealthHealForOfIt: (p) =>
    `Canının ${shareAcc(p.fractionOfCurrent)} kaybedersin; bunun ${pct(p.magnitude)} kadar iyileşirsin`,
  whoeverOfYouAndTargetFoeHas: () =>
    "Sen ve hedef düşmandan Canı fazla olan, farkın yarısını kaybeder; diğeri o kadar kazanır",
  stacksOnceForEachOnThem: (p) => `. ${p.countEach} başına bir kez birikir`,
  stacksOnceForEachOnThem2: (p) => p.status + p.value,
  forWord3: (p) => `${p.durationSeconds} boyunca ${p.what}`,
  forEachHexRemoved: (p) => ` kaldırılan her ${p.name} laneti için)`,
  stackingOnceForEachOnThem: (p) => `, ${p.countEach} başına bir kez birikerek`,
  appliesCasterToYouForUntilIt: (p) =>
    capitalize(
      `${p.on === "caster" ? "sana " : ""}${p.ends ? `${p.statusDuration} boyunca` : "bitene kadar"} ${p.statusName} etkisi uygular `,
    ) +
    `(${p.status}` +
    p.value +
    p.value2,
  composedStatusNameDurationSeconds: (p) => `${p.statusName} (${p.durationSeconds})`,
  appliesOneOfAtRandom: (p) => `Rastgele birini uygular: ${p.choices}`,
  maintainedCasterOnYouEnergyRegenerationWhile: (p) =>
    `Sürdürülür${p.on === "caster" ? " (sende)" : ""}: sürdüğü sürece −1 Enerji yenilenmesi. ` +
    `${capitalize(p.what)}.`,
  losesThatSame: (p) => `Aynı ${headOf(CATEGORY[p.category].one)} kaybeder`,
  casterLoseRemoves: (p) => (p.from === "caster" ? "Kaybedersin" : "Kaldırır"),
  oneForEachRemovedMax: (p) =>
    `${sov(p.verb, `kaldırılan her ${categoryIds(p.category2)} için bir ${categoryIds(p.category)}`)} (en fazla ${p.max})`,
  oneForEachOnTarget: (p) => sov(p.verb, `${p.countEach} başına bir ${categoryIds(p.category)}`),
  lose2: (p) => {
    const noun = categoryNoun(p.count2, p.category);
    const head = p.whose === "" ? (p.count === "all" ? accPlural(noun) : noun) : headOf(noun);
    return `${p.count === "all" ? "tüm" : p.count} ${p.whose}${head} kaybedersin`;
  },
  endsTheTargetSStance: () => "Hedefin duruşunu sonlandırır",
  forEachSpiritWithinOfIt: (p) =>
    ` (${AREA_AROUND_TARGET.get(p.near) ?? `onun ${p.near2} mesafe içindeki`} her ruh için)`,
  numberUpTo: (p) => (typeof p.count === "number" && p.count > 1 ? "en fazla " : ""),
  and4: (p) => (p.orCategory === undefined ? "" : ` ve ${categoryNoun(p.count, p.orCategory)}`),
  removes: (p) => {
    const noun = categoryNoun(p.count2, p.category);
    return capitalize(
      `${p.upTo}${p.count === "all" ? "tüm" : p.count} ${p.whose}${p.whose === "" ? (p.count === "all" ? accPlural(noun) : noun) : headOf(noun)}${p.and} kaldırır${p.perSpirit}`,
    );
  },
  interruptsTheTargetSSpellIfThey: () => "Hedefin büyüsünü kesintiye uğratır (eğer büyü yapıyorsa)",
  interruptsTheTargetSSpellOrChant: () =>
    "Hedefin büyüsünü ya da ilahisini kesintiye uğratır (eğer yapıyorsa)",
  skillInterruptsTheTargetSSkillIf: (p) =>
    p.only === "skill"
      ? "Hedefin becerisini kesintiye uğratır (eğer kullanıyorsa)"
      : "Hedefin eylemini kesintiye uğratır: bir beceri ya da saldırı",
  youAreKnockedDownFor: (p) => `${seconds(p.durationSeconds)} boyunca yere serilirsin`,
  knocksDownFor: (p) => `${seconds(p.durationSeconds)} boyunca yere serer`,
  shadowStepsToTheTarget: () => "Hedefe Gölge Adımı atar",
  youAndTheTargetShadowStepTo: () => "Sen ve hedef, Gölge Adımı ile birbirinizin yerine geçersiniz",
  corpseTeleportsYouToThatCorpseShadow: (p) =>
    p.to === "corpse"
      ? "Seni o cesede ışınlar"
      : "Hedefinden doğrudan uzaktaki yakın bir noktaya Gölge Adımı atarsın",
  health6: (p) => `%${p.percent} Can`,
  upToYourCurrentHealthYourHealth: (p) =>
    p.casterLosesFractionOfCurrent === 0
      ? "en fazla mevcut Canın kadar"
      : `Canının ${shareAcc(p.casterLosesFractionOfCurrent)} kaybettikten sonra kalan Canın`,
  perPartyMemberWithin: (p) => ` (${areaOr(p.radius, p.radius2)} her grup üyesi için)`,
  casterAndTeleportsTheTargetToYou: (p) => (p.at === "caster" ? " ve hedefi yanına ışınlar" : ""),
  returnsTheTargetToLifeWithAnd: (p) =>
    `Hedefi hayata döndürür: ${p.healthText} ve %${p.energy} Enerji${p.per}${p.teleport}`,
  returnsEveryDeadAlliedPetToLife: (p) =>
    capitalize(`${p.where} tüm ölü müttefik yoldaşları %${p.health} Canla hayata döndürür`),
  youLoseAllYourRemainingEnergy: () => "Kalan tüm Enerjini kaybedersin",
  youGainFor: (p) =>
    `${seconds(p.durationSeconds)} boyunca ${p.statusName} etkisi kazanırsın (${p.status})`,
  yourPetGainsFor: (p) =>
    `Yoldaşın ${p.duration} boyunca ${p.statusName} etkisi kazanır (${p.status})`,
  yourPetMovesToYourTargetAnd: () => "Yoldaşın hedefine gider ve ona saldırır",
  teleportsTargetToYou: () => "Hedefi yanına ışınlar",
  destroysTargetAlliedSpirit: () => "Hedef müttefik ruhu yok eder",
  destroysTargetMinion: () => "Hedef uşağı yok eder",
  nearestSpiritLosesHealthTargetAllyIs: (p) =>
    `En yakın ruh ${p.magnitude} Can kaybeder; ` +
    `hedef müttefik puan başına ${p.healPerPoint} iyileşir`,
  nearestSpiritLosesAllEnergyYouGain: (p) =>
    `En yakın ruh tüm Enerjisini kaybeder; bunun ${num(pct(p.magnitude), "possAcc")} kazanırsın`,
  itsOwnerGainsHealthEqualToThe: () => "Sahibi, verdiği hasar kadar Can kazanır",
  destroysEveryAlliedSpiritWithin: (p) =>
    capitalize(`${areaOr(p.radius, p.radius2)} tüm müttefik ruhları yok eder`),
  thisSkillRecharges: () => "Bu beceri dolar",
  secondsFaster: () => " saniye daha hızlı",
  thisSkillRechargesInstantly: () => "Bu beceri anında dolar",
  thisSkillRechargesFaster: (p) => `Bu beceri ${pct(p.fraction)} daha hızlı dolar`,
  usedSkillThatSkillRechargesInstantlyThis: (p) =>
    p.of === "used-skill" ? "O beceri anında dolar" : "Bu beceri anında dolar",
  loseAllAdrenaline: () => "Tüm Adrenalin kaybedilir",
  rechargesAllYourOtherSkills: () => "Diğer tüm becerilerini doldurur",
  rechargesAllYourStances: () => "Tüm duruşlarını doldurur",
  rechargesAllYourOtherSkills2: (p) => `Diğer tüm ${spaced(p.which)} becerilerini doldurur`,
  rechargesAllYour: (p) => `Tüm ${accPlural(p.rechargedKind)} doldurur`,
  allOfYourSpiritsDie: () => "Tüm ruhların ölür",
  summonsPlusOnePerCorpseExploited: (p) =>
    `Çağırır: ${p.text}` +
    (p.perExploitedCorpse === true ? ", artı kullanılan her ceset için bir tane" : ""),
  setsATrap: () => "Bir tuzak kurar",
  pulseTargetCreatesASymbolMarksThe: (p) =>
    p.kind === "pulse"
      ? p.anchor === "target"
        ? "Bir sembol oluşturur"
        : "Zemini işaretler"
      : p.anchor === "corpse"
        ? "Bir kuyu oluşturur"
        : "Bir koruma alanı oluşturur",
  forSeconds: (p) => capitalize(`${p.where} ${p.magnitude} saniye boyunca ${lowerFirst(p.what)}`),
  seconds3: (p) => `${p.magnitude} saniye`,
  forEachSignetYouHaveEquipped: (p) =>
    p.perOwnSignet === true ? " (donattığın her mühür için)" : "",
  allOfTheTargetSSkillsAre: (p) => `Hedefin tüm becerileri ${p.time} boyunca devre dışı kalır`,
  theTargetSEliteSkillIsDisabled: (p) => `Hedefin elit becerisi ${p.time} boyunca devre dışı kalır`,
  oneOfTheTargetSSpellsAt: (p) =>
    `Hedefin büyülerinden rastgele biri ${p.time} boyunca devre dışı kalır`,
  allOfTheTargetSAttackSkills: (p) =>
    `Hedefin tüm saldırı becerileri ${p.time} boyunca devre dışı kalır`,
  theInterruptedSkillIsDisabledFor: (p) =>
    `Kesintiye uğrayan beceri ${p.time} boyunca devre dışı kalır${p.perSignet}`,
  centreInterruptedHoldingThatSkillHaveIt: (p) =>
    p.which === "centre-interrupted"
      ? `o beceriye sahip olanlarda ${p.time} boyunca devre dışı kalır`
      : `O beceri ve aynı niteliğin tüm becerileri ${p.time} boyunca devre dışı kalır`,
  thisSkillBecomesTheOneYouRemoved: (p) =>
    `Bu beceri ${p.seconds} saniye boyunca kaldırdığın beceriye dönüşür`,
  thisSkillBecomesThatRandomSpellSpell: (p) =>
    `Bu beceri aynı süre boyunca o ${p.which === "random-spell" ? "büyüye" : "beceriye"} dönüşür`,
  thisSkillBecomesItsTargetSNon: (p) =>
    `Bu beceri ${p.magnitude} saniye boyunca hedefinin biçim olmayan elit becerisine dönüşür`,
  takeControlOfTargetEnemySpirit: () => "Hedef düşman ruhun kontrolünü ele geçirirsin",
  becomeYourMinionsWhileYouBear: (p) => `Sende ${p.name} olduğu sürece uşakların olurlar`,
  targetMinionWithAMasterBecomesMasterless: (p) =>
    `Sahibi olan hedef uşak sahipsiz kalır; sahipsiz olan senin olur ve ${p.magnitude} Can iyileşir`,
  leadCountsAsALeadAttackCounts: (p) =>
    p.role === "lead" ? "Öncü saldırı sayılır" : "Yan el saldırısı sayılır",
  targetSuffersOvercast: (p) => `Hedef ${p.magnitude} Aşırı Yük alır`,
  thisSkillThisSkillThatSkill: (p) => (p.of === "this-skill" ? "Bu beceri" : "O beceri"),
  forEachRemoved2: (p) =>
    p.perRemoved === undefined
      ? ""
      : ` (kaldırılan her ${categoryNoun(p.value, p.perRemoved)} için)`,
  takesSecondsLongerToRecharge: (p) => `${p.which}nin dolumu ${p.magnitude} saniye uzar${p.each}`,
  that: (p) => ` (${p.onlyIf})`,
  ifItStrikesAFoe: (p) => `Eğer bir düşmana isabet ederse${p.whom}: ${lowerFirst(p.text)}`,
  from: (p) => capitalize(`${ablativeOf(p.from)} ${lowerFirst(p.text)}`),
  takeDamageForEachPointOfEnergy: (p) =>
    `${p.perEnergyLost === undefined ? "" : "kaybedilen her Enerji puanı için "}${damage(p.amount, p.type)} alır`,
  areInterruptedAreInterruptedIfCasting: (p) =>
    p.only === undefined ? "kesintiye uğrar" : "büyü yapıyorlarsa kesintiye uğrar",
  areKnockedDownForS: (p) => `${p.durationSeconds} sn boyunca yere serilir`,
  foesFoeCreaturesGain: (p) =>
    p.hits === "foes" || p.hits === "foe-creatures"
      ? p.suffered
      : `${p.sufferedWhat} etkisi kazanır`,
  gainHealthEqualToThisSpellS2: () => "bu büyünün İlahi Lütuf bonusu kadar Can kazanır",
  gain3: (p) => `${gainWording(p.text)} kazanır`,
  gainHealth: (p) => `${p.amount} Can kazanır`,
  loseHealth: (p) => `${p.amount} Can kaybeder`,
  youFromEach: (p) => `her birinden ${toYou(lowerFirst(p.text))}`,
  transferAllTheirConditionsToYou: () => "tüm rahatsızlıklarını sana aktarır",
  resurrect: (p) => (p.kind === "resurrect" ? returnedWording(p.text) : lowerFirst(p.text)),
  and5: (p) => (p.length === 0 ? (p.last ?? "") : `${p.parts} ve ${p.last2}`),
  perAlliedMinionsOwnMinionsMinionOne: (p) =>
    `; ${p.hits === "allied-minions" || p.hits === "own-minions" ? "uşak" : "kişi"} başına ${lowerFirst(p.text)}`,
  per: (p) => ` (${categoryIds(p.perCountNoun)} başına)`,
  damage3: (p) => `${damage(p.amount, p.type)}${p.each}`,
  healHealsEnergy: (p) =>
    p.kind === "heal" ? `${p.amount} iyileştirir${p.each}` : `+${p.amount} Enerji${p.each}`,
  drainsEnergy: (p) => `${p.magnitude} Enerji emer`,
  stealsEnergy: (p) => `${p.magnitude} Enerji çalar`,
  stealsHealth: (p) => `${p.magnitude} Can çalar`,
  resurrectsEnergy: (p) => `diriltir, %${p.energy} Enerji`,
  resurrectsHealth: (p) => `diriltir, %${p.health} Can`,
  resurrectsPetsHealth: (p) => `yoldaşları diriltir, %${p.health} Can`,
  healsOfYourHealth: (p) =>
    `Canının ${share(p.fractionOfCurrent)} üzerinden ${pct(p.percent)} iyileştirir`,
  balancesHealthWithTargetFoe: () => "Canını hedef düşmanla dengeler",
  allUpTo: (p) => (p.current === p.Infinity ? "tüm" : `en fazla ${p.moving}`),
  andFoesWithinOfIt: (p) =>
    ` ve ${AREA_AROUND_TARGET.get(p.copyToFoesWithin) ?? `onun ${p.copyToFoesWithin2} mesafe içindeki`} düşmanlar`,
  withOfTheirRemainingDurations: (p) =>
    ` (kalan sürelerinin ${pct(p.durationMultiplier)} kadarıyla)`,
  movesConditionsFromFoesWithinOfIt: (p) =>
    capitalize(
      `${AREA_AROUND_TARGET.get(p.foesWithin) ?? `onun ${p.foesWithin2} mesafe içindeki`} düşmanlardan ${p.count === "tüm" ? "tüm rahatsızlıkları" : `${p.count} rahatsızlığı`}${p.lasting} hedefe taşır`,
    ),
  casterMovesOfYourConditionsToThe: (p) =>
    p.from === "caster"
      ? `${p.count === "tüm" ? "Tüm rahatsızlıklarını" : `Rahatsızlıklarından ${p.count} tanesini`}${p.lasting} hedefe taşır${p.copies}`
      : `${p.count === "tüm" ? "Hedefin tüm rahatsızlıklarını" : `Hedefin rahatsızlıklarından ${p.count} tanesini`}${p.lasting} sana taşır`,
  youAreHealedForForEach: (p) => `${p.moves}; her biri için ${p.magnitude} iyileşirsin`,
  areDisabledForSeconds: (p) => `${p.seconds} saniye boyunca devre dışı kalır`,
  allOfYourSkills: (p) => `Tüm becerilerin ${p.time}`,
  allOfYourOtherSkills: (p) => `Diğer tüm becerilerin ${p.time}`,
  allOfYourOtherNonAttackSkills: (p) => `Saldırı olmayan diğer tüm becerilerin ${p.time}`,
  allOfYourOtherAttackSkillsYour: (p) =>
    p.exceptWeapon === undefined
      ? `Diğer tüm saldırı becerilerin ${p.time}`
      : `${capitalize(WEAPON_WORD[p.exceptWeapon])} dışındaki saldırı becerilerin ${p.time}`,
  allOfYourNonAttackSkills: (p) => `Saldırı olmayan tüm becerilerin ${p.time}`,
  s4: (p) => plural(typeName(p.type)),
  yourAnd: (p) => capitalize(`${yours(p.types)} ${p.time}`),
  allOfYourSpells: (p) => `Tüm büyülerin ${p.time}`,
  allOfYourOther: (p) => `${p.others ? "Diğer tüm" : "Tüm"} ${p.name} ${p.time}`,
  exceptAnd: (p) => (p.length === 0 ? "" : ` (${p.except} hariç)`),
  allOfYourNonSkills: (p) => `${p.name} olmayan tüm becerilerin${p.exceptText} ${p.time}`,
  yourWholeParty: () => "Tüm grubun",
  composedAffectsWhere2: (p) => capitalize(`${p.where} ${lowerAll(AREA_WHO[p.affects])}`),
  radius: (p) => `${p.radius} yarıçap`,
  andAroundYou: (p) =>
    `${TARGET_TEXT[p.target]} ve ${aroundOf(p.where, "sen")} ${lowerAll(AREA_WHO[p.affects])}`,
  range: (p) => `${p.range} menzil`,
  upTo4: (p) => `en fazla ${p.maxTargets} ${singular(p.who)}`,
  withinOfIt: (p) => AREA_AROUND_TARGET.get(p.radius) ?? `onun ${p.radius2} mesafe içindeki`,
  and6: (p) => `${TARGET_TEXT[p.target]} ve ${p.where} ${p.count}`,
  rangeRadius: (p) => `${p.range} menzil, ${p.radius} yarıçap`,
  free: () => "Ücretsiz",
  adrenaline: (p) => `${p.amount} Adrenalin`,
  composedAmount: (p) => ` (${p.amount})`,
  energy8: (p) => `${p.cost} Enerji${p.base}${p.overcast}`,
  overcast: (p) => `, ${p.overcast} Aşırı Yük`,
  instant: () => "Anında",
  composedActivationBase: (p) => (p.activation === p.base ? p.base : `${p.activation} (${p.base})`),
  dealsNoDamage: () => "Hasar vermez",
  dealsOnlyDamageDamage: (p) =>
    p.weaponless
      ? `Yalnızca ${damageOf(p.bonus, p.damageType)} verir`
      : `+${damageOf(p.bonus, p.damageType)}`,
  damage4: (p) => `${p.condition}: +${p.more} hasar`,
  damageOnThem: (p) => `+${p.amount} hasar ${p.perCount}`,
  cannotBeBlocked2: () => "Bloklanamaz",
  cannotBeBlocked3: (p) => `${p.condition}: bloklanamaz`,
  chanceToMissWithOrLess: (p) =>
    `${p.name} ${p.rank} ya da daha azken ${pct(p.chance)} ıskalama şansı`,
  resultsInACriticalHit: () => "Kritik vuruşla sonuçlanır",
  resultsInACriticalHit2: (p) => `${p.condition}: kritik vuruşla sonuçlanır`,
  hitsUpToAdjacentFoesToo: (p) => `En fazla ${p.cleaveTargets} bitişik düşmana da isabet eder`,
  hitsEveryAdjacentFoe: (p) => `${p.condition}: her bitişik düşmana isabet eder`,
  armorPenetration2: (p) => `${pct(p.armorPenetration)} zırh delme`,
  ifBlocked: (p) => `Bloklanırsa: ${lowerFirst(p.text)}`,
  onACriticalHit: (p) => `Kritik vuruşta: ${lowerFirst(p.text)}`,
  ifItFailsToHit: (p) => `Iskalarsa: ${lowerFirst(p.text)}`,
  asItIsUsed: (p) => `Kullanılırken: ${lowerFirst(p.text)}`,
  allYourPreparationsAreRemoved: () => "Tüm hazırlıkların kaldırılır",
  fliesAsFast: (p) => `×${p.multiplier} hızla uçar`,
  fliesAsFast2: (p) => `${p.condition}: ×${p.multiplier} hızla uçar`,
  only: (p) => `; ${lowerAll(p.condition)}, yalnızca 1`,
  eachDealingLessDamage: (p) => `, her biri ${pct(p.value)} daha az hasar verir`,
  strikesTwice: () => "İki kez vurur",
  strikesTimes: (p) => `${p.count} kez vurur`,
  shootsArrowsAtOnce: (p) => `Aynı anda ${p.count} ok atar${p.weaker}${p.fewer}`,
  whileActivating: (p) => `Etkinleşirken: ${p.status}`,
  easilyInterrupted: () => "Kolay kesintiye uğrar",
  failureChanceWithOrLess: (p) =>
    `${p.name} ${p.rank} ya da daha azken ${pct(p.chance)} başarısızlık şansı`,
  activatesFasterSlower: (p) =>
    `${p.condition}: ${pct(p.value)} daha ${p.multiplier < 1 ? "hızlı" : "yavaş"} etkinleşir`,
  healthGainFromDivineFavorIsDoubled: () => "İlahi Lütuf'tan gelen Can kazancı iki katına çıkar",
  projectilesEachCanBeDodged: (p) => `${p.shots} mermi: her biri savuşturulabilir`,
  aProjectileAtEachFoeEachCan: (p) =>
    p.spread === true
      ? "Her düşmana bir mermi: her biri savuşturulabilir"
      : "Mermi: savuşturulabilir",
  halfTheNormalRange: () => "Normal menzilin yarısı",
  orSacrificesHealthIfNoneIsNear: (p) =>
    `, yakında yoksa ${pct(p.elseSacrificePercent)} Can feda eder`,
  targetExploitsTheCorpseNearestYourTarget: (p) =>
    (p.near === "target"
      ? "Hedefine en yakın cesedi kullanır"
      : p.all === true
        ? capitalize(`${areaOr(p.radius, p.radius2)} her taze cesedi kullanır`)
        : p.pick === "random"
          ? "Rastgele bir cesedi kullanır"
          : "En yakın cesedi kullanır") + p.value,
  whileOnYourBarAHealthFights: (p) =>
    `Çubuğundayken bir ${p.name} (${p.companionHealth} Can) yanında savaşır`,
  disabledForAfterUse: (p) =>
    `Kullanımdan sonra ${seconds(p.disabledAfterUseSeconds)} boyunca devre dışı kalır`,
  takeAllConditionsFromYourAlliesWith: () =>
    "Müttefiklerinin tüm rahatsızlıklarını, her birinin kalan süresiyle üzerine alırsın",
  hitOrMiss: (p) => `${p.text}, isabet etsin ya da etmesin`,
  eliteFlash: (p) => `${p.elite ? "Elit " : ""}${p.flash ? "Anlık " : ""}${TYPE_TEXT[p.type]}`,
  moraleBoost: (p) =>
    p.rechargesOnMoraleBoost === true ? "Moral Artışı" : seconds(p.rechargeSeconds),
  hexHexesS2: (p) => plural(p.kind),
} satisfies DescribeWords as DescribeWords;
