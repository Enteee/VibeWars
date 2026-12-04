import { AREA_EARSHOT, EN_WORDS, type DescribeWords } from "@vibewars/game-core";

type Words = DescribeWords;
type Category = Parameters<Words["categoryNoun"]>[1];
type Weapon = Parameters<Words["whileWielding"]>[0]["weapon"];
type DamageKind = Parameters<Words["typeWord"]>[0];
type ChainKind = keyof Words["chainRoleText"];
type SkillKind = keyof Words["typeText"];
type TriggerEvent = keyof Words["triggerWhen"];

/* Japanese has no capitals and no spaces between words: case changes are no-ops. */
const same = (text: string): string => text;

function seconds(value: number): string {
  return Number.isInteger(value) ? `${String(value)}秒` : `${value.toFixed(1)}秒`;
}

/** A number of seconds that may arrive bare ("8") or already said ("8秒"). */
function sec(value: string): string {
  return value.includes("秒") ? value : `${value}秒`;
}

const CATEGORY: Record<Category, string> = {
  condition: "状態異常",
  hex: "呪い",
  enchantment: "エンチャント",
  stance: "スタンス",
  preparation: "準備",
  glyph: "グリフ",
  shout: "シャウト",
  chant: "チャント",
  echo: "エコー",
  "weapon-spell": "武器スペル",
  item: "アイテム",
  form: "フォーム",
  "skill-effect": "スキル効果",
  environment: "環境効果",
};

const TYPE_NAME: Record<SkillKind, string> = {
  attack: "攻撃",
  spell: "スペル",
  enchantment: "エンチャントスペル",
  hex: "呪いスペル",
  signet: "シグネット",
  shout: "シャウト",
  stance: "スタンス",
  preparation: "準備",
  glyph: "グリフ",
  chant: "チャント",
  echo: "エコー",
  "weapon-spell": "武器スペル",
  "nature-ritual": "自然の儀式",
  "binding-ritual": "束縛の儀式",
  ward: "ワードスペル",
  well: "ウェルスペル",
  "item-spell": "アイテムスペル",
  trap: "トラップ",
  "pet-attack": "ペット攻撃",
  form: "フォーム",
  skill: "スキル",
};

/** A type's first word, for "non-hex": "呪い" of "呪いスペル". */
const TYPE_FIRST: Record<SkillKind, string> = {
  ...TYPE_NAME,
  enchantment: "エンチャント",
  hex: "呪い",
  ward: "ワード",
  well: "ウェル",
  "item-spell": "アイテム",
  "weapon-spell": "武器",
  "nature-ritual": "自然",
  "binding-ritual": "束縛",
};

const DAMAGE: Record<DamageKind, string> = {
  slashing: "斬撃",
  piercing: "刺突",
  blunt: "打撃",
  fire: "火炎",
  cold: "冷気",
  lightning: "電撃",
  earth: "大地",
  chaos: "混沌",
  dark: "闇",
  holy: "神聖",
  shadow: "影",
  typeless: "",
};

/** Raw ids that reach a sentence as they are: category, skill type, damage type, creature. */
const ID_WORDS: Readonly<Record<string, string>> = {
  ...TYPE_NAME,
  ...CATEGORY,
  ...Object.fromEntries(Object.entries(DAMAGE).filter(([, word]) => word !== "")),
  physical: "物理",
  elemental: "元素",
  axe: "斧",
  sword: "剣",
  hammer: "ハンマー",
  daggers: "ダガー",
  dagger: "ダガー",
  scythe: "サイズ",
  spear: "槍",
  bow: "弓",
  melee: "近接",
  minion: "ミニオン",
  spirit: "スピリット",
  elite: "エリートスキル",
  adrenal: "アドレナリンスキル",
  "off-hand": "オフハンド",
  lead: "リード",
  dual: "デュアル",
  "foe-targeted": "敵対象",
};

const ID_PATTERN = new RegExp(
  `(?<![A-Za-z-])(${Object.keys(ID_WORDS)
    .sort((a, b) => b.length - a.length)
    .join("|")})(?![A-Za-z-])`,
  "g",
);

/** Raw ids in `text`, said in Japanese. */
function ids(text: string): string {
  return text.replace(ID_PATTERN, (id) => ID_WORDS[id] ?? id);
}

function categoryNoun(_count: number | "all", category: Category): string {
  return CATEGORY[category];
}

function aCategory(category: Category): string {
  return CATEGORY[category];
}

function spaced(word: string): string {
  return ID_WORDS[word] ?? ids(word.replaceAll("-", " "));
}

function typeName(type: SkillKind): string {
  return TYPE_NAME[type];
}

function typeFirstWord(type: SkillKind): string {
  return TYPE_FIRST[type];
}

/** "の火炎" before "ダメージ": "63の火炎ダメージ"; typeless damage is not named. */
function typeWord(type: DamageKind): string {
  return type === "typeless" ? "" : `の${DAMAGE[type]}`;
}

/** A damage type named on its own: "火炎". */
function damageName(type: string): string {
  return type === "typeless" ? "種類なし" : (ID_WORDS[type] ?? type);
}

/** A damage type that arrives as a raw id or a `typeWord`, as the word before "ダメージ". */
function kindWord(kind: string): string {
  const said = kind.trim().replace(/^の/, "");
  if (said === "") {
    return "";
  }
  return `の${ID_WORDS[said] ?? said}`;
}

/** "半分", "25%": a share said after "の". */
function shareOf(fraction: number): string {
  return fraction === 0.5 ? "半分" : `${String(Math.round(fraction * 100))}%`;
}

function share(fraction: number): string {
  return shareOf(fraction);
}

function damageTaken(multiplier: number): string {
  if (multiplier === 2) {
    return "2倍";
  }
  if (multiplier === 0.5) {
    return "半分";
  }
  return `${String(Math.round(multiplier * 100))}%`;
}

const TRIGGER_WHEN: Words["triggerWhen"] = {
  "bearer-casts-spell": "スペルを詠唱する",
  "bearer-attacks": "攻撃する",
  "bearer-attack-begins": "攻撃する",
  "bearer-uses-skill": "スキルを使う",
  "bearer-applies-hex": "呪いをかける",
  "bearer-hits": "攻撃を命中させる",
  "bearer-fails-to-hit": "攻撃を外す",
  "bearer-takes-physical-damage": "物理ダメージを受ける",
  "bearer-takes-elemental-damage": "元素ダメージを受ける",
  "bearer-takes-damage": "ダメージを受ける",
  "bearer-takes-damage-from-foe": "敵からダメージか生命力吸収を受ける",
  "bearer-health-drops-below": "ダメージでヘルスが一定の線を下回る",
  "bearer-fatal-damage-negated": "致死ダメージを無効化される",
  "bearer-hit-by-attack": "敵の攻撃を受ける",
  "bearer-targeted-by-foe": "敵のスペルか攻撃の対象になる",
  "bearer-healed-by-skill": "スキルで回復する",
  "bearer-blocks-melee": "近接攻撃をブロックする",
  "bearer-blocks-projectile": "飛び道具の攻撃をブロックする",
  "bearer-blocks": "ブロックする",
  "bearer-interrupted": "中断される",
  "bearer-knocked-down": "ダウンする",
  "bearer-sacrifices-health": "ヘルスを犠牲にする",
  "bearer-knockdown-prevented": "ダウンを防がれる",
  "bearer-gains-hex-or-enchantment": "呪いかエンチャントを受ける",
  "bearer-gains-enchantment": "エンチャントを受ける",
  "bearer-loses-enchantment": "エンチャントを失う",
  "bearer-loses-condition": "状態異常を失う",
  "bearer-creates-creature": "クリーチャーを作り出す",
  "bearer-gains-condition": "新たな状態異常を受ける",
  "bearer-chant-or-shout-ends": "チャントかシャウトの効果が切れる",
  "bearer-energy-empty": "エナジーを使い果たしている",
  "bearer-energy-drops-empty": "エナジーを使い果たす",
  "source-targets-bearer": "あなたのスキルの対象になる",
  "source-bearer-apart": "あなたから離れている",
  "bearer-dies": "死ぬ",
  ends: "終了する",
  "ends-early": "途中で終了する",
  expires: "時間切れになる",
};

/** A trigger phrase said to its holder: "その" becomes "自分の". */
function secondPerson(phrase: string): string {
  return phrase.replaceAll("その", "自分の").replaceAll("それに", "自分に");
}

/** A plain-form verb phrase as "whenever": "攻撃するたびに". */
function whenever(phrase: string): string {
  return `${phrase}たびに`;
}

const AREA_TEXT: ReadonlyMap<number, string> = new Map(
  [...EN_WORDS.areaText.entries()].map(([radius, english]) => [
    radius,
    (
      {
        adjacent: "隣接する",
        nearby: "近くの",
        "in the area": "周囲の",
        "in earshot": "声の届く範囲の",
        "in compass range": "コンパス範囲の",
      } as Record<string, string>
    )[english] ?? `${String(radius)}以内の`,
  ]),
);

/** An area said as a place: "隣接して", "近くに". */
const AREA_PLACE: Readonly<Record<string, string>> = {
  隣接する: "隣接位置に",
  近くの: "近くに",
  周囲の: "周囲に",
  声の届く範囲の: "声の届く範囲に",
  コンパス範囲の: "コンパス範囲に",
};

function placeOf(area: string): string {
  return AREA_PLACE[area] ?? area.replace(/の$/, "に");
}

function within(radius: number, radius2: string): string {
  return AREA_TEXT.get(radius) ?? `${radius2}以内の`;
}

const AREA_AROUND_TARGET: ReadonlyMap<number, string> = new Map(
  [...EN_WORDS.areaAroundTarget.entries()].map(([radius, english]) => [
    radius,
    (
      {
        "adjacent to it": "それに隣接する",
        "nearby it": "その近くの",
        "in the area around it": "その周囲の",
        "in earshot of it": "それの声の届く範囲の",
      } as Record<string, string>
    )[english] ?? `それから${String(radius)}以内の`,
  ]),
);

const AREA_AROUND_CREATED: ReadonlyMap<number, string> = new Map(
  [...EN_WORDS.areaAroundCreated.entries()].map(([radius, english]) => [
    radius,
    (
      {
        "adjacent to that creature": "そのクリーチャーに隣接する",
        "near that creature": "そのクリーチャーの近くの",
        "in earshot of that creature": "そのクリーチャーの声の届く範囲の",
      } as Record<string, string>
    )[english] ?? `そのクリーチャーから${String(radius)}以内の`,
  ]),
);

const NEEDED_WEAPON: Record<Weapon, string> = {
  axe: "斧",
  sword: "剣",
  hammer: "ハンマー",
  daggers: "ダガー",
  scythe: "サイズ",
  spear: "槍",
  bow: "弓",
  melee: "近接武器",
};

const WEAPON_WORD: Record<Weapon, string> = {
  ...NEEDED_WEAPON,
  melee: "近接",
};

function wielding(weapon: Weapon | undefined): string {
  return weapon === undefined ? "" : `${NEEDED_WEAPON[weapon]}を装備している間、`;
}

const CHAIN: Record<ChainKind, string> = {
  lead: "リード",
  "off-hand": "オフハンド",
  dual: "デュアル",
};

const TYPE_TEXT: Words["typeText"] = TYPE_NAME;

const TARGET_TEXT: Words["targetText"] = {
  self: "自分",
  "single-enemy": "敵1体",
  "single-ally": "味方1人",
  "single-other-ally": "他の味方1人",
  "single-any": "任意の対象1体",
  "single-dead-ally": "死亡した味方1人",
  "allied-spirit": "味方のスピリット1体",
  "enemy-spirit": "敵のスピリット1体",
  "enemy-minion": "敵のミニオン1体",
  "own-minion": "自分のミニオン1体",
  "allied-minion": "味方のミニオン1体",
  "allied-summoned-creature": "味方の召喚クリーチャー1体",
  "single-ally-not-spirit": "スピリット以外の味方1人",
  companion: "自分のペット",
  "living-companion": "生きている自分のペット",
};

const AREA_WHO: Words["areaWho"] = { enemies: "敵", allies: "味方", all: "全員" };

const SPLASH_SIDE: Words["splashSide"] = {
  foes: "敵",
  "foe-creatures": "敵のクリーチャー",
  "foe-minions": "敵のミニオン",
  allies: "味方",
  "non-spirit-allies": "スピリット以外の味方",
  party: "パーティーメンバー",
  "own-spirits": "自分のスピリット",
  "own-minions": "自分の他のミニオン",
  "allied-minions": "味方のミニオン",
};

const AURA_WHO: Words["auraWho"] = {
  all: "スピリット以外のクリーチャー",
  allies: "スピリット以外の味方",
  foes: "スピリット以外の敵",
};

const TARGETS_WORDS: Words["targetsWords"] = {
  ally: "味方",
  "other-ally": "他の味方",
  foe: "敵",
};

const NEXT_SKILL = "次にスキルを使ったとき";
const YOUR_NEXT_SKILL = "あなたが次にスキルを使ったとき";
const DROPPED = "ドロップ効果";

const BLOCKED_ATTACKS: Words["blockedAttacks"] = {
  all: "攻撃",
  melee: "近接攻撃",
  projectile: "飛び道具の攻撃",
};

/** Strip a condition's "場合" ending: "対象がダウンしている場合" to "対象がダウンしている". */
function clauseOf(text: string): string {
  return text.replace(/(の)?場合$/, (_, no: string | undefined) => (no === undefined ? "" : "の"));
}

/** A condition without its "場合" or "の場合", to join another: "未満、または". */
function clauseBare(text: string): string {
  return text.replace(/の?場合$/, "");
}

/** A condition said the other way round. */
function negatedText(text: string): string {
  const rules: readonly (readonly [RegExp, string])[] = [
    [/中でない場合$/, "中の場合"],
    [/中の場合$/, "中でない場合"],
    [/いない場合$/, "いる場合"],
    [/いる場合$/, "いない場合"],
    [/でない場合$/, "である場合"],
    [/である場合$/, "でない場合"],
    [/がない場合$/, "がある場合"],
    [/がある場合$/, "がない場合"],
    [/未満の場合$/, "以上の場合"],
    [/以上の場合$/, "未満の場合"],
    [/しない場合$/, "する場合"],
    [/する場合$/, "しない場合"],
    [/持っていない場合$/, "持っている場合"],
    [/持っている場合$/, "持っていない場合"],
    [/かかっていない場合$/, "かかっている場合"],
    [/かかっている場合$/, "かかっていない場合"],
    [/多い場合$/, "多くない場合"],
    [/少ない場合$/, "少なくない場合"],
    [/超えている場合$/, "超えていない場合"],
  ];
  for (const [pattern, replacement] of rules) {
    if (pattern.test(text)) {
      return text.replace(pattern, replacement);
    }
  }
  return `${clauseOf(text)}、ではない場合`;
}

/** A condition whose subject is you, not the target. */
function yourCondition(text: string): string {
  return text.replace(/^対象/, "あなた");
}

/** A condition on the bearer, said "それ". */
function ifItWording(text: string): string {
  return text.replace(/^対象/, "それ");
}

/** A condition as a clause before the noun it narrows: "攻撃している". */
function onlyIfWording(text: string): string {
  return clauseOf(text).replace(/(^|、または|、かつ)対象(が|に|は|の)/g, "$1");
}

const NEXT_KIND: Words["nextSkillKind"] = {
  "attack-skill": ["攻撃スキル", "攻撃スキル"],
  spell: ["スペル", "スペル"],
  hex: ["呪い", "呪い"],
  signet: ["シグネット", "シグネット"],
  "signet-at-foe": ["敵を対象にするシグネット", "敵を対象にするシグネット"],
  "shout-or-chant": ["シャウトかチャント", "シャウトかチャント"],
  any: ["スキル", "スキル"],
};

/** A count word for "lose N of": "1つ", "すべて". */
function countOf(count: string | number): string {
  const said = String(count);
  return said === "all" || said.includes("すべて")
    ? "すべて"
    : /つ[^\p{L}]*$/u.test(said)
      ? said
      : `${said}つ`;
}

/** Strip a leading subject the caller already said. */
function noSubject(text: string): string {
  return text.replace(/^(対象の敵は|対象は|あなたは)/, "");
}

/** Words joined by `listSpace`, without a doubled "の". */
function joined(words: string): string {
  return ids(words).replaceAll("のの", "の");
}

/** "N1体につき": one of what a count counts, with its counter. */
function perOne(countEach: string): string {
  const said = ids(countEach);
  if (/1(ポイント|秒|つ|体|人)/.test(said)) {
    return `${said}につき`;
  }
  if (/(味方|メンバー)$/.test(said)) {
    return `${said}1人につき`;
  }
  if (/(敵|スピリット|ミニオン|クリーチャー|ペット)$/.test(said)) {
    return `${said}1体につき`;
  }
  return `${said}1つにつき`;
}

/** A per phrase and its trailing "（最大N）", apart. */
function splitMax(text: string): [string, string] {
  const match = /^(.*?)(（最大[^（）]*）)$/su.exec(text);
  return match === null ? [text, ""] : [match[1] ?? "", match[2] ?? ""];
}

const PER_UNITS = ["秒速くなる", "ストライク", "ダメージ", "エナジー", "ヘルス", "秒"] as const;

/** A count's amount said with its `per` (`withPerText`), in Japanese order. */
function zeroAloneEach(p: {
  readonly zero: boolean;
  readonly alone: string;
  readonly each: string;
  readonly text: string;
}): string {
  const space = p.each.indexOf(" ");
  const head = space < 0 ? p.each : p.each.slice(0, space);
  const [per, max] = splitMax(space < 0 ? "" : p.each.slice(space + 1));
  const unit = PER_UNITS.find((each) => head.endsWith(each)) ?? "";
  const amount = head.slice(0, head.length - unit.length);
  if (!p.zero) {
    return unit === "ダメージ"
      ? `${p.text}、さらに${per}+${head}${max}`
      : `${p.text}、さらに${per}+${amount}${unit === "秒速くなる" ? "秒" : unit === "ヘルス" || unit === "エナジー" ? "" : unit}${max}`;
  }
  switch (unit) {
    case "ダメージ":
      return `${per}${head}を与える${max}`;
    case "ヘルス":
      return p.alone === "回復"
        ? `${per}ヘルスを${amount}回復する${max}`
        : p.alone === "対象の敵は"
          ? `対象の敵は${per}ヘルスを${amount}失う${max}`
          : `${p.alone.replace(/が得る$/, "は")}${per}ヘルスを${amount}得る${max}`;
    case "エナジー":
      return p.alone.endsWith("は")
        ? `${p.alone}${per}エナジーを${amount}失う${max}`
        : `${p.alone === "得る" ? "" : p.alone.replace(/が得る$/, "は")}${per}エナジーを${amount}得る${max}`;
    case "ストライク":
      return `${p.alone}${per}${amount}ストライク${max}`;
    case "秒速くなる":
      return `${per}${p.alone}${amount}秒速くなる${max}`;
    default:
      return `${per}${head}${max}`;
  }
}

/** `who` without the topic "は" `upTo` ends it with. */
function unTopic(who: string): string {
  return who.replace(/は$/, "");
}

/** Who a splash reaches round you: "あなたに隣接する敵", "あなたの近くの敵". */
function aroundYou(reached: string, who = "あなた"): string {
  const [, dead = "", area = "", rest = ""] =
    /^(死亡した)?(隣接する|近くの|周囲の|声の届く範囲の)?(.*)$/su.exec(reached) ?? [];
  const where = area === "隣接する" ? "に隣接する" : area === "" ? "の周囲の" : `の${area}`;
  return `${who}${where}${dead}${rest}`;
}

/** The counter for `who`: people "人", anything else "体". */
function counted(count: string, who: string): string {
  return `${count}${/(味方|メンバー)$/.test(who) ? "人" : "体"}`;
}

export default {
  capitalize: same,
  lowerAll: same,
  spaced,
  typeName,
  typeFirstWord,
  blockAnswerWording: (text) => text.replace(/^次に(.+?)をブロックしたとき/, "それが$1の場合"),
  loseWording: (text, fromSource, bearerIsFoe) =>
    text
      .replace(/^対象の敵は/, fromSource ? "あなたは" : bearerIsFoe ? "それは" : "")
      .replace(/対象の持つエナジー/, "あなたの持つエナジー"),
  bearerWording: (text, bearerIsCaster) =>
    text
      .replace(/^対象は/, bearerIsCaster ? "あなたは" : "それは")
      .replace(/^対象の/, bearerIsCaster ? "あなたの" : "それの"),
  ifItWording,
  gainWording: (text) => text.replace(/^回復量/, ""),
  loseTargetWording: (text) => noSubject(text),
  stealsWording: (text) => text,
  returnedWording: (text) => text.replace(/^対象を蘇生させる/, "蘇生する"),
  yourMinionsWording: (text) => text.replace(/^自分の他のミニオン/, "自分のミニオン"),
  onlyIfWording,
  splashOnlyClause: (condition) => condition,
  eachOfWording: (reached, condition) =>
    condition === "" ? unTopic(reached) : `${unTopic(reached)}のうち${condition}者それぞれ`,
  requiresWording: (text) => `${text}のみ`,
  requirementWording: (text) => (text.endsWith("場合") ? `${text}のみ` : text),
  requirementLine: (text) => text.replace(/[。.]$/, ""),
  anyOfWording: (texts) =>
    texts.length === 0
      ? "決してない"
      : texts.slice(0, -1).map(clauseBare).concat(texts.slice(-1)).join("、または"),
  allOfWording: (texts) =>
    texts.length === 0
      ? "常に"
      : texts.slice(0, -1).map(clauseBare).concat(texts.slice(-1)).join("、かつ"),
  seconds,
  blockedAttacks: BLOCKED_ATTACKS,
  blockedAttack: BLOCKED_ATTACKS,
  damageTaken,
  triggerWhen: TRIGGER_WHEN,
  secondPerson,
  arrowsWhen: { "bearer-hits": "命中する", "bearer-fails-to-hit": "外れる" },
  chantOrShoutEnds: "チャントかシャウトの効果が切れるたびに",
  energyEmpty: "エナジーが0になった場合",
  dropped: DROPPED,
  targetsWords: TARGETS_WORDS,
  nextSkill: NEXT_SKILL,
  yourNextSkill: YOUR_NEXT_SKILL,
  creates: "あなたがクリーチャーを作り出すたびに",
  areaAroundCreated: AREA_AROUND_CREATED,
  nextSkillKind: NEXT_KIND,
  lowerFirst: same,
  aCategory,
  negatedText,
  yourCondition,
  typeWord,
  splashSide: SPLASH_SIDE,
  auraWho: AURA_WHO,
  groundAnchorText: { caster: "自分の位置に", corpse: "その位置に", target: "対象の位置に" },
  share,
  categoryNoun,
  weaponText: {
    axe: "斧攻撃",
    sword: "剣攻撃",
    hammer: "ハンマー攻撃",
    daggers: "ダガー攻撃",
    scythe: "サイズ攻撃",
    spear: "槍攻撃",
    bow: "弓攻撃",
    melee: "近接攻撃",
  },
  chainRoleText: { lead: "リード攻撃。", "off-hand": "オフハンド攻撃。", dual: "デュアル攻撃。" },
  followsText: {
    lead: "リード攻撃の後にのみ使える。",
    "off-hand": "オフハンド攻撃の後にのみ使える。",
    dual: "デュアル攻撃の後にのみ使える。",
  },
  neededWeapon: NEEDED_WEAPON,
  weaponWord: WEAPON_WORD,
  typeText: TYPE_TEXT,
  areaText: AREA_TEXT,
  areaAroundTarget: AREA_AROUND_TARGET,
  targetText: TARGET_TEXT,
  areaWho: AREA_WHO,
  s: () => "秒",
  onTarget: () => "対象にかかっている",
  composedLastsAtBase: (p) => (p.lasts === p.at ? p.base : `${seconds(p.lasts)}（${p.base}）`),
  attributes: (p) => `${p.name}の属性`,
  attributes2: () => "属性",
  attributePrimaryS: (p) => `${p.scope === "primary" ? "メイン" : ids(p.scope)}属性`,
  setTo: (p) => `${ids(p.scope)}が${p.rank}に固定`,
  allAttributes: () => "すべての属性",
  toAllAllAttributes: (p) => `${p.value}${p.amount}`,
  renewedWheneverAChantOrShoutEnds: (p) =>
    `${p.selfOnly ? "あなた" : "それ"}にかかったチャントかシャウトが終わるたびに更新`,
  renewedWheneverYouCastItCastsA: (p) =>
    `${p.selfOnly ? "あなた" : "それ"}がスペルを詠唱するたびに更新`,
  reappliedWheneverYouCastItCastsA: (p) =>
    `${p.selfOnly ? "あなた" : "それ"}が敵にスペルを詠唱するたびに再びかかる`,
  renewedWheneverYouTakeItTakesElemental: (p) =>
    `${p.selfOnly ? "あなた" : "それ"}が元素ダメージを受けるたびに更新`,
  renewedWheneverAnEnchantmentOnYouIt: (p) =>
    `${p.selfOnly ? "あなた" : "それ"}にかかったエンチャントが終わるたびに更新`,
  gainAdrenalineFasterSlower: (p) =>
    `アドレナリンの獲得が${p.shown}${p.faster > 0 ? "速くなる" : "遅くなる"}`,
  onTheBearerExpireFaster: (p) => `受け手にかかった${ids(p.what)}の効果時間が${p.stat}早く切れる`,
  enchantmentsAndStances: () => "エンチャントとスタンス",
  enchantments: () => "エンチャント",
  stances: () => "スタンス",
  yourAttacksAgainstItHaveCriticalChance: (p) =>
    `それに対するあなたの攻撃のクリティカル率${p.criticalChanceBonus}%`,
  armorAgainstYourAttacksWhileItHas: (p) =>
    `${p.onlyWhileNoOtherHex ? "他に呪いがない間、" : ""}あなたの攻撃に対して防御力${p.armorModifier}`,
  youTheBearer: (p) => (p.selfOnly ? "あなた" : "受け手"),
  endsIfYouEndsIfTheBearer: (p) =>
    p.selfOnly ? `あなたが${secondPerson(p.phrase)}と終了` : `受け手が${p.phrase}と終了`,
  healthDegeneration: (p) => `ヘルス減少−${p.healthPips}`,
  healthRegeneration: (p) => `ヘルス再生+${p.healthPips}`,
  healthRegenerationForEachEnchantmentOnYou: (p) =>
    `自分にかかったエンチャント1つにつきヘルス再生+${p.pips}（最大${p.max}）`,
  energyDegeneration: (p) => `エナジー減少−${p.energyPips}`,
  energyRegeneration: (p) => `エナジー再生+${p.energyPips}`,
  healthLostPerSkill: (p) => `スキルを使うたびにヘルス−${p.amount}`,
  healthRegenerationForEachConditionOnYou: (p) =>
    `自分にかかった状態異常1つにつきヘルス再生${p.healthPipsPerCondition}`,
  health: () => "ヘルス",
  hex: () => "呪い",
  energy: () => "エナジー",
  condition: () => "状態異常",
  regenerationForEachOnYou: (p) => `自分にかかった${ids(p.each)}1つにつき${p.what}再生${p.pips}`,
  armorWhileWielding: (p) => `${wielding(p.weapon)}防御力${p.sign}${p.armorModifier}`,
  armorWhileNotMoving: (p) => `移動していない間、防御力${p.armorWhileStill}`,
  healthPerSecondWhileMoving: (p) => `移動中、毎秒ヘルス${p.healthPerSecondWhileMoving}`,
  healthPerSecond: (p) => `毎秒ヘルス+${p.healthPerSecond}`,
  healthPerSecondMoreInEarshotOf: (p) =>
    `スピリットの声の届く範囲では毎秒ヘルスがさらに+${p.healthPerSecondNearSpirit}`,
  spellsCastInEarshotOfASpirit: (p) =>
    `スピリットの声の届く範囲で詠唱したスペルのリチャージが${p.faster}%速くなる`,
  chanceToDoubleStrikeWhileWielding: (p) => `${wielding(p.weapon)}2回攻撃の確率+${p.chance}%`,
  armorNotBelow: (p) => `防御力−${p.amount}（${p.floor}未満にはならない）`,
  movesAtSpeed: (p) => `移動速度${p.speed}%`,
  movesAtSpeedWhileEnchanted: (p) => `エンチャントを受けている間、移動速度${p.speed}%`,
  speedBoostsHaveNoEffect: () => "移動速度上昇が効かない",
  cannotGainAdrenaline: () => "アドレナリンを獲得できない",
  whenThisEndsYouReturnToWhere: () => "これが終わると、詠唱した場所に戻る",
  whenThisEndsYouShadowStepTo: (p) =>
    `これが終わると、詠唱した対象の味方へシャドウステップし、すべてのスキルが${sec(p.seconds)}間使用不能になる`,
  ofAttacksMiss: (p) => `攻撃の${p.attackMissChance}%が外れる`,
  maximumHealthAtMost: (p) => `最大ヘルス−${p.fraction}%（最大${p.cap}）`,
  maximumHealth: (p) => `最大ヘルス+${p.maxHealthBonus}`,
  maximumHealthPerEnchantment: (p) =>
    `エンチャント1つにつき最大ヘルス+${p.maxHealthBonusPerEnchantment}`,
  maximumEnergy: (p) => `最大エナジー+${p.maxEnergyBonus}`,
  maximumHealthPerPointOfMaximumEnergy: (p) => `最大エナジー1につき最大ヘルス+${p.per}`,
  yourMinionsDealDamage: (p) => `自分のミニオンの与えるダメージ${p.minionDamageBonus}`,
  loseMaximumHealthEachTimeAMinion: (p) =>
    `自分のミニオンが攻撃を当てるたびに最大ヘルスの${p.minionHitHealthLossPercent}%を失う`,
  conditionsYouWouldReceiveGoToYour: () =>
    "自分が受けるはずの状態異常は、代わりに最も近い自分のミニオンにかかる",
  healing: (p) => `回復量${p.more ? "+" : "−"}${p.change}`,
  weaponDamage: (p) => `武器ダメージ${p.change}%`,
  dealsDamage: (p) => `与えるダメージ${p.more ? "+" : "−"}${p.change}`,
  noDeathPenalty: () => "デスペナルティなし",
  whenTheBearerDiesSoDoesIts: () => "受け手が死ぬと、その術者も死ぬ",
  alliesYouResurrectReturnWithHealthAnd: (p) =>
    `自分が蘇生させた味方はヘルス+${p.health}、エナジー+${p.energy}で復活する`,
  youDieTheBearerDiesWhenIt: (p) => `これが終わると${p.selfOnly ? "あなた" : "受け手"}は死ぬ`,
  leavesAnExploitedCorpse: () => "利用済みの死体を残す",
  takeFromPhysicalDamage: (p) => `物理ダメージから受けるダメージ${p.sign}${p.amount}`,
  elementalDamageTakenIsDamage: (p) =>
    `受ける元素ダメージは${damageName(p.elementalDamageTakenAs)}ダメージになる`,
  physicalDamageTakenIsDamage: (p) =>
    `受ける物理ダメージは${damageName(p.physicalDamageTakenAs)}ダメージになる`,
  physicalDamageDealtIsDamage: (p) =>
    `与える物理ダメージは${damageName(p.physicalDamageDealtAs)}ダメージになる`,
  elementalDamageDealtIsDamage: (p) =>
    `与える元素ダメージは${damageName(p.elementalDamageDealtAs)}ダメージになる`,
  takeFromSpiritsAttacks: (p) => `スピリットの攻撃から受けるダメージ${p.damageFromSpiritAttacks}`,
  attacksAttacksDealDamage: (p) =>
    `${p.weapon === undefined ? "" : WEAPON_WORD[p.weapon]}攻撃は${damageName(p.attackDamageType)}ダメージを与える`,
  attacksHaveArmorPenetration: (p) => `攻撃の防御力貫通${p.attackArmorPenetration}%`,
  attacksAttacksDealLessMoreDamage: (p) =>
    `${p.weapon === undefined ? "" : WEAPON_WORD[p.weapon]}攻撃のダメージ${p.delta < 0 ? "−" : "+"}${p.amount.replace(/^[+−-]/, "")}`,
  and: () => "、",
  immuneToAnd: (p) => `${p.names}に耐性`,
  setOnFire: () => "炎上",
  or: () => "か",
  cannotBeOr: (p) => `${p.names}にならない`,
  attacksFromAttacks: (p) =>
    `${p.adrenalineGainFasterFrom === "attacks" ? "攻撃による" : ""}${p.adrenalineGain}`,
  yourEliteEliteSkillSUse: (p) =>
    `自分の${p.skillType === "elite" ? "エリートスキル" : spaced(p.skillType)}は${p.name}を使う`,
  uses: (p) => spaced(p.skillType),
  sUse: (p) => `${p.uses}回の${spaced(p.skillType)}`,
  yourNext: (p) => `自分の次の${p.next}は${ids(p.name)}を使う`,
  spellsTakeAsLongToCast: (p) => `スペルの詠唱時間が${p.castTimeMultiplier}倍になる`,
  skillsButAttacksTakeAsLongTo: (p) =>
    `攻撃以外のスキルの発動時間が${p.skillActivationMultiplier}倍になる`,
  spellsAreInterruptedByAttacks: () => "攻撃を受けるとスペルが中断される",
  slowerFaster: (p) => (p.attackDurationMultiplier > 1 ? "遅くなる" : "速くなる"),
  attacksWhileWielding: (p) => `${wielding(p.weapon)}攻撃速度が${p.change}%${p.way}`,
  conditionsYouApplyLastLongerWhileWielding: (p) =>
    `${wielding(p.weapon)}与える状態異常の効果時間が${p.longer}%長くなる`,
  enchantmentsYouMaintainCostTheUpkeep: (p) =>
    `維持しているエンチャントの維持コストが${p.upkeepMultiplier}倍になる`,
  spellsThatCauseOvercastCauseMoreAs: (p) =>
    `オーバーキャストを起こすスペルは、詠唱完了時にオーバーキャストが${p.overcastSurcharge}増える`,
  arrowsMoveAsFast: (p) => `矢の速度が${p.projectileSpeedMultiplier}倍になる`,
  cannotCastSpells: () => "スペルを詠唱できない",
  cannotAttack: () => "攻撃できない",
  cannotUseResurrectionSkills: () => "蘇生スキルを使えない",
  cannotBeTheTargetOfEnemySpells: (p) =>
    p.whileCasting ? "スペルの詠唱中は敵のスペルの対象にならない" : "敵のスペルの対象にならない",
  cannotBeTheTargetOfSpells: () => "スペルの対象にならない",
  hostileSpellsTargetingYouFail: () => "自分を対象にした敵のスペルは失敗する",
  attacksAgainstYouMiss: () => "自分への攻撃は外れる",
  strippedOfAllEnchantmentsAndCannotBe: () =>
    "すべてのエンチャントが除去され、エンチャントを受けられない",
  cannotBeTheTargetOfEnchantments: () => "エンチャントの対象にならない",
  cannotUseShoutsOrChants: () => "シャウトとチャントを使えない",
  cannotUseSignets: () => "シグネットを使えない",
  cannotBlockItsCasterSAttacks: () => "術者の攻撃をブロックできない",
  cannotBeBlockedByBlindedFoes: () => "盲目の敵にブロックされない",
  cannotBlock: () => "ブロックできない",
  renewedForSecondsIfMovingAsIt: (p) =>
    `終了する時に移動中なら${sec(p.renewsWhileMoving)}更新される`,
  cannotBeKnockedDown: () => "ダウンしない",
  cannotBeKnockedDownByAFoe: () => "敵にダウンさせられない",
  endsIfItPreventsAKnockdown: () => "ダウンを防ぐと終了",
  youDoNotSufferExtraDamageFrom: () => "クリティカル攻撃による追加ダメージを受けない",
  cannotLandCriticalHits: () => "クリティカルヒットを出せない",
  immuneToCriticalHits: () => "クリティカルヒットを受けない",
  spellsHaveDoubleTheDivineFavorBonus: (p) => `${p.attribute}のスペルは神の恩寵のボーナスが2倍`,
  attackSkillAttackSkills: (p) =>
    p.attackSkillsOnly === true ? "攻撃スキル" : BLOCKED_ATTACKS[p.against],
  whileBelowHealth: (p) => `ヘルスが${p.blockBelowHealth}%未満の間、`,
  whileUnderOr: (p) => `${ids(p.value)}を受けている間、`,
  fromFoesUnderOr: (p) => `${ids(p.value)}を受けている敵の`,
  whileAttacking: (p) => (p.blockWhileAttacking ? "攻撃中、" : ""),
  blocksTheNextChanceToBlock: (p) =>
    p.once
      ? `${p.below}${p.under}${p.attacking}次の${p.attacker}${p.what}をブロックする`
      : `${p.below}${p.under}${p.attacking}${p.attacker}${p.what}を${p.chance}%の確率でブロックする`,
  within: (p) => within(p.radius, p.radius2),
  alliesTo: (p) => `${aroundYou(`${p.around}味方`, p.bearer)}：${p.status}`,
  whileWielding: (p) => `${NEEDED_WEAPON[p.weapon]}を装備している間`,
  whileHoldingAWeaponOtherThan: (p) => `${NEEDED_WEAPON[p.not]}以外の武器を持っている間`,
  againstFoesThatAreNotMoving: (p) =>
    p.criticalChanceBonusVersus === undefined ? "" : "移動していない敵に対して",
  criticalChance: (p) =>
    `${p.holding === "" ? "" : `${p.holding}、`}${p.versus}クリティカル率${p.chance}%`,
  gainEnergyPerCriticalHit: (p) =>
    `クリティカルヒット1回につきエナジー${p.energyPerCritical}を得る`,
  wheneverYouSuccessfullyLandACriticalHit: (p) =>
    `クリティカルヒットを出すたびにヘルス${p.healthPerCritical}を得る`,
  refreshesEveryTimeYouLandACritical: () => "クリティカルヒットを出すたびに更新",
  theNextTimeYouLandACritical: (p) =>
    p.endsWhenFired ? "次にクリティカルヒットを出したとき" : "クリティカルヒットを出すたびに",
  with: (p) => (p.weapon === undefined ? p.critical : `${NEEDED_WEAPON[p.weapon]}で${p.critical}`),
  removeStatusFromYourTarget: (p) =>
    p.kind === "remove-status" ? `${p.when}：対象から${p.text}` : `${p.when}：${p.text}`,
  ifOneIsRemovedYouLoseEnergy: (p) =>
    `1つ除去されるとエナジーを${p.energyIfRemoved}失い、失えなければ終了`,
  endsAfterIncomingAttackS: (p) => `攻撃を${p.endsAfterAttacks}回受けると終了`,
  endsAfterYourNextAttackSHit: (p) =>
    `次の${p.endsAfterAttackCount}回の攻撃の後に終了（命中、ミス、ブロックを問わない）`,
  noEffectWhileUnderOr: (p) => `${ids(p.suppressedWhileUnder)}を受けている間は効果なし`,
  yourNextAttackSCannotBeBlocked: (p) => `次の${p.unblockableAttacks}回の攻撃はブロックされない`,
  attacksCannotBeBlocked: (p) =>
    `${p.weapon === undefined ? "" : WEAPON_WORD[p.weapon]}攻撃はブロックされない`,
  whileYouWieldAnAWeapon: (p) => `${damageName(p.weaponDamage)}武器を装備している間、${p.hit}`,
  forEachEnchantmentRemovedSCasterLoses: (p) =>
    `${p.name}のエンチャントが1つ除去されるたびに、${p.name2}の術者は最大ヘルスの${p.percentOfMax}%を失う`,
  with2: (p) => (p.weapon === undefined ? "" : `${NEEDED_WEAPON[p.weapon]}で`),
  endsAfterHitS: (p) => `${p.how}${p.count}回命中すると終了`,
  spellSpells: (p) => (p.one ? "スペル" : `${p.count}回のスペル`),
  yourNextCostsCostLessEnergy: (p) => `次の${p.next}のエナジーコストが${p.costReduction}減る`,
  yourNextRechargesRechargeFaster: (p) => `次の${p.next}のリチャージが${p.rechargeFaster}%速くなる`,
  forYourNext: (p) => `次の${p.next}に`,
  theirProjectilesMoveAsFast: (p) => `その飛び道具の速度が${p.projectileSpeedMultiplier}倍になる`,
  noOvercast: () => "オーバーキャストなし",
  spreadsToAdjacentCombatants: () => "隣接する戦闘者にうつる",
  nextAttackSkillDamage: (p) => `次の攻撃スキル：${p.condition}：ダメージ+${p.more}`,
  attacks: () => "攻撃する",
  makesAMeleeAttack: () => "近接攻撃をする",
  moves: () => "移動する",
  takesDamage: (p) => `受けるダメージが${p.damageTakenMultiplier}になる`,
  takesDamageFromTheNextAttack: (p) =>
    `次の攻撃から受けるダメージが${damageTaken(p.attackDamageTakenMultiplier)}になる`,
  damageTaken2: (p) => `受けるダメージ−${p.damageReduction}`,
  damageTakenPerRankOfAtMost: (p) =>
    `受けるダメージ−${p.now}（${p.attribute}のランク1につき${p.perRank}、最大${p.max}）`,
  damageTakenMoreEachHit: (p) => `受けるダメージ−${p.step}、攻撃を受けるたびにさらに${p.step}`,
  theNextHitDealsLessDamage: (p) => `次の攻撃のダメージが${p.nextDamageReduction}減る`,
  damageTakenWhileCastingS: (p) => `${spaced(p.skillType)}の詠唱中、受けるダメージ−${p.amount}`,
  lessDamage: (p) =>
    `受ける${p.type === "typeless" ? "" : damageName(p.type)}ダメージが${p.value}%減る`,
  lessDamageFromFoesWithAHex: (p) =>
    `${p.name}の呪いを受けている敵からのダメージが${p.fraction}%減る`,
  lessDamageFromFoesSufferingFrom: (p) =>
    `${p.name}を受けている敵からのダメージが${p.fraction}%減る`,
  damageTakenFromFoesWithLessHealth: (p) =>
    `自分よりヘルスが少ない敵から受けるダメージ−${p.damageReductionFromWeakerFoe}`,
  damageTakenFromFoesWithACondition: (p) =>
    `状態異常を受けている敵から受けるダメージ−${p.damageReductionFromConditionedFoe}`,
  lessDamageFromSpells: (p) => `スペルから受けるダメージが${p.less}%減る`,
  damageOverInASecondIsHealed: (p) => `1秒間に${p.cap}を超えるダメージは回復する`,
  physicalItsPhysicalDamageTheDamageIt: (p) =>
    p.from === "physical" ? "それが受ける物理ダメージ" : "それが攻撃から受けるダメージ",
  whichTakesLessOfIt: (p) => `（術者が受ける分は${p.reduction}減る）`,
  goesToItsCaster: (p) => `${p.hits}の${shareOf(p.fraction)}は代わりに術者が受ける${p.less}`,
  theDamageYouTakeGoesToYour: (p) =>
    `受けるダメージの${shareOf(p.redirectsDamageToMinion)}は最も近い自分のミニオンが受ける`,
  damageFromASingleHitIsCapped: (p) =>
    `1回の攻撃によるダメージは最大ヘルスの${p.maxDamageFractionPerHit}%までに抑えられる`,
  eachHitItCapsCostsTheCaster: (p) =>
    `ダメージを抑えるたびに術者はエナジーを${p.casterEnergyPerReduction}失い、払えなくなると終了`,
  damageFromASingleAttackIsCapped: (p) =>
    `1回の攻撃によるダメージは最大ヘルスの${p.attackDamageCapFraction}%までに抑えられる`,
  lifeStolen: (p) => `奪われる生命力−${p.lifeStealReduction}`,
  yourHealthSacrificesAreLarger: (p) => `ヘルスの犠牲が${p.sacrificeMultiplier}%大きくなる`,
  knockdownsLastAtLeastS: (p) => `ダウンが最低${sec(p.knockdownMinSeconds)}続く`,
  itsSpiritLosesHealthEachTime: (p) =>
    `そのたびにそのスピリットはヘルスを${p.sourceLosesHealth}失う`,
  reappliedAsItWouldEndWhileYou: (p) =>
    `${p.selfOnly ? "あなた" : "それ"}に他の呪いがあれば、終了する時に再びかかる`,
  chantsAndShoutsLastLongerOnIt: (p) =>
    `それにかかったチャントとシャウトの効果時間が${p.longer}%長くなる`,
  attacksDealLessMoreDamage: (p) =>
    `攻撃のダメージ${p.attackDamageDelta2 < 0 ? "−" : "+"}${p.attackDamageDelta.replace(/^[+−-]/, "")}`,
  movesFaster: (p) => `移動速度が${p.moveSpeedMultiplier}%速くなる`,
  healthRegenerationDegeneration: (p) =>
    `ヘルス${p.healthPips2 > 0 ? "再生" : "減少"}${p.healthPips}`,
  armor: (p) => `防御力${p.armorModifier}`,
  attacksFaster: (p) =>
    /^[-−]/.test(p.value)
      ? `攻撃速度が${p.value.replace(/^[-−]/, "")}%遅くなる`
      : `攻撃速度が${p.value}%速くなる`,
  aOr: (p) => ids(p.categories),
  listComma: () => "、",
  whileUnderOr2: (p) => `${ids(p.under)}を受けている間：${p.gains}`,
  once: () => "1回",
  times: (p) => `${p.stat}回`,
  endsAfterItTakesEffect: (p) => `${p.times}効果を発揮すると終了`,
  theNextHexFailsAndItsCaster: (p) => `次の呪いは失敗し、その術者は${p.damage}ダメージを受ける`,
  theNextSpellItCastsAtFoe: (p) =>
    `それが次に${p.on === "foe-targeted" ? "敵" : "味方"}に詠唱するスペルは失敗する：${p.what}`,
  theNextTouchSkillsUsedAgainstYou: (p) =>
    `自分に使われる次の${p.failsFoeTouchSkills}回のタッチスキルは失敗する`,
  foesWithinFoes: (p) => (p.area === undefined ? `${p.radius}以内の敵` : `${p.area}敵`),
  moreEachSecond: (p) => `、毎秒${p.growth}ずつ増える`,
  eachSecondItAndTakeDamage: (p) =>
    `毎秒、${p.hitsBearer ? "それと" : ""}${p.foes}は${p.damage}${kindWord(p.kind)}ダメージを受ける${p.more}`,
  second: () => "1秒",
  seconds2: (p) => `${p.every}秒`,
  everySecondSeconds: (p) => `${p.value}ごと：${p.what}`,
  itsSpiritLosesHealthForEachOne: (p) =>
    `ダメージを与えた相手1人につき、そのスピリットはヘルスを${p.amount}失う`,
  itsSpiritLosesHealthForEachOne2: (p) =>
    `回復させた相手1人につき、そのスピリットはヘルスを${p.amount}失う`,
  everyAttack: () => "すべての攻撃",
  theNextAttack: () => "次の攻撃",
  theNextAttacks: (p) => `次の${p.times}回の攻撃`,
  typelessAsDamage: (p) => (p.type === "typeless" ? "" : `${damageName(p.type)}ダメージとして`),
  ofTheDamageOfThatHitIt: (p) =>
    `それに命中した${p.attacks}のダメージの${p.share}%が${p.kind}攻撃者に跳ね返る（最大${p.max}）`,
  eachAttackItLandsHasAChance: (p) =>
    `それが命中させる攻撃は、${p.chance}%の確率でそのダメージを代わりにそれ自身に与える（最大${p.max}）`,
  theNextDamageOrLifeStealHeals: (p) =>
    `次のダメージか生命力吸収は、代わりにその分回復する（最大${p.reversesNextDamage}）`,
  theNextDamageIsNegatedAndIts: (p) =>
    `次のダメージは無効化され、代わりにその発生源が同じだけダメージを受ける（最大${p.cap}）`,
  meleeAttacksNeitherHitNorFailTo: (p) =>
    `近接攻撃は命中も失敗もせず、代わりにそれぞれ${p.damage}ダメージを与える`,
  allDamageHealsForThatMuchInstead: (p) =>
    `すべてのダメージは代わりにその分回復する（1回につき最大${p.cap}）`,
  theNextDamageOrLifeStealThat: (p) =>
    `${p.selfOnly ? "あなた" : "それ"}を死なせるはずの次のダメージか生命力吸収は無効化される`,
  whenOneAllySIsSpentIt: () => "1人の味方の効果が使い切られると、他の全員の効果も終了する",
  gainMoreStrikeStrikesOfAdrenalinePer: (p) =>
    `命中1回につきアドレナリンをさらに${p.extraStrikesPerHit}ストライク得る`,
  skillsRechargeFaster: (p) => `スキルのリチャージが${p.skillRechargeFaster}%速くなる`,
  skillsCostMoreLessEnergy: (p) =>
    `スキルのエナジーコストが${p.change}%${p.change2 > 0 ? "増える" : "減る"}`,
  spellsAndBindingRitualsRechargeFaster: (p) =>
    `スペルと束縛の儀式のリチャージが${p.faster}%速くなる`,
  spellsRechargeFaster: (p) => `スペルのリチャージが${p.spellRechargeFaster}%速くなる`,
  bindingRitualsRechargeFaster: (p) => `束縛の儀式のリチャージが${p.faster}%速くなる`,
  enchantmentsRechargeFaster: (p) => `${p.name}のエンチャントのリチャージが${p.faster}%速くなる`,
  hexTheTargetSYour: (p) => (p.category === "hex" ? "対象の" : "自分の"),
  skillsHaveArmorPenetration: (p) => `${p.name}のスキルの防御力貫通${p.pierce}%`,
  yourTheBearerSSkillsCannotBe: (p) => `${p.selfOnly ? "自分" : "受け手"}のスキルは中断されない`,
  theNextTimeYouWouldBeInterrupted: () => "次に中断されるとき、中断されない",
  youCannotBeInterruptedEachTimeYou: (p) =>
    `中断されない。中断されるたびにエナジーを${p.amount}失い、失えなければ終了`,
  youCannotBeInterruptedEachTimeYou2: (p) =>
    `中断されない。中断されるたびに${p.profession}のエンチャントを1つ失い、失えなければ終了`,
  conditionsOnExpireFaster: (p) => `${p.bearer}にかかった状態異常が${p.faster}早く切れる`,
  hexesOnExpireFaster: (p) => `${p.bearer}にかかった呪いが${p.faster}%早く切れる`,
  theNextHexOnLastsLonger: (p) =>
    `${p.bearer}にかかる次の${p.of === "" ? "" : `${ids(p.of)}の`}呪いの効果時間が${p.longer}長くなる`,
  hexesCastOnTakeAsLongTo: (p) => `${p.bearer}への呪いの詠唱時間が${p.times}倍になる`,
  otherAlliesSpellsOnTakeAsLong: (p) =>
    `他の味方が${p.bearer}にかけるスペルの詠唱時間が${p.times}倍になる`,
  yourSpellsOnTakeAsLongTo: (p) =>
    `あなたが${p.bearer}にかけるスペルの詠唱時間が${p.times}倍になる`,
  enchantmentsCastOnCostLessEnergyMinimum: (p) =>
    `${p.bearer}にかけるエンチャントのエナジーコストが${p.less}減る（最低1）`,
  hitsWithAnAttack: () => "攻撃を命中させる",
  failsToHit: () => "攻撃を外す",
  hitsWithAnAttackSkill: () => "攻撃スキルを命中させる",
  skillEffectEndsIfYouUseA: (p) =>
    p.selfOnly || p.category === "skill-effect"
      ? "スキルを使うと終了"
      : "受け手がスキルを使うと終了",
  endsIfYouUseAnAdrenalSkill: () => "アドレナリンスキルを使うと終了",
  endsIfYouUseANonAdrenal: () => "アドレナリンスキル以外のスキルを使うと終了",
  endsIfYouUseANonSkill: (p) => `${spaced(p.kind)}以外のスキルを使うと終了`,
  endsIfYouUseAnAttackSkill: () => "攻撃スキルを使うと終了",
  endsIfYouUseASkillOn: () => "それにスキルを使うと終了",
  endsIfYouUseASkillThat: (p) => `${p.NEXT_SKILL_KIND}以外のスキルを使うと終了`,
  hexHexedEnchanted: (p) => (p.category === "hex" ? "呪いを受ける" : "エンチャントを受ける"),
  becomesOr: (p) => p.gained,
  theBearerIsDestroyedWhenItExpires: () => "時間切れになると受け手は消滅する",
  theMinionsYouItTookBecomeMasterless: (p) =>
    `これが終わると、${p.selfOnly ? "あなた" : "それ"}が奪ったミニオンは主人を失う`,
  whenTheBearerDiesRisesWhereIt: (p) =>
    p.masterless === true
      ? `受け手が死ぬと、倒れた場所から主人のいない${p.stands}が起き上がる`
      : `それが死ぬと、その場所に${p.stands}が立ち上がる`,
  composedKindBoundWhenOn: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.on],
  endsIfItEndsIfYou: (p) =>
    p.onFoe ? `それが${p.when}と終了` : `あなたが${secondPerson(p.when)}と終了`,
  all: (p) =>
    p.once && p.against === "all"
      ? p.text.replace(/^次に(.+?)をブロックしたとき/, "それが$1の場合")
      : p.text,
  whileHoldingAnItem: (p) =>
    p.onlyWhileHoldingItem && !p.holdingSaid ? `アイテムを持っている間、${p.stats}` : p.stats,
  composedIndexText: (p) =>
    ids(p.text).replace(
      /([^、。（：]+?)に ([^ 、。（）]*ダメージ(?:（[^）]*）)?) ([^、。）]+?(?:たびに|と))(?=[、。）]|$)/gu,
      "$3、$1は$2を受ける",
    ),
  listSentence: () => "。",
  physicalAttacks: (p) =>
    `${p.weapon === undefined ? (p.physicalOnly ? "物理" : "") : ids(p.weapon)}攻撃`,
  attackSkillsPhysicalAttacks: (p) =>
    p.attackSkillsOnly ? `${p.weapon === undefined ? "" : ids(p.weapon)}攻撃スキル` : p.value,
  foesYourHitGetFor: (p) =>
    `自分の${p.attacks}が命中した敵は${p.statusName}に${sec(p.durationSeconds)}かかる`,
  foesYourHitTake: (p) => `自分の${p.attacks}が命中した敵は${p.riderDamage}を受ける`,
  foesYourHitLose: (p) =>
    `自分の${p.attacks}が命中した敵は${categoryNoun(p.count2, p.category)}を${countOf(p.count)}失う`,
  andSoDoFoesAdjacentToThem: (p) => `${p.pop}。それに隣接する敵も同様`,
  stealUpToHealth: (p) => `${p.attacks}は最大${p.amount}のヘルスを奪う`,
  yourPetSAttacksHealYouFor: (p) => `ペットの攻撃で自分のヘルスが${p.amount}回復する`,
  yourInterruptFoesTheyHit: (p) => `自分の${p.attacks}は命中した敵を中断する`,
  your: (p) => `自分の${p.attacks}：${p.text}`,
  attackSkillsPhysicalAttacks2: (p) =>
    p.attackSkillsOnly
      ? `${p.weapon === undefined ? "" : ids(p.weapon)}攻撃スキル`
      : `${p.weapon === undefined ? "物理" : ids(p.weapon)}攻撃`,
  foesThatBlockYourGetFor: (p) =>
    `自分の${p.attacks}をブロックした敵は${p.statusName}に${sec(p.durationSeconds)}かかる`,
  foesThatBlockYour: (p) => `自分の${p.attacks}をブロックした敵：${p.text}`,
  damage: (p) => `${p.amount}${typeWord(p.type)}ダメージ`,
  physical: () => "物理",
  elemental: () => "元素",
  armor2: () => "防御力",
  listSpace: () => "",
  listColon: () => "：",
  fullStop: () => "。",
  againstProjectileAttacks: (p) => {
    const [, amount = "", against = ""] = /^(\S+) ?(.*?)の?防御力$/su.exec(p.text) ?? [];
    const armor =
      amount === "" ? p.text : `${against === "" ? "" : `${ids(against)}に対する`}防御力${amount}`;
    return p.projectile ? `飛び道具の攻撃に対する${armor}` : armor;
  },
  thatAllyIsHealedFor: (p) => `その味方のヘルスが${p.amount}回復する`,
  youLoseItsCasterLoses: (p) => (p.bearerIsCaster ? "あなたは" : "その術者は"),
  energy2: (p) => `${p.who}エナジーを${p.amount}失う`,
  orSpell: (p) => `${ids(p.value)}スペル`,
  wheneverYouCastItCastsAnA: (p) =>
    `${p.bearerIsCaster ? "あなた" : "それ"}が味方に${p.spell}を詠唱するたびに、${p.value}`,
  composedKindBoundWhenEvent: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.event],
  youOrItOr: (p) => (p.bearerIsCaster ? `あなたが${p.phrases}` : `それが${p.phrases2}`),
  whenItOrOrAtOnce: (p) =>
    p.length === 0
      ? p.death
      : `それが${p.others}とき、または${p.death.replace(/場合、/, "場合は即座に、")}`,
  whenItOr: (p) => `それが${p.on}と`,
  composedBearerIsCaster: (p) => (p.bearerIsCaster ? YOUR_NEXT_SKILL : NEXT_SKILL),
  theNextTime: (p) => `次に${p.doer}とき`,
  composedEventWhenOf: (p) =>
    (
      ({ "bearer-hits": "命中する", "bearer-fails-to-hit": "外れる" }) as Partial<
        Record<TriggerEvent, string>
      >
    )[p.event] ?? p.whenOf,
  wheneverYourArrowsOr: (p) => `自分の矢が${p.on}たびに`,
  wheneverOnACreatureWithLessHealth: (p) =>
    p.victimHasLessHealth === undefined
      ? whenever(p.doer)
      : `${p.doer.replace(/^(あなたが|それが)/, "$1自分よりヘルスの少ないクリーチャーに")}たびに`,
  and2: () => "、",
  andAnd: (p) => (p.when === undefined ? p.each : `${p.when}：${p.each}`),
  youItAnd: (p) => `${p.when}：${p.bearerIsCaster ? "あなた" : "それ"}と${p.answer}`,
  youAndAllPartyMembersAreHealed: (p) =>
    `${DROPPED}：あなたとパーティーメンバー全員のヘルスが${p.healed}回復する`,
  composedWhat: (p) => `${DROPPED}：${p.what}`,
  meleeHitsWithAMeleeAttackHits: (p) =>
    p.weapon === "melee" ? "近接攻撃を命中させる" : `${NEEDED_WEAPON[p.weapon]}で攻撃を命中させる`,
  meleeIsHitByAFoeS: (p) =>
    p.weapon === "melee"
      ? "敵の近接攻撃を受ける"
      : `敵の${NEEDED_WEAPON[p.weapon]}による攻撃を受ける`,
  with3: (p) => `${NEEDED_WEAPON[p.weapon]}で${TRIGGER_WHEN[p.event]}`,
  youGainEnergy: (p) => `あなたはエナジーを${p.amount}得る`,
  allYourSkillsAreRecharged: () => "あなたのすべてのスキルがリチャージされる",
  yourPartyIsHealedFor: (p) => `パーティーのヘルスが${p.amount}回復する`,
  takeDamage: (p) => `${unTopic(p.upTo)}は${p.amount}${typeWord(p.type)}ダメージを受ける`,
  areHealedFor: (p) => `${unTopic(p.upTo)}のヘルスが${p.amount}回復する`,
  composedUpToText: (p) => `${unTopic(p.upTo)}：${p.text}`,
  ifTargetFoeDiesWhileHexedWith: (p) =>
    p.bearerIsFoe
      ? "対象の敵がこの呪いを受けたまま死んだ場合"
      : "味方がこのエンチャントを受けたまま死んだ場合",
  and3: (p) => `${p.who}、${p.flatMap}`,
  hasASpellInterrupted: () => "スペルを中断される",
  isStruckForDamageWhileUsingA: (p) =>
    `スキルの使用中に${damageName(p.damageType)}ダメージを受ける`,
  takesDamageFromAFoe: (p) => `敵から${damageName(p.damageType)}ダメージを受ける`,
  takesMoreThanDamageFromAFoe: (p) => `敵から${p.minDamage}を超えるダメージを受ける`,
  hasItsHealthDroppedBelowByDamage: (p) => `ダメージでヘルスが${p.healthBelow}%を下回る`,
  isMoreThanFromYou: (p) => `あなたから${p.apartBeyond}より離れている`,
  hitsWithAAttack: (p) => `${ids(p.chainRole)}攻撃を命中させる`,
  isHitByAnAttackAAttack: (p) => `術者の${p.role === undefined ? "" : ids(p.role)}攻撃を受ける`,
  blocksAAttack: (p) => `${ids(p.blocked)}攻撃をブロックする`,
  losesAEnchantment: (p) => `${p.name}のエンチャントを失う`,
  hex2: (p) => `${ids(p.scopeAdjective)}の呪い`,
  appliesAnAToAFoe: (p) => `敵に${ids(p.words)}をかける`,
  spell: (p) => (p.type === undefined ? "スペル" : typeName(p.type)),
  onAllyAnAllyAFoe: (p) => (p.targets === "ally" ? "味方に" : "敵に"),
  castsAnA: (p) => `${p.on}${joined(p.words)}を詠唱する`,
  non: (p) => `${typeFirstWord(p.notType)}以外の`,
  elite: () => "エリート",
  adrenal: () => "アドレナリン",
  skill: () => "スキル",
  isTargetedByYour: (p) => `あなたの${joined(p.words)}の対象になる`,
  on: (p) => (p.targets === undefined ? "" : `${TARGETS_WORDS[p.targets]}に`),
  usesAnA: (p) => `${p.on}${joined(p.words)}を使う`,
  health2: (p) => `ヘルス${p.amount}`,
  energy3: (p) => `エナジー${p.amount}`,
  takeDamage2: (p) => `${p.amount}${typeWord(p.type)}ダメージを受ける`,
  loseAllAllS: (p) => `${ids(p.category)}を${p.value === "all" ? "すべて" : `${p.value}つ`}失う`,
  all2: (p) => `すべての${p.side}`,
  upTo: (p) => `最大${counted(p.maxTargets, p.side)}の${p.side}`,
  withinOfThatCreature: (p) =>
    `（${(AREA_AROUND_CREATED.get(p.radius) ?? `そのクリーチャーから${p.radius2}以内の`).replace(/(の|する)$/, "")}）は`,
  gain: (p) => `${p.answer}を得る`,
  youGain: (p) => `${p.when}：${p.gains ? `あなたは${p.answers}を得る` : p.answers}`,
  onIt: () => "それにかかっている",
  damageOnIt: (p) => `${p.value}${p.amount}${typeWord(p.type)}ダメージ（${p.perCount}）`,
  composedWhenWhat: (p) => `${p.when}：${p.what}`,
  itsAdjacentAllies: () => "それに隣接する味方",
  itsAlliesWithin: (p) => `それの${p.area ?? `${p.radius}以内の`}味方`,
  itsAdjacentAlliesItsAlliesWithin: (p) => (!p.bearerIsFoe ? `${p.only}${p.foesWithin}` : p.value),
  bearerBlocksMeleeMeleeProjectile: (p) => (p.on === "bearer-blocks-melee" ? "近接" : "飛び道具の"),
  whenYouBlockYouAndAlliesAre: (p) =>
    `ブロックすると、あなたと${p.area}味方のヘルスが${p.amount}回復する`,
  eachBlockCostsYouEnergyOrThis: (p) =>
    `ブロックするたびにエナジーを${p.amount}失い、失えなければ終了`,
  youGainEnergyForEachSuccessfulAttack: (p) =>
    `${p.kind}攻撃を1回ブロックするたびにエナジーを${p.amount}得る`,
  wheneverYouBlockAAttackThisWay: (p) =>
    `こうして${p.kind}攻撃をブロックするたびに、攻撃者は${p.amount}${typeWord(p.type)}ダメージを受ける`,
  withinOfYouFoes: (p) => `${AREA_TEXT.get(p.radius) ?? `自分から${p.radius2}以内の`}敵`,
  ifYouBlockAAttackSufferFrom: (p) =>
    `${p.kind}攻撃をブロックすると、${p.foes}は${p.statusName}に${sec(p.resolveMagnitudeAtRanks)}かかる`,
  ifYouBlockAAttack: (p) => `${p.kind}攻撃をブロックすると、${p.foes}：${p.text}`,
  stealsHealthFromThatFoe: (p) => `その敵からヘルスを${p.amount}奪う`,
  loses: (p) => `${categoryNoun(p.count2, p.category)}を${countOf(p.count)}失う`,
  itTakesDamage: (p) => `それは${p.amount}${typeWord(p.type)}ダメージを受ける`,
  takeDamage3: (p) => `${p.splashed}は${p.amount}${typeWord(p.type)}ダメージを受ける`,
  thatAttackIsInterruptedAndAnd: (p) => `${p.when}、その攻撃は中断され、${p.hurt}`,
  itIsInterruptedAndYouLoseEnergy: (p) =>
    `${p.when}、それは中断され、あなたはエナジーを${p.amount}失う。失えなければ終了`,
  ofThatSkillSBaseEnergyCost: (p) => `そのスキルの基本エナジーコストの${p.share}`,
  energy4: (p) => `エナジー${p.amount}`,
  youAreHealedAreHealedIsHealed: (p) =>
    p.bearerIsCaster && p.length === 0 ? "あなたのヘルスが回復する" : "ヘルスが回復する",
  forOfThatSkillSEnergyCost: (p) =>
    `${p.healed.replace(/回復する$/, "")}そのスキルのエナジーコストの${p.share}回復する`,
  forWord: (p) => `${p.healed.replace(/回復する$/, "")}${p.amount}回復する`,
  plus: () => "と",
  youGainGainsPlus: (p) => `${p.bearerIsCaster ? "あなたは" : ""}${p.gains}を得る`,
  theNearestOf: (p) => `${p.splashed}のうち最も近い1体`,
  upTo2: (p) => `最大${counted(p.maxTargets, p.splashed)}の${p.splashed}`,
  itAndLoseEnergy: (p) => `それと${p.others}はエナジーを${p.amount}失う`,
  bearerFoesFoesOtherFoes: (p) => (p.to === "bearer-foes" ? "敵" : "他の敵"),
  inTheAreaSufferItToo: (p) => `周囲の${p.who}もそれを受ける`,
  ifASpellItThatSkill: (p) => (p.spellsOnly ? "スペルなら、それ" : "そのスキル"),
  takesThisSkillSSlotForSeconds: (p) => `${p.which}が${sec(p.seconds)}間このスキルのスロットに入る`,
  youEnterTheSameStance: () => "あなたも同じスタンスに入る",
  youLoseEnergyOrThisEnds: (p) => `あなたはエナジーを${p.amount}失う。失えなければ終了`,
  thatAttackIsInterrupted: (p) => `${p.when}、その攻撃は中断される`,
  takes: (p) => `${p.when}、${p.dealt}を受ける`,
  bearerFatalDamageNegatedAnd: (p) => (p.on === "bearer-fatal-damage-negated" ? "" : `${p.when}、`),
  theFoeWhoDealtItTakesDamage: (p) =>
    `${p.then}それを与えた敵は${p.amount}${typeWord(p.type)}ダメージを受ける`,
  thatAttackerIsHealedFor: (p) => `${p.when}、その攻撃者のヘルスが${p.amount}回復する`,
  bearerGainsEnchantmentEnchantmentHexOrEnchantment: (p) =>
    p.on === "bearer-gains-enchantment" ? "エンチャント" : "呪いかエンチャント",
  theCasterOfThatTakesDamage: (p) =>
    `${p.when}、その${p.gained}の術者は${p.amount}${typeWord(p.type)}ダメージを受ける`,
  theHealerTakesDamage: (p) =>
    `${p.when}、回復させた者は${p.amount}${typeWord(p.type)}ダメージを受ける`,
  ofThatTarget: (p) => `その対象の${unTopic(p.upTo)}は${p.what}${p.paid}`,
  healsItsCasterFor: (p) => `${p.when}、その術者のヘルスが${p.amount}回復する`,
  itsCasterGainsEnergy: (p) => `${p.when}、その術者はエナジーを${p.amount}得る`,
  theNextSkillYouUseItUses: (p) =>
    `${p.bearerIsCaster ? "あなた" : "それ"}が次に使うスキルのリチャージが${sec(p.seconds)}長くなる`,
  itsCasterStealsHealth: (p) => `${p.when}、その術者はヘルスを${p.amount}奪う`,
  theNearestOfTakes: (p) => `最も近い${p.allies}1体に`,
  take: (p) => `${p.allies}に`,
  upToTake: (p) => `最大${counted(p.maxTargets, p.allies)}の${p.allies}に`,
  composedAlliesText: (p) => `${p.allies}：${p.text}`,
  onAFoe: (p) =>
    /^(あなたが|それが)/.test(p.when)
      ? p.when.replace(/^(あなたが|それが)/, "$1敵に")
      : `敵に${p.when}`,
  adjacentToYou: () => "自分に隣接する",
  withinAroundYou: (p) => `自分の${p.area ?? `${p.radius}以内の`}`,
  otherAdjacentToYouWithinAroundYou: (p) =>
    `${p.value}${p.includesCentre === true ? "" : "他の"}${SPLASH_SIDE[p.hits]}`,
  takeDamage4: (p) => `${p.yours}、${p.reached}は${p.amount}${typeWord(p.type)}ダメージを受ける`,
  composedYoursReachedText: (p) => `${p.yours}、${p.reached}：${p.text}`,
  composedBearerIsCasterSaid: (p) =>
    p.bearerIsCaster ? yourCondition(p.said) : ifItWording(p.said),
  composedWhenConditionText: (p) => `${p.when}、${p.condition}：${p.text}`,
  bearer: (p) => (p.target === "bearer" ? p.bearer : p.text),
  nextAttackSkill: (p) => `次の攻撃スキル：${p.statusName}を${sec(p.durationSeconds)}かける`,
  nextAttackSkill2: (p) => `次の攻撃スキル：${p.text}`,
  skillTargetAroundItsTarget: (p) => (p.at === "skill-target" ? "（その対象の周囲）" : ""),
  withYourNext: (p) => {
    const [, count, kind] = /^(\S+) (.+)$/su.exec(p.next) ?? [];
    const next = count === undefined || kind === undefined ? p.next : `${kind}${count}回`;
    return `次の${next}${p.around}で：${p.text}`;
  },
  costsCostEnergy: (p) => `エナジーコストが${p.energyBase}になる`,
  costsCostLessEnergy: (p) => `エナジーコストが${p.energyPercentOff}減る`,
  costsCostLessEnergyMinimum: (p) =>
    `エナジーコストが${p.energyDiscount}減る（最低${p.energyFloor}）`,
  costsCostMoreEnergy: (p) => `エナジーコストが${p.energySurcharge}増える`,
  castsCastInstantly: () => "即座に詠唱される",
  castsCastFaster: (p) => `詠唱が${p.activationMultiplier}速くなる`,
  takesTakeAsLongToCast: (p) => `詠唱時間が${p.activationMultiplier}倍になる`,
  castsCastFaster2: (p) => `詠唱が${p.activationSecondsLess}速くなる`,
  rechargesRechargeFaster: (p) => `リチャージが${p.rechargeFaster}速くなる`,
  rechargesRechargeSlower: (p) => `リチャージが${p.rechargeSlower}遅くなる`,
  lastsLastLongerShorter: (p) =>
    `効果時間が${p.durationMultiplier}${p.durationMultiplier2 > 1 ? "長くなる" : "短くなる"}`,
  healsHealLessMoreNotTheDivine: (p) =>
    `回復量が${p.value}${p.healMultiplier < 1 ? "減る" : "増える"}${p.sparesDivineFavor ? "（神の恩寵のボーナスは除く）" : ""}`,
  isAreNotEasilyInterrupted: () => "中断されにくい",
  overcastYouBy: (p) => `オーバーキャストが${p.overcastPerUse}増える`,
  andAttack: (p) => `${ids(p.chainRoles)}攻撃`,
  attackSkillSkill: (p) =>
    p.weapon !== undefined
      ? `${ids(p.weapon)}攻撃スキル`
      : p.type === undefined
        ? "スキル"
        : spaced(p.type),
  hexHexesS: (p) => spaced(p.kind),
  thatTargetsAFoeThatTargetA: () => "（敵対象）",
  thatTargetsYouThatTargetYou: () => "（自分対象）",
  halfRanged: () => "半射程の",
  notFlashEnchantments: (p) => (p.notFlash ? "（フラッシュエンチャントを除く）" : ""),
  whileHoldingAnItem2: (p) => (p.whileHoldingItem ? "アイテムを持っている間、" : ""),
  nextNext: (p) => (p.one ? `${p.whose}次の` : `${p.whose}次の${p.uses}回の`),
  cannotBeInterrupted: () => "中断されない",
  cannotBeBlocked: () => "ブロックされない",
  costsLessEnergy: (p) => `エナジーコストが${p.energyDiscount}減る`,
  castsInstantly: () => "即座に詠唱される",
  rechargesInstantly: () => "即座にリチャージされる",
  s2: (p) => `${p.value}秒`,
  takesSLongerToRecharge: (p) => `リチャージが${p.extraRechargeSeconds}長くなる`,
  yourNextAnd: (p) => `次の${p.NEXT_SKILL_KIND}は${p.does}`,
  youLoseAllEnergyAsItIs: () => "詠唱時にすべてのエナジーを失う",
  youGainOfItsEnergyCost: (p) => `そのエナジーコストの${p.energyGainOfCost}を得る`,
  itRechargesFaster: (p) => `リチャージが${p.fraction}%速くなる`,
  rechargesInstantly2: (p) => `${p.name}が即座にリチャージされる`,
  forYourNextSkill: () => "次のスキルに",
  ifItIsAAnd: (p) => `それが${spaced(p.kind)}なら、${p.does}`,
  suffer: (p) => `${p.sufferedWhat}にかかる`,
  forWord2: (p) => `${p.statusName}（${sec(p.durationSeconds)}、${p.status}）`,
  a: (p) => `${p.owners}の${spaced(p.category)}`,
  ifItInterruptsASkill: () => "スキルを中断した場合",
  ifThatActionWasASpell: () => "その行動がスペルだった場合",
  ifThatActionWasAnAttack: () => "その行動が攻撃だった場合",
  ifItKillsTheTarget: () => "対象を倒した場合",
  ifItResurrects: () => "蘇生させた場合",
  ifASpiritDiedInThisWay: () => "これによりスピリットが死んだ場合",
  ifWasRemoved: (p) => `${aCategory(p.category)}が除去された場合`,
  ifItRemoves: (p) => `${aCategory(p.category)}を除去した場合`,
  ifTargetIsBelowHealth: (p) => `対象のヘルスが${p.fraction}%未満の場合`,
  ifTargetIsAboveHealth: (p) => `対象のヘルスが${p.fraction}%を超えている場合`,
  ifYouHaveLessThanHealth: (p) => `あなたのヘルスが${p.fraction}%未満の場合`,
  ifYouHaveLessHealthThanYour: () => "あなたのヘルスがペットより少ない場合",
  ifYourPetHasLessHealthThan: () => "ペットのヘルスがあなたより少ない場合",
  ifItFollowsOffHandAnOff: (p) => `${CHAIN[p.role]}攻撃の後に使った場合`,
  ifTargetHas: (p) => `対象に${ids(p.filteredCategory)}がかかっている場合`,
  ifTargetHasOr: (p) => `対象に${ids(p.categories)}がかかっている場合`,
  ifYouHave: (p) => `あなたに${aCategory(p.category)}がかかっている場合`,
  ifYouHaveA: (p) => `あなたに${p.name}の${aCategory(p.category)}がかかっている場合`,
  other: (p) => (p.excluding === undefined ? "" : "他の"),
  ifYouHaveNo: (p) => `あなたに${p.other}${aCategory(p.category)}がかかっていない場合`,
  ifYouHaveNo2: (p) => `あなたに${p.other}${p.name}の${aCategory(p.category)}がかかっていない場合`,
  ifTargetIsCastingASpellOr: (p) =>
    p.orChant === true
      ? "対象がスペルかチャントを詠唱している場合"
      : "対象がスペルを詠唱している場合",
  ifTargetIsUsingASkill: () => "対象がスキルを使っている場合",
  ifTargetHasNoOtherHex: (p) => `対象に他の${p.name}の呪いがかかっていない場合`,
  ifTargetIsNotAdjacentToAny: () => "対象がどの味方にも隣接していない場合",
  ifTargetIsNotNearAnyAllies: () => "対象の近くに味方がいない場合",
  ifTargetHasNoAlliesWithin: (p) => `対象から${p.radius}以内に味方がいない場合`,
  ifTargetIsNearAnyOfYour: () => "対象の近くにあなたの味方がいる場合",
  ifAnyOfYourAlliesIsWithin: (p) => `対象から${p.radius}以内にあなたの味方がいる場合`,
  ifTargetIsWithinEarshot: () => "対象が声の届く範囲にいる場合",
  ifTargetIsWithinOfYou: (p) => `対象があなたから${p.radius}以内にいる場合`,
  ifTargetIsNotMoving: () => "対象が移動していない場合",
  ifTargetIsKnockedDown: () => "対象がダウンしている場合",
  ifTargetIsMoving: () => "対象が移動している場合",
  ifTargetIsAFoe: () => "対象が敵である場合",
  ifTargetIsMovingFasterThanNormal: () => "対象が通常より速く移動している場合",
  ifAnyFoeIsKnockedDownIf: (p) =>
    p.knockedDown === true
      ? `${p.where}敵のいずれかがダウンしている場合`
      : `${placeOf(p.where)}敵がいる場合`,
  ifYouHitOrMoreFoes: (p) => `${p.atLeast}体以上の敵に命中した場合`,
  ifNumberOrMore: (p) => `${joined(p.countAll.replace(/の /, "の"))}が${p.atLeast}以上の場合`,
  ifAreNoMoreThan: (p) =>
    `${joined(p.countAll.replace(/の /, "の"))}が${joined(p.countAll2.replace(/の /, "の"))}以下の場合`,
  ifTargetHas2: (p) => `対象が${p.statusName}にかかっている場合`,
  ifTargetDoesNotHave: (p) => `対象が${p.statusName}にかかっていない場合`,
  ifYouHaveMoreEnergyThanTarget: () => "あなたのエナジーが対象より多い場合",
  ifYouHaveLessThanEnergy: (p) => `あなたのエナジーが${p.amount}未満の場合`,
  ifYouAreOvercast: () => "あなたがオーバーキャストしている場合",
  ifYouWield: (p) => `あなたが${NEEDED_WEAPON[p.weapon]}を装備している場合`,
  ifYouHoldAShield: () => "あなたが盾を持っている場合",
  ifYouAreHoldingAnItem: () => "あなたがアイテムを持っている場合",
  ifTargetHasLessHealthThanYou: () => "対象のヘルスがあなたより少ない場合",
  ifTargetHasMoreHealthThanYou: () => "対象のヘルスがあなたより多い場合",
  ifTargetIsAttacking: () => "対象が攻撃している場合",
  ifTargetIsNotAttacking: () => "対象が攻撃していない場合",
  ifTargetIsCastingASpellOr2: () => "対象がスペルの詠唱中か攻撃中の場合",
  ifTargetIsASummonedCreature: () => "対象が召喚クリーチャーである場合",
  ifNoSpiritIsWithinOfYou: (p) =>
    `あなたの${placeOf(within(p.radius, p.radius2))}スピリットがいない場合`,
  ifASpiritIsWithinOfYou: (p) =>
    `あなたの${placeOf(within(p.radius, p.radius2))}スピリットがいる場合`,
  ifYouControlOrFewerS: (p) => `あなたが操る${spaced(p.creature)}が${p.count}体以下の場合`,
  ifASpiritOrACorpseIs: (p) =>
    `あなたの${placeOf(within(p.radius, p.radius2))}スピリットか死体がある場合`,
  ifAnAllyIsDeadWithin: (p) => `${placeOf(within(p.radius, p.radius2))}死亡した味方がいる場合`,
  ifTargetIsNearACorpseOr: () => "対象の近くに死体がある、または対象のペットが死んでいる場合",
  ifTargetIsWithinOfACorpse: (p) =>
    `対象から${p.radius}以内に死体がある、または対象のペットが死んでいる場合`,
  composedType: (p) => (p.type === undefined ? "" : typeWord(p.type)),
  healthForEachAllyMax: (p) => `、${p.area}味方1人につきヘルス+${p.amount}（最大${p.max}）`,
  allPartyMembers: () => "パーティーメンバー全員",
  allItsPartyMembers: () => "それのパーティーメンバー全員",
  allAlliedMinions: () => "味方のミニオン全員",
  yourOtherMinions: () => "自分の他のミニオン",
  within2: (p) => `${p.area ?? `${p.radius}以内の`}${p.Who}`,
  adjacent: (p) => `隣接する${p.who}`,
  nearby: (p) => `近くの${p.who}`,
  within3: (p) => (p.area === undefined ? `${p.radius}以内の${p.Who}` : `${p.area}${p.Who}`),
  loseThatSame: (p) => `同じ${ids(p.category)}を失う`,
  loseAllAll: (p) => `${categoryNoun("all", p.category)}をすべて失う`,
  onThem: () => "その者にかかっている",
  loseOneForEachOnThem: (p) => `${ids(p.countEach)}1つにつき${ids(p.category)}を1つ失う`,
  lose: (p) => `${categoryNoun(p.count2, p.category)}を${countOf(p.count)}失う`,
  enchantmentAnA: () => "",
  with4: (p) => (p.onlyBearing === undefined ? "" : `${aCategory(p.onlyBearing)}を受けている`),
  usingSkills: (p) =>
    p.onlyUsing === undefined ? "" : `${typeName(p.onlyUsing)}スキルを使っている`,
  dead: (p) => (p.dead === true ? `死亡した${p.living}` : p.living),
  targetAndCasterAroundYouCasterAround: (p) =>
    ((reached) =>
      `${p.bearing}${p.using}${p.onlyIf.trim()}${p.includesCentre === true ? `対象と${reached}` : reached}は`)(
      p.alsoAround === "caster"
        ? aroundYou(p.reached, "対象とあなた")
        : p.around === "caster"
          ? aroundYou(p.reached)
          : p.reached,
    ),
  upTo3: (p) => `最大${counted(p.maxTargets, unTopic(p.who))}の${p.who}`,
  inItsRange: () => "その範囲内の",
  inTheArea: () => "周囲の",
  foes: () => "敵",
  allEveryoneYouAndAlliesAllies: (p) =>
    p.affects === "all" ? "全員" : p.includesCaster ? "あなたと味方" : "味方",
  enemiesFoesAllEveryoneYouAndAllies: (p) => {
    const area = AREA_TEXT.get(p.radius) ?? `${p.radius2}以内の`;
    return p.value.startsWith("あなたと")
      ? `あなたと${area}${p.value.slice("あなたと".length)}`
      : `${area}${p.value}`;
  },
  whenSprung: () => "作動すると",
  after: (p) => `${seconds(p.delaySeconds)}後`,
  everyFor: (p) => `${seconds(p.count)}間、${seconds(p.everySeconds)}ごと`,
  whenItEnds: (p) => `終了すると、${p.whom}：`,
  springsByItselfAsItsTimeRuns: () => "時間切れになると自動的に作動する",
  composedWhoText: (p) => `${p.who}：${p.text}`,
  composedEndingText: (p) => `${p.ending}${p.text}`,
  composedConditionText: (p) => `${p.condition}：${p.text}`,
  itsAttacksDealDamage: (p) => `その攻撃は${p.magnitude}ダメージを与える`,
  thisSpiritLosesHealth: (p) => `このスピリットはヘルスを${p.magnitude}失う`,
  composedCondition: (p) => `${p.condition}：`,
  itsAttacks: (p) => `その攻撃：${p.when}${p.what}`,
  health3: (p) => `ヘルス${p.health}`,
  health4: (p) => `ヘルス${p.health}（${p.health2}）`,
  level: (p) => `レベル${p.marked}、`,
  lastsSeconds: (p) => `、${sec(p.durationSeconds)}持続`,
  composedCountNameLevelTextHealthTextLasts: (p) =>
    `${p.name}${p.count}体（${p.levelText}${p.healthText}${p.lasts}）`,
  itsAttacksDealDamage2: (p) => `その攻撃は${p.value}ダメージを与える`,
  onlyOneAtATimeANew: () => "同時に1体まで：新しく作ると古いものは死ぬ",
  leavesCorpseCorpsesWhenItDies: (p) => `死ぬと死体を${p.corpses}つ残す`,
  whenItDiesStandsUpInIts: (p) => `それが死ぬと、その場所に${p.text}が立ち上がる`,
  listSemicolon: () => "。",
  inItsRange2: (p) => AREA_TEXT.get(p.radius) ?? "その範囲内の",
  composedAffectsWhere: (p) => `${p.where}${AURA_WHO[p.affects]}`,
  whenItDiesUnderHealthBeginFor: (p) =>
    `それが死ぬと、ヘルスが${p.below}未満の${p.who}は${p.statusName}に${sec(p.duration)}かかる`,
  whenItDiesDeadPartyMembersAre: (p) =>
    `それが死ぬと、${p.where}死亡したパーティーメンバーはヘルス${p.health}%、エナジー0で蘇生する`,
  damageTakeDamageAreHealedForHealth: (p) =>
    p.effect === "damage" ? `${p.amount}ダメージを受ける` : `ヘルスが${p.amount}回復する`,
  max: (p) => `（最大${p.max}）`,
  whenItDiesPerSecondItLived: (p) => `それが死ぬと、生きていた1秒につき${p.who}は${p.what}${p.max}`,
  everySecondsHealsTheMostHurtNon: (p) =>
    `${p.everySeconds}秒ごと：${p.where}最も傷ついたスピリット以外の味方のヘルスを${p.heal}回復する`,
  whenANonSpiritDiesInIts: () => "その範囲内でスピリット以外の者が死ぬと",
  nearby2: (p) => AREA_TEXT.get(p.radius) ?? "近くの",
  itsConditionsSpreadToEachNonSpirit: (p) =>
    `${p.when}、その状態異常が${p.where}状態異常を持つスピリット以外の者それぞれにうつる`,
  eachOfItsTypeInItsRange: (p) =>
    `${p.when}、その範囲内でヘルスが${p.below}未満の同じ種類の者はそれぞれ${p.damage}ダメージを受ける`,
  holdingAnItem: (p) => (p.onlyWhileHoldingItem ? "アイテムを持っている" : ""),
  composedWhoWhereHoldingStatus: (p) => `${p.where}${p.holding}${p.who}：${p.status}`,
  perFoeHit: (p) => (p.perTarget === undefined ? "" : "（命中した敵1体につき）"),
  forEachMeleeAttackSkillOnYour: (p) => `（バーの近接攻撃スキル1つにつき、最大${p.max}）`,
  withinEarshot: (p) => (p.radius === AREA_EARSHOT ? "声の届く範囲の" : p.area),
  forEverySummonedCreatureYouControlMaximum: (p) =>
    `（${p.where}自分が操る召喚クリーチャー1体につき、最大エナジー${p.max}）`,
  composedZeroAloneEachText: zeroAloneEach,
  maximum: (p) => `（最大${p.max}）`,
  forEach: (p) => `${perOne(p.countEach)}${p.max}`,
  pointOfEnergyGained: () => "得たエナジー1ポイント",
  pointOfEnergyRestrictedByOvercast: () => "オーバーキャストで制限されたエナジー1ポイント",
  skillDisabledInThisWay: () => "こうして使用不能になったスキル",
  orCasterOnYou: (p) =>
    `${p.on === "caster" ? "自分にかかっている" : p.onTarget}${ids(p.categories)}`,
  ofYourRecharging: (p) => `リチャージ中の自分の${p.rechargingSkillsNoun.replace(" ", "の")}`,
  pointOfEnergyCasterYouHaveThey: (p) =>
    `${p.on === "caster" ? "あなた" : "相手"}の持つエナジー1ポイント`,
  orRemoved: (p) => `除去した${ids(p.categories)}`,
  orLost: (p) => `失った${p.name}の${ids(p.categories)}`,
  enchantmentYouAreMaintaining: () => "維持しているエンチャント",
  secondItWasInEffect: () => "効果が続いた1秒",
  foeKnockedDown: () => "ダウンさせた敵",
  youHaveEquipped: (p) => `装備している${spaced(p.type)}`,
  adrenalineSkillTheyHave: () => "相手の持つアドレナリンスキル",
  foeHit: () => "命中した敵",
  within4: (p) => `${AREA_TEXT.get(p.radius) ?? `${p.radius2}以内の`}${ids(p.perCountNoun)}`,
  attacksSkillsS: (p) =>
    p.weapon !== undefined
      ? `${WEAPON_WORD[p.weapon]}攻撃`
      : p.type === undefined
        ? "スキル"
        : spaced(p.type),
  casterYourTargetS: (p) => (p.on === "caster" ? "自分の" : "対象の"),
  s3: (p) => ids(p.perCountNoun),
  pointOfOvercast: () => "オーバーキャスト1ポイント",
  skillDisabled: () => "使用不能のスキル",
  rechargingSkill: () => "リチャージ中のスキル",
  pointOfEnergy: () => "エナジー1ポイント",
  removedOr: (p) => `除去した${ids(p.categories)}`,
  removedOr2: (p) => `除去した${p.name}の${ids(p.categories)}`,
  maintainedEnchantment: () => "維持しているエンチャント",
  secondHeld: () => "持っていた1秒",
  adrenalineSkill: () => "アドレナリンスキル",
  deadAlly: () => "死亡した味方",
  knockedDownFoeFoe: (p) => (p.knockedDown === true ? "ダウンしている敵" : "敵"),
  ally: () => "味方",
  neverAbove: (p) => `、${p.upTo}を超えない`,
  forEachRemoved: (p) =>
    p.toTarget === true || p.perRemoved === undefined
      ? ""
      : `（除去した${ids(p.perRemoved)}1つにつき）`,
  perPointLost: (p) => (p.perEnergyLost === undefined ? "" : "（失ったエナジー1ポイントにつき）"),
  armorPenetration: (p) => `（防御力貫通${p.armorPenetration}%）`,
  dealsDamage2: (p) =>
    `${p.magnitude}${typeWord(p.type)}ダメージを与える${p.perPointLost}${p.penetration}`,
  deals: () => "与える",
  damage2: (p) => `${typeWord(p.type)}ダメージ`,
  composedCountedConditionAmount: (p) => `${p.counted}。${p.condition}：+${p.amount}`,
  gainHealthEqualToThisSpellS: () => "このスペルの神の恩寵のボーナスと同じだけヘルスを得る",
  healsIfRelievedOf: (p) => `${p.name}が解除されるとヘルスが${p.amount}回復する`,
  healsForOfYourCurrentHealthMaximum: (p) =>
    `現在のヘルスの${p.magnitude}だけ回復する（最大ヘルス${p.max}）`,
  youGainHealth: (p) => `あなたはヘルスを${p.amount}得る`,
  yourPetGainsHealth: (p) => `ペットはヘルスを${p.amount}得る`,
  ownerHealsItsOwnerForHealsFor: (p) =>
    p.recipient === "owner" ? `主人のヘルスを${p.amount}回復する` : `ヘルスを${p.amount}回復する`,
  healsForEachRemovedHealsForEach: (p) =>
    p.perRemoved !== undefined
      ? `除去した${ids(p.perRemoved)}1つにつきヘルスを${p.amount}回復する`
      : p.perDestroyedSpirit === true
        ? `破壊したスピリット1体につきヘルスを${p.amount}回復する`
        : p.perEnergyLost === true
          ? `失ったエナジー1ポイントにつき${p.recipient === "caster" ? "あなたの" : ""}ヘルスを${p.amount}回復する`
          : p.perUsedSkillEnergy === true
            ? `そのスペルのエナジーコストの${p.magnitude}だけヘルスを回復する`
            : p.value,
  casterYouGainHeals: (p) => (p.recipient === "caster" ? "あなたが得る" : "回復"),
  health5: () => "ヘルス",
  casterOnTargetFoeOnThem: (p) =>
    p.recipient === "caster" ? "対象の敵にかかっている" : "その者にかかっている",
  underHealth: (p) => `、ヘルスが${p.onlyBelowHealthFraction}%未満の場合`,
  gainOfTheSkillSBaseEnergy: (p) => `そのスキルの基本エナジーコストの${p.magnitude}を得る`,
  targetGainsOwnerYouGainGain: (p) =>
    p.toTarget === true ? "対象が得る" : p.recipient === "owner" ? "あなたが得る" : "得る",
  energy5: (p) =>
    `${p.gains === "得る" ? "" : p.gains.replace(/が得る$/, "は")}エナジーを${p.magnitude}得る${p.perPointLost}${p.perFoeHit}${p.perOwnCreature}${p.perRemoved}`,
  energy6: () => "エナジー",
  gain2: () => "得る",
  onTargetFoe: () => "対象の敵にかかっている",
  strikeStrikesOfAdrenalineAdrenaline: (p) => (p.units ? `${p.magnitude}ストライク` : p.magnitude),
  youGain2: () => "あなたのアドレナリン獲得：",
  targetTargetGainsGain: (p) =>
    p.recipient === "target" ? "対象のアドレナリン獲得：" : "アドレナリン獲得：",
  strikesOfAdrenaline: () => "ストライク",
  targetRegainsAllEnergy: () => "対象のエナジーがすべて回復する",
  casterYouLoseTargetLoses: (p) => (p.on === "caster" ? "あなたは" : "対象は"),
  energy7: (p) => `${p.who}エナジーを${p.magnitude}失う`,
  stealsUpToEnergy: (p) => `エナジーを最大${p.magnitude}奪う`,
  stealsUpToHealth: (p) => `ヘルスを最大${p.magnitude}奪う`,
  youStealHealth: (p) => `あなたはヘルスを${p.magnitude}奪う`,
  youSacrificeOfYourMaximumHealth: (p) => `最大ヘルスの${p.percentOfMax}%を犠牲にする`,
  targetFoeLosesHealth: (p) => `対象の敵はヘルスを${p.magnitude}失う`,
  targetFoeLoses: () => "対象の敵は",
  youLoseHealth: (p) => `あなたはヘルスを${p.magnitude}失う`,
  forEachEnchantmentRemoved: (p) =>
    `除去した${p.whose.trim() === "" ? "" : `${p.whose.trim()}の`}エンチャント1つにつき、${p.lose}`,
  loseAllButHealth: (p) => `ヘルスが${p.magnitude}になるまで失う`,
  transferOfYourConditionsToFoes: (p) => `自分の状態異常を${p.magnitude}つ${p.foesWithin}に移す`,
  max2: (p) => (p.maxSeconds === undefined ? "" : `（最大${seconds(p.maxSeconds)}）`),
  withTheTimeEachHasLeft: () => "それぞれ残り時間のまま",
  withMoreTime: (p) => `効果時間を${p.extend}%延ばして${p.max}`,
  foesGetTheTargetSConditionsWith: (p) => `${p.foesWithin}は対象の状態異常を受ける（${p.value}）`,
  loseYourHealthHealForOfIt: (p) =>
    `ヘルスの${shareOf(p.fractionOfCurrent)}を失い、その${p.magnitude}%を回復する`,
  whoeverOfYouAndTargetFoeHas: () =>
    "あなたと対象の敵のうちヘルスが多い方がその差の半分を失い、もう一方が同じだけ得る",
  stacksOnceForEachOnThem: (p) => `。${ids(p.countEach)}1つにつき1回重なる`,
  stacksOnceForEachOnThem2: (p) => p.status + p.value,
  forWord3: (p) => `${sec(p.durationSeconds)}間、${p.what}`,
  forEachHexRemoved: (p) => `、除去した${p.name}の呪い1つにつき）`,
  stackingOnceForEachOnThem: (p) => `、${ids(p.countEach)}1つにつき1回重なる`,
  appliesCasterToYouForUntilIt: (p) =>
    `${p.on === "caster" ? "自分に" : ""}${p.statusName}を` +
    (p.ends ? p.statusDuration : "終了するまで") +
    `かける（${p.status}` +
    (p.value === ")" ? "）" : p.value) +
    p.value2,
  composedStatusNameDurationSeconds: (p) => `${p.statusName}（${p.durationSeconds}）`,
  appliesOneOfAtRandom: (p) => `次のいずれかをランダムにかける：${p.choices}`,
  maintainedCasterOnYouEnergyRegenerationWhile: (p) =>
    `維持${p.on === "caster" ? "（自分に）" : ""}：続いている間エナジー再生−1。${p.what}。`,
  losesThatSame: (p) => `同じ${ids(p.category)}を失う`,
  casterLoseRemoves: (p) => (p.from === "caster" ? "自分から除去：" : "除去："),
  oneForEachRemovedMax: (p) =>
    `除去した${ids(p.category2)}1つにつき${ids(p.category)}を1つ${p.verb.replace(/：$/, "")}（最大${p.max}）`,
  oneForEachOnTarget: (p) =>
    `${ids(p.countEach)}1つにつき${ids(p.category)}を1つ${p.verb.replace(/：$/, "")}`,
  lose2: (p) =>
    `${p.whose.trim() === "" ? "" : `${p.whose.trim()}の`}${categoryNoun(p.count2, p.category)}を${countOf(p.count)}失う`,
  endsTheTargetSStance: () => "対象のスタンスを終了させる",
  forEachSpiritWithinOfIt: (p) =>
    `（${AREA_AROUND_TARGET.get(p.near) ?? `それから${p.near2}以内の`}スピリット1体につき）`,
  numberUpTo: (p) => (typeof p.count === "number" && p.count > 1 ? "最大" : ""),
  and4: (p) => (p.orCategory === undefined ? "" : `と${categoryNoun(p.count, p.orCategory)}`),
  removes: (p) =>
    `${p.whose.trim() === "" ? "" : `${p.whose.trim()}の`}${categoryNoun(p.count2, p.category)}${p.and}を${p.upTo}${countOf(p.count)}除去する${p.perSpirit}`,
  interruptsTheTargetSSpellIfThey: () => "対象がスペルを詠唱中なら、それを中断する",
  interruptsTheTargetSSpellOrChant: () => "対象がスペルかチャントを詠唱中なら、それを中断する",
  skillInterruptsTheTargetSSkillIf: (p) =>
    p.only === "skill"
      ? "対象がスキルを使用中なら、それを中断する"
      : "対象の行動（スキルか攻撃）を中断する",
  youAreKnockedDownFor: (p) => `あなたは${seconds(p.durationSeconds)}ダウンする`,
  knocksDownFor: (p) => `${seconds(p.durationSeconds)}ダウンさせる`,
  shadowStepsToTheTarget: () => "対象へシャドウステップする",
  youAndTheTargetShadowStepTo: () => "あなたと対象が互いの位置へシャドウステップする",
  corpseTeleportsYouToThatCorpseShadow: (p) =>
    p.to === "corpse"
      ? "その死体の位置へテレポートする"
      : "対象から真っすぐ離れた近くの位置へシャドウステップする",
  health6: (p) => `ヘルス${p.percent}%`,
  upToYourCurrentHealthYourHealth: (p) =>
    p.casterLosesFractionOfCurrent === 0
      ? "あなたの現在のヘルスまで"
      : `ヘルスの${shareOf(p.casterLosesFractionOfCurrent)}を失った後のあなたのヘルス`,
  perPartyMemberWithin: (p) =>
    `（${AREA_TEXT.get(p.radius) ?? `${p.radius2}以内の`}パーティーメンバー1人につき）`,
  casterAndTeleportsTheTargetToYou: (p) => (p.at === "caster" ? "、あなたの位置へ引き寄せる" : ""),
  returnsTheTargetToLifeWithAnd: (p) =>
    `対象を${p.healthText}、エナジー${p.energy}%${p.per}で蘇生させる${p.teleport}`,
  returnsEveryDeadAlliedPetToLife: (p) =>
    `${p.where}死亡した味方のペットすべてをヘルス${p.health}%で蘇生させる`,
  youLoseAllYourRemainingEnergy: () => "あなたは残りのエナジーをすべて失う",
  youGainFor: (p) => `あなたは${seconds(p.durationSeconds)}間${p.statusName}を得る（${p.status}）`,
  yourPetGainsFor: (p) => `ペットは${sec(p.duration)}間${p.statusName}を得る（${p.status}）`,
  yourPetMovesToYourTargetAnd: () => "ペットが対象のもとへ移動し、攻撃する",
  teleportsTargetToYou: () => "対象をあなたの位置へテレポートさせる",
  destroysTargetAlliedSpirit: () => "対象の味方のスピリットを破壊する",
  destroysTargetMinion: () => "対象のミニオンを破壊する",
  nearestSpiritLosesHealthTargetAllyIs: (p) =>
    `最も近いスピリットはヘルスを${p.magnitude}失う。` +
    `対象の味方は1ポイントにつき${p.healPerPoint}回復する`,
  nearestSpiritLosesAllEnergyYouGain: (p) =>
    `最も近いスピリットはエナジーをすべて失い、あなたはその${p.magnitude}%を得る`,
  itsOwnerGainsHealthEqualToThe: () => "その主人は、それが与えたダメージと同じだけヘルスを得る",
  destroysEveryAlliedSpiritWithin: (p) =>
    `${AREA_TEXT.get(p.radius) ?? `${p.radius2}以内の`}味方のスピリットをすべて破壊する`,
  thisSkillRecharges: () => "このスキルのリチャージが",
  secondsFaster: () => "秒速くなる",
  thisSkillRechargesInstantly: () => "このスキルが即座にリチャージされる",
  thisSkillRechargesFaster: (p) => `このスキルのリチャージが${p.fraction}%速くなる`,
  usedSkillThatSkillRechargesInstantlyThis: (p) =>
    p.of === "used-skill"
      ? "そのスキルが即座にリチャージされる"
      : "このスキルが即座にリチャージされる",
  loseAllAdrenaline: () => "アドレナリンをすべて失う",
  rechargesAllYourOtherSkills: () => "自分の他のスキルをすべてリチャージする",
  rechargesAllYourStances: () => "自分のスタンスをすべてリチャージする",
  rechargesAllYourOtherSkills2: (p) => `自分の他の${ids(p.which)}スキルをすべてリチャージする`,
  rechargesAllYour: (p) => `自分の${ids(p.rechargedKind)}をすべてリチャージする`,
  allOfYourSpiritsDie: () => "自分のスピリットがすべて死ぬ",
  summonsPlusOnePerCorpseExploited: (p) =>
    `${p.text}を召喚する` +
    (p.perExploitedCorpse === true ? "（さらに利用した死体1つにつき1体）" : ""),
  setsATrap: () => "トラップを仕掛ける",
  pulseTargetCreatesASymbolMarksThe: (p) =>
    p.kind === "pulse"
      ? p.anchor === "target"
        ? "シンボルを作り出す"
        : "印を付ける"
      : p.anchor === "corpse"
        ? "ウェルを作り出す"
        : "ワードを作り出す",
  forSeconds: (p) => `${p.where}${p.what}（${p.magnitude}秒間）`,
  seconds3: (p) => `${p.magnitude}秒`,
  forEachSignetYouHaveEquipped: (p) =>
    p.perOwnSignet === true ? "（装備しているシグネット1つにつき）" : "",
  allOfTheTargetSSkillsAre: (p) => `対象のすべてのスキルが${p.time}間使用不能になる`,
  theTargetSEliteSkillIsDisabled: (p) => `対象のエリートスキルが${p.time}間使用不能になる`,
  oneOfTheTargetSSpellsAt: (p) => `対象のスペルのうちランダムな1つが${p.time}間使用不能になる`,
  allOfTheTargetSAttackSkills: (p) => `対象のすべての攻撃スキルが${p.time}間使用不能になる`,
  theInterruptedSkillIsDisabledFor: (p) =>
    `中断したスキルが${p.time}間使用不能になる${p.perSignet}`,
  centreInterruptedHoldingThatSkillHaveIt: (p) =>
    p.which === "centre-interrupted"
      ? `そのスキルを持っていれば、それが${p.time}間使用不能になる`
      : `そのスキルと同じ属性のすべてのスキルが${p.time}間使用不能になる`,
  thisSkillBecomesTheOneYouRemoved: (p) =>
    `このスキルは${sec(p.seconds)}間、除去したスキルに変わる`,
  thisSkillBecomesThatRandomSpellSpell: (p) =>
    `その間、このスキルはその${p.which === "random-spell" ? "スペル" : "スキル"}に変わる`,
  thisSkillBecomesItsTargetSNon: (p) =>
    `このスキルは${p.magnitude}秒間、対象のフォーム以外のエリートスキルに変わる`,
  takeControlOfTargetEnemySpirit: () => "対象の敵のスピリットを支配する",
  becomeYourMinionsWhileYouBear: (p) => `あなたが${p.name}を受けている間、あなたのミニオンになる`,
  targetMinionWithAMasterBecomesMasterless: (p) =>
    `主人のいる対象のミニオンは主人を失う。主人のいないミニオンはあなたのものになり、ヘルスが${p.magnitude}回復する`,
  leadCountsAsALeadAttackCounts: (p) =>
    p.role === "lead" ? "リード攻撃として扱われる" : "オフハンド攻撃として扱われる",
  targetSuffersOvercast: (p) => `対象はオーバーキャストを${p.magnitude}受ける`,
  thisSkillThisSkillThatSkill: (p) => (p.of === "this-skill" ? "このスキル" : "そのスキル"),
  forEachRemoved2: (p) =>
    p.perRemoved === undefined ? "" : `（除去した${categoryNoun(p.value, p.perRemoved)}1つにつき）`,
  takesSecondsLongerToRecharge: (p) => `${p.which}のリチャージが${p.magnitude}秒長くなる${p.each}`,
  that: (p) => p.onlyIf,
  ifItStrikesAFoe: (p) => `${p.whom}敵に命中した場合：${p.text}`,
  from: (p) => `${p.from}から${p.text}`,
  takeDamageForEachPointOfEnergy: (p) =>
    (p.perEnergyLost === undefined ? "" : "失ったエナジー1ポイントにつき") +
    `${p.amount}${typeWord(p.type)}ダメージを受ける`,
  areInterruptedAreInterruptedIfCasting: (p) =>
    p.only === undefined ? "中断される" : "詠唱中なら中断される",
  areKnockedDownForS: (p) => `${sec(p.durationSeconds)}ダウンする`,
  foesFoeCreaturesGain: (p) =>
    p.hits === "foes" || p.hits === "foe-creatures" ? p.suffered : `${p.sufferedWhat}を得る`,
  gainHealthEqualToThisSpellS2: () => "このスペルの神の恩寵のボーナスと同じだけヘルスを得る",
  gain3: (p) => p.text.replace(/回復する$/, "得る"),
  gainHealth: (p) => `ヘルスを${p.amount}得る`,
  loseHealth: (p) => `ヘルスを${p.amount}失う`,
  youFromEach: (p) => `それぞれからあなたが${p.text}`,
  transferAllTheirConditionsToYou: () => "その状態異常をすべてあなたに移す",
  resurrect: (p) =>
    p.kind === "resurrect"
      ? p.text.replace(/^対象を/, "").replace(/蘇生させる/, "蘇生する")
      : p.text,
  and5: (p) => (p.length === 0 ? (p.last ?? "") : `${p.parts}、${p.last2}`),
  perAlliedMinionsOwnMinionsMinionOne: (p) =>
    `。${p.hits === "allied-minions" || p.hits === "own-minions" ? "ミニオン" : ""}1体につき${p.text}`,
  per: (p) => `（${perOne(p.perCountNoun)}）`,
  damage3: (p) => `${p.amount}${typeWord(p.type)}ダメージ${p.each}`,
  healHealsEnergy: (p) =>
    p.kind === "heal" ? `回復${p.amount}${p.each}` : `エナジー+${p.amount}${p.each}`,
  drainsEnergy: (p) => `エナジー${p.magnitude}を吸収`,
  stealsEnergy: (p) => `エナジー${p.magnitude}を奪う`,
  stealsHealth: (p) => `ヘルス${p.magnitude}を奪う`,
  resurrectsEnergy: (p) => `蘇生、エナジー${p.energy}%`,
  resurrectsHealth: (p) => `蘇生、ヘルス${p.health}%`,
  resurrectsPetsHealth: (p) => `ペットを蘇生、ヘルス${p.health}%`,
  healsOfYourHealth: (p) => `ヘルスの${shareOf(p.fractionOfCurrent)}の${p.percent}%を回復`,
  balancesHealthWithTargetFoe: () => "対象の敵とヘルスを均等にする",
  allUpTo: (p) => (p.current === p.Infinity ? "すべて" : `最大${p.moving}つ`),
  andFoesWithinOfIt: (p) =>
    `と${AREA_AROUND_TARGET.get(p.copyToFoesWithin) ?? `それから${p.copyToFoesWithin2}以内の`}敵`,
  withOfTheirRemainingDurations: (p) => `（残り効果時間の${p.durationMultiplier}%で）`,
  movesConditionsFromFoesWithinOfIt: (p) =>
    `${AREA_AROUND_TARGET.get(p.foesWithin) ?? `それから${p.foesWithin2}以内の`}敵から状態異常を${countOf(p.count)}${p.lasting}対象に移す`,
  casterMovesOfYourConditionsToThe: (p) =>
    p.from === "caster"
      ? `自分の状態異常を${countOf(p.count)}${p.lasting}対象${p.copies}に移す`
      : `対象の状態異常を${countOf(p.count)}${p.lasting}自分に移す`,
  youAreHealedForForEach: (p) => `${p.moves}。1つにつきあなたのヘルスが${p.magnitude}回復する`,
  areDisabledForSeconds: (p) => `が${sec(p.seconds)}間使用不能になる`,
  allOfYourSkills: (p) => `自分のすべてのスキル${p.time}`,
  allOfYourOtherSkills: (p) => `自分の他のすべてのスキル${p.time}`,
  allOfYourOtherNonAttackSkills: (p) => `自分の他のすべての攻撃以外のスキル${p.time}`,
  allOfYourOtherAttackSkillsYour: (p) =>
    p.exceptWeapon === undefined
      ? `自分の他のすべての攻撃スキル${p.time}`
      : `自分の${WEAPON_WORD[p.exceptWeapon]}以外の攻撃スキル${p.time}`,
  allOfYourNonAttackSkills: (p) => `自分のすべての攻撃以外のスキル${p.time}`,
  s4: (p) => typeName(p.type),
  yourAnd: (p) => `自分の${ids(p.types)}${p.time}`,
  allOfYourSpells: (p) => `自分のすべてのスペル${p.time}`,
  allOfYourOther: (p) => `自分の${p.others ? "他の" : ""}すべての${ids(p.name)}のスキル${p.time}`,
  exceptAnd: (p) => (p.length === 0 ? "" : `（${ids(p.except)}を除く）`),
  allOfYourNonSkills: (p) => `自分の${ids(p.name)}以外のすべてのスキル${p.exceptText}${p.time}`,
  yourWholeParty: () => "自分のパーティー全員",
  composedAffectsWhere2: (p) => `${p.where}${AREA_WHO[p.affects]}`,
  radius: (p) => `半径${p.radius}`,
  andAroundYou: (p) => `${TARGET_TEXT[p.target]}と、自分の周囲の${p.where}${AREA_WHO[p.affects]}`,
  range: (p) => `射程${p.range}`,
  upTo4: (p) => `最大${counted(p.maxTargets, p.who)}の${p.who}`,
  withinOfIt: (p) => AREA_AROUND_TARGET.get(p.radius) ?? `それから${p.radius2}以内の`,
  and6: (p) => `${TARGET_TEXT[p.target]}と、${p.where}${p.count}`,
  rangeRadius: (p) => `射程${p.range}、半径${p.radius}`,
  free: () => "無料",
  adrenaline: (p) => `アドレナリン${p.amount}`,
  composedAmount: (p) => `（${p.amount}）`,
  energy8: (p) => `エナジー${p.cost}${p.base}${p.overcast}`,
  overcast: (p) => `、オーバーキャスト${p.overcast}`,
  instant: () => "即時",
  composedActivationBase: (p) =>
    p.activation === p.base ? p.base : `${p.activation}（${p.base}）`,
  dealsNoDamage: () => "ダメージを与えない",
  dealsOnlyDamageDamage: (p) =>
    p.weaponless
      ? `${p.bonus}${kindWord(p.damageType)}ダメージのみを与える`
      : `${kindWord(p.damageType).replace(/^の/, "")}ダメージ+${p.bonus}`,
  damage4: (p) => `${p.condition}：ダメージ+${p.more}`,
  damageOnThem: (p) => {
    const [per, max] = splitMax(p.perCount);
    return `${per}ダメージ+${p.amount}${max}`;
  },
  cannotBeBlocked2: () => "ブロックされない",
  cannotBeBlocked3: (p) => `${p.condition}：ブロックされない`,
  chanceToMissWithOrLess: (p) => `${p.name}${p.rank}以下では${p.chance}%の確率で外れる`,
  resultsInACriticalHit: () => "クリティカルヒットになる",
  resultsInACriticalHit2: (p) => `${p.condition}：クリティカルヒットになる`,
  hitsUpToAdjacentFoesToo: (p) => `隣接する敵最大${p.cleaveTargets}体にも命中する`,
  hitsEveryAdjacentFoe: (p) => `${p.condition}：隣接するすべての敵に命中する`,
  armorPenetration2: (p) => `防御力貫通${p.armorPenetration}%`,
  ifBlocked: (p) => `ブロックされた場合：${p.text}`,
  onACriticalHit: (p) => `クリティカルヒット時：${p.text}`,
  ifItFailsToHit: (p) => `命中しなかった場合：${p.text}`,
  asItIsUsed: (p) => `使用時：${p.text}`,
  allYourPreparationsAreRemoved: () => "自分の準備がすべて除去される",
  fliesAsFast: (p) => `飛ぶ速度×${p.multiplier}`,
  fliesAsFast2: (p) => `${p.condition}：飛ぶ速度×${p.multiplier}`,
  only: (p) => `。${p.condition}、1つのみ`,
  eachDealingLessDamage: (p) => `、それぞれダメージ${p.value}%減`,
  strikesTwice: () => "2回攻撃する",
  strikesTimes: (p) => `${p.count}回攻撃する`,
  shootsArrowsAtOnce: (p) => `矢を${p.count}本同時に放つ${p.weaker}${p.fewer}`,
  whileActivating: (p) => `発動中：${p.status}`,
  easilyInterrupted: () => "中断されやすい",
  failureChanceWithOrLess: (p) => `${p.name}${p.rank}以下では${p.chance}%の確率で失敗する`,
  activatesFasterSlower: (p) =>
    `${p.condition}：発動が${p.value}%${p.multiplier < 1 ? "速くなる" : "遅くなる"}`,
  healthGainFromDivineFavorIsDoubled: () => "神の恩寵によるヘルスの獲得が2倍になる",
  projectilesEachCanBeDodged: (p) => `飛び道具${p.shots}発：それぞれ回避できる`,
  aProjectileAtEachFoeEachCan: (p) =>
    p.spread === true ? "敵それぞれに飛び道具：それぞれ回避できる" : "飛び道具：回避できる",
  halfTheNormalRange: () => "通常の半分の射程",
  orSacrificesHealthIfNoneIsNear: (p) =>
    `。近くになければヘルスの${p.elseSacrificePercent}%を犠牲にする`,
  targetExploitsTheCorpseNearestYourTarget: (p) =>
    (p.near === "target"
      ? "対象に最も近い死体を利用する"
      : p.all === true
        ? `${AREA_TEXT.get(p.radius) ?? `${p.radius2}以内の`}新しい死体をすべて利用する`
        : p.pick === "random"
          ? "ランダムな死体を利用する"
          : "最も近い死体を利用する") + p.value,
  whileOnYourBarAHealthFights: (p) =>
    `バーにある間、${p.name}（ヘルス${p.companionHealth}）があなたと共に戦う`,
  disabledForAfterUse: (p) => `使用後${seconds(p.disabledAfterUseSeconds)}間使用不能`,
  takeAllConditionsFromYourAlliesWith: () =>
    "味方の状態異常をすべて、それぞれ残り時間のまま自分に移す",
  hitOrMiss: (p) => `${p.text}（命中、ミスを問わない）`,
  eliteFlash: (p) =>
    `${p.elite ? "エリート" : ""}${p.flash ? "フラッシュ" : ""}${TYPE_TEXT[p.type]}`,
  moraleBoost: (p) =>
    p.rechargesOnMoraleBoost === true ? "モラルブースト" : seconds(p.rechargeSeconds),
  hexHexesS2: (p) => spaced(p.kind),
} satisfies DescribeWords as DescribeWords;
