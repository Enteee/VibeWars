import { AREA_EARSHOT, EN_WORDS, type DescribeWords } from "@vibewars/game-core";

type Words = DescribeWords;
type Category = Parameters<Words["categoryNoun"]>[1];
type Weapon = Parameters<Words["whileWielding"]>[0]["weapon"];
type DamageKind = Parameters<Words["typeWord"]>[0];
type SkillKind = keyof Words["typeText"];

/*
 * Chinese has no capitals, no plurals and no articles: what English says
 * with them, this file says with word order. Chinese writes no spaces
 * between words, so every sentence is tidied of the spaces the shared
 * code joins its parts with. JavaScript's \b does not work on Han
 * characters: no pattern here leans on it.
 */

const HAN = "\\p{Script=Han}";
const TIGHT = `${HAN}，。：；、（）！？“”%×\\d\\u0001\\u0002−+`;
const SPACES = new RegExp(`(?<=[${TIGHT}])\\s+|\\s+(?=[${TIGHT}])`, "gu");

/** Ids the shared code passes through raw, as Chinese words. */
const RAW: Readonly<Record<string, string>> = {
  melee: "近战",
  bow: "弓",
  axe: "斧",
  sword: "剑",
  hammer: "锤",
  daggers: "匕首",
  dagger: "匕首",
  scythe: "镰刀",
  spear: "矛",
  offhand: "副手",
  "off-hand": "副手",
  dual: "双手",
  lead: "起手",
  elemental: "元素",
  physical: "物理",
  primary: "主",
  condition: "异常状态",
  conditions: "异常状态",
  hex: "咒术",
  hexes: "咒术",
  enchantment: "附魔",
  enchantments: "附魔",
  signet: "纹章",
  signets: "纹章",
  attack: "攻击",
  attacks: "攻击",
  spell: "法术",
  spells: "法术",
  skill: "技能",
  skills: "技能",
  minion: "仆从",
  minions: "仆从",
  spirit: "灵体",
  spirits: "灵体",
  stance: "姿态",
  shout: "呐喊",
  chant: "战歌",
  and: "和",
  or: "或",
  slashing: "劈砍",
  piercing: "穿刺",
  blunt: "钝击",
  fire: "火焰",
  cold: "冰冷",
  lightning: "闪电",
  earth: "大地",
  chaos: "混沌",
  dark: "黑暗",
  holy: "神圣",
  shadow: "暗影",
};

const RAW_WORD = /(?<![A-Za-z-])[A-Za-z]+(?:-[A-Za-z]+)*(?![A-Za-z-])/g;

/** A stretch outside the scaled-number marks, its raw ids made Chinese. */
function rawWords(text: string): string {
  return text.replace(RAW_WORD, (word) => RAW[word] ?? word);
}

/** The marks round a scaled number's attribute id, as the shared code writes them. */
const MARK = String.fromCharCode(1);
const MARKED_ID = new RegExp(`(${MARK}[^${MARK}${String.fromCharCode(2)}]*${MARK})`, "u");

/** A sentence without the spaces English put between its words. */
function tidy(text: string): string {
  // A scaled number's attribute id sits between two marks: it is left as it is.
  const parts = text.split(MARKED_ID);
  return parts
    .map((part) => (part.startsWith(MARK) ? part : punctuated(rawWords(part))))
    .join("")
    .replace(SPACES, "")
    .replace(/。{2,}/g, "。")
    .replace(/：：/g, "：")
    .replace(WHEN_LAST, "$1$3，$2")
    .replace(WHEN_AFTER_BRACKET, "$1$3，$2");
}

/** English punctuation the shared code joins with, as Chinese writes it. */
function punctuated(text: string): string {
  return text
    .replace(/:\s*/g, "：")
    .replace(/(?<!\d)\.(?!\d)\s*/g, "。")
    .replace(/;\s*/g, "；")
    .replace(/\(/g, "（")
    .replace(/\)/g, "）");
}

/** The same, after a bracket that closes what comes before it. */
const WHEN_AFTER_BRACKET =
  /(^|[，。；：])([^，。；：]+?）)((?<!每)(?:每当|当)[^，。；：（）]*时)(?=$|[，。；）])/gu;

/** A "when" clause the shared code puts last, moved first as Chinese says it. */
const WHEN_LAST =
  /(^|[，。；：（])([^，。；：（）]+?)((?<!每)(?:每当|当)[^，。；：（）]*时)(?=$|[，。；）])/gu;

function same(text: string): string {
  return text;
}

function seconds(value: number): string {
  return Number.isInteger(value) ? `${String(value)}秒` : `${value.toFixed(1)}秒`;
}

const CATEGORY: Record<Category, string> = {
  condition: "异常状态",
  hex: "咒术",
  enchantment: "附魔",
  stance: "姿态",
  preparation: "准备",
  glyph: "雕文",
  shout: "呐喊",
  chant: "战歌",
  echo: "回响",
  "weapon-spell": "武器法术",
  item: "物品",
  form: "形态",
  "skill-effect": "技能效果",
  environment: "环境效果",
};

/** A category id that reaches a sentence raw, as its Chinese noun. */
function categoryIds(text: string): string {
  return text.replace(
    /skill-effect|weapon-spell|environment|condition|hex|enchantment|stance|preparation|glyph|shout|chant|echo|item|form/g,
    (id) => CATEGORY[id as Category],
  );
}

const SKILL_NOUN: Readonly<Record<string, string>> = {
  attack: "攻击",
  spell: "法术",
  enchantment: "附魔",
  hex: "咒术",
  signet: "纹章",
  shout: "呐喊",
  stance: "姿态",
  preparation: "准备",
  glyph: "雕文",
  chant: "战歌",
  echo: "回响",
  "weapon-spell": "武器法术",
  "nature-ritual": "自然仪式",
  "binding-ritual": "缚灵仪式",
  ward: "结界",
  well: "魔井",
  "item-spell": "物品法术",
  trap: "陷阱",
  "pet-attack": "宠物攻击",
  form: "形态",
  skill: "技能",
  elite: "精英",
  condition: "异常状态",
  item: "物品",
  "skill-effect": "技能效果",
  environment: "环境效果",
  "attack-skill": "攻击技能",
  "flash-enchantment": "闪现附魔",
  touch: "触摸技能",
  resurrection: "复活技能",
  minion: "仆从",
  spirit: "灵体",
  creature: "生物",
};

/** A type id as its Chinese noun; anything else loses its hyphens. */
function spaced(word: string): string {
  return SKILL_NOUN[word] ?? word.replaceAll("-", "");
}

const DAMAGE: Record<DamageKind, string> = {
  slashing: "劈砍",
  piercing: "穿刺",
  blunt: "钝击",
  fire: "火焰",
  cold: "冰冷",
  lightning: "闪电",
  earth: "大地",
  chaos: "混沌",
  dark: "黑暗",
  holy: "神圣",
  shadow: "暗影",
  typeless: "",
};

function typeWord(type: DamageKind): string {
  return DAMAGE[type];
}

/** "63点火焰伤害", or "63点伤害". */
function damageOf(amount: string, type: DamageKind): string {
  return `${amount}点${DAMAGE[type]}伤害`;
}

/** A damage kind by id, the two broad kinds included. */
function damageNamed(type: string): string {
  return type === "physical"
    ? "物理"
    : type === "elemental"
      ? "元素"
      : Object.hasOwn(DAMAGE, type)
        ? DAMAGE[type as DamageKind]
        : type;
}

const NEEDED_WEAPON: Record<Weapon, string> = {
  axe: "斧",
  sword: "剑",
  hammer: "锤",
  daggers: "匕首",
  scythe: "镰刀",
  spear: "矛",
  bow: "弓",
  melee: "近战武器",
};

const WEAPON_WORD: Record<Weapon, string> = {
  axe: "斧",
  sword: "剑",
  hammer: "锤",
  daggers: "匕首",
  scythe: "镰刀",
  spear: "矛",
  bow: "弓",
  melee: "近战",
};

/** "手持斧时"; a weapon-less line says nothing. */
function wielding(weapon: Weapon | undefined): string {
  return weapon === undefined ? "" : `手持${NEEDED_WEAPON[weapon]}时`;
}

/** A clause put before what it narrows, followed by a comma. */
function lead(clause: string): string {
  return clause === "" ? "" : `${clause}，`;
}

function weaponAttacks(weapon: string | undefined): string {
  return weapon === undefined ? "攻击" : `${weapon}攻击`;
}

const TYPE_TEXT: Words["typeText"] = {
  attack: "攻击。",
  spell: "法术。",
  enchantment: "附魔法术。",
  hex: "咒术法术。",
  signet: "纹章。",
  shout: "呐喊。",
  stance: "姿态。",
  preparation: "准备。",
  glyph: "雕文。",
  chant: "战歌。",
  echo: "回响。",
  "weapon-spell": "武器法术。",
  "nature-ritual": "自然仪式。",
  "binding-ritual": "缚灵仪式。",
  ward: "结界法术。",
  well: "魔井法术。",
  "item-spell": "物品法术。",
  trap: "陷阱。",
  "pet-attack": "宠物攻击。",
  form: "形态。",
  skill: "技能。",
};

function typeName(type: SkillKind): string {
  return TYPE_TEXT[type].replace(/。$/, "");
}

const TYPE_STEM: Record<SkillKind, string> = {
  attack: "攻击",
  spell: "法术",
  enchantment: "附魔",
  hex: "咒术",
  signet: "纹章",
  shout: "呐喊",
  stance: "姿态",
  preparation: "准备",
  glyph: "雕文",
  chant: "战歌",
  echo: "回响",
  "weapon-spell": "武器法术",
  "nature-ritual": "自然仪式",
  "binding-ritual": "缚灵仪式",
  ward: "结界",
  well: "魔井",
  "item-spell": "物品法术",
  trap: "陷阱",
  "pet-attack": "宠物攻击",
  form: "形态",
  skill: "技能",
};

/** A third-person phrase said to its holder: "它的" becomes "你的". */
function secondPerson(phrase: string): string {
  return phrase
    .replace(/它的/g, "你的")
    .replace(/在它身上/g, "在你身上")
    .replace(/^它/, "你");
}

/** A condition with its target made "you": "若目标正在攻击" to "若你正在攻击". */
function yourCondition(text: string): string {
  return text.replace(/^若目标/, "若你");
}

/** An `if`'s line said the other way round. */
function negatedText(text: string): string {
  const rules: readonly (readonly [RegExp, string])[] = [
    [/^若(目标|你|它)有一个/, "若$1没有"],
    [/^若(目标|你|它)没有/, "若$1有"],
    [/^若(目标|你|它)未/, "若$1"],
    [/^若(目标|你|它)不/, "若$1"],
    [/^若(目标|你|它)正在/, "若$1未在"],
    [/^若(目标|你|它)处于/, "若$1未处于"],
    [/^若(目标|你|它)被/, "若$1未被"],
    [/^若(目标|你|它)在/, "若$1不在"],
    [/^若(目标|你|它)有/, "若$1没有"],
    [/^若(目标|你|它)的生命低于/, "若$1的生命不低于"],
    [/^若(目标|你|它)的生命高于/, "若$1的生命不高于"],
    [/^若(目标|你|它)的生命少于/, "若$1的生命不少于"],
    [/^若(目标|你|它)的生命多于/, "若$1的生命不多于"],
    [/^若(目标|你|它)的能量少于/, "若$1的能量不少于"],
    [/^若(目标|你|它)是/, "若$1不是"],
    [/^若(目标|你|它)手持/, "若$1未手持"],
    [/^若(目标|你|它)持有/, "若$1未持有"],
    [/^若(目标|你|它)控制/, "若$1未控制"],
  ];
  for (const [pattern, replacement] of rules) {
    if (pattern.test(text)) {
      return text.replace(pattern, replacement);
    }
  }
  return `除非${text.replace(/^若/, "")}`;
}

function share(fraction: number): string {
  return fraction === 0.5 ? "一半" : `${String(Math.round(fraction * 100))}%`;
}

function damageTaken(multiplier: number): string {
  if (multiplier === 2) {
    return "双倍";
  }
  if (multiplier === 0.5) {
    return "一半";
  }
  return `${String(Math.round(multiplier * 100))}%`;
}

const TRIGGER_WHEN: Words["triggerWhen"] = {
  "bearer-casts-spell": "施放法术",
  "bearer-attacks": "攻击",
  "bearer-attack-begins": "攻击",
  "bearer-uses-skill": "使用技能",
  "bearer-applies-hex": "施加咒术",
  "bearer-hits": "攻击命中",
  "bearer-fails-to-hit": "攻击未命中",
  "bearer-takes-physical-damage": "受到物理伤害",
  "bearer-takes-elemental-damage": "受到元素伤害",
  "bearer-takes-damage": "受到伤害",
  "bearer-takes-damage-from-foe": "受到敌人的伤害或生命窃取",
  "bearer-health-drops-below": "的生命因伤害降到界线以下",
  "bearer-fatal-damage-negated": "免于致命伤害",
  "bearer-hit-by-attack": "被敌人的攻击命中",
  "bearer-targeted-by-foe": "成为敌人法术或攻击的目标",
  "bearer-healed-by-skill": "被技能治疗",
  "bearer-blocks-melee": "格挡近战攻击",
  "bearer-blocks-projectile": "格挡投射物攻击",
  "bearer-blocks": "格挡",
  "bearer-interrupted": "被打断",
  "bearer-knocked-down": "被击倒",
  "bearer-sacrifices-health": "牺牲生命",
  "bearer-knockdown-prevented": "免于一次击倒",
  "bearer-gains-hex-or-enchantment": "获得咒术或附魔",
  "bearer-gains-enchantment": "获得附魔",
  "bearer-loses-enchantment": "失去附魔",
  "bearer-loses-condition": "失去异常状态",
  "bearer-creates-creature": "创造生物",
  "bearer-gains-condition": "获得新的异常状态",
  "bearer-chant-or-shout-ends": "身上的战歌或呐喊结束",
  "bearer-energy-empty": "能量耗尽",
  "bearer-energy-drops-empty": "能量降到0",
  "source-targets-bearer": "成为你技能的目标",
  "source-bearer-apart": "远离你",
  "bearer-dies": "死亡",
  ends: "结束",
  "ends-early": "提前结束",
  expires: "到期",
};

/** A radius table in Chinese: the radii are the game's, only the words change. */
function inChinese(
  table: ReadonlyMap<number, string>,
  chinese: Readonly<Record<string, string>>,
): ReadonlyMap<number, string> {
  return new Map([...table].map(([radius, english]) => [radius, chinese[english] ?? english]));
}

const AREA_TEXT = inChinese(EN_WORDS.areaText, {
  adjacent: "相邻",
  nearby: "附近",
  "in the area": "区域内",
  "in earshot": "声音范围内",
  "in compass range": "罗盘范围内",
});

const AREA_AROUND_TARGET = inChinese(EN_WORDS.areaAroundTarget, {
  "adjacent to it": "与其相邻",
  "nearby it": "其附近",
  "in the area around it": "其周围区域内",
  "in earshot of it": "其声音范围内",
});

const AREA_AROUND_CREATED = inChinese(EN_WORDS.areaAroundCreated, {
  "adjacent to that creature": "与该生物相邻",
  "near that creature": "在该生物附近",
  "in earshot of that creature": "在该生物的声音范围内",
});

/** "相邻", or "300范围内". */
function within(radius: number, radius2: string): string {
  return AREA_TEXT.get(radius) ?? `${radius2}范围内`;
}

const AURA_WHO: Words["auraWho"] = {
  all: "非灵体生物",
  allies: "非灵体友方",
  foes: "非灵体敌人",
};

const AREA_WHO: Words["areaWho"] = {
  enemies: "敌人",
  allies: "友方",
  all: "所有人",
};

const SPLASH_SIDE: Words["splashSide"] = {
  foes: "敌人",
  "foe-creatures": "敌方生物",
  "foe-minions": "敌方仆从",
  allies: "友方",
  "non-spirit-allies": "非灵体友方",
  party: "小队成员",
  "own-spirits": "你的灵体",
  "own-minions": "你的其他仆从",
  "allied-minions": "友方仆从",
};

const TARGET_TEXT: Words["targetText"] = {
  self: "自身",
  "single-enemy": "一名敌人",
  "single-ally": "一名友方",
  "single-other-ally": "另一名友方",
  "single-any": "任意一个目标",
  "single-dead-ally": "一名死亡的友方",
  "allied-spirit": "一个友方灵体",
  "enemy-spirit": "一个敌方灵体",
  "enemy-minion": "敌人的一个仆从",
  "own-minion": "你的一个仆从",
  "allied-minion": "一个友方仆从",
  "allied-summoned-creature": "一个友方召唤生物",
  "single-ally-not-spirit": "一名非灵体友方",
  companion: "你的宠物",
  "living-companion": "你存活的宠物",
};

const TARGETS_WORDS: Words["targetsWords"] = {
  ally: "友方",
  "other-ally": "另一名友方",
  foe: "敌人",
};

const NEXT_SKILL = "它下次使用技能时";
const YOUR_NEXT_SKILL = "你下次使用技能时";
const DROPPED = "掉落效果";

const ARROWS_WHEN: Words["arrowsWhen"] = {
  "bearer-hits": "命中",
  "bearer-fails-to-hit": "未命中",
};

const BLOCKED_ATTACKS: Words["blockedAttacks"] = {
  all: "攻击",
  melee: "近战攻击",
  projectile: "投射物",
};

/** "当X时": a "when" clause, the phrase already ending its own way. */
function when(clause: string): string {
  return clause.endsWith("时") ? clause : `${clause}时`;
}

/** "+34 slashing" armor said as armor against that damage. */
function kindedArmor(modifier: string): string {
  const match = /^(\S+) (\w+)$/.exec(modifier);
  const kind = match?.[2];
  return match !== null &&
    kind !== undefined &&
    (kind in DAMAGE || kind === "elemental" || kind === "physical")
    ? `对${damageNamed(kind)}伤害的护甲${match[1] ?? ""}`
    : `护甲${modifier}`;
}

/** What a "for each" counts, as the clause that counts it: "其身上每有一个咒术". */
function eachOf(countEach: string): string {
  if (countEach.startsWith("按") || countEach.includes("每")) {
    return countEach;
  }
  const on = /^(.+身上)的(.+)$/.exec(countEach);
  return on === null ? `每有一个${countEach}` : `${on[1] ?? ""}每有一个${on[2] ?? ""}`;
}

/** Creature names the shared data says in English, in Chinese. */
const CREATURE: Readonly<Record<string, string>> = {
  "Bone Horror": "骨灵",
  "Bone Fiend": "骨魔",
  "Bone Minion": "骨灵仆从",
  "Vampiric Horror": "吸血骸骨",
  "Flesh Golem": "血肉傀儡",
  "Shambling Horror": "蹒跚骸骨",
  "Jagged Horror": "锯齿骸骨",
  Wolf: "狼",
  Fury: "狂怒",
};

function creatureName(name: string): string {
  return CREATURE[name] ?? name;
}

const words = {
  capitalize: same,
  lowerAll: same,
  spaced,
  typeName,
  typeFirstWord: (type) => TYPE_STEM[type],
  blockAnswerWording: (text) =>
    text.replace(/^(?:你|它)下次格挡(.+)时$/, (_, what: string) => `若那是${what}`),
  loseWording: (text, fromSource, bearerIsFoe) =>
    text
      .replace(/^目标敌人失去/, fromSource ? "你失去" : bearerIsFoe ? "它失去" : "失去")
      .replace(/其拥有的/g, "你拥有的"),
  bearerWording: (text, bearerIsCaster) =>
    text.replace(/^目标获得/, "它获得").replace(/^目标失去/, bearerIsCaster ? "你失去" : "它失去"),
  ifItWording: (text) => text.replace(/^若目标/, "若它"),
  gainWording: (text) => text.replace(/^治疗/, ""),
  loseTargetWording: (text) => text.replace(/^目标失去/, "失去"),
  stealsWording: same,
  returnedWording: (text) => text.replace(/^使目标复活/, "被复活"),
  yourMinionsWording: (text) => text.replace(/^你的其他仆从/, "你的仆从"),
  onlyIfWording: (text) => text.replace(/^若目标/, "").replace(/或目标/g, "或"),
  splashOnlyClause: (condition) => (condition === "" ? "" : `中${condition}者`),
  eachOfWording: (reached, condition) =>
    condition === "" ? reached : `${reached}中每个${condition}者`,
  requiresWording: (text) => text.replace(/^若/, "仅当"),
  requirementWording: (text) => (text.startsWith("若") ? text.replace(/^若/, "仅当") : text),
  requirementLine: (text) => text.replace(/。$/, ""),
  anyOfWording: (texts) => {
    const [first, ...rest] = texts;
    return [first ?? "从不", ...rest.map((text) => text.replace(/^若/, ""))].join("或");
  },
  allOfWording: (texts) => {
    const [first, ...rest] = texts;
    return [first ?? "总是", ...rest.map((text) => text.replace(/^若/, ""))].join("且");
  },
  seconds,
  blockedAttacks: BLOCKED_ATTACKS,
  blockedAttack: BLOCKED_ATTACKS,
  damageTaken,
  triggerWhen: TRIGGER_WHEN,
  secondPerson,
  arrowsWhen: ARROWS_WHEN,
  chantOrShoutEnds: "每当它身上的战歌或呐喊结束时",
  energyEmpty: "若它的能量降到0",
  dropped: DROPPED,
  targetsWords: TARGETS_WORDS,
  nextSkill: NEXT_SKILL,
  yourNextSkill: YOUR_NEXT_SKILL,
  creates: "每当你创造生物时",
  areaAroundCreated: AREA_AROUND_CREATED,
  nextSkillKind: {
    "attack-skill": ["攻击技能", "攻击技能"],
    spell: ["法术", "法术"],
    hex: ["咒术", "咒术"],
    signet: ["纹章", "纹章"],
    "signet-at-foe": ["以敌人为目标的纹章", "以敌人为目标的纹章"],
    "shout-or-chant": ["呐喊或战歌", "呐喊或战歌"],
    any: ["技能", "技能"],
  },
  lowerFirst: same,
  aCategory: (category) => `一个${CATEGORY[category]}`,
  negatedText,
  yourCondition,
  typeWord,
  splashSide: SPLASH_SIDE,
  auraWho: AURA_WHO,
  groundAnchorText: {
    caster: "在你所在位置",
    corpse: "在其所在位置",
    target: "在你目标所在位置",
  },
  share,
  categoryNoun: (_count, category) => CATEGORY[category],
  weaponText: {
    axe: "斧攻击",
    sword: "剑攻击",
    hammer: "锤攻击",
    daggers: "匕首攻击",
    scythe: "镰刀攻击",
    spear: "矛攻击",
    bow: "弓攻击",
    melee: "近战攻击",
  },
  chainRoleText: {
    lead: "起手攻击。",
    "off-hand": "副手攻击。",
    dual: "双手攻击。",
  },
  followsText: {
    lead: "必须接在起手攻击之后。",
    "off-hand": "必须接在副手攻击之后。",
    dual: "必须接在双手攻击之后。",
  },
  neededWeapon: NEEDED_WEAPON,
  weaponWord: WEAPON_WORD,
  typeText: TYPE_TEXT,
  areaText: AREA_TEXT,
  areaAroundTarget: AREA_AROUND_TARGET,
  targetText: TARGET_TEXT,
  areaWho: AREA_WHO,
  s: () => "秒",
  onTarget: () => "目标身上",
  composedLastsAtBase: (p) => (p.lasts === p.at ? p.base : `${seconds(p.lasts)}（${p.base}）`),
  attributes: (p) => `${p.name}属性`,
  attributes2: () => "属性",
  attributePrimaryS: (p) => (p.scope === "primary" ? "主属性" : `${p.scope}属性`),
  setTo: (p) => `${p.scope}设为${p.rank}`,
  allAttributes: () => "所有属性",
  toAllAllAttributes: (p) => `${p.value}${p.amount}`,
  renewedWheneverAChantOrShoutEnds: (p) =>
    `每当${p.selfOnly ? "你" : "它"}身上的战歌或呐喊结束时刷新`,
  renewedWheneverYouCastItCastsA: (p) => `每当${p.selfOnly ? "你" : "它"}施放法术时刷新`,
  reappliedWheneverYouCastItCastsA: (p) =>
    `每当${p.selfOnly ? "你" : "它"}对敌人施放法术时重新施加`,
  renewedWheneverYouTakeItTakesElemental: (p) =>
    `每当${p.selfOnly ? "你" : "它"}受到元素伤害时刷新`,
  renewedWheneverAnEnchantmentOnYouIt: (p) => `每当${p.selfOnly ? "你" : "它"}身上的附魔结束时刷新`,
  gainAdrenalineFasterSlower: (p) =>
    `获得肾上腺素的速度${p.faster > 0 ? "加快" : "减慢"}${p.shown}`,
  onTheBearerExpireFaster: (p) => `持有者身上的${p.what}消退速度加快${p.stat}`,
  enchantmentsAndStances: () => "附魔和姿态",
  enchantments: () => "附魔",
  stances: () => "姿态",
  yourAttacksAgainstItHaveCriticalChance: (p) => `你对它的攻击有${p.criticalChanceBonus}%暴击率`,
  armorAgainstYourAttacksWhileItHas: (p) =>
    `${p.onlyWhileNoOtherHex ? "它没有其他咒术时，" : ""}对你的攻击护甲${p.armorModifier}`,
  youTheBearer: (p) => (p.selfOnly ? "你" : "持有者"),
  endsIfYouEndsIfTheBearer: (p) =>
    p.selfOnly ? `若你${secondPerson(p.phrase)}则结束` : `若持有者${p.phrase}则结束`,
  healthDegeneration: (p) => `生命衰退−${p.healthPips}`,
  healthRegeneration: (p) => `生命回复+${p.healthPips}`,
  healthRegenerationForEachEnchantmentOnYou: (p) =>
    `你身上每有一个附魔，生命回复+${p.pips}（最多${p.max}）`,
  energyDegeneration: (p) => `能量衰退−${p.energyPips}`,
  energyRegeneration: (p) => `能量回复+${p.energyPips}`,
  healthLostPerSkill: (p) => `每使用一个技能，生命−${p.amount}`,
  healthRegenerationForEachConditionOnYou: (p) =>
    `你身上每有一个异常状态，生命回复${p.healthPipsPerCondition}`,
  health: () => "生命",
  hex: () => "咒术",
  energy: () => "能量",
  condition: () => "异常状态",
  regenerationForEachOnYou: (p) => `你身上每有一个${p.each}，${p.what}回复${p.pips}`,
  armorWhileWielding: (p) => `${wielding(p.weapon)}${kindedArmor(`${p.sign}${p.armorModifier}`)}`,
  armorWhileNotMoving: (p) => `静止不动时护甲${p.armorWhileStill}`,
  healthPerSecondWhileMoving: (p) => `移动时每秒生命${p.healthPerSecondWhileMoving}`,
  healthPerSecond: (p) => `每秒生命+${p.healthPerSecond}`,
  healthPerSecondMoreInEarshotOf: (p) =>
    `在灵体的声音范围内时，每秒生命再+${p.healthPerSecondNearSpirit}`,
  spellsCastInEarshotOfASpirit: (p) => `在灵体的声音范围内施放的法术冷却速度加快${p.faster}%`,
  chanceToDoubleStrikeWhileWielding: (p) => `${wielding(p.weapon)}双重打击几率+${p.chance}%`,
  armorNotBelow: (p) => `护甲−${p.amount}（不低于${p.floor}）`,
  movesAtSpeed: (p) => `以${p.speed}%的速度移动`,
  movesAtSpeedWhileEnchanted: (p) => `受到附魔时以${p.speed}%的速度移动`,
  speedBoostsHaveNoEffect: () => "加速效果无效",
  cannotGainAdrenaline: () => "无法获得肾上腺素",
  whenThisEndsYouReturnToWhere: () => "此效果结束时，你回到施放它时所在的位置",
  whenThisEndsYouShadowStepTo: (p) =>
    `此效果结束时，你以暗影步移动到你对其施放此技能的友方身边，并且你的所有技能被禁用${p.seconds}秒`,
  ofAttacksMiss: (p) => `${p.attackMissChance}%的攻击落空`,
  maximumHealthAtMost: (p) => `最大生命−${p.fraction}%（最多${p.cap}）`,
  maximumHealth: (p) => `最大生命+${p.maxHealthBonus}`,
  maximumHealthPerEnchantment: (p) => `每有一个附魔，最大生命+${p.maxHealthBonusPerEnchantment}`,
  maximumEnergy: (p) => `最大能量+${p.maxEnergyBonus}`,
  maximumHealthPerPointOfMaximumEnergy: (p) => `每点最大能量使最大生命+${p.per}`,
  yourMinionsDealDamage: (p) => `你的仆从造成的伤害${p.minionDamageBonus}`,
  loseMaximumHealthEachTimeAMinion: (p) =>
    `你的仆从每次命中，你失去${p.minionHitHealthLossPercent}%最大生命`,
  conditionsYouWouldReceiveGoToYour: () => "你将受到的异常状态改为转移到离你最近的仆从身上",
  healing: (p) => `治疗量${p.more ? "+" : "−"}${p.change}`,
  weaponDamage: (p) => `武器伤害${p.change}%`,
  dealsDamage: (p) => `造成的伤害${p.more ? "+" : "−"}${p.change}`,
  noDeathPenalty: () => "无死亡惩罚",
  whenTheBearerDiesSoDoesIts: () => "持有者死亡时，其施法者也随之死亡",
  alliesYouResurrectReturnWithHealthAnd: (p) =>
    `你复活的友方复活时生命+${p.health}、能量+${p.energy}`,
  youDieTheBearerDiesWhenIt: (p) => `此效果结束时${p.selfOnly ? "你" : "持有者"}死亡`,
  leavesAnExploitedCorpse: () => "留下一具已被利用的尸体",
  takeFromPhysicalDamage: (p) => `受到的物理伤害${p.sign}${p.amount}`,
  elementalDamageTakenIsDamage: (p) =>
    `受到的元素伤害变为${damageNamed(p.elementalDamageTakenAs)}伤害`,
  physicalDamageTakenIsDamage: (p) =>
    `受到的物理伤害变为${damageNamed(p.physicalDamageTakenAs)}伤害`,
  physicalDamageDealtIsDamage: (p) =>
    `造成的物理伤害变为${damageNamed(p.physicalDamageDealtAs)}伤害`,
  elementalDamageDealtIsDamage: (p) =>
    `造成的元素伤害变为${damageNamed(p.elementalDamageDealtAs)}伤害`,
  takeFromSpiritsAttacks: (p) => `受到灵体攻击的伤害${p.damageFromSpiritAttacks}`,
  attacksAttacksDealDamage: (p) =>
    `${weaponAttacks(p.weapon)}造成${damageNamed(p.attackDamageType)}伤害`,
  attacksHaveArmorPenetration: (p) => `攻击有${p.attackArmorPenetration}%护甲穿透`,
  attacksAttacksDealLessMoreDamage: (p) =>
    `${weaponAttacks(p.weapon)}造成的伤害${p.delta < 0 ? "减少" : "增加"}${p.amount}`,
  and: () => "和",
  immuneToAnd: (p) => `免疫${p.names}`,
  setOnFire: () => "被点燃",
  or: () => "或",
  cannotBeOr: (p) => `不会${p.names.startsWith("被") ? "" : "陷入"}${p.names}`,
  attacksFromAttacks: (p) =>
    `${p.adrenalineGainFasterFrom === "attacks" ? "攻击时" : ""}${p.adrenalineGain}`,
  yourEliteEliteSkillSUse: (p) =>
    `你的${p.skillType === "elite" ? "精英技能" : spaced(p.skillType)}使用${p.name}`,
  uses: (p) => `${spaced(p.skillType)}的使用`,
  sUse: (p) => `接下来${p.uses}个${spaced(p.skillType)}使用`,
  yourNext: (p) => `你的下${p.next}${p.name}`,
  spellsTakeAsLongToCast: (p) => `法术的施放时间变为${p.castTimeMultiplier}倍`,
  skillsButAttacksTakeAsLongTo: (p) => `攻击以外技能的发动时间变为${p.skillActivationMultiplier}倍`,
  spellsAreInterruptedByAttacks: () => "法术会被攻击打断",
  slowerFaster: (p) => (p.attackDurationMultiplier > 1 ? "减慢" : "加快"),
  attacksWhileWielding: (p) => {
    // A negative change turns the way round: "加快-33%" is "减慢33%".
    const negative = /^[-−]/.test(p.change);
    const way = negative ? (p.way === "加快" ? "减慢" : "加快") : p.way;
    return `${wielding(p.weapon)}攻击速度${way}${p.change.replace(/^[-−]/, "")}%`;
  },
  conditionsYouApplyLastLongerWhileWielding: (p) =>
    `${wielding(p.weapon)}你施加的异常状态持续时间延长${p.longer}%`,
  enchantmentsYouMaintainCostTheUpkeep: (p) => `你维持的附魔的维持消耗变为${p.upkeepMultiplier}倍`,
  spellsThatCauseOvercastCauseMoreAs: (p) =>
    `会造成超载的法术在施放完成时额外造成${p.overcastSurcharge}点超载`,
  arrowsMoveAsFast: (p) => `箭矢的飞行速度变为${p.projectileSpeedMultiplier}倍`,
  cannotCastSpells: () => "无法施放法术",
  cannotAttack: () => "无法攻击",
  cannotUseResurrectionSkills: () => "无法使用复活技能",
  cannotBeTheTargetOfEnemySpells: (p) =>
    p.whileCasting ? "施放法术时无法成为敌方法术的目标" : "无法成为敌方法术的目标",
  cannotBeTheTargetOfSpells: () => "无法成为法术的目标",
  hostileSpellsTargetingYouFail: () => "以你为目标的敌对法术失效",
  attacksAgainstYouMiss: () => "对你的攻击落空",
  strippedOfAllEnchantmentsAndCannotBe: () => "失去所有附魔，且无法被附魔",
  cannotBeTheTargetOfEnchantments: () => "无法成为附魔的目标",
  cannotUseShoutsOrChants: () => "无法使用呐喊或战歌",
  cannotUseSignets: () => "无法使用纹章",
  cannotBlockItsCasterSAttacks: () => "无法格挡其施法者的攻击",
  cannotBeBlockedByBlindedFoes: () => "无法被失明的敌人格挡",
  cannotBlock: () => "无法格挡",
  renewedForSecondsIfMovingAsIt: (p) => `即将结束时若在移动，则刷新${p.renewsWhileMoving}秒`,
  cannotBeKnockedDown: () => "无法被击倒",
  cannotBeKnockedDownByAFoe: () => "无法被敌人击倒",
  endsIfItPreventsAKnockdown: () => "若它阻止了一次击倒则结束",
  youDoNotSufferExtraDamageFrom: () => "你不会因暴击受到额外伤害",
  cannotLandCriticalHits: () => "无法造成暴击",
  immuneToCriticalHits: () => "免疫暴击",
  spellsHaveDoubleTheDivineFavorBonus: (p) => `${p.attribute}法术的神恩加成翻倍`,
  attackSkillAttackSkills: (p) =>
    p.attackSkillsOnly === true ? "攻击技能" : BLOCKED_ATTACKS[p.against],
  whileBelowHealth: (p) => `生命低于${p.blockBelowHealth}%时`,
  whileUnderOr: (p) => `受${p.value.replace(/一个/g, "")}影响时`,
  fromFoesUnderOr: (p) => `受${p.value.replace(/一个/g, "")}影响的敌人的`,
  whileAttacking: (p) => (p.blockWhileAttacking ? "攻击时" : ""),
  blocksTheNextChanceToBlock: (p) =>
    p.once
      ? `${lead(`${p.below}${p.under}${p.attacking}`)}格挡下一次${p.attacker}${p.what}`
      : `${lead(`${p.below}${p.under}${p.attacking}`)}有${p.chance}%几率格挡${p.attacker}${p.what}`,
  within: (p) => within(p.radius, p.radius2),
  alliesTo: (p) => `${p.bearer}${p.around}的友方：${p.status}`,
  whileWielding: (p) => wielding(p.weapon),
  whileHoldingAWeaponOtherThan: (p) => `手持${NEEDED_WEAPON[p.not]}以外的武器时`,
  againstFoesThatAreNotMoving: (p) =>
    p.criticalChanceBonusVersus === undefined ? "" : "对静止不动的敌人",
  criticalChance: (p) => `${p.holding}${p.versus}暴击率${p.chance}%`,
  gainEnergyPerCriticalHit: (p) => `每次暴击获得${p.energyPerCritical}点能量`,
  wheneverYouSuccessfullyLandACriticalHit: (p) =>
    `每当你成功造成暴击，你获得${p.healthPerCritical}点生命`,
  refreshesEveryTimeYouLandACritical: () => "每次你造成暴击时刷新",
  theNextTimeYouLandACritical: (p) => (p.endsWhenFired ? "你下次造成暴击时" : "每次你造成暴击时"),
  with: (p) =>
    p.weapon === undefined
      ? p.critical
      : p.critical.replace(/造成暴击/, `用${NEEDED_WEAPON[p.weapon]}造成暴击`),
  removeStatusFromYourTarget: (p) =>
    p.kind === "remove-status" ? `${p.when}：从你的目标身上${p.text}` : `${p.when}：${p.text}`,
  ifOneIsRemovedYouLoseEnergy: (p) =>
    `若其中一个被移除，你失去${p.energyIfRemoved}点能量，否则此效果结束`,
  endsAfterIncomingAttackS: (p) => `受到${p.endsAfterAttacks}次攻击后结束`,
  endsAfterYourNextAttackSHit: (p) =>
    `你的下${p.endsAfterAttackCount}次攻击后结束，无论命中、落空或被格挡`,
  noEffectWhileUnderOr: (p) => `受${p.suppressedWhileUnder.replace(/一个/g, "")}影响时无效`,
  yourNextAttackSCannotBeBlocked: (p) => `你的下${p.unblockableAttacks}次攻击无法被格挡`,
  attacksCannotBeBlocked: (p) =>
    `${p.weapon === undefined ? "" : WEAPON_WORD[p.weapon]}攻击无法被格挡`,
  whileYouWieldAnAWeapon: (p) => `手持${damageNamed(p.weaponDamage)}伤害武器时，${p.hit}`,
  forEachEnchantmentRemovedSCasterLoses: (p) =>
    `每移除一个${p.name}附魔，${p.name2}的施法者失去${p.percentOfMax}%最大生命`,
  with2: (p) => (p.weapon === undefined ? "" : `用${NEEDED_WEAPON[p.weapon]}`),
  endsAfterHitS: (p) => `${p.how}命中${p.count}次后结束`,
  spellSpells: (p) => (p.one ? "个法术" : `${p.count}个法术`),
  yourNextCostsCostLessEnergy: (p) => `你的下${p.next}能量消耗减少${p.costReduction}`,
  yourNextRechargesRechargeFaster: (p) => `你的下${p.next}冷却速度加快${p.rechargeFaster}%`,
  forYourNext: (p) => `你的下${p.next}`,
  theirProjectilesMoveAsFast: (p) => `它们的投射物飞行速度变为${p.projectileSpeedMultiplier}倍`,
  noOvercast: () => "不造成超载",
  spreadsToAdjacentCombatants: () => "会传染给相邻的战斗者",
  nextAttackSkillDamage: (p) => `下一个攻击技能：${p.condition}：伤害+${p.more}`,
  attacks: () => "攻击",
  makesAMeleeAttack: () => "进行近战攻击",
  moves: () => "移动",
  takesDamage: (p) => `受到${p.damageTakenMultiplier}伤害`,
  takesDamageFromTheNextAttack: (p) =>
    `受到下一次攻击的${damageTaken(p.attackDamageTakenMultiplier)}伤害`,
  damageTaken2: (p) => `受到的伤害−${p.damageReduction}`,
  damageTakenPerRankOfAtMost: (p) =>
    `受到的伤害−${p.now}（${p.attribute}每级${p.perRank}，最多${p.max}）`,
  damageTakenMoreEachHit: (p) => `受到的伤害−${p.step}，每次被命中再减少${p.step}`,
  theNextHitDealsLessDamage: (p) => `下一次命中造成的伤害减少${p.nextDamageReduction}`,
  damageTakenWhileCastingS: (p) => `施放${spaced(p.skillType)}时受到的伤害−${p.amount}`,
  lessDamage: (p) => `受到的${typeWord(p.type)}伤害减少${p.value}%`,
  lessDamageFromFoesWithAHex: (p) => `受到带有${p.name}咒术的敌人的伤害减少${p.fraction}%`,
  lessDamageFromFoesSufferingFrom: (p) => `受到处于${p.name}的敌人的伤害减少${p.fraction}%`,
  damageTakenFromFoesWithLessHealth: (p) =>
    `受到生命比你少的敌人的伤害−${p.damageReductionFromWeakerFoe}`,
  damageTakenFromFoesWithACondition: (p) =>
    `受到带有异常状态的敌人的伤害−${p.damageReductionFromConditionedFoe}`,
  lessDamageFromSpells: (p) => `受到法术的伤害减少${p.less}%`,
  damageOverInASecondIsHealed: (p) => `一秒内超过${p.cap}点的伤害会被治疗`,
  physicalItsPhysicalDamageTheDamageIt: (p) =>
    p.from === "physical" ? "它受到的物理伤害" : "它受到的攻击伤害",
  whichTakesLessOfIt: (p) => `，施法者受到的这部分伤害减少${p.reduction}`,
  goesToItsCaster: (p) => `${p.hits}的${share(p.fraction)}转移给其施法者${p.less}`,
  theDamageYouTakeGoesToYour: (p) =>
    `你受到的伤害的${share(p.redirectsDamageToMinion)}转移给离你最近的仆从`,
  damageFromASingleHitIsCapped: (p) =>
    `单次命中的伤害上限为最大生命的${p.maxDamageFractionPerHit}%`,
  eachHitItCapsCostsTheCaster: (p) =>
    `每次因此被限制的命中使施法者消耗${p.casterEnergyPerReduction}点能量，施法者无法支付时此效果结束`,
  damageFromASingleAttackIsCapped: (p) =>
    `单次攻击的伤害上限为最大生命的${p.attackDamageCapFraction}%`,
  lifeStolen: (p) => `被窃取的生命−${p.lifeStealReduction}`,
  yourHealthSacrificesAreLarger: (p) => `你牺牲的生命增加${p.sacrificeMultiplier}%`,
  knockdownsLastAtLeastS: (p) => `击倒至少持续${p.knockdownMinSeconds}秒`,
  itsSpiritLosesHealthEachTime: (p) => `每次它的灵体失去${p.sourceLosesHealth}点生命`,
  reappliedAsItWouldEndWhileYou: (p) =>
    `即将结束时，若${p.selfOnly ? "你" : "它"}身上还有其他咒术，则重新施加`,
  chantsAndShoutsLastLongerOnIt: (p) => `它身上的战歌和呐喊持续时间延长${p.longer}%`,
  attacksDealLessMoreDamage: (p) =>
    `攻击造成的伤害${p.attackDamageDelta2 < 0 ? "减少" : "增加"}${p.attackDamageDelta}`,
  movesFaster: (p) => `移动速度加快${p.moveSpeedMultiplier}%`,
  healthRegenerationDegeneration: (p) =>
    `生命${p.healthPips2 > 0 ? "回复" : "衰退"}${p.healthPips}`,
  armor: (p) => kindedArmor(p.armorModifier),
  attacksFaster: (p) =>
    /^[-−]/.test(p.value)
      ? `攻击速度减慢${p.value.replace(/^[-−]/, "")}%`
      : `攻击速度加快${p.value}%`,
  aOr: (p) => categoryIds(p.categories),
  listComma: () => "，",
  whileUnderOr2: (p) => `受${p.under.replace(/一个/g, "")}影响时：${p.gains}`,
  once: () => "一次",
  times: (p) => `${p.stat}次`,
  endsAfterItTakesEffect: (p) => `生效${p.times}后结束`,
  theNextHexFailsAndItsCaster: (p) => `下一个咒术失效，其施法者受到${p.damage}点伤害`,
  theNextSpellItCastsAtFoe: (p) =>
    `它下一个对${p.on === "foe-targeted" ? "敌人" : "友方"}施放的法术失效：${p.what}`,
  theNextTouchSkillsUsedAgainstYou: (p) => `接下来${p.failsFoeTouchSkills}个对你使用的触摸技能失效`,
  foesWithinFoes: (p) => (p.area === undefined ? `${p.radius}范围内的敌人` : `${p.area}的敌人`),
  moreEachSecond: (p) => `，每秒再增加${p.growth}`,
  eachSecondItAndTakeDamage: (p) =>
    `每秒，${p.hitsBearer ? "它和" : ""}${p.foes}受到${p.damage}点${p.kind}伤害${p.more}`,
  second: () => "秒",
  seconds2: (p) => `${p.every}秒`,
  everySecondSeconds: (p) => `每${p.value}：${p.what}`,
  itsSpiritLosesHealthForEachOne: (p) => `每伤害一个，它的灵体失去${p.amount}点生命`,
  itsSpiritLosesHealthForEachOne2: (p) => `每治疗一个，它的灵体失去${p.amount}点生命`,
  everyAttack: () => "每次攻击",
  theNextAttack: () => "下一次攻击",
  theNextAttacks: (p) => `接下来${p.times}次攻击`,
  typelessAsDamage: (p) => (p.type === "typeless" ? "" : `，作为${typeWord(p.type)}伤害`),
  ofTheDamageOfThatHitIt: (p) =>
    `命中它的${p.attacks}的伤害有${p.share}%反弹给攻击者${p.kind}，最多${p.max}`,
  eachAttackItLandsHasAChance: (p) =>
    `它的每次命中有${p.chance}%几率改为对它自己造成伤害，最多${p.max}`,
  theNextDamageOrLifeStealHeals: (p) =>
    `下一次伤害或生命窃取改为治疗同等数值，最多${p.reversesNextDamage}`,
  theNextDamageIsNegatedAndIts: (p) => `下一次伤害被抵消，改由其来源承受，最多${p.cap}`,
  meleeAttacksNeitherHitNorFailTo: (p) =>
    `近战攻击既不算命中也不算未命中，改为各造成${p.damage}点伤害`,
  allDamageHealsForThatMuchInstead: (p) => `所有伤害改为治疗同等数值，每次命中最多${p.cap}`,
  theNextDamageOrLifeStealThat: (p) =>
    `下一次会杀死${p.selfOnly ? "你" : "它"}的伤害或生命窃取被抵消`,
  whenOneAllySIsSpentIt: () => "一名友方身上的此效果耗尽时，其他所有友方身上的也会结束",
  gainMoreStrikeStrikesOfAdrenalinePer: (p) => `每次命中额外获得${p.extraStrikesPerHit}格肾上腺素`,
  skillsRechargeFaster: (p) => `技能冷却速度加快${p.skillRechargeFaster}%`,
  skillsCostMoreLessEnergy: (p) => `技能的能量消耗${p.change2 > 0 ? "增加" : "减少"}${p.change}%`,
  spellsAndBindingRitualsRechargeFaster: (p) => `法术和缚灵仪式冷却速度加快${p.faster}%`,
  spellsRechargeFaster: (p) => `法术冷却速度加快${p.spellRechargeFaster}%`,
  bindingRitualsRechargeFaster: (p) => `缚灵仪式冷却速度加快${p.faster}%`,
  enchantmentsRechargeFaster: (p) => `${p.name}附魔冷却速度加快${p.faster}%`,
  hexTheTargetSYour: (p) => (p.category === "hex" ? "目标的" : "你的"),
  skillsHaveArmorPenetration: (p) => `${p.name}技能有${p.pierce}%护甲穿透`,
  yourTheBearerSSkillsCannotBe: (p) => `${p.selfOnly ? "你的" : "持有者的"}技能无法被打断`,
  theNextTimeYouWouldBeInterrupted: () => "你下次将被打断时，不会被打断",
  youCannotBeInterruptedEachTimeYou: (p) =>
    `你无法被打断；每次你将被打断时，失去${p.amount}点能量，否则此效果结束`,
  youCannotBeInterruptedEachTimeYou2: (p) =>
    `你无法被打断；每次你将被打断时，失去一个${p.profession}附魔，否则此效果结束`,
  conditionsOnExpireFaster: (p) => `${p.bearer}身上的异常状态消退速度加快${p.faster}`,
  hexesOnExpireFaster: (p) => `${p.bearer}身上的咒术消退速度加快${p.faster}%`,
  theNextHexOnLastsLonger: (p) => `${p.bearer}身上的下一个${p.of}咒术持续时间延长${p.longer}`,
  hexesCastOnTakeAsLongTo: (p) => `对${p.bearer}施放咒术的施放时间变为${p.times}倍`,
  otherAlliesSpellsOnTakeAsLong: (p) => `其他友方对${p.bearer}施放法术的施放时间变为${p.times}倍`,
  yourSpellsOnTakeAsLongTo: (p) => `你对${p.bearer}施放法术的施放时间变为${p.times}倍`,
  enchantmentsCastOnCostLessEnergyMinimum: (p) =>
    `对${p.bearer}施放的附魔能量消耗减少${p.less}，最低为1`,
  hitsWithAnAttack: () => "攻击命中",
  failsToHit: () => "攻击未命中",
  hitsWithAnAttackSkill: () => "用攻击技能命中",
  skillEffectEndsIfYouUseA: (p) =>
    p.selfOnly || p.category === "skill-effect" ? "若你使用技能则结束" : "若持有者使用技能则结束",
  endsIfYouUseAnAdrenalSkill: () => "若你使用肾上腺素技能则结束",
  endsIfYouUseANonAdrenal: () => "若你使用非肾上腺素技能则结束",
  endsIfYouUseANonSkill: (p) => `若你使用非${p.kind}技能则结束`,
  endsIfYouUseAnAttackSkill: () => "若你使用攻击技能则结束",
  endsIfYouUseASkillOn: () => "若你对它使用技能则结束",
  endsIfYouUseASkillThat: (p) => `若你使用的技能不是${p.NEXT_SKILL_KIND}则结束`,
  hexHexedEnchanted: (p) => (p.category === "hex" ? "被施加咒术" : "被附魔"),
  becomesOr: (p) => `变为${p.gained}`,
  theBearerIsDestroyedWhenItExpires: () => "到期时持有者被摧毁",
  theMinionsYouItTookBecomeMasterless: (p) =>
    `此效果结束时，${p.selfOnly ? "你" : "它"}夺取的仆从变为无主`,
  whenTheBearerDiesRisesWhereIt: (p) =>
    p.masterless === true
      ? `持有者死亡时，${p.stands}在其倒下处站起，无主`
      : `它死亡时，${p.stands}在其位置站起`,
  composedKindBoundWhenOn: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.on],
  endsIfItEndsIfYou: (p) => (p.onFoe ? `若它${p.when}则结束` : `若你${secondPerson(p.when)}则结束`),
  all: (p) =>
    p.once && p.against === "all"
      ? p.text.replace(/^(?:你|它)下次格挡(.+)时$/, (_, what: string) => `若那是${what}`)
      : p.text,
  whileHoldingAnItem: (p) =>
    p.onlyWhileHoldingItem && !p.holdingSaid ? `持有物品时${p.stats}` : p.stats,
  composedIndexText: (p) => p.text,
  listSentence: () => "。",
  physicalAttacks: (p) =>
    p.weapon !== undefined ? `${p.weapon}攻击` : p.physicalOnly ? "物理攻击" : "攻击",
  attackSkillsPhysicalAttacks: (p) => (p.attackSkillsOnly ? `${p.weapon ?? ""}攻击技能` : p.value),
  foesYourHitGetFor: (p) =>
    `被你的${p.attacks}命中的敌人陷入${p.statusName}，持续${p.durationSeconds}`,
  foesYourHitTake: (p) => `被你的${p.attacks}命中的敌人受到${p.riderDamage}`,
  foesYourHitLose: (p) => `被你的${p.attacks}命中的敌人失去${p.count}个${CATEGORY[p.category]}`,
  andSoDoFoesAdjacentToThem: (p) => `${p.pop}，与其相邻的敌人也是如此`,
  stealUpToHealth: (p) => `${p.attacks}窃取至多${p.amount}点生命`,
  yourPetSAttacksHealYouFor: (p) => `你宠物的攻击为你治疗${p.amount}点生命`,
  yourInterruptFoesTheyHit: (p) => `你的${p.attacks}会打断被命中的敌人`,
  your: (p) => `你的${p.attacks}：${p.text}`,
  attackSkillsPhysicalAttacks2: (p) =>
    p.attackSkillsOnly ? `${p.weapon ?? ""}攻击技能` : `${p.weapon ?? "物理"}攻击`,
  foesThatBlockYourGetFor: (p) =>
    `格挡你的${p.attacks}的敌人陷入${p.statusName}，持续${p.durationSeconds}`,
  foesThatBlockYour: (p) => `格挡你的${p.attacks}的敌人：${p.text}`,
  damage: (p) => damageOf(p.amount, p.type),
  physical: () => "物理",
  elemental: () => "元素",
  armor2: () => "护甲",
  listSpace: () => "",
  listColon: () => "：",
  fullStop: () => "。",
  againstProjectileAttacks: (p) => {
    // "+24 元素护甲", "+20 fire护甲" or "+60 护甲", as the shared code builds it.
    const match = /^(\S+)\s+(.*?)护甲$/u.exec(p.text);
    const kind = damageNamed(match?.[2] ?? "");
    const text =
      match === null
        ? p.text
        : kind === ""
          ? `护甲${match[1] ?? ""}`
          : `对${kind}伤害的护甲${match[1] ?? ""}`;
    return p.projectile ? `对投射物攻击的${text}` : text;
  },
  thatAllyIsHealedFor: (p) => `该友方获得${p.amount}点治疗`,
  youLoseItsCasterLoses: (p) => (p.bearerIsCaster ? "你失去" : "其施法者失去"),
  energy2: (p) => `${p.who}${p.amount}点能量`,
  orSpell: (p) => `${p.value}法术`,
  wheneverYouCastItCastsAnA: (p) =>
    `每当${p.bearerIsCaster ? "你" : "它"}对友方施放${p.spell}时，${p.value}`,
  composedKindBoundWhenEvent: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.event],
  youOrItOr: (p) => (p.bearerIsCaster ? `你${p.phrases}` : `它${p.phrases2}`),
  whenItOrOrAtOnce: (p) => (p.length === 0 ? p.death : `当它${p.others}时（或${p.death}，则立即）`),
  whenItOr: (p) => `当它${p.on}时`,
  composedBearerIsCaster: (p) => (p.bearerIsCaster ? YOUR_NEXT_SKILL : NEXT_SKILL),
  theNextTime: (p) =>
    when(/^(你|它)的/.test(p.doer) ? `下次${p.doer}` : p.doer.replace(/^(你|它)/, "$1下次")),
  composedEventWhenOf: (p) => ARROWS_WHEN[p.event] ?? p.whenOf,
  wheneverYourArrowsOr: (p) => `每当你的箭矢${p.on}时`,
  wheneverOnACreatureWithLessHealth: (p) =>
    `每当${p.victimHasLessHealth === undefined ? p.doer : p.doer.replace(/^(你|它)/, "$1对生命比自己少的生物")}时`,
  and2: () => "，并且",
  andAnd: (p) => (p.when === undefined ? p.each : `${p.when}：${p.each}`),
  youItAnd: (p) => `${p.when}：${p.bearerIsCaster ? "你" : "它"}和${p.answer}`,
  youAndAllPartyMembersAreHealed: (p) => `${DROPPED}：你和所有小队成员获得${p.healed}点治疗`,
  composedWhat: (p) => `${DROPPED}：${p.what}`,
  meleeHitsWithAMeleeAttackHits: (p) =>
    p.weapon === "melee" ? "近战攻击命中" : `用${NEEDED_WEAPON[p.weapon]}命中`,
  meleeIsHitByAFoeS: (p) =>
    p.weapon === "melee" ? "被敌人的近战攻击命中" : `被敌人用${NEEDED_WEAPON[p.weapon]}的攻击命中`,
  with3: (p) => `用${NEEDED_WEAPON[p.weapon]}${TRIGGER_WHEN[p.event]}`,
  youGainEnergy: (p) => `你获得${p.amount}点能量`,
  allYourSkillsAreRecharged: () => "你的所有技能冷却完毕",
  yourPartyIsHealedFor: (p) => `你的小队获得${p.amount}点治疗`,
  takeDamage: (p) => `${p.upTo}受到${damageOf(p.amount, p.type)}`,
  areHealedFor: (p) => `${p.upTo}获得${p.amount}点治疗`,
  composedUpToText: (p) => `${p.upTo}：${p.text}`,
  ifTargetFoeDiesWhileHexedWith: (p) =>
    p.bearerIsFoe ? "若目标敌人在受此咒术影响时死亡" : "若友方在受此附魔影响时死亡",
  and3: (p) => `${p.who}，${p.flatMap}`,
  hasASpellInterrupted: () => "的法术被打断",
  isStruckForDamageWhileUsingA: (p) => `在使用技能期间受到${damageNamed(p.damageType)}伤害`,
  takesDamageFromAFoe: (p) => `受到敌人的${damageNamed(p.damageType)}伤害`,
  takesMoreThanDamageFromAFoe: (p) => `受到敌人超过${p.minDamage}点的伤害`,
  hasItsHealthDroppedBelowByDamage: (p) => `的生命因伤害降到${p.healthBelow}%以下`,
  isMoreThanFromYou: (p) => `离你超过${p.apartBeyond}`,
  hitsWithAAttack: (p) =>
    `用${p.chainRole === "lead" ? "起手" : p.chainRole === "off-hand" ? "副手" : "双手"}攻击命中`,
  isHitByAnAttackAAttack: (p) =>
    `被其施法者的${p.role === undefined ? "" : p.role === "lead" ? "起手" : p.role === "off-hand" ? "副手" : "双手"}攻击命中`,
  blocksAAttack: (p) =>
    `格挡${p.blocked === "melee" ? "近战" : p.blocked === "projectile" ? "投射物" : p.blocked}攻击`,
  losesAEnchantment: (p) => `失去一个${p.name}附魔`,
  hex2: (p) => `${p.scopeAdjective}咒术`,
  appliesAnAToAFoe: (p) => `对敌人施加${p.words}`,
  spell: (p) => (p.type === undefined ? "法术" : typeName(p.type)),
  onAllyAnAllyAFoe: (p) => (p.targets === "ally" ? "友方" : "敌人"),
  castsAnA: (p) => (p.on === "" ? `施放${p.words}` : `对${p.on}施放${p.words}`),
  non: (p) => `非${TYPE_STEM[p.notType]}`,
  elite: () => "精英",
  adrenal: () => "肾上腺素",
  skill: () => "技能",
  isTargetedByYour: (p) => `成为你的${p.words}的目标`,
  on: (p) => (p.targets === undefined ? "" : TARGETS_WORDS[p.targets]),
  usesAnA: (p) => (p.on === "" ? `使用${p.words}` : `对${p.on}使用${p.words}`),
  health2: (p) => `${p.amount}点生命`,
  energy3: (p) => `${p.amount}点能量`,
  takeDamage2: (p) => `受到${damageOf(p.amount, p.type)}`,
  loseAllAllS: (p) =>
    `失去${p.value === "all" || p.value === "所有" ? "所有" : `${p.value}个`}${CATEGORY[p.category]}`,
  all2: (p) => `所有${p.side}`,
  upTo: (p) => `至多${p.maxTargets}名${p.side}`,
  withinOfThatCreature: (p) => AREA_AROUND_CREATED.get(p.radius) ?? `在该生物${p.radius2}范围内`,
  gain: (p) => `获得${p.answer}`,
  youGain: (p) => `${p.when}：${p.gains ? `你获得${p.answers}` : p.answers}`,
  onIt: () => "它身上",
  damageOnIt: (p) => `${p.value}${damageOf(p.amount, p.type)}${p.perCount}`,
  composedWhenWhat: (p) => `${p.when}：${p.what}`,
  itsAdjacentAllies: () => "它相邻的友方",
  itsAlliesWithin: (p) => `它${p.area ?? `${p.radius}范围内`}的友方`,
  itsAdjacentAlliesItsAlliesWithin: (p) => (!p.bearerIsFoe ? `${p.foesWithin}${p.only}` : p.value),
  bearerBlocksMeleeMeleeProjectile: (p) => (p.on === "bearer-blocks-melee" ? "近战" : "投射物"),
  whenYouBlockYouAndAlliesAre: (p) => `你格挡时，你和${p.area}的友方获得${p.amount}点治疗`,
  eachBlockCostsYouEnergyOrThis: (p) => `每次格挡消耗你${p.amount}点能量，否则此效果结束`,
  youGainEnergyForEachSuccessfulAttack: (p) =>
    `每成功格挡一次${p.kind}攻击，你获得${p.amount}点能量`,
  wheneverYouBlockAAttackThisWay: (p) =>
    `每当你以此格挡${p.kind}攻击，攻击者受到${damageOf(p.amount, p.type)}`,
  withinOfYouFoes: (p) => `${AREA_TEXT.get(p.radius) ?? `你${p.radius2}范围内`}的敌人`,
  ifYouBlockAAttackSufferFrom: (p) =>
    `若你格挡${p.kind}攻击，${p.foes}陷入${p.statusName}，持续${p.resolveMagnitudeAtRanks}秒`,
  ifYouBlockAAttack: (p) => `若你格挡${p.kind}攻击，${p.foes}：${p.text}`,
  stealsHealthFromThatFoe: (p) => `从该敌人身上窃取${p.amount}点生命`,
  loses: (p) => `失去${p.count}个${CATEGORY[p.category]}`,
  itTakesDamage: (p) => `它受到${damageOf(p.amount, p.type)}`,
  takeDamage3: (p) => `${p.splashed}受到${damageOf(p.amount, p.type)}`,
  thatAttackIsInterruptedAndAnd: (p) => `${p.when}，该攻击被打断，并且${p.hurt}`,
  itIsInterruptedAndYouLoseEnergy: (p) =>
    `${p.when}，它被打断，你失去${p.amount}点能量，否则此效果结束`,
  ofThatSkillSBaseEnergyCost: (p) => `该技能基础能量消耗的${p.share}`,
  energy4: (p) => `${p.amount}点能量`,
  youAreHealedAreHealedIsHealed: (p) =>
    p.bearerIsCaster && p.length === 0 ? "你获得治疗" : "获得治疗",
  forOfThatSkillSEnergyCost: (p) => `${p.healed}，数值为该技能能量消耗的${p.share}`,
  forWord: (p) => `${p.healed.replace(/获得治疗$/, "获得")}${p.amount}点治疗`,
  plus: () => "加上",
  youGainGainsPlus: (p) => `${p.bearerIsCaster ? "你获得" : "获得"}${p.gains}`,
  theNearestOf: (p) => `最近的一名${p.splashed}`,
  upTo2: (p) => `至多${p.maxTargets}名${p.splashed}`,
  itAndLoseEnergy: (p) => `它和${p.others}失去${p.amount}点能量`,
  bearerFoesFoesOtherFoes: (p) => (p.to === "bearer-foes" ? "敌人" : "其他敌人"),
  inTheAreaSufferItToo: (p) => `区域内的${p.who}也会受到影响`,
  ifASpellItThatSkill: (p) => (p.spellsOnly ? "若是法术，它" : "该技能"),
  takesThisSkillSSlotForSeconds: (p) => `${p.which}占据此技能的栏位${p.seconds}秒`,
  youEnterTheSameStance: () => "你进入同样的姿态",
  youLoseEnergyOrThisEnds: (p) => `你失去${p.amount}点能量，否则此效果结束`,
  thatAttackIsInterrupted: (p) => `${p.when}，该攻击被打断`,
  takes: (p) => `${p.when}，受到${p.dealt}`,
  bearerFatalDamageNegatedAnd: (p) =>
    p.on === "bearer-fatal-damage-negated" ? "并且" : `${p.when}，`,
  theFoeWhoDealtItTakesDamage: (p) => `${p.then}造成该伤害的敌人受到${damageOf(p.amount, p.type)}`,
  thatAttackerIsHealedFor: (p) => `${p.when}，该攻击者获得${p.amount}点治疗`,
  bearerGainsEnchantmentEnchantmentHexOrEnchantment: (p) =>
    p.on === "bearer-gains-enchantment" ? "附魔" : "咒术或附魔",
  theCasterOfThatTakesDamage: (p) =>
    `${p.when}，该${p.gained}的施法者受到${damageOf(p.amount, p.type)}`,
  theHealerTakesDamage: (p) => `${p.when}，治疗者受到${damageOf(p.amount, p.type)}`,
  ofThatTarget: (p) => `该目标的${p.upTo}${p.what}${p.paid}`,
  healsItsCasterFor: (p) => `${p.when}，为其施法者治疗${p.amount}点生命`,
  itsCasterGainsEnergy: (p) => `${p.when}，其施法者获得${p.amount}点能量`,
  theNextSkillYouUseItUses: (p) =>
    `${p.bearerIsCaster ? "你" : "它"}使用的下一个技能冷却时间延长${p.seconds}秒`,
  itsCasterStealsHealth: (p) => `${p.when}，其施法者窃取${p.amount}点生命`,
  theNearestOfTakes: (p) => `最近的一名${p.allies}承受`,
  take: (p) => `${p.allies}承受`,
  upToTake: (p) => `至多${p.maxTargets}名${p.allies}承受`,
  composedAlliesText: (p) => `${p.allies}：${p.text}`,
  onAFoe: (p) =>
    /使用|施放/.test(p.when) ? p.when.replace(/(使用|施放)/, "对敌人$1") : `${p.when}（对敌人）`,
  adjacentToYou: () => "与你相邻",
  withinAroundYou: (p) => `你周围${p.area ?? `${p.radius}范围内`}`,
  otherAdjacentToYouWithinAroundYou: (p) =>
    `${p.value}的${p.includesCentre === true ? "" : "其他"}${SPLASH_SIDE[p.hits]}`,
  takeDamage4: (p) => `${p.yours}，${p.reached}受到${damageOf(p.amount, p.type)}`,
  composedYoursReachedText: (p) => `${p.yours}，${p.reached}：${p.text}`,
  composedBearerIsCasterSaid: (p) =>
    p.bearerIsCaster ? yourCondition(p.said) : p.said.replace(/^若目标/, "若它"),
  composedWhenConditionText: (p) => `${p.when}，${p.condition}：${p.text}`,
  bearer: (p) => (p.target === "bearer" ? p.bearer : p.text),
  nextAttackSkill: (p) => `下一个攻击技能：${p.statusName}${p.durationSeconds}`,
  nextAttackSkill2: (p) => `下一个攻击技能：${p.text}`,
  skillTargetAroundItsTarget: (p) => (p.at === "skill-target" ? "（在其目标周围）" : ""),
  withYourNext: (p) => `你的下${p.next}${p.around}：${p.text}`,
  costsCostEnergy: (p) => `消耗${p.energyBase}点能量`,
  costsCostLessEnergy: (p) => `能量消耗减少${p.energyPercentOff}`,
  costsCostLessEnergyMinimum: (p) => `能量消耗减少${p.energyDiscount}（最低${p.energyFloor}）`,
  costsCostMoreEnergy: (p) => `能量消耗增加${p.energySurcharge}`,
  castsCastInstantly: () => "瞬间施放",
  castsCastFaster: (p) => `施放速度加快${p.activationMultiplier}`,
  takesTakeAsLongToCast: (p) => `施放时间变为${p.activationMultiplier}倍`,
  castsCastFaster2: (p) => `施放时间缩短${p.activationSecondsLess}`,
  rechargesRechargeFaster: (p) => `冷却速度加快${p.rechargeFaster}`,
  rechargesRechargeSlower: (p) => `冷却速度减慢${p.rechargeSlower}`,
  lastsLastLongerShorter: (p) =>
    `持续时间${p.durationMultiplier2 > 1 ? "延长" : "缩短"}${p.durationMultiplier}`,
  healsHealLessMoreNotTheDivine: (p) =>
    `治疗量${p.healMultiplier < 1 ? "减少" : "增加"}${p.value}${p.sparesDivineFavor ? "，神恩加成不变" : ""}`,
  isAreNotEasilyInterrupted: () => "不易被打断",
  overcastYouBy: (p) => `使你超载${p.overcastPerUse}点`,
  andAttack: (p) => `${p.chainRoles}攻击`,
  attackSkillSkill: (p) =>
    p.weapon !== undefined ? `${p.weapon}攻击技能` : p.type === undefined ? "技能" : spaced(p.type),
  hexHexesS: (p) => spaced(p.kind),
  thatTargetsAFoeThatTargetA: () => "以敌人为目标的",
  thatTargetsYouThatTargetYou: () => "以你为目标的",
  halfRanged: () => "半程",
  notFlashEnchantments: (p) => (p.notFlash ? "（闪现附魔除外）" : ""),
  whileHoldingAnItem2: (p) => (p.whileHoldingItem ? "持有物品时，" : ""),
  nextNext: (p) => (p.one ? `${p.whose}下一个` : `${p.whose}接下来${p.uses}个`),
  cannotBeInterrupted: () => "无法被打断",
  cannotBeBlocked: () => "无法被格挡",
  costsLessEnergy: (p) => `能量消耗减少${p.energyDiscount}`,
  castsInstantly: () => "瞬间施放",
  rechargesInstantly: () => "立即冷却完毕",
  s2: (p) => `${p.value}秒`,
  takesSLongerToRecharge: (p) => `冷却时间延长${p.extraRechargeSeconds}`,
  yourNextAnd: (p) => `你的下一个${p.NEXT_SKILL_KIND}${p.does}`,
  youLoseAllEnergyAsItIs: () => "施放时你失去所有能量",
  youGainOfItsEnergyCost: (p) => `你获得其能量消耗的${p.energyGainOfCost}`,
  itRechargesFaster: (p) => `其冷却速度加快${p.fraction}%`,
  rechargesInstantly2: (p) => `${p.name}立即冷却完毕`,
  forYourNextSkill: () => "你的下一个技能",
  ifItIsAAnd: (p) => `若是${p.kind}，${p.does}`,
  suffer: (p) => `陷入${p.sufferedWhat}`,
  forWord2: (p) => `${p.statusName}，持续${p.durationSeconds}（${p.status}）`,
  a: (p) => `一个${p.owners}${spaced(p.category)}`,
  ifItInterruptsASkill: () => "若它打断了技能",
  ifThatActionWasASpell: () => "若该动作是法术",
  ifThatActionWasAnAttack: () => "若该动作是攻击",
  ifItKillsTheTarget: () => "若它杀死了目标",
  ifItResurrects: () => "若它复活了目标",
  ifASpiritDiedInThisWay: () => "若有灵体因此死亡",
  ifWasRemoved: (p) => `若有${CATEGORY[p.category]}被移除`,
  ifItRemoves: (p) => `若它移除了${CATEGORY[p.category]}`,
  ifTargetIsBelowHealth: (p) => `若目标的生命低于${p.fraction}%`,
  ifTargetIsAboveHealth: (p) => `若目标的生命高于${p.fraction}%`,
  ifYouHaveLessThanHealth: (p) => `若你的生命少于${p.fraction}%`,
  ifYouHaveLessHealthThanYour: () => "若你的生命少于你的宠物",
  ifYourPetHasLessHealthThan: () => "若你宠物的生命少于你",
  ifItFollowsOffHandAnOff: (p) =>
    `若它接在${p.role === "off-hand" ? "副手" : p.role === "lead" ? "起手" : "双手"}攻击之后`,
  ifTargetHas: (p) => `若目标有${p.filteredCategory}`,
  ifTargetHasOr: (p) => `若目标有${categoryIds(p.categories)}`,
  ifYouHave: (p) => `若你有${CATEGORY[p.category]}`,
  ifYouHaveA: (p) => `若你有${p.name}${CATEGORY[p.category]}`,
  other: (p) => (p.excluding === undefined ? "" : "其他"),
  ifYouHaveNo: (p) => `若你没有${p.other}${CATEGORY[p.category]}`,
  ifYouHaveNo2: (p) => `若你没有${p.other}${p.name}${CATEGORY[p.category]}`,
  ifTargetIsCastingASpellOr: (p) =>
    p.orChant === true ? "若目标正在施放法术或战歌" : "若目标正在施放法术",
  ifTargetIsUsingASkill: () => "若目标正在使用技能",
  ifTargetHasNoOtherHex: (p) => `若目标没有其他${p.name}咒术`,
  ifTargetIsNotAdjacentToAny: () => "若目标不与任何友方相邻",
  ifTargetIsNotNearAnyAllies: () => "若目标附近没有友方",
  ifTargetHasNoAlliesWithin: (p) => `若目标${p.radius}范围内没有友方`,
  ifTargetIsNearAnyOfYour: () => "若目标在你的任一友方附近",
  ifAnyOfYourAlliesIsWithin: (p) => `若你的任一友方在目标${p.radius}范围内`,
  ifTargetIsWithinEarshot: () => "若目标在声音范围内",
  ifTargetIsWithinOfYou: (p) => `若目标在你${p.radius}范围内`,
  ifTargetIsNotMoving: () => "若目标未在移动",
  ifTargetIsKnockedDown: () => "若目标被击倒",
  ifTargetIsMoving: () => "若目标正在移动",
  ifTargetIsAFoe: () => "若目标是敌人",
  ifTargetIsMovingFasterThanNormal: () => "若目标的移动速度快于正常",
  ifAnyFoeIsKnockedDownIf: (p) =>
    p.knockedDown === true ? `若有${p.where}的敌人被击倒` : `若有敌人${p.where}`,
  ifYouHitOrMoreFoes: (p) => `若你命中${p.atLeast}名或更多敌人`,
  ifNumberOrMore: (p) => `若${p.countAll}达到${p.atLeast}名或更多`,
  ifAreNoMoreThan: (p) => `若${p.countAll}不多于${p.countAll2}`,
  ifTargetHas2: (p) => `若目标处于${p.statusName}`,
  ifTargetDoesNotHave: (p) => `若目标未处于${p.statusName}`,
  ifYouHaveMoreEnergyThanTarget: () => "若你的能量多于目标",
  ifYouHaveLessThanEnergy: (p) => `若你的能量少于${p.amount}点`,
  ifYouAreOvercast: () => "若你处于超载",
  ifYouWield: (p) => `若你手持${NEEDED_WEAPON[p.weapon]}`,
  ifYouHoldAShield: () => "若你持有盾牌",
  ifYouAreHoldingAnItem: () => "若你持有物品",
  ifTargetHasLessHealthThanYou: () => "若目标的生命少于你",
  ifTargetHasMoreHealthThanYou: () => "若目标的生命多于你",
  ifTargetIsAttacking: () => "若目标正在攻击",
  ifTargetIsNotAttacking: () => "若目标未在攻击",
  ifTargetIsCastingASpellOr2: () => "若目标正在施放法术或攻击",
  ifTargetIsASummonedCreature: () => "若目标是召唤生物",
  ifNoSpiritIsWithinOfYou: (p) => `若你${within(p.radius, p.radius2)}没有灵体`,
  ifASpiritIsWithinOfYou: (p) => `若你${within(p.radius, p.radius2)}有灵体`,
  ifYouControlOrFewerS: (p) => `若你控制的${spaced(p.creature)}不多于${p.count}个`,
  ifASpiritOrACorpseIs: (p) => `若你${within(p.radius, p.radius2)}有灵体或尸体`,
  ifAnAllyIsDeadWithin: (p) => `若${within(p.radius, p.radius2)}有死亡的友方`,
  ifTargetIsNearACorpseOr: () => "若目标附近有尸体或其宠物已死亡",
  ifTargetIsWithinOfACorpse: (p) => `若目标${p.radius}范围内有尸体或其宠物已死亡`,
  composedType: (p) => (p.type === undefined ? "" : typeWord(p.type)),
  healthForEachAllyMax: (p) => `，${p.area}每有一名友方，生命+${p.amount}（最多${p.max}）`,
  allPartyMembers: () => "所有小队成员",
  allItsPartyMembers: () => "它的所有小队成员",
  allAlliedMinions: () => "所有友方仆从",
  yourOtherMinions: () => "你的其他仆从",
  within2: (p) => `${p.area ?? `${p.radius}范围内`}的${p.Who}`,
  adjacent: (p) => `相邻的${p.who}`,
  nearby: (p) => `附近的${p.who}`,
  within3: (p) => (p.area === undefined ? `${p.radius}范围内的${p.Who}` : `${p.area}的${p.Who}`),
  loseThatSame: (p) => `失去同一个${CATEGORY[p.category]}`,
  loseAllAll: (p) => `失去所有${CATEGORY[p.category]}`,
  onThem: () => "其身上",
  loseOneForEachOnThem: (p) => `${eachOf(p.countEach)}，失去一个${CATEGORY[p.category]}`,
  lose: (p) => `失去${p.count === "all" ? "所有" : `${p.count}个`}${CATEGORY[p.category]}`,
  enchantmentAnA: () => "",
  with4: (p) => (p.onlyBearing === undefined ? "" : `中带有${CATEGORY[p.onlyBearing]}者`),
  usingSkills: (p) => (p.onlyUsing === undefined ? "" : `中正在使用${typeName(p.onlyUsing)}技能者`),
  dead: (p) => (p.dead === true ? `死亡的${p.living}` : p.living),
  targetAndCasterAroundYouCasterAround: (p) =>
    `${p.around === "caster" ? "你周围" : ""}${p.alsoAround === "caster" ? "目标和你周围" : ""}${p.includesCentre === true ? `目标及${p.reached}` : p.reached}${p.bearing}${p.using}${p.onlyIf.trim() === "" ? "" : `中${p.onlyIf.trim()}者`}`,
  upTo3: (p) => `至多${p.maxTargets}名${p.who}`,
  inItsRange: () => "其范围内",
  inTheArea: () => "区域内",
  foes: () => "敌人",
  allEveryoneYouAndAlliesAllies: (p) =>
    p.affects === "all" ? "所有人" : p.includesCaster ? "你和友方" : "友方",
  enemiesFoesAllEveryoneYouAndAllies: (p) => `${within(p.radius, p.radius2)}的${p.value}`,
  whenSprung: () => "触发时",
  after: (p) => `${seconds(p.delaySeconds)}后`,
  everyFor: (p) => `每${seconds(p.everySeconds)}一次，持续${seconds(p.count)}`,
  whenItEnds: (p) => `结束时，${p.whom}：`,
  springsByItselfAsItsTimeRuns: () => "时间耗尽时自行触发",
  composedWhoText: (p) => `${p.who}：${p.text}`,
  composedEndingText: (p) => `${p.ending}${p.text}`,
  composedConditionText: (p) => `${p.condition}：${p.text}`,
  itsAttacksDealDamage: (p) => `它的攻击造成${p.magnitude}点伤害`,
  thisSpiritLosesHealth: (p) => `此灵体失去${p.magnitude}点生命`,
  composedCondition: (p) => `${p.condition}：`,
  itsAttacks: (p) => `它的攻击：${p.when}${p.what}`,
  health3: (p) => `${p.health}点生命`,
  health4: (p) => `${p.health}点生命（${p.health2}）`,
  level: (p) => `等级${p.marked}，`,
  lastsSeconds: (p) => `，持续${p.durationSeconds}秒`,
  composedCountNameLevelTextHealthTextLasts: (p) =>
    `${p.count}个${creatureName(p.name)}（${p.levelText}${p.healthText}${p.lasts}）`,
  itsAttacksDealDamage2: (p) => `它的攻击造成${p.value}点伤害`,
  onlyOneAtATimeANew: () => "同一时间只能存在一个：新的会杀死旧的",
  leavesCorpseCorpsesWhenItDies: (p) => `死亡时留下${p.corpses}具尸体`,
  whenItDiesStandsUpInIts: (p) => `它死亡时，${p.text}在其位置站起`,
  listSemicolon: () => "；",
  inItsRange2: (p) => AREA_TEXT.get(p.radius) ?? "其范围内",
  composedAffectsWhere: (p) => `${p.where}的${AURA_WHO[p.affects]}`,
  whenItDiesUnderHealthBeginFor: (p) =>
    `它死亡时，${p.who}中生命低于${p.below}者陷入${p.statusName}，持续${p.duration}秒`,
  whenItDiesDeadPartyMembersAre: (p) =>
    `它死亡时，${p.where}死亡的小队成员复活，生命为${p.health}%，能量为零`,
  damageTakeDamageAreHealedForHealth: (p) =>
    p.effect === "damage" ? `受到${p.amount}点伤害` : `获得${p.amount}点生命治疗`,
  max: (p) => `（最多${p.max}）`,
  whenItDiesPerSecondItLived: (p) => `它死亡时，按它存活的秒数，${p.who}每秒${p.what}${p.max}`,
  everySecondsHealsTheMostHurtNon: (p) =>
    `每${p.everySeconds}秒：为${p.where}受伤最重的非灵体友方治疗${p.heal}点生命`,
  whenANonSpiritDiesInIts: () => "当其范围内有非灵体死亡时",
  nearby2: (p) => AREA_TEXT.get(p.radius) ?? "附近",
  itsConditionsSpreadToEachNonSpirit: (p) =>
    `${p.when}，它的异常状态传染给${p.where}每个带有异常状态的非灵体`,
  eachOfItsTypeInItsRange: (p) =>
    `${p.when}，其范围内每个同类且生命低于${p.below}者受到${p.damage}点伤害`,
  holdingAnItem: (p) => (p.onlyWhileHoldingItem ? "持有物品的" : ""),
  composedWhoWhereHoldingStatus: (p) => `${p.where}${p.holding}${p.who}：${p.status}`,
  perFoeHit: (p) => (p.perTarget === undefined ? "" : "（每命中一名敌人）"),
  forEachMeleeAttackSkillOnYour: (p) => `（你技能栏上每有一个近战攻击技能，最多${p.max}）`,
  withinEarshot: (p) => (p.radius === AREA_EARSHOT ? "声音范围内" : p.area),
  forEverySummonedCreatureYouControlMaximum: (p) =>
    `（你在${p.where}每控制一个召唤生物，最多${p.max}点能量）`,
  composedZeroAloneEachText: (p) => {
    // The shared code joins "20点伤害" and "每有一个…" with a space.
    const [amount = "", ...rest] = p.each.split(" ");
    const per = rest.join("").replace(/^（(.*)）$/, "$1");
    if (p.zero) {
      return p.alone.trim() === "" ? `${amount}（${per}）` : `${per}，${p.alone}${amount}`;
    }
    return `${p.text}，${per}，再${p.alone}${amount}`;
  },
  maximum: (p) => `（最多${p.max}）`,
  forEach: (p) => `（${eachOf(p.countEach)}${p.max.replace(/^（最多(.*)）$/, "，最多$1")}）`,
  pointOfEnergyGained: () => "每获得一点能量",
  pointOfEnergyRestrictedByOvercast: () => "每有一点能量因超载受限",
  skillDisabledInThisWay: () => "以此方式禁用的技能",
  orCasterOnYou: (p) =>
    `${p.on === "caster" ? "你身上" : p.onTarget}的${categoryIds(p.categories)}`,
  ofYourRecharging: (p) => `你正在冷却的${p.rechargingSkillsNoun.replace(" ", "")}`,
  pointOfEnergyCasterYouHaveThey: (p) => `${p.on === "caster" ? "你" : "其"}拥有的每一点能量`,
  orRemoved: (p) => `被移除的${categoryIds(p.categories)}`,
  orLost: (p) => `失去的${p.name}${categoryIds(p.categories)}`,
  enchantmentYouAreMaintaining: () => "你维持的附魔",
  secondItWasInEffect: () => "按它生效的秒数计",
  foeKnockedDown: () => "被击倒的敌人",
  youHaveEquipped: (p) => `你装备的${p.type}`,
  adrenalineSkillTheyHave: () => "其拥有的肾上腺素技能",
  foeHit: () => "被命中的敌人",
  within4: (p) => `${within(p.radius, p.radius2)}的${p.perCountNoun}`,
  attacksSkillsS: (p) =>
    p.weapon !== undefined
      ? `${WEAPON_WORD[p.weapon]}攻击`
      : p.type === undefined
        ? "技能"
        : spaced(p.type),
  casterYourTargetS: (p) => (p.on === "caster" ? "你的" : "目标的"),
  s3: (p) => p.perCountNoun,
  pointOfOvercast: () => "超载点",
  skillDisabled: () => "被禁用的技能",
  rechargingSkill: () => "正在冷却的技能",
  pointOfEnergy: () => "能量点",
  removedOr: (p) => `被移除的${categoryIds(p.categories)}`,
  removedOr2: (p) => `被移除的${p.name}${categoryIds(p.categories)}`,
  maintainedEnchantment: () => "维持中的附魔",
  secondHeld: () => "持有的秒数",
  adrenalineSkill: () => "肾上腺素技能",
  deadAlly: () => "死亡的友方",
  knockedDownFoeFoe: (p) => (p.knockedDown === true ? "被击倒的敌人" : "敌人"),
  ally: () => "友方",
  neverAbove: (p) => `，不超过${p.upTo}`,
  forEachRemoved: (p) =>
    p.toTarget === true || p.perRemoved === undefined ? "" : `（每移除一个${p.perRemoved}）`,
  perPointLost: (p) => (p.perEnergyLost === undefined ? "" : "（每失去一点）"),
  armorPenetration: (p) => `（${p.armorPenetration}%护甲穿透）`,
  dealsDamage2: (p) => `造成${damageOf(p.magnitude, p.type)}${p.perPointLost}${p.penetration}`,
  deals: () => "造成",
  damage2: (p) => `点${typeWord(p.type)}伤害`,
  composedCountedConditionAmount: (p) => `${p.counted}；${p.condition}：+${p.amount}`,
  gainHealthEqualToThisSpellS: () => "获得等同于此法术神恩加成的生命",
  healsIfRelievedOf: (p) => `若解除了${p.name}，治疗${p.amount}点生命`,
  healsForOfYourCurrentHealthMaximum: (p) => `治疗你当前生命的${p.magnitude}（最多${p.max}点生命）`,
  youGainHealth: (p) => `你获得${p.amount}点生命`,
  yourPetGainsHealth: (p) => `你的宠物获得${p.amount}点生命`,
  ownerHealsItsOwnerForHealsFor: (p) =>
    p.recipient === "owner" ? `为其主人治疗${p.amount}点生命` : `治疗${p.amount}点生命`,
  healsForEachRemovedHealsForEach: (p) =>
    p.perRemoved !== undefined
      ? `每移除一个${p.perRemoved}，治疗${p.amount}点生命`
      : p.perDestroyedSpirit === true
        ? `每摧毁一个灵体，治疗${p.amount}点生命`
        : p.perEnergyLost === true
          ? `每失去一点能量，${p.recipient === "caster" ? "你获得" : "治疗"}${p.amount}点生命`
          : p.perUsedSkillEnergy === true
            ? `治疗量为该法术能量消耗的${p.magnitude}`
            : p.value,
  casterYouGainHeals: (p) => (p.recipient === "caster" ? "你获得" : "治疗"),
  health5: () => "点生命",
  casterOnTargetFoeOnThem: (p) => (p.recipient === "caster" ? "目标敌人身上" : "其身上"),
  underHealth: (p) => `，生命低于${p.onlyBelowHealthFraction}%时`,
  gainOfTheSkillSBaseEnergy: (p) => `获得该技能基础能量消耗的${p.magnitude}`,
  targetGainsOwnerYouGainGain: (p) =>
    p.toTarget === true ? "目标获得" : p.recipient === "owner" ? "你获得" : "获得",
  energy5: (p) =>
    `${p.gains}${p.magnitude}点能量${p.perPointLost}${p.perFoeHit}${p.perOwnCreature}${p.perRemoved}`,
  energy6: () => "点能量",
  gain2: () => "获得",
  onTargetFoe: () => "目标敌人身上",
  strikeStrikesOfAdrenalineAdrenaline: (p) =>
    p.units ? `${p.magnitude}格肾上腺素` : `${p.magnitude}点肾上腺素`,
  youGain2: () => "你获得",
  targetTargetGainsGain: (p) => (p.recipient === "target" ? "目标获得" : "获得"),
  strikesOfAdrenaline: () => "格肾上腺素",
  targetRegainsAllEnergy: () => "目标恢复所有能量",
  casterYouLoseTargetLoses: (p) => (p.on === "caster" ? "你失去" : "目标失去"),
  energy7: (p) => `${p.who}${p.magnitude}点能量`,
  stealsUpToEnergy: (p) => `窃取至多${p.magnitude}点能量`,
  stealsUpToHealth: (p) => `窃取至多${p.magnitude}点生命`,
  youStealHealth: (p) => `你窃取${p.magnitude}点生命`,
  youSacrificeOfYourMaximumHealth: (p) => `你牺牲${p.percentOfMax}%最大生命`,
  targetFoeLosesHealth: (p) => `目标敌人失去${p.magnitude}点生命`,
  targetFoeLoses: () => "目标敌人失去",
  youLoseHealth: (p) => `你失去${p.magnitude}点生命`,
  forEachEnchantmentRemoved: (p) => `每移除一个${p.whose}附魔，${p.lose}`,
  loseAllButHealth: (p) => `失去生命，只剩${p.magnitude}点`,
  transferOfYourConditionsToFoes: (p) => `将你的${p.magnitude}个异常状态转移给${p.foesWithin}`,
  max2: (p) => (p.maxSeconds === undefined ? "" : `（最多${seconds(p.maxSeconds)}）`),
  withTheTimeEachHasLeft: () => "保留各自的剩余时间",
  withMoreTime: (p) => `持续时间延长${p.extend}%${p.max}`,
  foesGetTheTargetSConditionsWith: (p) => `${p.foesWithin}获得目标的异常状态，${p.value}`,
  loseYourHealthHealForOfIt: (p) =>
    `失去你${share(p.fractionOfCurrent)}的生命；治疗其中的${p.magnitude}%`,
  whoeverOfYouAndTargetFoeHas: () =>
    "你和目标敌人中生命较多的一方失去两者差值的一半；另一方获得同等数值",
  stacksOnceForEachOnThem: (p) => `。${eachOf(p.countEach)}，叠加一次`,
  stacksOnceForEachOnThem2: (p) => p.status + p.value,
  forWord3: (p) => `${p.durationSeconds}内，${p.what}`,
  forEachHexRemoved: (p) => `，每移除一个${p.name}咒术叠加一次）`,
  stackingOnceForEachOnThem: (p) => `，${eachOf(p.countEach)}叠加一次`,
  appliesCasterToYouForUntilIt: (p) =>
    `${p.on === "caster" ? "使你" : "施加"}${p.on === "caster" ? "陷入" : ""}${p.statusName}，` +
    (p.ends ? `持续${p.statusDuration}` : "直到其结束") +
    `（${p.status}` +
    p.value +
    p.value2,
  composedStatusNameDurationSeconds: (p) => `${p.statusName}（${p.durationSeconds}）`,
  appliesOneOfAtRandom: (p) => `随机施加以下之一：${p.choices}`,
  maintainedCasterOnYouEnergyRegenerationWhile: (p) =>
    `${p.on === "caster" ? "在你身上" : ""}维持：持续期间能量回复−1。${p.what}。`,
  losesThatSame: (p) => `失去同一个${CATEGORY[p.category]}`,
  casterLoseRemoves: (p) => (p.from === "caster" ? "失去" : "移除"),
  oneForEachRemovedMax: (p) =>
    `每移除一个${CATEGORY[p.category2]}，${p.verb}一个${CATEGORY[p.category]}（最多${p.max}）`,
  oneForEachOnTarget: (p) => `${eachOf(p.countEach)}，${p.verb}一个${CATEGORY[p.category]}`,
  lose2: (p) =>
    `失去${p.count === "all" ? "所有" : `${p.count}个`}${p.whose}${CATEGORY[p.category]}`,
  endsTheTargetSStance: () => "结束目标的姿态",
  forEachSpiritWithinOfIt: (p) =>
    `（${AREA_AROUND_TARGET.get(p.near) ?? `其${p.near2}范围内`}每有一个灵体）`,
  numberUpTo: (p) => (typeof p.count === "number" && p.count > 1 ? "至多" : ""),
  and4: (p) => (p.orCategory === undefined ? "" : `和${CATEGORY[p.orCategory]}`),
  removes: (p) =>
    `移除${p.upTo}${p.count === "all" ? "所有" : `${p.count}个`}${p.whose}${CATEGORY[p.category]}${p.and}${p.perSpirit}`,
  interruptsTheTargetSSpellIfThey: () => "打断目标正在施放的法术",
  interruptsTheTargetSSpellOrChant: () => "打断目标正在施放的法术或战歌",
  skillInterruptsTheTargetSSkillIf: (p) =>
    p.only === "skill" ? "打断目标正在使用的技能" : "打断目标的动作：技能或攻击",
  youAreKnockedDownFor: (p) => `你被击倒${seconds(p.durationSeconds)}`,
  knocksDownFor: (p) => `击倒${seconds(p.durationSeconds)}`,
  shadowStepsToTheTarget: () => "以暗影步移动到目标身边",
  youAndTheTargetShadowStepTo: () => "你和目标以暗影步互换位置",
  corpseTeleportsYouToThatCorpseShadow: (p) =>
    p.to === "corpse" ? "将你传送到该尸体处" : "以暗影步移动到附近一个背离目标的位置",
  health6: (p) => `${p.percent}%生命`,
  upToYourCurrentHealthYourHealth: (p) =>
    p.casterLosesFractionOfCurrent === 0
      ? "不超过你当前生命"
      : `你失去${share(p.casterLosesFractionOfCurrent)}生命后的生命`,
  perPartyMemberWithin: (p) => `（${within(p.radius, p.radius2)}每有一名小队成员）`,
  casterAndTeleportsTheTargetToYou: (p) => (p.at === "caster" ? "，并将目标传送到你身边" : ""),
  returnsTheTargetToLifeWithAnd: (p) =>
    `使目标复活，生命为${p.healthText}，能量为${p.energy}%${p.per}${p.teleport}`,
  returnsEveryDeadAlliedPetToLife: (p) => `使${p.where}所有死亡的友方宠物复活，生命为${p.health}%`,
  youLoseAllYourRemainingEnergy: () => "你失去所有剩余能量",
  youGainFor: (p) => `你获得${p.statusName}，持续${seconds(p.durationSeconds)}（${p.status}）`,
  yourPetGainsFor: (p) => `你的宠物获得${p.statusName}，持续${p.duration}（${p.status}）`,
  yourPetMovesToYourTargetAnd: () => "你的宠物移动到你的目标处并攻击它",
  teleportsTargetToYou: () => "将目标传送到你身边",
  destroysTargetAlliedSpirit: () => "摧毁目标友方灵体",
  destroysTargetMinion: () => "摧毁目标仆从",
  nearestSpiritLosesHealthTargetAllyIs: (p) =>
    `最近的灵体失去${p.magnitude}点生命；目标友方每点获得${p.healPerPoint}点治疗`,
  nearestSpiritLosesAllEnergyYouGain: (p) => `最近的灵体失去所有能量；你获得其中的${p.magnitude}%`,
  itsOwnerGainsHealthEqualToThe: () => "其主人获得等同于它所造成伤害的生命",
  destroysEveryAlliedSpiritWithin: (p) => `摧毁${within(p.radius, p.radius2)}的所有友方灵体`,
  thisSkillRecharges: () => "此技能的冷却时间缩短",
  secondsFaster: () => "秒",
  thisSkillRechargesInstantly: () => "此技能立即冷却完毕",
  thisSkillRechargesFaster: (p) => `此技能冷却速度加快${p.fraction}%`,
  usedSkillThatSkillRechargesInstantlyThis: (p) =>
    p.of === "used-skill" ? "该技能立即冷却完毕" : "此技能立即冷却完毕",
  loseAllAdrenaline: () => "失去所有肾上腺素",
  rechargesAllYourOtherSkills: () => "你的所有其他技能冷却完毕",
  rechargesAllYourStances: () => "你的所有姿态冷却完毕",
  rechargesAllYourOtherSkills2: (p) => `你的所有其他${p.which}技能冷却完毕`,
  rechargesAllYour: (p) => `你的所有${p.rechargedKind}冷却完毕`,
  allOfYourSpiritsDie: () => "你的所有灵体死亡",
  summonsPlusOnePerCorpseExploited: (p) =>
    `召唤${p.text}${p.perExploitedCorpse === true ? "，每利用一具尸体再多一个" : ""}`,
  setsATrap: () => "设置陷阱",
  pulseTargetCreatesASymbolMarksThe: (p) =>
    p.kind === "pulse"
      ? p.anchor === "target"
        ? "创造符号"
        : "标记地面"
      : p.anchor === "corpse"
        ? "创造魔井"
        : "创造结界",
  forSeconds: (p) => `${p.where}${p.what}，持续${p.magnitude}秒`,
  seconds3: (p) => `${p.magnitude}秒`,
  forEachSignetYouHaveEquipped: (p) => (p.perOwnSignet === true ? "（你每装备一个纹章）" : ""),
  allOfTheTargetSSkillsAre: (p) => `目标的所有技能被禁用${p.time}`,
  theTargetSEliteSkillIsDisabled: (p) => `目标的精英技能被禁用${p.time}`,
  oneOfTheTargetSSpellsAt: (p) => `目标随机一个法术被禁用${p.time}`,
  allOfTheTargetSAttackSkills: (p) => `目标的所有攻击技能被禁用${p.time}`,
  theInterruptedSkillIsDisabledFor: (p) => `被打断的技能被禁用${p.time}${p.perSignet}`,
  centreInterruptedHoldingThatSkillHaveIt: (p) =>
    p.which === "centre-interrupted"
      ? `中带有该技能者，该技能被禁用${p.time}`
      : `该技能及所有同属性技能被禁用${p.time}`,
  thisSkillBecomesTheOneYouRemoved: (p) => `此技能变为你移除的那个，持续${p.seconds}秒`,
  thisSkillBecomesThatRandomSpellSpell: (p) =>
    `此技能在同样时间内变为该${p.which === "random-spell" ? "法术" : "技能"}`,
  thisSkillBecomesItsTargetSNon: (p) => `此技能变为其目标的非形态精英技能，持续${p.magnitude}秒`,
  takeControlOfTargetEnemySpirit: () => "控制目标敌方灵体",
  becomeYourMinionsWhileYouBear: (p) => `在你持有${p.name}期间成为你的仆从`,
  targetMinionWithAMasterBecomesMasterless: (p) =>
    `有主人的目标仆从变为无主；无主的则归你所有，并获得${p.magnitude}点生命治疗`,
  leadCountsAsALeadAttackCounts: (p) => (p.role === "lead" ? "视为起手攻击" : "视为副手攻击"),
  targetSuffersOvercast: (p) => `目标承受${p.magnitude}点超载`,
  thisSkillThisSkillThatSkill: (p) => (p.of === "this-skill" ? "此技能" : "该技能"),
  forEachRemoved2: (p) =>
    p.perRemoved === undefined ? "" : `（每移除一个${CATEGORY[p.perRemoved]}）`,
  takesSecondsLongerToRecharge: (p) => `${p.which}冷却时间延长${p.magnitude}秒${p.each}`,
  that: (p) => `中${p.onlyIf}者`,
  ifItStrikesAFoe: (p) => `若它击中${p.whom.replace(/^中(.*)者$/, "$1的")}敌人：${p.text}`,
  from: (p) => `从${p.from}身上${p.text}`,
  takeDamageForEachPointOfEnergy: (p) =>
    `${p.perEnergyLost === undefined ? "" : "每失去一点能量，"}受到${damageOf(p.amount, p.type)}`,
  areInterruptedAreInterruptedIfCasting: (p) =>
    p.only === undefined ? "被打断" : "若正在施法则被打断",
  areKnockedDownForS: (p) => `被击倒${p.durationSeconds}秒`,
  foesFoeCreaturesGain: (p) =>
    p.hits === "foes" || p.hits === "foe-creatures" ? p.suffered : `获得${p.sufferedWhat}`,
  gainHealthEqualToThisSpellS2: () => "获得等同于此法术神恩加成的生命",
  gain3: (p) => (p.text.includes("治疗") ? p.text.replace(/治疗/, "获得") : `获得${p.text}`),
  gainHealth: (p) => `获得${p.amount}点生命`,
  loseHealth: (p) => `失去${p.amount}点生命`,
  youFromEach: (p) => `，你从每一个身上${p.text}`,
  transferAllTheirConditionsToYou: () => "将它们的所有异常状态转移给你",
  resurrect: (p) => (p.kind === "resurrect" ? p.text.replace(/^使目标复活/, "被复活") : p.text),
  and5: (p) => (p.length === 0 ? (p.last ?? "") : `${p.parts}，并且${p.last2}`),
  perAlliedMinionsOwnMinionsMinionOne: (p) =>
    `；每${p.hits === "allied-minions" || p.hits === "own-minions" ? "个仆从" : "一个"}${p.text}`,
  per: (p) => `（每${p.perCountNoun}）`,
  damage3: (p) => `${damageOf(p.amount, p.type)}${p.each}`,
  healHealsEnergy: (p) =>
    p.kind === "heal" ? `治疗${p.amount}点生命${p.each}` : `能量+${p.amount}${p.each}`,
  drainsEnergy: (p) => `抽取${p.magnitude}点能量`,
  stealsEnergy: (p) => `窃取${p.magnitude}点能量`,
  stealsHealth: (p) => `窃取${p.magnitude}点生命`,
  resurrectsEnergy: (p) => `复活，能量${p.energy}%`,
  resurrectsHealth: (p) => `复活，生命${p.health}%`,
  resurrectsPetsHealth: (p) => `复活宠物，生命${p.health}%`,
  healsOfYourHealth: (p) => `治疗你${share(p.fractionOfCurrent)}生命的${p.percent}%`,
  balancesHealthWithTargetFoe: () => "与目标敌人平衡生命",
  allUpTo: (p) => (p.current === p.Infinity ? "所有" : `至多${p.moving}个`),
  andFoesWithinOfIt: (p) =>
    `以及${AREA_AROUND_TARGET.get(p.copyToFoesWithin) ?? `其${p.copyToFoesWithin2}范围内`}的敌人`,
  withOfTheirRemainingDurations: (p) => `，持续时间为剩余时间的${p.durationMultiplier}%`,
  movesConditionsFromFoesWithinOfIt: (p) =>
    `将${AREA_AROUND_TARGET.get(p.foesWithin) ?? `其${p.foesWithin2}范围内`}的敌人身上${p.count}异常状态${p.lasting}转移给目标`,
  casterMovesOfYourConditionsToThe: (p) =>
    p.from === "caster"
      ? `将你的${p.count}异常状态${p.lasting}转移给目标${p.copies}`
      : `将目标的${p.count}异常状态${p.lasting}转移给你`,
  youAreHealedForForEach: (p) => `${p.moves}；每转移一个，你获得${p.magnitude}点治疗`,
  areDisabledForSeconds: (p) => `被禁用${p.seconds}秒`,
  allOfYourSkills: (p) => `你的所有技能${p.time}`,
  allOfYourOtherSkills: (p) => `你的所有其他技能${p.time}`,
  allOfYourOtherNonAttackSkills: (p) => `你的所有其他非攻击技能${p.time}`,
  allOfYourOtherAttackSkillsYour: (p) =>
    p.exceptWeapon === undefined
      ? `你的所有其他攻击技能${p.time}`
      : `你的非${WEAPON_WORD[p.exceptWeapon]}攻击技能${p.time}`,
  allOfYourNonAttackSkills: (p) => `你的所有非攻击技能${p.time}`,
  s4: (p) => typeName(p.type),
  yourAnd: (p) => `你的${p.types}${p.time}`,
  allOfYourSpells: (p) => `你的所有法术${p.time}`,
  allOfYourOther: (p) => `你的所有${p.others ? "其他" : ""}${p.name}技能${p.time}`,
  exceptAnd: (p) => (p.length === 0 ? "" : `（${p.except}除外）`),
  allOfYourNonSkills: (p) => `你的所有非${p.name}技能${p.exceptText}${p.time}`,
  yourWholeParty: () => "你的整个小队",
  composedAffectsWhere2: (p) => `${p.where}的${AREA_WHO[p.affects]}`,
  radius: (p) => `半径${p.radius}`,
  andAroundYou: (p) => `${TARGET_TEXT[p.target]}，以及你周围${p.where}的${AREA_WHO[p.affects]}`,
  range: (p) => `射程${p.range}`,
  upTo4: (p) => `至多${p.maxTargets}名${p.who}`,
  withinOfIt: (p) => AREA_AROUND_TARGET.get(p.radius) ?? `其${p.radius2}范围内`,
  and6: (p) => `${TARGET_TEXT[p.target]}，以及${p.where}的${p.count}`,
  rangeRadius: (p) => `射程${p.range}，半径${p.radius}`,
  free: () => "免费",
  adrenaline: (p) => `${p.amount}格肾上腺素`,
  composedAmount: (p) => `（${p.amount}）`,
  energy8: (p) => `${p.cost}点能量${p.base}${p.overcast}`,
  overcast: (p) => `，${p.overcast}点超载`,
  instant: () => "瞬发",
  composedActivationBase: (p) =>
    p.activation === p.base ? p.base : `${p.activation}（${p.base}）`,
  dealsNoDamage: () => "不造成伤害",
  dealsOnlyDamageDamage: (p) =>
    p.weaponless ? `只造成${p.bonus}点${p.damageType}伤害` : `${p.damageType}伤害+${p.bonus}`,
  damage4: (p) => `${p.condition}：伤害+${p.more}`,
  damageOnThem: (p) => `${p.perCount.replace(/^（(.*)）$/, "$1")}，伤害+${p.amount}`,
  cannotBeBlocked2: () => "无法被格挡",
  cannotBeBlocked3: (p) => `${p.condition}：无法被格挡`,
  chanceToMissWithOrLess: (p) => `${p.name}为${p.rank}或更低时，有${p.chance}%几率落空`,
  resultsInACriticalHit: () => "必定暴击",
  resultsInACriticalHit2: (p) => `${p.condition}：必定暴击`,
  hitsUpToAdjacentFoesToo: (p) => `同时命中至多${p.cleaveTargets}名相邻敌人`,
  hitsEveryAdjacentFoe: (p) => `${p.condition}：命中每名相邻敌人`,
  armorPenetration2: (p) => `${p.armorPenetration}%护甲穿透`,
  ifBlocked: (p) => `若被格挡：${p.text}`,
  onACriticalHit: (p) => `暴击时：${p.text}`,
  ifItFailsToHit: (p) => `若未命中：${p.text}`,
  asItIsUsed: (p) => `使用时：${p.text}`,
  allYourPreparationsAreRemoved: () => "你的所有准备被移除",
  fliesAsFast: (p) => `飞行速度×${p.multiplier}`,
  fliesAsFast2: (p) => `${p.condition}：飞行速度×${p.multiplier}`,
  only: (p) => `；${p.condition}，只有1支`,
  eachDealingLessDamage: (p) => `，每支造成的伤害减少${p.value}%`,
  strikesTwice: () => "攻击两次",
  strikesTimes: (p) => `攻击${p.count}次`,
  shootsArrowsAtOnce: (p) => `同时射出${p.count}支箭${p.weaker}${p.fewer}`,
  whileActivating: (p) => `发动期间：${p.status}`,
  easilyInterrupted: () => "容易被打断",
  failureChanceWithOrLess: (p) => `${p.name}为${p.rank}或更低时，有${p.chance}%几率失败`,
  activatesFasterSlower: (p) =>
    `${p.condition}：发动速度${p.multiplier < 1 ? "加快" : "减慢"}${p.value}%`,
  healthGainFromDivineFavorIsDoubled: () => "从神恩获得的生命翻倍",
  projectilesEachCanBeDodged: (p) => `${p.shots}个投射物：每个都可以被闪避`,
  aProjectileAtEachFoeEachCan: (p) =>
    p.spread === true ? "向每名敌人射出一个投射物：每个都可以被闪避" : "投射物：可以被闪避",
  halfTheNormalRange: () => "正常射程的一半",
  orSacrificesHealthIfNoneIsNear: (p) => `，若附近没有则牺牲${p.elseSacrificePercent}%生命`,
  targetExploitsTheCorpseNearestYourTarget: (p) =>
    (p.near === "target"
      ? "利用离你目标最近的尸体"
      : p.all === true
        ? `利用${within(p.radius, p.radius2)}的所有新鲜尸体`
        : p.pick === "random"
          ? "利用一具随机的尸体"
          : "利用最近的尸体") + p.value,
  whileOnYourBarAHealthFights: (p) =>
    `在你的技能栏上时，一只${creatureName(p.name)}（${p.companionHealth}点生命）在你身边战斗`,
  disabledForAfterUse: (p) => `使用后禁用${seconds(p.disabledAfterUseSeconds)}`,
  takeAllConditionsFromYourAlliesWith: () => "将友方的所有异常状态转移到你身上，保留各自的剩余时间",
  hitOrMiss: (p) => `${p.text}，无论命中与否`,
  eliteFlash: (p) => `${p.elite ? "精英" : ""}${p.flash ? "闪现" : ""}${TYPE_TEXT[p.type]}`,
  moraleBoost: (p) => (p.rechargesOnMoraleBoost === true ? "士气提升" : seconds(p.rechargeSeconds)),
  hexHexesS2: (p) => spaced(p.kind),
} satisfies DescribeWords;

/** Every sentence this file says, tidied of the spaces between Chinese words. */
function tidied(table: DescribeWords): DescribeWords {
  return Object.fromEntries(
    Object.entries(table).map(([key, value]) => [
      key,
      typeof value === "function"
        ? (...args: unknown[]) => {
            const said: unknown = (value as (...parts: unknown[]) => unknown)(...args);
            return typeof said === "string" ? tidy(said) : said;
          }
        : value,
    ]),
  ) as unknown as DescribeWords;
}

export default tidied(words);
