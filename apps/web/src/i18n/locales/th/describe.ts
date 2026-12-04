import { AREA_EARSHOT, EN_WORDS, type DescribeWords } from "@vibewars/game-core";

type Words = DescribeWords;
type Category = Parameters<Words["categoryNoun"]>[1];
type Weapon = Parameters<Words["whileWielding"]>[0]["weapon"];
type DamageKind = Parameters<Words["typeWord"]>[0];
type SkillKind = keyof Words["typeText"];

/* Thai has no letter case, no articles and no plurals: a noun is said the same for one or many. */
const same = (text: string): string => text;

function seconds(value: number): string {
  // Whole seconds read better than "2.0 วินาที"; fractions keep one decimal.
  return Number.isInteger(value) ? `${String(value)} วินาที` : `${value.toFixed(1)} วินาที`;
}

const CATEGORY: Record<Category, string> = {
  condition: "สภาวะผิดปกติ",
  hex: "คำสาป",
  enchantment: "มนตร์เสริม",
  stance: "ท่าต่อสู้",
  preparation: "การเตรียม",
  glyph: "อักขระ",
  shout: "การตะโกน",
  chant: "บทสวด",
  echo: "เอคโค",
  "weapon-spell": "เวทอาวุธ",
  item: "ไอเทม",
  form: "ร่างแปลง",
  "skill-effect": "เอฟเฟกต์สกิล",
  environment: "สภาพแวดล้อม",
};

const SKILL_NOUN: Readonly<Record<string, string>> = {
  attack: "การโจมตี",
  spell: "เวท",
  enchantment: "มนตร์เสริม",
  hex: "คำสาป",
  signet: "ตราผนึก",
  shout: "การตะโกน",
  stance: "ท่าต่อสู้",
  preparation: "การเตรียม",
  glyph: "อักขระ",
  chant: "บทสวด",
  echo: "เอคโค",
  "weapon-spell": "เวทอาวุธ",
  "nature-ritual": "พิธีธรรมชาติ",
  "binding-ritual": "พิธีผูกมัด",
  ward: "เขตป้องกัน",
  well: "บ่อพลัง",
  "item-spell": "เวทไอเทม",
  trap: "กับดัก",
  "pet-attack": "การโจมตีของสัตว์เลี้ยง",
  form: "ร่างแปลง",
  skill: "สกิล",
  elite: "สกิลอีลิท",
  condition: "สภาวะผิดปกติ",
  item: "ไอเทม",
  "skill-effect": "เอฟเฟกต์สกิล",
  environment: "สภาพแวดล้อม",
};

/** A skill type or status category id as its Thai noun. */
function spaced(word: string): string {
  return SKILL_NOUN[word] ?? word.replaceAll("-", " ");
}

/** Category ids that reach a sentence raw, put in Thai. */
function categoryIds(text: string): string {
  return text.replace(
    /\b(skill-effect|weapon-spell|condition|hex|enchantment|stance|preparation|glyph|shout|chant|echo|item|form|environment)\b/g,
    (id) => CATEGORY[id as Category],
  );
}

const DAMAGE: Record<DamageKind, string> = {
  slashing: "ฟัน",
  piercing: "แทง",
  blunt: "ทุบ",
  fire: "ไฟ",
  cold: "เย็น",
  lightning: "สายฟ้า",
  earth: "ดิน",
  chaos: "โกลาหล",
  dark: "มืด",
  holy: "ศักดิ์สิทธิ์",
  shadow: "เงา",
  typeless: "",
};

/** A damage type as the word after "ความเสียหาย": "ไฟ"; typeless damage is not named. */
function typeWord(type: DamageKind): string {
  return DAMAGE[type];
}

/** "ความเสียหายไฟ" from a type, a typeWord, or a raw id ("physical", " holy"). */
function damageOf(kind: string): string {
  const word = kind.trim();
  const named =
    word === "physical"
      ? "กายภาพ"
      : word === "elemental"
        ? "ธาตุ"
        : word in DAMAGE
          ? DAMAGE[word as DamageKind]
          : word;
  return `ความเสียหาย${named}`;
}

const NEEDED_WEAPON: Record<Weapon, string> = {
  axe: "ขวาน",
  sword: "ดาบ",
  hammer: "ค้อน",
  daggers: "กริช",
  scythe: "เคียว",
  spear: "หอก",
  bow: "ธนู",
  melee: "อาวุธระยะประชิด",
};

const WEAPON_WORD: Record<Weapon, string> = {
  axe: "ขวาน",
  sword: "ดาบ",
  hammer: "ค้อน",
  daggers: "กริช",
  scythe: "เคียว",
  spear: "หอก",
  bow: "ธนู",
  melee: "ระยะประชิด",
};

function wielding(weapon: Weapon | undefined): string {
  return weapon === undefined ? "" : ` ขณะถือ${NEEDED_WEAPON[weapon]}`;
}

function weaponAttacks(weapon: Weapon | undefined): string {
  return weapon === undefined ? "การโจมตี" : `การโจมตีด้วย${NEEDED_WEAPON[weapon]}`;
}

/** A weapon or kind that may reach a line raw ("axe", "physical"), put in Thai. */
function weaponKind(word: string | undefined): string {
  if (word === undefined || word === "") {
    return "";
  }
  return word in WEAPON_WORD
    ? WEAPON_WORD[word as Weapon]
    : word === "physical"
      ? "กายภาพ"
      : word === "elemental"
        ? "ธาตุ"
        : word;
}

const CHAIN: Readonly<Record<string, string>> = {
  lead: "นำ",
  "off-hand": "มือรอง",
  dual: "คู่",
};

const chainIds = (text: string): string =>
  text.replace(/\b(lead|off-hand|dual)\b/g, (id) => CHAIN[id] ?? id);

const TYPE_TEXT: Words["typeText"] = {
  attack: "โจมตี",
  spell: "เวท",
  enchantment: "เวทมนตร์เสริม",
  hex: "เวทคำสาป",
  signet: "ตราผนึก",
  shout: "ตะโกน",
  stance: "ท่าต่อสู้",
  preparation: "การเตรียม",
  glyph: "อักขระ",
  chant: "บทสวด",
  echo: "เอคโค",
  "weapon-spell": "เวทอาวุธ",
  "nature-ritual": "พิธีธรรมชาติ",
  "binding-ritual": "พิธีผูกมัด",
  ward: "เวทเขตป้องกัน",
  well: "เวทบ่อพลัง",
  "item-spell": "เวทไอเทม",
  trap: "กับดัก",
  "pet-attack": "โจมตีของสัตว์เลี้ยง",
  form: "ร่างแปลง",
  skill: "สกิล",
};

function typeName(type: SkillKind): string {
  return TYPE_TEXT[type];
}

const TYPE_FIRST: Record<SkillKind, string> = {
  attack: "การโจมตี",
  spell: "เวท",
  enchantment: "มนตร์เสริม",
  hex: "คำสาป",
  signet: "ตราผนึก",
  shout: "การตะโกน",
  stance: "ท่าต่อสู้",
  preparation: "การเตรียม",
  glyph: "อักขระ",
  chant: "บทสวด",
  echo: "เอคโค",
  "weapon-spell": "เวทอาวุธ",
  "nature-ritual": "พิธี",
  "binding-ritual": "พิธี",
  ward: "เขตป้องกัน",
  well: "บ่อพลัง",
  "item-spell": "เวทไอเทม",
  trap: "กับดัก",
  "pet-attack": "การโจมตีของสัตว์เลี้ยง",
  form: "ร่างแปลง",
  skill: "สกิล",
};

/** An attribute scope that may reach a line raw: "primary", "elemental". */
function scope(text: string): string {
  return text.replace(/\bprimary\b/g, "หลัก").replace(/\belemental\b/g, "ธาตุ");
}

const TRIGGER_WHEN: Words["triggerWhen"] = {
  "bearer-casts-spell": "ร่ายเวท",
  "bearer-attacks": "โจมตี",
  "bearer-attack-begins": "โจมตี",
  "bearer-uses-skill": "ใช้สกิล",
  "bearer-applies-hex": "ใส่คำสาป",
  "bearer-hits": "โจมตีโดน",
  "bearer-fails-to-hit": "โจมตีไม่โดน",
  "bearer-takes-physical-damage": "ได้รับความเสียหายกายภาพ",
  "bearer-takes-elemental-damage": "ได้รับความเสียหายธาตุ",
  "bearer-takes-damage": "ได้รับความเสียหาย",
  "bearer-takes-damage-from-foe": "ได้รับความเสียหายหรือถูกดูดชีวิตจากศัตรู",
  "bearer-health-drops-below": "ถูกความเสียหายทำให้พลังชีวิตลดต่ำกว่าเกณฑ์",
  "bearer-fatal-damage-negated": "รอดจากความเสียหายที่ถึงตาย",
  "bearer-hit-by-attack": "ถูกการโจมตีของศัตรู",
  "bearer-targeted-by-foe": "ถูกเวทหรือการโจมตีของศัตรูเล็งเป้า",
  "bearer-healed-by-skill": "ได้รับการรักษาจากสกิล",
  "bearer-blocks-melee": "บล็อกการโจมตีระยะประชิด",
  "bearer-blocks-projectile": "บล็อกการโจมตีด้วยกระสุน",
  "bearer-blocks": "บล็อก",
  "bearer-interrupted": "ถูกขัดจังหวะ",
  "bearer-knocked-down": "ถูกล้ม",
  "bearer-sacrifices-health": "สละพลังชีวิต",
  "bearer-knockdown-prevented": "รอดจากการถูกล้ม",
  "bearer-gains-hex-or-enchantment": "ได้รับคำสาปหรือมนตร์เสริม",
  "bearer-gains-enchantment": "ได้รับมนตร์เสริม",
  "bearer-loses-enchantment": "เสียมนตร์เสริม",
  "bearer-loses-condition": "หายจากสภาวะผิดปกติ",
  "bearer-creates-creature": "สร้างสิ่งมีชีวิต",
  "bearer-gains-condition": "ติดสภาวะผิดปกติใหม่",
  "bearer-chant-or-shout-ends": "มีบทสวดหรือการตะโกนบนตัวมันสิ้นสุดลง",
  "bearer-energy-empty": "พลังงานหมด",
  "bearer-energy-drops-empty": "พลังงานลดเหลือ 0",
  "source-targets-bearer": "ถูกสกิลของคุณเล็งเป้า",
  "source-bearer-apart": "อยู่ห่างจากคุณ",
  "bearer-dies": "ตาย",
  ends: "สิ้นสุด",
  "ends-early": "สิ้นสุดก่อนกำหนด",
  expires: "หมดเวลา",
};

/** A bow-bound trigger of the caster's own: Marksman's Wager's "whenever your arrows hit". */
const ARROWS_WHEN: Words["arrowsWhen"] = {
  "bearer-hits": "ยิงโดน",
  "bearer-fails-to-hit": "ยิงไม่โดน",
};

/** A trigger phrase said to its holder: Thai verbs keep their form, "มัน" becomes "คุณ". */
function secondPerson(phrase: string): string {
  return phrase.replaceAll("มัน", "คุณ");
}

/** A radius table in Thai: the radii are the game's, only the words change. */
function inThai(
  table: ReadonlyMap<number, string>,
  thai: Readonly<Record<string, string>>,
): ReadonlyMap<number, string> {
  return new Map([...table].map(([radius, english]) => [radius, thai[english] ?? english]));
}

const AREA_TEXT = inThai(EN_WORDS.areaText, {
  adjacent: "ที่ประชิด",
  nearby: "ที่อยู่ใกล้เคียง",
  "in the area": "ในพื้นที่",
  "in earshot": "ในระยะได้ยิน",
  "in compass range": "ในระยะเข็มทิศ",
});

const AREA_AROUND_TARGET = inThai(EN_WORDS.areaAroundTarget, {
  "adjacent to it": "ที่ประชิดเป้าหมาย",
  "nearby it": "ที่อยู่ใกล้เป้าหมาย",
  "in the area around it": "ในพื้นที่รอบเป้าหมาย",
  "in earshot of it": "ในระยะได้ยินของเป้าหมาย",
});

const AREA_AROUND_CREATED = inThai(EN_WORDS.areaAroundCreated, {
  "adjacent to that creature": "ที่ประชิดสิ่งมีชีวิตนั้น",
  "near that creature": "ที่อยู่ใกล้สิ่งมีชีวิตนั้น",
  "in earshot of that creature": "ในระยะได้ยินของสิ่งมีชีวิตนั้น",
});

function within(radius: number, radius2: string): string {
  return AREA_TEXT.get(radius) ?? `ภายในระยะ ${radius2}`;
}

const AURA_WHO: Words["auraWho"] = {
  all: "สิ่งมีชีวิตที่ไม่ใช่วิญญาณ",
  allies: "พันธมิตรที่ไม่ใช่วิญญาณ",
  foes: "ศัตรูที่ไม่ใช่วิญญาณ",
};

const AREA_WHO: Words["areaWho"] = {
  enemies: "ศัตรู",
  allies: "พันธมิตร",
  all: "ทุกคน",
};

const SPLASH_SIDE: Words["splashSide"] = {
  foes: "ศัตรู",
  "foe-creatures": "สิ่งมีชีวิตฝ่ายศัตรู",
  "foe-minions": "มินเนียนของศัตรู",
  allies: "พันธมิตร",
  "non-spirit-allies": "พันธมิตรที่ไม่ใช่วิญญาณ",
  party: "สมาชิกปาร์ตี้",
  "own-spirits": "วิญญาณของคุณ",
  "own-minions": "มินเนียนอื่นของคุณ",
  "allied-minions": "มินเนียนฝ่ายพันธมิตร",
};

const TARGET_TEXT: Words["targetText"] = {
  self: "ตัวเอง",
  "single-enemy": "ศัตรูหนึ่งตัว",
  "single-ally": "พันธมิตรหนึ่งคน",
  "single-other-ally": "พันธมิตรอื่นหนึ่งคน",
  "single-any": "เป้าหมายใดก็ได้หนึ่งเป้า",
  "single-dead-ally": "พันธมิตรที่ตายแล้ว",
  "allied-spirit": "วิญญาณฝ่ายพันธมิตร",
  "enemy-spirit": "วิญญาณฝ่ายศัตรู",
  "enemy-minion": "มินเนียนของศัตรู",
  "own-minion": "มินเนียนตัวหนึ่งของคุณ",
  "allied-minion": "มินเนียนฝ่ายพันธมิตร",
  "allied-summoned-creature": "สิ่งมีชีวิตที่อัญเชิญฝ่ายพันธมิตร",
  "single-ally-not-spirit": "พันธมิตรหนึ่งคนที่ไม่ใช่วิญญาณ",
  companion: "สัตว์เลี้ยงของคุณ",
  "living-companion": "สัตว์เลี้ยงของคุณที่ยังมีชีวิต",
};

const TARGETS_WORDS: Words["targetsWords"] = {
  ally: "พันธมิตร",
  "other-ally": "พันธมิตรอื่น",
  foe: "ศัตรู",
};

const NEXT_SKILL = "ครั้งถัดไปที่มันใช้สกิล";
const YOUR_NEXT_SKILL = "ครั้งถัดไปที่คุณใช้สกิล";
const DROPPED = "ผลเมื่อวางลง";

/** "ถ้าเป้าหมาย…", "ถ้าคุณ…": the subject a condition starts with. */
const IF_WHO = /^ถ้า(เป้าหมาย|คุณ|มัน)/;

function negatedText(text: string): string {
  const who = IF_WHO.exec(text);
  if (who === null) {
    return `เว้นแต่${text.replace(/^ถ้า/, "")}`;
  }
  const subject = who[1] ?? "";
  const rest = text.slice(who[0].length);
  if (rest.startsWith("ไม่ได้")) {
    return `ถ้า${subject}${rest.slice("ไม่ได้".length)}`;
  }
  if (rest.startsWith("ไม่มี")) {
    return `ถ้า${subject}มี${rest.slice("ไม่มี".length)}`;
  }
  if (rest.startsWith("ไม่")) {
    return `ถ้า${subject}${rest.slice("ไม่".length)}`;
  }
  // Blood Drinker's: "ถ้าคุณมีพลังชีวิตต่ำกว่า 90%" the other way round.
  const below = /^มีพลังชีวิตต่ำกว่า (.*)$/.exec(rest);
  if (below !== null) {
    return `ถ้า${subject}มีพลังชีวิตอย่างน้อย ${below[1] ?? ""}`;
  }
  if (rest.startsWith("มี")) {
    return `ถ้า${subject}ไม่มี${rest.slice("มี".length)}`;
  }
  return `ถ้า${subject}ไม่ได้${rest}`;
}

function yourCondition(text: string): string {
  return text.replace(/^ถ้าเป้าหมาย/, "ถ้าคุณ");
}

/** The clause a narrowed group takes: "ที่กำลังเคลื่อนที่", or a whole "ถ้า…" clause. */
function narrowing(condition: string): string {
  return condition === ""
    ? ""
    : condition.startsWith("ถ้า") || condition.startsWith("เว้นแต่")
      ? ` ${condition}`
      : `ที่${condition}`;
}

function share(fraction: number): string {
  return fraction === 0.5 ? "ครึ่งหนึ่ง" : `${String(Math.round(fraction * 100))}%`;
}

/** "ครึ่งหนึ่งของพลังชีวิตของคุณ", "25% ของพลังชีวิตของคุณ". */
function shareOfYourHealth(fraction: number): string {
  return fraction === 0.5
    ? "ครึ่งหนึ่งของพลังชีวิตของคุณ"
    : `${String(Math.round(fraction * 100))}% ของพลังชีวิตของคุณ`;
}

function damageTaken(multiplier: number): string {
  if (multiplier === 2) {
    return "สองเท่า";
  }
  if (multiplier === 0.5) {
    return "ครึ่งเดียว";
  }
  return `${String(Math.round(multiplier * 100))}%`;
}

/** "ครั้งถัดไปที่คุณบล็อกการโจมตี" answered as "ถ้าสิ่งนั้นเป็นการโจมตี". */
function blockAnswer(text: string): string {
  return text.replace(
    /^ครั้งถัดไปที่(?:คุณ|มัน)บล็อก((?:การโจมตี|กระสุน)\S*)/,
    "ถ้าสิ่งนั้นเป็น$1",
  );
}

const PROFESSION_LIKE = /^(?:ไม่ใช่|อีลิท|อะดรีนาลีน)/;

/**
 * The words of "a non-hex elite Mesmer Domination Magic hex skill", joined
 * by spaces in English order, put in Thai order: the noun first, then what
 * narrows it: "สกิลคำสาปอีลิทของเมสเมอร์ที่ไม่ใช่คำสาป".
 */
function skillWords(words: string): string {
  const tokens = words.split(" ").filter((token) => token !== "");
  const noun = tokens.pop() ?? "";
  const typeNames = new Set<string>(Object.values(TYPE_TEXT));
  const type = tokens.filter((token) => typeNames.has(token));
  const marks = tokens.filter((token) => !typeNames.has(token) && PROFESSION_LIKE.test(token));
  const owners = tokens
    .filter((token) => !typeNames.has(token) && !PROFESSION_LIKE.test(token))
    .map(scope);
  const nots = marks.filter((token) => token.startsWith("ไม่ใช่"));
  const plain = marks.filter((token) => !token.startsWith("ไม่ใช่"));
  const head =
    type.length > 0 && noun === "สกิล" ? `สกิล${type.join("")}` : `${type.join("")}${noun}`;
  return `${head}${plain.join("")}${owners.length > 0 ? `ของ${owners.join(" ")}` : ""}${nots.map((token) => `ที่${token}`).join("")}`;
}

/** A count of statuses: "3 อย่าง", or "ทั้งหมด" for all. */
function countOf(count: string): string {
  return count === "all" || count === "ทั้งหมด" ? "ทั้งหมด" : `${count} อย่าง`;
}

/** A trailing count of times: "1 ครั้ง". */
function times(count: string): string {
  return `${count} ครั้ง`;
}

export default {
  capitalize: same,
  lowerAll: same,
  spaced,
  typeName,
  typeFirstWord: (type) => TYPE_FIRST[type],
  blockAnswerWording: blockAnswer,
  loseWording: (text, fromSource, bearerIsFoe) =>
    text
      .replace(/^ศัตรูเป้าหมายเสีย/, fromSource ? "คุณเสีย" : bearerIsFoe ? "มันเสีย" : "เสีย")
      .replace(/ที่มันมี/, "ที่คุณมี"),
  bearerWording: (text, bearerIsCaster) =>
    text
      .replace(/^เป้าหมายได้รับ/, "มันได้รับ")
      .replace(/^เป้าหมายเสีย/, bearerIsCaster ? "คุณเสีย" : "มันเสีย"),
  ifItWording: (text) => text.replace(/^ถ้าเป้าหมาย/, "ถ้ามัน"),
  gainWording: (text) => {
    const amount = text.replace(/^รักษา\s*/, "");
    return amount.includes("พลังชีวิต") ? amount : `พลังชีวิต ${amount}`;
  },
  loseTargetWording: (text) => text.replace(/^เป้าหมายเสีย/, "เสีย"),
  stealsWording: (text) => text,
  returnedWording: (text) => text.replace(/^ชุบชีวิตเป้าหมาย/, "ถูกชุบชีวิต"),
  yourMinionsWording: (text) => text.replace(/^มินเนียนอื่นของคุณ/, "มินเนียนของคุณ"),
  onlyIfWording: (text) => text.replace(/^ถ้าเป้าหมาย/, "").replaceAll(" หรือเป้าหมาย", " หรือ"),
  splashOnlyClause: narrowing,
  eachOfWording: (reached, condition) =>
    condition === "" ? reached : `${reached}แต่ละตัว${narrowing(condition)}`,
  requiresWording: (text) => text.replace(/^ถ้า/, "เฉพาะเมื่อ"),
  requirementWording: (text) => text.replace(/^ถ้า/, "เฉพาะเมื่อ"),
  requirementLine: (text) => text.replace(/\.$/, ""),
  anyOfWording: (texts) => {
    const [first, ...rest] = texts;
    return [first ?? "ไม่เคย", ...rest.map((text) => text.replace(/^ถ้า/, ""))].join(" หรือ ");
  },
  allOfWording: (texts) => {
    const [first, ...rest] = texts;
    return [first ?? "เสมอ", ...rest.map((text) => text.replace(/^ถ้า/, ""))].join(" และ ");
  },
  seconds,
  blockedAttacks: {
    all: "การโจมตี",
    melee: "การโจมตีระยะประชิด",
    projectile: "กระสุน",
  },
  blockedAttack: {
    all: "การโจมตี",
    melee: "การโจมตีระยะประชิด",
    projectile: "กระสุน",
  },
  damageTaken,
  triggerWhen: TRIGGER_WHEN,
  secondPerson,
  arrowsWhen: ARROWS_WHEN,
  chantOrShoutEnds: "ทุกครั้งที่บทสวดหรือการตะโกนบนตัวมันสิ้นสุดลง",
  energyEmpty: "ถ้าพลังงานของมันลดเหลือ 0",
  dropped: DROPPED,
  targetsWords: TARGETS_WORDS,
  nextSkill: NEXT_SKILL,
  yourNextSkill: YOUR_NEXT_SKILL,
  creates: "ทุกครั้งที่คุณสร้างสิ่งมีชีวิต",
  areaAroundCreated: AREA_AROUND_CREATED,
  nextSkillKind: {
    "attack-skill": ["สกิลโจมตี", "สกิลโจมตี"],
    spell: ["เวท", "เวท"],
    hex: ["คำสาป", "คำสาป"],
    signet: ["ตราผนึก", "ตราผนึก"],
    "signet-at-foe": ["ตราผนึกที่เล็งศัตรู", "ตราผนึกที่เล็งศัตรู"],
    "shout-or-chant": ["การตะโกนหรือบทสวด", "การตะโกนหรือบทสวด"],
    any: ["สกิล", "สกิล"],
  },
  lowerFirst: same,
  aCategory: (category) => CATEGORY[category],
  negatedText,
  yourCondition,
  typeWord,
  splashSide: SPLASH_SIDE,
  auraWho: AURA_WHO,
  groundAnchorText: {
    caster: "ที่ตำแหน่งของคุณ",
    corpse: "ที่ตำแหน่งของศพ",
    target: "ที่ตำแหน่งของเป้าหมาย",
  },
  share,
  categoryNoun: (_count, category) => CATEGORY[category],
  weaponText: {
    axe: "การโจมตีด้วยขวาน",
    sword: "การโจมตีด้วยดาบ",
    hammer: "การโจมตีด้วยค้อน",
    daggers: "การโจมตีด้วยกริช",
    scythe: "การโจมตีด้วยเคียว",
    spear: "การโจมตีด้วยหอก",
    bow: "การโจมตีด้วยธนู",
    melee: "การโจมตีระยะประชิด",
  },
  chainRoleText: {
    lead: "การโจมตีนำ",
    "off-hand": "การโจมตีมือรอง",
    dual: "การโจมตีคู่",
  },
  followsText: {
    lead: "ต้องใช้ต่อจากการโจมตีนำ",
    "off-hand": "ต้องใช้ต่อจากการโจมตีมือรอง",
    dual: "ต้องใช้ต่อจากการโจมตีคู่",
  },
  neededWeapon: NEEDED_WEAPON,
  weaponWord: WEAPON_WORD,
  typeText: TYPE_TEXT,
  areaText: AREA_TEXT,
  areaAroundTarget: AREA_AROUND_TARGET,
  targetText: TARGET_TEXT,
  areaWho: AREA_WHO,
  s: () => " วินาที",
  onTarget: () => "บนตัวเป้าหมาย",
  composedLastsAtBase: (p) => (p.lasts === p.at ? p.base : `${seconds(p.lasts)} (${p.base})`),
  attributes: (p) => `คุณสมบัติ${p.name}`,
  attributes2: () => "คุณสมบัติ",
  attributePrimaryS: (p) => `คุณสมบัติ${scope(p.scope)}`,
  setTo: (p) => `${scope(p.scope)} ถูกตั้งเป็น ${p.rank}`,
  allAttributes: () => "คุณสมบัติทั้งหมด",
  toAllAllAttributes: (p) => `${p.amount} ต่อ${scope(p.value)}`,
  renewedWheneverAChantOrShoutEnds: (p) =>
    `ต่ออายุทุกครั้งที่บทสวดหรือการตะโกนบนตัว${p.selfOnly ? "คุณ" : "มัน"}สิ้นสุดลง`,
  renewedWheneverYouCastItCastsA: (p) => `ต่ออายุทุกครั้งที่${p.selfOnly ? "คุณ" : "มัน"}ร่ายเวท`,
  reappliedWheneverYouCastItCastsA: (p) =>
    `ใส่ซ้ำทุกครั้งที่${p.selfOnly ? "คุณ" : "มัน"}ร่ายเวทใส่ศัตรู`,
  renewedWheneverYouTakeItTakesElemental: (p) =>
    `ต่ออายุทุกครั้งที่${p.selfOnly ? "คุณ" : "มัน"}ได้รับความเสียหายธาตุ`,
  renewedWheneverAnEnchantmentOnYouIt: (p) =>
    `ต่ออายุทุกครั้งที่มนตร์เสริมบนตัว${p.selfOnly ? "คุณ" : "มัน"}สิ้นสุดลง`,
  gainAdrenalineFasterSlower: (p) =>
    `ได้รับอะดรีนาลีน${p.faster > 0 ? "เร็วขึ้น" : "ช้าลง"} ${p.shown}`,
  onTheBearerExpireFaster: (p) => `${p.what}บนตัวผู้ติดสถานะหมดเวลาเร็วขึ้น ${p.stat}`,
  enchantmentsAndStances: () => "มนตร์เสริมและท่าต่อสู้",
  enchantments: () => "มนตร์เสริม",
  stances: () => "ท่าต่อสู้",
  yourAttacksAgainstItHaveCriticalChance: (p) =>
    `การโจมตีของคุณใส่มันมีโอกาสคริติคอล ${p.criticalChanceBonus}%`,
  armorAgainstYourAttacksWhileItHas: (p) =>
    `เกราะ ${p.armorModifier} ต่อการโจมตีของคุณ${p.onlyWhileNoOtherHex ? " ขณะที่มันไม่มีคำสาปอื่น" : ""}`,
  youTheBearer: (p) => (p.selfOnly ? "คุณ" : "ผู้ติดสถานะ"),
  endsIfYouEndsIfTheBearer: (p) =>
    p.selfOnly ? `สิ้นสุดถ้าคุณ${secondPerson(p.phrase)}` : `สิ้นสุดถ้าผู้ติดสถานะ${p.phrase}`,
  healthDegeneration: (p) => `−${p.healthPips} การเสื่อมพลังชีวิต`,
  healthRegeneration: (p) => `+${p.healthPips} การฟื้นฟูพลังชีวิต`,
  healthRegenerationForEachEnchantmentOnYou: (p) =>
    `+${p.pips} การฟื้นฟูพลังชีวิตต่อมนตร์เสริมแต่ละอันบนตัวคุณ (สูงสุด ${p.max})`,
  energyDegeneration: (p) => `−${p.energyPips} การเสื่อมพลังงาน`,
  energyRegeneration: (p) => `+${p.energyPips} การฟื้นฟูพลังงาน`,
  healthLostPerSkill: (p) => `−${p.amount} พลังชีวิตต่อสกิลที่ใช้แต่ละครั้ง`,
  healthRegenerationForEachConditionOnYou: (p) =>
    `${p.healthPipsPerCondition} การฟื้นฟูพลังชีวิตต่อสภาวะผิดปกติแต่ละอย่างบนตัวคุณ`,
  health: () => "พลังชีวิต",
  hex: () => "คำสาป",
  energy: () => "พลังงาน",
  condition: () => "สภาวะผิดปกติ",
  regenerationForEachOnYou: (p) =>
    `${p.pips} การฟื้นฟู${p.what}ต่อ${categoryIds(p.each)}แต่ละอันบนตัวคุณ`,
  armorWhileWielding: (p) => `${p.sign}${p.armorModifier} เกราะ${wielding(p.weapon)}`,
  armorWhileNotMoving: (p) => `${p.armorWhileStill} เกราะขณะไม่เคลื่อนที่`,
  healthPerSecondWhileMoving: (p) =>
    `${p.healthPerSecondWhileMoving} พลังชีวิตต่อวินาทีขณะเคลื่อนที่`,
  healthPerSecond: (p) => `+${p.healthPerSecond} พลังชีวิตต่อวินาที`,
  healthPerSecondMoreInEarshotOf: (p) =>
    `+${p.healthPerSecondNearSpirit} พลังชีวิตต่อวินาทีเพิ่มเติมเมื่ออยู่ในระยะได้ยินของวิญญาณ`,
  spellsCastInEarshotOfASpirit: (p) =>
    `เวทที่ร่ายในระยะได้ยินของวิญญาณคูลดาวน์เร็วขึ้น ${p.faster}%`,
  chanceToDoubleStrikeWhileWielding: (p) => `+${p.chance}% โอกาสโจมตีสองครั้ง${wielding(p.weapon)}`,
  armorNotBelow: (p) => `−${p.amount} เกราะ (ไม่ต่ำกว่า ${p.floor})`,
  movesAtSpeed: (p) => `เคลื่อนที่ด้วยความเร็ว ${p.speed}%`,
  movesAtSpeedWhileEnchanted: (p) => `เคลื่อนที่ด้วยความเร็ว ${p.speed}% ขณะมีมนตร์เสริม`,
  speedBoostsHaveNoEffect: () => "การเพิ่มความเร็วไม่มีผล",
  cannotGainAdrenaline: () => "ไม่สามารถได้รับอะดรีนาลีน",
  whenThisEndsYouReturnToWhere: () => "เมื่อสิ่งนี้สิ้นสุด คุณจะกลับไปยังจุดที่ร่าย",
  whenThisEndsYouShadowStepTo: (p) =>
    `เมื่อสิ่งนี้สิ้นสุด คุณจะก้าวเงาไปหาพันธมิตรที่คุณร่ายใส่ และสกิลทั้งหมดของคุณถูกปิดใช้งาน ${p.seconds} วินาที`,
  ofAttacksMiss: (p) => `การโจมตี ${p.attackMissChance}% พลาด`,
  maximumHealthAtMost: (p) => `−${p.fraction}% พลังชีวิตสูงสุด (ไม่เกิน ${p.cap})`,
  maximumHealth: (p) => `+${p.maxHealthBonus} พลังชีวิตสูงสุด`,
  maximumHealthPerEnchantment: (p) =>
    `+${p.maxHealthBonusPerEnchantment} พลังชีวิตสูงสุดต่อมนตร์เสริมแต่ละอัน`,
  maximumEnergy: (p) => `+${p.maxEnergyBonus} พลังงานสูงสุด`,
  maximumHealthPerPointOfMaximumEnergy: (p) => `+${p.per} พลังชีวิตสูงสุดต่อพลังงานสูงสุดแต่ละแต้ม`,
  yourMinionsDealDamage: (p) => `มินเนียนของคุณสร้างความเสียหาย ${p.minionDamageBonus}`,
  loseMaximumHealthEachTimeAMinion: (p) =>
    `เสีย ${p.minionHitHealthLossPercent}% ของพลังชีวิตสูงสุดทุกครั้งที่มินเนียนของคุณโจมตีโดน`,
  conditionsYouWouldReceiveGoToYour: () =>
    "สภาวะผิดปกติที่คุณจะได้รับไปอยู่ที่มินเนียนที่ใกล้ที่สุดของคุณแทน",
  healing: (p) => `${p.more ? "+" : "−"}${p.change} การรักษา`,
  weaponDamage: (p) => `${p.change}% ความเสียหายของอาวุธ`,
  dealsDamage: (p) => `สร้างความเสียหาย ${p.more ? "+" : "−"}${p.change}`,
  noDeathPenalty: () => "ไม่มีบทลงโทษจากการตาย",
  whenTheBearerDiesSoDoesIts: () => "เมื่อผู้ติดสถานะตาย ผู้ร่ายก็ตายด้วย",
  alliesYouResurrectReturnWithHealthAnd: (p) =>
    `พันธมิตรที่คุณชุบชีวิตกลับมาพร้อม +${p.health} พลังชีวิต และ +${p.energy} พลังงาน`,
  youDieTheBearerDiesWhenIt: (p) =>
    `${p.selfOnly ? "คุณตาย" : "ผู้ติดสถานะตาย"}เมื่อสิ่งนี้สิ้นสุด`,
  leavesAnExploitedCorpse: () => "ทิ้งศพที่ถูกใช้แล้วไว้",
  takeFromPhysicalDamage: (p) => `ได้รับ ${p.sign}${p.amount} จากความเสียหายกายภาพ`,
  elementalDamageTakenIsDamage: (p) =>
    `ความเสียหายธาตุที่ได้รับกลายเป็น${damageOf(p.elementalDamageTakenAs)}`,
  physicalDamageTakenIsDamage: (p) =>
    `ความเสียหายกายภาพที่ได้รับกลายเป็น${damageOf(p.physicalDamageTakenAs)}`,
  physicalDamageDealtIsDamage: (p) =>
    `ความเสียหายกายภาพที่สร้างกลายเป็น${damageOf(p.physicalDamageDealtAs)}`,
  elementalDamageDealtIsDamage: (p) =>
    `ความเสียหายธาตุที่สร้างกลายเป็น${damageOf(p.elementalDamageDealtAs)}`,
  takeFromSpiritsAttacks: (p) => `ได้รับ ${p.damageFromSpiritAttacks} จากการโจมตีของวิญญาณ`,
  attacksAttacksDealDamage: (p) => `${weaponAttacks(p.weapon)}สร้าง${damageOf(p.attackDamageType)}`,
  attacksHaveArmorPenetration: (p) => `การโจมตีเจาะเกราะ ${p.attackArmorPenetration}%`,
  attacksAttacksDealLessMoreDamage: (p) =>
    `${weaponAttacks(p.weapon)}สร้างความเสียหาย${p.delta < 0 ? "น้อยลง" : "มากขึ้น"} ${p.amount}`,
  and: () => " และ ",
  immuneToAnd: (p) => `ภูมิคุ้มกันต่อ${p.names}`,
  setOnFire: () => "ติดไฟ",
  or: () => " หรือ ",
  cannotBeOr: (p) => `ไม่สามารถติด${p.names}`,
  attacksFromAttacks: (p) =>
    `${p.adrenalineGain}${p.adrenalineGainFasterFrom === "attacks" ? " จากการโจมตี" : ""}`,
  yourEliteEliteSkillSUse: (p) => `${spaced(p.skillType)}ของคุณใช้คุณสมบัติ${p.name}`,
  uses: (p) => `${spaced(p.skillType)}ครั้งถัดไป`,
  sUse: (p) => `${spaced(p.skillType)} ${p.uses} ครั้งถัดไป`,
  yourNext: (p) => `${p.next}ของคุณใช้คุณสมบัติ${p.name}`,
  spellsTakeAsLongToCast: (p) => `เวทใช้เวลาร่าย ${p.castTimeMultiplier} เท่า`,
  skillsButAttacksTakeAsLongTo: (p) =>
    `สกิลยกเว้นการโจมตีใช้เวลาใช้งาน ${p.skillActivationMultiplier} เท่า`,
  spellsAreInterruptedByAttacks: () => "เวทถูกขัดจังหวะเมื่อถูกโจมตี",
  slowerFaster: (p) => (p.attackDurationMultiplier > 1 ? "ช้าลง" : "เร็วขึ้น"),
  attacksWhileWielding: (p) => `โจมตี${p.way} ${p.change}%${wielding(p.weapon)}`,
  conditionsYouApplyLastLongerWhileWielding: (p) =>
    `สภาวะผิดปกติที่คุณใส่อยู่นานขึ้น ${p.longer}%${wielding(p.weapon)}`,
  enchantmentsYouMaintainCostTheUpkeep: (p) =>
    `มนตร์เสริมที่คุณคงไว้ใช้ค่ารักษา ${p.upkeepMultiplier} เท่า`,
  spellsThatCauseOvercastCauseMoreAs: (p) =>
    `เวทที่ทำให้โอเวอร์คาสต์ทำให้โอเวอร์คาสต์เพิ่มอีก ${p.overcastSurcharge} เมื่อร่ายเสร็จ`,
  arrowsMoveAsFast: (p) => `ลูกธนูพุ่งเร็ว ${p.projectileSpeedMultiplier} เท่า`,
  cannotCastSpells: () => "ไม่สามารถร่ายเวท",
  cannotAttack: () => "ไม่สามารถโจมตี",
  cannotUseResurrectionSkills: () => "ไม่สามารถใช้สกิลชุบชีวิต",
  cannotBeTheTargetOfEnemySpells: (p) =>
    p.whileCasting
      ? "ไม่สามารถถูกเวทของศัตรูเล็งเป้าขณะร่ายเวท"
      : "ไม่สามารถถูกเวทของศัตรูเล็งเป้า",
  cannotBeTheTargetOfSpells: () => "ไม่สามารถถูกเวทเล็งเป้า",
  hostileSpellsTargetingYouFail: () => "เวทของฝ่ายศัตรูที่เล็งคุณล้มเหลว",
  attacksAgainstYouMiss: () => "การโจมตีใส่คุณพลาด",
  strippedOfAllEnchantmentsAndCannotBe: () =>
    "ถูกลอกมนตร์เสริมทั้งหมด และไม่สามารถรับมนตร์เสริมได้",
  cannotBeTheTargetOfEnchantments: () => "ไม่สามารถถูกมนตร์เสริมเล็งเป้า",
  cannotUseShoutsOrChants: () => "ไม่สามารถใช้การตะโกนหรือบทสวด",
  cannotUseSignets: () => "ไม่สามารถใช้ตราผนึก",
  cannotBlockItsCasterSAttacks: () => "ไม่สามารถบล็อกการโจมตีของผู้ร่าย",
  cannotBeBlockedByBlindedFoes: () => "ศัตรูที่ติดตาบอดบล็อกไม่ได้",
  cannotBlock: () => "ไม่สามารถบล็อก",
  renewedForSecondsIfMovingAsIt: (p) =>
    `ต่ออายุ ${p.renewsWhileMoving} วินาทีถ้ากำลังเคลื่อนที่ตอนที่จะสิ้นสุด`,
  cannotBeKnockedDown: () => "ไม่สามารถถูกล้ม",
  cannotBeKnockedDownByAFoe: () => "ไม่สามารถถูกศัตรูทำให้ล้ม",
  endsIfItPreventsAKnockdown: () => "สิ้นสุดถ้าป้องกันการถูกล้มได้",
  youDoNotSufferExtraDamageFrom: () => "คุณไม่ได้รับความเสียหายเพิ่มจากการโจมตีคริติคอล",
  cannotLandCriticalHits: () => "ไม่สามารถโจมตีคริติคอล",
  immuneToCriticalHits: () => "ภูมิคุ้มกันต่อการโจมตีคริติคอล",
  spellsHaveDoubleTheDivineFavorBonus: (p) => `เวท${p.attribute}ได้โบนัสพรสวรรค์สองเท่า`,
  attackSkillAttackSkills: (p) =>
    p.attackSkillsOnly === true
      ? "สกิลโจมตี"
      : p.once
        ? { all: "การโจมตี", melee: "การโจมตีระยะประชิด", projectile: "กระสุน" }[p.against]
        : { all: "การโจมตี", melee: "การโจมตีระยะประชิด", projectile: "กระสุน" }[p.against],
  whileBelowHealth: (p) => ` ขณะพลังชีวิตต่ำกว่า ${p.blockBelowHealth}%`,
  whileUnderOr: (p) => ` ขณะได้รับผลจาก${categoryIds(p.value)}`,
  fromFoesUnderOr: (p) => ` จากศัตรูที่ได้รับผลจาก${categoryIds(p.value)}`,
  whileAttacking: (p) => (p.blockWhileAttacking ? " ขณะโจมตี" : ""),
  blocksTheNextChanceToBlock: (p) =>
    p.once
      ? `บล็อก${p.what}ครั้งถัดไป${p.attacker}${p.below}${p.under}${p.attacking}`
      : `โอกาส ${p.chance}% ที่จะบล็อก${p.what}${p.attacker}${p.below}${p.under}${p.attacking}`,
  within: (p) => within(p.radius, p.radius2),
  alliesTo: (p) => `พันธมิตร${p.around}${p.bearer}: ${p.status}`,
  whileWielding: (p) => ` ขณะถือ${NEEDED_WEAPON[p.weapon]}`,
  whileHoldingAWeaponOtherThan: (p) => ` ขณะถืออาวุธที่ไม่ใช่${NEEDED_WEAPON[p.not]}`,
  againstFoesThatAreNotMoving: (p) =>
    p.criticalChanceBonusVersus === undefined ? "" : " ต่อศัตรูที่ไม่เคลื่อนที่",
  criticalChance: (p) => `โอกาสคริติคอล ${p.chance}%${p.holding}${p.versus}`,
  gainEnergyPerCriticalHit: (p) => `ได้รับพลังงาน ${p.energyPerCritical} ต่อการโจมตีคริติคอล`,
  wheneverYouSuccessfullyLandACriticalHit: (p) =>
    `ทุกครั้งที่คุณโจมตีคริติคอลสำเร็จ คุณได้รับพลังชีวิต ${p.healthPerCritical}`,
  refreshesEveryTimeYouLandACritical: () => "รีเฟรชทุกครั้งที่คุณโจมตีคริติคอล",
  theNextTimeYouLandACritical: (p) =>
    p.endsWhenFired ? "ครั้งถัดไปที่คุณโจมตีคริติคอล" : "ทุกครั้งที่คุณโจมตีคริติคอล",
  with: (p) =>
    p.weapon === undefined ? p.critical : `${p.critical}ด้วย${NEEDED_WEAPON[p.weapon]}`,
  removeStatusFromYourTarget: (p) =>
    p.kind === "remove-status" ? `${p.when}: ${p.text} จากเป้าหมายของคุณ` : `${p.when}: ${p.text}`,
  ifOneIsRemovedYouLoseEnergy: (p) =>
    `ถ้ามีอันหนึ่งถูกลบ คุณเสียพลังงาน ${p.energyIfRemoved} หรือสิ่งนี้สิ้นสุด`,
  endsAfterIncomingAttackS: (p) =>
    p.endsAfterAttacks2 === 1
      ? "สิ้นสุดหลังถูกโจมตีครั้งถัดไป"
      : `สิ้นสุดหลังถูกโจมตี ${times(p.endsAfterAttacks)}`,
  endsAfterYourNextAttackSHit: (p) =>
    `สิ้นสุดหลังการโจมตี${p.endsAfterAttackCount2 === 1 ? "ครั้งถัดไป" : ` ${times(p.endsAfterAttackCount)}ถัดไป`}ของคุณ ไม่ว่าจะโดน พลาด หรือถูกบล็อก`,
  noEffectWhileUnderOr: (p) => `ไม่มีผลขณะได้รับผลจาก${categoryIds(p.suppressedWhileUnder)}`,
  yourNextAttackSCannotBeBlocked: (p) =>
    `การโจมตี${p.unblockableAttacks2 === 1 ? "ครั้งถัดไป" : ` ${times(p.unblockableAttacks)}ถัดไป`}ของคุณบล็อกไม่ได้`,
  attacksCannotBeBlocked: (p) =>
    `${p.weapon === undefined ? "การโจมตี" : `การโจมตีด้วย${NEEDED_WEAPON[p.weapon]}`}บล็อกไม่ได้`,
  whileYouWieldAnAWeapon: (p) => `ขณะคุณถืออาวุธ${damageOf(p.weaponDamage)} ${p.hit}`,
  forEachEnchantmentRemovedSCasterLoses: (p) =>
    `สำหรับมนตร์เสริม${p.name}แต่ละอันที่ถูกลบ ผู้ร่าย${p.name2}เสีย ${p.percentOfMax}% ของพลังชีวิตสูงสุด`,
  with2: (p) => (p.weapon === undefined ? "" : `ด้วย${NEEDED_WEAPON[p.weapon]}`),
  endsAfterHitS: (p) => `สิ้นสุดหลังโจมตีโดน${p.how} ${times(p.count)}`,
  spellSpells: (p) => (p.one ? "เวท" : `เวท ${p.count} ครั้ง`),
  yourNextCostsCostLessEnergy: (p) => `${p.next}ถัดไปของคุณใช้พลังงานน้อยลง ${p.costReduction}`,
  yourNextRechargesRechargeFaster: (p) =>
    `${p.next}ถัดไปของคุณคูลดาวน์เร็วขึ้น ${p.rechargeFaster}%`,
  forYourNext: (p) => `สำหรับ${p.next}ถัดไปของคุณ`,
  theirProjectilesMoveAsFast: (p) => `กระสุนของมันพุ่งเร็ว ${p.projectileSpeedMultiplier} เท่า`,
  noOvercast: () => "ไม่มีโอเวอร์คาสต์",
  spreadsToAdjacentCombatants: () => "แพร่ไปยังผู้ต่อสู้ที่ประชิด",
  nextAttackSkill: (p) => `สกิลโจมตีถัดไป: ${p.statusName} ${p.durationSeconds}`,
  nextAttackSkill2: (p) => `สกิลโจมตีถัดไป: ${p.text}`,
  nextAttackSkillDamage: (p) => `สกิลโจมตีถัดไป: ${p.condition}: ความเสียหาย +${p.more}`,
  attacks: () => "โจมตี",
  makesAMeleeAttack: () => "โจมตีระยะประชิด",
  moves: () => "เคลื่อนที่",
  takesDamage: (p) => `ได้รับความเสียหาย ${p.damageTakenMultiplier}`,
  takesDamageFromTheNextAttack: (p) =>
    `ได้รับความเสียหาย${damageTaken(p.attackDamageTakenMultiplier)}จากการโจมตีครั้งถัดไป`,
  damageTaken2: (p) => `−${p.damageReduction} ความเสียหายที่ได้รับ`,
  damageTakenPerRankOfAtMost: (p) =>
    `−${p.now} ความเสียหายที่ได้รับ (${p.perRank} ต่อระดับ${p.attribute} สูงสุด ${p.max})`,
  damageTakenMoreEachHit: (p) =>
    `−${p.step} ความเสียหายที่ได้รับ เพิ่มอีก ${p.step} ทุกครั้งที่ถูกโจมตีโดน`,
  theNextHitDealsLessDamage: (p) =>
    `การโจมตีที่โดนครั้งถัดไปสร้างความเสียหายน้อยลง ${p.nextDamageReduction}`,
  damageTakenWhileCastingS: (p) => `−${p.amount} ความเสียหายที่ได้รับขณะร่าย${spaced(p.skillType)}`,
  lessDamage: (p) => `ได้รับ${damageOf(p.type)}น้อยลง ${p.value}%`,
  lessDamageFromFoesWithAHex: (p) =>
    `ได้รับความเสียหายน้อยลง ${p.fraction}% จากศัตรูที่มีคำสาป${p.name}`,
  lessDamageFromFoesSufferingFrom: (p) =>
    `ได้รับความเสียหายน้อยลง ${p.fraction}% จากศัตรูที่ติด${p.name}`,
  damageTakenFromFoesWithLessHealth: (p) =>
    `−${p.damageReductionFromWeakerFoe} ความเสียหายที่ได้รับจากศัตรูที่มีพลังชีวิตน้อยกว่า`,
  damageTakenFromFoesWithACondition: (p) =>
    `−${p.damageReductionFromConditionedFoe} ความเสียหายที่ได้รับจากศัตรูที่ติดสภาวะผิดปกติ`,
  lessDamageFromSpells: (p) => `ได้รับความเสียหายจากเวทน้อยลง ${p.less}%`,
  damageOverInASecondIsHealed: (p) => `ความเสียหายที่เกิน ${p.cap} ในหนึ่งวินาทีจะถูกรักษา`,
  physicalItsPhysicalDamageTheDamageIt: (p) =>
    p.from === "physical" ? "ความเสียหายกายภาพของมัน" : "ความเสียหายที่มันได้รับจากการโจมตี",
  whichTakesLessOfIt: (p) => ` ซึ่งได้รับน้อยลง ${p.reduction}`,
  goesToItsCaster: (p) => `${share(p.fraction)}ของ${p.hits}ไปที่ผู้ร่าย${p.less}`,
  theDamageYouTakeGoesToYour: (p) =>
    `${share(p.redirectsDamageToMinion)}ของความเสียหายที่คุณได้รับไปที่มินเนียนที่ใกล้ที่สุดของคุณ`,
  damageFromASingleHitIsCapped: (p) =>
    `ความเสียหายจากการโดนแต่ละครั้งไม่เกิน ${p.maxDamageFractionPerHit}% ของพลังชีวิตสูงสุด`,
  eachHitItCapsCostsTheCaster: (p) =>
    `ทุกครั้งที่จำกัดความเสียหาย ผู้ร่ายเสียพลังงาน ${p.casterEnergyPerReduction} และสิ่งนี้สิ้นสุดเมื่อผู้ร่ายจ่ายไม่ไหว`,
  damageFromASingleAttackIsCapped: (p) =>
    `ความเสียหายจากการโจมตีแต่ละครั้งไม่เกิน ${p.attackDamageCapFraction}% ของพลังชีวิตสูงสุด`,
  lifeStolen: (p) => `−${p.lifeStealReduction} ชีวิตที่ถูกดูด`,
  yourHealthSacrificesAreLarger: (p) => `การสละพลังชีวิตของคุณมากขึ้น ${p.sacrificeMultiplier}%`,
  knockdownsLastAtLeastS: (p) => `การถูกล้มนานอย่างน้อย ${p.knockdownMinSeconds} วินาที`,
  itsSpiritLosesHealthEachTime: (p) => `วิญญาณของมันเสียพลังชีวิต ${p.sourceLosesHealth} ทุกครั้ง`,
  reappliedAsItWouldEndWhileYou: (p) =>
    `ใส่ซ้ำเมื่อจะสิ้นสุดขณะที่${p.selfOnly ? "คุณ" : "มัน"}มีคำสาปอื่น`,
  chantsAndShoutsLastLongerOnIt: (p) => `บทสวดและการตะโกนอยู่บนตัวมันนานขึ้น ${p.longer}%`,
  attacksDealLessMoreDamage: (p) =>
    `การโจมตีสร้างความเสียหาย${p.attackDamageDelta2 < 0 ? "น้อยลง" : "มากขึ้น"} ${p.attackDamageDelta}`,
  movesFaster: (p) => `เคลื่อนที่เร็วขึ้น ${p.moveSpeedMultiplier}%`,
  healthRegenerationDegeneration: (p) =>
    `${p.healthPips} ${p.healthPips2 > 0 ? "การฟื้นฟูพลังชีวิต" : "การเสื่อมพลังชีวิต"}`,
  armor: (p) => `${p.armorModifier} เกราะ`,
  attacksFaster: (p) => `โจมตีเร็วขึ้น ${p.value}%`,
  aOr: (p) => categoryIds(p.categories),
  listComma: () => " ",
  whileUnderOr2: (p) => `ขณะได้รับผลจาก${categoryIds(p.under)}: ${p.gains}`,
  once: () => "1 ครั้ง",
  times: (p) => `${p.stat} ครั้ง`,
  endsAfterItTakesEffect: (p) => `สิ้นสุดหลังมีผล ${p.times}`,
  theNextHexFailsAndItsCaster: (p) =>
    `คำสาปถัดไปล้มเหลว และผู้ร่ายคำสาปนั้นได้รับความเสียหาย ${p.damage}`,
  theNextSpellItCastsAtFoe: (p) =>
    `เวทถัดไปที่มันร่ายใส่${p.on === "foe-targeted" ? "ศัตรู" : "พันธมิตร"}ล้มเหลว: ${p.what}`,
  theNextTouchSkillsUsedAgainstYou: (p) =>
    `สกิลสัมผัส ${p.failsFoeTouchSkills} ครั้งถัดไปที่ใช้กับคุณล้มเหลว`,
  foesWithinFoes: (p) => (p.area === undefined ? `ศัตรูภายในระยะ ${p.radius}` : `ศัตรู${p.area}`),
  moreEachSecond: (p) => ` เพิ่มขึ้นอีก ${p.growth} ทุกวินาที`,
  eachSecondItAndTakeDamage: (p) =>
    `ทุกวินาที ${p.hitsBearer ? "มันและ" : ""}${p.foes}ได้รับ${damageOf(p.kind)} ${p.damage}${p.more}`,
  second: () => "วินาที",
  seconds2: (p) => `${p.every} วินาที`,
  everySecondSeconds: (p) => `ทุก${/^\d/.test(p.value) ? " " : ""}${p.value}: ${p.what}`,
  itsSpiritLosesHealthForEachOne: (p) =>
    `วิญญาณของมันเสียพลังชีวิต ${p.amount} ต่อแต่ละตัวที่ได้รับความเสียหาย`,
  itsSpiritLosesHealthForEachOne2: (p) =>
    `วิญญาณของมันเสียพลังชีวิต ${p.amount} ต่อแต่ละตัวที่ได้รับการรักษา`,
  everyAttack: () => "ทุกการโจมตี",
  theNextAttack: () => "การโจมตีครั้งถัดไป",
  theNextAttacks: (p) => `การโจมตี ${p.times} ครั้งถัดไป`,
  typelessAsDamage: (p) => (p.type === "typeless" ? "" : ` เป็น${damageOf(p.type)}`),
  ofTheDamageOfThatHitIt: (p) =>
    `${p.share}% ของความเสียหายจาก${p.attacks}ที่โดนมันสะท้อนกลับไปยังผู้โจมตี${p.kind} สูงสุด ${p.max}`,
  eachAttackItLandsHasAChance: (p) =>
    `การโจมตีที่มันทำโดนแต่ละครั้งมีโอกาส ${p.chance}% ที่ความเสียหายจะย้อนไปโดนตัวมันเองแทน สูงสุด ${p.max}`,
  theNextDamageOrLifeStealHeals: (p) =>
    `ความเสียหายหรือการดูดชีวิตครั้งถัดไปจะรักษาเท่ากับจำนวนนั้นแทน สูงสุด ${p.reversesNextDamage}`,
  theNextDamageIsNegatedAndIts: (p) =>
    `ความเสียหายครั้งถัดไปถูกยกเลิก และต้นเหตุได้รับความเสียหายเท่านั้นแทน สูงสุด ${p.cap}`,
  meleeAttacksNeitherHitNorFailTo: (p) =>
    `การโจมตีระยะประชิดไม่โดนและไม่พลาด แต่สร้างความเสียหาย ${p.damage} ต่อครั้งแทน`,
  allDamageHealsForThatMuchInstead: (p) =>
    `ความเสียหายทั้งหมดจะรักษาเท่ากับจำนวนนั้นแทน สูงสุด ${p.cap} ต่อครั้ง`,
  theNextDamageOrLifeStealThat: (p) =>
    `ความเสียหายหรือการดูดชีวิตครั้งถัดไปที่จะทำให้${p.selfOnly ? "คุณ" : "มัน"}ตายถูกยกเลิก`,
  whenOneAllySIsSpentIt: () => "เมื่อของพันธมิตรคนหนึ่งถูกใช้ไป ของคนอื่นทั้งหมดก็สิ้นสุดด้วย",
  gainMoreStrikeStrikesOfAdrenalinePer: (p) =>
    `ได้รับอะดรีนาลีนเพิ่มอีก ${p.extraStrikesPerHit} ขีดต่อการโจมตีที่โดน`,
  skillsRechargeFaster: (p) => `สกิลคูลดาวน์เร็วขึ้น ${p.skillRechargeFaster}%`,
  skillsCostMoreLessEnergy: (p) =>
    `สกิลใช้พลังงาน${p.change2 > 0 ? "มากขึ้น" : "น้อยลง"} ${p.change}%`,
  spellsAndBindingRitualsRechargeFaster: (p) => `เวทและพิธีผูกมัดคูลดาวน์เร็วขึ้น ${p.faster}%`,
  spellsRechargeFaster: (p) => `เวทคูลดาวน์เร็วขึ้น ${p.spellRechargeFaster}%`,
  bindingRitualsRechargeFaster: (p) => `พิธีผูกมัดคูลดาวน์เร็วขึ้น ${p.faster}%`,
  enchantmentsRechargeFaster: (p) => `มนตร์เสริม${p.name}คูลดาวน์เร็วขึ้น ${p.faster}%`,
  hexTheTargetSYour: (p) => (p.category === "hex" ? "สำหรับเป้าหมาย" : "สำหรับคุณ"),
  skillsHaveArmorPenetration: (p) => `สกิล${p.name}เจาะเกราะ ${p.pierce}%`,
  yourTheBearerSSkillsCannotBe: (p) =>
    `สกิลของ${p.selfOnly ? "คุณ" : "ผู้ติดสถานะ"}ไม่สามารถถูกขัดจังหวะ`,
  theNextTimeYouWouldBeInterrupted: () => "ครั้งถัดไปที่คุณจะถูกขัดจังหวะ คุณจะไม่ถูกขัดจังหวะ",
  youCannotBeInterruptedEachTimeYou: (p) =>
    `คุณไม่สามารถถูกขัดจังหวะ ทุกครั้งที่จะถูกขัดจังหวะ ให้เสียพลังงาน ${p.amount} หรือสิ่งนี้สิ้นสุด`,
  youCannotBeInterruptedEachTimeYou2: (p) =>
    `คุณไม่สามารถถูกขัดจังหวะ ทุกครั้งที่จะถูกขัดจังหวะ ให้เสียมนตร์เสริม${p.profession} 1 อัน หรือสิ่งนี้สิ้นสุด`,
  conditionsOnExpireFaster: (p) => `สภาวะผิดปกติบนตัว${p.bearer}หมดเวลาเร็วขึ้น ${p.faster}`,
  hexesOnExpireFaster: (p) => `คำสาปบนตัว${p.bearer}หมดเวลาเร็วขึ้น ${p.faster}%`,
  theNextHexOnLastsLonger: (p) => `คำสาป${p.of}ถัดไปบนตัว${p.bearer}อยู่นานขึ้น ${p.longer}`,
  hexesCastOnTakeAsLongTo: (p) => `คำสาปที่ร่ายใส่${p.bearer}ใช้เวลาร่าย ${p.times} เท่า`,
  otherAlliesSpellsOnTakeAsLong: (p) =>
    `เวทของพันธมิตรอื่นที่ร่ายใส่${p.bearer}ใช้เวลาร่าย ${p.times} เท่า`,
  yourSpellsOnTakeAsLongTo: (p) => `เวทของคุณที่ร่ายใส่${p.bearer}ใช้เวลาร่าย ${p.times} เท่า`,
  enchantmentsCastOnCostLessEnergyMinimum: (p) =>
    `มนตร์เสริมที่ร่ายใส่${p.bearer}ใช้พลังงานน้อยลง ${p.less} ขั้นต่ำ 1`,
  hitsWithAnAttack: () => "โจมตีโดน",
  failsToHit: () => "โจมตีไม่โดน",
  hitsWithAnAttackSkill: () => "โจมตีโดนด้วยสกิลโจมตี",
  skillEffectEndsIfYouUseA: (p) =>
    p.selfOnly || p.category === "skill-effect"
      ? "สิ้นสุดถ้าคุณใช้สกิล"
      : "สิ้นสุดถ้าผู้ติดสถานะใช้สกิล",
  endsIfYouUseAnAdrenalSkill: () => "สิ้นสุดถ้าคุณใช้สกิลอะดรีนาลีน",
  endsIfYouUseANonAdrenal: () => "สิ้นสุดถ้าคุณใช้สกิลที่ไม่ใช่อะดรีนาลีน",
  endsIfYouUseANonSkill: (p) => `สิ้นสุดถ้าคุณใช้สกิลที่ไม่ใช่${spaced(p.kind)}`,
  endsIfYouUseAnAttackSkill: () => "สิ้นสุดถ้าคุณใช้สกิลโจมตี",
  endsIfYouUseASkillOn: () => "สิ้นสุดถ้าคุณใช้สกิลใส่มัน",
  endsIfYouUseASkillThat: (p) => `สิ้นสุดถ้าคุณใช้สกิลที่ไม่ใช่${p.NEXT_SKILL_KIND}`,
  hexHexedEnchanted: (p) => (p.category === "hex" ? "ติดคำสาป" : "มีมนตร์เสริม"),
  becomesOr: (p) => `กลายเป็น${p.gained}`,
  theBearerIsDestroyedWhenItExpires: () => "ผู้ติดสถานะถูกทำลายเมื่อสิ่งนี้หมดเวลา",
  theMinionsYouItTookBecomeMasterless: (p) =>
    `มินเนียนที่${p.selfOnly ? "คุณ" : "มัน"}ยึดมากลายเป็นไร้นายเมื่อสิ่งนี้สิ้นสุด`,
  whenTheBearerDiesRisesWhereIt: (p) =>
    p.masterless === true
      ? `เมื่อผู้ติดสถานะตาย ${p.stands}จะลุกขึ้นตรงที่มันล้มลง โดยไร้นาย`
      : `เมื่อมันตาย ${p.stands}จะลุกขึ้นแทนที่`,
  composedKindBoundWhenOn: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.on],
  endsIfItEndsIfYou: (p) =>
    p.onFoe ? `สิ้นสุดถ้ามัน${p.when}` : `สิ้นสุดถ้าคุณ${secondPerson(p.when)}`,
  all: (p) => (p.once && p.against === "all" ? blockAnswer(p.text) : p.text),
  whileHoldingAnItem: (p) =>
    p.onlyWhileHoldingItem && !p.holdingSaid ? `${p.stats} ขณะถือไอเทม` : p.stats,
  composedIndexText: (p) => p.text,
  listSentence: () => " ",
  physicalAttacks: (p) =>
    `การโจมตี${p.weapon === undefined ? (p.physicalOnly ? "กายภาพ" : "") : weaponKind(p.weapon)}`,
  attackSkillsPhysicalAttacks: (p) =>
    p.attackSkillsOnly ? `สกิลโจมตี${p.weapon === undefined ? "" : weaponKind(p.weapon)}` : p.value,
  foesYourHitGetFor: (p) =>
    `ศัตรูที่${p.attacks}ของคุณโจมตีโดนติด${p.statusName} ${p.durationSeconds}`,
  foesYourHitTake: (p) => `ศัตรูที่${p.attacks}ของคุณโจมตีโดนได้รับ${p.riderDamage}`,
  foesYourHitLose: (p) =>
    `ศัตรูที่${p.attacks}ของคุณโจมตีโดนเสีย${CATEGORY[p.category]} ${countOf(p.count)}`,
  andSoDoFoesAdjacentToThem: (p) => `${p.pop} และศัตรูที่ประชิดพวกมันก็เช่นกัน`,
  stealUpToHealth: (p) => `${p.attacks}ขโมยพลังชีวิตได้สูงสุด ${p.amount}`,
  yourPetSAttacksHealYouFor: (p) => `การโจมตีของสัตว์เลี้ยงของคุณรักษาคุณ ${p.amount}`,
  yourInterruptFoesTheyHit: (p) => `${p.attacks}ของคุณขัดจังหวะศัตรูที่โจมตีโดน`,
  your: (p) => `${p.attacks}ของคุณ: ${p.text}`,
  attackSkillsPhysicalAttacks2: (p) =>
    p.attackSkillsOnly
      ? `สกิลโจมตี${p.weapon === undefined ? "" : weaponKind(p.weapon)}`
      : `การโจมตี${p.weapon === undefined ? "กายภาพ" : weaponKind(p.weapon)}`,
  foesThatBlockYourGetFor: (p) =>
    `ศัตรูที่บล็อก${p.attacks}ของคุณติด${p.statusName} ${p.durationSeconds}`,
  foesThatBlockYour: (p) => `ศัตรูที่บล็อก${p.attacks}ของคุณ: ${p.text}`,
  damage: (p) => `${damageOf(typeWord(p.type))} ${p.amount}`,
  physical: () => "กายภาพ",
  elemental: () => "ธาตุ",
  armor2: () => "เกราะ",
  listSpace: () => " ",
  listColon: () => ": ",
  fullStop: () => ".",
  againstProjectileAttacks: (p) => {
    // "+10 ไฟ เกราะ" from the joined words: put "เกราะ" first, "ต่อความเสียหายไฟ" after.
    const text = p.text.replace(
      /^(\S+) (?:(\S+) )?เกราะ$/,
      (_, amount: string, kind: string | undefined) =>
        kind === undefined ? `${amount} เกราะ` : `${amount} เกราะต่อ${damageOf(kind)}`,
    );
    return p.projectile ? `${text} ต่อการโจมตีด้วยกระสุน` : text;
  },
  thatAllyIsHealedFor: (p) => `พันธมิตรนั้นได้รับการรักษา ${p.amount}`,
  youLoseItsCasterLoses: (p) => (p.bearerIsCaster ? "คุณเสีย" : "ผู้ร่ายเสีย"),
  energy2: (p) => `${p.who}พลังงาน ${p.amount}`,
  orSpell: (p) => `เวท${categoryIds(p.value)}`,
  wheneverYouCastItCastsAnA: (p) =>
    `ทุกครั้งที่${p.bearerIsCaster ? "คุณ" : "มัน"}ร่าย${p.spell}ใส่พันธมิตร ${p.value}`,
  composedKindBoundWhenEvent: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.event],
  youOrItOr: (p) => (p.bearerIsCaster ? `คุณ${p.phrases}` : `มัน${p.phrases2}`),
  whenItOrOrAtOnce: (p) =>
    p.length === 0 ? p.death : `เมื่อมัน${p.others} หรือทันที${p.death.replace(/^ถ้า/, "ที่")}`,
  whenItOr: (p) => `เมื่อมัน${p.on}`,
  composedBearerIsCaster: (p) => (p.bearerIsCaster ? YOUR_NEXT_SKILL : NEXT_SKILL),
  theNextTime: (p) => `ครั้งถัดไปที่${p.doer}`,
  composedEventWhenOf: (p) => ARROWS_WHEN[p.event] ?? p.whenOf,
  wheneverYourArrowsOr: (p) => `ทุกครั้งที่ลูกธนูของคุณ${p.on}`,
  wheneverOnACreatureWithLessHealth: (p) =>
    `ทุกครั้งที่${p.doer}${p.victimHasLessHealth === undefined ? "" : "ใส่สิ่งมีชีวิตที่มีพลังชีวิตน้อยกว่า"}`,
  and2: () => " และ ",
  andAnd: (p) => (p.when === undefined ? p.each : `${p.when}: ${p.each}`),
  youItAnd: (p) => `${p.when}: ${p.bearerIsCaster ? "คุณ" : "มัน"}และ${p.answer}`,
  youAndAllPartyMembersAreHealed: (p) =>
    `${DROPPED}: คุณและสมาชิกปาร์ตี้ทุกคนได้รับการรักษา ${p.healed}`,
  composedWhat: (p) => `${DROPPED}: ${p.what}`,
  meleeHitsWithAMeleeAttackHits: (p) =>
    p.weapon === "melee" ? "โจมตีระยะประชิดโดน" : `โจมตีโดนด้วย${NEEDED_WEAPON[p.weapon]}`,
  meleeIsHitByAFoeS: (p) =>
    p.weapon === "melee"
      ? "ถูกการโจมตีระยะประชิดของศัตรู"
      : `ถูกการโจมตีด้วย${NEEDED_WEAPON[p.weapon]}ของศัตรู`,
  with3: (p) => `${TRIGGER_WHEN[p.event]}ด้วย${NEEDED_WEAPON[p.weapon]}`,
  youGainEnergy: (p) => `คุณได้รับพลังงาน ${p.amount}`,
  allYourSkillsAreRecharged: () => "สกิลทั้งหมดของคุณพร้อมใช้ทันที",
  yourPartyIsHealedFor: (p) => `ปาร์ตี้ของคุณได้รับการรักษา ${p.amount}`,
  takeDamage: (p) => `${p.upTo}ได้รับ${damageOf(typeWord(p.type))} ${p.amount}`,
  areHealedFor: (p) => `${p.upTo}ได้รับการรักษา ${p.amount}`,
  composedUpToText: (p) => `${p.upTo}: ${p.text}`,
  ifTargetFoeDiesWhileHexedWith: (p) =>
    p.bearerIsFoe ? "ถ้าศัตรูเป้าหมายตายขณะติดคำสาปนี้" : "ถ้าพันธมิตรตายขณะมีมนตร์เสริมนี้",
  and3: (p) => `${p.who} ${p.flatMap}`,
  hasASpellInterrupted: () => "ถูกขัดจังหวะเวท",
  isStruckForDamageWhileUsingA: (p) => `ถูกโจมตีด้วย${damageOf(p.damageType)}ขณะใช้สกิล`,
  takesDamageFromAFoe: (p) => `ได้รับ${damageOf(p.damageType)}จากศัตรู`,
  takesMoreThanDamageFromAFoe: (p) => `ได้รับความเสียหายมากกว่า ${p.minDamage} จากศัตรู`,
  hasItsHealthDroppedBelowByDamage: (p) =>
    `ถูกความเสียหายทำให้พลังชีวิตลดต่ำกว่า ${p.healthBelow}%`,
  isMoreThanFromYou: (p) => `อยู่ห่างจากคุณเกิน ${p.apartBeyond}`,
  hitsWithAAttack: (p) => `โจมตี${chainIds(p.chainRole)}โดน`,
  isHitByAnAttackAAttack: (p) =>
    `ถูกการโจมตี${p.role === undefined ? "" : chainIds(p.role)}ของผู้ร่ายโจมตีโดน`,
  blocksAAttack: (p) => `บล็อกการโจมตี${weaponKind(p.blocked)}`,
  losesAEnchantment: (p) => `เสียมนตร์เสริม${p.name}`,
  hex2: (p) => `คำสาป${scope(p.scopeAdjective)}`,
  appliesAnAToAFoe: (p) => `ใส่${p.words}ให้ศัตรู`,
  spell: (p) => (p.type === undefined ? "เวท" : typeName(p.type)),
  onAllyAnAllyAFoe: (p) => `ใส่${p.targets === "ally" ? "พันธมิตร" : "ศัตรู"}`,
  castsAnA: (p) => `ร่าย${skillWords(p.words)}${p.on}`,
  non: (p) => `ไม่ใช่${TYPE_FIRST[p.notType]}`,
  elite: () => "อีลิท",
  adrenal: () => "อะดรีนาลีน",
  skill: () => "สกิล",
  isTargetedByYour: (p) => `ถูก${skillWords(p.words)}ของคุณเล็งเป้า`,
  on: (p) => (p.targets === undefined ? "" : `ใส่${TARGETS_WORDS[p.targets]}`),
  usesAnA: (p) => `ใช้${skillWords(p.words)}${p.on}`,
  health2: (p) => `พลังชีวิต ${p.amount}`,
  energy3: (p) => `พลังงาน ${p.amount}`,
  takeDamage2: (p) => `ได้รับ${damageOf(typeWord(p.type))} ${p.amount}`,
  loseAllAllS: (p) => `เสีย${spaced(p.category)} ${countOf(p.value)}`,
  all2: (p) => `${p.side}ทั้งหมด`,
  upTo: (p) => `${p.side}สูงสุด ${p.maxTargets} ตัว`,
  withinOfThatCreature: (p) =>
    AREA_AROUND_CREATED.get(p.radius) ?? `ภายในระยะ ${p.radius2} จากสิ่งมีชีวิตนั้น`,
  gain: (p) => `ได้รับ${p.answer}`,
  youGain: (p) => `${p.when}: ${p.gains ? `คุณได้รับ${p.answers}` : p.answers}`,
  onIt: () => "บนตัวมัน",
  damageOnIt: (p) => `${p.value}${damageOf(typeWord(p.type))} ${p.amount} ${p.perCount}`,
  composedWhenWhat: (p) => `${p.when}: ${p.what}`,
  itsAdjacentAllies: () => "พันธมิตรที่ประชิดมัน",
  itsAlliesWithin: (p) => `พันธมิตรของมัน${p.area ?? `ภายในระยะ ${p.radius}`}`,
  itsAdjacentAlliesItsAlliesWithin: (p) => (!p.bearerIsFoe ? `${p.foesWithin}${p.only}` : p.value),
  bearerBlocksMeleeMeleeProjectile: (p) =>
    p.on === "bearer-blocks-melee" ? "ระยะประชิด" : "ด้วยกระสุน",
  whenYouBlockYouAndAlliesAre: (p) =>
    `เมื่อคุณบล็อก คุณและพันธมิตร${p.area}ได้รับการรักษา ${p.amount}`,
  eachBlockCostsYouEnergyOrThis: (p) =>
    `การบล็อกแต่ละครั้งทำให้คุณเสียพลังงาน ${p.amount} หรือสิ่งนี้สิ้นสุด`,
  youGainEnergyForEachSuccessfulAttack: (p) =>
    `คุณได้รับพลังงาน ${p.amount} ต่อการโจมตี${weaponKind(p.kind)}แต่ละครั้งที่บล็อกได้`,
  wheneverYouBlockAAttackThisWay: (p) =>
    `ทุกครั้งที่คุณบล็อกการโจมตี${weaponKind(p.kind)}ด้วยวิธีนี้ ผู้โจมตีได้รับ${damageOf(typeWord(p.type))} ${p.amount}`,
  withinOfYouFoes: (p) => `ศัตรู${AREA_TEXT.get(p.radius) ?? `ภายในระยะ ${p.radius2} จากคุณ`}`,
  ifYouBlockAAttackSufferFrom: (p) =>
    `ถ้าคุณบล็อกการโจมตี${weaponKind(p.kind)} ${p.foes}ติด${p.statusName} ${p.resolveMagnitudeAtRanks} วินาที`,
  ifYouBlockAAttack: (p) => `ถ้าคุณบล็อกการโจมตี${weaponKind(p.kind)} ${p.foes}: ${p.text}`,
  stealsHealthFromThatFoe: (p) => `ขโมยพลังชีวิต ${p.amount} จากศัตรูนั้น`,
  loses: (p) => `เสีย${CATEGORY[p.category]} ${countOf(p.count)}`,
  itTakesDamage: (p) => `มันได้รับ${damageOf(typeWord(p.type))} ${p.amount}`,
  takeDamage3: (p) => `${p.splashed}ได้รับ${damageOf(typeWord(p.type))} ${p.amount}`,
  thatAttackIsInterruptedAndAnd: (p) => `${p.when} การโจมตีนั้นถูกขัดจังหวะ และ${p.hurt}`,
  itIsInterruptedAndYouLoseEnergy: (p) =>
    `${p.when} มันถูกขัดจังหวะ และคุณเสียพลังงาน ${p.amount} หรือสิ่งนี้สิ้นสุด`,
  ofThatSkillSBaseEnergyCost: (p) => `${p.share} ของค่าพลังงานพื้นฐานของสกิลนั้น`,
  energy4: (p) => `พลังงาน ${p.amount}`,
  youAreHealedAreHealedIsHealed: (p) =>
    p.bearerIsCaster && p.length === 0 ? "คุณได้รับการรักษา" : "ได้รับการรักษา",
  forOfThatSkillSEnergyCost: (p) => `${p.healed} ${p.share} ของค่าพลังงานของสกิลนั้น`,
  forWord: (p) => `${p.healed} ${p.amount}`,
  plus: () => " บวก ",
  youGainGainsPlus: (p) => `${p.bearerIsCaster ? "คุณได้รับ" : "ได้รับ"}${p.gains}`,
  theNearestOf: (p) => `${p.splashed}ที่ใกล้ที่สุด`,
  upTo2: (p) => `${p.splashed}สูงสุด ${p.maxTargets} ตัว`,
  itAndLoseEnergy: (p) => `มันและ${p.others}เสียพลังงาน ${p.amount}`,
  bearerFoesFoesOtherFoes: (p) => (p.to === "bearer-foes" ? "ศัตรู" : "ศัตรูอื่น"),
  inTheAreaSufferItToo: (p) => `${p.who}ในพื้นที่ได้รับผลนี้ด้วย`,
  ifASpellItThatSkill: (p) => (p.spellsOnly ? "ถ้าเป็นเวท สิ่งนั้น" : "สกิลนั้น"),
  takesThisSkillSSlotForSeconds: (p) => `${p.which}มาแทนที่ช่องของสกิลนี้ ${p.seconds} วินาที`,
  youEnterTheSameStance: () => "คุณเข้าสู่ท่าต่อสู้เดียวกัน",
  youLoseEnergyOrThisEnds: (p) => `คุณเสียพลังงาน ${p.amount} หรือสิ่งนี้สิ้นสุด`,
  thatAttackIsInterrupted: (p) => `${p.when} การโจมตีนั้นถูกขัดจังหวะ`,
  takes: (p) => `ได้รับ${p.dealt} ${p.when}`,
  bearerFatalDamageNegatedAnd: (p) => (p.on === "bearer-fatal-damage-negated" ? "และ" : p.when),
  theFoeWhoDealtItTakesDamage: (p) =>
    `${p.then} ศัตรูที่สร้างความเสียหายนั้นได้รับ${damageOf(typeWord(p.type))} ${p.amount}`,
  thatAttackerIsHealedFor: (p) => `${p.when} ผู้โจมตีนั้นได้รับการรักษา ${p.amount}`,
  bearerGainsEnchantmentEnchantmentHexOrEnchantment: (p) =>
    p.on === "bearer-gains-enchantment" ? "มนตร์เสริม" : "คำสาปหรือมนตร์เสริม",
  theCasterOfThatTakesDamage: (p) =>
    `${p.when} ผู้ร่าย${p.gained}นั้นได้รับ${damageOf(typeWord(p.type))} ${p.amount}`,
  theHealerTakesDamage: (p) => `${p.when} ผู้รักษาได้รับ${damageOf(typeWord(p.type))} ${p.amount}`,
  ofThatTarget: (p) => `${p.upTo}ของเป้าหมายนั้น ${p.what}${p.paid}`,
  healsItsCasterFor: (p) => `รักษาผู้ร่าย ${p.amount} ${p.when}`,
  itsCasterGainsEnergy: (p) => `ผู้ร่ายได้รับพลังงาน ${p.amount} ${p.when}`,
  theNextSkillYouUseItUses: (p) =>
    `สกิลถัดไปที่${p.bearerIsCaster ? "คุณ" : "มัน"}ใช้คูลดาวน์นานขึ้น ${p.seconds} วินาที`,
  itsCasterStealsHealth: (p) => `ผู้ร่ายขโมยพลังชีวิต ${p.amount} ${p.when}`,
  theNearestOfTakes: (p) => `${p.allies}ที่ใกล้ที่สุดได้รับ`,
  take: (p) => `${p.allies}ได้รับ`,
  upToTake: (p) => `${p.allies}สูงสุด ${p.maxTargets} ตัวได้รับ`,
  composedAlliesText: (p) => `${p.allies}: ${p.text}`,
  onAFoe: (p) => `${p.when}ใส่ศัตรู`,
  adjacentToYou: () => "ที่ประชิดคุณ",
  withinAroundYou: (p) => `${p.area ?? `ภายในระยะ ${p.radius}`}รอบตัวคุณ`,
  otherAdjacentToYouWithinAroundYou: (p) =>
    `${SPLASH_SIDE[p.hits]}${p.includesCentre === true ? "" : "อื่น"}${p.value}`,
  takeDamage4: (p) => `${p.yours} ${p.reached}ได้รับ${damageOf(typeWord(p.type))} ${p.amount}`,
  composedYoursReachedText: (p) => `${p.yours} ${p.reached}: ${p.text}`,
  composedBearerIsCasterSaid: (p) =>
    p.bearerIsCaster ? yourCondition(p.said) : p.said.replace(/^ถ้าเป้าหมาย/, "ถ้ามัน"),
  composedWhenConditionText: (p) => `${p.when} ${p.condition}: ${p.text}`,
  bearer: (p) => (p.target === "bearer" ? p.bearer : p.text),
  skillTargetAroundItsTarget: (p) => (p.at === "skill-target" ? " (รอบเป้าหมายของมัน)" : ""),
  withYourNext: (p) =>
    `ใน${/^\d/.test(p.next) ? " " : ""}${p.next}ถัดไปของคุณ${p.around}: ${p.text}`,
  costsCostEnergy: (p) => `ใช้พลังงาน ${p.energyBase}`,
  costsCostLessEnergy: (p) => `ใช้พลังงานน้อยลง ${p.energyPercentOff}`,
  costsCostLessEnergyMinimum: (p) =>
    `ใช้พลังงานน้อยลง ${p.energyDiscount} (ขั้นต่ำ ${p.energyFloor})`,
  costsCostMoreEnergy: (p) => `ใช้พลังงานมากขึ้น ${p.energySurcharge}`,
  castsCastInstantly: () => "ร่ายได้ทันที",
  castsCastFaster: (p) => `ร่ายเร็วขึ้น ${p.activationMultiplier}`,
  takesTakeAsLongToCast: (p) => `ใช้เวลาร่าย ${p.activationMultiplier} เท่า`,
  castsCastFaster2: (p) => `ร่ายเร็วขึ้น ${p.activationSecondsLess}`,
  rechargesRechargeFaster: (p) => `คูลดาวน์เร็วขึ้น ${p.rechargeFaster}`,
  rechargesRechargeSlower: (p) => `คูลดาวน์ช้าลง ${p.rechargeSlower}`,
  lastsLastLongerShorter: (p) =>
    `อยู่${p.durationMultiplier2 > 1 ? "นานขึ้น" : "สั้นลง"} ${p.durationMultiplier}`,
  healsHealLessMoreNotTheDivine: (p) =>
    `รักษา${p.healMultiplier < 1 ? "น้อยลง" : "มากขึ้น"} ${p.value}${p.sparesDivineFavor ? " ไม่รวมโบนัสพรสวรรค์" : ""}`,
  isAreNotEasilyInterrupted: () => "ไม่ถูกขัดจังหวะได้ง่าย",
  overcastYouBy: (p) => `ทำให้คุณโอเวอร์คาสต์ ${p.overcastPerUse}`,
  andAttack: (p) => `การโจมตี${chainIds(p.chainRoles)}`,
  attackSkillSkill: (p) =>
    p.weapon !== undefined
      ? `สกิลโจมตี${weaponKind(p.weapon)}`
      : p.type === undefined
        ? "สกิล"
        : spaced(p.type),
  hexHexesS: (p) => spaced(p.kind),
  thatTargetsAFoeThatTargetA: () => "ที่เล็งศัตรู",
  thatTargetsYouThatTargetYou: () => "ที่เล็งตัวคุณ",
  halfRanged: () => "ระยะครึ่ง",
  notFlashEnchantments: (p) => (p.notFlash ? " (ไม่รวมมนตร์เสริมฉับพลัน)" : ""),
  whileHoldingAnItem2: (p) => (p.whileHoldingItem ? "ขณะถือไอเทม " : ""),
  nextNext: (p) => (p.one ? `${p.whose}ในครั้งถัดไป` : `${p.whose}ใน ${p.uses} ครั้งถัดไป`),
  cannotBeInterrupted: () => "ไม่สามารถถูกขัดจังหวะ",
  cannotBeBlocked: () => "บล็อกไม่ได้",
  costsLessEnergy: (p) => `ใช้พลังงานน้อยลง ${p.energyDiscount}`,
  castsInstantly: () => "ร่ายได้ทันที",
  rechargesInstantly: () => "พร้อมใช้ทันที",
  s2: (p) => `${p.value} วินาที`,
  takesSLongerToRecharge: (p) => `คูลดาวน์นานขึ้น ${p.extraRechargeSeconds}`,
  yourNextAnd: (p) => `${p.NEXT_SKILL_KIND}ถัดไปของคุณ${p.does}`,
  youLoseAllEnergyAsItIs: () => "คุณเสียพลังงานทั้งหมดเมื่อร่าย",
  youGainOfItsEnergyCost: (p) => `คุณได้รับ ${p.energyGainOfCost} ของค่าพลังงานของมัน`,
  itRechargesFaster: (p) => `มันคูลดาวน์เร็วขึ้น ${p.fraction}%`,
  rechargesInstantly2: (p) => `${p.name}พร้อมใช้ทันที`,
  forYourNextSkill: () => "สำหรับสกิลถัดไปของคุณ",
  ifItIsAAnd: (p) => `ถ้าเป็น${p.kind} ${p.does}`,
  suffer: (p) => `ติด${p.sufferedWhat}`,
  forWord2: (p) => `${p.statusName} ${p.durationSeconds} (${p.status})`,
  a: (p) => `${spaced(p.category)}${p.owners}`,
  ifItInterruptsASkill: () => "ถ้ามันขัดจังหวะสกิล",
  ifThatActionWasASpell: () => "ถ้าการกระทำนั้นเป็นเวท",
  ifThatActionWasAnAttack: () => "ถ้าการกระทำนั้นเป็นการโจมตี",
  ifItKillsTheTarget: () => "ถ้ามันฆ่าเป้าหมาย",
  ifItResurrects: () => "ถ้ามันชุบชีวิต",
  ifASpiritDiedInThisWay: () => "ถ้ามีวิญญาณตายด้วยวิธีนี้",
  ifWasRemoved: (p) => `ถ้า${CATEGORY[p.category]}ถูกลบ`,
  ifItRemoves: (p) => `ถ้ามันลบ${CATEGORY[p.category]}`,
  ifTargetIsBelowHealth: (p) => `ถ้าเป้าหมายมีพลังชีวิตต่ำกว่า ${p.fraction}%`,
  ifTargetIsAboveHealth: (p) => `ถ้าเป้าหมายมีพลังชีวิตสูงกว่า ${p.fraction}%`,
  ifYouHaveLessThanHealth: (p) => `ถ้าคุณมีพลังชีวิตต่ำกว่า ${p.fraction}%`,
  ifYouHaveLessHealthThanYour: () => "ถ้าคุณมีพลังชีวิตน้อยกว่าสัตว์เลี้ยงของคุณ",
  ifYourPetHasLessHealthThan: () => "ถ้าสัตว์เลี้ยงของคุณมีพลังชีวิตน้อยกว่าคุณ",
  ifItFollowsOffHandAnOff: (p) => `ถ้าใช้ต่อจากการโจมตี${chainIds(p.role)}`,
  ifTargetHas: (p) => `ถ้าเป้าหมายมี${categoryIds(p.filteredCategory)}`,
  ifTargetHasOr: (p) => `ถ้าเป้าหมายมี${categoryIds(p.categories)}`,
  ifYouHave: (p) => `ถ้าคุณมี${CATEGORY[p.category]}`,
  ifYouHaveA: (p) => `ถ้าคุณมี${CATEGORY[p.category]}${p.name}`,
  other: (p) => (p.excluding === undefined ? "" : "อื่น"),
  ifYouHaveNo: (p) => `ถ้าคุณไม่มี${CATEGORY[p.category]}${p.other}`,
  ifYouHaveNo2: (p) => `ถ้าคุณไม่มี${CATEGORY[p.category]}${p.name}${p.other}`,
  ifTargetIsCastingASpellOr: (p) =>
    p.orChant === true ? "ถ้าเป้าหมายกำลังร่ายเวทหรือบทสวด" : "ถ้าเป้าหมายกำลังร่ายเวท",
  ifTargetIsUsingASkill: () => "ถ้าเป้าหมายกำลังใช้สกิล",
  ifTargetHasNoOtherHex: (p) => `ถ้าเป้าหมายไม่มีคำสาป${p.name}อื่น`,
  ifTargetIsNotAdjacentToAny: () => "ถ้าเป้าหมายไม่ได้อยู่ประชิดพันธมิตรคนใด",
  ifTargetIsNotNearAnyAllies: () => "ถ้าเป้าหมายไม่ได้อยู่ใกล้พันธมิตรคนใด",
  ifTargetHasNoAlliesWithin: (p) => `ถ้าเป้าหมายไม่มีพันธมิตรภายในระยะ ${p.radius}`,
  ifTargetIsNearAnyOfYour: () => "ถ้าเป้าหมายอยู่ใกล้พันธมิตรคนใดของคุณ",
  ifAnyOfYourAlliesIsWithin: (p) => `ถ้าพันธมิตรคนใดของคุณอยู่ภายในระยะ ${p.radius} จากเป้าหมาย`,
  ifTargetIsWithinEarshot: () => "ถ้าเป้าหมายอยู่ในระยะได้ยิน",
  ifTargetIsWithinOfYou: (p) => `ถ้าเป้าหมายอยู่ภายในระยะ ${p.radius} จากคุณ`,
  ifTargetIsNotMoving: () => "ถ้าเป้าหมายไม่ได้เคลื่อนที่",
  ifTargetIsKnockedDown: () => "ถ้าเป้าหมายถูกล้มอยู่",
  ifTargetIsMoving: () => "ถ้าเป้าหมายกำลังเคลื่อนที่",
  ifTargetIsAFoe: () => "ถ้าเป้าหมายเป็นศัตรู",
  ifTargetIsMovingFasterThanNormal: () => "ถ้าเป้าหมายเคลื่อนที่เร็วกว่าปกติ",
  ifAnyFoeIsKnockedDownIf: (p) =>
    p.knockedDown === true ? `ถ้าศัตรู${p.where}ตัวใดถูกล้มอยู่` : `ถ้าศัตรูตัวใดอยู่${p.where}`,
  ifYouHitOrMoreFoes: (p) => `ถ้าคุณโจมตีโดนศัตรูตั้งแต่ ${p.atLeast} ตัวขึ้นไป`,
  ifNumberOrMore: (p) => `ถ้า${p.countAll}มีตั้งแต่ ${p.atLeast} ขึ้นไป`,
  ifAreNoMoreThan: (p) => `ถ้า${p.countAll}ไม่มากกว่า${p.countAll2}`,
  ifTargetHas2: (p) => `ถ้าเป้าหมายมีสถานะ${p.statusName}`,
  ifTargetDoesNotHave: (p) => `ถ้าเป้าหมายไม่มีสถานะ${p.statusName}`,
  ifYouHaveMoreEnergyThanTarget: () => "ถ้าคุณมีพลังงานมากกว่าเป้าหมาย",
  ifYouHaveLessThanEnergy: (p) => `ถ้าคุณมีพลังงานน้อยกว่า ${p.amount}`,
  ifYouAreOvercast: () => "ถ้าคุณโอเวอร์คาสต์อยู่",
  ifYouWield: (p) => `ถ้าคุณถือ${NEEDED_WEAPON[p.weapon]}`,
  ifYouHoldAShield: () => "ถ้าคุณถือโล่",
  ifYouAreHoldingAnItem: () => "ถ้าคุณถือไอเทมอยู่",
  ifTargetHasLessHealthThanYou: () => "ถ้าเป้าหมายมีพลังชีวิตน้อยกว่าคุณ",
  ifTargetHasMoreHealthThanYou: () => "ถ้าเป้าหมายมีพลังชีวิตมากกว่าคุณ",
  ifTargetIsAttacking: () => "ถ้าเป้าหมายกำลังโจมตี",
  ifTargetIsNotAttacking: () => "ถ้าเป้าหมายไม่ได้กำลังโจมตี",
  ifTargetIsCastingASpellOr2: () => "ถ้าเป้าหมายกำลังร่ายเวทหรือโจมตี",
  ifTargetIsASummonedCreature: () => "ถ้าเป้าหมายเป็นสิ่งมีชีวิตที่ถูกอัญเชิญ",
  ifNoSpiritIsWithinOfYou: (p) =>
    `ถ้าไม่มีวิญญาณอยู่${AREA_TEXT.get(p.radius) ?? `ภายในระยะ ${p.radius2}`}จากคุณ`,
  ifASpiritIsWithinOfYou: (p) =>
    `ถ้ามีวิญญาณอยู่${AREA_TEXT.get(p.radius) ?? `ภายในระยะ ${p.radius2}`}จากคุณ`,
  ifYouControlOrFewerS: (p) =>
    `ถ้าคุณควบคุม${p.creature === "minion" ? "มินเนียน" : p.creature === "spirit" ? "วิญญาณ" : spaced(p.creature)}ไม่เกิน ${p.count} ตัว`,
  ifASpiritOrACorpseIs: (p) =>
    `ถ้ามีวิญญาณหรือศพอยู่${AREA_TEXT.get(p.radius) ?? `ภายในระยะ ${p.radius2}`}จากคุณ`,
  ifAnAllyIsDeadWithin: (p) =>
    `ถ้ามีพันธมิตรตายอยู่${AREA_TEXT.get(p.radius) ?? `ภายในระยะ ${p.radius2}`}`,
  ifTargetIsNearACorpseOr: () => "ถ้าเป้าหมายอยู่ใกล้ศพ หรือสัตว์เลี้ยงของมันตายแล้ว",
  ifTargetIsWithinOfACorpse: (p) =>
    `ถ้าเป้าหมายอยู่ภายในระยะ ${p.radius} จากศพ หรือสัตว์เลี้ยงของมันตายแล้ว`,
  composedType: (p) => (p.type === undefined ? "" : typeWord(p.type)),
  healthForEachAllyMax: (p) =>
    ` +${p.amount} พลังชีวิตต่อพันธมิตรแต่ละคน${p.area} (สูงสุด ${p.max})`,
  allPartyMembers: () => "สมาชิกปาร์ตี้ทุกคน",
  allItsPartyMembers: () => "สมาชิกปาร์ตี้ของมันทุกคน",
  allAlliedMinions: () => "มินเนียนฝ่ายพันธมิตรทั้งหมด",
  yourOtherMinions: () => "มินเนียนอื่นของคุณ",
  within2: (p) => `${p.Who}${p.area ?? `ภายในระยะ ${p.radius}`}`,
  adjacent: (p) => `${p.who}ที่ประชิด`,
  nearby: (p) => `${p.who}ที่อยู่ใกล้เคียง`,
  within3: (p) => (p.area === undefined ? `${p.Who}ภายในระยะ ${p.radius}` : `${p.Who}${p.area}`),
  loseThatSame: (p) => `เสีย${CATEGORY[p.category]}อันเดียวกันนั้น`,
  loseAllAll: (p) => `เสีย${CATEGORY[p.category]}ทั้งหมด`,
  onThem: () => "บนตัวพวกมัน",
  loseOneForEachOnThem: (p) => `เสีย${CATEGORY[p.category]} 1 อย่างต่อ${p.countEach}`,
  lose: (p) => `เสีย${CATEGORY[p.category]} ${countOf(p.count)}`,
  enchantmentAnA: () => "",
  with4: (p) => (p.onlyBearing === undefined ? "" : `ที่มี${spaced(p.onlyBearing)}`),
  usingSkills: (p) => (p.onlyUsing === undefined ? "" : `ที่ใช้สกิล${typeName(p.onlyUsing)}`),
  dead: (p) => (p.dead === true ? `${p.living}ที่ตายแล้ว` : p.living),
  targetAndCasterAroundYouCasterAround: (p) =>
    `${p.includesCentre === true ? `เป้าหมายและ${p.reached}` : p.reached}${p.around === "caster" ? "รอบตัวคุณ" : ""}${p.alsoAround === "caster" ? "รอบเป้าหมายและรอบตัวคุณ" : ""}${p.bearing}${p.using}${p.onlyIf}`,
  upTo3: (p) => `${p.who}สูงสุด ${p.maxTargets} ตัว`,
  inItsRange: () => "ในระยะของมัน",
  inTheArea: () => "ในพื้นที่",
  foes: () => "ศัตรู",
  allEveryoneYouAndAlliesAllies: (p) =>
    p.affects === "all" ? "ทุกคน" : p.includesCaster ? "คุณและพันธมิตร" : "พันธมิตร",
  enemiesFoesAllEveryoneYouAndAllies: (p) =>
    `${p.value}${AREA_TEXT.get(p.radius) ?? `ภายในระยะ ${p.radius2}`}`,
  whenSprung: () => "เมื่อกับดักทำงาน",
  after: (p) => `หลังจาก ${seconds(p.delaySeconds)}`,
  everyFor: (p) => `ทุก ${seconds(p.everySeconds)} เป็นเวลา ${seconds(p.count)}`,
  whenItEnds: (p) => `เมื่อสิ้นสุด ${p.whom}: `,
  springsByItselfAsItsTimeRuns: () => "ทำงานเองเมื่อหมดเวลา",
  composedWhoText: (p) => `${p.who}: ${p.text}`,
  composedEndingText: (p) => `${p.ending}${p.text}`,
  composedConditionText: (p) => `${p.condition}: ${p.text}`,
  itsAttacksDealDamage: (p) => `การโจมตีของมันสร้างความเสียหาย ${p.magnitude}`,
  thisSpiritLosesHealth: (p) => `วิญญาณนี้เสียพลังชีวิต ${p.magnitude}`,
  composedCondition: (p) => `${p.condition}: `,
  itsAttacks: (p) => `การโจมตีของมัน: ${p.when}${p.what}`,
  health3: (p) => `พลังชีวิต ${p.health}`,
  health4: (p) => `พลังชีวิต ${p.health} (${p.health2})`,
  level: (p) => `เลเวล ${p.marked} `,
  lastsSeconds: (p) => ` อยู่ ${p.durationSeconds} วินาที`,
  composedCountNameLevelTextHealthTextLasts: (p) =>
    `${p.name} ${p.count} ตัว (${p.levelText}${p.healthText}${p.lasts})`,
  itsAttacksDealDamage2: (p) => `การโจมตีของมันสร้างความเสียหาย ${p.value}`,
  onlyOneAtATimeANew: () => "มีได้ทีละตัวเท่านั้น: ตัวใหม่จะฆ่าตัวเก่า",
  leavesCorpseCorpsesWhenItDies: (p) => `ทิ้งศพ ${p.corpses} ศพเมื่อตาย`,
  whenItDiesStandsUpInIts: (p) => `เมื่อมันตาย ${p.text}จะลุกขึ้นแทนที่`,
  listSemicolon: () => "; ",
  inItsRange2: (p) => AREA_TEXT.get(p.radius) ?? "ในระยะของมัน",
  composedAffectsWhere: (p) => `${AURA_WHO[p.affects]}${p.where}`,
  whenItDiesUnderHealthBeginFor: (p) =>
    `เมื่อมันตาย ${p.who}ที่มีพลังชีวิตต่ำกว่า ${p.below} จะติด${p.statusName} ${p.duration} วินาที`,
  whenItDiesDeadPartyMembersAre: (p) =>
    `เมื่อมันตาย สมาชิกปาร์ตี้ที่ตายแล้ว${p.where}จะถูกชุบชีวิตพร้อมพลังชีวิต ${p.health}% และพลังงาน 0`,
  damageTakeDamageAreHealedForHealth: (p) =>
    p.effect === "damage" ? `ได้รับความเสียหาย ${p.amount}` : `ได้รับการรักษาพลังชีวิต ${p.amount}`,
  max: (p) => ` (สูงสุด ${p.max})`,
  whenItDiesPerSecondItLived: (p) =>
    `เมื่อมันตาย ${p.who}${p.what} ต่อวินาทีที่มันมีชีวิตอยู่${p.max}`,
  everySecondsHealsTheMostHurtNon: (p) =>
    `ทุก ${p.everySeconds} วินาที: รักษาพันธมิตรที่ไม่ใช่วิญญาณซึ่งบาดเจ็บมากที่สุด${p.where} ${p.heal} พลังชีวิต`,
  whenANonSpiritDiesInIts: () => "เมื่อสิ่งที่ไม่ใช่วิญญาณตายในระยะของมัน",
  nearby2: (p) => AREA_TEXT.get(p.radius) ?? "ที่อยู่ใกล้เคียง",
  itsConditionsSpreadToEachNonSpirit: (p) =>
    `${p.when} สภาวะผิดปกติของมันแพร่ไปยังทุกตัวที่ไม่ใช่วิญญาณ${p.where}ซึ่งมีสภาวะผิดปกติ`,
  eachOfItsTypeInItsRange: (p) =>
    `${p.when} ทุกตัวในประเภทเดียวกันในระยะของมันที่มีพลังชีวิตต่ำกว่า ${p.below} ได้รับความเสียหาย ${p.damage}`,
  holdingAnItem: (p) => (p.onlyWhileHoldingItem ? "ที่ถือไอเทม" : ""),
  composedWhoWhereHoldingStatus: (p) => `${p.who}${p.where}${p.holding}: ${p.status}`,
  perFoeHit: (p) => (p.perTarget === undefined ? "" : " ต่อศัตรูที่โจมตีโดนแต่ละตัว"),
  forEachMeleeAttackSkillOnYour: (p) =>
    ` ต่อสกิลโจมตีระยะประชิดแต่ละอันบนแถบของคุณ (สูงสุด ${p.max})`,
  withinEarshot: (p) => (p.radius === AREA_EARSHOT ? "ภายในระยะได้ยิน" : p.area),
  forEverySummonedCreatureYouControlMaximum: (p) =>
    ` ต่อสิ่งมีชีวิตที่อัญเชิญแต่ละตัวที่คุณควบคุม${p.where} (สูงสุด ${p.max} พลังงาน)`,
  composedZeroAloneEachText: (p) => (p.zero ? `${p.alone} ${p.each}` : `${p.text} +${p.each}`),
  maximum: (p) => ` (สูงสุด ${p.max})`,
  forEach: (p) => `ต่อ${p.countEach}${p.max}`,
  pointOfEnergyGained: () => "แต้มพลังงานที่ได้รับ",
  pointOfEnergyRestrictedByOvercast: () => "แต้มพลังงานที่ถูกโอเวอร์คาสต์จำกัด",
  skillDisabledInThisWay: () => "สกิลที่ถูกปิดใช้งานด้วยวิธีนี้",
  orCasterOnYou: (p) =>
    `${categoryIds(p.categories)}${p.on === "caster" ? "บนตัวคุณ" : p.onTarget}`,
  ofYourRecharging: (p) => {
    // "Beast Mastery skills" arrives as "<attribute> <kind>": the kind leads in Thai.
    const [first = "", ...rest] = p.rechargingSkillsNoun.split(" ");
    const noun = rest.length === 0 ? first : `${rest.join(" ")}${first}`;
    return `${noun}ของคุณที่กำลังคูลดาวน์`;
  },
  pointOfEnergyCasterYouHaveThey: (p) => `แต้มพลังงานที่${p.on === "caster" ? "คุณ" : "พวกมัน"}มี`,
  orRemoved: (p) => `${categoryIds(p.categories)}ที่ถูกลบ`,
  orLost: (p) => `${categoryIds(p.categories)}${p.name}ที่เสียไป`,
  enchantmentYouAreMaintaining: () => "มนตร์เสริมที่คุณคงไว้",
  secondItWasInEffect: () => "วินาทีที่มันมีผล",
  foeKnockedDown: () => "ศัตรูที่ถูกล้ม",
  youHaveEquipped: (p) => `${spaced(p.type)}ที่คุณติดตั้ง`,
  adrenalineSkillTheyHave: () => "สกิลอะดรีนาลีนที่พวกมันมี",
  foeHit: () => "ศัตรูที่โจมตีโดน",
  within4: (p) => `${p.perCountNoun}${within(p.radius, p.radius2)}`,
  attacksSkillsS: (p) =>
    p.weapon !== undefined
      ? `การโจมตีด้วย${NEEDED_WEAPON[p.weapon]}`
      : p.type === undefined
        ? "สกิล"
        : spaced(p.type),
  casterYourTargetS: (p) => (p.on === "caster" ? "ของคุณ" : "ของเป้าหมาย"),
  s3: (p) => p.perCountNoun,
  pointOfOvercast: () => "แต้มโอเวอร์คาสต์",
  skillDisabled: () => "สกิลที่ถูกปิดใช้งาน",
  rechargingSkill: () => "สกิลที่กำลังคูลดาวน์",
  pointOfEnergy: () => "แต้มพลังงาน",
  removedOr: (p) => `${categoryIds(p.categories)}ที่ถูกลบ`,
  removedOr2: (p) => `${categoryIds(p.categories)}${p.name}ที่ถูกลบ`,
  maintainedEnchantment: () => "มนตร์เสริมที่คงไว้",
  secondHeld: () => "วินาทีที่ถือไว้",
  adrenalineSkill: () => "สกิลอะดรีนาลีน",
  deadAlly: () => "พันธมิตรที่ตายแล้ว",
  knockedDownFoeFoe: (p) => (p.knockedDown === true ? "ศัตรูที่ถูกล้ม" : "ศัตรู"),
  ally: () => "พันธมิตร",
  neverAbove: (p) => ` ไม่เกิน ${p.upTo}`,
  forEachRemoved: (p) =>
    p.toTarget === true || p.perRemoved === undefined
      ? ""
      : ` ต่อ${categoryIds(p.perRemoved)}แต่ละอันที่ถูกลบ`,
  perPointLost: (p) => (p.perEnergyLost === undefined ? "" : " ต่อแต้มที่เสียไป"),
  armorPenetration: (p) => ` (เจาะเกราะ ${p.armorPenetration}%)`,
  dealsDamage2: (p) =>
    `สร้าง${damageOf(typeWord(p.type))} ${p.magnitude}${p.perPointLost}${p.penetration}`,
  deals: () => "สร้างความเสียหาย",
  damage2: (p) => (p.type === "typeless" ? "" : ` (${damageOf(typeWord(p.type))})`),
  composedCountedConditionAmount: (p) => `${p.counted}; ${p.condition}: +${p.amount}`,
  gainHealthEqualToThisSpellS: () => "ได้รับพลังชีวิตเท่ากับโบนัสพรสวรรค์ของเวทนี้",
  healsIfRelievedOf: (p) => `รักษา ${p.amount} ถ้าหายจาก${p.name}`,
  healsForOfYourCurrentHealthMaximum: (p) =>
    `รักษา ${p.magnitude} ของพลังชีวิตปัจจุบันของคุณ (สูงสุด ${p.max} พลังชีวิต)`,
  youGainHealth: (p) => `คุณได้รับพลังชีวิต ${p.amount}`,
  yourPetGainsHealth: (p) => `สัตว์เลี้ยงของคุณได้รับพลังชีวิต ${p.amount}`,
  ownerHealsItsOwnerForHealsFor: (p) =>
    p.recipient === "owner" ? `รักษาเจ้าของ ${p.amount}` : `รักษา ${p.amount}`,
  healsForEachRemovedHealsForEach: (p) =>
    p.perRemoved !== undefined
      ? `รักษา ${p.amount} ต่อ${categoryIds(p.perRemoved)}แต่ละอันที่ถูกลบ`
      : p.perDestroyedSpirit === true
        ? `รักษา ${p.amount} ต่อวิญญาณแต่ละตัวที่ถูกทำลาย`
        : p.perEnergyLost === true
          ? `${p.recipient === "caster" ? "คุณได้รับการรักษา" : "รักษา"} ${p.amount} ต่อแต้มพลังงานที่เสียไป`
          : p.perUsedSkillEnergy === true
            ? `รักษา ${p.magnitude} ของค่าพลังงานของเวทนั้น`
            : p.value,
  casterYouGainHeals: (p) => (p.recipient === "caster" ? "คุณได้รับ" : "รักษา"),
  health5: () => " พลังชีวิต",
  casterOnTargetFoeOnThem: (p) => (p.recipient === "caster" ? "บนตัวศัตรูเป้าหมาย" : "บนตัวพวกมัน"),
  underHealth: (p) => ` ขณะพลังชีวิตต่ำกว่า ${p.onlyBelowHealthFraction}%`,
  gainOfTheSkillSBaseEnergy: (p) => `ได้รับ ${p.magnitude} ของค่าพลังงานพื้นฐานของสกิล`,
  targetGainsOwnerYouGainGain: (p) =>
    p.toTarget === true ? "เป้าหมายได้รับ" : p.recipient === "owner" ? "คุณได้รับ" : "ได้รับ",
  energy5: (p) =>
    `${p.gains}พลังงาน ${p.magnitude}${p.perPointLost}${p.perFoeHit}${p.perOwnCreature}${p.perRemoved}`,
  energy6: () => " พลังงาน",
  gain2: () => "ได้รับ",
  onTargetFoe: () => "บนตัวศัตรูเป้าหมาย",
  strikeStrikesOfAdrenalineAdrenaline: (p) =>
    p.units ? `อะดรีนาลีน ${p.magnitude} ขีด` : `อะดรีนาลีน ${p.magnitude}`,
  youGain2: () => "คุณได้รับ",
  targetTargetGainsGain: (p) => (p.recipient === "target" ? "เป้าหมายได้รับ" : "ได้รับ"),
  strikesOfAdrenaline: () => " ขีดอะดรีนาลีน",
  targetRegainsAllEnergy: () => "เป้าหมายได้รับพลังงานคืนทั้งหมด",
  casterYouLoseTargetLoses: (p) => (p.on === "caster" ? "คุณเสีย" : "เป้าหมายเสีย"),
  energy7: (p) => `${p.who}พลังงาน ${p.magnitude}`,
  stealsUpToEnergy: (p) => `ขโมยพลังงานได้สูงสุด ${p.magnitude}`,
  stealsUpToHealth: (p) => `ขโมยพลังชีวิตได้สูงสุด ${p.magnitude}`,
  youStealHealth: (p) => `คุณขโมยพลังชีวิต ${p.magnitude}`,
  youSacrificeOfYourMaximumHealth: (p) => `คุณสละ ${p.percentOfMax}% ของพลังชีวิตสูงสุด`,
  targetFoeLosesHealth: (p) => `ศัตรูเป้าหมายเสียพลังชีวิต ${p.magnitude}`,
  targetFoeLoses: () => "ศัตรูเป้าหมายเสีย",
  youLoseHealth: (p) => `คุณเสียพลังชีวิต ${p.magnitude}`,
  forEachEnchantmentRemoved: (p) => `${p.lose} ต่อมนตร์เสริม${p.whose}แต่ละอันที่ถูกลบ`,
  loseAllButHealth: (p) => `เสียพลังชีวิตทั้งหมด เหลือไว้ ${p.magnitude}`,
  transferOfYourConditionsToFoes: (p) =>
    `ย้ายสภาวะผิดปกติของคุณ ${countOf(p.magnitude)}ไปยัง${p.foesWithin}`,
  max2: (p) => (p.maxSeconds === undefined ? "" : ` (สูงสุด ${seconds(p.maxSeconds)})`),
  withTheTimeEachHasLeft: () => "พร้อมเวลาที่เหลือของแต่ละอัน",
  withMoreTime: (p) => `พร้อมเวลาเพิ่มขึ้น ${p.extend}%${p.max}`,
  foesGetTheTargetSConditionsWith: (p) => `${p.foesWithin}ได้รับสภาวะผิดปกติของเป้าหมาย ${p.value}`,
  loseYourHealthHealForOfIt: (p) =>
    `เสีย${shareOfYourHealth(p.fractionOfCurrent)} แล้วรักษา ${p.magnitude}% ของจำนวนนั้น`,
  whoeverOfYouAndTargetFoeHas: () =>
    "ระหว่างคุณกับศัตรูเป้าหมาย ฝ่ายที่มีพลังชีวิตมากกว่าเสียครึ่งหนึ่งของส่วนต่าง อีกฝ่ายได้รับเท่านั้น",
  stacksOnceForEachOnThem: (p) => ` ซ้อนได้หนึ่งครั้งต่อ${p.countEach}`,
  stacksOnceForEachOnThem2: (p) => p.status + p.value,
  forWord3: (p) => `เป็นเวลา ${p.durationSeconds}: ${p.what}`,
  forEachHexRemoved: (p) => ` ต่อคำสาป${p.name}แต่ละอันที่ถูกลบ)`,
  stackingOnceForEachOnThem: (p) => ` ซ้อนได้หนึ่งครั้งต่อ${p.countEach}`,
  appliesCasterToYouForUntilIt: (p) =>
    `ใส่สถานะ${p.statusName}${p.on === "caster" ? "ให้คุณ" : ""} ` +
    (p.ends ? `เป็นเวลา ${p.statusDuration} ` : "จนกว่าจะสิ้นสุด ") +
    `(${p.status}` +
    p.value +
    p.value2,
  composedStatusNameDurationSeconds: (p) => `${p.statusName} (${p.durationSeconds})`,
  appliesOneOfAtRandom: (p) => `ใส่หนึ่งอย่างแบบสุ่มจาก: ${p.choices}`,
  maintainedCasterOnYouEnergyRegenerationWhile: (p) =>
    `คงไว้${p.on === "caster" ? "บนตัวคุณ" : ""}: −1 การฟื้นฟูพลังงานตลอดที่ยังมีผล ${p.what}`,
  losesThatSame: (p) => `เสีย${CATEGORY[p.category]}อันเดียวกันนั้น`,
  casterLoseRemoves: (p) => (p.from === "caster" ? "เสีย" : "ลบ"),
  oneForEachRemovedMax: (p) =>
    `${p.verb}${CATEGORY[p.category]} 1 อย่างต่อ${CATEGORY[p.category2]}แต่ละอันที่ถูกลบ (สูงสุด ${p.max})`,
  oneForEachOnTarget: (p) => `${p.verb}${CATEGORY[p.category]} 1 อย่างต่อ${p.countEach}`,
  lose2: (p) => `เสีย${CATEGORY[p.category]}${p.whose.trim()} ${countOf(p.count)}`,
  endsTheTargetSStance: () => "ยุติท่าต่อสู้ของเป้าหมาย",
  forEachSpiritWithinOfIt: (p) =>
    ` ต่อวิญญาณแต่ละตัว${AREA_AROUND_TARGET.get(p.near) ?? `ภายในระยะ ${p.near2} จากเป้าหมาย`}`,
  numberUpTo: (p) => (typeof p.count === "number" && p.count > 1 ? "สูงสุด " : ""),
  and4: (p) => (p.orCategory === undefined ? "" : ` และ${CATEGORY[p.orCategory]}`),
  removes: (p) =>
    `ลบ${CATEGORY[p.category]}${p.whose.trim()}${p.and} ${p.upTo}${countOf(p.count)}${p.perSpirit}`,
  interruptsTheTargetSSpellIfThey: () => "ขัดจังหวะเวทของเป้าหมาย ถ้ากำลังร่ายอยู่",
  interruptsTheTargetSSpellOrChant: () => "ขัดจังหวะเวทหรือบทสวดของเป้าหมาย ถ้ากำลังร่ายอยู่",
  skillInterruptsTheTargetSSkillIf: (p) =>
    p.only === "skill"
      ? "ขัดจังหวะสกิลของเป้าหมาย ถ้ากำลังใช้อยู่"
      : "ขัดจังหวะการกระทำของเป้าหมาย ทั้งสกิลและการโจมตี",
  youAreKnockedDownFor: (p) => `คุณถูกล้ม ${seconds(p.durationSeconds)}`,
  knocksDownFor: (p) => `ทำให้ล้ม ${seconds(p.durationSeconds)}`,
  shadowStepsToTheTarget: () => "ก้าวเงาไปยังเป้าหมาย",
  youAndTheTargetShadowStepTo: () => "คุณและเป้าหมายก้าวเงาสลับตำแหน่งกัน",
  corpseTeleportsYouToThatCorpseShadow: (p) =>
    p.to === "corpse"
      ? "เคลื่อนย้ายคุณไปยังศพนั้น"
      : "ก้าวเงาไปยังจุดใกล้เคียงในทิศตรงข้ามกับเป้าหมายของคุณ",
  health6: (p) => `พลังชีวิต ${p.percent}%`,
  upToYourCurrentHealthYourHealth: (p) =>
    p.casterLosesFractionOfCurrent === 0
      ? "ไม่เกินพลังชีวิตปัจจุบันของคุณ"
      : `พลังชีวิตของคุณหลังเสีย${shareOfYourHealth(p.casterLosesFractionOfCurrent)}`,
  perPartyMemberWithin: (p) => ` ต่อสมาชิกปาร์ตี้แต่ละคน${within(p.radius, p.radius2)}`,
  casterAndTeleportsTheTargetToYou: (p) =>
    p.at === "caster" ? " และเคลื่อนย้ายเป้าหมายมาหาคุณ" : "",
  returnsTheTargetToLifeWithAnd: (p) =>
    `ชุบชีวิตเป้าหมายพร้อม${p.healthText} และพลังงาน ${p.energy}%${p.per}${p.teleport}`,
  returnsEveryDeadAlliedPetToLife: (p) =>
    `ชุบชีวิตสัตว์เลี้ยงฝ่ายพันธมิตรที่ตายแล้วทุกตัว${p.where} พร้อมพลังชีวิต ${p.health}%`,
  youLoseAllYourRemainingEnergy: () => "คุณเสียพลังงานที่เหลือทั้งหมด",
  youGainFor: (p) => `คุณได้รับสถานะ${p.statusName} ${seconds(p.durationSeconds)} (${p.status})`,
  yourPetGainsFor: (p) => `สัตว์เลี้ยงของคุณได้รับสถานะ${p.statusName} ${p.duration} (${p.status})`,
  yourPetMovesToYourTargetAnd: () => "สัตว์เลี้ยงของคุณวิ่งไปหาเป้าหมายของคุณแล้วโจมตี",
  teleportsTargetToYou: () => "เคลื่อนย้ายเป้าหมายมาหาคุณ",
  destroysTargetAlliedSpirit: () => "ทำลายวิญญาณฝ่ายพันธมิตรที่เป็นเป้าหมาย",
  destroysTargetMinion: () => "ทำลายมินเนียนที่เป็นเป้าหมาย",
  nearestSpiritLosesHealthTargetAllyIs: (p) =>
    `วิญญาณที่ใกล้ที่สุดเสียพลังชีวิต ${p.magnitude}; ` +
    `พันธมิตรเป้าหมายได้รับการรักษา ${p.healPerPoint} ต่อแต้ม`,
  nearestSpiritLosesAllEnergyYouGain: (p) =>
    `วิญญาณที่ใกล้ที่สุดเสียพลังงานทั้งหมด คุณได้รับ ${p.magnitude}% ของจำนวนนั้น`,
  itsOwnerGainsHealthEqualToThe: () => "เจ้าของได้รับพลังชีวิตเท่ากับความเสียหายที่มันสร้าง",
  destroysEveryAlliedSpiritWithin: (p) =>
    `ทำลายวิญญาณฝ่ายพันธมิตรทุกตัว${within(p.radius, p.radius2)}`,
  thisSkillRecharges: () => "สกิลนี้คูลดาวน์",
  secondsFaster: () => " วินาทีเร็วขึ้น",
  thisSkillRechargesInstantly: () => "สกิลนี้พร้อมใช้ทันที",
  thisSkillRechargesFaster: (p) => `สกิลนี้คูลดาวน์เร็วขึ้น ${p.fraction}%`,
  usedSkillThatSkillRechargesInstantlyThis: (p) =>
    p.of === "used-skill" ? "สกิลนั้นพร้อมใช้ทันที" : "สกิลนี้พร้อมใช้ทันที",
  loseAllAdrenaline: () => "เสียอะดรีนาลีนทั้งหมด",
  rechargesAllYourOtherSkills: () => "สกิลอื่นทั้งหมดของคุณพร้อมใช้ทันที",
  rechargesAllYourStances: () => "ท่าต่อสู้ทั้งหมดของคุณพร้อมใช้ทันที",
  rechargesAllYourOtherSkills2: (p) =>
    `${p.which === "attack" ? "สกิลโจมตี" : spaced(p.which)}อื่นทั้งหมดของคุณพร้อมใช้ทันที`,
  rechargesAllYour: (p) => `${p.rechargedKind}ทั้งหมดของคุณพร้อมใช้ทันที`,
  allOfYourSpiritsDie: () => "วิญญาณทั้งหมดของคุณตาย",
  summonsPlusOnePerCorpseExploited: (p) =>
    `อัญเชิญ${p.text}` + (p.perExploitedCorpse === true ? " บวกอีกหนึ่งตัวต่อศพที่ใช้" : ""),
  setsATrap: () => "วางกับดัก",
  pulseTargetCreatesASymbolMarksThe: (p) =>
    p.kind === "pulse"
      ? p.anchor === "target"
        ? "สร้างสัญลักษณ์"
        : "ทำเครื่องหมายบนพื้น"
      : p.anchor === "corpse"
        ? "สร้างบ่อพลัง"
        : "สร้างเขตป้องกัน",
  forSeconds: (p) => `${p.what}${p.where} เป็นเวลา ${p.magnitude} วินาที`,
  seconds3: (p) => `${p.magnitude} วินาที`,
  forEachSignetYouHaveEquipped: (p) =>
    p.perOwnSignet === true ? " ต่อตราผนึกแต่ละอันที่คุณติดตั้ง" : "",
  allOfTheTargetSSkillsAre: (p) => `สกิลทั้งหมดของเป้าหมายถูกปิดใช้งาน ${p.time}`,
  theTargetSEliteSkillIsDisabled: (p) => `สกิลอีลิทของเป้าหมายถูกปิดใช้งาน ${p.time}`,
  oneOfTheTargetSSpellsAt: (p) => `เวทหนึ่งของเป้าหมายแบบสุ่มถูกปิดใช้งาน ${p.time}`,
  allOfTheTargetSAttackSkills: (p) => `สกิลโจมตีทั้งหมดของเป้าหมายถูกปิดใช้งาน ${p.time}`,
  theInterruptedSkillIsDisabledFor: (p) =>
    `สกิลที่ถูกขัดจังหวะถูกปิดใช้งาน ${p.time}${p.perSignet}`,
  centreInterruptedHoldingThatSkillHaveIt: (p) =>
    p.which === "centre-interrupted"
      ? `ที่มีสกิลนั้นจะถูกปิดใช้งานสกิลนั้น ${p.time}`
      : `สกิลนั้นและทุกสกิลในคุณสมบัติเดียวกันถูกปิดใช้งาน ${p.time}`,
  thisSkillBecomesTheOneYouRemoved: (p) =>
    `สกิลนี้กลายเป็นสิ่งที่คุณลบออกไป เป็นเวลา ${p.seconds} วินาที`,
  thisSkillBecomesThatRandomSpellSpell: (p) =>
    `สกิลนี้กลายเป็น${p.which === "random-spell" ? "เวท" : "สกิล"}นั้นตลอดช่วงเวลาเดียวกัน`,
  thisSkillBecomesItsTargetSNon: (p) =>
    `สกิลนี้กลายเป็นสกิลอีลิทที่ไม่ใช่ร่างแปลงของเป้าหมาย เป็นเวลา ${p.magnitude} วินาที`,
  takeControlOfTargetEnemySpirit: () => "ยึดการควบคุมวิญญาณฝ่ายศัตรูที่เป็นเป้าหมาย",
  becomeYourMinionsWhileYouBear: (p) => `กลายเป็นมินเนียนของคุณขณะที่คุณมี${p.name}`,
  targetMinionWithAMasterBecomesMasterless: (p) =>
    `มินเนียนเป้าหมายที่มีนายกลายเป็นไร้นาย ส่วนตัวที่ไร้นายจะกลายเป็นของคุณและได้รับการรักษา ${p.magnitude} พลังชีวิต`,
  leadCountsAsALeadAttackCounts: (p) =>
    p.role === "lead" ? "นับเป็นการโจมตีนำ" : "นับเป็นการโจมตีมือรอง",
  targetSuffersOvercast: (p) => `เป้าหมายติดโอเวอร์คาสต์ ${p.magnitude}`,
  thisSkillThisSkillThatSkill: (p) => (p.of === "this-skill" ? "สกิลนี้" : "สกิลนั้น"),
  forEachRemoved2: (p) =>
    p.perRemoved === undefined ? "" : ` ต่อ${CATEGORY[p.perRemoved]}แต่ละอันที่ถูกลบ`,
  takesSecondsLongerToRecharge: (p) => `${p.which}คูลดาวน์นานขึ้น ${p.magnitude} วินาที${p.each}`,
  that: (p) => narrowing(p.onlyIf),
  ifItStrikesAFoe: (p) => `ถ้ามันโดนศัตรู${p.whom}: ${p.text}`,
  from: (p) => `${p.text} จาก${p.from}`,
  takeDamageForEachPointOfEnergy: (p) =>
    `ได้รับ${damageOf(typeWord(p.type))} ${p.amount}` +
    (p.perEnergyLost === undefined ? "" : " ต่อแต้มพลังงานที่เสียไป"),
  areInterruptedAreInterruptedIfCasting: (p) =>
    p.only === undefined ? "ถูกขัดจังหวะ" : "ถูกขัดจังหวะถ้ากำลังร่าย",
  areKnockedDownForS: (p) => `ถูกล้ม ${p.durationSeconds} วินาที`,
  foesFoeCreaturesGain: (p) =>
    p.hits === "foes" || p.hits === "foe-creatures" ? p.suffered : `ได้รับ${p.sufferedWhat}`,
  gainHealthEqualToThisSpellS2: () => "ได้รับพลังชีวิตเท่ากับโบนัสพรสวรรค์ของเวทนี้",
  gain3: (p) => {
    const amount = p.text.replace(/^รักษา\s*/, "");
    return `ได้รับ${amount.includes("พลังชีวิต") ? amount : `พลังชีวิต ${amount}`}`;
  },
  gainHealth: (p) => `ได้รับพลังชีวิต ${p.amount}`,
  loseHealth: (p) => `เสียพลังชีวิต ${p.amount}`,
  youFromEach: (p) => `คุณ${p.text} จากแต่ละตัว`,
  transferAllTheirConditionsToYou: () => "ย้ายสภาวะผิดปกติทั้งหมดของพวกมันมาที่คุณ",
  resurrect: (p) =>
    p.kind === "resurrect" ? p.text.replace(/^ชุบชีวิตเป้าหมาย/, "ถูกชุบชีวิต") : p.text,
  and5: (p) => (p.length === 0 ? (p.last ?? "") : `${p.parts} และ${p.last2}`),
  perAlliedMinionsOwnMinionsMinionOne: (p) =>
    `; ${p.text} ต่อ${p.hits === "allied-minions" || p.hits === "own-minions" ? "มินเนียน" : ""}แต่ละตัว`,
  per: (p) => ` ต่อ${categoryIds(p.perCountNoun)}`,
  damage3: (p) => `${damageOf(typeWord(p.type))} ${p.amount}${p.each}`,
  healHealsEnergy: (p) =>
    p.kind === "heal" ? `รักษา ${p.amount}${p.each}` : `+${p.amount} พลังงาน${p.each}`,
  drainsEnergy: (p) => `ดูดพลังงาน ${p.magnitude}`,
  stealsEnergy: (p) => `ขโมยพลังงาน ${p.magnitude}`,
  stealsHealth: (p) => `ขโมยพลังชีวิต ${p.magnitude}`,
  resurrectsEnergy: (p) => `ชุบชีวิต พลังงาน ${p.energy}%`,
  resurrectsHealth: (p) => `ชุบชีวิต พลังชีวิต ${p.health}%`,
  resurrectsPetsHealth: (p) => `ชุบชีวิตสัตว์เลี้ยง พลังชีวิต ${p.health}%`,
  healsOfYourHealth: (p) => `รักษา ${p.percent}% ของ${shareOfYourHealth(p.fractionOfCurrent)}`,
  balancesHealthWithTargetFoe: () => "เฉลี่ยพลังชีวิตกับศัตรูเป้าหมาย",
  allUpTo: (p) => (p.current === p.Infinity ? "ทั้งหมด" : `สูงสุด ${p.moving}`),
  andFoesWithinOfIt: (p) =>
    ` และศัตรู${AREA_AROUND_TARGET.get(p.copyToFoesWithin) ?? `ภายในระยะ ${p.copyToFoesWithin2} จากเป้าหมาย`}`,
  withOfTheirRemainingDurations: (p) => ` ด้วยเวลา ${p.durationMultiplier}% ของเวลาที่เหลือ`,
  movesConditionsFromFoesWithinOfIt: (p) =>
    `ย้ายสภาวะผิดปกติ ${countOf(p.count)}${p.lasting}จากศัตรู${AREA_AROUND_TARGET.get(p.foesWithin) ?? `ภายในระยะ ${p.foesWithin2} จากเป้าหมาย`}ไปยังเป้าหมาย`,
  casterMovesOfYourConditionsToThe: (p) =>
    p.from === "caster"
      ? `ย้ายสภาวะผิดปกติของคุณ ${countOf(p.count)}${p.lasting}ไปยังเป้าหมาย${p.copies}`
      : `ย้ายสภาวะผิดปกติของเป้าหมาย ${countOf(p.count)}${p.lasting}มาที่คุณ`,
  youAreHealedForForEach: (p) => `${p.moves}; คุณได้รับการรักษา ${p.magnitude} ต่ออย่าง`,
  areDisabledForSeconds: (p) => `ถูกปิดใช้งาน ${p.seconds} วินาที`,
  allOfYourSkills: (p) => `สกิลทั้งหมดของคุณ${p.time}`,
  allOfYourOtherSkills: (p) => `สกิลอื่นทั้งหมดของคุณ${p.time}`,
  allOfYourOtherNonAttackSkills: (p) => `สกิลอื่นที่ไม่ใช่การโจมตีทั้งหมดของคุณ${p.time}`,
  allOfYourOtherAttackSkillsYour: (p) =>
    p.exceptWeapon === undefined
      ? `สกิลโจมตีอื่นทั้งหมดของคุณ${p.time}`
      : `สกิลโจมตีที่ไม่ใช่${WEAPON_WORD[p.exceptWeapon]}ของคุณ${p.time}`,
  allOfYourNonAttackSkills: (p) => `สกิลที่ไม่ใช่การโจมตีทั้งหมดของคุณ${p.time}`,
  s4: (p) => typeName(p.type),
  yourAnd: (p) => `${p.types}ของคุณ${p.time}`,
  allOfYourSpells: (p) => `เวททั้งหมดของคุณ${p.time}`,
  allOfYourOther: (p) => `${p.name}${p.others ? "อื่น" : ""}ทั้งหมดของคุณ${p.time}`,
  exceptAnd: (p) => (p.length === 0 ? "" : ` ยกเว้น${p.except}`),
  allOfYourNonSkills: (p) => `สกิลที่ไม่ใช่${p.name}ทั้งหมดของคุณ${p.exceptText}${p.time}`,
  yourWholeParty: () => "ทั้งปาร์ตี้ของคุณ",
  composedAffectsWhere2: (p) => `${AREA_WHO[p.affects]}${p.where}`,
  radius: (p) => `รัศมี ${p.radius}`,
  andAroundYou: (p) => `${TARGET_TEXT[p.target]} และ${AREA_WHO[p.affects]}${p.where}รอบตัวคุณ`,
  range: (p) => `ระยะ ${p.range}`,
  upTo4: (p) => `${p.who}สูงสุด ${p.maxTargets} ตัว`,
  withinOfIt: (p) => AREA_AROUND_TARGET.get(p.radius) ?? `ภายในระยะ ${p.radius2} จากเป้าหมาย`,
  and6: (p) => `${TARGET_TEXT[p.target]} และ${p.count}${p.where}`,
  rangeRadius: (p) => `ระยะ ${p.range} รัศมี ${p.radius}`,
  free: () => "ฟรี",
  adrenaline: (p) => `อะดรีนาลีน ${p.amount}`,
  composedAmount: (p) => ` (${p.amount})`,
  energy8: (p) => `พลังงาน ${p.cost}${p.base}${p.overcast}`,
  overcast: (p) => ` โอเวอร์คาสต์ ${p.overcast}`,
  instant: () => "ทันที",
  composedActivationBase: (p) => (p.activation === p.base ? p.base : `${p.activation} (${p.base})`),
  dealsNoDamage: () => "ไม่สร้างความเสียหาย",
  dealsOnlyDamageDamage: (p) =>
    p.weaponless
      ? `สร้างเพียง${damageOf(p.damageType)} ${p.bonus}`
      : `+${p.bonus} ${damageOf(p.damageType)}`,
  damage4: (p) => `${p.condition}: ความเสียหาย +${p.more}`,
  damageOnThem: (p) => `ความเสียหาย +${p.amount} ${p.perCount}`,
  cannotBeBlocked2: () => "บล็อกไม่ได้",
  cannotBeBlocked3: (p) => `${p.condition}: บล็อกไม่ได้`,
  chanceToMissWithOrLess: (p) =>
    `โอกาสพลาด ${p.chance}% เมื่อ${p.name}อยู่ที่ ${p.rank} หรือต่ำกว่า`,
  resultsInACriticalHit: () => "เป็นการโจมตีคริติคอล",
  resultsInACriticalHit2: (p) => `${p.condition}: เป็นการโจมตีคริติคอล`,
  hitsUpToAdjacentFoesToo: (p) => `โจมตีโดนศัตรูที่ประชิดได้อีกสูงสุด ${p.cleaveTargets} ตัว`,
  hitsEveryAdjacentFoe: (p) => `${p.condition}: โจมตีโดนศัตรูที่ประชิดทุกตัว`,
  armorPenetration2: (p) => `เจาะเกราะ ${p.armorPenetration}%`,
  ifBlocked: (p) => `ถ้าถูกบล็อก: ${p.text}`,
  onACriticalHit: (p) => `เมื่อโจมตีคริติคอล: ${p.text}`,
  ifItFailsToHit: (p) => `ถ้าโจมตีไม่โดน: ${p.text}`,
  asItIsUsed: (p) => `ขณะใช้: ${p.text}`,
  allYourPreparationsAreRemoved: () => "การเตรียมทั้งหมดของคุณถูกลบ",
  fliesAsFast: (p) => `พุ่งเร็ว ×${p.multiplier}`,
  fliesAsFast2: (p) => `${p.condition}: พุ่งเร็ว ×${p.multiplier}`,
  only: (p) => `; ${p.condition}: เพียง 1`,
  eachDealingLessDamage: (p) => ` แต่ละดอกสร้างความเสียหายน้อยลง ${p.value}%`,
  strikesTwice: () => "โจมตีสองครั้ง",
  strikesTimes: (p) => `โจมตี ${p.count} ครั้ง`,
  shootsArrowsAtOnce: (p) => `ยิงลูกธนู ${p.count} ดอกพร้อมกัน${p.weaker}${p.fewer}`,
  whileActivating: (p) => `ขณะใช้งาน: ${p.status}`,
  easilyInterrupted: () => "ถูกขัดจังหวะได้ง่าย",
  failureChanceWithOrLess: (p) =>
    `โอกาสล้มเหลว ${p.chance}% เมื่อ${p.name}อยู่ที่ ${p.rank} หรือต่ำกว่า`,
  activatesFasterSlower: (p) =>
    `${p.condition}: ใช้งาน${p.multiplier < 1 ? "เร็วขึ้น" : "ช้าลง"} ${p.value}%`,
  healthGainFromDivineFavorIsDoubled: () => "พลังชีวิตที่ได้จากพรสวรรค์เพิ่มเป็นสองเท่า",
  projectilesEachCanBeDodged: (p) => `กระสุน ${p.shots} ลูก: หลบได้ทุกลูก`,
  aProjectileAtEachFoeEachCan: (p) =>
    p.spread === true ? "กระสุนหนึ่งลูกต่อศัตรูแต่ละตัว: หลบได้ทุกลูก" : "กระสุน: หลบได้",
  halfTheNormalRange: () => "ระยะครึ่งหนึ่งของปกติ",
  orSacrificesHealthIfNoneIsNear: (p) =>
    ` หรือสละพลังชีวิต ${p.elseSacrificePercent}% ถ้าไม่มีอยู่ใกล้`,
  targetExploitsTheCorpseNearestYourTarget: (p) =>
    (p.near === "target"
      ? "ใช้ศพที่ใกล้เป้าหมายของคุณที่สุด"
      : p.all === true
        ? `ใช้ศพสดทุกศพ${within(p.radius, p.radius2)}`
        : p.pick === "random"
          ? "ใช้ศพแบบสุ่ม"
          : "ใช้ศพที่ใกล้ที่สุด") + p.value,
  whileOnYourBarAHealthFights: (p) =>
    `ขณะอยู่บนแถบของคุณ ${p.name} (พลังชีวิต ${p.companionHealth}) จะต่อสู้เคียงข้างคุณ`,
  disabledForAfterUse: (p) => `ถูกปิดใช้งาน ${seconds(p.disabledAfterUseSeconds)} หลังใช้`,
  takeAllConditionsFromYourAlliesWith: () =>
    "รับสภาวะผิดปกติทั้งหมดจากพันธมิตรของคุณ พร้อมเวลาที่เหลือของแต่ละอัน",
  hitOrMiss: (p) => `${p.text} ไม่ว่าจะโดนหรือพลาด`,
  eliteFlash: (p) => `${TYPE_TEXT[p.type]}${p.flash ? "ฉับพลัน" : ""}${p.elite ? " อีลิท" : ""}`,
  moraleBoost: (p) =>
    p.rechargesOnMoraleBoost === true ? "บูสต์ขวัญกำลังใจ" : seconds(p.rechargeSeconds),
  hexHexesS2: (p) => spaced(p.kind),
} satisfies DescribeWords as DescribeWords;
