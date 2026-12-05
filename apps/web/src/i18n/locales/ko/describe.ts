import { EN_WORDS, type DescribeWords } from "@vibewars/game-core";

type Words = DescribeWords;
type Category = Parameters<Words["categoryNoun"]>[1];
type Weapon = Parameters<Words["whileWielding"]>[0]["weapon"];
type DamageKind = Parameters<Words["typeWord"]>[0];
type ChainKind = keyof Words["chainRoleText"];
type SkillKind = keyof Words["typeText"];
type TriggerEvent = keyof Words["triggerWhen"];

/*
 * Korean descriptions say a line as a short tooltip phrase, the way the
 * combat log does ("에너지 5 획득"): nouns and numbers, a verb ending in a
 * noun form (-함, -음, -됨). A trigger phrase is a verb in its plain form
 * ("주문을 시전하다"), conjugated where it lands ("시전할 때마다"); a
 * condition ends in "-면" ("대상이 이동 중이면"). Particles follow the
 * word before them: 이/가, 을/를, 은/는, (으)로.
 */

/** `text` without the marks a scaled number travels in ("\u0001attr\u0001n\u0002"). */
function bare(text: string): string {
  const parts = text.split("\u0001");
  let out = parts[0] ?? "";
  for (let index = 2; index < parts.length; index += 2) {
    out += parts[index] ?? "";
  }
  return out.replaceAll("\u0002", "");
}

const HANGUL_FIRST = 0xac00;
const HANGUL_LAST = 0xd7a3;
const TRAILING = /[\s)\]"'”’»…:;,.!?×]+$/u;

/** The final consonant a digit is read with: 일, 삼, 육, 칠, 팔 and every 0 (영, 십, 백…) have one. */
const DIGIT_FINAL: Readonly<Record<string, number>> = {
  "0": 21,
  "1": 8,
  "2": 0,
  "3": 16,
  "4": 0,
  "5": 0,
  "6": 1,
  "7": 8,
  "8": 8,
  "9": 0,
};

/** The final consonant (받침) of the last syllable `text` is read with; 0 for none. */
function finalOf(text: string): number {
  const word = bare(text).replace(TRAILING, "");
  const last = word.charAt(word.length - 1);
  const code = last.charCodeAt(0);
  if (code >= HANGUL_FIRST && code <= HANGUL_LAST) {
    return (code - HANGUL_FIRST) % 28;
  }
  return DIGIT_FINAL[last] ?? 0;
}

const RIEUL = 8;

function hasFinal(text: string): boolean {
  return finalOf(text) !== 0;
}

/** `word` and its subject particle: "저주가", "인챈트가", "상태이상이". */
function iGa(word: string): string {
  return `${word}${hasFinal(word) ? "이" : "가"}`;
}

/** `word` and its object particle: "저주를", "인챈트를". */
function eulReul(word: string): string {
  return `${word}${hasFinal(word) ? "을" : "를"}`;
}

/** `word` and (으)로: "검으로", "활로", "해머로". */
function euro(word: string): string {
  const final = finalOf(word);
  return `${word}${final === 0 || final === RIEUL ? "로" : "으로"}`;
}

/** `syllable`'s last letter with `final` as its 받침; it must have none. */
function withFinal(text: string, final: number): string {
  const code = text.charCodeAt(text.length - 1);
  if (code < HANGUL_FIRST || code > HANGUL_LAST) {
    return text;
  }
  return `${text.slice(0, -1)}${String.fromCharCode(code - ((code - HANGUL_FIRST) % 28) + final)}`;
}

/** A verb phrase's stem: "시전하다" → "시전하". */
function stemOf(phrase: string): string {
  return phrase.endsWith("다") ? phrase.slice(0, -1) : phrase;
}

/** Verb phrases joined with "또는" said as one: "시전하다 또는 공격하다" → "시전하거나 공격하다". */
function joined(phrase: string): string {
  return phrase.replaceAll("다 또는 ", "거나 ");
}

/** A stem before a noun, yet to happen: "시전할", "받을", "걸". */
function adnominal(stem: string): string {
  const final = finalOf(stem);
  if (final === 0) {
    return withFinal(stem, RIEUL);
  }
  return final === RIEUL ? stem : `${stem}을`;
}

/** "주문을 시전하다" → "주문을 시전할 때". */
function when(phrase: string): string {
  return `${adnominal(stemOf(joined(phrase)))} 때`;
}

/** "주문을 시전하다" → "주문을 시전할 때마다". */
function whenever(phrase: string): string {
  return `${adnominal(stemOf(joined(phrase)))} 때마다`;
}

/** "주문을 시전하다" → "주문을 시전하면". */
function ifVerb(phrase: string): string {
  const stem = stemOf(joined(phrase));
  const final = finalOf(stem);
  return final === 0 || final === RIEUL ? `${stem}면` : `${stem}으면`;
}

/** A condition's stem: "대상이 이동 중이면" → "대상이 이동 중이". */
function conditionStem(text: string): string {
  if (text.endsWith("으면")) {
    return text.slice(0, -2);
  }
  return text.endsWith("면") ? text.slice(0, -1) : text;
}

/** A condition said as "only when": "대상이 넉다운 상태일 때만". */
function onlyWhen(text: string): string {
  return text.endsWith("면") ? `${adnominal(conditionStem(text))} 때만` : text;
}

/** A condition said the other way round: "있으면" ↔ "없으면", "-면" → "-지 않으면". */
function negate(text: string): string {
  if (/(?:이|가) 없으면$/u.test(text)) {
    return text.replace(/없으면$/u, "있으면");
  }
  if (/(?:이|가) 있으면$/u.test(text)) {
    return text.replace(/있으면$/u, "없으면");
  }
  if (text.endsWith("지 않으면")) {
    return ifVerb(`${text.slice(0, -"지 않으면".length)}다`);
  }
  if (/(?:이|가) 아니면$/u.test(text)) {
    return text.replace(/(?:이|가) 아니면$/u, "이면");
  }
  if (text.endsWith("이면")) {
    const noun = text.slice(0, -"이면".length);
    return `${noun}${hasFinal(noun) ? "이" : "가"} 아니면`;
  }
  if (text.endsWith("면")) {
    return `${conditionStem(text)}지 않으면`;
  }
  return `${text}의 반대`;
}

/*
 * A count's amount travels to `composedZeroAloneEachText` as
 * "<amount>UNIT<full>SHORT<short> PER<what> 하나당MAX<max>", so the
 * Korean order, the count before the amount, is said there: "그들에게
 * 걸린 인챈트 하나당 화염 피해 +20". "#" in a unit is where the amount goes.
 */
const UNIT = "\u0003";
const SHORT = "\u0007";
const PER = "\u0004";
const MAX = "\u0005";

/** A unit as a count's amount wears it, said whole and as an addition. */
function unit(full: string, short: string): string {
  return `${UNIT}${full}${SHORT}${short}`;
}

/*
 * A trigger's "when" travels marked to `all`, which every trigger line
 * passes, so a splash's "those near take X when Y", which the composer
 * strings in English order, is said "Y: those near take X" (STRUCK marks
 * who takes it). A status a splash lays travels with COLON before it.
 */
const WHEN_OPEN = "\u000e";
const WHEN_CLOSE = "\u000f";
const STRUCK = "\u0006";
const COLON = "\u0010";

function marked(when: string): string {
  return `${WHEN_OPEN}${when}${WHEN_CLOSE}`;
}

function unmarked(text: string): string {
  return text.replaceAll(WHEN_OPEN, "").replaceAll(WHEN_CLOSE, "").replaceAll(STRUCK, "");
}

/** A per-count's "what" and its cap, out of `forEach`'s marks. */
function splitPer(text: string): readonly [string, string] {
  const [per = "", max = ""] = text.replaceAll(PER, "").split(MAX);
  return [per.trim(), max];
}

/** "X 하나당", or "에너지 1당" when X is already one of it. */
function each(what: string): string {
  return /1(?:초)?$/u.test(what) ? `${what}당` : `${what} 하나당`;
}

/** Categories joined with "또는", said with (이)나: "저주나 인챈트". */
function orList(text: string): string {
  const parts = text.split(" 또는 ").map(categoryWord);
  return parts
    .map((part, index) =>
      index === parts.length - 1 ? part : `${part}${hasFinal(part) ? "이나" : "나"}`,
    )
    .join(" ");
}

function seconds(value: number): string {
  // Whole seconds read better than "2.0초"; fractions keep one decimal.
  return Number.isInteger(value) ? `${String(value)}초` : `${value.toFixed(1)}초`;
}

function identity(text: string): string {
  return text;
}

const CATEGORY: Record<Category, string> = {
  condition: "상태이상",
  hex: "저주",
  enchantment: "인챈트",
  stance: "태세",
  preparation: "준비",
  glyph: "문양",
  shout: "외침",
  chant: "영창",
  echo: "메아리",
  "weapon-spell": "무기 주문",
  item: "아이템 주문",
  form: "형상",
  "skill-effect": "스킬 효과",
  environment: "환경 효과",
};

function category(name: Category): string {
  return CATEGORY[name];
}

/** A category the composer hands over as its id ("weapon-spell") or already said. */
function categoryWord(name: string): string {
  return name in CATEGORY ? CATEGORY[name as Category] : spaced(name);
}

const DAMAGE: Record<DamageKind, string> = {
  slashing: "베기",
  piercing: "관통",
  blunt: "타격",
  fire: "화염",
  cold: "냉기",
  lightning: "번개",
  earth: "대지",
  chaos: "혼돈",
  dark: "암흑",
  holy: "신성",
  shadow: "그림자",
  typeless: "",
};

/** A damage kind as the word before "피해": "화염 ", "물리 ", or nothing. */
function kindOf(type: string): string {
  const kind = type.trim();
  if (kind === "" || kind === "typeless") {
    return "";
  }
  if (kind === "physical") {
    return "물리 ";
  }
  if (kind === "elemental") {
    return "원소 ";
  }
  return kind in DAMAGE ? `${DAMAGE[kind as DamageKind]} ` : `${kind} `;
}

/** "화염 피해 63": damage of `type`. */
function damageOf(amount: string, type: string): string {
  return `${kindOf(type)}피해 ${amount}`;
}

const TYPE_TEXT: Record<SkillKind, string> = {
  attack: "공격.",
  spell: "주문.",
  enchantment: "인챈트 주문.",
  hex: "저주 주문.",
  signet: "인장.",
  shout: "외침.",
  stance: "태세.",
  preparation: "준비.",
  glyph: "문양.",
  chant: "영창.",
  echo: "메아리.",
  "weapon-spell": "무기 주문.",
  "nature-ritual": "자연 의식.",
  "binding-ritual": "결속 의식.",
  ward: "결계 주문.",
  well: "샘 주문.",
  "item-spell": "아이템 주문.",
  trap: "덫.",
  "pet-attack": "펫 공격.",
  form: "형상.",
  skill: "스킬.",
};

/** A skill type as a word mid-line: "인챈트 주문". */
function typeName(type: SkillKind): string {
  return TYPE_TEXT[type].replace(/\.$/u, "");
}

/** A type's first word: "저주" of "저주 주문.". */
function typeFirstWord(type: SkillKind): string {
  return typeName(type).split(" ")[0] ?? "";
}

/** A skill type id ("weapon-spell") as its word, any other id as its words. */
function spaced(word: string): string {
  return word in TYPE_TEXT ? typeName(word as SkillKind) : word.replaceAll("-", " ");
}

/** The composer's own scope words: "elemental hex" → "원소 저주". */
function scope(text: string): string {
  return text
    .replace(/(?<![\p{L}])elemental(?![\p{L}])/gu, "원소")
    .replace(/(?<![\p{L}])primary(?![\p{L}])/gu, "주");
}

const WEAPON_TEXT: Record<Weapon, string> = {
  axe: "도끼 공격",
  sword: "검 공격",
  hammer: "해머 공격",
  daggers: "단검 공격",
  scythe: "낫 공격",
  spear: "창 공격",
  bow: "활 공격",
  melee: "근접 공격",
};

const NEEDED_WEAPON: Record<Weapon, string> = {
  axe: "도끼",
  sword: "검",
  hammer: "해머",
  daggers: "단검",
  scythe: "낫",
  spear: "창",
  bow: "활",
  melee: "근접 무기",
};

/** "검을 든 동안": the while a weapon is held. */
function wielding(weapon: Weapon): string {
  return `${eulReul(NEEDED_WEAPON[weapon])} 든 동안`;
}

const CHAIN_ROLE: Record<ChainKind, string> = {
  lead: "선행",
  "off-hand": "보조",
  dual: "이중",
};

const TRIGGER_WHEN: Record<TriggerEvent, string> = {
  "bearer-casts-spell": "주문을 시전하다",
  "bearer-attacks": "공격하다",
  "bearer-attack-begins": "공격하다",
  "bearer-uses-skill": "스킬을 사용하다",
  "bearer-applies-hex": "저주를 걸다",
  "bearer-hits": "공격을 적중시키다",
  "bearer-fails-to-hit": "공격을 빗맞히다",
  "bearer-takes-physical-damage": "물리 피해를 받다",
  "bearer-takes-elemental-damage": "원소 피해를 받다",
  "bearer-takes-damage": "피해를 받다",
  "bearer-takes-damage-from-foe": "적에게 피해를 받거나 체력을 흡수당하다",
  "bearer-health-drops-below": "피해로 체력이 기준 아래로 떨어지다",
  "bearer-fatal-damage-negated": "치명적인 피해가 무효화되다",
  "bearer-hit-by-attack": "적의 공격에 맞다",
  "bearer-targeted-by-foe": "적의 주문이나 공격의 대상이 되다",
  "bearer-healed-by-skill": "스킬로 치유받다",
  "bearer-blocks-melee": "근접 공격을 막다",
  "bearer-blocks-projectile": "투사체 공격을 막다",
  "bearer-blocks": "공격을 막다",
  "bearer-interrupted": "차단당하다",
  "bearer-knocked-down": "넉다운되다",
  "bearer-sacrifices-health": "체력을 희생하다",
  "bearer-knockdown-prevented": "넉다운을 막아 내다",
  "bearer-gains-hex-or-enchantment": "저주나 인챈트를 얻다",
  "bearer-gains-enchantment": "인챈트를 얻다",
  "bearer-loses-enchantment": "인챈트를 잃다",
  "bearer-loses-condition": "상태이상을 잃다",
  "bearer-creates-creature": "생물을 만들다",
  "bearer-gains-condition": "새 상태이상에 걸리다",
  "bearer-chant-or-shout-ends": "영창이나 외침이 끝나다",
  "bearer-energy-empty": "에너지가 바닥나다",
  "bearer-energy-drops-empty": "에너지가 0이 되다",
  "source-targets-bearer": "자신의 스킬 대상이 되다",
  "source-bearer-apart": "자신에게서 멀리 떨어지다",
  "bearer-dies": "죽다",
  ends: "끝나다",
  "ends-early": "일찍 끝나다",
  expires: "만료되다",
};

/** A radius table in Korean: the radii are the game's, only the words change. */
function inKorean(
  table: ReadonlyMap<number, string>,
  korean: Readonly<Record<string, string>>,
): ReadonlyMap<number, string> {
  return new Map([...table].map(([radius, english]) => [radius, korean[english] ?? english]));
}

/** Where, before the ones it reaches: "인접한 적", "가청 범위 내의 아군". */
const AREA_TEXT = inKorean(EN_WORDS.areaText, {
  adjacent: "인접한",
  nearby: "근처의",
  "in the area": "범위 내의",
  "in earshot": "가청 범위 내의",
  "in compass range": "나침반 범위 내의",
});

/** Where, as a place: "인접한 곳", "근처". */
const AREA_PLACE = inKorean(EN_WORDS.areaText, {
  adjacent: "인접한 곳",
  nearby: "근처",
  "in the area": "범위 내",
  "in earshot": "가청 범위 내",
  "in compass range": "나침반 범위 내",
});

const AREA_AROUND_TARGET = inKorean(EN_WORDS.areaAroundTarget, {
  "adjacent to it": "대상에 인접한",
  "nearby it": "대상 근처의",
  "in the area around it": "대상 주변 범위 내의",
  "in earshot of it": "대상의 가청 범위 내의",
});

const AREA_AROUND_CREATED = inKorean(EN_WORDS.areaAroundCreated, {
  "adjacent to that creature": "그 생물에 인접한",
  "near that creature": "그 생물 근처의",
  "in earshot of that creature": "그 생물의 가청 범위 내의",
});

/** "인접한" or "240 이내의": a radius before the ones it reaches. */
function areaBefore(radius: number, radius2: string): string {
  return AREA_TEXT.get(radius) ?? `${radius2} 이내의`;
}

/** "인접한 곳" or "240 이내": a radius as a place. */
function areaPlace(radius: number, radius2: string): string {
  return AREA_PLACE.get(radius) ?? `${radius2} 이내`;
}

/** An area the composer already said ("인접한"), or a radius ("240 이내의"). */
function areaOr(area: string | undefined, radius: string): string {
  return area ?? `${radius} 이내의`;
}

const SPLASH_SIDE: Words["splashSide"] = {
  foes: "적",
  "foe-creatures": "적 생물",
  "foe-minions": "적 미니언",
  allies: "아군",
  "non-spirit-allies": "정령이 아닌 아군",
  party: "파티원",
  "own-spirits": "자신의 정령",
  "own-minions": "자신의 다른 미니언",
  "allied-minions": "아군 미니언",
};

const AREA_WHO: Words["areaWho"] = {
  enemies: "적",
  allies: "아군",
  all: "모두",
};

const TARGET_TEXT: Words["targetText"] = {
  self: "자신",
  "single-enemy": "적 하나",
  "single-ally": "아군 하나",
  "single-other-ally": "다른 아군 하나",
  "single-any": "대상 하나",
  "single-dead-ally": "죽은 아군 하나",
  "allied-spirit": "아군 정령 하나",
  "enemy-spirit": "적 정령 하나",
  "enemy-minion": "적의 미니언 하나",
  "own-minion": "자신의 미니언 하나",
  "allied-minion": "아군 미니언 하나",
  "allied-summoned-creature": "아군 소환수 하나",
  "single-ally-not-spirit": "정령이 아닌 아군 하나",
  companion: "자신의 펫",
  "living-companion": "살아 있는 자신의 펫",
};

const NEXT_SKILL_KIND: Words["nextSkillKind"] = {
  "attack-skill": ["공격 스킬", "공격 스킬"],
  spell: ["주문", "주문"],
  hex: ["저주", "저주"],
  signet: ["인장", "인장"],
  "signet-at-foe": ["적을 대상으로 하는 인장", "적을 대상으로 하는 인장"],
  "shout-or-chant": ["외침이나 영창", "외침이나 영창"],
  any: ["스킬", "스킬"],
};

/** A creature a skill makes that is not named after it: a minion, a pet. */
const CREATURE: Readonly<Record<string, string>> = {
  "Bone Fiend": "해골 마귀",
  "Bone Horror": "해골 졸개",
  "Bone Minion": "해골 악령",
  "Flesh Golem": "살점붙은 골렘",
  Fury: "분노의 정령",
  "Jagged Horror": "톱니 졸개",
  "Shambling Horror": "비틀거리는 졸개",
  "Vampiric Horror": "흡혈졸개",
  Wolf: "늑대",
};

const CREATURE_KIND: Readonly<Record<string, string>> = {
  minion: "미니언",
  spirit: "정령",
};

/** What borrows an attribute: "주문", "인장", "정예 스킬". */
function borrower(skillType: string): string {
  return skillType === "elite" ? "정예 스킬" : spaced(skillType);
}

/** "모든 상태이상" or "상태이상 최대 3개": the conditions a transfer moves. */
function conditions(count: string): string {
  return count === "모든" ? "모든 상태이상" : `상태이상 ${count}`;
}

/** "절반" or "25%": a share as GW1 words it. */
function share(fraction: number): string {
  return fraction === 0.5 ? "절반" : `${String(Math.round(fraction * 100))}%`;
}

/** "두 배", "절반" or "160%": a damage-taken multiplier. */
function damageTaken(multiplier: number): string {
  if (multiplier === 2) {
    return "두 배";
  }
  if (multiplier === 0.5) {
    return "절반";
  }
  return `${String(Math.round(multiplier * 100))}%`;
}

/** "스킬 1개", "저주 2개": a count of a category. */
function counted(count: string, name: string): string {
  return count === "all" ? `모든 ${name}` : `${name} ${count}개`;
}

/** "5 스킬", as the composer counts the next skills, said "스킬 5개". */
function counted2(next: string): string {
  const at = next.indexOf(" ");
  const count = next.slice(0, at);
  return at > 0 && (/^\d/u.test(count) || count.startsWith("\u0001"))
    ? `${next.slice(at + 1)} ${count}개`
    : next;
}

/** `who` said as the one who does a thing: "자신이", "대상이". */
function subject(who: string): string {
  return iGa(who);
}

export default {
  capitalize: identity,
  lowerAll: identity,
  spaced,
  typeName,
  typeFirstWord,
  blockAnswerWording: (text) =>
    text.replace(
      /^다음에 (?:자신|대상)이 (.+?)(?:을|를) 막을 때/u,
      (_, what: string) => `막은 것이 ${what}이면`,
    ),
  loseWording: (text, fromSource, bearerIsFoe) =>
    text
      .replace(/^대상 적이 /u, fromSource ? "자신이 " : bearerIsFoe ? "대상이 " : "")
      .replace("대상이 가진 에너지", "자신이 가진 에너지"),
  bearerWording: (text, bearerIsCaster) =>
    text.replace(/^대상이 (.+) 잃음$/u, (_, what: string) =>
      bearerIsCaster ? `자신이 ${what} 잃음` : `대상이 ${what} 잃음`,
    ),
  ifItWording: identity,
  gainWording: (text) => text.replace(/ 치유$/u, "").replace(/^치유 /u, ""),
  loseTargetWording: (text) => text.replace(/^대상이 /u, ""),
  stealsWording: identity,
  returnedWording: (text) => text.replace(/^대상을 부활시킴/u, "부활함"),
  yourMinionsWording: (text) => text.replace(/^자신의 다른 미니언/u, "자신의 미니언"),
  onlyIfWording: (text) => text.replace(/^대상이 /u, "").replace(/^대상에게 /u, ""),
  splashOnlyClause: (condition) => (condition === "" ? "" : ` (${condition})`),
  eachOfWording: (reached, condition) =>
    condition === "" ? reached : `${reached} 각각 (${condition})`,
  requiresWording: onlyWhen,
  requirementWording: onlyWhen,
  requirementLine: (text) => text.replace(/\.$/u, ""),
  anyOfWording: (texts) => {
    if (texts.length === 0) {
      return "절대 아님";
    }
    const last = texts[texts.length - 1] ?? "";
    return [...texts.slice(0, -1).map((text) => `${conditionStem(text)}거나`), last].join(" ");
  },
  allOfWording: (texts) => {
    if (texts.length === 0) {
      return "항상";
    }
    const last = texts[texts.length - 1] ?? "";
    return [...texts.slice(0, -1).map((text) => `${conditionStem(text)}고`), last].join(" ");
  },
  seconds,
  blockedAttacks: { all: "공격", melee: "근접 공격", projectile: "투사체" },
  blockedAttack: { all: "공격", melee: "근접 공격", projectile: "투사체" },
  damageTaken,
  triggerWhen: TRIGGER_WHEN,
  secondPerson: (phrase) => phrase.replace(/^대상의 /u, "자신의 "),
  arrowsWhen: { "bearer-hits": "적중하다", "bearer-fails-to-hit": "빗나가다" },
  chantOrShoutEnds: marked("대상에게 걸린 영창이나 외침이 끝날 때마다"),
  energyEmpty: marked("대상의 에너지가 0이 되면"),
  dropped: marked("드롭 효과"),
  targetsWords: { ally: "아군", "other-ally": "다른 아군", foe: "적" },
  nextSkill: "다음에 대상이 스킬을 사용할 때",
  yourNextSkill: "다음에 자신이 스킬을 사용할 때",
  creates: marked("자신이 생물을 만들 때마다"),
  areaAroundCreated: AREA_AROUND_CREATED,
  nextSkillKind: NEXT_SKILL_KIND,
  lowerFirst: identity,
  aCategory: category,
  negatedText: negate,
  yourCondition: (text) =>
    text
      .replace(/^대상이 /u, "자신이 ")
      .replace(/^대상에게 /u, "자신에게 ")
      .replace(/^대상의 /u, "자신의 ")
      .replace(/^대상을 /u, "자신을 "),
  typeWord: (type) => (type === "typeless" ? "" : ` ${DAMAGE[type]}`),
  splashSide: SPLASH_SIDE,
  auraWho: {
    all: "정령이 아닌 모든 생물",
    allies: "정령이 아닌 아군",
    foes: "정령이 아닌 적",
  },
  groundAnchorText: {
    caster: "자신의 위치에",
    corpse: "그 위치에",
    target: "대상의 위치에",
  },
  share,
  categoryNoun: (_count, name) => category(name),
  weaponText: WEAPON_TEXT,
  chainRoleText: { lead: "선행 공격.", "off-hand": "보조 공격.", dual: "이중 공격." },
  followsText: {
    lead: "선행 공격 뒤에 사용해야 함.",
    "off-hand": "보조 공격 뒤에 사용해야 함.",
    dual: "이중 공격 뒤에 사용해야 함.",
  },
  neededWeapon: NEEDED_WEAPON,
  weaponWord: NEEDED_WEAPON,
  typeText: TYPE_TEXT,
  areaText: AREA_TEXT,
  areaAroundTarget: AREA_AROUND_TARGET,
  targetText: TARGET_TEXT,
  areaWho: AREA_WHO,
  s: () => unit("#초", "+#초"),
  onTarget: () => "대상에게 걸린",
  composedLastsAtBase: (p) => (p.lasts === p.at ? p.base : `${seconds(p.lasts)} (${p.base})`),
  attributes: (p) => `${p.name} 속성`,
  attributes2: () => "속성",
  attributePrimaryS: (p) => (p.scope === "primary" ? "주 속성" : `${scope(p.scope)} 속성`),
  setTo: (p) =>
    `${p.scope}: ${p.rank}(으)로 고정`.replace(
      /(\S+)\(으\)로 고정$/u,
      (_, rank: string) => `${euro(rank)} 고정`,
    ),
  allAttributes: () => "모든 속성",
  toAllAllAttributes: (p) => `${p.value} ${p.amount}`,
  renewedWheneverAChantOrShoutEnds: (p) =>
    `${p.selfOnly ? "자신" : "대상"}에게 걸린 영창이나 외침이 끝날 때마다 갱신됨`,
  renewedWheneverYouCastItCastsA: (p) =>
    `${p.selfOnly ? "자신" : "대상"}이 주문을 시전할 때마다 갱신됨`,
  reappliedWheneverYouCastItCastsA: (p) =>
    `${p.selfOnly ? "자신" : "대상"}이 적에게 주문을 시전할 때마다 다시 걸림`,
  renewedWheneverYouTakeItTakesElemental: (p) =>
    `${p.selfOnly ? "자신" : "대상"}이 원소 피해를 받을 때마다 갱신됨`,
  renewedWheneverAnEnchantmentOnYouIt: (p) =>
    `${p.selfOnly ? "자신" : "대상"}에게 걸린 인챈트가 끝날 때마다 갱신됨`,
  gainAdrenalineFasterSlower: (p) =>
    `아드레날린 획득 속도 ${p.shown} ${p.faster > 0 ? "증가" : "감소"}`,
  onTheBearerExpireFaster: (p) => `보유자에게 걸린 ${p.what}의 지속 시간이 ${p.stat} 빨리 끝남`,
  enchantmentsAndStances: () => "인챈트와 태세",
  enchantments: () => "인챈트",
  stances: () => "태세",
  yourAttacksAgainstItHaveCriticalChance: (p) =>
    `대상에 대한 자신의 공격 치명타 확률 ${p.criticalChanceBonus}%`,
  armorAgainstYourAttacksWhileItHas: (p) =>
    `${p.onlyWhileNoOtherHex ? "다른 저주가 없는 동안 " : ""}자신의 공격에 대한 방어력 ${p.armorModifier}`,
  youTheBearer: (p) => (p.selfOnly ? "자신" : "보유자"),
  endsIfYouEndsIfTheBearer: (p) =>
    p.selfOnly ? `자신이 ${ifVerb(p.phrase)} 끝남` : `보유자가 ${ifVerb(p.phrase)} 끝남`,
  healthDegeneration: (p) => `체력 감소 −${p.healthPips}`,
  healthRegeneration: (p) => `체력 회복 +${p.healthPips}`,
  healthRegenerationForEachEnchantmentOnYou: (p) =>
    `자신에게 걸린 인챈트 하나당 체력 회복 +${p.pips} (최대 ${p.max})`,
  energyDegeneration: (p) => `에너지 감소 −${p.energyPips}`,
  energyRegeneration: (p) => `에너지 회복 +${p.energyPips}`,
  healthLostPerSkill: (p) => `스킬을 사용할 때마다 체력 −${p.amount}`,
  healthRegenerationForEachConditionOnYou: (p) =>
    `자신에게 걸린 상태이상 하나당 체력 회복 ${p.healthPipsPerCondition}`,
  health: () => "체력",
  hex: () => "저주",
  energy: () => "에너지",
  condition: () => "상태이상",
  regenerationForEachOnYou: (p) =>
    `자신에게 걸린 ${categoryWord(p.each)} 하나당 ${p.what} 회복 ${p.pips}`,
  armorWhileWielding: (p) =>
    `${p.weapon === undefined ? "" : `${wielding(p.weapon)} `}방어력 ${p.sign}${p.armorModifier}`,
  armorWhileNotMoving: (p) => `이동하지 않는 동안 방어력 ${p.armorWhileStill}`,
  healthPerSecondWhileMoving: (p) => `이동하는 동안 초당 체력 ${p.healthPerSecondWhileMoving}`,
  healthPerSecond: (p) => `초당 체력 +${p.healthPerSecond}`,
  healthPerSecondMoreInEarshotOf: (p) =>
    `정령의 가청 범위 안에서는 초당 체력 +${p.healthPerSecondNearSpirit} 추가`,
  spellsCastInEarshotOfASpirit: (p) =>
    `정령의 가청 범위 안에서 시전한 주문의 재충전 ${p.faster}% 단축`,
  chanceToDoubleStrikeWhileWielding: (p) =>
    `${p.weapon === undefined ? "" : `${wielding(p.weapon)} `}두 번 공격할 확률 +${p.chance}%`,
  armorNotBelow: (p) => `방어력 −${p.amount} (${p.floor} 미만으로는 내려가지 않음)`,
  movesAtSpeed: (p) => `이동 속도 ${p.speed}%`,
  movesAtSpeedWhileEnchanted: (p) => `인챈트가 걸린 동안 이동 속도 ${p.speed}%`,
  speedBoostsHaveNoEffect: () => "이동 속도 증가 효과가 듣지 않음",
  cannotGainAdrenaline: () => "아드레날린을 얻을 수 없음",
  whenThisEndsYouReturnToWhere: () => "이 효과가 끝나면 시전한 위치로 돌아감",
  whenThisEndsYouShadowStepTo: (p) =>
    `이 효과가 끝나면 이 효과를 건 아군에게 그림자 이동하고, 모든 스킬이 ${p.seconds}초 동안 사용 불가가 됨`,
  ofAttacksMiss: (p) => `공격의 ${p.attackMissChance}%가 빗나감`,
  maximumHealthAtMost: (p) => `최대 체력 −${p.fraction}% (최대 ${p.cap})`,
  maximumHealth: (p) => `최대 체력 +${p.maxHealthBonus}`,
  maximumHealthPerEnchantment: (p) => `인챈트 하나당 최대 체력 +${p.maxHealthBonusPerEnchantment}`,
  maximumEnergy: (p) => `최대 에너지 +${p.maxEnergyBonus}`,
  maximumHealthPerPointOfMaximumEnergy: (p) => `최대 에너지 1당 최대 체력 +${p.per}`,
  yourMinionsDealDamage: (p) => `자신의 미니언이 주는 피해 ${p.minionDamageBonus}`,
  loseMaximumHealthEachTimeAMinion: (p) =>
    `자신의 미니언이 공격을 적중시킬 때마다 최대 체력 ${p.minionHitHealthLossPercent}% 상실`,
  conditionsYouWouldReceiveGoToYour: () =>
    "자신에게 걸릴 상태이상이 대신 가장 가까운 자신의 미니언에게 걸림",
  healing: (p) => `받는 치유 ${p.more ? "+" : "−"}${p.change}`,
  weaponDamage: (p) => `무기 피해 ${p.change}%`,
  dealsDamage: (p) => `주는 피해 ${p.more ? "+" : "−"}${p.change}`,
  noDeathPenalty: () => "사망 페널티 없음",
  whenTheBearerDiesSoDoesIts: () => "보유자가 죽으면 시전자도 죽음",
  alliesYouResurrectReturnWithHealthAnd: (p) =>
    `자신이 부활시킨 아군은 체력 +${p.health}, 에너지 +${p.energy}로 돌아옴`,
  youDieTheBearerDiesWhenIt: (p) =>
    `이 효과가 끝나면 ${p.selfOnly ? "자신" : "보유자"}이 죽음`.replace("보유자이", "보유자가"),
  leavesAnExploitedCorpse: () => "이미 활용된 시체를 남김",
  takeFromPhysicalDamage: (p) => `물리 피해로 받는 피해 ${p.sign}${p.amount}`,
  elementalDamageTakenIsDamage: (p) =>
    `받는 원소 피해가 ${kindOf(p.elementalDamageTakenAs)}피해로 바뀜`,
  physicalDamageTakenIsDamage: (p) =>
    `받는 물리 피해가 ${kindOf(p.physicalDamageTakenAs)}피해로 바뀜`,
  physicalDamageDealtIsDamage: (p) =>
    `주는 물리 피해가 ${kindOf(p.physicalDamageDealtAs)}피해로 바뀜`,
  elementalDamageDealtIsDamage: (p) =>
    `주는 원소 피해가 ${kindOf(p.elementalDamageDealtAs)}피해로 바뀜`,
  takeFromSpiritsAttacks: (p) => `정령의 공격으로 받는 피해 ${p.damageFromSpiritAttacks}`,
  attacksAttacksDealDamage: (p) =>
    `${p.weapon === undefined ? "공격" : WEAPON_TEXT[p.weapon]}이 ${kindOf(p.attackDamageType)}피해를 줌`,
  attacksHaveArmorPenetration: (p) => `공격의 방어력 관통 ${p.attackArmorPenetration}%`,
  attacksAttacksDealLessMoreDamage: (p) =>
    `${p.weapon === undefined ? "공격" : WEAPON_TEXT[p.weapon]}의 피해 ${p.amount} ${p.delta < 0 ? "감소" : "증가"}`,
  and: () => " 및 ",
  immuneToAnd: (p) => `${p.names}에 면역`,
  setOnFire: () => "화상",
  or: () => " 또는 ",
  cannotBeOr: (p) => `${orList(p.names)}에 걸리지 않음`,
  attacksFromAttacks: (p) =>
    `${p.adrenalineGainFasterFrom === "attacks" ? "공격으로 얻는 " : ""}${p.adrenalineGain}`,
  yourEliteEliteSkillSUse: (p) => `자신의 ${borrower(p.skillType)}에 ${p.name} 랭크가 적용됨`,
  uses: (p) => borrower(p.skillType),
  sUse: (p) => `${borrower(p.skillType)} ${p.uses}개`,
  yourNext: (p) => `자신의 다음 ${p.next}에 ${p.name} 랭크가 적용됨`,
  spellsTakeAsLongToCast: (p) => `주문 시전 시간 ${p.castTimeMultiplier}배`,
  skillsButAttacksTakeAsLongTo: (p) =>
    `공격을 제외한 스킬의 발동 시간 ${p.skillActivationMultiplier}배`,
  spellsAreInterruptedByAttacks: () => "공격을 받으면 주문이 차단됨",
  slowerFaster: (p) => (p.attackDurationMultiplier > 1 ? "느려짐" : "빨라짐"),
  attacksWhileWielding: (p) =>
    `${p.weapon === undefined ? "" : `${wielding(p.weapon)} `}공격 속도 ${p.change}% ${p.way}`,
  conditionsYouApplyLastLongerWhileWielding: (p) =>
    `${p.weapon === undefined ? "" : `${wielding(p.weapon)} `}자신이 거는 상태이상의 지속 시간 ${p.longer}% 증가`,
  enchantmentsYouMaintainCostTheUpkeep: (p) =>
    `자신이 유지하는 인챈트의 유지 비용 ${p.upkeepMultiplier}배`,
  spellsThatCauseOvercastCauseMoreAs: (p) =>
    `과부하를 일으키는 주문은 시전을 마칠 때 과부하 ${p.overcastSurcharge} 추가`,
  arrowsMoveAsFast: (p) => `화살 속도 ${p.projectileSpeedMultiplier}배`,
  cannotCastSpells: () => "주문을 시전할 수 없음",
  cannotAttack: () => "공격할 수 없음",
  cannotUseResurrectionSkills: () => "부활 스킬을 사용할 수 없음",
  cannotBeTheTargetOfEnemySpells: (p) =>
    p.whileCasting
      ? "주문을 시전하는 동안 적 주문의 대상이 될 수 없음"
      : "적 주문의 대상이 될 수 없음",
  cannotBeTheTargetOfSpells: () => "주문의 대상이 될 수 없음",
  hostileSpellsTargetingYouFail: () => "자신을 대상으로 한 적대 주문이 실패함",
  attacksAgainstYouMiss: () => "자신에 대한 공격이 빗나감",
  strippedOfAllEnchantmentsAndCannotBe: () => "모든 인챈트가 제거되고 인챈트를 받을 수 없음",
  cannotBeTheTargetOfEnchantments: () => "인챈트의 대상이 될 수 없음",
  cannotUseShoutsOrChants: () => "외침이나 영창을 사용할 수 없음",
  cannotUseSignets: () => "인장을 사용할 수 없음",
  cannotBlockItsCasterSAttacks: () => "시전자의 공격을 막을 수 없음",
  cannotBeBlockedByBlindedFoes: () => "실명 상태의 적이 막을 수 없음",
  cannotBlock: () => "막을 수 없음",
  renewedForSecondsIfMovingAsIt: (p) => `끝날 때 이동 중이면 ${p.renewsWhileMoving}초 동안 갱신됨`,
  cannotBeKnockedDown: () => "넉다운되지 않음",
  cannotBeKnockedDownByAFoe: () => "적에게 넉다운되지 않음",
  endsIfItPreventsAKnockdown: () => "넉다운을 막으면 끝남",
  youDoNotSufferExtraDamageFrom: () => "치명타 공격으로 추가 피해를 받지 않음",
  cannotLandCriticalHits: () => "치명타를 낼 수 없음",
  immuneToCriticalHits: () => "치명타에 면역",
  spellsHaveDoubleTheDivineFavorBonus: (p) => `${p.attribute} 주문의 신의 은총 보너스 두 배`,
  attackSkillAttackSkills: (p) =>
    p.attackSkillsOnly === true
      ? "공격 스킬"
      : { all: "공격", melee: "근접 공격", projectile: "투사체" }[p.against],
  whileBelowHealth: (p) => ` (체력이 ${p.blockBelowHealth}% 미만인 동안)`,
  whileUnderOr: (p) => ` (${orList(p.value)}에 걸린 동안)`,
  fromFoesUnderOr: (p) => ` (${orList(p.value)}에 걸린 적의 공격)`,
  whileAttacking: (p) => (p.blockWhileAttacking ? " (공격하는 동안)" : ""),
  blocksTheNextChanceToBlock: (p) =>
    p.once
      ? `다음 ${eulReul(p.what)} 막음${p.attacker}${p.below}${p.under}${p.attacking}`
      : `${p.chance}% 확률로 ${eulReul(p.what)} 막음${p.attacker}${p.below}${p.under}${p.attacking}`,
  within: (p) => AREA_TEXT.get(p.radius) ?? `${p.radius2} 이내의`,
  alliesTo: (p) => `${p.bearer}에게 ${p.around} 아군: ${p.status}`,
  whileWielding: (p) => ` (${wielding(p.weapon)})`,
  whileHoldingAWeaponOtherThan: (p) => ` (${NEEDED_WEAPON[p.not]} 이외의 무기를 든 동안)`,
  againstFoesThatAreNotMoving: (p) =>
    p.criticalChanceBonusVersus === undefined ? "" : " (이동하지 않는 적 상대)",
  criticalChance: (p) => `치명타 확률 ${p.chance}%${p.holding}${p.versus}`,
  gainEnergyPerCriticalHit: (p) => `치명타마다 에너지 ${p.energyPerCritical} 획득`,
  wheneverYouSuccessfullyLandACriticalHit: (p) =>
    `치명타를 적중시킬 때마다 체력 ${p.healthPerCritical} 획득`,
  refreshesEveryTimeYouLandACritical: () => "치명타를 적중시킬 때마다 갱신됨",
  theNextTimeYouLandACritical: (p) =>
    p.endsWhenFired ? "다음에 치명타를 적중시킬 때" : "치명타를 적중시킬 때마다",
  with: (p) =>
    p.weapon === undefined ? p.critical : `${euro(NEEDED_WEAPON[p.weapon])} ${p.critical}`,
  removeStatusFromYourTarget: (p) =>
    p.kind === "remove-status" ? `${p.when}: 자신의 대상에게서 ${p.text}` : `${p.when}: ${p.text}`,
  ifOneIsRemovedYouLoseEnergy: (p) =>
    `하나가 제거되면 에너지 ${p.energyIfRemoved}을(를) 잃거나 이 효과가 끝남`.replace(
      /에너지 (\S+)을\(를\)/u,
      (_, amount: string) => `에너지 ${eulReul(amount)}`,
    ),
  endsAfterIncomingAttackS: (p) => `공격을 ${p.endsAfterAttacks}회 받으면 끝남`,
  endsAfterYourNextAttackSHit: (p) =>
    `다음 공격 ${p.endsAfterAttackCount}회 뒤에 끝남 (적중, 빗나감, 막힘 모두 포함)`,
  noEffectWhileUnderOr: (p) => `${orList(p.suppressedWhileUnder)}에 걸린 동안 효과 없음`,
  yourNextAttackSCannotBeBlocked: (p) =>
    `자신의 다음 공격 ${p.unblockableAttacks}회는 막을 수 없음`,
  attacksCannotBeBlocked: (p) =>
    `${p.weapon === undefined ? "공격" : WEAPON_TEXT[p.weapon]}을 막을 수 없음`,
  whileYouWieldAnAWeapon: (p) => `${kindOf(p.weaponDamage)}무기를 든 동안 ${p.hit}`,
  forEachEnchantmentRemovedSCasterLoses: (p) =>
    `${p.name} 인챈트가 하나 제거될 때마다 ${p.name2}의 시전자가 최대 체력 ${p.percentOfMax}% 상실`,
  with2: (p) => (p.weapon === undefined ? "" : ` (${euro(NEEDED_WEAPON[p.weapon])})`),
  endsAfterHitS: (p) => `${p.count}회 적중 후 끝남${p.how}`,
  spellSpells: (p) => (p.one ? "주문" : `주문 ${p.count}개`),
  yourNextCostsCostLessEnergy: (p) =>
    `자신의 다음 ${counted2(p.next)}의 에너지 소모 ${p.costReduction} 감소`,
  yourNextRechargesRechargeFaster: (p) =>
    `자신의 다음 ${counted2(p.next)}의 재충전 ${p.rechargeFaster}% 단축`,
  forYourNext: (p) => `자신의 다음 ${counted2(p.next)}에 적용`,
  theirProjectilesMoveAsFast: (p) => `투사체 속도 ${p.projectileSpeedMultiplier}배`,
  noOvercast: () => "과부하 없음",
  spreadsToAdjacentCombatants: () => "인접한 전투원에게 퍼짐",
  nextAttackSkillDamage: (p) => `다음 공격 스킬: ${p.condition}: 피해 +${p.more}`,
  attacks: () => "공격하다",
  makesAMeleeAttack: () => "근접 공격을 하다",
  moves: () => "이동하다",
  takesDamage: (p) => `받는 피해 ${p.damageTakenMultiplier}`,
  takesDamageFromTheNextAttack: (p) =>
    `다음 공격으로 받는 피해 ${damageTaken(p.attackDamageTakenMultiplier)}`,
  damageTaken2: (p) => `받는 피해 −${p.damageReduction}`,
  damageTakenPerRankOfAtMost: (p) =>
    `받는 피해 −${p.now} (${p.attribute} 랭크당 ${p.perRank}, 최대 ${p.max})`,
  damageTakenMoreEachHit: (p) => `받는 피해 −${p.step}, 적중할 때마다 ${p.step}씩 추가`,
  theNextHitDealsLessDamage: (p) => `다음 적중의 피해 ${p.nextDamageReduction} 감소`,
  damageTakenWhileCastingS: (p) => `${spaced(p.skillType)} 시전 중 받는 피해 −${p.amount}`,
  lessDamage: (p) => `받는 ${kindOf(p.type)}피해 ${p.value}% 감소`,
  lessDamageFromFoesWithAHex: (p) => `${p.name} 저주에 걸린 적에게 받는 피해 ${p.fraction}% 감소`,
  lessDamageFromFoesSufferingFrom: (p) => `${p.name}에 걸린 적에게 받는 피해 ${p.fraction}% 감소`,
  damageTakenFromFoesWithLessHealth: (p) =>
    `체력이 더 적은 적에게 받는 피해 −${p.damageReductionFromWeakerFoe}`,
  damageTakenFromFoesWithACondition: (p) =>
    `상태이상에 걸린 적에게 받는 피해 −${p.damageReductionFromConditionedFoe}`,
  lessDamageFromSpells: (p) => `주문으로 받는 피해 ${p.less}% 감소`,
  damageOverInASecondIsHealed: (p) =>
    `1초 동안 ${p.cap}을(를) 넘는 피해는 치유됨`.replace(/(\S+)을\(를\)/u, (_, cap: string) =>
      eulReul(cap),
    ),
  physicalItsPhysicalDamageTheDamageIt: (p) =>
    p.from === "physical" ? "받는 물리 피해" : "공격으로 받는 피해",
  whichTakesLessOfIt: (p) => `, 시전자는 그 피해를 ${p.reduction} 덜 받음`,
  goesToItsCaster: (p) =>
    `${p.hits}의 ${share(p.fraction)}${p.fraction === 0.5 ? "이" : "가"} 시전자에게 전가됨${p.less}`,
  theDamageYouTakeGoesToYour: (p) =>
    `자신이 받는 피해의 ${share(p.redirectsDamageToMinion)}${p.redirectsDamageToMinion === 0.5 ? "이" : "가"} 가장 가까운 자신의 미니언에게 전가됨`,
  damageFromASingleHitIsCapped: (p) =>
    `한 번의 적중으로 받는 피해가 최대 체력의 ${p.maxDamageFractionPerHit}%로 제한됨`,
  eachHitItCapsCostsTheCaster: (p) =>
    `피해를 제한할 때마다 시전자의 에너지 ${p.casterEnergyPerReduction} 소모, 시전자가 지불할 수 없으면 끝남`,
  damageFromASingleAttackIsCapped: (p) =>
    `한 번의 공격으로 받는 피해가 최대 체력의 ${p.attackDamageCapFraction}%로 제한됨`,
  lifeStolen: (p) => `흡수당하는 체력 −${p.lifeStealReduction}`,
  yourHealthSacrificesAreLarger: (p) => `자신이 희생하는 체력 ${p.sacrificeMultiplier}% 증가`,
  knockdownsLastAtLeastS: (p) => `넉다운이 최소 ${p.knockdownMinSeconds}초 지속됨`,
  itsSpiritLosesHealthEachTime: (p) => `그때마다 해당 정령의 체력 ${p.sourceLosesHealth} 감소`,
  reappliedAsItWouldEndWhileYou: (p) =>
    `${p.selfOnly ? "자신" : "대상"}에게 다른 저주가 있으면 끝날 때 다시 걸림`,
  chantsAndShoutsLastLongerOnIt: (p) => `대상에게 걸린 영창과 외침의 지속 시간 ${p.longer}% 증가`,
  attacksDealLessMoreDamage: (p) =>
    `공격 피해 ${p.attackDamageDelta} ${p.attackDamageDelta2 < 0 ? "감소" : "증가"}`,
  movesFaster: (p) => `이동 속도 ${p.moveSpeedMultiplier}% 증가`,
  healthRegenerationDegeneration: (p) =>
    `체력 ${p.healthPips2 > 0 ? "회복" : "감소"} ${p.healthPips}`,
  armor: (p) => `방어력 ${p.armorModifier}`,
  attacksFaster: (p) => `공격 속도 ${p.value}% 증가`,
  aOr: (p) => p.categories,
  listComma: () => ", ",
  whileUnderOr2: (p) => `${orList(p.under)}에 걸린 동안: ${p.gains}`,
  once: () => "1",
  times: (p) => p.stat,
  endsAfterItTakesEffect: (p) => `${p.times}회 발동하면 끝남`,
  theNextHexFailsAndItsCaster: (p) =>
    `다음 저주가 실패하고, 그 시전자는 피해 ${p.damage}을(를) 받음`.replace(
      /피해 (\S+)을\(를\)/u,
      (_, damage: string) => `피해 ${eulReul(damage)}`,
    ),
  theNextSpellItCastsAtFoe: (p) =>
    `대상이 다음에 ${p.on === "foe-targeted" ? "적" : "아군"}에게 시전하는 주문이 실패함: ${p.what}`,
  theNextTouchSkillsUsedAgainstYou: (p) =>
    `자신에게 사용되는 다음 접촉 스킬 ${p.failsFoeTouchSkills}개가 실패함`,
  foesWithinFoes: (p) => (p.area === undefined ? `${p.radius} 이내의 적` : `${p.area} 적`),
  moreEachSecond: (p) => `, 매초 ${p.growth}씩 증가`,
  eachSecondItAndTakeDamage: (p) =>
    `매초 ${p.hitsBearer ? "대상과 " : ""}${p.foes}이 ${damageOf(p.damage, p.kind)}을 받음${p.more}`.replace(
      /피해 (\S+)을 받음/u,
      (_, amount: string) => `피해 ${eulReul(amount)} 받음`,
    ),
  second: () => "1초",
  seconds2: (p) => `${p.every}초`,
  everySecondSeconds: (p) => `${p.value}마다: ${p.what}`,
  itsSpiritLosesHealthForEachOne: (p) =>
    `피해를 입은 대상 하나당 해당 정령의 체력 ${p.amount} 감소`,
  itsSpiritLosesHealthForEachOne2: (p) => `치유된 대상 하나당 해당 정령의 체력 ${p.amount} 감소`,
  everyAttack: () => "모든 공격",
  theNextAttack: () => "다음 공격",
  theNextAttacks: (p) => `다음 공격 ${p.times}회`,
  typelessAsDamage: (p) => (p.type === "typeless" ? "" : ` (${DAMAGE[p.type]} 피해로)`),
  ofTheDamageOfThatHitIt: (p) =>
    `대상에게 적중한 ${p.attacks} 피해의 ${p.share}%가 공격자에게 되돌아감${p.kind} (최대 ${p.max})`,
  eachAttackItLandsHasAChance: (p) =>
    `대상이 적중시킨 공격마다 ${p.chance}% 확률로 그 피해를 대신 자신이 받음 (최대 ${p.max})`,
  theNextDamageOrLifeStealHeals: (p) =>
    `다음 피해나 체력 흡수가 대신 그만큼 치유함 (최대 ${p.reversesNextDamage})`,
  theNextDamageIsNegatedAndIts: (p) =>
    `다음 피해가 무효화되고, 그 피해를 준 쪽이 대신 그만큼 받음 (최대 ${p.cap})`,
  meleeAttacksNeitherHitNorFailTo: (p) =>
    `근접 공격이 적중하지도 빗나가지도 않고, 대신 각각 피해 ${p.damage}을(를) 줌`.replace(
      /피해 (\S+)을\(를\)/u,
      (_, damage: string) => `피해 ${eulReul(damage)}`,
    ),
  allDamageHealsForThatMuchInstead: (p) => `모든 피해가 대신 그만큼 치유함 (적중당 최대 ${p.cap})`,
  theNextDamageOrLifeStealThat: (p) =>
    `${p.selfOnly ? "자신" : "대상"}을 죽게 할 다음 피해나 체력 흡수가 무효화됨`,
  whenOneAllySIsSpentIt: () => "한 아군의 효과가 다하면 다른 모든 아군의 효과도 끝남",
  gainMoreStrikeStrikesOfAdrenalinePer: (p) =>
    `적중할 때마다 아드레날린 ${p.extraStrikesPerHit}타 추가 획득`,
  skillsRechargeFaster: (p) => `스킬 재충전 ${p.skillRechargeFaster}% 단축`,
  skillsCostMoreLessEnergy: (p) =>
    `스킬의 에너지 소모 ${p.change}% ${p.change2 > 0 ? "증가" : "감소"}`,
  spellsAndBindingRitualsRechargeFaster: (p) => `주문과 결속 의식의 재충전 ${p.faster}% 단축`,
  spellsRechargeFaster: (p) => `주문 재충전 ${p.spellRechargeFaster}% 단축`,
  bindingRitualsRechargeFaster: (p) => `결속 의식 재충전 ${p.faster}% 단축`,
  enchantmentsRechargeFaster: (p) => `${p.name} 인챈트 재충전 ${p.faster}% 단축`,
  hexTheTargetSYour: (p) => (p.category === "hex" ? "대상의" : "자신의"),
  skillsHaveArmorPenetration: (p) => `${p.name} 스킬의 방어력 관통 ${p.pierce}%`,
  yourTheBearerSSkillsCannotBe: (p) => `${p.selfOnly ? "자신" : "보유자"}의 스킬이 차단되지 않음`,
  theNextTimeYouWouldBeInterrupted: () => "다음에 차단당할 때 차단되지 않음",
  youCannotBeInterruptedEachTimeYou: (p) =>
    `차단당하지 않음. 차단당할 때마다 에너지 ${p.amount}을(를) 잃거나 이 효과가 끝남`.replace(
      /에너지 (\S+)을\(를\)/u,
      (_, amount: string) => `에너지 ${eulReul(amount)}`,
    ),
  youCannotBeInterruptedEachTimeYou2: (p) =>
    `차단당하지 않음. 차단당할 때마다 ${p.profession} 인챈트 하나를 잃거나 이 효과가 끝남`,
  conditionsOnExpireFaster: (p) => `${p.bearer}에게 걸린 상태이상이 ${p.faster} 빨리 끝남`,
  hexesOnExpireFaster: (p) => `${p.bearer}에게 걸린 저주가 ${p.faster}% 빨리 끝남`,
  theNextHexOnLastsLonger: (p) =>
    `${p.bearer}에게 걸리는 다음 ${p.of === "" ? "" : `${scope(p.of)} `}저주의 지속 시간 ${p.longer} 증가`,
  hexesCastOnTakeAsLongTo: (p) => `${p.bearer}에게 거는 저주의 시전 시간 ${p.times}배`,
  otherAlliesSpellsOnTakeAsLong: (p) =>
    `다른 아군이 ${p.bearer}에게 거는 주문의 시전 시간 ${p.times}배`,
  yourSpellsOnTakeAsLongTo: (p) => `자신이 ${p.bearer}에게 거는 주문의 시전 시간 ${p.times}배`,
  enchantmentsCastOnCostLessEnergyMinimum: (p) =>
    `${p.bearer}에게 거는 인챈트의 에너지 소모 ${p.less} 감소 (최소 1)`,
  hitsWithAnAttack: () => "공격을 적중시키다",
  failsToHit: () => "공격을 빗맞히다",
  hitsWithAnAttackSkill: () => "공격 스킬을 적중시키다",
  skillEffectEndsIfYouUseA: (p) =>
    p.selfOnly || p.category === "skill-effect"
      ? "자신이 스킬을 사용하면 끝남"
      : "보유자가 스킬을 사용하면 끝남",
  endsIfYouUseAnAdrenalSkill: () => "아드레날린 스킬을 사용하면 끝남",
  endsIfYouUseANonAdrenal: () => "아드레날린 스킬이 아닌 스킬을 사용하면 끝남",
  endsIfYouUseANonSkill: (p) => `${iGa(spaced(p.kind))} 아닌 스킬을 사용하면 끝남`,
  endsIfYouUseAnAttackSkill: () => "공격 스킬을 사용하면 끝남",
  endsIfYouUseASkillOn: () => "대상에게 스킬을 사용하면 끝남",
  endsIfYouUseASkillThat: (p) => `${iGa(p.NEXT_SKILL_KIND)} 아닌 스킬을 사용하면 끝남`,
  hexHexedEnchanted: (p) => (p.category === "hex" ? "저주" : "인챈트"),
  becomesOr: (p) => `${orList(p.gained)}에 걸리다`,
  theBearerIsDestroyedWhenItExpires: () => "만료되면 보유자가 파괴됨",
  theMinionsYouItTookBecomeMasterless: (p) =>
    `끝나면 ${p.selfOnly ? "자신" : "대상"}이 빼앗은 미니언은 주인이 없어짐`,
  whenTheBearerDiesRisesWhereIt: (p) =>
    p.masterless === true
      ? `보유자가 죽으면 쓰러진 자리에서 ${p.stands}이(가) 주인 없이 일어남`.replace(
          /(\S+)이\(가\) 주인/u,
          (_, who: string) => `${iGa(who)} 주인`,
        )
      : `죽으면 그 자리에서 ${p.stands}이(가) 일어남`.replace(
          /(\S+)이\(가\) 일어남/u,
          (_, who: string) => `${iGa(who)} 일어남`,
        ),
  composedKindBoundWhenOn: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.on],
  endsIfItEndsIfYou: (p) =>
    p.onFoe ? `대상이 ${ifVerb(p.when)} 끝남` : `자신이 ${ifVerb(p.when)} 끝남`,
  all: (p) => {
    const struck = new RegExp(`^(.*)${STRUCK} (.*?) ${WHEN_OPEN}(.*)${WHEN_CLOSE}$`, "su");
    const text = unmarked(
      p.text.replace(
        struck,
        (_, who: string, dealt: string, at: string) => `${at} ${who} ${eulReul(dealt)} 받음`,
      ),
    )
      .replaceAll(`, ${COLON}`, ", ")
      .replaceAll(` ${COLON}`, ": ")
      .replaceAll(COLON, "");
    return p.once && p.against === "all"
      ? text.replace(/^다음에 (?:자신|대상)이 (.+?)(?:을|를) 막을 때/u, "막은 것이 $1이면")
      : text;
  },
  whileHoldingAnItem: (p) =>
    p.onlyWhileHoldingItem && !p.holdingSaid ? `아이템을 든 동안 ${p.stats}` : p.stats,
  composedIndexText: (p) => p.text,
  listSentence: () => ". ",
  physicalAttacks: (p) =>
    p.weapon !== undefined
      ? `${NEEDED_WEAPON[p.weapon]} 공격`
      : p.physicalOnly
        ? "물리 공격"
        : "공격",
  attackSkillsPhysicalAttacks: (p) =>
    p.attackSkillsOnly
      ? `${p.weapon === undefined ? "" : `${NEEDED_WEAPON[p.weapon]} `}공격 스킬`
      : p.value,
  foesYourHitGetFor: (p) =>
    `자신의 ${p.attacks}에 맞은 적이 ${p.durationSeconds} 동안 ${p.statusName}에 걸림`,
  foesYourHitTake: (p) => `자신의 ${p.attacks}에 맞은 적이 ${eulReul(p.riderDamage)} 받음`,
  foesYourHitLose: (p) =>
    `자신의 ${p.attacks}에 맞은 적이 ${counted(p.count, category(p.category))}를 잃음`.replace(
      /개를 잃음$|(\S+)를 잃음$/u,
      (match) => (match.startsWith("개") ? "개를 잃음" : match),
    ),
  andSoDoFoesAdjacentToThem: (p) => `${p.pop}, 그 적에 인접한 적도 마찬가지`,
  stealUpToHealth: (p) => `${p.attacks}이 체력을 최대 ${p.amount} 흡수함`,
  yourPetSAttacksHealYouFor: (p) => `자신의 펫이 공격할 때마다 자신의 체력 ${p.amount} 회복`,
  yourInterruptFoesTheyHit: (p) => `자신의 ${p.attacks}이 맞힌 적을 차단함`,
  your: (p) => `자신의 ${p.attacks}: ${p.text}`,
  attackSkillsPhysicalAttacks2: (p) =>
    p.attackSkillsOnly
      ? `${p.weapon === undefined ? "" : `${NEEDED_WEAPON[p.weapon]} `}공격 스킬`
      : `${p.weapon === undefined ? "물리" : NEEDED_WEAPON[p.weapon]} 공격`,
  foesThatBlockYourGetFor: (p) =>
    `자신의 ${p.attacks}을 막은 적이 ${p.durationSeconds} 동안 ${p.statusName}에 걸림`,
  foesThatBlockYour: (p) => `자신의 ${p.attacks}을 막은 적: ${p.text}`,
  damage: (p) => damageOf(p.amount, p.type),
  physical: () => "physical",
  elemental: () => "elemental",
  armor2: () => "방어력",
  listSpace: () => " ",
  listColon: () => ": ",
  fullStop: () => ".",
  againstProjectileAttacks: (p) => {
    const typed = /^(\S+) (.*?)\s*방어력$/u.exec(p.text);
    if (typed === null) {
      return p.text;
    }
    const kinds = (typed[2] ?? "")
      .split(" ")
      .filter((kind) => kind !== "")
      .map((kind) => kindOf(kind).trim())
      .join(" ");
    const against = p.projectile
      ? "투사체 공격에 대한 "
      : kinds === ""
        ? ""
        : `${kinds} 피해에 대한 `;
    return `${against}방어력 ${typed[1] ?? ""}`;
  },
  thatAllyIsHealedFor: (p) => `그 아군의 체력 ${p.amount} 회복`,
  youLoseItsCasterLoses: (p) => (p.bearerIsCaster ? "자신이" : "시전자가"),
  energy2: (p) => `${p.who} 에너지 ${p.amount} 잃음`,
  orSpell: (p) => `${p.value} 주문`,
  wheneverYouCastItCastsAnA: (p) =>
    `${p.bearerIsCaster ? "자신" : "대상"}이 아군에게 ${scope(p.spell)}을(를) 시전할 때마다, ${p.value}`.replace(
      /(\S+)을\(를\) 시전/u,
      (_, spell: string) => `${eulReul(spell)} 시전`,
    ),
  composedKindBoundWhenEvent: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.event],
  youOrItOr: (p) => (p.bearerIsCaster ? `자신이 ${p.phrases}` : `대상이 ${p.phrases2}`),
  whenItOrOrAtOnce: (p) => (p.length === 0 ? p.death : `${when(p.others)}, 또는 즉시: ${p.death}`),
  whenItOr: (p) => marked(when(p.on)),
  composedBearerIsCaster: (p) =>
    marked(p.bearerIsCaster ? "다음에 자신이 스킬을 사용할 때" : "다음에 대상이 스킬을 사용할 때"),
  theNextTime: (p) => marked(`다음에 ${when(p.doer)}`),
  composedEventWhenOf: (p) =>
    p.event === "bearer-hits"
      ? "적중하다"
      : p.event === "bearer-fails-to-hit"
        ? "빗나가다"
        : p.whenOf,
  wheneverYourArrowsOr: (p) => marked(`자신의 화살이 ${whenever(p.on)}`),
  wheneverOnACreatureWithLessHealth: (p) =>
    marked(
      p.victimHasLessHealth === undefined
        ? whenever(p.doer)
        : `체력이 더 적은 생물을 상대로 ${whenever(p.doer)}`,
    ),
  and2: () => ", 그리고 ",
  andAnd: (p) => (p.when === undefined ? p.each : `${p.when}: ${p.each}`),
  youItAnd: (p) => `${p.when}: ${p.bearerIsCaster ? "자신" : "대상"}과 ${p.answer}`,
  youAndAllPartyMembersAreHealed: (p) => `드롭 효과: 자신과 모든 파티원의 체력 ${p.healed} 회복`,
  composedWhat: (p) => `드롭 효과: ${p.what}`,
  meleeHitsWithAMeleeAttackHits: (p) =>
    p.weapon === "melee" ? "근접 공격을 적중시키다" : `${euro(NEEDED_WEAPON[p.weapon])} 적중시키다`,
  meleeIsHitByAFoeS: (p) =>
    p.weapon === "melee" ? "적의 근접 공격에 맞다" : `적의 ${NEEDED_WEAPON[p.weapon]} 공격에 맞다`,
  with3: (p) => `${euro(NEEDED_WEAPON[p.weapon])} ${TRIGGER_WHEN[p.event]}`,
  youGainEnergy: (p) => `자신이 에너지 ${p.amount} 획득`,
  allYourSkillsAreRecharged: () => "자신의 모든 스킬이 재충전됨",
  yourPartyIsHealedFor: (p) => `자신의 파티의 체력 ${p.amount} 회복`,
  takeDamage: (p) => `${subject(p.upTo)} ${damageOf(p.amount, p.type)} 받음`,
  areHealedFor: (p) => `${p.upTo}의 체력 ${p.amount} 회복`,
  composedUpToText: (p) => `${p.upTo}: ${p.text}`,
  ifTargetFoeDiesWhileHexedWith: (p) =>
    p.bearerIsFoe ? "이 저주에 걸린 대상 적이 죽으면" : "이 인챈트가 걸린 아군이 죽으면",
  and3: (p) => `${p.who} ${p.flatMap}`,
  hasASpellInterrupted: () => "주문이 차단당하다",
  isStruckForDamageWhileUsingA: (p) => `스킬을 사용하는 중에 ${kindOf(p.damageType)}피해를 받다`,
  takesDamageFromAFoe: (p) => `적에게 ${kindOf(p.damageType)}피해를 받다`,
  takesMoreThanDamageFromAFoe: (p) => `적에게 ${p.minDamage}보다 큰 피해를 받다`,
  hasItsHealthDroppedBelowByDamage: (p) => `피해로 체력이 ${p.healthBelow}% 아래로 떨어지다`,
  isMoreThanFromYou: (p) => `자신에게서 ${p.apartBeyond}보다 멀리 떨어지다`,
  hitsWithAAttack: (p) => `${CHAIN_ROLE[p.chainRole]} 공격을 적중시키다`,
  isHitByAnAttackAAttack: (p) =>
    `시전자의 ${p.role === undefined ? "공격" : `${CHAIN_ROLE[p.role]} 공격`}에 맞다`,
  blocksAAttack: (p) =>
    `${p.blocked === "melee" ? "근접" : p.blocked === "projectile" ? "투사체" : p.blocked} 공격을 막다`,
  losesAEnchantment: (p) => `${p.name} 인챈트를 잃다`,
  hex2: (p) => (p.scopeAdjective === "" ? "저주" : `${scope(p.scopeAdjective)} 저주`),
  appliesAnAToAFoe: (p) => `적에게 ${eulReul(p.words)} 걸다`,
  spell: (p) => (p.type === undefined ? "주문" : typeName(p.type)),
  onAllyAnAllyAFoe: (p) => (p.targets === "foe" ? "적에게" : "아군에게"),
  castsAnA: (p) => `${p.on === "" ? "" : `${p.on.trim()} `}${eulReul(scope(p.words))} 시전하다`,
  non: (p) => `${iGa(typeFirstWord(p.notType))} 아닌`,
  elite: () => "정예",
  adrenal: () => "아드레날린",
  skill: () => "스킬",
  isTargetedByYour: (p) => `자신의 ${scope(p.words)}의 대상이 되다`,
  on: (p) =>
    p.targets === undefined
      ? ""
      : `${{ ally: "아군", "other-ally": "다른 아군", foe: "적" }[p.targets]}에게`,
  usesAnA: (p) => `${p.on === "" ? "" : `${p.on.trim()} `}${eulReul(scope(p.words))} 사용하다`,
  health2: (p) => `체력 ${p.amount}`,
  energy3: (p) => `에너지 ${p.amount}`,
  takeDamage2: (p) => `${damageOf(p.amount, p.type)} 받음`,
  loseAllAllS: (p) =>
    p.value === "all"
      ? `모든 ${category(p.category)} 잃음`
      : `${category(p.category)} ${p.value}개 잃음`,
  all2: (p) => `모든 ${p.side}`,
  upTo: (p) => `최대 ${p.maxTargets}명의 ${p.side}`,
  withinOfThatCreature: (p) =>
    `(${(AREA_AROUND_CREATED.get(p.radius) ?? `그 생물의 ${p.radius2} 이내의`).replace(/(?:의|한)$/u, "")}):`,
  gain: (p) => `${p.answer} 회복`,
  youGain: (p) => `${p.when}: ${p.gains ? `자신이 ${p.answers} 획득` : p.answers}`,
  onIt: () => "대상에게 걸린",
  damageOnIt: (p) => {
    const [per, max] = splitPer(p.perCount);
    return p.value === ""
      ? `${per} ${damageOf(p.amount, p.type)}${max}`
      : `${damageOf(p.value.replace(/ \+ $/u, ""), p.type)}, ${per} +${p.amount}${max}`;
  },
  composedWhenWhat: (p) => `${p.when}: ${p.what}`,
  itsAdjacentAllies: () => "대상에 인접한 아군",
  itsAlliesWithin: (p) => `대상 ${p.area ?? `${p.radius} 이내의`} 아군`,
  itsAdjacentAlliesItsAlliesWithin: (p) => (!p.bearerIsFoe ? `${p.foesWithin}${p.only}` : p.value),
  bearerBlocksMeleeMeleeProjectile: (p) => (p.on === "bearer-blocks-melee" ? "근접" : "투사체"),
  whenYouBlockYouAndAlliesAre: (p) => `공격을 막으면 자신과 ${p.area} 아군의 체력 ${p.amount} 회복`,
  eachBlockCostsYouEnergyOrThis: (p) =>
    `막을 때마다 에너지 ${p.amount}을(를) 소모하거나 이 효과가 끝남`.replace(
      /에너지 (\S+)을\(를\)/u,
      (_, amount: string) => `에너지 ${eulReul(amount)}`,
    ),
  youGainEnergyForEachSuccessfulAttack: (p) =>
    `${p.kind} 공격을 막을 때마다 에너지 ${p.amount} 획득`,
  wheneverYouBlockAAttackThisWay: (p) =>
    `이렇게 ${p.kind} 공격을 막을 때마다 공격자가 ${damageOf(p.amount, p.type)} 받음`,
  withinOfYouFoes: (p) => `${AREA_TEXT.get(p.radius) ?? `자신의 ${p.radius2} 이내의`} 적`,
  ifYouBlockAAttackSufferFrom: (p) =>
    `${p.kind} 공격을 막으면 ${p.foes}이 ${p.resolveMagnitudeAtRanks}초 동안 ${p.statusName}에 걸림`,
  ifYouBlockAAttack: (p) => `${p.kind} 공격을 막으면 ${p.foes}: ${p.text}`,
  stealsHealthFromThatFoe: (p) => `그 적에게서 체력 ${p.amount} 흡수`,
  loses: (p) =>
    `${p.count === "all" ? `모든 ${category(p.category)}` : `${category(p.category)} ${p.count}개`} 잃음`,
  itTakesDamage: (p) => `대상이 ${damageOf(p.amount, p.type)} 받음`,
  takeDamage3: (p) => `${subject(p.splashed)} ${damageOf(p.amount, p.type)} 받음`,
  thatAttackIsInterruptedAndAnd: (p) =>
    `${p.when} 그 공격이 차단되고 ${p.hurt.replaceAll(" 받음 및 ", " 받고, ")}`,
  itIsInterruptedAndYouLoseEnergy: (p) =>
    `${p.when} 대상이 차단되고, 자신이 에너지 ${p.amount}을(를) 잃거나 이 효과가 끝남`.replace(
      /에너지 (\S+)을\(를\)/u,
      (_, amount: string) => `에너지 ${eulReul(amount)}`,
    ),
  ofThatSkillSBaseEnergyCost: (p) => `그 스킬의 기본 에너지 소모의 ${p.share}`,
  energy4: (p) => `에너지 ${p.amount}`,
  youAreHealedAreHealedIsHealed: (p) =>
    p.bearerIsCaster && p.length === 0 ? "자신의 체력" : p.bearerIsCaster ? "체력" : "대상의 체력",
  forOfThatSkillSEnergyCost: (p) => `${p.healed}을 그 스킬의 에너지 소모의 ${p.share}만큼 회복`,
  forWord: (p) => `${p.healed} ${p.amount} 회복`,
  plus: () => " + ",
  youGainGainsPlus: (p) => `${p.bearerIsCaster ? "자신이 " : ""}${p.gains} 획득`,
  theNearestOf: (p) => `${p.splashed} 중 가장 가까운 하나`,
  upTo2: (p) => `${p.splashed} 중 최대 ${p.maxTargets}명`,
  itAndLoseEnergy: (p) => `대상과 ${p.others}이 에너지 ${p.amount} 잃음`,
  bearerFoesFoesOtherFoes: (p) => (p.to === "bearer-foes" ? "적" : "다른 적"),
  inTheAreaSufferItToo: (p) => `범위 내의 ${p.who}도 같은 상태이상에 걸림`,
  ifASpellItThatSkill: (p) => (p.spellsOnly ? "주문이면 그 주문이" : "그 스킬이"),
  takesThisSkillSSlotForSeconds: (p) => `${p.which} ${p.seconds}초 동안 이 스킬의 자리를 차지함`,
  youEnterTheSameStance: () => "자신도 같은 태세에 들어감",
  youLoseEnergyOrThisEnds: (p) => `에너지 ${eulReul(p.amount)} 잃거나 이 효과가 끝남`,
  thatAttackIsInterrupted: (p) => `${p.when} 그 공격이 차단됨`,
  takes: (p) => `${p.when} ${eulReul(p.dealt)} 받음`,
  bearerFatalDamageNegatedAnd: (p) =>
    p.on === "bearer-fatal-damage-negated" ? "그리고" : `${p.when},`,
  theFoeWhoDealtItTakesDamage: (p) =>
    `${p.then} 그 피해를 준 적이 ${damageOf(p.amount, p.type)} 받음`,
  thatAttackerIsHealedFor: (p) => `${p.when} 그 공격자의 체력 ${p.amount} 회복`,
  bearerGainsEnchantmentEnchantmentHexOrEnchantment: (p) =>
    p.on === "bearer-gains-enchantment" ? "인챈트" : "저주나 인챈트",
  theCasterOfThatTakesDamage: (p) =>
    `${p.when} 그 ${p.gained}의 시전자가 ${damageOf(p.amount, p.type)} 받음`,
  theHealerTakesDamage: (p) => `${p.when} 치유한 자가 ${damageOf(p.amount, p.type)} 받음`,
  ofThatTarget: (p) => `그 대상의 ${p.upTo}: ${p.what}${p.paid}`,
  healsItsCasterFor: (p) => `${p.when} 시전자의 체력 ${p.amount} 회복`,
  itsCasterGainsEnergy: (p) => `${p.when} 시전자가 에너지 ${p.amount} 획득`,
  theNextSkillYouUseItUses: (p) =>
    `${p.bearerIsCaster ? "자신" : "대상"}이 다음에 사용하는 스킬의 재충전 시간 ${p.seconds}초 증가`,
  itsCasterStealsHealth: (p) => `${p.when} 시전자가 체력 ${p.amount} 흡수`,
  theNearestOfTakes: (p) => `${p.allies} 중 가장 가까운 하나가${STRUCK}`,
  take: (p) => `${iGa(p.allies)}${STRUCK}`,
  upToTake: (p) => `${p.allies} 중 최대 ${p.maxTargets}명이${STRUCK}`,
  composedAlliesText: (p) => `${p.allies}: ${p.text}`,
  onAFoe: (p) => unmarked(p.when).replace(/스킬을 사용할 때마다$/u, "적에게 스킬을 사용할 때마다"),
  adjacentToYou: () => "자신에게 인접한",
  withinAroundYou: (p) => `자신 주변 ${p.area ?? `${p.radius} 이내의`}`,
  otherAdjacentToYouWithinAroundYou: (p) =>
    `${p.value} ${p.includesCentre === true ? "" : "다른 "}${SPLASH_SIDE[p.hits]}`,
  takeDamage4: (p) => `${p.yours} ${subject(p.reached)} ${damageOf(p.amount, p.type)} 받음`,
  composedYoursReachedText: (p) => `${p.yours} ${p.reached}: ${p.text}`,
  composedBearerIsCasterSaid: (p) =>
    p.bearerIsCaster
      ? p.said
          .replace(/^대상이 /u, "자신이 ")
          .replace(/^대상에게 /u, "자신에게 ")
          .replace(/^대상의 /u, "자신의 ")
          .replace(/^대상을 /u, "자신을 ")
      : p.said,
  composedWhenConditionText: (p) => `${p.when}, ${p.condition}: ${p.text}`,
  bearer: (p) => (p.target === "bearer" ? p.bearer : p.text),
  nextAttackSkill: (p) => `다음 공격 스킬: ${p.statusName} ${p.durationSeconds}`,
  nextAttackSkill2: (p) => `다음 공격 스킬: ${p.text}`,
  skillTargetAroundItsTarget: (p) => (p.at === "skill-target" ? " (그 대상 주변)" : ""),
  withYourNext: (p) => `자신의 다음 ${counted2(p.next)}${p.around}: ${p.text}`,
  costsCostEnergy: (p) => `에너지 소모 ${p.energyBase}`,
  costsCostLessEnergy: (p) => `에너지 소모 ${p.energyPercentOff} 감소`,
  costsCostLessEnergyMinimum: (p) => `에너지 소모 ${p.energyDiscount} 감소 (최소 ${p.energyFloor})`,
  costsCostMoreEnergy: (p) => `에너지 소모 ${p.energySurcharge} 증가`,
  castsCastInstantly: () => "즉시 시전됨",
  castsCastFaster: (p) => `시전 속도 ${p.activationMultiplier} 증가`,
  takesTakeAsLongToCast: (p) => `시전 시간 ${p.activationMultiplier}배`,
  castsCastFaster2: (p) => `시전 시간 ${p.activationSecondsLess} 단축`,
  rechargesRechargeFaster: (p) => `재충전 ${p.rechargeFaster} 단축`,
  rechargesRechargeSlower: (p) => `재충전 ${p.rechargeSlower} 지연`,
  lastsLastLongerShorter: (p) =>
    `지속 시간 ${p.durationMultiplier} ${p.durationMultiplier2 > 1 ? "증가" : "감소"}`,
  healsHealLessMoreNotTheDivine: (p) =>
    `치유량 ${p.value} ${p.healMultiplier < 1 ? "감소" : "증가"}${p.sparesDivineFavor ? " (신의 은총 보너스는 제외)" : ""}`,
  isAreNotEasilyInterrupted: () => "쉽게 차단되지 않음",
  overcastYouBy: (p) => `자신에게 과부하 ${p.overcastPerUse}`,
  andAttack: (p) =>
    `${p.chainRoles
      .split(" 및 ")
      .map((role) => (role in CHAIN_ROLE ? CHAIN_ROLE[role as ChainKind] : role))
      .join("·")} 공격`,
  attackSkillSkill: (p) =>
    p.weapon !== undefined
      ? `${NEEDED_WEAPON[p.weapon]} 공격 스킬`
      : p.type === undefined
        ? "스킬"
        : spaced(p.type),
  hexHexesS: (p) => categoryWord(p.kind),
  thatTargetsAFoeThatTargetA: () => "(적 대상)",
  thatTargetsYouThatTargetYou: () => "(자신 대상)",
  halfRanged: () => "반거리",
  notFlashEnchantments: (p) => (p.notFlash ? " (순간 인챈트 제외)" : ""),
  whileHoldingAnItem2: (p) => (p.whileHoldingItem ? "아이템을 든 동안, " : ""),
  nextNext: (p) => (p.one ? `${p.whose} 다음` : `${p.whose} 다음 ${p.uses}회`),
  cannotBeInterrupted: () => "차단되지 않음",
  cannotBeBlocked: () => "막을 수 없음",
  costsLessEnergy: (p) => `에너지 소모 ${p.energyDiscount} 감소`,
  castsInstantly: () => "즉시 시전됨",
  rechargesInstantly: () => "즉시 재충전됨",
  s2: (p) => `${p.value}초`,
  takesSLongerToRecharge: (p) => `재충전 시간 ${p.extraRechargeSeconds} 증가`,
  yourNextAnd: (p) => `자신의 다음 ${p.NEXT_SKILL_KIND}: ${p.does}`,
  youLoseAllEnergyAsItIs: () => "시전할 때 에너지를 모두 잃음",
  youGainOfItsEnergyCost: (p) =>
    `그 에너지 소모의 ${p.energyGainOfCost}를 얻음`.replace(
      /(\S+)를 얻음$/u,
      (_, part: string) => `${eulReul(part)} 얻음`,
    ),
  itRechargesFaster: (p) => `그 스킬의 재충전 ${p.fraction}% 단축`,
  rechargesInstantly2: (p) => `${iGa(p.name)} 즉시 재충전됨`,
  forYourNextSkill: () => "자신의 다음 스킬에 적용",
  ifItIsAAnd: (p) =>
    `${categoryWord(p.kind)}이면 ${p.does}`.replace(/^(\S+)이면/u, (_, kind: string) =>
      hasFinal(kind) ? `${kind}이면` : `${kind}면`,
    ),
  suffer: (p) => `${COLON}${p.sufferedWhat}`,
  forWord2: (p) => `${p.statusName} ${p.durationSeconds} (${p.status})`,
  a: (p) => `${p.owners} ${categoryWord(p.category)}`,
  ifItInterruptsASkill: () => "스킬을 차단하면",
  ifThatActionWasASpell: () => "그 행동이 주문이면",
  ifThatActionWasAnAttack: () => "그 행동이 공격이면",
  ifItKillsTheTarget: () => "대상을 처치하면",
  ifItResurrects: () => "부활시키면",
  ifASpiritDiedInThisWay: () => "이렇게 정령이 죽으면",
  ifWasRemoved: (p) => `${iGa(category(p.category))} 제거되면`,
  ifItRemoves: (p) => `${eulReul(category(p.category))} 제거하면`,
  ifTargetIsBelowHealth: (p) => `대상의 체력이 ${p.fraction}% 미만이면`,
  ifTargetIsAboveHealth: (p) => `대상의 체력이 ${p.fraction}% 초과이면`,
  ifYouHaveLessThanHealth: (p) => `자신의 체력이 ${p.fraction}% 미만이면`,
  ifYouHaveLessHealthThanYour: () => "자신의 체력이 펫보다 적으면",
  ifYourPetHasLessHealthThan: () => "펫의 체력이 자신보다 적으면",
  ifItFollowsOffHandAnOff: (p) => `${CHAIN_ROLE[p.role]} 공격 뒤에 사용하면`,
  ifTargetHas: (p) => `대상에게 ${iGa(p.filteredCategory)} 있으면`,
  ifTargetHasOr: (p) => `대상에게 ${iGa(orList(p.categories))} 있으면`,
  ifYouHave: (p) => `자신에게 ${iGa(category(p.category))} 있으면`,
  ifYouHaveA: (p) => `자신에게 ${p.name} ${iGa(category(p.category))} 있으면`,
  other: (p) => (p.excluding === undefined ? "" : "다른 "),
  ifYouHaveNo: (p) => `자신에게 ${p.other}${iGa(category(p.category))} 없으면`,
  ifYouHaveNo2: (p) => `자신에게 ${p.other}${p.name} ${iGa(category(p.category))} 없으면`,
  ifTargetIsCastingASpellOr: (p) =>
    p.orChant === true ? "대상이 주문이나 영창을 시전 중이면" : "대상이 주문을 시전 중이면",
  ifTargetIsUsingASkill: () => "대상이 스킬을 사용 중이면",
  ifTargetHasNoOtherHex: (p) => `대상에게 다른 ${p.name} 저주가 없으면`,
  ifTargetIsNotAdjacentToAny: () => "대상에게 인접한 아군이 없으면",
  ifTargetIsNotNearAnyAllies: () => "대상 근처에 아군이 없으면",
  ifTargetHasNoAlliesWithin: (p) => `대상의 ${p.radius} 이내에 아군이 없으면`,
  ifTargetIsNearAnyOfYour: () => "대상 근처에 자신의 아군이 있으면",
  ifAnyOfYourAlliesIsWithin: (p) => `대상의 ${p.radius} 이내에 자신의 아군이 있으면`,
  ifTargetIsWithinEarshot: () => "대상이 가청 범위 안에 있으면",
  ifTargetIsWithinOfYou: (p) => `대상이 자신의 ${p.radius} 이내에 있으면`,
  ifTargetIsNotMoving: () => "대상이 이동 중이 아니면",
  ifTargetIsKnockedDown: () => "대상이 넉다운 상태이면",
  ifTargetIsMoving: () => "대상이 이동 중이면",
  ifTargetIsAFoe: () => "대상이 적이면",
  ifTargetIsMovingFasterThanNormal: () => "대상이 평소보다 빠르게 이동 중이면",
  ifAnyFoeIsKnockedDownIf: (p) =>
    p.knockedDown === true ? `넉다운된 ${p.where} 적이 있으면` : `${p.where} 적이 있으면`,
  ifYouHitOrMoreFoes: (p) => `적을 ${p.atLeast}명 이상 맞히면`,
  ifNumberOrMore: (p) => `${p.countAll}의 수가 ${p.atLeast} 이상이면`,
  ifAreNoMoreThan: (p) => `${p.countAll}의 수가 ${p.countAll2} 이하이면`,
  ifTargetHas2: (p) => `대상이 ${p.statusName}에 걸려 있으면`,
  ifTargetDoesNotHave: (p) => `대상이 ${p.statusName}에 걸려 있지 않으면`,
  ifYouHaveMoreEnergyThanTarget: () => "자신의 에너지가 대상보다 많으면",
  ifYouHaveLessThanEnergy: (p) => `자신의 에너지가 ${p.amount} 미만이면`,
  ifYouAreOvercast: () => "자신이 과부하 상태이면",
  ifYouWield: (p) => `자신이 ${eulReul(NEEDED_WEAPON[p.weapon])} 들고 있으면`,
  ifYouHoldAShield: () => "자신이 방패를 들고 있으면",
  ifYouAreHoldingAnItem: () => "자신이 아이템을 들고 있으면",
  ifTargetHasLessHealthThanYou: () => "대상의 체력이 자신보다 적으면",
  ifTargetHasMoreHealthThanYou: () => "대상의 체력이 자신보다 많으면",
  ifTargetIsAttacking: () => "대상이 공격 중이면",
  ifTargetIsNotAttacking: () => "대상이 공격 중이 아니면",
  ifTargetIsCastingASpellOr2: () => "대상이 주문을 시전 중이거나 공격 중이면",
  ifTargetIsASummonedCreature: () => "대상이 소환수이면",
  ifNoSpiritIsWithinOfYou: (p) => `자신의 ${areaPlace(p.radius, p.radius2)}에 정령이 없으면`,
  ifASpiritIsWithinOfYou: (p) => `자신의 ${areaPlace(p.radius, p.radius2)}에 정령이 있으면`,
  ifYouControlOrFewerS: (p) =>
    `자신이 조종하는 ${CREATURE_KIND[p.creature] ?? p.creature}의 수가 ${p.count} 이하이면`,
  ifASpiritOrACorpseIs: (p) => `자신의 ${areaPlace(p.radius, p.radius2)}에 정령이나 시체가 있으면`,
  ifAnAllyIsDeadWithin: (p) => `${areaPlace(p.radius, p.radius2)}에 죽은 아군이 있으면`,
  ifTargetIsNearACorpseOr: () => "대상 근처에 시체가 있거나 대상의 펫이 죽어 있으면",
  ifTargetIsWithinOfACorpse: (p) =>
    `대상의 ${p.radius} 이내에 시체가 있거나 대상의 펫이 죽어 있으면`,
  composedType: (p) => (p.type === undefined ? "" : kindOf(p.type).trim()),
  healthForEachAllyMax: (p) => `, ${p.area} 아군 하나당 체력 +${p.amount} (최대 ${p.max})`,
  allPartyMembers: () => "모든 파티원",
  allItsPartyMembers: () => "대상의 모든 파티원",
  allAlliedMinions: () => "모든 아군 미니언",
  yourOtherMinions: () => "자신의 다른 미니언",
  within2: (p) => `${areaOr(p.area, p.radius)} ${p.Who}`,
  adjacent: (p) => `인접한 ${p.who}`,
  nearby: (p) => `근처의 ${p.who}`,
  within3: (p) => `${areaOr(p.area, p.radius)} ${p.Who}`,
  loseThatSame: (p) => `같은 ${category(p.category)} 잃음`,
  loseAllAll: (p) => `모든 ${category(p.category)} 잃음`,
  onThem: () => "그들에게 걸린",
  loseOneForEachOnThem: (p) => `${each(p.countEach)} ${category(p.category)} 하나 잃음`,
  lose: (p) => `${category(p.category)} ${p.count}개 잃음`,
  enchantmentAnA: () => "",
  with4: (p) => (p.onlyBearing === undefined ? "" : ` (${iGa(category(p.onlyBearing))} 걸린 대상)`),
  usingSkills: (p) =>
    p.onlyUsing === undefined ? "" : ` (${typeName(p.onlyUsing)} 스킬을 사용 중인 대상)`,
  dead: (p) => (p.dead === true ? `죽은 ${p.living}` : p.living),
  targetAndCasterAroundYouCasterAround: (p) =>
    `${p.includesCentre === true ? "대상과 " : ""}${p.around === "caster" ? "자신 주변의 " : ""}${p.alsoAround === "caster" ? "대상과 자신 주변의 " : ""}${p.reached}${p.bearing}${p.using}${p.onlyIf === "" ? "" : ` (${p.onlyIf.trim()})`}`,
  upTo3: (p) => `최대 ${p.maxTargets}명의 ${p.who}`,
  inItsRange: () => "범위 내의",
  inTheArea: () => "범위 내의",
  foes: () => "적",
  allEveryoneYouAndAlliesAllies: (p) =>
    p.affects === "all" ? "모두" : p.includesCaster ? "자신과 아군" : "아군",
  enemiesFoesAllEveryoneYouAndAllies: (p) => `${areaBefore(p.radius, p.radius2)} ${p.value}`,
  whenSprung: () => "발동할 때",
  after: (p) => `${seconds(p.delaySeconds)} 후`,
  everyFor: (p) => `${seconds(p.count)} 동안 ${seconds(p.everySeconds)}마다`,
  whenItEnds: (p) => `끝날 때, ${p.whom}: `,
  springsByItselfAsItsTimeRuns: () => "시간이 다 되면 저절로 발동함",
  composedWhoText: (p) => `${p.who}: ${p.text}`,
  composedEndingText: (p) => `${p.ending}${p.text}`,
  composedConditionText: (p) => `${p.condition}: ${p.text}`,
  itsAttacksDealDamage: (p) => `공격 피해 ${p.magnitude}`,
  thisSpiritLosesHealth: (p) => `이 정령의 체력 ${p.magnitude} 감소`,
  composedCondition: (p) => `${p.condition}: `,
  itsAttacks: (p) => `공격: ${p.when}${p.what}`,
  health3: (p) => `체력 ${p.health}`,
  health4: (p) => `체력 ${p.health} (${p.health2})`,
  level: (p) => `레벨 ${p.marked}, `,
  lastsSeconds: (p) => `, ${p.durationSeconds}초 지속`,
  composedCountNameLevelTextHealthTextLasts: (p) =>
    `${CREATURE[p.name] ?? p.name} ${p.count} (${p.levelText}${p.healthText}${p.lasts})`,
  itsAttacksDealDamage2: (p) => `공격 피해 ${p.value}`,
  onlyOneAtATimeANew: () => "한 번에 하나만: 새로 만들면 이전 것은 죽음",
  leavesCorpseCorpsesWhenItDies: (p) => `죽으면 시체 ${p.corpses}구를 남김`,
  whenItDiesStandsUpInIts: (p) => `죽으면 그 자리에서 ${iGa(p.text)} 일어남`,
  listSemicolon: () => "; ",
  inItsRange2: (p) => AREA_TEXT.get(p.radius) ?? "범위 내의",
  composedAffectsWhere: (p) =>
    `${p.where} ${{ all: "정령이 아닌 모든 생물", allies: "정령이 아닌 아군", foes: "정령이 아닌 적" }[p.affects]}`,
  whenItDiesUnderHealthBeginFor: (p) =>
    `죽으면 체력이 ${p.below} 미만인 ${p.who}이 ${p.duration}초 동안 ${p.statusName} 상태가 됨`,
  whenItDiesDeadPartyMembersAre: (p) =>
    `죽으면 ${p.where} 죽은 파티원이 체력 ${p.health}%, 에너지 0으로 부활함`,
  damageTakeDamageAreHealedForHealth: (p) =>
    p.effect === "damage" ? `피해 ${eulReul(p.amount)} 받음` : `체력 ${p.amount} 회복`,
  max: (p) => ` (최대 ${p.max})`,
  whenItDiesPerSecondItLived: (p) => `죽으면 살아 있던 1초당 ${p.who}: ${p.what}${p.max}`,
  everySecondsHealsTheMostHurtNon: (p) =>
    `${p.everySeconds}초마다: ${p.where} 정령이 아닌 아군 중 가장 많이 다친 아군의 체력 ${p.heal} 회복`,
  whenANonSpiritDiesInIts: () => "범위 내에서 정령이 아닌 생물이 죽으면",
  nearby2: (p) => AREA_TEXT.get(p.radius) ?? "근처의",
  itsConditionsSpreadToEachNonSpirit: (p) =>
    `${p.when} 그 생물의 상태이상이 ${p.where} 정령이 아닌 생물 중 상태이상에 걸린 모든 생물에게 퍼짐`,
  eachOfItsTypeInItsRange: (p) =>
    `${p.when} 범위 내에서 체력이 ${p.below} 미만인 같은 종류의 생물이 각각 피해 ${eulReul(p.damage)} 받음`,
  holdingAnItem: (p) => (p.onlyWhileHoldingItem ? " (아이템을 든 동안)" : ""),
  composedWhoWhereHoldingStatus: (p) => `${p.where} ${p.who}${p.holding}: ${p.status}`,
  perFoeHit: (p) => (p.perTarget === undefined ? "" : " (맞힌 적 하나당)"),
  forEachMeleeAttackSkillOnYour: (p) => ` (스킬 바의 근접 공격 스킬 하나당, 최대 ${p.max})`,
  withinEarshot: (p) => (p.radius === [...AREA_TEXT.keys()][3] ? "가청 범위 내의" : p.area),
  forEverySummonedCreatureYouControlMaximum: (p) =>
    ` (자신이 조종하는 ${p.where} 소환수 하나당, 최대 에너지 ${p.max})`,
  composedZeroAloneEachText: (p) => {
    const at = p.each.indexOf(UNIT);
    if (at < 0) {
      const [per, max] = splitPer(p.each);
      return p.zero ? `${per} ${p.alone}${max}` : `${p.text}, ${per}${max}`;
    }
    const amount = p.each.slice(0, at);
    const rest = p.each.slice(at + UNIT.length);
    const perAt = rest.indexOf(PER);
    const [full = "", short = ""] = rest.slice(0, perAt).trimEnd().split(SHORT);
    const [per, max] = splitPer(rest.slice(perAt));
    if (!p.zero) {
      return `${p.text}, ${per} ${short.replaceAll("#", amount)}${max}`;
    }
    const filled = full.replaceAll("#", amount);
    const said = p.alone.includes("#") ? p.alone.replace("#", filled) : `${p.alone} ${filled}`;
    return `${per} ${said.trim()}${max}`.trim();
  },
  maximum: (p) => ` (최대 ${p.max})`,
  forEach: (p) => `${PER}${each(p.countEach)}${MAX}${p.max}`,
  pointOfEnergyGained: () => "얻은 에너지 1",
  pointOfEnergyRestrictedByOvercast: () => "과부하로 묶인 에너지 1",
  skillDisabledInThisWay: () => "이렇게 사용 불가가 된 스킬",
  orCasterOnYou: (p) =>
    `${p.on === "caster" ? "자신에게 걸린" : p.onTarget} ${orList(p.categories)}`,
  ofYourRecharging: (p) => `재충전 중인 자신의 ${p.rechargingSkillsNoun}`,
  pointOfEnergyCasterYouHaveThey: (p) => `${p.on === "caster" ? "자신이" : "대상이"} 가진 에너지 1`,
  orRemoved: (p) => `제거된 ${orList(p.categories)}`,
  orLost: (p) => `잃은 ${p.name} ${orList(p.categories)}`,
  enchantmentYouAreMaintaining: () => "자신이 유지 중인 인챈트",
  secondItWasInEffect: () => "효과가 지속된 1초",
  foeKnockedDown: () => "넉다운시킨 적",
  youHaveEquipped: (p) => `자신이 장착한 ${spaced(p.type)}`,
  adrenalineSkillTheyHave: () => "대상이 가진 아드레날린 스킬",
  foeHit: () => "맞힌 적",
  within4: (p) => `${areaBefore(p.radius, p.radius2)} ${orList(p.perCountNoun)}`,
  attacksSkillsS: (p) =>
    p.weapon !== undefined
      ? `${NEEDED_WEAPON[p.weapon]} 공격`
      : p.type === undefined
        ? "스킬"
        : spaced(p.type),
  casterYourTargetS: (p) => (p.on === "caster" ? "자신의" : "대상의"),
  s3: (p) => orList(p.perCountNoun),
  pointOfOvercast: () => "과부하 1",
  skillDisabled: () => "사용 불가가 된 스킬",
  rechargingSkill: () => "재충전 중인 스킬",
  pointOfEnergy: () => "에너지 1",
  removedOr: (p) => `제거된 ${orList(p.categories)}`,
  removedOr2: (p) => `제거된 ${p.name} ${orList(p.categories)}`,
  maintainedEnchantment: () => "유지 중인 인챈트",
  secondHeld: () => "든 시간 1초",
  adrenalineSkill: () => "아드레날린 스킬",
  deadAlly: () => "죽은 아군",
  knockedDownFoeFoe: (p) => (p.knockedDown === true ? "넉다운된 적" : "적"),
  ally: () => "아군",
  neverAbove: (p) => `, ${p.upTo} 초과 불가`,
  forEachRemoved: (p) =>
    p.toTarget === true || p.perRemoved === undefined
      ? ""
      : ` (제거된 ${category(p.perRemoved)} 하나당)`,
  perPointLost: (p) => (p.perEnergyLost === undefined ? "" : " (잃은 에너지 1당)"),
  armorPenetration: (p) => ` (방어력 관통 ${p.armorPenetration}%)`,
  dealsDamage2: (p) => `${damageOf(p.magnitude, p.type)}${p.perPointLost}${p.penetration}`,
  deals: () => "#",
  damage2: (p) => unit(`${kindOf(p.type)}피해 #`, `${kindOf(p.type)}피해 +#`),
  composedCountedConditionAmount: (p) => `${p.counted}; ${p.condition}: +${p.amount}`,
  gainHealthEqualToThisSpellS: () => "이 주문의 신의 은총 보너스만큼 체력 회복",
  healsIfRelievedOf: (p) => `${p.name}에서 벗어나면 체력 ${p.amount} 회복`,
  healsForOfYourCurrentHealthMaximum: (p) =>
    `자신의 현재 체력의 ${p.magnitude}만큼 치유 (최대 체력 ${p.max})`,
  youGainHealth: (p) => `자신의 체력 ${p.amount} 회복`,
  yourPetGainsHealth: (p) => `자신의 펫의 체력 ${p.amount} 회복`,
  ownerHealsItsOwnerForHealsFor: (p) =>
    p.recipient === "owner" ? `주인의 체력 ${p.amount} 회복` : `치유 ${p.amount}`,
  healsForEachRemovedHealsForEach: (p) =>
    p.perRemoved !== undefined
      ? `제거된 ${category(p.perRemoved)} 하나당 치유 ${p.amount}`
      : p.perDestroyedSpirit === true
        ? `파괴된 정령 하나당 치유 ${p.amount}`
        : p.perEnergyLost === true
          ? `${p.recipient === "caster" ? "잃은 에너지 1당 자신의 체력 " : "잃은 에너지 1당 치유 "}${p.amount}${p.recipient === "caster" ? " 회복" : ""}`
          : p.perUsedSkillEnergy === true
            ? `주문의 에너지 소모의 ${p.magnitude}만큼 치유`
            : p.value,
  casterYouGainHeals: (p) => (p.recipient === "caster" ? "자신의 # 회복" : "# 치유"),
  health5: () => unit("체력 #", "체력 +#"),
  casterOnTargetFoeOnThem: (p) => (p.recipient === "caster" ? "대상 적에게 걸린" : "그들에게 걸린"),
  underHealth: (p) => `, 체력이 ${p.onlyBelowHealthFraction}% 미만일 때`,
  gainOfTheSkillSBaseEnergy: (p) => `그 스킬의 기본 에너지 소모의 ${p.magnitude} 획득`,
  targetGainsOwnerYouGainGain: (p) =>
    p.toTarget === true ? "대상이 # 획득" : p.recipient === "owner" ? "자신이 # 획득" : "# 획득",
  energy5: (p) =>
    `${p.gains.replace("#", `에너지 ${p.magnitude}`)}${p.perPointLost}${p.perFoeHit}${p.perOwnCreature}${p.perRemoved}`,
  energy6: () => unit("에너지 #", "에너지 +#"),
  gain2: () => "# 획득",
  onTargetFoe: () => "대상 적에게 걸린",
  strikeStrikesOfAdrenalineAdrenaline: (p) =>
    p.units ? `아드레날린 ${p.magnitude}타 획득` : `아드레날린 ${p.magnitude} 획득`,
  youGain2: () => "자신이",
  targetTargetGainsGain: (p) => (p.recipient === "target" ? "대상이" : "자신이"),
  strikesOfAdrenaline: () => unit("아드레날린 #타 획득", "아드레날린 +#타"),
  targetRegainsAllEnergy: () => "대상이 에너지를 모두 회복함",
  casterYouLoseTargetLoses: (p) => (p.on === "caster" ? "자신이 # 잃음" : "대상이 # 잃음"),
  energy7: (p) => p.who.replace("#", `에너지 ${p.magnitude}`),
  stealsUpToEnergy: (p) => `에너지를 최대 ${p.magnitude} 흡수`,
  stealsUpToHealth: (p) => `체력을 최대 ${p.magnitude} 흡수`,
  youStealHealth: (p) => `자신이 체력 ${p.magnitude} 흡수`,
  youSacrificeOfYourMaximumHealth: (p) => `최대 체력의 ${p.percentOfMax}%를 희생함`,
  targetFoeLosesHealth: (p) => `대상 적이 체력 ${p.magnitude} 잃음`,
  targetFoeLoses: () => "대상 적이 # 잃음",
  youLoseHealth: (p) => `자신이 체력 ${p.magnitude} 잃음`,
  forEachEnchantmentRemoved: (p) => `제거된 ${p.whose} 인챈트 하나당 ${p.lose}`,
  loseAllButHealth: (p) => `체력 ${p.magnitude}만 남기고 모두 잃음`,
  transferOfYourConditionsToFoes: (p) =>
    `자신의 상태이상 ${p.magnitude}개를 ${p.foesWithin}에게 옮김`,
  max2: (p) => (p.maxSeconds === undefined ? "" : ` (최대 ${seconds(p.maxSeconds)})`),
  withTheTimeEachHasLeft: () => "각각 남은 시간 그대로",
  withMoreTime: (p) => `시간 ${p.extend}% 늘려서${p.max}`,
  foesGetTheTargetSConditionsWith: (p) => `${p.foesWithin}이 대상의 상태이상에 걸림, ${p.value}`,
  loseYourHealthHealForOfIt: (p) =>
    `자신의 체력 ${share(p.fractionOfCurrent)}${p.fractionOfCurrent === 0.5 ? "을" : "를"} 잃고 그 ${p.magnitude}%만큼 치유`,
  whoeverOfYouAndTargetFoeHas: () =>
    "자신과 대상 적 중 체력이 더 많은 쪽이 차이의 절반을 잃고, 다른 쪽이 그만큼 얻음",
  stacksOnceForEachOnThem: (p) => `. ${each(p.countEach)} 한 번씩 중첩됨`,
  stacksOnceForEachOnThem2: (p) => p.status + p.value,
  forWord3: (p) => `${p.durationSeconds} 동안 ${p.what}`,
  forEachHexRemoved: (p) => `, 제거된 ${p.name} 저주 하나당)`,
  stackingOnceForEachOnThem: (p) => `, ${each(p.countEach)} 한 번씩 중첩`,
  appliesCasterToYouForUntilIt: (p) =>
    `${p.on === "caster" ? "자신에게 " : ""}${p.ends ? `${p.statusDuration} 동안 ` : "끝날 때까지 "}${p.statusName} 부여 ` +
    `(${p.status}` +
    p.value +
    p.value2,
  composedStatusNameDurationSeconds: (p) => `${p.statusName} (${p.durationSeconds})`,
  appliesOneOfAtRandom: (p) => `다음 중 하나를 무작위로 부여: ${p.choices}`,
  maintainedCasterOnYouEnergyRegenerationWhile: (p) =>
    `유지${p.on === "caster" ? " (자신에게)" : ""}: 지속되는 동안 에너지 회복 −1. ${p.what}.`,
  losesThatSame: (p) => `같은 ${category(p.category)} 잃음`,
  casterLoseRemoves: (p) => (p.from === "caster" ? "자신에게서 제거:" : "제거:"),
  oneForEachRemovedMax: (p) =>
    `제거된 ${category(p.category2)} 하나당 ${category(p.category)} 하나 ${p.verb.replace(/:$/u, "")} (최대 ${p.max})`,
  oneForEachOnTarget: (p) =>
    `${each(p.countEach)} ${category(p.category)} 하나 ${p.verb.replace(/:$/u, "")}`,
  lose2: (p) =>
    p.count === "all"
      ? `${p.whose}모든 ${category(p.category)} 잃음`
      : `${p.whose}${category(p.category)} ${p.count}개 잃음`,
  endsTheTargetSStance: () => "대상의 태세를 끝냄",
  forEachSpiritWithinOfIt: (p) =>
    ` (${AREA_AROUND_TARGET.get(p.near) ?? `대상의 ${p.near2} 이내의`} 정령 하나당)`,
  numberUpTo: (p) => (typeof p.count === "number" && p.count > 1 ? "최대 " : ""),
  and4: (p) => (p.orCategory === undefined ? "" : `와 ${category(p.orCategory)}`),
  removes: (p) =>
    p.count === "all"
      ? `${p.whose}모든 ${category(p.category)}${p.and} 제거${p.perSpirit}`
      : `${p.whose}${category(p.category)}${p.and} ${p.upTo}${p.count}개 제거${p.perSpirit}`,
  interruptsTheTargetSSpellIfThey: () => "대상이 주문을 시전 중이면 그 주문을 차단함",
  interruptsTheTargetSSpellOrChant: () => "대상이 주문이나 영창을 시전 중이면 그것을 차단함",
  skillInterruptsTheTargetSSkillIf: (p) =>
    p.only === "skill"
      ? "대상이 스킬을 사용 중이면 그 스킬을 차단함"
      : "대상의 행동을 차단함: 스킬 또는 공격",
  youAreKnockedDownFor: (p) => `자신이 ${seconds(p.durationSeconds)} 동안 넉다운됨`,
  knocksDownFor: (p) => `${seconds(p.durationSeconds)} 동안 넉다운시킴`,
  shadowStepsToTheTarget: () => "대상에게 그림자 이동함",
  youAndTheTargetShadowStepTo: () => "자신과 대상이 서로의 위치로 그림자 이동함",
  corpseTeleportsYouToThatCorpseShadow: (p) =>
    p.to === "corpse"
      ? "그 시체가 있는 곳으로 순간 이동함"
      : "대상에게서 곧장 멀어지는 근처 위치로 그림자 이동함",
  health6: (p) => `체력 ${p.percent}%`,
  upToYourCurrentHealthYourHealth: (p) =>
    p.casterLosesFractionOfCurrent === 0
      ? "최대 자신의 현재 체력만큼"
      : `자신의 체력의 ${share(p.casterLosesFractionOfCurrent)}${p.casterLosesFractionOfCurrent === 0.5 ? "을" : "를"} 잃은 뒤의 체력`,
  perPartyMemberWithin: (p) => ` (${areaBefore(p.radius, p.radius2)} 파티원 하나당)`,
  casterAndTeleportsTheTargetToYou: (p) =>
    p.at === "caster" ? ", 그리고 대상을 자신에게로 순간 이동시킴" : "",
  returnsTheTargetToLifeWithAnd: (p) =>
    `대상을 ${p.healthText}, 에너지 ${p.energy}%로 부활시킴${p.per}${p.teleport}`,
  returnsEveryDeadAlliedPetToLife: (p) =>
    `${p.where} 죽은 아군 펫을 모두 체력 ${p.health}%로 부활시킴`,
  youLoseAllYourRemainingEnergy: () => "남은 에너지를 모두 잃음",
  youGainFor: (p) => `자신이 ${seconds(p.durationSeconds)} 동안 ${p.statusName} 획득 (${p.status})`,
  yourPetGainsFor: (p) => `자신의 펫이 ${p.duration} 동안 ${p.statusName} 획득 (${p.status})`,
  yourPetMovesToYourTargetAnd: () => "자신의 펫이 대상에게 이동해 공격함",
  teleportsTargetToYou: () => "대상을 자신에게로 순간 이동시킴",
  destroysTargetAlliedSpirit: () => "대상 아군 정령을 파괴함",
  destroysTargetMinion: () => "대상 미니언을 파괴함",
  nearestSpiritLosesHealthTargetAllyIs: (p) =>
    `가장 가까운 정령의 체력 ${p.magnitude} 감소; 대상 아군은 그 1당 체력 ${p.healPerPoint} 회복`,
  nearestSpiritLosesAllEnergyYouGain: (p) =>
    `가장 가까운 정령이 에너지를 모두 잃음; 자신은 그 ${p.magnitude}% 획득`,
  itsOwnerGainsHealthEqualToThe: () => "주인이 그 생물이 준 피해만큼 체력 회복",
  destroysEveryAlliedSpiritWithin: (p) =>
    `${areaBefore(p.radius, p.radius2)} 아군 정령을 모두 파괴함`,
  thisSkillRecharges: () => "이 스킬의 재충전",
  secondsFaster: () => unit("#초 단축", "+#초 단축"),
  thisSkillRechargesInstantly: () => "이 스킬이 즉시 재충전됨",
  thisSkillRechargesFaster: (p) => `이 스킬의 재충전 ${p.fraction}% 단축`,
  usedSkillThatSkillRechargesInstantlyThis: (p) =>
    p.of === "used-skill" ? "그 스킬이 즉시 재충전됨" : "이 스킬이 즉시 재충전됨",
  loseAllAdrenaline: () => "아드레날린을 모두 잃음",
  rechargesAllYourOtherSkills: () => "자신의 다른 스킬을 모두 재충전함",
  rechargesAllYourStances: () => "자신의 태세를 모두 재충전함",
  rechargesAllYourOtherSkills2: (p) => `자신의 다른 ${spaced(p.which)} 스킬을 모두 재충전함`,
  rechargesAllYour: (p) => `자신의 ${eulReul(p.rechargedKind)} 모두 재충전함`,
  allOfYourSpiritsDie: () => "자신의 정령이 모두 죽음",
  summonsPlusOnePerCorpseExploited: (p) =>
    `소환: ${p.text}${p.perExploitedCorpse === true ? ", 활용한 시체 하나당 하나 추가" : ""}`,
  setsATrap: () => "덫을 설치함",
  pulseTargetCreatesASymbolMarksThe: (p) =>
    p.kind === "pulse"
      ? p.anchor === "target"
        ? "문양을 만듦"
        : "땅에 표식을 남김"
      : p.anchor === "corpse"
        ? "샘을 만듦"
        : "결계를 만듦",
  forSeconds: (p) => `${p.where} ${p.magnitude}초 동안 ${p.what}`,
  seconds3: (p) => `${p.magnitude}초`,
  forEachSignetYouHaveEquipped: (p) =>
    p.perOwnSignet === true ? ", 자신이 장착한 인장 하나당" : "",
  allOfTheTargetSSkillsAre: (p) => `대상의 모든 스킬이 ${p.time} 동안 사용 불가가 됨`,
  theTargetSEliteSkillIsDisabled: (p) => `대상의 정예 스킬이 ${p.time} 동안 사용 불가가 됨`,
  oneOfTheTargetSSpellsAt: (p) => `대상의 주문 하나가 무작위로 ${p.time} 동안 사용 불가가 됨`,
  allOfTheTargetSAttackSkills: (p) => `대상의 모든 공격 스킬이 ${p.time} 동안 사용 불가가 됨`,
  theInterruptedSkillIsDisabledFor: (p) =>
    `차단된 스킬이 ${p.time}${p.perSignet} 동안 사용 불가가 됨`,
  centreInterruptedHoldingThatSkillHaveIt: (p) =>
    p.which === "centre-interrupted"
      ? `그 스킬을 가진 대상은 그 스킬이 ${p.time} 동안 사용 불가가 됨`
      : `그 스킬과 같은 속성의 모든 스킬이 ${p.time} 동안 사용 불가가 됨`,
  thisSkillBecomesTheOneYouRemoved: (p) => `이 스킬이 ${p.seconds}초 동안 제거한 그 스킬이 됨`,
  thisSkillBecomesThatRandomSpellSpell: (p) =>
    `이 스킬이 같은 시간 동안 그 ${p.which === "random-spell" ? "주문" : "스킬"}이 됨`,
  thisSkillBecomesItsTargetSNon: (p) =>
    `이 스킬이 ${p.magnitude}초 동안 대상의 형상이 아닌 정예 스킬이 됨`,
  takeControlOfTargetEnemySpirit: () => "대상 적 정령을 조종함",
  becomeYourMinionsWhileYouBear: (p) => `자신이 ${p.name}에 걸려 있는 동안 자신의 미니언이 됨`,
  targetMinionWithAMasterBecomesMasterless: (p) =>
    `주인이 있는 대상 미니언은 주인이 없어지고, 주인이 없는 미니언은 자신의 것이 되어 체력 ${p.magnitude} 회복`,
  leadCountsAsALeadAttackCounts: (p) =>
    p.role === "lead" ? "선행 공격으로 간주됨" : "보조 공격으로 간주됨",
  targetSuffersOvercast: (p) => `대상에게 과부하 ${p.magnitude}`,
  thisSkillThisSkillThatSkill: (p) => (p.of === "this-skill" ? "이 스킬" : "그 스킬"),
  forEachRemoved2: (p) =>
    p.perRemoved === undefined ? "" : ` (제거된 ${category(p.perRemoved)} 하나당)`,
  takesSecondsLongerToRecharge: (p) => `${p.which}의 재충전 시간 ${p.magnitude}초 증가${p.each}`,
  that: (p) => ` (${p.onlyIf})`,
  ifItStrikesAFoe: (p) => `적에게 적중하면${p.whom}: ${p.text}`,
  from: (p) => `${p.from}에게서 ${p.text}`,
  takeDamageForEachPointOfEnergy: (p) =>
    `${p.perEnergyLost === undefined ? "" : "잃은 에너지 1당 "}${damageOf(p.amount, p.type)} 받음`,
  areInterruptedAreInterruptedIfCasting: (p) =>
    p.only === undefined ? "차단됨" : "시전 중이면 차단됨",
  areKnockedDownForS: (p) => `${p.durationSeconds}초 동안 넉다운됨`,
  foesFoeCreaturesGain: (p) =>
    p.hits === "foes" || p.hits === "foe-creatures"
      ? p.suffered.replace(COLON, "")
      : `${p.sufferedWhat} 획득`,
  gainHealthEqualToThisSpellS2: () => "이 주문의 신의 은총 보너스만큼 체력 회복",
  gain3: (p) => `${p.text.replace(/^치유 /u, "체력 ").replace(/ 치유$/u, "")} 회복`,
  gainHealth: (p) => `체력 ${p.amount} 회복`,
  loseHealth: (p) => `체력 ${p.amount} 잃음`,
  youFromEach: (p) => `각 대상에게서 자신이 ${p.text}`,
  transferAllTheirConditionsToYou: () => "그들의 상태이상을 모두 자신에게 옮김",
  resurrect: (p) =>
    p.kind === "resurrect"
      ? p.text.replace(/^대상을 /u, "").replace(/부활시킴/u, "부활함")
      : p.text,
  and5: (p) => `각각 ${p.length === 0 ? (p.last ?? "") : `${p.parts}, ${p.last2}`}`,
  perAlliedMinionsOwnMinionsMinionOne: (p) =>
    `; ${p.hits === "allied-minions" || p.hits === "own-minions" ? "미니언" : "대상"} 하나당 ${p.text}`,
  per: (p) => ` (${each(orList(p.perCountNoun))})`,
  damage3: (p) => `${damageOf(p.amount, p.type)}${p.each}`,
  healHealsEnergy: (p) =>
    p.kind === "heal" ? `치유 ${p.amount}${p.each}` : `에너지 +${p.amount}${p.each}`,
  drainsEnergy: (p) => `에너지 ${p.magnitude} 소진`,
  stealsEnergy: (p) => `에너지 ${p.magnitude} 흡수`,
  stealsHealth: (p) => `체력 ${p.magnitude} 흡수`,
  resurrectsEnergy: (p) => `부활, 에너지 ${p.energy}%`,
  resurrectsHealth: (p) => `부활, 체력 ${p.health}%`,
  resurrectsPetsHealth: (p) => `펫 부활, 체력 ${p.health}%`,
  healsOfYourHealth: (p) => `자신의 체력 ${share(p.fractionOfCurrent)}의 ${p.percent}%만큼 치유`,
  balancesHealthWithTargetFoe: () => "대상 적과 체력을 맞춤",
  allUpTo: (p) => (p.current === p.Infinity ? "모든" : `최대 ${p.moving}개`),
  andFoesWithinOfIt: (p) =>
    `과 ${AREA_AROUND_TARGET.get(p.copyToFoesWithin) ?? `대상의 ${p.copyToFoesWithin2} 이내의`} 적`,
  withOfTheirRemainingDurations: (p) => ` (남은 지속 시간의 ${p.durationMultiplier}%)`,
  movesConditionsFromFoesWithinOfIt: (p) =>
    `${AREA_AROUND_TARGET.get(p.foesWithin) ?? `대상의 ${p.foesWithin2} 이내의`} 적에게서 ${eulReul(`${conditions(p.count)}${p.lasting}`)} 대상에게 옮김`,
  casterMovesOfYourConditionsToThe: (p) =>
    p.from === "caster"
      ? `자신의 ${eulReul(`${conditions(p.count)}${p.lasting}`)} 대상${p.copies}에게 옮김`
      : `대상의 ${eulReul(`${conditions(p.count)}${p.lasting}`)} 자신에게 옮김`,
  youAreHealedForForEach: (p) => `${p.moves}; 하나당 자신의 체력 ${p.magnitude} 회복`,
  areDisabledForSeconds: (p) => `${p.seconds}초 동안 사용 불가가 됨`,
  allOfYourSkills: (p) => `자신의 모든 스킬이 ${p.time}`,
  allOfYourOtherSkills: (p) => `자신의 다른 모든 스킬이 ${p.time}`,
  allOfYourOtherNonAttackSkills: (p) => `공격이 아닌 자신의 다른 모든 스킬이 ${p.time}`,
  allOfYourOtherAttackSkillsYour: (p) =>
    p.exceptWeapon === undefined
      ? `자신의 다른 모든 공격 스킬이 ${p.time}`
      : `${NEEDED_WEAPON[p.exceptWeapon]} 공격이 아닌 자신의 공격 스킬이 ${p.time}`,
  allOfYourNonAttackSkills: (p) => `공격이 아닌 자신의 모든 스킬이 ${p.time}`,
  s4: (p) => typeName(p.type),
  yourAnd: (p) => `자신의 ${iGa(p.types)} ${p.time}`,
  allOfYourSpells: (p) => `자신의 모든 주문이 ${p.time}`,
  allOfYourOther: (p) => `자신의 ${p.others ? "다른 " : ""}모든 ${iGa(p.name)} ${p.time}`,
  exceptAnd: (p) => (p.length === 0 ? "" : ` (${p.except} 제외)`),
  allOfYourNonSkills: (p) => `${p.name} 스킬이 아닌 자신의 모든 스킬${p.exceptText}이 ${p.time}`,
  yourWholeParty: () => "자신의 파티 전체",
  composedAffectsWhere2: (p) => `${p.where} ${AREA_WHO[p.affects]}`,
  radius: (p) => `반경 ${p.radius}`,
  andAroundYou: (p) =>
    `${TARGET_TEXT[p.target]}, 그리고 자신 주변 ${p.where} ${AREA_WHO[p.affects]}`,
  range: (p) => `사거리 ${p.range}`,
  upTo4: (p) => `최대 ${p.maxTargets}명의 ${p.who}`,
  withinOfIt: (p) => AREA_AROUND_TARGET.get(p.radius) ?? `대상의 ${p.radius2} 이내의`,
  and6: (p) => `${TARGET_TEXT[p.target]}, 그리고 ${p.where} ${p.count}`,
  rangeRadius: (p) => `사거리 ${p.range}, 반경 ${p.radius}`,
  free: () => "무료",
  adrenaline: (p) => `아드레날린 ${p.amount}`,
  composedAmount: (p) => ` (${p.amount})`,
  energy8: (p) => `에너지 ${p.cost}${p.base}${p.overcast}`,
  overcast: (p) => `, 과부하 ${p.overcast}`,
  instant: () => "즉시",
  composedActivationBase: (p) => (p.activation === p.base ? p.base : `${p.activation} (${p.base})`),
  dealsNoDamage: () => "피해를 주지 않음",
  dealsOnlyDamageDamage: (p) =>
    p.weaponless
      ? `${kindOf(p.damageType)}피해 ${p.bonus}만 줌`
      : `${kindOf(p.damageType)}피해 +${p.bonus}`,
  damage4: (p) => `${p.condition}: 피해 +${p.more}`,
  damageOnThem: (p) => {
    const [per, max] = splitPer(p.perCount);
    return `${per} 피해 +${p.amount}${max}`;
  },
  cannotBeBlocked2: () => "막을 수 없음",
  cannotBeBlocked3: (p) => `${p.condition}: 막을 수 없음`,
  chanceToMissWithOrLess: (p) => `${p.name} ${p.rank} 이하일 때 빗나갈 확률 ${p.chance}%`,
  resultsInACriticalHit: () => "반드시 치명타가 됨",
  resultsInACriticalHit2: (p) => `${p.condition}: 반드시 치명타가 됨`,
  hitsUpToAdjacentFoesToo: (p) => `인접한 적을 최대 ${p.cleaveTargets}명까지 함께 맞힘`,
  hitsEveryAdjacentFoe: (p) => `${p.condition}: 인접한 적을 모두 맞힘`,
  armorPenetration2: (p) => `방어력 관통 ${p.armorPenetration}%`,
  ifBlocked: (p) => `막히면: ${p.text}`,
  onACriticalHit: (p) => `치명타 시: ${p.text}`,
  ifItFailsToHit: (p) => `빗나가면: ${p.text}`,
  asItIsUsed: (p) => `사용할 때: ${p.text}`,
  allYourPreparationsAreRemoved: () => "자신의 준비가 모두 제거됨",
  fliesAsFast: (p) => `비행 속도 ×${p.multiplier}`,
  fliesAsFast2: (p) => `${p.condition}: 비행 속도 ×${p.multiplier}`,
  only: (p) => `; ${onlyWhen(p.condition).replace(/ 때만$/u, " 때는")} 1발만`,
  eachDealingLessDamage: (p) => `, 각각 피해 ${p.value}% 감소`,
  strikesTwice: () => "두 번 공격함",
  strikesTimes: (p) => `${p.count}번 공격함`,
  shootsArrowsAtOnce: (p) => `화살 ${p.count}발을 한 번에 쏨${p.weaker}${p.fewer}`,
  whileActivating: (p) => `발동하는 동안: ${p.status}`,
  easilyInterrupted: () => "쉽게 차단됨",
  failureChanceWithOrLess: (p) => `${p.name} ${p.rank} 이하일 때 실패 확률 ${p.chance}%`,
  activatesFasterSlower: (p) =>
    `${p.condition}: 발동 시간 ${p.value}% ${p.multiplier < 1 ? "단축" : "증가"}`,
  healthGainFromDivineFavorIsDoubled: () => "신의 은총으로 얻는 체력이 두 배가 됨",
  projectilesEachCanBeDodged: (p) => `투사체 ${p.shots}개: 각각 피할 수 있음`,
  aProjectileAtEachFoeEachCan: (p) =>
    p.spread === true ? "각 적에게 투사체 하나씩: 각각 피할 수 있음" : "투사체: 피할 수 있음",
  halfTheNormalRange: () => "평소 사거리의 절반",
  orSacrificesHealthIfNoneIsNear: (p) => `, 근처에 없으면 체력 ${p.elseSacrificePercent}%를 희생함`,
  targetExploitsTheCorpseNearestYourTarget: (p) =>
    (p.near === "target"
      ? "대상에게 가장 가까운 시체를 활용함"
      : p.all === true
        ? `${areaBefore(p.radius, p.radius2)} 신선한 시체를 모두 활용함`
        : p.pick === "random"
          ? "무작위 시체 하나를 활용함"
          : "가장 가까운 시체를 활용함") + p.value,
  whileOnYourBarAHealthFights: (p) =>
    `스킬 바에 있는 동안 ${CREATURE[p.name] ?? p.name}(체력 ${p.companionHealth})${hasFinal(CREATURE[p.name] ?? p.name) ? "이" : "가"} 곁에서 함께 싸움`,
  disabledForAfterUse: (p) => `사용 후 ${seconds(p.disabledAfterUseSeconds)} 동안 사용 불가`,
  takeAllConditionsFromYourAlliesWith: () =>
    "아군의 상태이상을 각각 남은 시간 그대로 모두 자신에게 옮김",
  hitOrMiss: (p) => `${p.text}, 적중 여부와 상관없이`,
  eliteFlash: (p) => `${p.elite ? "정예 " : ""}${p.flash ? "순간 " : ""}${TYPE_TEXT[p.type]}`,
  moraleBoost: (p) =>
    p.rechargesOnMoraleBoost === true ? "사기 상승" : seconds(p.rechargeSeconds),
  hexHexesS2: (p) => categoryWord(p.kind),
} satisfies DescribeWords as DescribeWords;
