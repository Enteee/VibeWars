import { EN_WORDS, type DescribeWords } from "@vibewars/game-core";

type Words = DescribeWords;
type Category = Parameters<Words["categoryNoun"]>[1];
type Weapon = Parameters<Words["whileWielding"]>[0]["weapon"];
type DamageKind = Parameters<Words["typeWord"]>[0];
type ChainKind = keyof Words["chainRoleText"];
type SkillKind = keyof Words["typeText"];

/** Zero-width non-joiner: "می‌کند", "نفرین‌ها". */
const Z = "‌";

/**
 * Marks this file sets while a sentence is built and takes out before it
 * is said: a slot an amount fills, a run of skill modifiers whose noun
 * comes last in English but first in Persian.
 */
const SLOT = "\u0016";
const WHOSE_END = "\u0013";
const KIND_OPEN = "\u0014";
const KIND_CLOSE = "\u0015";
const MODIFIER = "\u0011";
const SKILL_MARK = "\u0012";
/** What a struck side takes, its verb put after the amount and the when moved first. */
const TAKES_ONE = "\u0017";
const TAKES_MANY = "\u0018";

/** Persian has no case; a Latin name at the start keeps its own. */
function capitalize(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

function lowerFirst(text: string): string {
  return text;
}

function seconds(value: number): string {
  // Whole seconds read better than "2.0 ثانیه"; fractions keep one decimal.
  return Number.isInteger(value) ? `${String(value)} ثانیه` : `${value.toFixed(1)} ثانیه`;
}

/** A noun with its ezafe written where Persian writes it: "حملهٔ", "نفرین‌های". */
function ez(word: string): string {
  if (/[^اوآ]ه$/.test(word)) {
    return `${word}ٔ`;
  }
  if (/[اوآ]$/.test(word)) {
    return `${word}ی`;
  }
  return word;
}

/** "یک افسون". */
function an(noun: string): string {
  return `یک ${noun}`;
}

const BROKEN_PLURAL: Readonly<Record<string, string>> = {
  روح: "ارواح",
  دشمن: "دشمنان",
  متحد: "متحدان",
  جسد: "اجساد",
  موجود: "موجودات",
};

/** A noun's plural, on its head: "طلسم سلاح" -> "طلسم‌های سلاح". */
function plural(noun: string): string {
  const [head = "", ...rest] = noun.trim().split(" ");
  const bare = head.replace(/ٔ$/, "");
  if (bare.endsWith("ها") || Object.values(BROKEN_PLURAL).includes(bare)) {
    return noun;
  }
  const many = BROKEN_PLURAL[bare] ?? `${bare}${Z}ها`;
  return rest.length === 0 ? many : `${ez(many)} ${rest.join(" ")}`;
}

/** "هر X": Persian's "each" takes its noun as it is. */
function eachOf(phrase: string): string {
  return `هر ${phrase}`;
}

const CATEGORY: Record<Category, { readonly one: string; readonly many: string }> = {
  condition: { one: "عارضه", many: `عارضه${Z}ها` },
  hex: { one: "نفرین", many: `نفرین${Z}ها` },
  enchantment: { one: "افسون", many: `افسون${Z}ها` },
  stance: { one: "موضع", many: `موضع${Z}ها` },
  preparation: { one: `آماده${Z}سازی`, many: `آماده${Z}سازی${Z}ها` },
  glyph: { one: "نگاره", many: `نگاره${Z}ها` },
  shout: { one: "فریاد", many: "فریادها" },
  chant: { one: "سرود", many: "سرودها" },
  echo: { one: "پژواک", many: `پژواک${Z}ها` },
  "weapon-spell": { one: "طلسم سلاح", many: `طلسم${Z}های سلاح` },
  item: { one: "آیتم", many: `آیتم${Z}ها` },
  form: { one: "کالبد", many: "کالبدها" },
  "skill-effect": { one: "اثر مهارت", many: "اثرهای مهارت" },
  environment: { one: "اثر محیطی", many: "اثرهای محیطی" },
};

/** Category ids that reach a sentence raw, joined with this file's own "یا". */
function categoryIds(text: string): string {
  return text.replace(
    /\b(skill-effect|weapon-spell|condition|hex|enchantment|stance|preparation|glyph|shout|chant|echo|item|form|environment)\b/g,
    (id) => CATEGORY[id as Category].one,
  );
}

/** After a number Persian keeps the noun singular; "all" takes the plural. */
function categoryNoun(count: number | "all", category: Category): string {
  return count === "all" ? CATEGORY[category].many : CATEGORY[category].one;
}

function aCategory(category: Category): string {
  return an(CATEGORY[category].one);
}

const SKILL_NOUN: Readonly<Record<string, string>> = {
  attack: "حمله",
  spell: "طلسم",
  enchantment: "افسون",
  hex: "نفرین",
  signet: "مهر",
  shout: "فریاد",
  stance: "موضع",
  preparation: `آماده${Z}سازی`,
  glyph: "نگاره",
  chant: "سرود",
  echo: "پژواک",
  "weapon-spell": "طلسم سلاح",
  "nature-ritual": "آیین طبیعت",
  "binding-ritual": "آیین بند",
  ward: "حصار",
  well: "چاه",
  "item-spell": "طلسم آیتم",
  trap: "تله",
  "pet-attack": "حملهٔ همدم",
  form: "کالبد",
  skill: "مهارت",
  elite: "مهارت نخبه",
  spirit: "روح",
  minion: "نوکر",
};

/** A skill type id as its Persian noun; anything else passes, its hyphens spaced. */
function spaced(word: string): string {
  return SKILL_NOUN[word] ?? word.replaceAll("-", " ");
}

const DAMAGE_WORD: Record<DamageKind, string> = {
  slashing: "برشی",
  piercing: "نفوذی",
  blunt: "کوبشی",
  fire: "آتش",
  cold: "سرما",
  lightning: "صاعقه",
  earth: "زمین",
  chaos: "آشوب",
  dark: "تاریکی",
  holy: "مقدس",
  shadow: "سایه",
  typeless: "",
};

function typeWord(type: DamageKind): string {
  return type === "typeless" ? "" : ` ${DAMAGE_WORD[type]}`;
}

/** A damage word said by `typeWord` put to its noun: "آسیب آتش", "آسیب". */
function damageOf(word: string): string {
  const kind = word.trim();
  return kind === "" ? "آسیب" : `آسیب ${kind}`;
}

function damageNoun(type: DamageKind): string {
  return damageOf(DAMAGE_WORD[type]);
}

/** Damage named by id, the two broad kinds included. */
function damageNamed(type: DamageKind | "elemental" | "physical"): string {
  return type === "physical"
    ? "آسیب فیزیکی"
    : type === "elemental"
      ? "آسیب عنصری"
      : damageNoun(type);
}

/** A weapon of a damage type: "یک سلاح آتش". */
function weaponOf(type: string): string {
  const word = type in DAMAGE_WORD ? DAMAGE_WORD[type as DamageKind] : type;
  return `یک سلاح ${word}`;
}

const NEEDED_WEAPON: Record<Weapon, string> = {
  axe: "یک تبر",
  sword: "یک شمشیر",
  hammer: "یک چکش",
  daggers: `خنجرها`,
  scythe: "یک داس",
  spear: "یک نیزه",
  bow: "یک کمان",
  melee: "یک سلاح تن‌به‌تن",
};

const WEAPON_WORD: Record<Weapon, string> = {
  axe: "تبر",
  sword: "شمشیر",
  hammer: "چکش",
  daggers: "خنجر",
  scythe: "داس",
  spear: "نیزه",
  bow: "کمان",
  melee: "تن‌به‌تن",
};

function wielding(weapon: Weapon | undefined): string {
  return weapon === undefined ? "" : ` با ${NEEDED_WEAPON[weapon]} در دست`;
}

function weaponAttacks(weapon: Weapon | undefined): string {
  return weapon === undefined ? `حمله${Z}ها` : `حمله${Z}های ${WEAPON_WORD[weapon]}`;
}

function attackSkills(weapon: Weapon | undefined): string {
  return weapon === undefined ? `مهارت${Z}های حمله` : `مهارت${Z}های حملهٔ ${WEAPON_WORD[weapon]}`;
}

const CHAIN_WORD: Record<ChainKind, string> = {
  lead: "آغازین",
  "off-hand": "دست چپ",
  dual: "دوگانه",
};

const CHAIN_ARTICLED: Record<ChainKind, string> = {
  lead: "یک حملهٔ آغازین",
  "off-hand": "یک حملهٔ دست چپ",
  dual: "یک حملهٔ دوگانه",
};

const TYPE_TEXT: Words["typeText"] = {
  attack: "حمله.",
  spell: "طلسم.",
  enchantment: "طلسم افسون.",
  hex: "طلسم نفرین.",
  signet: "مهر.",
  shout: "فریاد.",
  stance: "موضع.",
  preparation: `آماده${Z}سازی.`,
  glyph: "نگاره.",
  chant: "سرود.",
  echo: "پژواک.",
  "weapon-spell": "طلسم سلاح.",
  "nature-ritual": "آیین طبیعت.",
  "binding-ritual": "آیین بند.",
  ward: "طلسم حصار.",
  well: "طلسم چاه.",
  "item-spell": "طلسم آیتم.",
  trap: "تله.",
  "pet-attack": "حملهٔ همدم.",
  form: "کالبد.",
  skill: "مهارت.",
};

/** A skill type as a noun mid-line: "طلسم افسون". */
function typeName(type: SkillKind): string {
  return TYPE_TEXT[type].replace(/\.$/, "");
}

const TYPE_NAMES: readonly string[] = Object.values(TYPE_TEXT)
  .map((text) => text.replace(/\.$/, ""))
  .sort((a, b) => b.length - a.length);

/** An attribute scope in Persian: "اصلی", "عنصری", or a name. */
function scopeWord(scope: string): string {
  return scope === "primary" ? "اصلی" : scope === "elemental" ? "عنصری" : scope;
}

/**
 * A skill said from words in English order, "[غیرX] [نخبه] [Mesmer]
 * [طلسم] مهارت", as Persian says it: the noun first, then who owns it,
 * then what kind: "طلسم Mesmer", "مهارت Mesmer غیرنفرین".
 */
function skillPhrase(words: string): string {
  const modifiers: string[] = [];
  let rest = words.replace(new RegExp(`${MODIFIER}(\\S+)`, "g"), (_, word: string) => {
    modifiers.push(word);
    return "";
  });
  const hadSkill = rest.includes(SKILL_MARK);
  rest = rest.replaceAll(`${SKILL_MARK}مهارت`, "").replaceAll(SKILL_MARK, "");
  rest = rest
    .replace(/\bprimary\b/g, "اصلی")
    .replace(/\belemental\b/g, "عنصری")
    .trim()
    .replace(/\s+/g, " ");
  let noun = hadSkill ? "مهارت" : "";
  for (const name of TYPE_NAMES) {
    if (rest === name || rest.endsWith(` ${name}`)) {
      noun = name;
      rest = rest.slice(0, rest.length - name.length).trim();
      break;
    }
  }
  if (noun === "") {
    noun = "طلسم";
  }
  const after = [rest, ...modifiers].filter((word) => word !== "").join(" ");
  return after === "" ? noun : `${ez(noun)} ${after}`;
}

/** The verb forms this file ends its clauses with, the person they say. */
const VERB_END = "(?=$|[\\s،:؛,.)])";

/** A 3rd-person singular clause in another person: "ی" for "you", "ند" for "they". */
function conjugate(phrase: string, ending: "ی" | "ند"): string {
  const be = ending === "ی" ? "هستی" : "هستند";
  const notBe = ending === "ی" ? "نیستی" : "نیستند";
  return phrase
    .replace(new RegExp(`(^|\\s)(ن?می${Z}\\S*?)د${VERB_END}`, "g"), `$1$2${ending}`)
    .replace(new RegExp(`(^|\\s)(ن?)دارد${VERB_END}`, "g"), `$1$2دار${ending}`)
    .replace(new RegExp(`(^|\\s)(ن?)باشد${VERB_END}`, "g"), `$1$2باش${ending}`)
    .replace(new RegExp(`(^|\\s)(است|هست)${VERB_END}`, "g"), `$1${be}`)
    .replace(new RegExp(`(^|\\s)نیست${VERB_END}`, "g"), `$1${notBe}`);
}

/** A 3rd-person phrase said to its holder: "طلسمی اجرا می‌کند" -> "طلسمی اجرا می‌کنی". */
function secondPerson(phrase: string): string {
  return conjugate(phrase, "ی")
    .replace(new RegExp(`${Z}اش${VERB_END}`, "g"), `${Z}ات`)
    .replace(/(^|\s)او(?=$|\s)/g, "$1تو")
    .replace(/خودش/g, "خودت");
}

/** The verbs of a condition, by the token: what `negatedText` can turn round. */
const VERB_TOKEN = new RegExp(`^(ن?می${Z}\\S+|ن?دار[دی]|است|هستی?|نیستی?|ن?باش[دی])$`);

function negatedVerb(verb: string): string {
  if (verb === "است" || verb === "هست") {
    return "نیست";
  }
  if (verb === "نیست") {
    return "است";
  }
  if (verb === "هستی" || verb === "نیستی") {
    return verb === "هستی" ? "نیستی" : "هستی";
  }
  if (verb.startsWith("ن")) {
    return verb.slice(1);
  }
  return `ن${verb}`;
}

/**
 * An `if`'s line said the other way round: "اگر هدف افسون دارد" becomes
 * "اگر هدف افسون ندارد"; Persian says "not" on its one verb. With more
 * than one verb, "مگر اینکه" leads the line as it is.
 */
function negatedText(text: string): string {
  const body = text.replace(/^اگر /, "");
  const tokens = body.split(" ");
  const verbs = tokens.flatMap((token, index) => (VERB_TOKEN.test(token) ? [index] : []));
  const [only] = verbs;
  if (verbs.length !== 1 || only === undefined || !text.startsWith("اگر ")) {
    return `مگر اینکه ${body}`;
  }
  const verb = tokens[only] ?? "";
  const turned = negatedVerb(verb);
  const said = tokens.map((token, index) => (index === only ? turned : token)).join(" ");
  // "هیچ روحی ... نیست" turned round has no "هیچ".
  return `اگر ${turned.startsWith("ن") ? said : said.replace(/(^|\s)هیچ\s/g, "$1")}`;
}

/** A condition on "هدف" said to its holder, the line after its colon left alone. */
function yourCondition(text: string): string {
  const match = /^اگر هدف (.*)$/s.exec(text);
  if (match === null) {
    return text;
  }
  const said = match[1] ?? "";
  const colon = said.indexOf(": ");
  return colon < 0
    ? `اگر ${secondPerson(said)}`
    : `اگر ${secondPerson(said.slice(0, colon))}${said.slice(colon)}`;
}

/** A share as GW1 words it: "نیمی", or "25%". */
function share(fraction: number): string {
  return fraction === 0.5 ? "نیمی" : `${String(Math.round(fraction * 100))}%`;
}

function damageTaken(multiplier: number): string {
  if (multiplier === 2) {
    return "دو برابر";
  }
  if (multiplier === 0.5) {
    return "نصف";
  }
  return `${String(Math.round(multiplier * 100))}%`;
}

const TRIGGER_WHEN: Words["triggerWhen"] = {
  "bearer-casts-spell": `طلسمی اجرا می${Z}کند`,
  "bearer-attacks": `حمله می${Z}کند`,
  "bearer-attack-begins": `حمله می${Z}کند`,
  "bearer-uses-skill": `مهارتی به کار می${Z}برد`,
  "bearer-applies-hex": `نفرینی می${Z}گذارد`,
  "bearer-hits": `با حمله${Z}ای ضربه می${Z}زند`,
  "bearer-fails-to-hit": `خطا می${Z}زند`,
  "bearer-takes-physical-damage": `آسیب فیزیکی می${Z}بیند`,
  "bearer-takes-elemental-damage": `آسیب عنصری می${Z}بیند`,
  "bearer-takes-damage": `آسیب می${Z}بیند`,
  "bearer-takes-damage-from-foe": `از دشمنی آسیب یا سرقت سلامتی دریافت می${Z}کند`,
  "bearer-health-drops-below": `بر اثر آسیب به زیر آستانهٔ سلامتی می${Z}رسد`,
  "bearer-fatal-damage-negated": `از آسیبی مرگبار جان به در می${Z}برد`,
  "bearer-hit-by-attack": `مورد حملهٔ دشمنی قرار می${Z}گیرد`,
  "bearer-targeted-by-foe": `هدف طلسم یا حملهٔ دشمنی قرار می${Z}گیرد`,
  "bearer-healed-by-skill": `با مهارتی درمان می${Z}شود`,
  "bearer-blocks-melee": `یک حملهٔ تن‌به‌تن را دفع می${Z}کند`,
  "bearer-blocks-projectile": `یک حملهٔ پرتابی را دفع می${Z}کند`,
  "bearer-blocks": `ضربه${Z}ای را دفع می${Z}کند`,
  "bearer-interrupted": `قطع می${Z}شود`,
  "bearer-knocked-down": `زمین می${Z}خورد`,
  "bearer-sacrifices-health": `سلامتی قربانی می${Z}کند`,
  "bearer-knockdown-prevented": `از زمین خوردن در امان می${Z}ماند`,
  "bearer-gains-hex-or-enchantment": `نفرین یا افسونی می${Z}گیرد`,
  "bearer-gains-enchantment": `افسونی می${Z}گیرد`,
  "bearer-loses-enchantment": `افسونی از دست می${Z}دهد`,
  "bearer-loses-condition": `عارضه${Z}ای از دست می${Z}دهد`,
  "bearer-creates-creature": `موجودی می${Z}آفریند`,
  "bearer-gains-condition": `عارضهٔ تازه${Z}ای می${Z}گیرد`,
  "bearer-chant-or-shout-ends": `سرود یا فریادی را روی خود از دست می${Z}دهد`,
  "bearer-energy-empty": "دیگر انرژی ندارد",
  "bearer-energy-drops-empty": `به 0 انرژی می${Z}رسد`,
  "source-targets-bearer": `هدف مهارت تو قرار می${Z}گیرد`,
  "source-bearer-apart": "از تو دور است",
  "bearer-dies": `می${Z}میرد`,
  ends: `تمام می${Z}شود`,
  "ends-early": `زودتر از موعد تمام می${Z}شود`,
  expires: `منقضی می${Z}شود`,
};

/** A radius table in Persian: the radii are the game's, only the words change. */
function inPersian(
  table: ReadonlyMap<number, string>,
  persian: Readonly<Record<string, string>>,
): ReadonlyMap<number, string> {
  return new Map([...table].map(([radius, english]) => [radius, persian[english] ?? english]));
}

const AREA_TEXT = inPersian(EN_WORDS.areaText, {
  adjacent: "مجاور",
  nearby: "در نزدیکی",
  "in the area": "در محدوده",
  "in earshot": "در برد شنوایی",
  "in compass range": "در برد قطب‌نما",
});

const EARSHOT = "در برد شنوایی";

const AREA_AROUND_TARGET = inPersian(EN_WORDS.areaAroundTarget, {
  "adjacent to it": "مجاور هدف",
  "nearby it": "نزدیک هدف",
  "in the area around it": "در محدودهٔ اطراف هدف",
  "in earshot of it": "در برد شنوایی هدف",
});

const AREA_AROUND_CREATED = inPersian(EN_WORDS.areaAroundCreated, {
  "adjacent to that creature": "مجاور آن موجود",
  "near that creature": "نزدیک آن موجود",
  "in earshot of that creature": "در برد شنوایی آن موجود",
});

/** Where round you, said with "تو": "نزدیک تو". */
const AREA_OF_YOU = inPersian(EN_WORDS.areaText, {
  adjacent: "مجاور تو",
  nearby: "نزدیک تو",
  "in the area": "در محدودهٔ اطراف تو",
  "in earshot": "در برد شنوایی تو",
  "in compass range": "در برد قطب‌نمای تو",
});

const AURA_WHO: Words["auraWho"] = {
  all: `موجودات به${Z}جز ارواح`,
  allies: `متحدان به${Z}جز ارواح`,
  foes: `دشمنان به${Z}جز ارواح`,
};

const AREA_WHO: Words["areaWho"] = {
  enemies: "دشمنان",
  allies: "متحدان",
  all: "همه",
};

const SPLASH_SIDE: Words["splashSide"] = {
  foes: "دشمنان",
  "foe-creatures": "موجودات دشمن",
  "foe-minions": "نوکرهای دشمن",
  allies: "متحدان",
  "non-spirit-allies": `متحدان به${Z}جز ارواح`,
  party: "اعضای گروه",
  "own-spirits": "ارواحت",
  "own-minions": "دیگر نوکرهایت",
  "allied-minions": "نوکرهای متحد",
};

const TARGET_TEXT: Words["targetText"] = {
  self: "خودت",
  "single-enemy": "یک دشمن",
  "single-ally": "یک متحد",
  "single-other-ally": "متحدی دیگر",
  "single-any": "هر هدفی",
  "single-dead-ally": "یک متحد مرده",
  "allied-spirit": "یک روح متحد",
  "enemy-spirit": "یک روح دشمن",
  "enemy-minion": "نوکر یک دشمن",
  "own-minion": "یکی از نوکرهایت",
  "allied-minion": "یک نوکر متحد",
  "allied-summoned-creature": "یک موجود احضارشدهٔ متحد",
  "single-ally-not-spirit": "یک متحد، نه روح",
  companion: "همدمت",
  "living-companion": `همدم زنده${Z}ات`,
};

const TARGETS_WORDS: Words["targetsWords"] = {
  ally: "یک متحد",
  "other-ally": "متحدی دیگر",
  foe: "یک دشمن",
};

const YOUR_NEXT_SKILL = `دفعهٔ بعد که مهارتی به کار می${Z}بری`;
const NEXT_SKILL = `دفعهٔ بعد که او مهارتی به کار می${Z}برد`;
const DROPPED = "هنگام رها شدن";

function within(radius: number, radius2: string): string {
  return AREA_TEXT.get(radius) ?? `در شعاع ${radius2}`;
}

/** An area word said round someone: "نزدیک حامل". */
function around(where: string, who: string): string {
  for (const [radius, text] of AREA_TEXT) {
    const near = AREA_OF_YOU.get(radius);
    if (text === where && near !== undefined) {
      return near.replace(/تو$/, who);
    }
  }
  return `${where} اطراف ${who}`;
}

/** "دشمنان مجاور" said round someone: "دشمنان مجاور آن هدف". */
function aroundTail(phrase: string, who: string): string {
  for (const text of AREA_TEXT.values()) {
    if (phrase.endsWith(` ${text}`)) {
      return `${phrase.slice(0, -text.length)}${around(text, who)}`;
    }
  }
  return `${phrase} اطراف ${who}`;
}

function aroundYou(where: string): string {
  return around(where, "تو");
}

function withinOfYou(radius: number, radius2: string): string {
  return AREA_OF_YOU.get(radius) ?? `در شعاع ${radius2} از تو`;
}

/** "دفعهٔ بعد که یک حملهٔ تن‌به‌تن را دفع می‌کنی" answered as "اگر یک حملهٔ تن‌به‌تن باشد". */
function blockAnswer(text: string): string {
  return text.replace(
    new RegExp(`^دفعهٔ بعد که (?:او )?(یک .+) را دفع می${Z}کن(?:ی|د)$`),
    (_, noun: string) => `اگر ${noun} باشد`,
  );
}

/** "دیگر دشمنان"; a side that says "دیگر" already keeps it. */
function others(side: string): string {
  return side.startsWith("دیگر ") ? side : `دیگر ${side}`;
}

const COUNTED: Readonly<Record<string, string>> = {
  enchantment: "افسون",
  hex: "نفرین",
  condition: "عارضه",
};

const counted = (text: string): string =>
  text.replace(/\b(enchantment|hex|condition)\b/g, (word) => COUNTED[word] ?? word);

/** "+30 آتش زره" as "+30 زره در برابر آسیب آتش". */
const kindedArmor = (text: string): string =>
  text.replace(/^(\S+) (\S+) زره$/, (whole, amount: string, kind: string) =>
    kind === "فیزیکی"
      ? `${amount} زره در برابر آسیب فیزیکی`
      : kind === "عنصری"
        ? `${amount} زره در برابر آسیب عنصری`
        : kind in DAMAGE_WORD
          ? `${amount} زره در برابر ${damageNoun(kind as DamageKind)}`
          : whole,
  );

/** A "50 درمان می‌کند" as the bare amount of health: "50 سلامتی". */
function healedAmount(text: string): string {
  const amount = text
    .replace(new RegExp(`^صاحبش را `), "")
    .replace(new RegExp(` درمان می${Z}(?:کند|شود)$`), "")
    .replace(/^به اندازهٔ /, "");
  return amount.includes("سلامتی") ? amount : `${amount} سلامتی`;
}

/** An amount put in the slot a phrase keeps for it, or after it. */
function fill(phrase: string, what: string): string {
  if (phrase.includes(SLOT)) {
    return phrase.replace(SLOT, what);
  }
  return phrase === "" ? what : `${phrase} ${what}`;
}

/**
 * A status line with its own-skill modifiers put in Persian order:
 * "[whose]\u0013 Monk \u0014طلسم‌ها\u0015" -> "طلسم‌های Monk". Any mark
 * left goes.
 */
function settled(text: string): string {
  return text
    .replace(
      new RegExp(
        `${WHOSE_END} ?([^${WHOSE_END}${KIND_OPEN}]*?) ?${KIND_OPEN}([^${KIND_CLOSE}]*)${KIND_CLOSE}`,
        "g",
      ),
      (_, mods: string, kind: string) => {
        const owners = mods.trim();
        return owners === "" ? kind : `${ez(kind)} ${owners}`;
      },
    )
    .replace(
      new RegExp(
        `([${TAKES_ONE}${TAKES_MANY}]) ?(.+?) ((?:هر بار که|دفعهٔ بعد که|وقتی|هنگام|اگر) [^،.]*)`,
        "g",
      ),
      (_, mark: string, dealt: string, when: string) =>
        `${when}، ${dealt} ${mark === TAKES_ONE ? `می${Z}بیند` : `می${Z}بینند`}`,
    )
    .replace(new RegExp(`[${MODIFIER}-${OWNED_KIND}]`, "g"), "")
    .replace(/ {2,}/g, " ")
    .trim();
}

/** A heal or gain verb said for "you": "درمان می‌شوی". */
const YOU_GAIN = `به دست می${Z}آوری`;
const IT_GAINS = `به دست می${Z}آورد`;

/** A count's owner, said before it by the engine, put after it: "افسون‌های هدف". */
const OWNER = "\u0019";

function owned(text: string): string {
  const match = new RegExp(`^${OWNER}(\\S+) (.*)$`).exec(text);
  if (match === null) {
    return text.replaceAll(OWNER, "");
  }
  const [, owner = "", what = ""] = match;
  const words = what.split(" ");
  const last = words.pop() ?? "";
  return [...words, ez(last), owner].join(" ");
}

/** A kind of skill an attribute owns, said before it by the engine, put after it. */
const OWNED_KIND = "\u001a";

function ownedKind(text: string): string {
  const [attribute = "", kind = ""] = text.split(OWNED_KIND);
  return attribute.trim() === "" ? ez(kind) : `${ez(kind)} ${attribute.trim()}`;
}

/** "حمله‌هایت", "شمشیرت": "your" on the end of a noun phrase. */
function yours(phrase: string): string {
  if (/[اوآ]$/.test(phrase)) {
    return `${phrase}یت`;
  }
  return /[هی]$/.test(phrase) ? `${phrase}${Z}ات` : `${phrase}ت`;
}

/** A number of something, the way Persian counts: "3 طلسم". */
function isMany(next: string): boolean {
  // A scaled number arrives marked, its mark first.
  return /^\d/.test(next.trim()) || next.trim().startsWith("\u0001");
}

/** "طلسم بعدی‌ات", "3 طلسم بعدی‌ات". */
function yourNextOf(next: string): string {
  return `${ez(next.trim())} بعدی${Z}ات`;
}

/** A Persian verb, singular or plural by its subject's count. */
function verbFor(next: string, one: string, many: string): string {
  return isMany(next) ? many : one;
}

/** "with a weapon" said first, so the verb stays last. */
function wieldingFirst(weapon: Weapon | undefined): string {
  return weapon === undefined ? "" : `با ${NEEDED_WEAPON[weapon]} در دست، `;
}

const SINGULAR_HEAD: Readonly<Record<string, string>> = {
  دشمنان: "دشمن",
  متحدان: "متحد",
  موجودات: "موجود",
  نوکرهای: "نوکر",
  اعضای: "عضو",
  ارواح: "روح",
};

/** A side counted: "حداکثر 3 دشمن مجاور"; one Persian cannot count says "از". */
function countedSide(count: string, side: string): string {
  const [head = "", ...rest] = side.trim().split(" ");
  const one = SINGULAR_HEAD[head];
  return one === undefined ? `${count} مورد از ${side}` : [`${count} ${one}`, ...rest].join(" ");
}

/** A creature a skill makes that is not named after it: a minion, a pet. */
const CREATURE: Readonly<Record<string, string>> = {
  Wolf: "گرگ",
  "Bone Horror": "وحشت استخوانی",
  "Bone Fiend": "دیو استخوانی",
  "Bone Minion": "نوکر استخوانی",
  "Vampiric Horror": "وحشت خون‌آشام",
  "Flesh Golem": "گولم گوشتی",
  "Shambling Horror": "وحشت لنگان",
  "Jagged Horror": "وحشت دندانه‌دار",
  Fury: "روح خشم",
};

function creature(name: string): string {
  return CREATURE[name] ?? name;
}

export default {
  capitalize,
  lowerAll: lowerFirst,
  spaced,
  typeName,
  typeFirstWord: (type) => spaced(type),
  blockAnswerWording: blockAnswer,
  loseWording: (text, fromSource, bearerIsFoe) => {
    if (!text.startsWith("دشمن هدف ")) {
      return text;
    }
    const rest = text.slice("دشمن هدف ".length);
    return !fromSource && bearerIsFoe ? `او ${rest}` : secondPerson(rest);
  },
  bearerWording: (text, bearerIsCaster) => {
    if (!text.startsWith("هدف ")) {
      return text;
    }
    const rest = text.slice("هدف ".length);
    return bearerIsCaster && rest.includes("از دست می") ? secondPerson(rest) : `او ${rest}`;
  },
  ifItWording: (text) => text.replace(/^اگر هدف/, "اگر او"),
  gainWording: healedAmount,
  loseTargetWording: (text) => conjugate(text.replace(/^هدف /, ""), "ند"),
  stealsWording: (text) => text,
  returnedWording: (text) =>
    text.replace(/^هدف را /, "").replace(new RegExp(`زنده می${Z}کند`), `زنده می${Z}شوند`),
  yourMinionsWording: (text) => text.replace(/^دیگر نوکرهایت/, "نوکرهایت"),
  onlyIfWording: (text) => {
    const match = /^اگر هدف (.*)$/.exec(text);
    return match === null
      ? text
      : `که ${conjugate((match[1] ?? "").replaceAll(" یا هدف ", " یا ").replaceAll(" و هدف ", " و "), "ند")}`;
  },
  splashOnlyClause: (condition) =>
    condition === "" ? "" : condition.startsWith("اگر ") ? `، ${condition}` : ` ${condition}`,
  eachOfWording: (reached, condition) =>
    condition === ""
      ? reached
      : condition.startsWith("اگر ")
        ? `${reached}، ${condition}`
        : `${reached} ${condition}`,
  requiresWording: (text) => text.replace(/^اگر /, "فقط اگر "),
  requirementWording: (text) => (text.startsWith("اگر ") ? `فقط ${text}` : text),
  requirementLine: (text) => text.replace(/\.$/, ""),
  anyOfWording: (texts) => {
    const [first, ...rest] = texts;
    return [first ?? "هرگز", ...rest.map((text) => text.replace(/^اگر /, ""))].join(" یا ");
  },
  allOfWording: (texts) => {
    const [first, ...rest] = texts;
    return [first ?? "همیشه", ...rest.map((text) => text.replace(/^اگر /, ""))].join(" و ");
  },
  seconds,
  blockedAttacks: {
    all: `حمله${Z}ها`,
    melee: `حمله${Z}های تن‌به‌تن`,
    projectile: `پرتابه${Z}ها`,
  },
  blockedAttack: { all: "حمله", melee: "حملهٔ تن‌به‌تن", projectile: "پرتابه" },
  damageTaken,
  triggerWhen: TRIGGER_WHEN,
  secondPerson,
  arrowsWhen: {
    "bearer-hits": `به هدف می${Z}خورند`,
    "bearer-fails-to-hit": `خطا می${Z}روند`,
  },
  chantOrShoutEnds: `هر بار که سرود یا فریادی روی او تمام می${Z}شود`,
  energyEmpty: "اگر انرژی‌اش به 0 برسد",
  dropped: DROPPED,
  targetsWords: TARGETS_WORDS,
  nextSkill: NEXT_SKILL,
  yourNextSkill: YOUR_NEXT_SKILL,
  creates: `هر بار که موجودی می${Z}آفرینی`,
  areaAroundCreated: AREA_AROUND_CREATED,
  nextSkillKind: {
    "attack-skill": ["مهارت حمله", "مهارت حمله"],
    spell: ["طلسم", "طلسم"],
    hex: ["نفرین", "نفرین"],
    signet: ["مهر", "مهر"],
    "signet-at-foe": ["مهر علیه دشمن", "مهر علیه دشمن"],
    "shout-or-chant": ["فریاد یا سرود", "فریاد یا سرود"],
    any: ["مهارت", "مهارت"],
  },
  lowerFirst,
  aCategory,
  negatedText,
  yourCondition,
  typeWord,
  splashSide: SPLASH_SIDE,
  auraWho: AURA_WHO,
  groundAnchorText: {
    caster: "در جای تو",
    corpse: "در جای جسد",
    target: "در جای هدفت",
  },
  share,
  categoryNoun,
  weaponText: {
    axe: "حملهٔ تبر",
    sword: "حملهٔ شمشیر",
    hammer: "حملهٔ چکش",
    daggers: "حملهٔ خنجر",
    scythe: "حملهٔ داس",
    spear: "حملهٔ نیزه",
    bow: "حملهٔ کمان",
    melee: "حملهٔ تن‌به‌تن",
  },
  chainRoleText: {
    lead: "حملهٔ آغازین.",
    "off-hand": "حملهٔ دست چپ.",
    dual: "حملهٔ دوگانه.",
  },
  followsText: {
    lead: "باید پس از یک حملهٔ آغازین بیاید.",
    "off-hand": "باید پس از یک حملهٔ دست چپ بیاید.",
    dual: "باید پس از یک حملهٔ دوگانه بیاید.",
  },
  neededWeapon: NEEDED_WEAPON,
  weaponWord: WEAPON_WORD,
  typeText: TYPE_TEXT,
  areaText: AREA_TEXT,
  areaAroundTarget: AREA_AROUND_TARGET,
  targetText: TARGET_TEXT,
  areaWho: AREA_WHO,
  s: () => " ثانیه",
  onTarget: () => "روی هدف",
  composedLastsAtBase: (p) => (p.lasts === p.at ? p.base : `${seconds(p.lasts)} (${p.base})`),
  attributes: (p) => `ویژگی${Z}های ${p.name}`,
  attributes2: () => `ویژگی${Z}ها`,
  attributePrimaryS: (p) =>
    p.scope === "primary" ? "ویژگی اصلی" : `ویژگی${Z}های ${scopeWord(p.scope)}`,
  setTo: (p) => `${p.scope} روی ${p.rank} تنظیم می${Z}شود`,
  allAttributes: () => `همهٔ ویژگی${Z}ها`,
  toAllAllAttributes: (p) => `${p.amount} به ${p.value}`,
  renewedWheneverAChantOrShoutEnds: (p) =>
    `هر بار که سرود یا فریادی روی ${p.selfOnly ? "تو" : "او"} تمام می${Z}شود، تمدید می${Z}شود`,
  renewedWheneverYouCastItCastsA: (p) =>
    p.selfOnly
      ? `هر بار که طلسمی اجرا می${Z}کنی، تمدید می${Z}شود`
      : `هر بار که او طلسمی اجرا می${Z}کند، تمدید می${Z}شود`,
  reappliedWheneverYouCastItCastsA: (p) =>
    p.selfOnly
      ? `هر بار که روی دشمنی طلسم اجرا می${Z}کنی، دوباره اعمال می${Z}شود`
      : `هر بار که او روی دشمنی طلسم اجرا می${Z}کند، دوباره اعمال می${Z}شود`,
  renewedWheneverYouTakeItTakesElemental: (p) =>
    p.selfOnly
      ? `هر بار که آسیب عنصری می${Z}بینی، تمدید می${Z}شود`
      : `هر بار که او آسیب عنصری می${Z}بیند، تمدید می${Z}شود`,
  renewedWheneverAnEnchantmentOnYouIt: (p) =>
    `هر بار که افسونی روی ${p.selfOnly ? "تو" : "او"} تمام می${Z}شود، تمدید می${Z}شود`,
  gainAdrenalineFasterSlower: (p) =>
    `آدرنالین را ${p.shown} ${p.faster > 0 ? "سریع‌تر" : "کندتر"} به دست می${Z}آورد`,
  onTheBearerExpireFaster: (p) => `${p.what} روی حامل ${p.stat} سریع‌تر منقضی می${Z}شوند`,
  enchantmentsAndStances: () => `افسون${Z}ها و موضع${Z}ها`,
  enchantments: () => `افسون${Z}ها`,
  stances: () => `موضع${Z}ها`,
  yourAttacksAgainstItHaveCriticalChance: (p) =>
    `حمله${Z}هایت علیه او ${p.criticalChanceBonus}% شانس ضربهٔ بحرانی دارند`,
  armorAgainstYourAttacksWhileItHas: (p) =>
    `${p.armorModifier} زره در برابر حمله${Z}هایت${p.onlyWhileNoOtherHex ? "، تا وقتی نفرین دیگری ندارد" : ""}`,
  youTheBearer: (p) => (p.selfOnly ? "تو" : "حامل"),
  endsIfYouEndsIfTheBearer: (p) =>
    p.selfOnly
      ? `اگر ${secondPerson(p.phrase)}، تمام می${Z}شود`
      : `اگر حامل ${p.phrase}، تمام می${Z}شود`,
  healthDegeneration: (p) => `−${p.healthPips} کاهش سلامتی`,
  healthRegeneration: (p) => `+${p.healthPips} بازیابی سلامتی`,
  healthRegenerationForEachEnchantmentOnYou: (p) =>
    `+${p.pips} بازیابی سلامتی به ازای هر افسون روی تو (حداکثر ${p.max})`,
  energyDegeneration: (p) => `−${p.energyPips} کاهش انرژی`,
  energyRegeneration: (p) => `+${p.energyPips} بازیابی انرژی`,
  healthLostPerSkill: (p) => `−${p.amount} سلامتی به ازای هر مهارتی که به کار می${Z}رود`,
  healthRegenerationForEachConditionOnYou: (p) =>
    `${p.healthPipsPerCondition} بازیابی سلامتی به ازای هر عارضه روی تو`,
  health: () => "سلامتی",
  hex: () => "نفرین",
  energy: () => "انرژی",
  condition: () => "عارضه",
  regenerationForEachOnYou: (p) => `${p.pips} بازیابی ${p.what} به ازای هر ${p.each} روی تو`,
  armorWhileWielding: (p) => `${p.sign}${p.armorModifier} زره${wielding(p.weapon)}`,
  armorWhileNotMoving: (p) => `${p.armorWhileStill} زره، وقتی ساکن است`,
  healthPerSecondWhileMoving: (p) => `${p.healthPerSecondWhileMoving} سلامتی در ثانیه هنگام حرکت`,
  healthPerSecond: (p) => `+${p.healthPerSecond} سلامتی در ثانیه`,
  healthPerSecondMoreInEarshotOf: (p) =>
    `+${p.healthPerSecondNearSpirit} سلامتی بیشتر در ثانیه در برد شنوایی یک روح`,
  spellsCastInEarshotOfASpirit: (p) =>
    `طلسم${Z}هایی که در برد شنوایی یک روح اجرا می${Z}شوند ${p.faster}% سریع‌تر شارژ می${Z}شوند`,
  chanceToDoubleStrikeWhileWielding: (p) =>
    `+${p.chance}% شانس دو ضربه پشت سر هم${wielding(p.weapon)}`,
  armorNotBelow: (p) => `−${p.amount} زره (نه کمتر از ${p.floor})`,
  movesAtSpeed: (p) => `با ${p.speed}% سرعت حرکت می${Z}کند`,
  movesAtSpeedWhileEnchanted: (p) => `تا وقتی افسون دارد، با ${p.speed}% سرعت حرکت می${Z}کند`,
  speedBoostsHaveNoEffect: () => "افزایش سرعت اثری ندارد",
  cannotGainAdrenaline: () => `نمی${Z}تواند آدرنالین به دست آورد`,
  whenThisEndsYouReturnToWhere: () => "وقتی این تمام شود، به جایی برمی‌گردی که آن را اجرا کردی",
  whenThisEndsYouShadowStepTo: (p) =>
    `وقتی این تمام شود، با گام سایه نزد متحدی می${Z}روی که آن را رویش اجرا کردی و همهٔ مهارت${Z}هایت ${p.seconds} ثانیه غیرفعال می${Z}شوند`,
  ofAttacksMiss: (p) => `${p.attackMissChance}% از حمله${Z}ها خطا می${Z}روند`,
  maximumHealthAtMost: (p) => `−${p.fraction}% حداکثر سلامتی (تا ${p.cap})`,
  maximumHealth: (p) => `+${p.maxHealthBonus} حداکثر سلامتی`,
  maximumHealthPerEnchantment: (p) =>
    `+${p.maxHealthBonusPerEnchantment} حداکثر سلامتی به ازای هر افسون`,
  maximumEnergy: (p) => `+${p.maxEnergyBonus} حداکثر انرژی`,
  maximumHealthPerPointOfMaximumEnergy: (p) =>
    `+${p.per} حداکثر سلامتی به ازای هر واحد حداکثر انرژی`,
  yourMinionsDealDamage: (p) => `نوکرهایت ${p.minionDamageBonus} آسیب وارد می${Z}کنند`,
  loseMaximumHealthEachTimeAMinion: (p) =>
    `هر بار که یکی از نوکرهایت ضربه می${Z}زند، ${p.minionHitHealthLossPercent}% حداکثر سلامتی از دست می${Z}دهد`,
  conditionsYouWouldReceiveGoToYour: () =>
    `عارضه${Z}هایی که باید به تو برسند، به جایش به نزدیک‌ترین نوکرت می${Z}رسند`,
  healing: (p) => `${p.more ? "+" : "−"}${p.change} درمان`,
  weaponDamage: (p) => `${p.change}% آسیب سلاح`,
  dealsDamage: (p) => `${p.more ? "+" : "−"}${p.change} آسیب وارد می${Z}کند`,
  noDeathPenalty: () => "بدون جریمهٔ مرگ",
  whenTheBearerDiesSoDoesIts: () => `وقتی حامل می${Z}میرد، اجراکننده${Z}اش هم می${Z}میرد`,
  alliesYouResurrectReturnWithHealthAnd: (p) =>
    `متحدانی که زنده می${Z}کنی با +${p.health} سلامتی و +${p.energy} انرژی بازمی‌گردند`,
  youDieTheBearerDiesWhenIt: (p) =>
    p.selfOnly ? `وقتی تمام شود، می${Z}میری` : `وقتی تمام شود، حامل می${Z}میرد`,
  leavesAnExploitedCorpse: () => `جسدی مصرف‌شده به جا می${Z}گذارد`,
  takeFromPhysicalDamage: (p) => `از آسیب فیزیکی ${p.sign}${p.amount} آسیب می${Z}بیند`,
  elementalDamageTakenIsDamage: (p) =>
    `آسیب عنصری دریافتی به ${damageNoun(p.elementalDamageTakenAs)} تبدیل می${Z}شود`,
  physicalDamageTakenIsDamage: (p) =>
    `آسیب فیزیکی دریافتی به ${damageNoun(p.physicalDamageTakenAs)} تبدیل می${Z}شود`,
  physicalDamageDealtIsDamage: (p) =>
    `آسیب فیزیکی واردشده به ${damageNoun(p.physicalDamageDealtAs)} تبدیل می${Z}شود`,
  elementalDamageDealtIsDamage: (p) =>
    `آسیب عنصری واردشده به ${damageNoun(p.elementalDamageDealtAs)} تبدیل می${Z}شود`,
  takeFromSpiritsAttacks: (p) =>
    `از حمله${Z}های ارواح ${p.damageFromSpiritAttacks} آسیب می${Z}بیند`,
  attacksAttacksDealDamage: (p) =>
    `${weaponAttacks(p.weapon)} ${damageNoun(p.attackDamageType)} وارد می${Z}کنند`,
  attacksHaveArmorPenetration: (p) => `حمله${Z}ها ${p.attackArmorPenetration}% نفوذ در زره دارند`,
  attacksAttacksDealLessMoreDamage: (p) =>
    `${weaponAttacks(p.weapon)} ${p.amount} آسیب ${p.delta < 0 ? "کمتر" : "بیشتر"} وارد می${Z}کنند`,
  and: () => " و ",
  immuneToAnd: (p) => `در برابر ${p.names} مصون است`,
  setOnFire: () => "به آتش کشیده شدن",
  or: () => " یا ",
  cannotBeOr: (p) => `دچار ${p.names} نمی${Z}شود`,
  attacksFromAttacks: (p) =>
    p.adrenalineGainFasterFrom === "attacks"
      ? p.adrenalineGain.replace("آدرنالین را ", "آدرنالین را از حمله‌ها ")
      : p.adrenalineGain,
  yourEliteEliteSkillSUse: (p) =>
    `${yours(p.skillType === "elite" ? `مهارت${Z}های نخبه` : plural(spaced(p.skillType)))} از ${p.name} استفاده می${Z}کنند`,
  uses: (p) => spaced(p.skillType),
  sUse: (p) => `${p.uses} ${spaced(p.skillType)}`,
  yourNext: (p) =>
    `${yourNextOf(p.next)} از ${p.name} استفاده ${verbFor(p.next, `می${Z}کند`, `می${Z}کنند`)}`,
  spellsTakeAsLongToCast: (p) => `اجرای طلسم${Z}ها ${p.castTimeMultiplier} برابر طول می${Z}کشد`,
  skillsButAttacksTakeAsLongTo: (p) =>
    `فعال‌سازی مهارت${Z}ها به${Z}جز حمله${Z}ها ${p.skillActivationMultiplier} برابر طول می${Z}کشد`,
  spellsAreInterruptedByAttacks: () => `طلسم${Z}ها با حمله${Z}ها قطع می${Z}شوند`,
  slowerFaster: (p) => (p.attackDurationMultiplier > 1 ? "کندتر" : "سریع‌تر"),
  attacksWhileWielding: (p) => `${wieldingFirst(p.weapon)}${p.change}% ${p.way} حمله می${Z}کند`,
  conditionsYouApplyLastLongerWhileWielding: (p) =>
    `${wieldingFirst(p.weapon)}عارضه${Z}هایی که اعمال می${Z}کنی ${p.longer}% بیشتر دوام می${Z}آورند`,
  enchantmentsYouMaintainCostTheUpkeep: (p) =>
    `افسون${Z}هایی که پایدار نگه می${Z}داری ${p.upkeepMultiplier} برابر هزینهٔ نگهداری دارند`,
  spellsThatCauseOvercastCauseMoreAs: (p) =>
    `طلسم${Z}هایی که اضافه‌بار می${Z}آورند، هنگام تکمیل ${p.overcastSurcharge} اضافه‌بار بیشتر می${Z}آورند`,
  arrowsMoveAsFast: (p) => `تیرها با ${p.projectileSpeedMultiplier} برابر سرعت پرواز می${Z}کنند`,
  cannotCastSpells: () => `نمی${Z}تواند طلسم اجرا کند`,
  cannotAttack: () => `نمی${Z}تواند حمله کند`,
  cannotUseResurrectionSkills: () => `نمی${Z}تواند از مهارت${Z}های زنده کردن استفاده کند`,
  cannotBeTheTargetOfEnemySpells: (p) =>
    p.whileCasting
      ? `تا وقتی طلسم اجرا می${Z}کند، نمی${Z}تواند هدف طلسم${Z}های دشمن قرار گیرد`
      : `نمی${Z}تواند هدف طلسم${Z}های دشمن قرار گیرد`,
  cannotBeTheTargetOfSpells: () => `نمی${Z}تواند هدف طلسم${Z}ها قرار گیرد`,
  hostileSpellsTargetingYouFail: () => `طلسم${Z}های دشمن که تو را هدف می${Z}گیرند شکست می${Z}خورند`,
  attacksAgainstYouMiss: () => `حمله${Z}ها علیه تو خطا می${Z}روند`,
  strippedOfAllEnchantmentsAndCannotBe: () =>
    `همهٔ افسون${Z}هایش را از دست می${Z}دهد و نمی${Z}تواند افسون بگیرد`,
  cannotBeTheTargetOfEnchantments: () => `نمی${Z}تواند هدف افسون${Z}ها قرار گیرد`,
  cannotUseShoutsOrChants: () => `نمی${Z}تواند از فریاد یا سرود استفاده کند`,
  cannotUseSignets: () => `نمی${Z}تواند از مهرها استفاده کند`,
  cannotBlockItsCasterSAttacks: () => `نمی${Z}تواند حمله${Z}های اجراکننده را دفع کند`,
  cannotBeBlockedByBlindedFoes: () => `دشمنان کور نمی${Z}توانند آن را دفع کنند`,
  cannotBlock: () => `نمی${Z}تواند دفع کند`,
  renewedForSecondsIfMovingAsIt: (p) =>
    `اگر هنگام پایانش در حال حرکت باشد، ${p.renewsWhileMoving} ثانیه تمدید می${Z}شود`,
  cannotBeKnockedDown: () => `زمین نمی${Z}خورد`,
  cannotBeKnockedDownByAFoe: () => `دشمنان نمی${Z}توانند او را زمین بزنند`,
  endsIfItPreventsAKnockdown: () => `اگر جلوی زمین خوردن را بگیرد، تمام می${Z}شود`,
  youDoNotSufferExtraDamageFrom: () => `از ضربه${Z}های بحرانی آسیب اضافه نمی${Z}بینی`,
  cannotLandCriticalHits: () => `نمی${Z}تواند ضربهٔ بحرانی بزند`,
  immuneToCriticalHits: () => `در برابر ضربه${Z}های بحرانی مصون است`,
  spellsHaveDoubleTheDivineFavorBonus: (p) =>
    `طلسم${Z}های ${p.attribute} پاداش لطف الهی را دو برابر دارند`,
  attackSkillAttackSkills: (p) =>
    p.once
      ? p.attackSkillsOnly === true
        ? "مهارت حمله"
        : { all: "حمله", melee: "حملهٔ تن‌به‌تن", projectile: "پرتابه" }[p.against]
      : p.attackSkillsOnly === true
        ? `مهارت${Z}های حمله`
        : {
            all: `حمله${Z}ها`,
            melee: `حمله${Z}های تن‌به‌تن`,
            projectile: `پرتابه${Z}ها`,
          }[p.against],
  whileBelowHealth: (p) => ` (زیر ${p.blockBelowHealth}% سلامتی)`,
  whileUnderOr: (p) => ` تحت اثر ${p.value}`,
  fromFoesUnderOr: (p) => ` از دشمنانی که تحت اثر ${p.value} هستند`,
  whileAttacking: (p) => (p.blockWhileAttacking ? " هنگام حمله" : ""),
  blocksTheNextChanceToBlock: (p) =>
    p.once
      ? `${ez(p.what)} بعدی${p.attacker}${p.below}${p.under}${p.attacking} را دفع می${Z}کند`
      : `${p.chance}% شانس دفع ${p.what}${p.attacker}${p.below}${p.under}${p.attacking}`,
  within: (p) => within(p.radius, p.radius2),
  alliesTo: (p) => `متحدان ${around(p.around, p.bearer)}: ${p.status}`,
  whileWielding: (p) => wielding(p.weapon),
  whileHoldingAWeaponOtherThan: (p) => ` با سلاحی جز ${NEEDED_WEAPON[p.not]} در دست`,
  againstFoesThatAreNotMoving: (p) =>
    p.criticalChanceBonusVersus === undefined ? "" : ` در برابر دشمنانی که حرکت نمی${Z}کنند`,
  criticalChance: (p) => `${p.chance}% شانس ضربهٔ بحرانی${p.holding}${p.versus}`,
  gainEnergyPerCriticalHit: (p) =>
    `به ازای هر ضربهٔ بحرانی ${p.energyPerCritical} انرژی به دست می${Z}آورد`,
  wheneverYouSuccessfullyLandACriticalHit: (p) =>
    `هر بار که ضربهٔ بحرانی می${Z}زنی، ${p.healthPerCritical} سلامتی به دست می${Z}آوری`,
  refreshesEveryTimeYouLandACritical: () => `هر بار که ضربهٔ بحرانی می${Z}زنی، تازه می${Z}شود`,
  theNextTimeYouLandACritical: (p) =>
    p.endsWhenFired ? `دفعهٔ بعد که ضربهٔ بحرانی می${Z}زنی` : `هر بار که ضربهٔ بحرانی می${Z}زنی`,
  with: (p) =>
    p.weapon === undefined
      ? p.critical
      : p.critical.replace("ضربهٔ بحرانی", `با ${NEEDED_WEAPON[p.weapon]} ضربهٔ بحرانی`),
  removeStatusFromYourTarget: (p) =>
    p.kind === "remove-status"
      ? `${p.when}: ${p.text.replace(new RegExp(`(?: را)? برمی${Z}دارد$`), ` را از هدفت برمی${Z}دارد`)}`
      : `${p.when}: ${p.text}`,
  ifOneIsRemovedYouLoseEnergy: (p) =>
    `اگر یکی برداشته شود، ${p.energyIfRemoved} انرژی از دست می${Z}دهی، وگرنه تمام می${Z}شود`,
  endsAfterIncomingAttackS: (p) => `پس از ${p.endsAfterAttacks} حملهٔ دریافتی تمام می${Z}شود`,
  endsAfterYourNextAttackSHit: (p) =>
    p.endsAfterAttackCount2 === 1
      ? `پس از حملهٔ بعدی${Z}ات تمام می${Z}شود، چه به هدف بخورد، چه خطا برود و چه دفع شود`
      : `پس از ${p.endsAfterAttackCount} حملهٔ بعدی${Z}ات تمام می${Z}شود، چه به هدف بخورند، چه خطا بروند و چه دفع شوند`,
  noEffectWhileUnderOr: (p) => `تحت اثر ${p.suppressedWhileUnder} اثری ندارد`,
  yourNextAttackSCannotBeBlocked: (p) =>
    p.unblockableAttacks2 === 1
      ? `حملهٔ بعدی${Z}ات را نمی${Z}توان دفع کرد`
      : `${p.unblockableAttacks} حملهٔ بعدی${Z}ات را نمی${Z}توان دفع کرد`,
  attacksCannotBeBlocked: (p) => `${weaponAttacks(p.weapon)} را نمی${Z}توان دفع کرد`,
  whileYouWieldAnAWeapon: (p) => `تا وقتی ${weaponOf(p.weaponDamage)} در دست داری، ${p.hit}`,
  forEachEnchantmentRemovedSCasterLoses: (p) =>
    `به ازای هر افسون ${p.name} که برداشته شود، اجراکنندهٔ ${p.name2} ${p.percentOfMax}% از حداکثر سلامتی${Z}اش را از دست می${Z}دهد`,
  with2: (p) => (p.weapon === undefined ? "" : ` با ${NEEDED_WEAPON[p.weapon]}`),
  endsAfterHitS: (p) => `پس از ${p.count} ضربه${p.how} تمام می${Z}شود`,
  spellSpells: (p) => (p.one ? "طلسم" : `${p.count} طلسم`),
  yourNextCostsCostLessEnergy: (p) =>
    `${yourNextOf(p.next)} ${p.costReduction} انرژی کمتر هزینه ${verbFor(p.next, "دارد", "دارند")}`,
  yourNextRechargesRechargeFaster: (p) =>
    `${yourNextOf(p.next)} ${p.rechargeFaster}% سریع‌تر شارژ ${verbFor(p.next, `می${Z}شود`, `می${Z}شوند`)}`,
  forYourNext: (p) => `برای ${yourNextOf(p.next)}`,
  theirProjectilesMoveAsFast: (p) =>
    `پرتابه${Z}هایشان با ${p.projectileSpeedMultiplier} برابر سرعت حرکت می${Z}کنند`,
  noOvercast: () => "بدون اضافه‌بار",
  spreadsToAdjacentCombatants: () => `به جنگجویان مجاور سرایت می${Z}کند`,
  nextAttackSkillDamage: (p) => `مهارت حملهٔ بعدی: ${p.condition}: +${p.more} آسیب`,
  attacks: () => `حمله می${Z}کند`,
  makesAMeleeAttack: () => `حمله${Z}ای تن‌به‌تن انجام می${Z}دهد`,
  moves: () => `حرکت می${Z}کند`,
  takesDamage: (p) => `${p.damageTakenMultiplier} آسیب می${Z}بیند`,
  takesDamageFromTheNextAttack: (p) =>
    `از حملهٔ بعدی ${damageTaken(p.attackDamageTakenMultiplier)} آسیب می${Z}بیند`,
  damageTaken2: (p) => `−${p.damageReduction} آسیب دریافتی`,
  damageTakenPerRankOfAtMost: (p) =>
    `−${p.now} آسیب دریافتی (${p.perRank} به ازای هر رتبه در ${p.attribute}، حداکثر ${p.max})`,
  damageTakenMoreEachHit: (p) => `−${p.step} آسیب دریافتی، با هر ضربه ${p.step} بیشتر`,
  theNextHitDealsLessDamage: (p) => `ضربهٔ بعدی ${p.nextDamageReduction} آسیب کمتر وارد می${Z}کند`,
  damageTakenWhileCastingS: (p) =>
    `−${p.amount} آسیب دریافتی هنگام اجرای ${plural(spaced(p.skillType))}`,
  lessDamage: (p) => `${p.value}% ${damageNoun(p.type)} کمتر`,
  lessDamageFromFoesWithAHex: (p) => `${p.fraction}% آسیب کمتر از دشمنانی که نفرین ${p.name} دارند`,
  lessDamageFromFoesSufferingFrom: (p) =>
    `${p.fraction}% آسیب کمتر از دشمنانی که دچار ${p.name} هستند`,
  damageTakenFromFoesWithLessHealth: (p) =>
    `−${p.damageReductionFromWeakerFoe} آسیب دریافتی از دشمنانی با سلامتی کمتر`,
  damageTakenFromFoesWithACondition: (p) =>
    `−${p.damageReductionFromConditionedFoe} آسیب دریافتی از دشمنانی که عارضه دارند`,
  lessDamageFromSpells: (p) => `${p.less}% آسیب کمتر از طلسم${Z}ها`,
  damageOverInASecondIsHealed: (p) => `آسیب بیش از ${p.cap} در یک ثانیه درمان می${Z}شود`,
  physicalItsPhysicalDamageTheDamageIt: (p) =>
    p.from === "physical" ? `آسیب فیزیکی${Z}ای که می${Z}بیند` : `آسیبی که از حمله${Z}ها می${Z}بیند`,
  whichTakesLessOfIt: (p) => `، که ${p.reduction} کمتر از آن را دریافت می${Z}کند`,
  goesToItsCaster: (p) => `${share(p.fraction)} از ${p.hits} به اجراکننده می${Z}رسد${p.less}`,
  theDamageYouTakeGoesToYour: (p) =>
    `${share(p.redirectsDamageToMinion)} از آسیبی که می${Z}بینی به نزدیک‌ترین نوکرت می${Z}رسد`,
  damageFromASingleHitIsCapped: (p) =>
    `آسیب هر ضربه حداکثر ${p.maxDamageFractionPerHit}% از حداکثر سلامتی است`,
  eachHitItCapsCostsTheCaster: (p) =>
    `هر ضربه${Z}ای که محدود کند، ${p.casterEnergyPerReduction} انرژی برای اجراکننده هزینه دارد و وقتی اجراکننده نتواند بپردازد، تمام می${Z}شود`,
  damageFromASingleAttackIsCapped: (p) =>
    `آسیب هر حمله حداکثر ${p.attackDamageCapFraction}% از حداکثر سلامتی است`,
  lifeStolen: (p) => `−${p.lifeStealReduction} سلامتی دزدیده‌شده`,
  yourHealthSacrificesAreLarger: (p) =>
    `قربانی${Z}های سلامتی${Z}ات ${p.sacrificeMultiplier}% بزرگ‌تر است`,
  knockdownsLastAtLeastS: (p) => `زمین خوردن دست‌کم ${p.knockdownMinSeconds} ثانیه طول می${Z}کشد`,
  itsSpiritLosesHealthEachTime: (p) =>
    `روح آن هر بار ${p.sourceLosesHealth} سلامتی از دست می${Z}دهد`,
  reappliedAsItWouldEndWhileYou: (p) =>
    `اگر هنگام پایانش ${p.selfOnly ? "نفرین دیگری داشته باشی" : "نفرین دیگری داشته باشد"}، دوباره اعمال می${Z}شود`,
  chantsAndShoutsLastLongerOnIt: (p) =>
    `سرودها و فریادها روی او ${p.longer}% بیشتر دوام می${Z}آورند`,
  attacksDealLessMoreDamage: (p) =>
    `حمله${Z}ها ${p.attackDamageDelta} آسیب ${p.attackDamageDelta2 < 0 ? "کمتر" : "بیشتر"} وارد می${Z}کنند`,
  movesFaster: (p) => `${p.moveSpeedMultiplier}% سریع‌تر حرکت می${Z}کند`,
  healthRegenerationDegeneration: (p) =>
    `${p.healthPips} ${p.healthPips2 > 0 ? "بازیابی" : "کاهش"} سلامتی`,
  armor: (p) => `${p.armorModifier} زره`,
  attacksFaster: (p) => `${p.value}% سریع‌تر حمله می${Z}کند`,
  aOr: (p) => an(categoryIds(p.categories)),
  listComma: () => "، ",
  whileUnderOr2: (p) => `تحت اثر ${p.under}: ${p.gains}`,
  once: () => "یک بار",
  times: (p) => `${p.stat} بار`,
  endsAfterItTakesEffect: (p) => `پس از ${p.times} اثر کردن تمام می${Z}شود`,
  theNextHexFailsAndItsCaster: (p) =>
    `نفرین بعدی شکست می${Z}خورد و اجراکننده${Z}اش ${p.damage} آسیب می${Z}بیند`,
  theNextSpellItCastsAtFoe: (p) =>
    `طلسم بعدی${Z}ای که روی ${p.on === "foe-targeted" ? "یک دشمن" : "یک متحد"} اجرا می${Z}کند شکست می${Z}خورد: ${p.what}`,
  theNextTouchSkillsUsedAgainstYou: (p) =>
    `${p.failsFoeTouchSkills} مهارت لمسی بعدی که علیه تو به کار می${Z}رود شکست می${Z}خورند`,
  foesWithinFoes: (p) => (p.area === undefined ? `دشمنان در شعاع ${p.radius}` : `دشمنان ${p.area}`),
  moreEachSecond: (p) => `، هر ثانیه ${p.growth} بیشتر`,
  eachSecondItAndTakeDamage: (p) =>
    `هر ثانیه ${p.hitsBearer ? "او و " : ""}${p.foes} ${p.damage} ${p.kind === "" ? damageOf("") : damageNoun(p.kind.trim() as DamageKind)} می${Z}بینند${p.more}`,
  second: () => "ثانیه",
  seconds2: (p) => `${p.every} ثانیه`,
  everySecondSeconds: (p) =>
    p.value === "ثانیه" ? `هر ثانیه: ${p.what}` : `هر ${p.value}: ${p.what}`,
  itsSpiritLosesHealthForEachOne: (p) =>
    `روح آن به ازای هر موجودی که آسیب ببیند ${p.amount} سلامتی از دست می${Z}دهد`,
  itsSpiritLosesHealthForEachOne2: (p) =>
    `روح آن به ازای هر موجودی که درمان شود ${p.amount} سلامتی از دست می${Z}دهد`,
  everyAttack: () => "هر حمله",
  theNextAttack: () => "حملهٔ بعدی",
  theNextAttacks: (p) => `${p.times} حملهٔ بعدی`,
  typelessAsDamage: (p) => (p.type === "typeless" ? "" : ` به صورت ${damageNoun(p.type)}`),
  ofTheDamageOfThatHitIt: (p) =>
    `${p.share}% از آسیب ${p.attacks} که به او بخورد (تا ${p.max})${p.kind} به مهاجم بازمی‌گردد`,
  eachAttackItLandsHasAChance: (p) =>
    `هر حمله${Z}ای که به هدف بزند ${p.chance}% شانس دارد که آسیبش به جای هدف به خودش برسد، تا ${p.max}`,
  theNextDamageOrLifeStealHeals: (p) =>
    `آسیب یا سرقت سلامتی بعدی به جایش به همان اندازه درمان می${Z}کند، تا ${p.reversesNextDamage}`,
  theNextDamageIsNegatedAndIts: (p) =>
    `آسیب بعدی خنثی می${Z}شود و منبعش به جایش همان مقدار را می${Z}بیند، تا ${p.cap}`,
  meleeAttacksNeitherHitNorFailTo: (p) =>
    `حمله${Z}های تن‌به‌تن نه به هدف می${Z}خورند و نه خطا می${Z}روند، بلکه هر کدام ${p.damage} آسیب وارد می${Z}کنند`,
  allDamageHealsForThatMuchInstead: (p) =>
    `هر آسیبی به جایش به همان اندازه درمان می${Z}کند، تا ${p.cap} در هر ضربه`,
  theNextDamageOrLifeStealThat: (p) =>
    `آسیب یا سرقت سلامتی بعدی که ${p.selfOnly ? "تو" : "او"} را بکشد، خنثی می${Z}شود`,
  whenOneAllySIsSpentIt: () => `وقتی روی یک متحد مصرف شود، روی همهٔ دیگران هم تمام می${Z}شود`,
  gainMoreStrikeStrikesOfAdrenalinePer: (p) =>
    `به ازای هر ضربه ${p.extraStrikesPerHit} ضربهٔ آدرنالین بیشتر به دست می${Z}آورد`,
  skillsRechargeFaster: (p) => `مهارت${Z}ها ${p.skillRechargeFaster}% سریع‌تر شارژ می${Z}شوند`,
  skillsCostMoreLessEnergy: (p) =>
    `مهارت${Z}ها ${p.change}% انرژی ${p.change2 > 0 ? "بیشتر" : "کمتر"} هزینه دارند`,
  spellsAndBindingRitualsRechargeFaster: (p) =>
    `طلسم${Z}ها و آیین${Z}های بند ${p.faster}% سریع‌تر شارژ می${Z}شوند`,
  spellsRechargeFaster: (p) => `طلسم${Z}ها ${p.spellRechargeFaster}% سریع‌تر شارژ می${Z}شوند`,
  bindingRitualsRechargeFaster: (p) => `آیین${Z}های بند ${p.faster}% سریع‌تر شارژ می${Z}شوند`,
  enchantmentsRechargeFaster: (p) => `افسون${Z}های ${p.name} ${p.faster}% سریع‌تر شارژ می${Z}شوند`,
  hexTheTargetSYour: (p) => (p.category === "hex" ? `برای هدف، ${WHOSE_END}` : WHOSE_END),
  skillsHaveArmorPenetration: (p) => `مهارت${Z}های ${p.name} ${p.pierce}% نفوذ در زره دارند`,
  yourTheBearerSSkillsCannotBe: (p) =>
    p.selfOnly ? `مهارت${Z}هایت قطع نمی${Z}شوند` : `مهارت${Z}های حامل قطع نمی${Z}شوند`,
  theNextTimeYouWouldBeInterrupted: () => `دفعهٔ بعد که قرار است قطع شوی، قطع نمی${Z}شوی`,
  youCannotBeInterruptedEachTimeYou: (p) =>
    `قطع نمی${Z}شوی؛ هر بار که قرار است قطع شوی، ${p.amount} انرژی از دست می${Z}دهی، وگرنه این تمام می${Z}شود`,
  youCannotBeInterruptedEachTimeYou2: (p) =>
    `قطع نمی${Z}شوی؛ هر بار که قرار است قطع شوی، یک افسون ${p.profession} از دست می${Z}دهی، وگرنه این تمام می${Z}شود`,
  conditionsOnExpireFaster: (p) =>
    `عارضه${Z}های روی ${p.bearer} ${p.faster} سریع‌تر منقضی می${Z}شوند`,
  hexesOnExpireFaster: (p) => `نفرین${Z}های روی ${p.bearer} ${p.faster}% سریع‌تر منقضی می${Z}شوند`,
  theNextHexOnLastsLonger: (p) =>
    `${p.of.trim() === "" ? "نفرین" : `نفرین ${p.of.trim()}`} بعدی روی ${p.bearer} ${p.longer} بیشتر دوام می${Z}آورد`,
  hexesCastOnTakeAsLongTo: (p) =>
    `اجرای نفرین${Z}ها روی ${p.bearer} ${p.times} برابر طول می${Z}کشد`,
  otherAlliesSpellsOnTakeAsLong: (p) =>
    `اجرای طلسم${Z}های دیگر متحدان روی ${p.bearer} ${p.times} برابر طول می${Z}کشد`,
  yourSpellsOnTakeAsLongTo: (p) =>
    `اجرای طلسم${Z}هایت روی ${p.bearer} ${p.times} برابر طول می${Z}کشد`,
  enchantmentsCastOnCostLessEnergyMinimum: (p) =>
    `افسون${Z}هایی که روی ${p.bearer} اجرا می${Z}شوند ${p.less} انرژی کمتر هزینه دارند، دست‌کم 1`,
  hitsWithAnAttack: () => `با حمله${Z}ای ضربه می${Z}زند`,
  failsToHit: () => `خطا می${Z}زند`,
  hitsWithAnAttackSkill: () => `با یک مهارت حمله ضربه می${Z}زند`,
  skillEffectEndsIfYouUseA: (p) =>
    p.selfOnly || p.category === "skill-effect"
      ? `اگر مهارتی به کار ببری، تمام می${Z}شود`
      : `اگر حامل مهارتی به کار ببرد، تمام می${Z}شود`,
  endsIfYouUseAnAdrenalSkill: () => `اگر یک مهارت آدرنالینی به کار ببری، تمام می${Z}شود`,
  endsIfYouUseANonAdrenal: () => `اگر مهارتی بدون آدرنالین به کار ببری، تمام می${Z}شود`,
  endsIfYouUseANonSkill: (p) => `اگر مهارتی به کار ببری که ${spaced(p.kind)} نیست، تمام می${Z}شود`,
  endsIfYouUseAnAttackSkill: () => `اگر یک مهارت حمله به کار ببری، تمام می${Z}شود`,
  endsIfYouUseASkillOn: () => `اگر روی او مهارتی به کار ببری، تمام می${Z}شود`,
  endsIfYouUseASkillThat: (p) =>
    `اگر مهارتی به کار ببری که ${p.NEXT_SKILL_KIND} نیست، تمام می${Z}شود`,
  hexHexedEnchanted: (p) => (p.category === "hex" ? "نفرین‌شده" : "افسون‌شده"),
  becomesOr: (p) => `${p.gained} می${Z}شود`,
  theBearerIsDestroyedWhenItExpires: () => `وقتی منقضی شود، حامل نابود می${Z}شود`,
  theMinionsYouItTookBecomeMasterless: (p) =>
    `نوکرهایی که ${p.selfOnly ? "گرفتی" : "گرفت"}، وقتی تمام شود بی‌صاحب می${Z}شوند`,
  whenTheBearerDiesRisesWhereIt: (p) =>
    p.masterless === true
      ? `وقتی حامل می${Z}میرد، ${p.stands} بی‌صاحب در جایی که افتاد برمی‌خیزد`
      : `وقتی می${Z}میرد، ${p.stands} به جای او برمی‌خیزد`,
  composedKindBoundWhenOn: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.on],
  endsIfItEndsIfYou: (p) =>
    p.onFoe ? `اگر او ${p.when}، تمام می${Z}شود` : `اگر ${secondPerson(p.when)}، تمام می${Z}شود`,
  all: (p) => (p.once && p.against === "all" ? blockAnswer(p.text) : p.text),
  whileHoldingAnItem: (p) =>
    p.onlyWhileHoldingItem && !p.holdingSaid ? `تا وقتی آیتمی در دست دارد: ${p.stats}` : p.stats,
  composedIndexText: (p) => settled(p.text),
  listSentence: () => ". ",
  physicalAttacks: (p) =>
    p.weapon !== undefined
      ? weaponAttacks(p.weapon)
      : p.physicalOnly
        ? `حمله${Z}های فیزیکی`
        : `حمله${Z}ها`,
  attackSkillsPhysicalAttacks: (p) => (p.attackSkillsOnly ? attackSkills(p.weapon) : p.value),
  foesYourHitGetFor: (p) =>
    `دشمنانی که ${yours(p.attacks)} به آن${Z}ها می${Z}خورد، به مدت ${p.durationSeconds} دچار ${p.statusName} می${Z}شوند`,
  foesYourHitTake: (p) =>
    `دشمنانی که ${yours(p.attacks)} به آن${Z}ها می${Z}خورد، ${p.riderDamage} می${Z}بینند`,
  foesYourHitLose: (p) =>
    `دشمنانی که ${yours(p.attacks)} به آن${Z}ها می${Z}خورد، ${p.count} ${categoryNoun(p.count2, p.category)} از دست می${Z}دهند`,
  andSoDoFoesAdjacentToThem: (p) => `${p.pop}؛ دشمنان مجاورشان هم همین${Z}طور`,
  stealUpToHealth: (p) => `${p.attacks} تا ${p.amount} سلامتی می${Z}دزدند`,
  yourPetSAttacksHealYouFor: (p) => `حمله${Z}های همدمت تو را ${p.amount} درمان می${Z}کنند`,
  yourInterruptFoesTheyHit: (p) =>
    `${yours(p.attacks)} دشمنانی را که به آن${Z}ها می${Z}خورند قطع می${Z}کنند`,
  your: (p) => `${yours(p.attacks)}: ${p.text}`,
  attackSkillsPhysicalAttacks2: (p) =>
    p.attackSkillsOnly
      ? attackSkills(p.weapon)
      : p.weapon === undefined
        ? `حمله${Z}های فیزیکی`
        : weaponAttacks(p.weapon),
  foesThatBlockYourGetFor: (p) =>
    `دشمنانی که ${yours(p.attacks)} را دفع می${Z}کنند، به مدت ${p.durationSeconds} دچار ${p.statusName} می${Z}شوند`,
  foesThatBlockYour: (p) => `دشمنانی که ${yours(p.attacks)} را دفع می${Z}کنند: ${p.text}`,
  damage: (p) => `${p.amount} ${damageNoun(p.type)}`,
  physical: () => "فیزیکی",
  elemental: () => "عنصری",
  armor2: () => "زره",
  listSpace: () => " ",
  listColon: () => ": ",
  fullStop: () => ".",
  againstProjectileAttacks: (p) =>
    p.projectile ? `${kindedArmor(p.text)} در برابر حمله${Z}های پرتابی` : kindedArmor(p.text),
  thatAllyIsHealedFor: (p) => `آن متحد ${p.amount} درمان می${Z}شود`,
  youLoseItsCasterLoses: (p) =>
    p.bearerIsCaster ? `${SLOT} از دست می${Z}دهی` : `اجراکننده ${SLOT} از دست می${Z}دهد`,
  energy2: (p) => fill(p.who, `${p.amount} انرژی`),
  orSpell: (p) => `طلسم ${p.value}`,
  wheneverYouCastItCastsAnA: (p) =>
    p.bearerIsCaster
      ? `هر بار که ${an(p.spell)} روی یک متحد اجرا می${Z}کنی: ${p.value}`
      : `هر بار که او ${an(p.spell)} روی یک متحد اجرا می${Z}کند: ${p.value}`,
  composedKindBoundWhenEvent: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.event],
  youOrItOr: (p) => (p.bearerIsCaster ? p.phrases : `او ${p.phrases2}`),
  whenItOrOrAtOnce: (p) => (p.length === 0 ? p.death : `وقتی ${p.others}، یا بی‌درنگ ${p.death}`),
  whenItOr: (p) => `وقتی ${p.on}`,
  composedBearerIsCaster: (p) => (p.bearerIsCaster ? YOUR_NEXT_SKILL : NEXT_SKILL),
  theNextTime: (p) => `دفعهٔ بعد که ${p.doer}`,
  composedEventWhenOf: (p) =>
    p.event === "bearer-hits"
      ? `به هدف می${Z}خورند`
      : p.event === "bearer-fails-to-hit"
        ? `خطا می${Z}روند`
        : p.whenOf,
  wheneverYourArrowsOr: (p) => `هر بار که تیرهایت ${p.on}`,
  wheneverOnACreatureWithLessHealth: (p) =>
    `هر بار که ${p.doer}${p.victimHasLessHealth === undefined ? "" : " (روی موجودی با سلامتی کمتر)"}`,
  and2: () => " و ",
  andAnd: (p) => (p.when === undefined ? p.each : `${p.when}: ${p.each}`),
  youItAnd: (p) => `${p.when}: ${p.bearerIsCaster ? "تو" : "او"} و ${p.answer}`,
  youAndAllPartyMembersAreHealed: (p) =>
    `${DROPPED}: تو و همهٔ اعضای گروه ${p.healed} درمان می${Z}شوید`,
  composedWhat: (p) => `${DROPPED}: ${p.what}`,
  meleeHitsWithAMeleeAttackHits: (p) =>
    p.weapon === "melee"
      ? `با یک حملهٔ تن‌به‌تن ضربه می${Z}زند`
      : `با ${NEEDED_WEAPON[p.weapon]} ضربه می${Z}زند`,
  meleeIsHitByAFoeS: (p) =>
    p.weapon === "melee"
      ? `مورد حملهٔ تن‌به‌تن دشمنی قرار می${Z}گیرد`
      : `مورد حملهٔ دشمنی با ${NEEDED_WEAPON[p.weapon]} قرار می${Z}گیرد`,
  with3: (p) => `با ${NEEDED_WEAPON[p.weapon]} ${TRIGGER_WHEN[p.event]}`,
  youGainEnergy: (p) => `${p.amount} انرژی ${YOU_GAIN}`,
  allYourSkillsAreRecharged: () => `همهٔ مهارت${Z}هایت شارژ می${Z}شوند`,
  yourPartyIsHealedFor: (p) => `گروهت ${p.amount} درمان می${Z}شود`,
  takeDamage: (p) => `${p.upTo} ${p.amount} ${damageNoun(p.type)} می${Z}بینند`,
  areHealedFor: (p) => `${p.upTo} ${p.amount} درمان می${Z}شوند`,
  composedUpToText: (p) => `${p.upTo}: ${p.text}`,
  ifTargetFoeDiesWhileHexedWith: (p) =>
    p.bearerIsFoe
      ? "اگر دشمن هدف در حالی که این نفرین را دارد بمیرد"
      : "اگر متحدی در حالی که این افسون را دارد بمیرد",
  and3: (p) => `${p.who}: ${p.flatMap}`,
  hasASpellInterrupted: () => `در اجرای طلسم قطع می${Z}شود`,
  isStruckForDamageWhileUsingA: (p) =>
    `هنگام به کار بردن مهارتی ${damageNamed(p.damageType)} می${Z}بیند`,
  takesDamageFromAFoe: (p) => `از دشمنی ${damageNamed(p.damageType)} می${Z}بیند`,
  takesMoreThanDamageFromAFoe: (p) => `از دشمنی بیش از ${p.minDamage} آسیب می${Z}بیند`,
  hasItsHealthDroppedBelowByDamage: (p) => `بر اثر آسیب به زیر ${p.healthBelow}% سلامتی می${Z}رسد`,
  isMoreThanFromYou: (p) => `بیش از ${p.apartBeyond} از تو فاصله دارد`,
  hitsWithAAttack: (p) => `با ${CHAIN_ARTICLED[p.chainRole]} ضربه می${Z}زند`,
  isHitByAnAttackAAttack: (p) =>
    `مورد ${p.role === undefined ? `حمله${Z}ای` : CHAIN_ARTICLED[p.role]} از سوی اجراکننده${Z}اش قرار می${Z}گیرد`,
  blocksAAttack: (p) =>
    `یک ${
      p.blocked === "melee"
        ? "حملهٔ تن‌به‌تن"
        : p.blocked === "projectile"
          ? "حملهٔ پرتابی"
          : `حملهٔ ${p.blocked in WEAPON_WORD ? WEAPON_WORD[p.blocked as Weapon] : p.blocked}`
    } را دفع می${Z}کند`,
  losesAEnchantment: (p) => `یک افسون ${p.name} از دست می${Z}دهد`,
  hex2: (p) => {
    const scope = scopeWord(p.scopeAdjective).trim();
    return scope === "" ? "نفرین" : `نفرین ${scope}`;
  },
  appliesAnAToAFoe: (p) => `${an(p.words)} روی دشمنی می${Z}گذارد`,
  spell: (p) => (p.type === undefined ? "طلسم" : typeName(p.type)),
  onAllyAnAllyAFoe: (p) => ` روی ${p.targets === "ally" ? "یک متحد" : "یک دشمن"}`,
  castsAnA: (p) => `${an(skillPhrase(p.words))}${p.on} اجرا می${Z}کند`,
  non: (p) => `${MODIFIER}غیر${spaced(p.notType).replaceAll(" ", Z)}`,
  elite: () => `${MODIFIER}نخبه`,
  adrenal: () => `${MODIFIER}آدرنالینی`,
  skill: () => `${SKILL_MARK}مهارت`,
  isTargetedByYour: (p) => `هدف ${skillPhrase(p.words)} تو قرار می${Z}گیرد`,
  on: (p) => (p.targets === undefined ? "" : ` روی ${TARGETS_WORDS[p.targets]}`),
  usesAnA: (p) => `${an(skillPhrase(p.words))}${p.on} به کار می${Z}برد`,
  health2: (p) => `${p.amount} سلامتی`,
  energy3: (p) => `${p.amount} انرژی`,
  takeDamage2: (p) => `${p.amount} ${damageNoun(p.type)} می${Z}بینند`,
  loseAllAllS: (p) =>
    p.value === "all"
      ? `همهٔ ${CATEGORY[p.category].many} را از دست می${Z}دهند`
      : `${p.value} ${CATEGORY[p.category].one} از دست می${Z}دهند`,
  all2: (p) => `همهٔ ${p.side}`,
  upTo: (p) => `حداکثر ${countedSide(p.maxTargets, p.side)}`,
  withinOfThatCreature: (p) =>
    AREA_AROUND_CREATED.get(p.radius) ?? `در شعاع ${p.radius2} از آن موجود`,
  gain: (p) => `${p.answer} به دست می${Z}آورند`,
  youGain: (p) => `${p.when}: ${p.gains ? `${p.answers} ${YOU_GAIN}` : p.answers}`,
  onIt: () => "روی او",
  damageOnIt: (p) => `${p.value}${p.amount} ${damageNoun(p.type)} ${p.perCount}`,
  composedWhenWhat: (p) => `${p.when}: ${p.what}`,
  itsAdjacentAllies: () => "متحدان مجاورش",
  itsAlliesWithin: (p) => `متحدانش ${p.area ?? `در شعاع ${p.radius}`}`,
  itsAdjacentAlliesItsAlliesWithin: (p) => (!p.bearerIsFoe ? `${p.foesWithin}${p.only}` : p.value),
  bearerBlocksMeleeMeleeProjectile: (p) => (p.on === "bearer-blocks-melee" ? "تن‌به‌تن" : "پرتابی"),
  whenYouBlockYouAndAlliesAre: (p) =>
    `وقتی دفع می${Z}کنی، تو و متحدان ${p.area} ${p.amount} درمان می${Z}شوید`,
  eachBlockCostsYouEnergyOrThis: (p) =>
    `هر دفع ${p.amount} انرژی برایت هزینه دارد، وگرنه این تمام می${Z}شود`,
  youGainEnergyForEachSuccessfulAttack: (p) =>
    `به ازای هر حملهٔ ${p.kind} دفع‌شده ${p.amount} انرژی ${YOU_GAIN}`,
  wheneverYouBlockAAttackThisWay: (p) =>
    `هر بار که به این شکل یک حملهٔ ${p.kind} را دفع می${Z}کنی، مهاجم ${p.amount} ${damageNoun(p.type)} می${Z}بیند`,
  withinOfYouFoes: (p) => `دشمنان ${withinOfYou(p.radius, p.radius2)}`,
  ifYouBlockAAttackSufferFrom: (p) =>
    `اگر یک حملهٔ ${p.kind} را دفع کنی، ${p.foes} به مدت ${p.resolveMagnitudeAtRanks} ثانیه دچار ${p.statusName} می${Z}شوند`,
  ifYouBlockAAttack: (p) => `اگر یک حملهٔ ${p.kind} را دفع کنی، برای ${p.foes}: ${p.text}`,
  stealsHealthFromThatFoe: (p) => `${p.amount} سلامتی از آن دشمن می${Z}دزدد`,
  loses: (p) => `${p.count} ${categoryNoun(p.count2, p.category)} از دست می${Z}دهد`,
  itTakesDamage: (p) => `او ${p.amount} ${damageNoun(p.type)} می${Z}بیند`,
  takeDamage3: (p) => `${p.splashed} ${p.amount} ${damageNoun(p.type)} می${Z}بینند`,
  thatAttackIsInterruptedAndAnd: (p) => `${p.when}، آن حمله قطع می${Z}شود و ${p.hurt}`,
  itIsInterruptedAndYouLoseEnergy: (p) =>
    `${p.when}، قطع می${Z}شود و ${p.amount} انرژی از دست می${Z}دهی، وگرنه این تمام می${Z}شود`,
  ofThatSkillSBaseEnergyCost: (p) => `${p.share} از هزینهٔ پایهٔ انرژی آن مهارت`,
  energy4: (p) => `${p.amount} انرژی`,
  youAreHealedAreHealedIsHealed: (p) =>
    p.bearerIsCaster && p.length === 0 ? `درمان می${Z}شوی` : `درمان می${Z}شود`,
  forOfThatSkillSEnergyCost: (p) => `به اندازهٔ ${p.share} از هزینهٔ انرژی آن مهارت ${p.healed}`,
  forWord: (p) => `${p.amount} ${p.healed}`,
  plus: () => " به علاوهٔ ",
  youGainGainsPlus: (p) => `${p.gains} ${p.bearerIsCaster ? YOU_GAIN : IT_GAINS}`,
  theNearestOf: (p) => `نزدیک‌ترینِ ${p.splashed}`,
  upTo2: (p) => `حداکثر ${countedSide(p.maxTargets, p.splashed)}`,
  itAndLoseEnergy: (p) => `او و ${p.others} ${p.amount} انرژی از دست می${Z}دهند`,
  bearerFoesFoesOtherFoes: (p) => (p.to === "bearer-foes" ? "دشمنان" : "دیگر دشمنان"),
  inTheAreaSufferItToo: (p) => `${p.who} در محدوده هم دچار آن می${Z}شوند`,
  ifASpellItThatSkill: (p) => (p.spellsOnly ? "اگر طلسم باشد، آن طلسم" : "آن مهارت"),
  takesThisSkillSSlotForSeconds: (p) =>
    `${p.which} به مدت ${p.seconds} ثانیه جای این مهارت را می${Z}گیرد`,
  youEnterTheSameStance: () => `وارد همان موضع می${Z}شوی`,
  youLoseEnergyOrThisEnds: (p) => `${p.amount} انرژی از دست می${Z}دهی، وگرنه این تمام می${Z}شود`,
  thatAttackIsInterrupted: (p) => `${p.when}، آن حمله قطع می${Z}شود`,
  takes: (p) => `${p.when}، ${p.dealt} می${Z}بیند`,
  bearerFatalDamageNegatedAnd: (p) => (p.on === "bearer-fatal-damage-negated" ? "و" : `${p.when}،`),
  theFoeWhoDealtItTakesDamage: (p) =>
    p.then === "و"
      ? `و دشمنی که آن را وارد کرده ${p.amount} ${damageNoun(p.type)} می${Z}بیند`
      : `${p.then} دشمنی که آن را وارد کرده ${p.amount} ${damageNoun(p.type)} می${Z}بیند`,
  thatAttackerIsHealedFor: (p) => `${p.when}، آن مهاجم ${p.amount} درمان می${Z}شود`,
  bearerGainsEnchantmentEnchantmentHexOrEnchantment: (p) =>
    p.on === "bearer-gains-enchantment" ? "افسون" : "نفرین یا افسون",
  theCasterOfThatTakesDamage: (p) =>
    `${p.when}، اجراکنندهٔ آن ${p.gained} ${p.amount} ${damageNoun(p.type)} می${Z}بیند`,
  theHealerTakesDamage: (p) => `${p.when}، درمانگر ${p.amount} ${damageNoun(p.type)} می${Z}بیند`,
  ofThatTarget: (p) => `${aroundTail(p.upTo, "آن هدف")} ${p.what}${p.paid}`,
  healsItsCasterFor: (p) => `${p.when}، اجراکننده را ${p.amount} درمان می${Z}کند`,
  itsCasterGainsEnergy: (p) => `${p.when}، اجراکننده ${p.amount} انرژی ${IT_GAINS}`,
  theNextSkillYouUseItUses: (p) =>
    `شارژ مهارت بعدی${Z}ای که ${p.bearerIsCaster ? `به کار می${Z}بری` : `به کار می${Z}برد`} ${p.seconds} ثانیه بیشتر طول می${Z}کشد`,
  itsCasterStealsHealth: (p) => `${p.when}، اجراکننده ${p.amount} سلامتی می${Z}دزدد`,
  theNearestOfTakes: (p) => `نزدیک‌ترینِ ${p.allies} ${TAKES_ONE}`,
  take: (p) => `${p.allies} ${TAKES_MANY}`,
  upToTake: (p) => `حداکثر ${countedSide(p.maxTargets, p.allies)} ${TAKES_MANY}`,
  composedAlliesText: (p) => `${p.allies}: ${p.text}`,
  onAFoe: (p) =>
    p.when.includes("مهارتی به کار")
      ? p.when.replace("مهارتی به کار", "مهارتی روی یک دشمن به کار")
      : `${p.when} روی یک دشمن`,
  adjacentToYou: () => "مجاور تو",
  withinAroundYou: (p) => aroundYou(p.area ?? `در شعاع ${p.radius}`),
  otherAdjacentToYouWithinAroundYou: (p) =>
    `${p.includesCentre === true ? SPLASH_SIDE[p.hits] : others(SPLASH_SIDE[p.hits])} ${p.value}`,
  takeDamage4: (p) => `${p.yours}، ${p.reached} ${p.amount} ${damageNoun(p.type)} می${Z}بینند`,
  composedYoursReachedText: (p) => `${p.yours}، ${p.reached}: ${p.text}`,
  composedBearerIsCasterSaid: (p) =>
    p.bearerIsCaster ? yourCondition(p.said) : p.said.replace(/^اگر هدف/, "اگر او"),
  composedWhenConditionText: (p) => `${p.when}، ${p.condition}: ${p.text}`,
  bearer: (p) => (p.target === "bearer" ? p.bearer : p.text),
  nextAttackSkill: (p) => `مهارت حملهٔ بعدی: ${p.statusName} ${p.durationSeconds}`,
  nextAttackSkill2: (p) => `مهارت حملهٔ بعدی: ${p.text}`,
  skillTargetAroundItsTarget: (p) => (p.at === "skill-target" ? " (اطراف هدف آن)" : ""),
  withYourNext: (p) => `با ${yourNextOf(p.next)}${p.around}: ${p.text}`,
  costsCostEnergy: (p) => `${p.energyBase} انرژی هزینه ${p.one ? "دارد" : "دارند"}`,
  costsCostLessEnergy: (p) => `${p.energyPercentOff} انرژی کمتر هزینه ${p.one ? "دارد" : "دارند"}`,
  costsCostLessEnergyMinimum: (p) =>
    `${p.energyDiscount} انرژی کمتر هزینه ${p.one ? "دارد" : "دارند"} (دست‌کم ${p.energyFloor})`,
  costsCostMoreEnergy: (p) => `${p.energySurcharge} انرژی بیشتر هزینه ${p.one ? "دارد" : "دارند"}`,
  castsCastInstantly: (p) => `فوراً اجرا ${p.one ? `می${Z}شود` : `می${Z}شوند`}`,
  castsCastFaster: (p) =>
    `${p.activationMultiplier} سریع‌تر اجرا ${p.one ? `می${Z}شود` : `می${Z}شوند`}`,
  takesTakeAsLongToCast: (p) => `اجرایشان ${p.activationMultiplier} برابر طول می${Z}کشد`,
  castsCastFaster2: (p) =>
    `${p.activationSecondsLess} سریع‌تر اجرا ${p.one ? `می${Z}شود` : `می${Z}شوند`}`,
  rechargesRechargeFaster: (p) =>
    `${p.rechargeFaster} سریع‌تر شارژ ${p.one ? `می${Z}شود` : `می${Z}شوند`}`,
  rechargesRechargeSlower: (p) =>
    `${p.rechargeSlower} کندتر شارژ ${p.one ? `می${Z}شود` : `می${Z}شوند`}`,
  lastsLastLongerShorter: (p) =>
    `${p.durationMultiplier} ${p.durationMultiplier2 > 1 ? "بیشتر" : "کمتر"} دوام ${p.one ? `می${Z}آورد` : `می${Z}آورند`}`,
  healsHealLessMoreNotTheDivine: (p) =>
    `${p.value} ${p.healMultiplier < 1 ? "کمتر" : "بیشتر"} درمان ${p.one ? `می${Z}کند` : `می${Z}کنند`}${p.sparesDivineFavor ? "، اما نه پاداش لطف الهی" : ""}`,
  isAreNotEasilyInterrupted: (p) => `به${Z}آسانی قطع ${p.one ? `نمی${Z}شود` : `نمی${Z}شوند`}`,
  overcastYouBy: (p) => `${p.overcastPerUse} اضافه‌بار به تو می${Z}دهد`,
  andAttack: (p) =>
    `حملهٔ ${p.chainRoles
      .replace(/\boff-hand\b/g, CHAIN_WORD["off-hand"])
      .replace(/\bdual\b/g, CHAIN_WORD.dual)
      .replace(/\blead\b/g, CHAIN_WORD.lead)}`,
  attackSkillSkill: (p) =>
    p.weapon !== undefined
      ? `مهارت حملهٔ ${WEAPON_WORD[p.weapon]}`
      : p.type === undefined
        ? "مهارت"
        : spaced(p.type),
  hexHexesS: (p) => `${KIND_OPEN}${p.one ? p.kind : plural(p.kind)}${KIND_CLOSE}`,
  thatTargetsAFoeThatTargetA: (p) =>
    p.one ? `که دشمنی را هدف می${Z}گیرد` : `که دشمنی را هدف می${Z}گیرند`,
  thatTargetsYouThatTargetYou: (p) =>
    p.one ? `که تو را هدف می${Z}گیرد` : `که تو را هدف می${Z}گیرند`,
  halfRanged: () => "نیم‌برد",
  notFlashEnchantments: (p) => (p.notFlash ? " (نه افسون‌های آنی)" : ""),
  whileHoldingAnItem2: (p) => (p.whileHoldingItem ? "تا وقتی آیتمی در دست داری، " : ""),
  nextNext: (p) => {
    const whose = p.whose.replace(WHOSE_END, "").trim();
    const next = p.one ? "دفعهٔ بعد،" : `در ${p.uses} بار بعدی،`;
    return `${whose === "" ? "" : `${whose} `}${next} ${WHOSE_END}`;
  },
  cannotBeInterrupted: () => `قطع نمی${Z}شود`,
  cannotBeBlocked: () => `دفع نمی${Z}شود`,
  costsLessEnergy: (p) => `${p.energyDiscount} انرژی کمتر هزینه دارد`,
  castsInstantly: () => `فوراً اجرا می${Z}شود`,
  rechargesInstantly: () => `فوراً شارژ می${Z}شود`,
  s2: (p) => `${p.value} ثانیه`,
  takesSLongerToRecharge: (p) => `شارژش ${p.extraRechargeSeconds} بیشتر طول می${Z}کشد`,
  yourNextAnd: (p) => `${yourNextOf(p.NEXT_SKILL_KIND)} ${p.does}`,
  youLoseAllEnergyAsItIs: () => `هنگام اجرای آن همهٔ انرژی${Z}ات را از دست می${Z}دهی`,
  youGainOfItsEnergyCost: (p) => `${p.energyGainOfCost} از هزینهٔ انرژی آن را ${YOU_GAIN}`,
  itRechargesFaster: (p) => `${p.fraction}% سریع‌تر شارژ می${Z}شود`,
  rechargesInstantly2: (p) => `${p.name} فوراً شارژ می${Z}شود`,
  forYourNextSkill: () => `برای مهارت بعدی${Z}ات`,
  ifItIsAAnd: (p) => `اگر ${spaced(p.kind)} باشد: ${p.does}`,
  suffer: (p) => `دچار ${p.sufferedWhat} می${Z}شوند`,
  forWord2: (p) => `${p.statusName} به مدت ${p.durationSeconds} (${p.status})`,
  a: (p) => `یک ${CATEGORY[p.category].one} ${p.owners.trim()}`,
  ifItInterruptsASkill: () => "اگر مهارتی را قطع کند",
  ifThatActionWasASpell: () => "اگر آن کار طلسم بوده باشد",
  ifThatActionWasAnAttack: () => "اگر آن کار حمله بوده باشد",
  ifItKillsTheTarget: () => "اگر هدف را بکشد",
  ifItResurrects: () => "اگر کسی را زنده کند",
  ifASpiritDiedInThisWay: () => "اگر روحی به این شکل مرده باشد",
  ifWasRemoved: (p) => `اگر ${aCategory(p.category)} برداشته شده باشد`,
  ifItRemoves: (p) => `اگر ${aCategory(p.category)} بردارد`,
  ifTargetIsBelowHealth: (p) => `اگر هدف کمتر از ${p.fraction}% سلامتی دارد`,
  ifTargetIsAboveHealth: (p) => `اگر هدف بیش از ${p.fraction}% سلامتی دارد`,
  ifYouHaveLessThanHealth: (p) => `اگر کمتر از ${p.fraction}% سلامتی داری`,
  ifYouHaveLessHealthThanYour: () => "اگر سلامتی‌ات از همدمت کمتر است",
  ifYourPetHasLessHealthThan: () => "اگر سلامتی همدمت از تو کمتر است",
  ifItFollowsOffHandAnOff: (p) => `اگر پس از ${CHAIN_ARTICLED[p.role]} بیاید`,
  ifTargetHas: (p) => `اگر هدف ${p.filteredCategory} دارد`,
  ifTargetHasOr: (p) => `اگر هدف ${p.categories} دارد`,
  ifYouHave: (p) => `اگر ${aCategory(p.category)} داری`,
  ifYouHaveA: (p) => `اگر یک ${CATEGORY[p.category].one} ${p.name} داری`,
  other: (p) => (p.excluding === undefined ? "" : "دیگر "),
  ifYouHaveNo: (p) =>
    `اگر ${p.other === "" ? `هیچ ${CATEGORY[p.category].one}ی` : `${CATEGORY[p.category].one} دیگری`} نداری`,
  ifYouHaveNo2: (p) =>
    `اگر ${p.other === "" ? `هیچ ${CATEGORY[p.category].one} ${p.name}` : `${CATEGORY[p.category].one} ${p.name} دیگری`} نداری`,
  ifTargetIsCastingASpellOr: (p) =>
    p.orChant === true
      ? `اگر هدف در حال اجرای طلسم یا خواندن سرود است`
      : `اگر هدف در حال اجرای طلسم است`,
  ifTargetIsUsingASkill: () => "اگر هدف در حال به کار بردن مهارتی است",
  ifTargetHasNoOtherHex: (p) =>
    `اگر هدف ${p.name.trim() === "" ? "نفرین دیگری" : `نفرین ${p.name.trim()} دیگری`} ندارد`,
  ifTargetIsNotAdjacentToAny: () => "اگر هدف مجاور هیچ متحدی نیست",
  ifTargetIsNotNearAnyAllies: () => "اگر هدف نزدیک هیچ متحدی نیست",
  ifTargetHasNoAlliesWithin: (p) => `اگر هدف هیچ متحدی در شعاع ${p.radius} ندارد`,
  ifTargetIsNearAnyOfYour: () => "اگر هدف نزدیک یکی از متحدانت است",
  ifAnyOfYourAlliesIsWithin: (p) => `اگر یکی از متحدانت در شعاع ${p.radius} از هدف است`,
  ifTargetIsWithinEarshot: () => "اگر هدف در برد شنوایی است",
  ifTargetIsWithinOfYou: (p) => `اگر هدف در شعاع ${p.radius} از تو است`,
  ifTargetIsNotMoving: () => `اگر هدف حرکت نمی${Z}کند`,
  ifTargetIsKnockedDown: () => "اگر هدف نقش زمین است",
  ifTargetIsMoving: () => `اگر هدف حرکت می${Z}کند`,
  ifTargetIsAFoe: () => "اگر هدف دشمن است",
  ifTargetIsMovingFasterThanNormal: () => `اگر هدف سریع‌تر از معمول حرکت می${Z}کند`,
  ifAnyFoeIsKnockedDownIf: (p) =>
    p.knockedDown === true ? `اگر دشمنی ${p.where} نقش زمین است` : `اگر دشمنی ${p.where} است`,
  ifYouHitOrMoreFoes: (p) => `اگر به ${p.atLeast} دشمن یا بیشتر ضربه بزنی`,
  ifNumberOrMore: (p) => `اگر تعداد ${owned(p.countAll)} ${p.atLeast} یا بیشتر است`,
  ifAreNoMoreThan: (p) =>
    `اگر تعداد ${owned(p.countAll)} بیشتر از تعداد ${owned(p.countAll2)} نیست`,
  ifTargetHas2: (p) => `اگر هدف دچار ${p.statusName} است`,
  ifTargetDoesNotHave: (p) => `اگر هدف دچار ${p.statusName} نیست`,
  ifYouHaveMoreEnergyThanTarget: () => "اگر انرژی‌ات از هدف بیشتر است",
  ifYouHaveLessThanEnergy: (p) => `اگر کمتر از ${p.amount} انرژی داری`,
  ifYouAreOvercast: () => "اگر اضافه‌بار داری",
  ifYouWield: (p) => `اگر ${NEEDED_WEAPON[p.weapon]} در دست داری`,
  ifYouHoldAShield: () => "اگر سپر در دست داری",
  ifYouAreHoldingAnItem: () => "اگر آیتمی در دست داری",
  ifTargetHasLessHealthThanYou: () => "اگر هدف سلامتی کمتری از تو دارد",
  ifTargetHasMoreHealthThanYou: () => "اگر هدف سلامتی بیشتری از تو دارد",
  ifTargetIsAttacking: () => `اگر هدف حمله می${Z}کند`,
  ifTargetIsNotAttacking: () => `اگر هدف حمله نمی${Z}کند`,
  ifTargetIsCastingASpellOr2: () => `اگر هدف طلسم اجرا می${Z}کند یا حمله می${Z}کند`,
  ifTargetIsASummonedCreature: () => "اگر هدف موجودی احضارشده است",
  ifNoSpiritIsWithinOfYou: (p) => `اگر هیچ روحی ${withinOfYou(p.radius, p.radius2)} نیست`,
  ifASpiritIsWithinOfYou: (p) => `اگر روحی ${withinOfYou(p.radius, p.radius2)} هست`,
  ifYouControlOrFewerS: (p) => `اگر ${p.count} ${spaced(p.creature)} یا کمتر در اختیار داری`,
  ifASpiritOrACorpseIs: (p) => `اگر روح یا جسدی ${withinOfYou(p.radius, p.radius2)} هست`,
  ifAnAllyIsDeadWithin: (p) => `اگر متحدی ${within(p.radius, p.radius2)} مرده است`,
  ifTargetIsNearACorpseOr: () => "اگر هدف نزدیک جسدی است یا همدمش مرده است",
  ifTargetIsWithinOfACorpse: (p) => `اگر هدف در شعاع ${p.radius} از جسدی است یا همدمش مرده است`,
  composedType: (p) => (p.type === undefined ? "" : typeWord(p.type)),
  healthForEachAllyMax: (p) => `، +${p.amount} سلامتی به ازای هر متحد ${p.area} (حداکثر ${p.max})`,
  allPartyMembers: () => "همهٔ اعضای گروه",
  allItsPartyMembers: () => "همهٔ اعضای گروهش",
  allAlliedMinions: () => "همهٔ نوکرهای متحد",
  yourOtherMinions: () => "دیگر نوکرهایت",
  within2: (p) => `${p.Who} ${p.area ?? `در شعاع ${p.radius}`}`,
  adjacent: (p) => `${p.who} مجاور`,
  nearby: (p) => `${p.who} در نزدیکی`,
  within3: (p) => (p.area === undefined ? `${p.Who} در شعاع ${p.radius}` : `${p.Who} ${p.area}`),
  loseThatSame: (p) => `همان ${CATEGORY[p.category].one} را از دست می${Z}دهند`,
  loseAllAll: (p) => `همهٔ ${categoryNoun("all", p.category)} را از دست می${Z}دهند`,
  onThem: () => `روی آن${Z}ها`,
  loseOneForEachOnThem: (p) =>
    `به ازای ${eachOf(p.countEach)} یک ${CATEGORY[p.category].one} از دست می${Z}دهند`,
  lose: (p) =>
    p.count === "all"
      ? `همهٔ ${categoryNoun("all", p.category)} را از دست می${Z}دهند`
      : `${p.count} ${categoryNoun(p.count2, p.category)} از دست می${Z}دهند`,
  enchantmentAnA: (p) => (p.onlyBearing === undefined ? "" : "یک"),
  with4: (p) => (p.onlyBearing === undefined ? "" : ` دارای ${aCategory(p.onlyBearing)}`),
  usingSkills: (p) =>
    p.onlyUsing === undefined ? "" : ` که ${plural(typeName(p.onlyUsing))} به کار می${Z}برند`,
  dead: (p) => (p.dead === true ? `${p.living} مرده` : p.living),
  targetAndCasterAroundYouCasterAround: (p) =>
    `${p.includesCentre === true ? `هدف و ${p.reached}` : p.reached}${p.around === "caster" ? " اطراف تو" : ""}${p.alsoAround === "caster" ? " اطراف هدف و تو" : ""}${p.bearing}${p.using}${p.onlyIf}`,
  upTo3: (p) => `حداکثر ${countedSide(p.maxTargets, p.who)}`,
  inItsRange: () => "در برد آن",
  inTheArea: () => "در محدوده",
  foes: () => "دشمنان",
  allEveryoneYouAndAlliesAllies: (p) =>
    p.affects === "all" ? "همه" : p.includesCaster ? "تو و متحدان" : "متحدان",
  enemiesFoesAllEveryoneYouAndAllies: (p) => `${p.value} ${within(p.radius, p.radius2)}`,
  whenSprung: () => "وقتی فعال شود",
  after: (p) => `پس از ${seconds(p.delaySeconds)}`,
  everyFor: (p) => `هر ${seconds(p.everySeconds)} به مدت ${seconds(p.count)}`,
  whenItEnds: (p) => `وقتی تمام شود، برای ${p.whom}: `,
  springsByItselfAsItsTimeRuns: () => `وقتی زمانش تمام شود، خودبه‌خود فعال می${Z}شود`,
  composedWhoText: (p) => `${p.who}: ${p.text}`,
  composedEndingText: (p) => `${p.ending}${p.text}`,
  composedConditionText: (p) => `${p.condition}: ${p.text}`,
  itsAttacksDealDamage: (p) => `حمله${Z}هایش ${p.magnitude} آسیب وارد می${Z}کنند`,
  thisSpiritLosesHealth: (p) => `این روح ${p.magnitude} سلامتی از دست می${Z}دهد`,
  composedCondition: (p) => `${p.condition}: `,
  itsAttacks: (p) => `حمله${Z}هایش: ${p.when}${p.what}`,
  health3: (p) => `${p.health} سلامتی`,
  health4: (p) => `${p.health} سلامتی (${p.health2})`,
  level: (p) => `سطح ${p.marked}، `,
  lastsSeconds: (p) => `، ${p.durationSeconds} ثانیه دوام می${Z}آورد`,
  composedCountNameLevelTextHealthTextLasts: (p) =>
    `${p.count} ${creature(p.name)} (${p.levelText}${p.healthText}${p.lasts})`,
  itsAttacksDealDamage2: (p) => `حمله${Z}هایش ${p.value} آسیب وارد می${Z}کنند`,
  onlyOneAtATimeANew: () => `هر بار فقط یکی: تازه${Z}وارد قبلی را می${Z}کشد`,
  leavesCorpseCorpsesWhenItDies: (p) => `وقتی می${Z}میرد، ${p.corpses} جسد به جا می${Z}گذارد`,
  whenItDiesStandsUpInIts: (p) => `وقتی می${Z}میرد، ${p.text} به جای آن برمی‌خیزد`,
  listSemicolon: () => "؛ ",
  inItsRange2: (p) => AREA_TEXT.get(p.radius) ?? "در برد آن",
  composedAffectsWhere: (p) => `${AURA_WHO[p.affects]} ${p.where}`,
  whenItDiesUnderHealthBeginFor: (p) =>
    `وقتی می${Z}میرد، ${p.who} با سلامتی کمتر از ${p.below} به مدت ${p.duration} ثانیه دچار ${p.statusName} می${Z}شوند`,
  whenItDiesDeadPartyMembersAre: (p) =>
    `وقتی می${Z}میرد، اعضای مردهٔ گروه ${p.where} با ${p.health}% سلامتی و بدون انرژی زنده می${Z}شوند`,
  damageTakeDamageAreHealedForHealth: (p) =>
    p.effect === "damage" ? `${p.amount} آسیب می${Z}بینند` : `${p.amount} سلامتی درمان می${Z}شوند`,
  max: (p) => ` (حداکثر ${p.max})`,
  whenItDiesPerSecondItLived: (p) =>
    `وقتی می${Z}میرد: ${p.who} به ازای هر ثانیه که زنده بود ${p.what}${p.max}`,
  everySecondsHealsTheMostHurtNon: (p) =>
    `هر ${p.everySeconds} ثانیه: زخمی‌ترین متحد ${p.where} را که روح نیست ${p.heal} سلامتی درمان می${Z}کند`,
  whenANonSpiritDiesInIts: () => `وقتی موجودی که روح نیست در برد آن می${Z}میرد`,
  nearby2: (p) => AREA_TEXT.get(p.radius) ?? "در نزدیکی",
  itsConditionsSpreadToEachNonSpirit: (p) =>
    `${p.when}، عارضه${Z}هایش به هر موجود ${p.where} که روح نیست و عارضه دارد سرایت می${Z}کند`,
  eachOfItsTypeInItsRange: (p) =>
    `${p.when}، هر موجود هم${Z}نوع آن در بردش که کمتر از ${p.below} سلامتی دارد ${p.damage} آسیب می${Z}بیند`,
  holdingAnItem: (p) => (p.onlyWhileHoldingItem ? " که آیتمی در دست دارند" : ""),
  composedWhoWhereHoldingStatus: (p) => `${p.who} ${p.where}${p.holding}: ${p.status}`,
  perFoeHit: (p) => (p.perTarget === undefined ? "" : " به ازای هر دشمنی که ضربه بخورد"),
  forEachMeleeAttackSkillOnYour: (p) =>
    ` به ازای هر مهارت حملهٔ تن‌به‌تن روی نوارت (حداکثر ${p.max})`,
  withinEarshot: (p) => (p.area === EARSHOT ? EARSHOT : p.area),
  forEverySummonedCreatureYouControlMaximum: (p) =>
    ` به ازای هر موجود احضارشده${Z}ای که ${p.where} در اختیار داری (حداکثر ${p.max} انرژی)`,
  composedZeroAloneEachText: (p) => (p.zero ? fill(p.alone, p.each) : `${p.text}، +${p.each}`),
  maximum: (p) => ` (حداکثر ${p.max})`,
  forEach: (p) => `به ازای ${eachOf(p.countEach)}${p.max}`,
  pointOfEnergyGained: () => "واحد انرژی به‌دست‌آمده",
  pointOfEnergyRestrictedByOvercast: () => "واحد انرژی که اضافه‌بار بسته است",
  skillDisabledInThisWay: () => "مهارتی که به این شکل غیرفعال شود",
  orCasterOnYou: (p) => `${categoryIds(p.categories)} ${p.on === "caster" ? "روی تو" : p.onTarget}`,
  ofYourRecharging: (p) => `یک از ${ownedKind(p.rechargingSkillsNoun)} تو که در حال شارژ است`,
  pointOfEnergyCasterYouHaveThey: (p) => `واحد انرژی که ${p.on === "caster" ? "داری" : "دارد"}`,
  orRemoved: (p) => `${categoryIds(p.categories)} برداشته‌شده`,
  orLost: (p) => `${categoryIds(p.categories)} ${p.name} ازدست‌رفته`,
  enchantmentYouAreMaintaining: () => `افسونی که پایدار نگه می${Z}داری`,
  secondItWasInEffect: () => "ثانیه‌ای که اثر داشت",
  foeKnockedDown: () => "دشمن زمین‌خورده",
  youHaveEquipped: (p) => `${spaced(p.type)} روی نوارت`,
  adrenalineSkillTheyHave: () => "مهارت آدرنالینی که دارد",
  foeHit: () => "دشمن ضربه‌خورده",
  within4: (p) => `${p.perCountNoun} ${within(p.radius, p.radius2)}`,
  attacksSkillsS: (p) =>
    OWNED_KIND +
    (p.weapon !== undefined
      ? weaponAttacks(p.weapon)
      : p.type === undefined
        ? `مهارت${Z}ها`
        : plural(spaced(p.type))),
  casterYourTargetS: (p) => (p.on === "caster" ? `${OWNER}تو` : `${OWNER}هدف`),
  s3: (p) => p.perCountNoun,
  pointOfOvercast: () => "واحد اضافه‌بار",
  skillDisabled: () => "مهارت غیرفعال",
  rechargingSkill: () => "مهارت در حال شارژ",
  pointOfEnergy: () => "واحد انرژی",
  removedOr: (p) => `${categoryIds(p.categories)} برداشته‌شده`,
  removedOr2: (p) => `${categoryIds(p.categories)} ${p.name} برداشته‌شده`,
  maintainedEnchantment: () => "افسون پایدار",
  secondHeld: () => "ثانیه‌ای که نگه داشته شود",
  adrenalineSkill: () => "مهارت آدرنالینی",
  deadAlly: () => "متحد مرده",
  knockedDownFoeFoe: (p) => (p.knockedDown === true ? "دشمن زمین‌خورده" : "دشمن"),
  ally: () => "متحد",
  neverAbove: (p) => `، هرگز بیش از ${p.upTo}`,
  forEachRemoved: (p) =>
    p.toTarget === true || p.perRemoved === undefined
      ? ""
      : ` به ازای هر ${CATEGORY[p.perRemoved].one} برداشته‌شده`,
  perPointLost: (p) => (p.perEnergyLost === undefined ? "" : " به ازای هر واحد ازدست‌رفته"),
  armorPenetration: (p) => ` (${p.armorPenetration}% نفوذ در زره)`,
  dealsDamage2: (p) =>
    `${p.magnitude} ${damageNoun(p.type)}${p.perPointLost} وارد می${Z}کند${p.penetration}`,
  deals: () => `${SLOT} وارد می${Z}کند`,
  damage2: (p) => ` ${damageNoun(p.type)}`,
  composedCountedConditionAmount: (p) => `${p.counted}؛ ${p.condition}: +${p.amount}`,
  gainHealthEqualToThisSpellS: () => `به اندازهٔ پاداش لطف الهی این طلسم سلامتی ${YOU_GAIN}`,
  healsIfRelievedOf: (p) => `اگر از ${p.name} رها شود، ${p.amount} درمان می${Z}کند`,
  healsForOfYourCurrentHealthMaximum: (p) =>
    `به اندازهٔ ${p.magnitude} از سلامتی فعلی${Z}ات درمان می${Z}کند (حداکثر ${p.max} سلامتی)`,
  youGainHealth: (p) => `${p.amount} سلامتی ${YOU_GAIN}`,
  yourPetGainsHealth: (p) => `همدمت ${p.amount} سلامتی ${IT_GAINS}`,
  ownerHealsItsOwnerForHealsFor: (p) =>
    p.recipient === "owner"
      ? `صاحبش را ${p.amount} درمان می${Z}کند`
      : `${p.amount} درمان می${Z}کند`,
  healsForEachRemovedHealsForEach: (p) =>
    p.perRemoved !== undefined
      ? `به ازای هر ${CATEGORY[p.perRemoved].one} برداشته‌شده ${p.amount} درمان می${Z}کند`
      : p.perDestroyedSpirit === true
        ? `به ازای هر روح نابودشده ${p.amount} درمان می${Z}کند`
        : p.perEnergyLost === true
          ? p.recipient === "caster"
            ? `به ازای هر واحد انرژی ازدست‌رفته ${p.amount} درمان می${Z}شوی`
            : `به ازای هر واحد انرژی ازدست‌رفته ${p.amount} درمان می${Z}کند`
          : p.perUsedSkillEnergy === true
            ? `به اندازهٔ ${p.magnitude} از هزینهٔ انرژی طلسم درمان می${Z}کند`
            : p.value,
  casterYouGainHeals: (p) =>
    p.recipient === "caster" ? `${SLOT} ${YOU_GAIN}` : `${SLOT} درمان می${Z}کند`,
  health5: () => " سلامتی",
  casterOnTargetFoeOnThem: (p) => (p.recipient === "caster" ? "روی دشمن هدف" : `روی آن${Z}ها`),
  underHealth: (p) => `، زیر ${p.onlyBelowHealthFraction}% سلامتی`,
  gainOfTheSkillSBaseEnergy: (p) => `${p.magnitude} از هزینهٔ پایهٔ انرژی مهارت را ${YOU_GAIN}`,
  targetGainsOwnerYouGainGain: (p) =>
    p.toTarget === true ? `هدف ${SLOT} ${IT_GAINS}` : `${SLOT} ${YOU_GAIN}`,
  energy5: (p) =>
    fill(
      p.gains,
      `${p.magnitude} انرژی${p.perPointLost}${p.perFoeHit}${p.perOwnCreature}${p.perRemoved}`,
    ),
  energy6: () => " انرژی",
  gain2: () => `${SLOT} ${YOU_GAIN}`,
  onTargetFoe: () => "روی دشمن هدف",
  strikeStrikesOfAdrenalineAdrenaline: (p) =>
    p.units ? `${p.magnitude} ضربهٔ آدرنالین` : `${p.magnitude} آدرنالین`,
  youGain2: () => `${YOU_GAIN}:`,
  targetTargetGainsGain: (p) => (p.recipient === "target" ? `هدف ${IT_GAINS}:` : `${YOU_GAIN}:`),
  strikesOfAdrenaline: () => " ضربهٔ آدرنالین",
  targetRegainsAllEnergy: () => `هدف همهٔ انرژی${Z}اش را بازمی‌یابد`,
  casterYouLoseTargetLoses: (p) =>
    p.on === "caster" ? `${SLOT} از دست می${Z}دهی` : `هدف ${SLOT} از دست می${Z}دهد`,
  energy7: (p) => fill(p.who, `${p.magnitude} انرژی`),
  stealsUpToEnergy: (p) => `تا ${p.magnitude} انرژی می${Z}دزدد`,
  stealsUpToHealth: (p) => `تا ${p.magnitude} سلامتی می${Z}دزدد`,
  youStealHealth: (p) => `${p.magnitude} سلامتی می${Z}دزدی`,
  youSacrificeOfYourMaximumHealth: (p) =>
    `${p.percentOfMax}% از حداکثر سلامتی${Z}ات را قربانی می${Z}کنی`,
  targetFoeLosesHealth: (p) => `دشمن هدف ${p.magnitude} سلامتی از دست می${Z}دهد`,
  targetFoeLoses: () => `دشمن هدف ${SLOT} از دست می${Z}دهد`,
  youLoseHealth: (p) => `${p.magnitude} سلامتی از دست می${Z}دهی`,
  forEachEnchantmentRemoved: (p) => `به ازای هر افسون ${p.whose} برداشته‌شده، ${p.lose}`,
  loseAllButHealth: (p) => `همهٔ سلامتی${Z}ات جز ${p.magnitude} را از دست می${Z}دهی`,
  transferOfYourConditionsToFoes: (p) =>
    `${p.magnitude} از عارضه${Z}هایت را به ${p.foesWithin} منتقل می${Z}کند`,
  max2: (p) => (p.maxSeconds === undefined ? "" : ` (حداکثر ${seconds(p.maxSeconds)})`),
  withTheTimeEachHasLeft: () => "هر کدام با زمانی که برایش مانده",
  withMoreTime: (p) => `با ${p.extend}% زمان بیشتر${p.max}`,
  foesGetTheTargetSConditionsWith: (p) =>
    `${p.foesWithin} عارضه${Z}های هدف را می${Z}گیرند، ${p.value}`,
  loseYourHealthHealForOfIt: (p) =>
    `${share(p.fractionOfCurrent)} از سلامتی${Z}ات را از دست می${Z}دهی؛ ${p.magnitude}% آن را درمان می${Z}شوی`,
  whoeverOfYouAndTargetFoeHas: () =>
    `هر کدام از تو و دشمن هدف که سلامتی بیشتری دارد، نیمی از تفاوت را از دست می${Z}دهد؛ دیگری همان مقدار را به دست می${Z}آورد`,
  stacksOnceForEachOnThem: (p) =>
    `. به ازای ${eachOf(p.countEach)} یک بار روی هم انباشته می${Z}شود`,
  stacksOnceForEachOnThem2: (p) => p.status + p.value,
  forWord3: (p) => `به مدت ${p.durationSeconds}: ${p.what}`,
  forEachHexRemoved: (p) => ` به ازای هر نفرین ${p.name} برداشته‌شده)`,
  stackingOnceForEachOnThem: (p) => `، به ازای ${eachOf(p.countEach)} یک بار انباشته`,
  appliesCasterToYouForUntilIt: (p) =>
    `${p.on === "caster" ? "به تو " : ""}${p.statusName} را ` +
    (p.ends ? `به مدت ${p.statusDuration} ` : "تا پایانش ") +
    `اعمال می${Z}کند (${p.status}` +
    p.value +
    p.value2,
  composedStatusNameDurationSeconds: (p) => `${p.statusName} (${p.durationSeconds})`,
  appliesOneOfAtRandom: (p) => `یکی از این${Z}ها را به تصادف اعمال می${Z}کند: ${p.choices}`,
  maintainedCasterOnYouEnergyRegenerationWhile: (p) =>
    `پایدار${p.on === "caster" ? " روی تو" : ""}: −1 بازیابی انرژی تا وقتی دوام دارد. ` +
    `${p.what}.`,
  losesThatSame: (p) => `همان ${CATEGORY[p.category].one} را از دست می${Z}دهد`,
  casterLoseRemoves: (p) => (p.from === "caster" ? `از دست می${Z}دهی:` : `برمی${Z}دارد:`),
  oneForEachRemovedMax: (p) =>
    `به ازای هر ${CATEGORY[p.category2].one} برداشته‌شده یک ${CATEGORY[p.category].one} (حداکثر ${p.max}) ${p.verb.replace(/:$/, "")}`,
  oneForEachOnTarget: (p) =>
    `به ازای ${eachOf(p.countEach)} یک ${CATEGORY[p.category].one} ${p.verb.replace(/:$/, "")}`,
  lose2: (p) =>
    p.count === "all"
      ? `همهٔ ${categoryNoun("all", p.category)}${p.whose.trim() === "" ? "" : ` ${p.whose.trim()}`} را از دست می${Z}دهی`
      : `${p.count} ${categoryNoun(p.count2, p.category)}${p.whose.trim() === "" ? "" : ` ${p.whose.trim()}`} از دست می${Z}دهی`,
  endsTheTargetSStance: () => `به موضع هدف پایان می${Z}دهد`,
  forEachSpiritWithinOfIt: (p) =>
    ` به ازای هر روح ${AREA_AROUND_TARGET.get(p.near) ?? `در شعاع ${p.near2} از هدف`}`,
  numberUpTo: (p) => (typeof p.count === "number" && p.count > 1 ? "تا " : ""),
  and4: (p) => (p.orCategory === undefined ? "" : ` و ${categoryNoun(p.count, p.orCategory)}`),
  removes: (p) =>
    p.count === "all"
      ? `همهٔ ${categoryNoun(p.count2, p.category)}${p.whose.trim() === "" ? "" : ` ${p.whose.trim()}`}${p.and} را${p.perSpirit} برمی${Z}دارد`
      : `${p.upTo}${p.count} ${categoryNoun(p.count2, p.category)}${p.whose.trim() === "" ? "" : ` ${p.whose.trim()}`}${p.and}${p.perSpirit} برمی${Z}دارد`,
  interruptsTheTargetSSpellIfThey: () => `اگر هدف در حال اجرای طلسم باشد، آن را قطع می${Z}کند`,
  interruptsTheTargetSSpellOrChant: () =>
    `اگر هدف در حال اجرای طلسم یا خواندن سرود باشد، آن را قطع می${Z}کند`,
  skillInterruptsTheTargetSSkillIf: (p) =>
    p.only === "skill"
      ? `اگر هدف در حال به کار بردن مهارتی باشد، آن را قطع می${Z}کند`
      : `کار هدف را قطع می${Z}کند: مهارت یا حمله`,
  youAreKnockedDownFor: (p) => `به مدت ${seconds(p.durationSeconds)} زمین می${Z}خوری`,
  knocksDownFor: (p) => `به مدت ${seconds(p.durationSeconds)} زمین می${Z}زند`,
  shadowStepsToTheTarget: () => `با گام سایه نزد هدف می${Z}رود`,
  youAndTheTargetShadowStepTo: () => `تو و هدف با گام سایه جایتان را عوض می${Z}کنید`,
  corpseTeleportsYouToThatCorpseShadow: (p) =>
    p.to === "corpse"
      ? `تو را به آن جسد منتقل می${Z}کند`
      : `با گام سایه به جایی در نزدیکی، درست دور از هدفت، می${Z}رود`,
  health6: (p) => `${p.percent}% سلامتی`,
  upToYourCurrentHealthYourHealth: (p) =>
    p.casterLosesFractionOfCurrent === 0
      ? "تا اندازهٔ سلامتی فعلی‌ات"
      : `سلامتی‌ات (پس از اینکه ${share(p.casterLosesFractionOfCurrent)} از آن را از دست بدهی)`,
  perPartyMemberWithin: (p) => ` به ازای هر عضو گروه ${within(p.radius, p.radius2)}`,
  casterAndTeleportsTheTargetToYou: (p) =>
    p.at === "caster" ? ` و هدف را نزد تو منتقل می${Z}کند` : "",
  returnsTheTargetToLifeWithAnd: (p) =>
    `هدف را با ${p.healthText} و ${p.energy}% انرژی${p.per} زنده می${Z}کند${p.teleport}`,
  returnsEveryDeadAlliedPetToLife: (p) =>
    `همهٔ همدمان مردهٔ متحد ${p.where} را با ${p.health}% سلامتی زنده می${Z}کند`,
  youLoseAllYourRemainingEnergy: () => `همهٔ انرژی باقی‌مانده${Z}ات را از دست می${Z}دهی`,
  youGainFor: (p) =>
    `به مدت ${seconds(p.durationSeconds)} ${p.statusName} ${YOU_GAIN} (${p.status})`,
  yourPetGainsFor: (p) => `همدمت به مدت ${p.duration} ${p.statusName} ${IT_GAINS} (${p.status})`,
  yourPetMovesToYourTargetAnd: () => `همدمت به سوی هدفت می${Z}رود و به آن حمله می${Z}کند`,
  teleportsTargetToYou: () => `هدف را نزد تو منتقل می${Z}کند`,
  destroysTargetAlliedSpirit: () => `روح متحدی را که هدف گرفته${Z}ای نابود می${Z}کند`,
  destroysTargetMinion: () => `نوکری را که هدف گرفته${Z}ای نابود می${Z}کند`,
  nearestSpiritLosesHealthTargetAllyIs: (p) =>
    `نزدیک‌ترین روح ${p.magnitude} سلامتی از دست می${Z}دهد؛ ` +
    `متحدی که هدف گرفته${Z}ای به ازای هر واحد ${p.healPerPoint} درمان می${Z}شود`,
  nearestSpiritLosesAllEnergyYouGain: (p) =>
    `نزدیک‌ترین روح همهٔ انرژی${Z}اش را از دست می${Z}دهد؛ ${p.magnitude}% آن را ${YOU_GAIN}`,
  itsOwnerGainsHealthEqualToThe: () =>
    `صاحبش به اندازهٔ آسیبی که وارد می${Z}کند سلامتی ${IT_GAINS}`,
  destroysEveryAlliedSpiritWithin: (p) =>
    `همهٔ ارواح متحد ${within(p.radius, p.radius2)} را نابود می${Z}کند`,
  thisSkillRecharges: () => `این مهارت ${SLOT} شارژ می${Z}شود`,
  secondsFaster: () => " ثانیه سریع‌تر",
  thisSkillRechargesInstantly: () => `این مهارت فوراً شارژ می${Z}شود`,
  thisSkillRechargesFaster: (p) => `این مهارت ${p.fraction}% سریع‌تر شارژ می${Z}شود`,
  usedSkillThatSkillRechargesInstantlyThis: (p) =>
    p.of === "used-skill" ? `آن مهارت فوراً شارژ می${Z}شود` : `این مهارت فوراً شارژ می${Z}شود`,
  loseAllAdrenaline: () => `همهٔ آدرنالینت را از دست می${Z}دهی`,
  rechargesAllYourOtherSkills: () => `همهٔ دیگر مهارت${Z}هایت را شارژ می${Z}کند`,
  rechargesAllYourStances: () => `همهٔ موضع${Z}هایت را شارژ می${Z}کند`,
  rechargesAllYourOtherSkills2: (p) =>
    `همهٔ دیگر ${p.which === "attack" ? `مهارت${Z}های حمله` : p.which === "signet" ? "مهرها" : plural(spaced(p.which))}یت را شارژ می${Z}کند`,
  rechargesAllYour: (p) => `همهٔ ${yours(p.rechargedKind)} را شارژ می${Z}کند`,
  allOfYourSpiritsDie: () => `همهٔ ارواحت می${Z}میرند`,
  summonsPlusOnePerCorpseExploited: (p) =>
    `${p.text} احضار می${Z}کند` +
    (p.perExploitedCorpse === true ? "، به علاوهٔ یکی به ازای هر جسد مصرف‌شده" : ""),
  setsATrap: () => `تله${Z}ای کار می${Z}گذارد`,
  pulseTargetCreatesASymbolMarksThe: (p) =>
    p.kind === "pulse"
      ? p.anchor === "target"
        ? `نمادی می${Z}سازد`
        : `زمین را نشان می${Z}گذارد`
      : p.anchor === "corpse"
        ? `چاهی می${Z}سازد`
        : `حصاری می${Z}سازد`,
  forSeconds: (p) => {
    const verb = new RegExp(`\\s(\\S*\\s?می${Z}\\S+)$`).exec(p.what);
    return verb === null
      ? `${p.what} ${p.where} به مدت ${p.magnitude} ثانیه`
      : `${p.what.slice(0, verb.index)} ${p.where} به مدت ${p.magnitude} ثانیه ${verb[1] ?? ""}`;
  },
  seconds3: (p) => `${p.magnitude} ثانیه`,
  forEachSignetYouHaveEquipped: (p) =>
    p.perOwnSignet === true ? " به ازای هر مهری که روی نوارت داری" : "",
  allOfTheTargetSSkillsAre: (p) => `همهٔ مهارت${Z}های هدف به مدت ${p.time} غیرفعال می${Z}شوند`,
  theTargetSEliteSkillIsDisabled: (p) => `مهارت نخبهٔ هدف به مدت ${p.time} غیرفعال می${Z}شود`,
  oneOfTheTargetSSpellsAt: (p) =>
    `یکی از طلسم${Z}های هدف به تصادف به مدت ${p.time} غیرفعال می${Z}شود`,
  allOfTheTargetSAttackSkills: (p) =>
    `همهٔ مهارت${Z}های حملهٔ هدف به مدت ${p.time} غیرفعال می${Z}شوند`,
  theInterruptedSkillIsDisabledFor: (p) =>
    `مهارت قطع‌شده به مدت ${p.time}${p.perSignet} غیرفعال می${Z}شود`,
  centreInterruptedHoldingThatSkillHaveIt: (p) =>
    p.which === "centre-interrupted"
      ? `که آن مهارت را دارند، آن را به مدت ${p.time} غیرفعال می${Z}بینند`
      : `آن مهارت و همهٔ مهارت${Z}های هم${Z}ویژگی آن به مدت ${p.time} غیرفعال می${Z}شوند`,
  thisSkillBecomesTheOneYouRemoved: (p) =>
    `این مهارت به مدت ${p.seconds} ثانیه به همانی که برداشتی تبدیل می${Z}شود`,
  thisSkillBecomesThatRandomSpellSpell: (p) =>
    `این مهارت برای همان مدت به ${p.which === "random-spell" ? "آن طلسم" : "آن مهارت"} تبدیل می${Z}شود`,
  thisSkillBecomesItsTargetSNon: (p) =>
    `این مهارت به مدت ${p.magnitude} ثانیه به مهارت نخبهٔ هدف که کالبد نیست تبدیل می${Z}شود`,
  takeControlOfTargetEnemySpirit: () => `روح دشمنی را که هدف گرفته${Z}ای در اختیار می${Z}گیری`,
  becomeYourMinionsWhileYouBear: (p) => `تا وقتی ${p.name} را داری، نوکرهای تو می${Z}شوند`,
  targetMinionWithAMasterBecomesMasterless: (p) =>
    `نوکر هدفی که صاحب دارد بی‌صاحب می${Z}شود؛ نوکر بی‌صاحب مال تو می${Z}شود و ${p.magnitude} سلامتی درمان می${Z}شود`,
  leadCountsAsALeadAttackCounts: (p) =>
    p.role === "lead" ? "یک حملهٔ آغازین به حساب می‌آید" : "یک حملهٔ دست چپ به حساب می‌آید",
  targetSuffersOvercast: (p) => `هدف ${p.magnitude} اضافه‌بار می${Z}گیرد`,
  thisSkillThisSkillThatSkill: (p) => (p.of === "this-skill" ? "این مهارت" : "آن مهارت"),
  forEachRemoved2: (p) =>
    p.perRemoved === undefined ? "" : ` به ازای هر ${CATEGORY[p.perRemoved].one} برداشته‌شده`,
  takesSecondsLongerToRecharge: (p) =>
    `شارژ ${p.which}${p.each} ${p.magnitude} ثانیه بیشتر طول می${Z}کشد`,
  that: (p) => ` ${p.onlyIf}`,
  ifItStrikesAFoe: (p) => `اگر به دشمنی${p.whom} بخورد: ${p.text}`,
  from: (p) => {
    const verb = new RegExp(`\\s(ن?می${Z}\\S+)$`).exec(p.text);
    return verb === null
      ? `از ${p.from}: ${p.text}`
      : `${p.text.slice(0, verb.index)} از ${p.from} ${verb[1] ?? ""}`;
  },
  takeDamageForEachPointOfEnergy: (p) =>
    `${p.amount} ${damageNoun(p.type)}` +
    (p.perEnergyLost === undefined ? "" : " به ازای هر واحد انرژی ازدست‌رفته") +
    ` می${Z}بینند`,
  areInterruptedAreInterruptedIfCasting: (p) =>
    p.only === undefined ? `قطع می${Z}شوند` : `اگر در حال اجرای طلسم باشند، قطع می${Z}شوند`,
  areKnockedDownForS: (p) => `به مدت ${p.durationSeconds} ثانیه زمین می${Z}خورند`,
  foesFoeCreaturesGain: (p) =>
    p.hits === "foes" || p.hits === "foe-creatures"
      ? p.suffered
      : `${p.sufferedWhat} به دست می${Z}آورند`,
  gainHealthEqualToThisSpellS2: () =>
    `به اندازهٔ پاداش لطف الهی این طلسم سلامتی به دست می${Z}آورند`,
  gain3: (p) => `${healedAmount(p.text)} به دست می${Z}آورند`,
  gainHealth: (p) => `${p.amount} سلامتی به دست می${Z}آورند`,
  loseHealth: (p) => `${p.amount} سلامتی از دست می${Z}دهند`,
  youFromEach: (p) => `از هر کدام: ${p.text}`,
  transferAllTheirConditionsToYou: () => `همهٔ عارضه${Z}هایشان به تو منتقل می${Z}شود`,
  resurrect: (p) =>
    p.kind === "resurrect"
      ? p.text.replace(/^هدف را /, "").replace(new RegExp(`زنده می${Z}کند`), `زنده می${Z}شوند`)
      : p.text,
  and5: (p) => (p.length === 0 ? (p.last ?? "") : `${p.parts} و ${p.last2}`),
  perAlliedMinionsOwnMinionsMinionOne: (p) =>
    `؛ ${p.text} به ازای هر ${p.hits === "allied-minions" || p.hits === "own-minions" ? "نوکر" : "هدف"}`,
  per: (p) => ` به ازای هر ${counted(p.perCountNoun)}`,
  damage3: (p) => `${p.amount} ${damageNoun(p.type)}${p.each}`,
  healHealsEnergy: (p) =>
    p.kind === "heal" ? `${p.amount}${p.each} درمان` : `+${p.amount} انرژی${p.each}`,
  drainsEnergy: (p) => `${p.magnitude} انرژی تخلیه`,
  stealsEnergy: (p) => `${p.magnitude} انرژی دزدی`,
  stealsHealth: (p) => `${p.magnitude} سلامتی دزدی`,
  resurrectsEnergy: (p) => `زنده کردن، ${p.energy}% انرژی`,
  resurrectsHealth: (p) => `زنده کردن، ${p.health}% سلامتی`,
  resurrectsPetsHealth: (p) => `زنده کردن همدمان، ${p.health}% سلامتی`,
  healsOfYourHealth: (p) => `درمان ${p.percent}% از ${share(p.fractionOfCurrent)} سلامتی${Z}ات`,
  balancesHealthWithTargetFoe: () => "هم‌ترازی سلامتی با دشمن هدف",
  allUpTo: (p) => (p.current === p.Infinity ? "همهٔ" : `تا ${p.moving}`),
  andFoesWithinOfIt: (p) =>
    ` و دشمنان ${AREA_AROUND_TARGET.get(p.copyToFoesWithin) ?? `در شعاع ${p.copyToFoesWithin2} از هدف`}`,
  withOfTheirRemainingDurations: (p) => ` با ${p.durationMultiplier}% از مدت باقی‌مانده‌شان`,
  movesConditionsFromFoesWithinOfIt: (p) =>
    `${p.count} عارضه${p.lasting} را از دشمنان ${AREA_AROUND_TARGET.get(p.foesWithin) ?? `در شعاع ${p.foesWithin2} از هدف`} به هدف منتقل می${Z}کند`,
  casterMovesOfYourConditionsToThe: (p) =>
    p.from === "caster"
      ? `${p.count === "همهٔ" ? "همهٔ عارضه‌هایت" : `${p.count} عارضه از عارضه‌هایت`}${p.lasting} را به هدف${p.copies} منتقل می${Z}کند`
      : `${p.count === "همهٔ" ? "همهٔ عارضه‌های هدف" : `${p.count} عارضه از عارضه‌های هدف`}${p.lasting} را به تو منتقل می${Z}کند`,
  youAreHealedForForEach: (p) => `${p.moves}؛ به ازای هر کدام ${p.magnitude} درمان می${Z}شوی`,
  areDisabledForSeconds: (p) => `به مدت ${p.seconds} ثانیه غیرفعال می${Z}شوند`,
  allOfYourSkills: (p) => `همهٔ مهارت${Z}هایت ${p.time}`,
  allOfYourOtherSkills: (p) => `همهٔ دیگر مهارت${Z}هایت ${p.time}`,
  allOfYourOtherNonAttackSkills: (p) => `همهٔ دیگر مهارت${Z}هایت که حمله نیستند ${p.time}`,
  allOfYourOtherAttackSkillsYour: (p) =>
    p.exceptWeapon === undefined
      ? `همهٔ دیگر مهارت${Z}های حمله${Z}ات ${p.time}`
      : `مهارت${Z}های حمله${Z}ات که حملهٔ ${WEAPON_WORD[p.exceptWeapon]} نیستند ${p.time}`,
  allOfYourNonAttackSkills: (p) => `همهٔ مهارت${Z}هایت که حمله نیستند ${p.time}`,
  s4: (p) => plural(typeName(p.type)),
  yourAnd: (p) => `${yours(p.types)} ${p.time}`,
  allOfYourSpells: (p) => `همهٔ طلسم${Z}هایت ${p.time}`,
  allOfYourOther: (p) => `همهٔ ${p.others ? "دیگر " : ""}${yours(p.name)} ${p.time}`,
  exceptAnd: (p) => (p.length === 0 ? "" : ` به${Z}جز ${p.except}`),
  allOfYourNonSkills: (p) => `همهٔ مهارت${Z}هایت که ${p.name} نیستند${p.exceptText} ${p.time}`,
  yourWholeParty: () => "کل گروهت",
  composedAffectsWhere2: (p) => `${AREA_WHO[p.affects]} ${p.where}`,
  radius: (p) => `شعاع ${p.radius}`,
  andAroundYou: (p) => `${TARGET_TEXT[p.target]}، و ${AREA_WHO[p.affects]} ${aroundYou(p.where)}`,
  range: (p) => `برد ${p.range}`,
  upTo4: (p) => `حداکثر ${countedSide(p.maxTargets, p.who)}`,
  withinOfIt: (p) => AREA_AROUND_TARGET.get(p.radius) ?? `در شعاع ${p.radius2} از هدف`,
  and6: (p) => `${TARGET_TEXT[p.target]}، و ${p.count} ${p.where}`,
  rangeRadius: (p) => `برد ${p.range}، شعاع ${p.radius}`,
  free: () => "رایگان",
  adrenaline: (p) => `${p.amount} آدرنالین`,
  composedAmount: (p) => ` (${p.amount})`,
  energy8: (p) => `${p.cost} انرژی${p.base}${p.overcast}`,
  overcast: (p) => `، ${p.overcast} اضافه‌بار`,
  instant: () => "آنی",
  composedActivationBase: (p) => (p.activation === p.base ? p.base : `${p.activation} (${p.base})`),
  dealsNoDamage: () => `آسیبی وارد نمی${Z}کند`,
  dealsOnlyDamageDamage: (p) =>
    p.weaponless
      ? `فقط ${p.bonus} ${damageOf(p.damageType)} وارد می${Z}کند`
      : `+${p.bonus} ${damageOf(p.damageType)}`,
  damage4: (p) => `${p.condition}: +${p.more} آسیب`,
  damageOnThem: (p) => `+${p.amount} آسیب ${p.perCount}`,
  cannotBeBlocked2: () => `دفع نمی${Z}شود`,
  cannotBeBlocked3: (p) => `${p.condition}: دفع نمی${Z}شود`,
  chanceToMissWithOrLess: (p) => `${p.chance}% شانس خطا با ${p.name} ${p.rank} یا کمتر`,
  resultsInACriticalHit: () => "ضربهٔ بحرانی می‌زند",
  resultsInACriticalHit2: (p) => `${p.condition}: ضربهٔ بحرانی می${Z}زند`,
  hitsUpToAdjacentFoesToo: (p) => `به حداکثر ${p.cleaveTargets} دشمن مجاور هم ضربه می${Z}زند`,
  hitsEveryAdjacentFoe: (p) => `${p.condition}: به همهٔ دشمنان مجاور ضربه می${Z}زند`,
  armorPenetration2: (p) => `${p.armorPenetration}% نفوذ در زره`,
  ifBlocked: (p) => `اگر دفع شود: ${p.text}`,
  onACriticalHit: (p) => `با ضربهٔ بحرانی: ${p.text}`,
  ifItFailsToHit: (p) => `اگر خطا برود: ${p.text}`,
  asItIsUsed: (p) => `هنگام به کار بردن: ${p.text}`,
  allYourPreparationsAreRemoved: () => `همهٔ آماده${Z}سازی${Z}هایت برداشته می${Z}شوند`,
  fliesAsFast: (p) => `با ${p.multiplier} برابر سرعت پرواز می${Z}کند`,
  fliesAsFast2: (p) => `${p.condition}: با ${p.multiplier} برابر سرعت پرواز می${Z}کند`,
  only: (p) => `؛ ${p.condition}، فقط 1`,
  eachDealingLessDamage: (p) => `، هر کدام با ${p.value}% آسیب کمتر`,
  strikesTwice: () => `دو بار ضربه می${Z}زند`,
  strikesTimes: (p) => `${p.count} بار ضربه می${Z}زند`,
  shootsArrowsAtOnce: (p) => `${p.count} تیر را هم${Z}زمان پرتاب می${Z}کند${p.weaker}${p.fewer}`,
  whileActivating: (p) => `هنگام فعال‌سازی: ${p.status}`,
  easilyInterrupted: () => `به${Z}آسانی قطع می${Z}شود`,
  failureChanceWithOrLess: (p) => `${p.chance}% احتمال شکست با ${p.name} ${p.rank} یا کمتر`,
  activatesFasterSlower: (p) =>
    `${p.condition}: ${p.value}% ${p.multiplier < 1 ? "سریع‌تر" : "کندتر"} فعال می${Z}شود`,
  healthGainFromDivineFavorIsDoubled: () => `سلامتی حاصل از لطف الهی دو برابر می${Z}شود`,
  projectilesEachCanBeDodged: (p) => `${p.shots} پرتابه: از هر کدام می${Z}توان جاخالی داد`,
  aProjectileAtEachFoeEachCan: (p) =>
    p.spread === true
      ? `یک پرتابه به سوی هر دشمن: از هر کدام می${Z}توان جاخالی داد`
      : `پرتابه: می${Z}توان جاخالی داد`,
  halfTheNormalRange: () => "نصف برد معمول",
  orSacrificesHealthIfNoneIsNear: (p) =>
    `، یا اگر چیزی در نزدیکی نباشد، ${p.elseSacrificePercent}% سلامتی قربانی می${Z}کند`,
  targetExploitsTheCorpseNearestYourTarget: (p) =>
    (p.near === "target"
      ? "از جسدی که نزدیک‌ترین به هدفت است بهره می‌گیرد"
      : p.all === true
        ? `از هر جسد تازه ${within(p.radius, p.radius2)} بهره می‌گیرد`
        : p.pick === "random"
          ? "از جسدی تصادفی بهره می‌گیرد"
          : "از نزدیک‌ترین جسد بهره می‌گیرد") + p.value,
  whileOnYourBarAHealthFights: (p) =>
    `تا وقتی روی نوارت است، ${an(creature(p.name))} (${p.companionHealth} سلامتی) در کنارت می${Z}جنگد`,
  disabledForAfterUse: (p) =>
    `پس از استفاده به مدت ${seconds(p.disabledAfterUseSeconds)} غیرفعال است`,
  takeAllConditionsFromYourAlliesWith: () =>
    "همهٔ عارضه‌های متحدانت را می‌گیری، هر کدام با زمانی که برایش مانده",
  hitOrMiss: (p) => `${p.text}، چه به هدف بخورد چه نخورد`,
  eliteFlash: (p) => {
    const type = TYPE_TEXT[p.type].replace(/\.$/, "");
    const flash = p.flash ? `${type} آنی` : type;
    return `${p.elite ? `${flash} نخبه` : flash}.`;
  },
  moraleBoost: (p) =>
    p.rechargesOnMoraleBoost === true ? "تقویت روحیه" : seconds(p.rechargeSeconds),
  hexHexesS2: (p) => plural(p.kind),
} satisfies DescribeWords as DescribeWords;
