import type { DescribeWords } from "@vibewars/game-core";
import { AREA_EARSHOT as EARSHOT, EN_WORDS } from "@vibewars/game-core";

import game from "./game.js";

type DamageType = Parameters<DescribeWords["typeWord"]>[0];
type Category = Parameters<DescribeWords["aCategory"]>[0];
type Weapon = keyof DescribeWords["neededWeapon"];
type SkillType = keyof DescribeWords["typeText"];

/* Glossary, as ui.ts: Energi, Adrenalin, Darah, kutukan, berkah, kondisi, mantra, serangan,
   Elite, cooldown, skill, profesi, party, musuh, pet, minion, roh. "You" is "kamu" (-mu),
   "it" is "ia" (-nya), the bearer of an effect is "pembawa". */

/** Sentence-start words of this file: always lowered mid-sentence. */
const STARTERS = new Set(
  (
    "Jika Saat Ketika Memberi Kamu Setiap Dengan Dalam Setelah Semua Seluruh Target Musuh Sekutu " +
    "Skill Mantra Hanya Menyerap Mencuri Mendapat Kehilangan Menghapus Memindahkan Menginterupsi " +
    "Memulihkan Memanggil Menciptakan Menyerang Tidak Untuk Pet Minion Roh Ia Satu Dua Menghidupkan " +
    "Menukar Memasang Mengubah Menjatuhkan Menerima Menyalin Merapal Terkena Kecuali Selalu Lain " +
    "Berakhir Bisa Makhluk Mantra Serangan Kutukan Berkah Kondisi Mengenai Selama Pembawa Sebuah"
  ).split(" "),
);

function capitalize(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

/** Lower the first letter mid-sentence, unless the line opens on a name ("Bola Api") or a glossary term. */
function lowerFirst(text: string): string {
  const [first = "", second = ""] = text.split(" ", 2);
  if (/^(Energi|Darah|Adrenalin|Elite)/.test(first) || first.startsWith('"')) {
    return text;
  }
  if (!STARTERS.has(first) && /^\p{Lu}/u.test(first) && /^\p{Lu}/u.test(second)) {
    return text;
  }
  return `${text.charAt(0).toLowerCase()}${text.slice(1)}`;
}

/** Whole seconds stay bare; fractions take the Indonesian decimal comma. */
function seconds(value: number): string {
  return Number.isInteger(value)
    ? `${String(value)} detik`
    : `${value.toFixed(1).replace(".", ",")} detik`;
}

/** Pairs an English-keyed radius table with its Indonesian wording, on the same radii. */
function keyed(
  english: ReadonlyMap<number, string>,
  indonesian: Readonly<Record<string, string>>,
): ReadonlyMap<number, string> {
  return new Map([...english].map(([radius, word]) => [radius, indonesian[word] ?? word]));
}

const AREA_TEXT = keyed(EN_WORDS.areaText, {
  adjacent: "yang bersebelahan",
  nearby: "di sekitar",
  "in the area": "di area ini",
  "in earshot": "dalam jangkauan suara",
  "in compass range": "dalam jangkauan kompas",
});

/** The same radii, said of something near "kamu". */
const AREA_OF_YOU = keyed(EN_WORDS.areaText, {
  adjacent: "di sebelahmu",
  nearby: "di dekatmu",
  "in the area": "di area sekitarmu",
  "in earshot": "dalam jangkauan suaramu",
  "in compass range": "dalam jangkauan kompasmu",
});

const AREA_AROUND_TARGET = keyed(EN_WORDS.areaAroundTarget, {
  "adjacent to it": "di sebelahnya",
  "nearby it": "di dekatnya",
  "in the area around it": "di area sekitarnya",
  "in earshot of it": "dalam jangkauan suaranya",
});

const AREA_AROUND_CREATED = keyed(EN_WORDS.areaAroundCreated, {
  "adjacent to that creature": "di sebelah makhluk itu",
  "near that creature": "di dekat makhluk itu",
  "in earshot of that creature": "dalam jangkauan suara makhluk itu",
});

function areaOr(radius: number, fallback: string): string {
  return AREA_TEXT.get(radius) ?? `dalam radius ${fallback}`;
}

function ofYou(radius: number, fallback: string): string {
  return AREA_OF_YOU.get(radius) ?? `dalam radius ${fallback} darimu`;
}

const CATEGORY_NAME: Record<Category, string> = {
  condition: "kondisi",
  hex: "kutukan",
  enchantment: "berkah",
  stance: "kuda-kuda",
  preparation: "persiapan",
  glyph: "glif",
  shout: "teriakan",
  chant: "nyanyian",
  echo: "gema",
  "weapon-spell": "mantra senjata",
  item: "item",
  form: "wujud",
  "skill-effect": "efek skill",
  environment: "efek lingkungan",
};

function category(category: Category): string {
  return CATEGORY_NAME[category];
}

/** Indonesian takes no article: "terkena kutukan". */
function aCategory(which: Category): string {
  return category(which);
}

/** Indonesian nouns do not change for the plural: "3 kutukan", "semua kutukan". */
function categoryNoun(_count: number | "all", which: Category): string {
  return category(which);
}

const SKILL_WORD: Record<SkillType, string> = {
  attack: "serangan",
  spell: "mantra",
  enchantment: "berkah",
  hex: "kutukan",
  signet: "segel",
  shout: "teriakan",
  stance: "kuda-kuda",
  preparation: "persiapan",
  glyph: "glif",
  chant: "nyanyian",
  echo: "gema",
  "weapon-spell": "mantra senjata",
  "nature-ritual": "ritual alam",
  "binding-ritual": "ritual pengikat",
  ward: "pelindung",
  well: "sumur",
  "item-spell": "mantra item",
  trap: "jebakan",
  "pet-attack": "serangan pet",
  form: "wujud",
  skill: "skill",
};

const TYPE_TEXT: Record<SkillType, string> = {
  attack: "Serangan.",
  spell: "Mantra.",
  enchantment: "Berkah.",
  hex: "Kutukan.",
  signet: "Segel.",
  shout: "Teriakan.",
  stance: "Kuda-kuda.",
  preparation: "Persiapan.",
  glyph: "Glif.",
  chant: "Nyanyian.",
  echo: "Gema.",
  "weapon-spell": "Mantra senjata.",
  "nature-ritual": "Ritual alam.",
  "binding-ritual": "Ritual pengikat.",
  ward: "Pelindung.",
  well: "Sumur.",
  "item-spell": "Mantra item.",
  trap: "Jebakan.",
  "pet-attack": "Serangan pet.",
  form: "Wujud.",
  skill: "Skill.",
};

function typeName(type: SkillType): string {
  return SKILL_WORD[type];
}

/** Ids describe.ts hands over untranslated, inside otherwise Indonesian text. */
const RAW_WORD: Readonly<Record<string, string>> = {
  ...SKILL_WORD,
  ...CATEGORY_NAME,
  "weapon spell": "mantra senjata",
  "nature ritual": "ritual alam",
  "binding ritual": "ritual pengikat",
  "item spell": "mantra item",
  "pet attack": "serangan pet",
  "skill effect": "efek skill",
  minion: "minion",
  spirit: "roh",
  lead: "pembuka",
  "off-hand": "tangan kedua",
  dual: "ganda",
  melee: "jarak dekat",
  projectile: "proyektil",
  primary: "utama",
  elemental: "elemen",
  elite: "Elite",
};

const RAW_ID =
  /\b(?:weapon[- ]spell|nature[- ]ritual|binding[- ]ritual|item[- ]spell|pet[- ]attack|skill[- ]effect|off-hand|[a-z]+)\b/g;

function ids(text: string): string {
  return text.replace(RAW_ID, (word) => RAW_WORD[word] ?? word);
}

function spaced(word: string): string {
  return RAW_WORD[word] ?? word.replaceAll("-", " ");
}

const NEEDED_WEAPON: Record<Weapon, string> = {
  axe: "kapak",
  sword: "pedang",
  hammer: "palu",
  daggers: "belati",
  scythe: "sabit",
  spear: "tombak",
  bow: "busur",
  melee: "senjata jarak dekat",
};

/** A weapon class after "serangan": "serangan kapak". */
const WEAPON_WORD: Record<Weapon, string> = {
  axe: "kapak",
  sword: "pedang",
  hammer: "palu",
  daggers: "belati",
  scythe: "sabit",
  spear: "tombak",
  bow: "busur",
  melee: "jarak dekat",
};

function wielding(weapon: Weapon | undefined): string {
  return weapon === undefined ? "" : ` saat memegang ${NEEDED_WEAPON[weapon]}`;
}

function attacksWith(weapon: Weapon | undefined): string {
  return weapon === undefined ? "serangan" : `serangan ${WEAPON_WORD[weapon]}`;
}

function attackSkillsWith(weapon: Weapon | undefined): string {
  return weapon === undefined ? "skill serangan" : `skill serangan ${WEAPON_WORD[weapon]}`;
}

const DAMAGE_AFTER: Record<DamageType, string> = {
  slashing: " tebasan",
  piercing: " tusukan",
  blunt: " tumpul",
  fire: " api",
  cold: " es",
  lightning: " petir",
  earth: " tanah",
  chaos: " kekacauan",
  dark: " kegelapan",
  holy: " suci",
  shadow: " bayangan",
  typeless: "",
};

function typeWord(type: DamageType): string {
  return DAMAGE_AFTER[type];
}

function damage(amount: string, type: DamageType): string {
  return `${amount} kerusakan${typeWord(type)}`;
}

function damageKind(type: DamageType | "elemental" | "physical"): string {
  return type === "elemental"
    ? "kerusakan elemen"
    : type === "physical"
      ? "kerusakan fisik"
      : `kerusakan${typeWord(type)}`;
}

/** A damage kind that reached a sentence as its id, with or without its space: " fire". */
function kindWord(kind: string): string {
  const raw = kind.trim();
  return raw in DAMAGE_AFTER ? DAMAGE_AFTER[raw as DamageType] : kind;
}

function share(fraction: number): string {
  return fraction === 0.5 ? "separuh" : `${String(Math.round(fraction * 100))}%`;
}

function damageTaken(multiplier: number): string {
  if (multiplier === 2) {
    return "dua kali lipat";
  }
  if (multiplier === 0.5) {
    return "separuh";
  }
  return `${String(Math.round(multiplier * 100))}%`;
}

/** The "if" wrappers, on the Indonesian sentences this file makes. */
function requiresWording(text: string): string {
  return text.replace(/^Jika /, "Hanya jika ");
}

function requirementWording(text: string): string {
  return text.startsWith("Jika ") ? `hanya ${lowerFirst(text)}` : lowerFirst(text);
}

function requirementLine(text: string): string {
  return lowerFirst(text).replace(/\.$/, "");
}

function joinConditions(texts: readonly string[], empty: string, link: string): string {
  const [first, ...rest] = texts;
  return [first ?? empty, ...rest.map((text) => text.replace(/^Jika /, ""))].join(link);
}

function negatedText(text: string): string {
  const rules: readonly (readonly [RegExp, (...match: string[]) => string])[] = [
    [/^Jika (target|ia|kamu) tidak /, (_, who = "") => `Jika ${who} `],
    [/^Jika (target|ia|kamu) sedang /, (_, who = "") => `Jika ${who} tidak sedang `],
    [/^Jika (target|ia|kamu) terkena /, (_, who = "") => `Jika ${who} tidak terkena `],
    [/^Jika (target|ia|kamu) adalah /, (_, who = "") => `Jika ${who} bukan `],
    [
      /^Jika (target|ia|kamu) memiliki kurang dari /,
      (_, who = "") => `Jika ${who} memiliki setidaknya `,
    ],
    [/^Jika (target|ia|kamu) memiliki /, (_, who = "") => `Jika ${who} tidak memiliki `],
    [/^Jika (target|ia|kamu) /, (_, who = "") => `Jika ${who} tidak `],
  ];
  for (const [pattern, replacement] of rules) {
    if (pattern.test(text)) {
      return text.replace(pattern, replacement);
    }
  }
  return `Kecuali ${lowerFirst(text.replace(/^Jika /, ""))}`;
}

/** Said of "kamu" rather than "target". */
function yourCondition(text: string): string {
  return text.startsWith("Jika target ")
    ? secondPerson(text.replace(/^Jika target /, "Jika kamu "))
    : text;
}

function ifItWording(text: string): string {
  return text.replace(/^Jika target\b/, "Jika ia");
}

/** A condition on "target" turned into a relative clause on those reached. */
function onlyIfWording(text: string): string {
  return lowerFirst(text)
    .replace(/^jika target /, "")
    .replaceAll(" atau target ", " atau ")
    .replaceAll(" dan target ", " dan ");
}

const TRIGGER_WHEN: DescribeWords["triggerWhen"] = {
  "bearer-casts-spell": "merapal mantra",
  "bearer-attacks": "menyerang",
  "bearer-attack-begins": "menyerang",
  "bearer-uses-skill": "memakai skill",
  "bearer-applies-hex": "memberi kutukan",
  "bearer-hits": "mengenai sasaran dengan serangan",
  "bearer-fails-to-hit": "gagal mengenai sasaran",
  "bearer-takes-physical-damage": "menerima kerusakan fisik",
  "bearer-takes-elemental-damage": "menerima kerusakan elemen",
  "bearer-takes-damage": "menerima kerusakan",
  "bearer-takes-damage-from-foe": "menerima kerusakan atau Darahnya diserap musuh",
  "bearer-health-drops-below":
    "terkena kerusakan yang membuat Darahnya turun di bawah ambang batas",
  "bearer-fatal-damage-negated": "lolos dari kerusakan mematikan",
  "bearer-hit-by-attack": "terkena serangan musuh",
  "bearer-targeted-by-foe": "menjadi sasaran mantra atau serangan musuh",
  "bearer-healed-by-skill": "dipulihkan oleh skill",
  "bearer-blocks-melee": "menangkis serangan jarak dekat",
  "bearer-blocks-projectile": "menangkis proyektil",
  "bearer-blocks": "menangkis serangan",
  "bearer-interrupted": "terinterupsi",
  "bearer-knocked-down": "dijatuhkan",
  "bearer-sacrifices-health": "mengorbankan Darah",
  "bearer-knockdown-prevented": "lolos dari dijatuhkan",
  "bearer-gains-hex-or-enchantment": "mendapat kutukan atau berkah",
  "bearer-gains-enchantment": "mendapat berkah",
  "bearer-loses-enchantment": "kehilangan berkah",
  "bearer-loses-condition": "kehilangan kondisi",
  "bearer-creates-creature": "menciptakan makhluk",
  "bearer-gains-condition": "mendapat kondisi baru",
  "bearer-chant-or-shout-ends": "kehilangan efek nyanyian atau teriakan",
  "bearer-energy-empty": "kehabisan Energi",
  "bearer-energy-drops-empty": "turun ke 0 Energi",
  "source-targets-bearer": "menjadi sasaran skillmu",
  "source-bearer-apart": "berada jauh darimu",
  "bearer-dies": "mati",
  ends: "berakhir",
  "ends-early": "berakhir lebih awal",
  expires: "habis",
};

/** A third-person phrase said to its holder: Indonesian verbs keep their form, only "-nya" becomes "-mu". */
function secondPerson(phrase: string): string {
  return phrase.replace(/\b(Energi|Darah|pada|dari|atas|sekitar|dekat)nya\b/g, "$1mu");
}

const ARROWS_WHEN: DescribeWords["arrowsWhen"] = {
  "bearer-hits": "mengenai sasaran",
  "bearer-fails-to-hit": "meleset",
};

const NEXT_SKILL = "saat berikutnya ia memakai skill";
const YOUR_NEXT_SKILL = "saat berikutnya kamu memakai skill";
const DROPPED = "efek saat dilepaskan";

const SPLASH_SIDE: DescribeWords["splashSide"] = {
  foes: "musuh",
  "foe-creatures": "makhluk musuh",
  "foe-minions": "minion musuh",
  allies: "sekutu",
  "non-spirit-allies": "sekutu yang bukan roh",
  party: "anggota party",
  "own-spirits": "roh milikmu",
  "own-minions": "minion lain milikmu",
  "allied-minions": "minion sekutu",
};

const AREA_WHO: DescribeWords["areaWho"] = {
  enemies: "Musuh",
  allies: "Sekutu",
  all: "Semua makhluk",
};

const AURA_WHO: DescribeWords["auraWho"] = {
  all: "Makhluk yang bukan roh",
  allies: "Sekutu yang bukan roh",
  foes: "Musuh yang bukan roh",
};

const TARGET_TEXT: DescribeWords["targetText"] = {
  self: "Diri sendiri",
  "single-enemy": "Satu musuh",
  "single-ally": "Satu sekutu",
  "single-other-ally": "Satu sekutu lain",
  "single-any": "Satu target apa saja",
  "single-dead-ally": "Satu sekutu yang sudah mati",
  "allied-spirit": "Satu roh sekutu",
  "enemy-spirit": "Satu roh musuh",
  "enemy-minion": "Satu minion musuh",
  "own-minion": "Satu minion milikmu",
  "allied-minion": "Satu minion sekutu",
  "allied-summoned-creature": "Satu makhluk panggilan sekutu",
  "single-ally-not-spirit": "Satu sekutu, bukan roh",
  companion: "Pet milikmu",
  "living-companion": "Pet milikmu yang masih hidup",
};

function chainRole(role: string): string {
  return RAW_WORD[role] ?? role;
}

function who(selfOnly: boolean): string {
  return selfOnly ? "kamu" : "ia";
}

function whom(selfOnly: boolean): string {
  return selfOnly ? "dirimu" : "dirinya";
}

/** A status's typed armor, "+30 api zirah" as describe.ts joins it, in Indonesian order. */
const kindedArmor = (text: string): string =>
  text.replace(/^(\S+) (.+) zirah$/, (_, amount: string, kind: string) => {
    const words = kind
      .split(" ")
      .map((word) => (word in DAMAGE_AFTER ? DAMAGE_AFTER[word as DamageType].trim() : word));
    return `${amount} zirah terhadap kerusakan ${words.join(" ")}`;
  });

/** "kamu kutukan" as countAll joins it: the owner after the noun. */
function counted(text: string): { readonly noun: string; readonly owner: string | undefined } {
  const match = /^(kamu|target)⁣ (.*)$/.exec(text);
  return match === null
    ? { noun: text, owner: undefined }
    : { noun: match[2] ?? "", owner: match[1] };
}

function ownerOf(owner: string): string {
  return owner === "kamu" ? "milikmu" : `milik ${owner}`;
}

function countedNoun(text: string): string {
  const { noun, owner } = counted(text);
  return owner === undefined ? `jumlah ${noun}` : `jumlah ${noun} ${ownerOf(owner)}`;
}

/** A creature a skill makes that is not named after it: a minion, a pet. */
const CREATURE: Readonly<Record<string, string>> = {
  "Bone Fiend": "Iblis Tulang",
  "Bone Horror": "Horor Tulang",
  "Bone Minion": "Minion Tulang",
  "Flesh Golem": "Golem Daging",
  Fury: "Roh Amarah",
  "Jagged Horror": "Horor Bergerigi",
  "Shambling Horror": "Horor Terseok",
  "Vampiric Horror": "Horor Vampir",
  Wolf: "Serigala",
};

function creature(name: string): string {
  return CREATURE[name] ?? name;
}

const PROFESSIONS: readonly string[] = Object.values(game.professions);

/** Whose a skill is: "Necromancer", "Sihir Api", "Sihir Darah Necromancer". */
function ownerPhrase(owners: string): string {
  const text = owners.trim();
  if (text === "") {
    return "";
  }
  const profession = PROFESSIONS.find((name) => text === name || text.startsWith(`${name} `));
  const scope = (rest: string): string =>
    rest === "elemental" ? "elemen" : rest === "primary" ? "atribut utama" : ids(rest);
  if (profession === undefined) {
    return scope(text);
  }
  const rest = text.slice(profession.length).trim();
  return rest === "" ? profession : `${scope(rest)} ${profession}`;
}

/** A skill noun with the owners describe.ts put before it, in Indonesian order. */
function ownedNoun(text: string, heads: readonly string[]): string {
  const head = [...heads]
    .sort((a, b) => b.length - a.length)
    .find((word) => text === word || text.endsWith(` ${word}`));
  if (head === undefined) {
    return text;
  }
  const owners = text.slice(0, text.length - head.length).trim();
  return owners === "" ? head : `${head} ${ownerPhrase(owners)}`;
}

const SPELL_WORDS = ["mantra", ...Object.values(SKILL_WORD)];

const COUNTED_HEADS = [
  ...SPELL_WORDS,
  ...Object.values(WEAPON_WORD).map((word) => `serangan ${word}`),
];

/** What a count counts, an attribute describe.ts put first ("Beast Mastery skill") said after. */
function counter(text: string): string {
  return ownedNoun(ids(text), COUNTED_HEADS);
}

/** "bukan kutukan Elite Adrenalin Mesmer berkah skill", as joined, said in Indonesian order. */
function skillWords(text: string): string {
  let rest = text.trim();
  const tail: string[] = [];
  let nonText = "";
  if (rest.startsWith("bukan ")) {
    const word = [...Object.values(SKILL_WORD)]
      .sort((a, b) => b.length - a.length)
      .find((candidate) => rest.startsWith(`bukan ${candidate}`));
    if (word !== undefined) {
      nonText = `yang bukan ${word}`;
      rest = rest.slice(`bukan ${word}`.length).trim();
    }
  }
  for (const word of ["Elite", "Adrenalin"]) {
    if (rest.startsWith(`${word} `) || rest === word) {
      tail.push(word);
      rest = rest.slice(word.length).trim();
    }
  }
  if (nonText !== "") {
    tail.push(nonText);
  }
  rest = rest.replace(/ ?skill$/, "");
  const type = [...Object.values(SKILL_WORD)]
    .sort((a, b) => b.length - a.length)
    .find((word) => rest === word || rest.endsWith(` ${word}`));
  const owners = type === undefined ? rest : rest.slice(0, rest.length - type.length).trim();
  return [
    type === undefined || type === "skill" ? "skill" : `skill ${type}`,
    ...(owners === "" ? [] : [ownerPhrase(owners)]),
    ...tail,
  ].join(" ");
}

/** Own-skill modifiers (describe.ts joins them in English order), put in Indonesian order. */
function tidy(text: string): string {
  return text.replace(
    /⁣W(kamu|target)(?:⁣N([^⁣]*)⁣E)? (⁣R )?([^⁣]*?)⁣K([^⁣]*)⁣/g,
    (
      _,
      whose: string,
      uses: string | undefined,
      half: string | undefined,
      owners: string,
      kind: string,
    ) =>
      [
        uses === undefined || uses === "1" ? "" : `${uses} `,
        kind,
        half === undefined ? "" : " jarak setengah",
        owners.trim() === "" ? "" : ` ${ownerPhrase(owners)}`,
        uses === undefined ? "" : " berikutnya",
        ` ${ownerOf(whose)}`,
      ].join(""),
  );
}

/** An area word said around "kamu": "di sekitar" becomes "di sekitarmu". */
const AROUND_YOU: ReadonlyMap<string, string> = new Map(
  [...AREA_TEXT].map(([radius, word]) => [word, AREA_OF_YOU.get(radius) ?? word]),
);

function aroundYou(area: string): string {
  return AROUND_YOU.get(area) ?? `${area} darimu`;
}

/** Those an area word reaches, said around "target itu". */
function aroundThatTarget(upTo: string): string {
  if (upTo.endsWith(" yang bersebelahan")) {
    return `${upTo} dengan target itu`;
  }
  if (/ (?:di sekitar|dalam jangkauan suara|dalam jangkauan kompas)$/.test(upTo)) {
    return `${upTo} target itu`;
  }
  if (upTo.endsWith(" di area ini")) {
    return `${upTo.slice(0, -" di area ini".length)} di area sekitar target itu`;
  }
  return `${upTo} dari target itu`;
}

const DIVINE_FAVOR = game.attributes["monk.divine-favor"];

export default {
  capitalize,
  lowerAll: lowerFirst,
  spaced,
  typeName,
  typeFirstWord: (type) => SKILL_WORD[type],
  blockAnswerWording: (text) =>
    text.replace(/^saat berikutnya (?:kamu|ia) menangkis /, "jika yang ditangkis adalah "),
  loseWording: (text, fromSource, bearerIsFoe) =>
    text
      .replace(
        /^[Tt]arget kehilangan/,
        fromSource ? "kamu kehilangan" : bearerIsFoe ? "ia kehilangan" : "kehilangan",
      )
      .replace(/Energi yang dimilikinya/, "Energi yang kamu miliki"),
  bearerWording: (text, bearerIsCaster) =>
    text
      .replace(/^[Tt]arget mendapat/, "ia mendapat")
      .replace(/^[Tt]arget kehilangan/, bearerIsCaster ? "kamu kehilangan" : "ia kehilangan"),
  ifItWording,
  gainWording: (text) => lowerFirst(text).replace(/^memulihkan /, ""),
  loseTargetWording: (text) => lowerFirst(text).replace(/^target kehilangan/, "kehilangan"),
  stealsWording: (text) => lowerFirst(text),
  returnedWording: (text) =>
    lowerFirst(text).replace(/^menghidupkan kembali target/, "dihidupkan kembali"),
  yourMinionsWording: (text) => text.replace(/^Minion lain milikmu/, "Minion milikmu"),
  onlyIfWording,
  splashOnlyClause: (condition) => (condition === "" ? "" : ` yang ${condition}`),
  eachOfWording: (reached, condition) =>
    condition === "" ? reached : `setiap ${reached} yang ${condition}`,
  requiresWording,
  requirementWording,
  requirementLine,
  anyOfWording: (texts) => joinConditions(texts, "Tidak pernah", " atau "),
  allOfWording: (texts) => joinConditions(texts, "Selalu", " dan "),
  seconds,
  blockedAttacks: { all: "serangan", melee: "serangan jarak dekat", projectile: "proyektil" },
  blockedAttack: { all: "serangan", melee: "serangan jarak dekat", projectile: "proyektil" },
  damageTaken,
  triggerWhen: TRIGGER_WHEN,
  secondPerson,
  arrowsWhen: ARROWS_WHEN,
  chantOrShoutEnds: "setiap kali efek nyanyian atau teriakan padanya berakhir",
  energyEmpty: "jika Energinya mencapai 0",
  dropped: DROPPED,
  targetsWords: { ally: "sekutu", "other-ally": "sekutu lain", foe: "musuh" },
  nextSkill: NEXT_SKILL,
  yourNextSkill: YOUR_NEXT_SKILL,
  creates: "setiap kali kamu menciptakan makhluk",
  areaAroundCreated: AREA_AROUND_CREATED,
  nextSkillKind: {
    "attack-skill": ["skill serangan", "skill serangan"],
    spell: ["mantra", "mantra"],
    hex: ["kutukan", "kutukan"],
    signet: ["segel", "segel"],
    "signet-at-foe": ["segel yang diarahkan ke musuh", "segel yang diarahkan ke musuh"],
    "shout-or-chant": ["teriakan atau nyanyian", "teriakan atau nyanyian"],
    any: ["skill", "skill"],
  },
  lowerFirst,
  aCategory,
  negatedText,
  yourCondition,
  typeWord,
  splashSide: SPLASH_SIDE,
  auraWho: AURA_WHO,
  groundAnchorText: {
    caster: "di posisimu",
    corpse: "di posisinya",
    target: "di posisi targetmu",
  },
  share,
  categoryNoun,
  weaponText: {
    axe: "Serangan kapak",
    sword: "Serangan pedang",
    hammer: "Serangan palu",
    daggers: "Serangan belati",
    scythe: "Serangan sabit",
    spear: "Serangan tombak",
    bow: "Serangan busur",
    melee: "Serangan jarak dekat",
  },
  chainRoleText: {
    lead: "Serangan pembuka.",
    "off-hand": "Serangan tangan kedua.",
    dual: "Serangan ganda.",
  },
  followsText: {
    lead: "Harus menyusul serangan pembuka.",
    "off-hand": "Harus menyusul serangan tangan kedua.",
    dual: "Harus menyusul serangan ganda.",
  },
  neededWeapon: NEEDED_WEAPON,
  weaponWord: WEAPON_WORD,
  typeText: TYPE_TEXT,
  areaText: AREA_TEXT,
  areaAroundTarget: AREA_AROUND_TARGET,
  targetText: TARGET_TEXT,
  areaWho: AREA_WHO,
  s: () => " detik",
  onTarget: () => "pada target",
  composedLastsAtBase: (p) => (p.lasts === p.at ? p.base : `${seconds(p.lasts)} (${p.base})`),
  attributes: (p) => `atribut ${p.name}`,
  attributes2: () => "atribut",
  attributePrimaryS: (p) => (p.scope === "primary" ? "atribut utama" : `atribut ${ids(p.scope)}`),
  setTo: (p) => `${p.scope} diatur ke ${p.rank}`,
  allAttributes: () => "semua atribut",
  toAllAllAttributes: (p) => `${p.amount} untuk ${p.value}`,
  renewedWheneverAChantOrShoutEnds: (p) =>
    `diperbarui setiap kali efek nyanyian atau teriakan pada ${whom(p.selfOnly)} berakhir`,
  renewedWheneverYouCastItCastsA: (p) => `diperbarui setiap kali ${who(p.selfOnly)} merapal mantra`,
  reappliedWheneverYouCastItCastsA: (p) =>
    `dipasang ulang setiap kali ${who(p.selfOnly)} merapal mantra pada musuh`,
  renewedWheneverYouTakeItTakesElemental: (p) =>
    `diperbarui setiap kali ${who(p.selfOnly)} menerima kerusakan elemen`,
  renewedWheneverAnEnchantmentOnYouIt: (p) =>
    `diperbarui setiap kali berkah pada ${whom(p.selfOnly)} berakhir`,
  gainAdrenalineFasterSlower: (p) =>
    `mendapat Adrenalin ${p.shown} lebih ${p.faster > 0 ? "cepat" : "lambat"}`,
  onTheBearerExpireFaster: (p) => `${p.what} pada pembawa habis ${p.stat} lebih cepat`,
  enchantmentsAndStances: () => "berkah dan kuda-kuda",
  enchantments: () => "berkah",
  stances: () => "kuda-kuda",
  yourAttacksAgainstItHaveCriticalChance: (p) =>
    `seranganmu terhadapnya punya peluang kritis ${p.criticalChanceBonus}%`,
  armorAgainstYourAttacksWhileItHas: (p) =>
    `${p.armorModifier} zirah terhadap seranganmu${p.onlyWhileNoOtherHex ? " selama ia tidak terkena kutukan lain" : ""}`,
  youTheBearer: (p) => (p.selfOnly ? "kamu" : "pembawa"),
  endsIfYouEndsIfTheBearer: (p) =>
    p.selfOnly
      ? `berakhir jika kamu ${secondPerson(p.phrase)}`
      : `berakhir jika pembawa ${p.phrase}`,
  healthDegeneration: (p) => `−${p.healthPips} degenerasi Darah`,
  healthRegeneration: (p) => `+${p.healthPips} regenerasi Darah`,
  healthRegenerationForEachEnchantmentOnYou: (p) =>
    `+${p.pips} regenerasi Darah untuk setiap berkah padamu (maksimal ${p.max})`,
  energyDegeneration: (p) => `−${p.energyPips} degenerasi Energi`,
  energyRegeneration: (p) => `+${p.energyPips} regenerasi Energi`,
  healthLostPerSkill: (p) => `−${p.amount} Darah untuk setiap skill yang dipakai`,
  healthRegenerationForEachConditionOnYou: (p) =>
    `${p.healthPipsPerCondition} regenerasi Darah untuk setiap kondisi padamu`,
  health: () => "Darah",
  hex: () => "kutukan",
  energy: () => "Energi",
  condition: () => "kondisi",
  regenerationForEachOnYou: (p) => `${p.pips} regenerasi ${p.what} untuk setiap ${p.each} padamu`,
  armorWhileWielding: (p) => `${p.sign}${p.armorModifier} zirah${wielding(p.weapon)}`,
  armorWhileNotMoving: (p) => `${p.armorWhileStill} zirah saat diam`,
  healthPerSecondWhileMoving: (p) =>
    `${p.healthPerSecondWhileMoving} Darah per detik saat bergerak`,
  healthPerSecond: (p) => `+${p.healthPerSecond} Darah per detik`,
  healthPerSecondMoreInEarshotOf: (p) =>
    `tambahan +${p.healthPerSecondNearSpirit} Darah per detik saat berada dalam jangkauan suara roh`,
  spellsCastInEarshotOfASpirit: (p) =>
    `cooldown mantra yang dirapal dalam jangkauan suara roh ${p.faster}% lebih cepat`,
  chanceToDoubleStrikeWhileWielding: (p) =>
    `+${p.chance}% peluang menyerang dua kali${wielding(p.weapon)}`,
  armorNotBelow: (p) => `−${p.amount} zirah (tidak kurang dari ${p.floor})`,
  movesAtSpeed: (p) => `bergerak dengan kecepatan ${p.speed}%`,
  movesAtSpeedWhileEnchanted: (p) => `bergerak dengan kecepatan ${p.speed}% saat diberkahi`,
  speedBoostsHaveNoEffect: () => "efek penambah kecepatan tidak berpengaruh",
  cannotGainAdrenaline: () => "tidak bisa mendapat Adrenalin",
  whenThisEndsYouReturnToWhere: () =>
    "saat efek ini berakhir, kamu kembali ke tempat kamu merapalnya",
  whenThisEndsYouShadowStepTo: (p) =>
    `saat efek ini berakhir, kamu melakukan Langkah Bayangan ke sekutu yang kamu beri efek ini, dan semua skillmu nonaktif selama ${p.seconds} detik`,
  ofAttacksMiss: (p) => `${p.attackMissChance}% serangan meleset`,
  maximumHealthAtMost: (p) => `−${p.fraction}% Darah maksimal (paling banyak ${p.cap})`,
  maximumHealth: (p) => `+${p.maxHealthBonus} Darah maksimal`,
  maximumHealthPerEnchantment: (p) =>
    `+${p.maxHealthBonusPerEnchantment} Darah maksimal untuk setiap berkah`,
  maximumEnergy: (p) => `+${p.maxEnergyBonus} Energi maksimal`,
  maximumHealthPerPointOfMaximumEnergy: (p) =>
    `+${p.per} Darah maksimal untuk setiap poin Energi maksimal`,
  yourMinionsDealDamage: (p) => `minion milikmu memberi ${p.minionDamageBonus} kerusakan`,
  loseMaximumHealthEachTimeAMinion: (p) =>
    `kehilangan ${p.minionHitHealthLossPercent}% Darah maksimal setiap kali minion milikmu mengenai sasaran`,
  conditionsYouWouldReceiveGoToYour: () =>
    "kondisi yang seharusnya kamu terima berpindah ke minion milikmu yang terdekat",
  healing: (p) => `${p.more ? "+" : "−"}${p.change} pemulihan`,
  weaponDamage: (p) => `${p.change}% kerusakan senjata`,
  dealsDamage: (p) => `memberi ${p.more ? "+" : "−"}${p.change} kerusakan`,
  noDeathPenalty: () => "tidak ada penalti kematian",
  whenTheBearerDiesSoDoesIts: () => "saat pembawa mati, perapalnya ikut mati",
  alliesYouResurrectReturnWithHealthAnd: (p) =>
    `sekutu yang kamu hidupkan kembali bangkit dengan +${p.health} Darah dan +${p.energy} Energi`,
  youDieTheBearerDiesWhenIt: (p) =>
    `${p.selfOnly ? "kamu mati" : "pembawa mati"} saat efek ini berakhir`,
  leavesAnExploitedCorpse: () => "meninggalkan mayat yang sudah dieksploitasi",
  takeFromPhysicalDamage: (p) => `menerima ${p.sign}${p.amount} dari kerusakan fisik`,
  elementalDamageTakenIsDamage: (p) =>
    `kerusakan elemen yang diterima menjadi ${damageKind(p.elementalDamageTakenAs)}`,
  physicalDamageTakenIsDamage: (p) =>
    `kerusakan fisik yang diterima menjadi ${damageKind(p.physicalDamageTakenAs)}`,
  physicalDamageDealtIsDamage: (p) =>
    `kerusakan fisik yang diberikan menjadi ${damageKind(p.physicalDamageDealtAs)}`,
  elementalDamageDealtIsDamage: (p) =>
    `kerusakan elemen yang diberikan menjadi ${damageKind(p.elementalDamageDealtAs)}`,
  takeFromSpiritsAttacks: (p) => `menerima ${p.damageFromSpiritAttacks} dari serangan roh`,
  attacksAttacksDealDamage: (p) =>
    `${attacksWith(p.weapon)} memberi ${damageKind(p.attackDamageType)}`,
  attacksHaveArmorPenetration: (p) => `serangan menembus ${p.attackArmorPenetration}% zirah`,
  attacksAttacksDealLessMoreDamage: (p) =>
    `${attacksWith(p.weapon)} memberi ${p.amount} kerusakan lebih ${p.delta < 0 ? "sedikit" : "banyak"}`,
  and: () => " dan ",
  immuneToAnd: (p) => `kebal terhadap ${p.names}`,
  setOnFire: () => "terbakar",
  or: () => " atau ",
  cannotBeOr: (p) => `tidak bisa terkena ${p.names}`,
  attacksFromAttacks: (p) =>
    `${p.adrenalineGain}${p.adrenalineGainFasterFrom === "attacks" ? " dari serangan" : ""}`,
  yourEliteEliteSkillSUse: (p) =>
    `${p.skillType === "elite" ? "skill Elite" : ids(p.skillType)} milikmu memakai ${p.name}`,
  uses: (p) => (p.skillType === "elite" ? "skill Elite" : ids(p.skillType)),
  sUse: (p) => `${p.uses} ${p.skillType === "elite" ? "skill Elite" : ids(p.skillType)}`,
  yourNext: (p) => `${p.next} berikutnya milikmu memakai ${p.name}`,
  spellsTakeAsLongToCast: (p) => `mantra butuh waktu rapal ${p.castTimeMultiplier} kali lipat`,
  skillsButAttacksTakeAsLongTo: (p) =>
    `skill, kecuali serangan, butuh waktu aktivasi ${p.skillActivationMultiplier} kali lipat`,
  spellsAreInterruptedByAttacks: () => "mantra terinterupsi oleh serangan",
  slowerFaster: (p) => (p.attackDurationMultiplier > 1 ? "lebih lambat" : "lebih cepat"),
  attacksWhileWielding: (p) => `menyerang ${p.change}% ${p.way}${wielding(p.weapon)}`,
  conditionsYouApplyLastLongerWhileWielding: (p) =>
    `kondisi yang kamu berikan bertahan ${p.longer}% lebih lama${wielding(p.weapon)}`,
  enchantmentsYouMaintainCostTheUpkeep: (p) =>
    `berkah yang kamu pertahankan memakan biaya pemeliharaan ${p.upkeepMultiplier} kali lipat`,
  spellsThatCauseOvercastCauseMoreAs: (p) =>
    `mantra yang menimbulkan Overcast menimbulkan tambahan ${p.overcastSurcharge} saat selesai dirapal`,
  arrowsMoveAsFast: (p) => `anak panah melesat ${p.projectileSpeedMultiplier} kali lebih cepat`,
  cannotCastSpells: () => "tidak bisa merapal mantra",
  cannotAttack: () => "tidak bisa menyerang",
  cannotUseResurrectionSkills: () => "tidak bisa memakai skill kebangkitan",
  cannotBeTheTargetOfEnemySpells: (p) =>
    p.whileCasting
      ? "tidak bisa menjadi sasaran mantra musuh saat sedang merapal mantra"
      : "tidak bisa menjadi sasaran mantra musuh",
  cannotBeTheTargetOfSpells: () => "tidak bisa menjadi sasaran mantra",
  hostileSpellsTargetingYouFail: () => "mantra musuh yang menyasarmu gagal",
  attacksAgainstYouMiss: () => "serangan terhadapmu meleset",
  strippedOfAllEnchantmentsAndCannotBe: () =>
    "kehilangan semua berkah dan tidak bisa diberi berkah",
  cannotBeTheTargetOfEnchantments: () => "tidak bisa menjadi sasaran berkah",
  cannotUseShoutsOrChants: () => "tidak bisa memakai teriakan atau nyanyian",
  cannotUseSignets: () => "tidak bisa memakai segel",
  cannotBlockItsCasterSAttacks: () => "tidak bisa menangkis serangan perapalnya",
  cannotBeBlockedByBlindedFoes: () => "tidak bisa ditangkis musuh yang sedang Buta",
  cannotBlock: () => "tidak bisa menangkis",
  renewedForSecondsIfMovingAsIt: (p) =>
    `diperbarui selama ${p.renewsWhileMoving} detik jika sedang bergerak saat efek ini hampir berakhir`,
  cannotBeKnockedDown: () => "tidak bisa dijatuhkan",
  cannotBeKnockedDownByAFoe: () => "tidak bisa dijatuhkan oleh musuh",
  endsIfItPreventsAKnockdown: () => "berakhir jika efek ini mencegah kamu dijatuhkan",
  youDoNotSufferExtraDamageFrom: () =>
    "kamu tidak menerima kerusakan tambahan dari serangan kritis",
  cannotLandCriticalHits: () => "tidak bisa melancarkan serangan kritis",
  immuneToCriticalHits: () => "kebal terhadap serangan kritis",
  spellsHaveDoubleTheDivineFavorBonus: (p) =>
    `mantra ${p.attribute} mendapat bonus ${DIVINE_FAVOR} dua kali lipat`,
  attackSkillAttackSkills: (p) =>
    p.attackSkillsOnly === true
      ? "skill serangan"
      : { all: "serangan", melee: "serangan jarak dekat", projectile: "proyektil" }[p.against],
  whileBelowHealth: (p) => ` saat Darah di bawah ${p.blockBelowHealth}%`,
  whileUnderOr: (p) => ` saat terkena ${p.value}`,
  fromFoesUnderOr: (p) => ` dari musuh yang terkena ${p.value}`,
  whileAttacking: (p) => (p.blockWhileAttacking ? " saat sedang menyerang" : ""),
  blocksTheNextChanceToBlock: (p) =>
    p.once
      ? `menangkis ${p.what} berikutnya${p.attacker}${p.below}${p.under}${p.attacking}`
      : `${p.chance}% peluang menangkis ${p.what}${p.attacker}${p.below}${p.under}${p.attacking}`,
  within: (p) => areaOr(p.radius, p.radius2),
  alliesTo: (p) => `sekutu ${p.around} ${p.bearer}: ${p.status}`,
  whileWielding: (p) => ` saat memegang ${NEEDED_WEAPON[p.weapon]}`,
  whileHoldingAWeaponOtherThan: (p) => ` saat memegang senjata selain ${NEEDED_WEAPON[p.not]}`,
  againstFoesThatAreNotMoving: (p) =>
    p.criticalChanceBonusVersus === undefined ? "" : " terhadap musuh yang sedang diam",
  criticalChance: (p) => `${p.chance}% peluang kritis${p.holding}${p.versus}`,
  gainEnergyPerCriticalHit: (p) =>
    `mendapat ${p.energyPerCritical} Energi untuk setiap serangan kritis`,
  wheneverYouSuccessfullyLandACriticalHit: (p) =>
    `setiap kali kamu berhasil melancarkan serangan kritis, kamu mendapat ${p.healthPerCritical} Darah`,
  refreshesEveryTimeYouLandACritical: () =>
    "diperbarui setiap kali kamu melancarkan serangan kritis",
  theNextTimeYouLandACritical: (p) =>
    p.endsWhenFired
      ? "saat berikutnya kamu melancarkan serangan kritis"
      : "setiap kali kamu melancarkan serangan kritis",
  with: (p) =>
    p.weapon === undefined ? p.critical : `${p.critical} dengan ${NEEDED_WEAPON[p.weapon]}`,
  removeStatusFromYourTarget: (p) =>
    p.kind === "remove-status"
      ? `${p.when}: ${lowerFirst(p.text)} dari targetmu`
      : `${p.when}: ${lowerFirst(p.text)}`,
  ifOneIsRemovedYouLoseEnergy: (p) =>
    `jika salah satunya dihapus, kamu kehilangan ${p.energyIfRemoved} Energi atau efek ini berakhir`,
  endsAfterIncomingAttackS: (p) => `berakhir setelah ${p.endsAfterAttacks} serangan yang diterima`,
  endsAfterYourNextAttackSHit: (p) =>
    p.endsAfterAttackCount2 === 1
      ? "berakhir setelah seranganmu berikutnya, entah kena, meleset, atau ditangkis"
      : `berakhir setelah ${p.endsAfterAttackCount} seranganmu berikutnya, entah kena, meleset, atau ditangkis`,
  noEffectWhileUnderOr: (p) => `tidak berpengaruh saat terkena ${p.suppressedWhileUnder}`,
  yourNextAttackSCannotBeBlocked: (p) =>
    p.unblockableAttacks2 === 1
      ? "seranganmu berikutnya tidak bisa ditangkis"
      : `${p.unblockableAttacks} seranganmu berikutnya tidak bisa ditangkis`,
  attacksCannotBeBlocked: (p) => `${attacksWith(p.weapon)} tidak bisa ditangkis`,
  whileYouWieldAnAWeapon: (p) =>
    `saat kamu memegang senjata yang memberi ${damageKind(p.weaponDamage)}, ${p.hit}`,
  forEachEnchantmentRemovedSCasterLoses: (p) =>
    `untuk setiap berkah ${p.name} yang dihapus, perapal ${p.name2} kehilangan ${p.percentOfMax}% Darah maksimal`,
  with2: (p) => (p.weapon === undefined ? "" : ` dengan ${NEEDED_WEAPON[p.weapon]}`),
  endsAfterHitS: (p) => `berakhir setelah ${p.count} serangan yang kena${p.how}`,
  spellSpells: (p) => (p.one ? "mantra" : `${p.count} mantra`),
  yourNextCostsCostLessEnergy: (p) =>
    `${p.one ? "mantra" : p.next} berikutnya milikmu memakan ${p.costReduction} Energi lebih sedikit`,
  yourNextRechargesRechargeFaster: (p) =>
    `cooldown ${p.one ? "mantra" : p.next} berikutnya milikmu ${p.rechargeFaster}% lebih cepat`,
  forYourNext: (p) => `untuk ${p.next} berikutnya milikmu`,
  theirProjectilesMoveAsFast: (p) =>
    `proyektil mereka melesat ${p.projectileSpeedMultiplier} kali lebih cepat`,
  noOvercast: () => "tanpa Overcast",
  spreadsToAdjacentCombatants: () => "menyebar ke petarung yang bersebelahan",
  nextAttackSkillDamage: (p) =>
    `skill serangan berikutnya: ${lowerFirst(p.condition)}: +${p.more} kerusakan`,
  attacks: () => "menyerang",
  makesAMeleeAttack: () => "melakukan serangan jarak dekat",
  moves: () => "bergerak",
  takesDamage: (p) => `menerima ${p.damageTakenMultiplier} kerusakan`,
  takesDamageFromTheNextAttack: (p) =>
    `menerima ${damageTaken(p.attackDamageTakenMultiplier)} kerusakan dari serangan berikutnya`,
  damageTaken2: (p) => `−${p.damageReduction} kerusakan yang diterima`,
  damageTakenPerRankOfAtMost: (p) =>
    `−${p.now} kerusakan yang diterima (${p.perRank} per peringkat ${p.attribute}, maksimal ${p.max})`,
  damageTakenMoreEachHit: (p) =>
    `−${p.step} kerusakan yang diterima, bertambah ${p.step} setiap kali terkena`,
  theNextHitDealsLessDamage: (p) =>
    `serangan berikutnya yang mengenai memberi ${p.nextDamageReduction} kerusakan lebih sedikit`,
  damageTakenWhileCastingS: (p) =>
    `−${p.amount} kerusakan yang diterima saat merapal ${SKILL_WORD[p.skillType]}`,
  lessDamage: (p) => `${p.value}% ${damageKind(p.type)} lebih sedikit`,
  lessDamageFromFoesWithAHex: (p) =>
    `${p.fraction}% kerusakan lebih sedikit dari musuh yang terkena kutukan dari ${p.name}`,
  lessDamageFromFoesSufferingFrom: (p) =>
    `${p.fraction}% kerusakan lebih sedikit dari musuh yang menderita ${p.name}`,
  damageTakenFromFoesWithLessHealth: (p) =>
    `−${p.damageReductionFromWeakerFoe} kerusakan yang diterima dari musuh yang Darahnya lebih sedikit`,
  damageTakenFromFoesWithACondition: (p) =>
    `−${p.damageReductionFromConditionedFoe} kerusakan yang diterima dari musuh yang terkena kondisi`,
  lessDamageFromSpells: (p) => `${p.less}% kerusakan lebih sedikit dari mantra`,
  damageOverInASecondIsHealed: (p) =>
    `kerusakan di atas ${p.cap} dalam satu detik dipulihkan kembali`,
  physicalItsPhysicalDamageTheDamageIt: (p) =>
    p.from === "physical"
      ? "kerusakan fisik yang diterimanya"
      : "kerusakan dari serangan yang diterimanya",
  whichTakesLessOfIt: (p) => `, yang menerima ${p.reduction} lebih sedikit darinya`,
  goesToItsCaster: (p) => `${share(p.fraction)} ${p.hits} dialihkan ke perapalnya${p.less}`,
  theDamageYouTakeGoesToYour: (p) =>
    `${share(p.redirectsDamageToMinion)} kerusakan yang kamu terima dialihkan ke minion milikmu yang terdekat`,
  damageFromASingleHitIsCapped: (p) =>
    `kerusakan dari satu serangan dibatasi ${p.maxDamageFractionPerHit}% Darah maksimal`,
  eachHitItCapsCostsTheCaster: (p) =>
    `setiap serangan yang dibatasi memakan ${p.casterEnergyPerReduction} Energi perapal, dan efek ini berakhir saat perapal tidak sanggup membayarnya`,
  damageFromASingleAttackIsCapped: (p) =>
    `kerusakan dari satu serangan dibatasi ${p.attackDamageCapFraction}% Darah maksimal`,
  lifeStolen: (p) => `−${p.lifeStealReduction} Darah yang diserap`,
  yourHealthSacrificesAreLarger: (p) =>
    `Darah yang kamu korbankan ${p.sacrificeMultiplier}% lebih banyak`,
  knockdownsLastAtLeastS: (p) =>
    `efek dijatuhkan berlangsung setidaknya ${p.knockdownMinSeconds} detik`,
  itsSpiritLosesHealthEachTime: (p) => `rohnya kehilangan ${p.sourceLosesHealth} Darah setiap kali`,
  reappliedAsItWouldEndWhileYou: (p) =>
    `dipasang ulang saat hampir berakhir jika ${who(p.selfOnly)} masih terkena kutukan lain`,
  chantsAndShoutsLastLongerOnIt: (p) =>
    `nyanyian dan teriakan padanya bertahan ${p.longer}% lebih lama`,
  attacksDealLessMoreDamage: (p) =>
    `serangan memberi ${p.attackDamageDelta} kerusakan lebih ${p.attackDamageDelta2 < 0 ? "sedikit" : "banyak"}`,
  movesFaster: (p) => `bergerak ${p.moveSpeedMultiplier}% lebih cepat`,
  healthRegenerationDegeneration: (p) =>
    `${p.healthPips} ${p.healthPips2 > 0 ? "regenerasi" : "degenerasi"} Darah`,
  armor: (p) => `${p.armorModifier} zirah`,
  attacksFaster: (p) => `menyerang ${p.value}% lebih cepat`,
  aOr: (p) => ids(p.categories),
  listComma: () => ", ",
  whileUnderOr2: (p) => `saat terkena ${p.under}: ${p.gains}`,
  once: () => "sekali",
  times: (p) => `${p.stat} kali`,
  endsAfterItTakesEffect: (p) => `berakhir setelah berefek ${p.times}`,
  theNextHexFailsAndItsCaster: (p) =>
    `kutukan berikutnya gagal, dan perapalnya menerima ${p.damage} kerusakan`,
  theNextSpellItCastsAtFoe: (p) =>
    `mantra berikutnya yang ia rapal pada ${p.on === "foe-targeted" ? "musuh" : "sekutu"} gagal: ${p.what}`,
  theNextTouchSkillsUsedAgainstYou: (p) =>
    `${p.failsFoeTouchSkills} skill sentuhan berikutnya yang dipakai terhadapmu gagal`,
  foesWithinFoes: (p) =>
    p.area === undefined ? `musuh dalam radius ${p.radius}` : `musuh ${p.area}`,
  moreEachSecond: (p) => `, bertambah ${p.growth} setiap detik`,
  eachSecondItAndTakeDamage: (p) =>
    `setiap detik, ${p.hitsBearer ? "ia dan " : ""}${p.foes} menerima ${p.damage} kerusakan${kindWord(p.kind)}${p.more}`,
  second: () => "detik",
  seconds2: (p) => `${p.every} detik`,
  everySecondSeconds: (p) => `setiap ${p.value}: ${p.what}`,
  itsSpiritLosesHealthForEachOne: (p) =>
    `rohnya kehilangan ${p.amount} Darah untuk setiap yang terluka`,
  itsSpiritLosesHealthForEachOne2: (p) =>
    `rohnya kehilangan ${p.amount} Darah untuk setiap yang dipulihkan`,
  everyAttack: () => "setiap serangan",
  theNextAttack: () => "serangan berikutnya",
  theNextAttacks: (p) => `${p.times} serangan berikutnya`,
  typelessAsDamage: (p) => (p.type === "typeless" ? "" : ` sebagai ${damageKind(p.type)}`),
  ofTheDamageOfThatHitIt: (p) =>
    `${p.share}% kerusakan dari ${p.attacks} yang mengenainya berbalik ke penyerang${p.kind}, maksimal ${p.max}`,
  eachAttackItLandsHasAChance: (p) =>
    `setiap serangan yang ia daratkan punya peluang ${p.chance}% untuk melukai dirinya sendiri sebagai gantinya, maksimal ${p.max}`,
  theNextDamageOrLifeStealHeals: (p) =>
    `kerusakan atau penyerapan Darah berikutnya justru memulihkan sebanyak itu, maksimal ${p.reversesNextDamage}`,
  theNextDamageIsNegatedAndIts: (p) =>
    `kerusakan berikutnya dibatalkan dan sumbernya menerima sebanyak itu sebagai gantinya, maksimal ${p.cap}`,
  meleeAttacksNeitherHitNorFailTo: (p) =>
    `serangan jarak dekat tidak kena maupun meleset, tetapi masing-masing memberi ${p.damage} kerusakan sebagai gantinya`,
  allDamageHealsForThatMuchInstead: (p) =>
    `semua kerusakan justru memulihkan sebanyak itu, maksimal ${p.cap} per serangan`,
  theNextDamageOrLifeStealThat: (p) =>
    `kerusakan atau penyerapan Darah berikutnya yang akan membunuh ${whom(p.selfOnly)} dibatalkan`,
  whenOneAllySIsSpentIt: () =>
    "saat efek pada satu sekutu habis terpakai, efek ini berakhir pada semua yang lain",
  gainMoreStrikeStrikesOfAdrenalinePer: (p) =>
    `mendapat tambahan ${p.extraStrikesPerHit} serangan Adrenalin setiap kali mengenai`,
  skillsRechargeFaster: (p) => `cooldown skill ${p.skillRechargeFaster}% lebih cepat`,
  skillsCostMoreLessEnergy: (p) =>
    `skill memakan ${p.change}% Energi lebih ${p.change2 > 0 ? "banyak" : "sedikit"}`,
  spellsAndBindingRitualsRechargeFaster: (p) =>
    `cooldown mantra dan ritual pengikat ${p.faster}% lebih cepat`,
  spellsRechargeFaster: (p) => `cooldown mantra ${p.spellRechargeFaster}% lebih cepat`,
  bindingRitualsRechargeFaster: (p) => `cooldown ritual pengikat ${p.faster}% lebih cepat`,
  enchantmentsRechargeFaster: (p) => `cooldown berkah ${p.name} ${p.faster}% lebih cepat`,
  hexTheTargetSYour: (p) => (p.category === "hex" ? "⁣Wtarget" : "⁣Wkamu"),
  skillsHaveArmorPenetration: (p) => `skill ${p.name} menembus ${p.pierce}% zirah`,
  yourTheBearerSSkillsCannotBe: (p) =>
    `skill ${p.selfOnly ? "milikmu" : "milik pembawa"} tidak bisa diinterupsi`,
  theNextTimeYouWouldBeInterrupted: () =>
    "saat berikutnya kamu akan terinterupsi, kamu tidak terinterupsi",
  youCannotBeInterruptedEachTimeYou: (p) =>
    `kamu tidak bisa diinterupsi; setiap kali kamu akan terinterupsi, kamu kehilangan ${p.amount} Energi atau efek ini berakhir`,
  youCannotBeInterruptedEachTimeYou2: (p) =>
    `kamu tidak bisa diinterupsi; setiap kali kamu akan terinterupsi, kamu kehilangan 1 berkah ${p.profession} atau efek ini berakhir`,
  conditionsOnExpireFaster: (p) => `kondisi pada ${p.bearer} habis ${p.faster} lebih cepat`,
  hexesOnExpireFaster: (p) => `kutukan pada ${p.bearer} habis ${p.faster}% lebih cepat`,
  theNextHexOnLastsLonger: (p) =>
    `kutukan ${ids(p.of)} berikutnya pada ${p.bearer} bertahan ${p.longer} lebih lama`,
  hexesCastOnTakeAsLongTo: (p) =>
    `kutukan yang dirapal pada ${p.bearer} butuh waktu rapal ${p.times} kali lipat`,
  otherAlliesSpellsOnTakeAsLong: (p) =>
    `mantra sekutu lain pada ${p.bearer} butuh waktu rapal ${p.times} kali lipat`,
  yourSpellsOnTakeAsLongTo: (p) =>
    `mantramu pada ${p.bearer} butuh waktu rapal ${p.times} kali lipat`,
  enchantmentsCastOnCostLessEnergyMinimum: (p) =>
    `berkah yang dirapal pada ${p.bearer} memakan ${p.less} Energi lebih sedikit, minimal 1`,
  hitsWithAnAttack: () => "mengenai sasaran dengan serangan",
  failsToHit: () => "gagal mengenai sasaran",
  hitsWithAnAttackSkill: () => "mengenai sasaran dengan skill serangan",
  skillEffectEndsIfYouUseA: (p) =>
    p.selfOnly || p.category === "skill-effect"
      ? "berakhir jika kamu memakai skill"
      : "berakhir jika pembawa memakai skill",
  endsIfYouUseAnAdrenalSkill: () => "berakhir jika kamu memakai skill Adrenalin",
  endsIfYouUseANonAdrenal: () => "berakhir jika kamu memakai skill yang bukan skill Adrenalin",
  endsIfYouUseANonSkill: (p) => `berakhir jika kamu memakai skill yang bukan ${ids(p.kind)}`,
  endsIfYouUseAnAttackSkill: () => "berakhir jika kamu memakai skill serangan",
  endsIfYouUseASkillOn: () => "berakhir jika kamu memakai skill padanya",
  endsIfYouUseASkillThat: (p) => `berakhir jika kamu memakai skill yang bukan ${p.NEXT_SKILL_KIND}`,
  hexHexedEnchanted: (p) => (p.category === "hex" ? "terkena kutukan" : "diberkahi"),
  becomesOr: (p) => `menjadi ${p.gained}`,
  theBearerIsDestroyedWhenItExpires: () => "pembawa hancur saat efek ini habis",
  theMinionsYouItTookBecomeMasterless: (p) =>
    `minion yang ${who(p.selfOnly)} ambil menjadi tanpa tuan saat efek ini berakhir`,
  whenTheBearerDiesRisesWhereIt: (p) =>
    p.masterless === true
      ? `saat pembawa mati, ${p.stands} bangkit di tempat ia tumbang, tanpa tuan`
      : `saat ia mati, ${p.stands} bangkit menggantikannya`,
  composedKindBoundWhenOn: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.on],
  endsIfItEndsIfYou: (p) =>
    p.onFoe ? `berakhir jika ia ${p.when}` : `berakhir jika kamu ${secondPerson(p.when)}`,
  all: (p) =>
    p.once && p.against === "all"
      ? p.text.replace(/^saat berikutnya (?:kamu|ia) menangkis /, "jika yang ditangkis adalah ")
      : p.text,
  whileHoldingAnItem: (p) =>
    tidy(p.onlyWhileHoldingItem && !p.holdingSaid ? `${p.stats} saat memegang item` : p.stats),
  composedIndexText: (p) => tidy(p.index === 0 ? p.text : capitalize(p.text)),
  listSentence: () => ". ",
  physicalAttacks: (p) =>
    p.weapon !== undefined ? attacksWith(p.weapon) : p.physicalOnly ? "serangan fisik" : "serangan",
  attackSkillsPhysicalAttacks: (p) => (p.attackSkillsOnly ? attackSkillsWith(p.weapon) : p.value),
  foesYourHitGetFor: (p) =>
    `musuh yang terkena ${p.attacks} milikmu terkena ${p.statusName} selama ${p.durationSeconds}`,
  foesYourHitTake: (p) => `musuh yang terkena ${p.attacks} milikmu menerima ${p.riderDamage}`,
  foesYourHitLose: (p) =>
    `musuh yang terkena ${p.attacks} milikmu kehilangan ${p.count} ${categoryNoun(p.count2, p.category)}`,
  andSoDoFoesAdjacentToThem: (p) => `${p.pop}, begitu pula musuh di sebelah mereka`,
  stealUpToHealth: (p) => `${p.attacks} menyerap hingga ${p.amount} Darah`,
  yourPetSAttacksHealYouFor: (p) => `serangan pet milikmu memulihkan ${p.amount} Darahmu`,
  yourInterruptFoesTheyHit: (p) => `${p.attacks} milikmu menginterupsi musuh yang terkena`,
  your: (p) => `${p.attacks} milikmu: ${lowerFirst(p.text)}`,
  attackSkillsPhysicalAttacks2: (p) =>
    p.attackSkillsOnly
      ? attackSkillsWith(p.weapon)
      : p.weapon === undefined
        ? "serangan fisik"
        : attacksWith(p.weapon),
  foesThatBlockYourGetFor: (p) =>
    `musuh yang menangkis ${p.attacks} milikmu terkena ${p.statusName} selama ${p.durationSeconds}`,
  foesThatBlockYour: (p) => `musuh yang menangkis ${p.attacks} milikmu: ${lowerFirst(p.text)}`,
  damage: (p) => damage(p.amount, p.type),
  physical: () => "fisik",
  elemental: () => "elemen",
  armor2: () => "zirah",
  listSpace: () => " ",
  listColon: () => ": ",
  fullStop: () => ".",
  againstProjectileAttacks: (p) =>
    p.projectile ? `${kindedArmor(p.text)} terhadap proyektil` : kindedArmor(p.text),
  thatAllyIsHealedFor: (p) => `sekutu itu dipulihkan sebanyak ${p.amount} Darah`,
  youLoseItsCasterLoses: (p) => (p.bearerIsCaster ? "kamu kehilangan" : "perapalnya kehilangan"),
  energy2: (p) => `${p.who} ${p.amount} Energi`,
  orSpell: (p) => `mantra ${ownerPhrase(p.value.split(" atau ").map(ids).join(" atau "))}`,
  wheneverYouCastItCastsAnA: (p) =>
    `setiap kali ${who(p.bearerIsCaster)} merapal ${p.spell} pada sekutu, ${p.value}`,
  composedKindBoundWhenEvent: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.event],
  youOrItOr: (p) => (p.bearerIsCaster ? `kamu ${p.phrases}` : `ia ${p.phrases2}`),
  whenItOrOrAtOnce: (p) =>
    p.length === 0 ? p.death : `saat ia ${p.others}, atau seketika ${p.death}`,
  whenItOr: (p) => `saat ${/^(?:berakhir|habis)/.test(p.on) ? "efek ini" : "ia"} ${p.on}`,
  composedBearerIsCaster: (p) => (p.bearerIsCaster ? YOUR_NEXT_SKILL : NEXT_SKILL),
  theNextTime: (p) => `saat berikutnya ${p.doer}`,
  composedEventWhenOf: (p) => ARROWS_WHEN[p.event] ?? p.whenOf,
  wheneverYourArrowsOr: (p) => `setiap kali anak panahmu ${p.on}`,
  wheneverOnACreatureWithLessHealth: (p) =>
    `setiap kali ${p.doer}${p.victimHasLessHealth === undefined ? "" : " pada makhluk yang Darahnya lebih sedikit"}`,
  and2: () => ", dan ",
  andAnd: (p) => (p.when === undefined ? p.each : `${p.when}: ${p.each}`),
  youItAnd: (p) => `${p.when}: ${who(p.bearerIsCaster)} dan ${p.answer}`,
  youAndAllPartyMembersAreHealed: (p) =>
    `${DROPPED}: kamu dan semua anggota party dipulihkan sebanyak ${p.healed} Darah`,
  composedWhat: (p) => `${DROPPED}: ${p.what}`,
  meleeHitsWithAMeleeAttackHits: (p) =>
    p.weapon === "melee"
      ? "mengenai sasaran dengan serangan jarak dekat"
      : `mengenai sasaran dengan ${NEEDED_WEAPON[p.weapon]}`,
  meleeIsHitByAFoeS: (p) =>
    p.weapon === "melee"
      ? "terkena serangan jarak dekat musuh"
      : `terkena serangan ${WEAPON_WORD[p.weapon]} musuh`,
  with3: (p) => `${TRIGGER_WHEN[p.event]} dengan ${NEEDED_WEAPON[p.weapon]}`,
  youGainEnergy: (p) => `kamu mendapat ${p.amount} Energi`,
  allYourSkillsAreRecharged: () => "semua skillmu langsung selesai cooldown",
  yourPartyIsHealedFor: (p) => `party-mu dipulihkan sebanyak ${p.amount} Darah`,
  takeDamage: (p) => `${lowerFirst(p.upTo)} menerima ${damage(p.amount, p.type)}`,
  areHealedFor: (p) => `${lowerFirst(p.upTo)} dipulihkan sebanyak ${p.amount} Darah`,
  composedUpToText: (p) => `${lowerFirst(p.upTo)}: ${lowerFirst(p.text)}`,
  ifTargetFoeDiesWhileHexedWith: (p) =>
    p.bearerIsFoe
      ? "jika musuh target mati saat terkena kutukan ini"
      : "jika sekutu mati saat memiliki berkah ini",
  and3: (p) => `${p.who}, ${p.flatMap}`,
  hasASpellInterrupted: () => "mantranya terinterupsi",
  isStruckForDamageWhileUsingA: (p) =>
    `terkena ${damageKind(p.damageType)} saat sedang memakai skill`,
  takesDamageFromAFoe: (p) => `menerima ${damageKind(p.damageType)} dari musuh`,
  takesMoreThanDamageFromAFoe: (p) => `menerima lebih dari ${p.minDamage} kerusakan dari musuh`,
  hasItsHealthDroppedBelowByDamage: (p) =>
    `terkena kerusakan yang membuat Darahnya turun di bawah ${p.healthBelow}%`,
  isMoreThanFromYou: (p) => `berada lebih dari ${p.apartBeyond} darimu`,
  hitsWithAAttack: (p) => `mengenai sasaran dengan serangan ${chainRole(p.chainRole)}`,
  isHitByAnAttackAAttack: (p) =>
    `terkena ${p.role === undefined ? "serangan" : `serangan ${chainRole(p.role)}`} dari perapal`,
  blocksAAttack: (p) =>
    p.blocked === "melee" ? "menangkis serangan jarak dekat" : "menangkis proyektil",
  losesAEnchantment: (p) => `kehilangan berkah ${p.name}`,
  hex2: (p) => (p.scopeAdjective === "" ? "kutukan" : `kutukan ${ownerPhrase(p.scopeAdjective)}`),
  appliesAnAToAFoe: (p) => `memberi ${p.words} pada musuh`,
  spell: (p) => (p.type === undefined ? "mantra" : typeName(p.type)),
  onAllyAnAllyAFoe: (p) => ` pada ${p.targets === "ally" ? "sekutu" : "musuh"}`,
  castsAnA: (p) => `merapal ${ownedNoun(p.words, SPELL_WORDS)}${p.on}`,
  non: (p) => `bukan ${SKILL_WORD[p.notType]}`,
  elite: () => "Elite",
  adrenal: () => "Adrenalin",
  skill: () => "skill",
  isTargetedByYour: (p) => `menjadi sasaran ${skillWords(p.words)} milikmu`,
  on: (p) =>
    p.targets === undefined
      ? ""
      : ` pada ${{ ally: "sekutu", "other-ally": "sekutu lain", foe: "musuh" }[p.targets]}`,
  usesAnA: (p) => `memakai ${skillWords(p.words)}${p.on}`,
  health2: (p) => `${p.amount} Darah`,
  energy3: (p) => `${p.amount} Energi`,
  takeDamage2: (p) => `menerima ${damage(p.amount, p.type)}`,
  loseAllAllS: (p) => `kehilangan ${p.value === "all" ? "semua" : p.value} ${category(p.category)}`,
  all2: (p) => `semua ${p.side}`,
  upTo: (p) => `hingga ${p.maxTargets} ${p.side}`,
  withinOfThatCreature: (p) =>
    AREA_AROUND_CREATED.get(p.radius) ?? `dalam radius ${p.radius2} dari makhluk itu`,
  gain: (p) => `mendapat ${p.answer}`,
  youGain: (p) => `${p.when}: ${p.gains ? `kamu mendapat ${p.answers}` : p.answers}`,
  onIt: () => "padanya",
  damageOnIt: (p) => `${p.value}${damage(p.amount, p.type)} ${p.perCount}`,
  composedWhenWhat: (p) => `${p.when}: ${p.what}`,
  itsAdjacentAllies: () => "sekutu di sebelahnya",
  itsAlliesWithin: (p) => `sekutunya ${p.area ?? `dalam radius ${p.radius}`}`,
  itsAdjacentAlliesItsAlliesWithin: (p) =>
    !p.bearerIsFoe ? `${lowerFirst(p.foesWithin)}${p.only}` : p.value,
  bearerBlocksMeleeMeleeProjectile: (p) =>
    p.on === "bearer-blocks-melee" ? "jarak dekat" : "proyektil",
  whenYouBlockYouAndAlliesAre: (p) =>
    `saat kamu menangkis, kamu dan sekutu ${p.area} dipulihkan sebanyak ${p.amount} Darah`,
  eachBlockCostsYouEnergyOrThis: (p) =>
    `setiap tangkisan memakan ${p.amount} Energimu, atau efek ini berakhir`,
  youGainEnergyForEachSuccessfulAttack: (p) =>
    `kamu mendapat ${p.amount} Energi untuk setiap serangan ${p.kind} yang berhasil ditangkis`,
  wheneverYouBlockAAttackThisWay: (p) =>
    `setiap kali kamu menangkis serangan ${p.kind} dengan cara ini, penyerangnya menerima ${damage(p.amount, p.type)}`,
  withinOfYouFoes: (p) =>
    `musuh ${AREA_OF_YOU.get(p.radius) ?? `dalam radius ${p.radius2} darimu`}`,
  ifYouBlockAAttackSufferFrom: (p) =>
    `jika kamu menangkis serangan ${p.kind}, ${p.foes} terkena ${p.statusName} selama ${p.resolveMagnitudeAtRanks} detik`,
  ifYouBlockAAttack: (p) =>
    `jika kamu menangkis serangan ${p.kind}, ${p.foes}: ${lowerFirst(p.text)}`,
  stealsHealthFromThatFoe: (p) => `menyerap ${p.amount} Darah dari musuh itu`,
  loses: (p) => `kehilangan ${p.count} ${categoryNoun(p.count2, p.category)}`,
  itTakesDamage: (p) => `ia menerima ${damage(p.amount, p.type)}`,
  takeDamage3: (p) => `${p.splashed} menerima ${damage(p.amount, p.type)}`,
  thatAttackIsInterruptedAndAnd: (p) => `${p.when}, serangan itu terinterupsi dan ${p.hurt}`,
  itIsInterruptedAndYouLoseEnergy: (p) =>
    `${p.when}, ia terinterupsi dan kamu kehilangan ${p.amount} Energi, atau efek ini berakhir`,
  ofThatSkillSBaseEnergyCost: (p) => `${p.share} biaya Energi dasar skill itu`,
  energy4: (p) => `${p.amount} Energi`,
  youAreHealedAreHealedIsHealed: (p) =>
    p.bearerIsCaster && p.length === 0 ? "kamu dipulihkan" : "dipulihkan",
  forOfThatSkillSEnergyCost: (p) => `${p.healed} sebanyak ${p.share} biaya Energi skill itu`,
  forWord: (p) => `${p.healed} sebanyak ${p.amount} Darah`,
  plus: () => " ditambah ",
  youGainGainsPlus: (p) => `${p.bearerIsCaster ? "kamu mendapat" : "mendapat"} ${p.gains}`,
  theNearestOf: (p) => `yang terdekat di antara ${p.splashed}`,
  upTo2: (p) => `hingga ${p.maxTargets} ${p.splashed}`,
  itAndLoseEnergy: (p) => `ia dan ${p.others} kehilangan ${p.amount} Energi`,
  bearerFoesFoesOtherFoes: (p) => (p.to === "bearer-foes" ? "musuh" : "musuh lain"),
  inTheAreaSufferItToo: (p) => `${p.who} di area itu juga terkena efeknya`,
  ifASpellItThatSkill: (p) => (p.spellsOnly ? "jika berupa mantra, skill itu" : "skill itu"),
  takesThisSkillSSlotForSeconds: (p) =>
    `${p.which} menempati slot skill ini selama ${p.seconds} detik`,
  youEnterTheSameStance: () => "kamu memasuki kuda-kuda yang sama",
  youLoseEnergyOrThisEnds: (p) => `kamu kehilangan ${p.amount} Energi, atau efek ini berakhir`,
  thatAttackIsInterrupted: (p) => `${p.when}, serangan itu terinterupsi`,
  takes: (p) => `menerima ${p.dealt} ${p.when}`,
  bearerFatalDamageNegatedAnd: (p) =>
    p.on === "bearer-fatal-damage-negated" ? "dan" : `${p.when},`,
  theFoeWhoDealtItTakesDamage: (p) =>
    `${p.then} musuh yang memberikannya menerima ${damage(p.amount, p.type)}`,
  thatAttackerIsHealedFor: (p) => `${p.when}, penyerang itu dipulihkan sebanyak ${p.amount} Darah`,
  bearerGainsEnchantmentEnchantmentHexOrEnchantment: (p) =>
    p.on === "bearer-gains-enchantment" ? "berkah" : "kutukan atau berkah",
  theCasterOfThatTakesDamage: (p) =>
    `${p.when}, perapal ${p.gained} itu menerima ${damage(p.amount, p.type)}`,
  theHealerTakesDamage: (p) => `${p.when}, pemulihnya menerima ${damage(p.amount, p.type)}`,
  ofThatTarget: (p) => `${aroundThatTarget(lowerFirst(p.upTo))} ${p.what}${p.paid}`,
  healsItsCasterFor: (p) => `memulihkan ${p.amount} Darah perapalnya ${p.when}`,
  itsCasterGainsEnergy: (p) => `perapalnya mendapat ${p.amount} Energi ${p.when}`,
  theNextSkillYouUseItUses: (p) =>
    `cooldown skill berikutnya yang ${who(p.bearerIsCaster)} pakai ${p.seconds} detik lebih lama`,
  itsCasterStealsHealth: (p) => `perapalnya menyerap ${p.amount} Darah ${p.when}`,
  theNearestOfTakes: (p) => `yang terdekat di antara ${p.allies} menerima`,
  take: (p) => `${p.allies} menerima`,
  upToTake: (p) => `hingga ${p.maxTargets} ${p.allies} menerima`,
  composedAlliesText: (p) => `${p.allies}: ${lowerFirst(p.text)}`,
  onAFoe: (p) => `${p.when} pada musuh`,
  adjacentToYou: () => "di sebelahmu",
  withinAroundYou: (p) => aroundYou(p.area ?? `dalam radius ${p.radius}`),
  otherAdjacentToYouWithinAroundYou: (p) =>
    `${SPLASH_SIDE[p.hits].replace(/ milikmu$/, "").replace(/ lain$/, "")}${p.includesCentre === true ? "" : " lain"} ${p.value}`,
  takeDamage4: (p) => `${p.yours}, ${p.reached} menerima ${damage(p.amount, p.type)}`,
  composedYoursReachedText: (p) => `${p.yours}, ${p.reached}: ${lowerFirst(p.text)}`,
  composedBearerIsCasterSaid: (p) =>
    p.bearerIsCaster ? yourCondition(p.said) : ifItWording(p.said),
  composedWhenConditionText: (p) => `${p.when}, ${p.condition}: ${lowerFirst(p.text)}`,
  bearer: (p) => lowerFirst(p.target === "bearer" ? p.bearer : p.text),
  nextAttackSkill: (p) => `skill serangan berikutnya: ${p.statusName} ${p.durationSeconds}`,
  nextAttackSkill2: (p) => `skill serangan berikutnya: ${lowerFirst(p.text)}`,
  skillTargetAroundItsTarget: (p) => (p.at === "skill-target" ? " (di sekitar targetnya)" : ""),
  withYourNext: (p) => `dengan ${p.next} berikutnya milikmu${p.around}: ${lowerFirst(p.text)}`,
  costsCostEnergy: (p) => `memakan ${p.energyBase} Energi`,
  costsCostLessEnergy: (p) => `memakan ${p.energyPercentOff} Energi lebih sedikit`,
  costsCostLessEnergyMinimum: (p) =>
    `memakan ${p.energyDiscount} Energi lebih sedikit (minimal ${p.energyFloor})`,
  costsCostMoreEnergy: (p) => `memakan tambahan ${p.energySurcharge} Energi`,
  castsCastInstantly: () => "dirapal seketika",
  castsCastFaster: (p) => `dirapal ${p.activationMultiplier} lebih cepat`,
  takesTakeAsLongToCast: (p) => `butuh waktu rapal ${p.activationMultiplier} kali lipat`,
  castsCastFaster2: (p) => `dirapal ${p.activationSecondsLess} lebih cepat`,
  rechargesRechargeFaster: (p) => `cooldown-nya ${p.rechargeFaster} lebih cepat`,
  rechargesRechargeSlower: (p) => `cooldown-nya ${p.rechargeSlower} lebih lambat`,
  lastsLastLongerShorter: (p) =>
    `bertahan ${p.durationMultiplier} lebih ${p.durationMultiplier2 > 1 ? "lama" : "singkat"}`,
  healsHealLessMoreNotTheDivine: (p) =>
    `memulihkan ${p.value} lebih ${p.healMultiplier < 1 ? "sedikit" : "banyak"}${p.sparesDivineFavor ? `, kecuali bonus ${DIVINE_FAVOR}` : ""}`,
  isAreNotEasilyInterrupted: () => "tidak mudah diinterupsi",
  overcastYouBy: (p) => `membuatmu terkena Overcast ${p.overcastPerUse}`,
  andAttack: (p) => `serangan ${ids(p.chainRoles)}`,
  attackSkillSkill: (p) =>
    p.weapon !== undefined
      ? `skill serangan ${WEAPON_WORD[p.weapon]}`
      : p.type === undefined
        ? "skill"
        : SKILL_WORD[p.type],
  hexHexesS: (p) => `⁣K${p.kind}⁣`,
  thatTargetsAFoeThatTargetA: () => "yang menyasar musuh",
  thatTargetsYouThatTargetYou: () => "yang menyasarmu",
  halfRanged: () => "⁣R",
  notFlashEnchantments: (p) => (p.notFlash ? " (kecuali berkah kilat)" : ""),
  whileHoldingAnItem2: (p) => (p.whileHoldingItem ? "saat memegang item, " : ""),
  nextNext: (p) => `${p.whose}⁣N${p.one ? "1" : p.uses}⁣E`,
  cannotBeInterrupted: () => "tidak bisa diinterupsi",
  cannotBeBlocked: () => "tidak bisa ditangkis",
  costsLessEnergy: (p) => `memakan ${p.energyDiscount} Energi lebih sedikit`,
  castsInstantly: () => "dirapal seketika",
  rechargesInstantly: () => "langsung selesai cooldown",
  s2: (p) => `${p.value} detik`,
  takesSLongerToRecharge: (p) => `cooldown-nya ${p.extraRechargeSeconds} lebih lama`,
  yourNextAnd: (p) => `${p.NEXT_SKILL_KIND} berikutnya milikmu ${p.does}`,
  youLoseAllEnergyAsItIs: () => "kamu kehilangan seluruh Energi saat merapalnya",
  youGainOfItsEnergyCost: (p) => `kamu mendapat kembali ${p.energyGainOfCost} biaya Energinya`,
  itRechargesFaster: (p) => `cooldown-nya ${p.fraction}% lebih cepat`,
  rechargesInstantly2: (p) => `${p.name} langsung selesai cooldown`,
  forYourNextSkill: () => "untuk skillmu berikutnya",
  ifItIsAAnd: (p) => `jika itu ${p.kind}, ${p.does}`,
  suffer: (p) => `terkena ${p.sufferedWhat}`,
  forWord2: (p) => `${p.statusName} selama ${p.durationSeconds} (${p.status})`,
  a: (p) => `${category(p.category)} ${ownerPhrase(p.owners)}`,
  ifItInterruptsASkill: () => "Jika ini menginterupsi skill",
  ifThatActionWasASpell: () => "Jika tindakan itu adalah mantra",
  ifThatActionWasAnAttack: () => "Jika tindakan itu adalah serangan",
  ifItKillsTheTarget: () => "Jika ini membunuh target",
  ifItResurrects: () => "Jika ini berhasil menghidupkan kembali",
  ifASpiritDiedInThisWay: () => "Jika roh mati dengan cara ini",
  ifWasRemoved: (p) => `Jika ${aCategory(p.category)} telah dihapus`,
  ifItRemoves: (p) => `Jika ini menghapus ${aCategory(p.category)}`,
  ifTargetIsBelowHealth: (p) => `Jika target berada di bawah ${p.fraction}% Darah`,
  ifTargetIsAboveHealth: (p) => `Jika target berada di atas ${p.fraction}% Darah`,
  ifYouHaveLessThanHealth: (p) => `Jika kamu berada di bawah ${p.fraction}% Darah`,
  ifYouHaveLessHealthThanYour: () => "Jika Darahmu lebih sedikit daripada Darah pet milikmu",
  ifYourPetHasLessHealthThan: () => "Jika Darah pet milikmu lebih sedikit daripada Darahmu",
  ifItFollowsOffHandAnOff: (p) => `Jika ini menyusul serangan ${chainRole(p.role)}`,
  ifTargetHas: (p) => `Jika target memiliki ${p.filteredCategory}`,
  ifTargetHasOr: (p) => `Jika target memiliki ${p.categories}`,
  ifYouHave: (p) => `Jika kamu memiliki ${aCategory(p.category)}`,
  ifYouHaveA: (p) => `Jika kamu memiliki ${category(p.category)} dari ${p.name}`,
  other: (p) => (p.excluding === undefined ? "" : "lain "),
  ifYouHaveNo: (p) =>
    `Jika kamu tidak memiliki ${category(p.category)}${p.other === "" ? "" : " lain"}`,
  ifYouHaveNo2: (p) =>
    `Jika kamu tidak memiliki ${category(p.category)}${p.other === "" ? "" : " lain"} dari ${p.name}`,
  ifTargetIsCastingASpellOr: (p) =>
    p.orChant === true
      ? "Jika target sedang merapal mantra atau nyanyian"
      : "Jika target sedang merapal mantra",
  ifTargetIsUsingASkill: () => "Jika target sedang memakai skill",
  ifTargetHasNoOtherHex: (p) => `Jika target tidak memiliki kutukan lain dari ${p.name}`,
  ifTargetIsNotAdjacentToAny: () => "Jika target tidak bersebelahan dengan sekutu mana pun",
  ifTargetIsNotNearAnyAllies: () => "Jika target tidak berada di dekat sekutu mana pun",
  ifTargetHasNoAlliesWithin: (p) => `Jika target tidak memiliki sekutu dalam radius ${p.radius}`,
  ifTargetIsNearAnyOfYour: () => "Jika target berada di dekat salah satu sekutumu",
  ifAnyOfYourAlliesIsWithin: (p) =>
    `Jika salah satu sekutumu berada dalam radius ${p.radius} dari target`,
  ifTargetIsWithinEarshot: () => "Jika target berada dalam jangkauan suara",
  ifTargetIsWithinOfYou: (p) => `Jika target berada dalam radius ${p.radius} darimu`,
  ifTargetIsNotMoving: () => "Jika target tidak bergerak",
  ifTargetIsKnockedDown: () => "Jika target sedang jatuh",
  ifTargetIsMoving: () => "Jika target sedang bergerak",
  ifTargetIsAFoe: () => "Jika target adalah musuh",
  ifTargetIsMovingFasterThanNormal: () => "Jika target bergerak lebih cepat dari biasanya",
  ifAnyFoeIsKnockedDownIf: (p) =>
    p.knockedDown === true
      ? `Jika ada musuh ${p.where} yang sedang jatuh`
      : `Jika ada musuh ${p.where}`,
  ifYouHitOrMoreFoes: (p) => `Jika kamu mengenai ${p.atLeast} musuh atau lebih`,
  ifNumberOrMore: (p) => {
    const { noun, owner } = counted(p.countAll);
    return owner === undefined
      ? `Jika jumlah ${noun} ${p.atLeast} atau lebih`
      : `Jika ${owner} memiliki ${p.atLeast} ${noun} atau lebih`;
  },
  ifAreNoMoreThan: (p) =>
    `Jika ${countedNoun(p.countAll)} tidak lebih banyak dari ${countedNoun(p.countAll2)}`,
  ifTargetHas2: (p) => `Jika target memiliki efek ${p.statusName}`,
  ifTargetDoesNotHave: (p) => `Jika target tidak memiliki efek ${p.statusName}`,
  ifYouHaveMoreEnergyThanTarget: () => "Jika Energimu lebih banyak daripada Energi target",
  ifYouHaveLessThanEnergy: (p) => `Jika Energimu kurang dari ${p.amount}`,
  ifYouAreOvercast: () => "Jika kamu sedang terkena Overcast",
  ifYouWield: (p) => `Jika kamu memegang ${NEEDED_WEAPON[p.weapon]}`,
  ifYouHoldAShield: () => "Jika kamu memegang perisai",
  ifYouAreHoldingAnItem: () => "Jika kamu sedang memegang item",
  ifTargetHasLessHealthThanYou: () => "Jika target memiliki Darah lebih sedikit daripada kamu",
  ifTargetHasMoreHealthThanYou: () => "Jika target memiliki Darah lebih banyak daripada kamu",
  ifTargetIsAttacking: () => "Jika target sedang menyerang",
  ifTargetIsNotAttacking: () => "Jika target tidak sedang menyerang",
  ifTargetIsCastingASpellOr2: () => "Jika target sedang merapal mantra atau menyerang",
  ifTargetIsASummonedCreature: () => "Jika target adalah makhluk panggilan",
  ifNoSpiritIsWithinOfYou: (p) => `Jika tidak ada roh ${ofYou(p.radius, p.radius2)}`,
  ifASpiritIsWithinOfYou: (p) => `Jika ada roh ${ofYou(p.radius, p.radius2)}`,
  ifYouControlOrFewerS: (p) =>
    `Jika kamu mengendalikan paling banyak ${p.count} ${ids(p.creature)}`,
  ifASpiritOrACorpseIs: (p) => `Jika ada roh atau mayat ${ofYou(p.radius, p.radius2)}`,
  ifAnAllyIsDeadWithin: (p) => `Jika ada sekutu yang sudah mati ${areaOr(p.radius, p.radius2)}`,
  ifTargetIsNearACorpseOr: () => "Jika target berada di dekat mayat atau pet-nya sudah mati",
  ifTargetIsWithinOfACorpse: (p) =>
    `Jika target berada dalam radius ${p.radius} dari mayat atau pet-nya sudah mati`,
  composedType: (p) => (p.type === undefined ? "" : typeWord(p.type)),
  healthForEachAllyMax: (p) =>
    `, +${p.amount} Darah untuk setiap sekutu ${p.area} (maksimal ${p.max})`,
  allPartyMembers: () => "Semua anggota party",
  allItsPartyMembers: () => "Semua anggota party-nya",
  allAlliedMinions: () => "Semua minion sekutu",
  yourOtherMinions: () => "Minion lain milikmu",
  within2: (p) => `${p.Who} ${p.area ?? `dalam radius ${p.radius}`}`,
  adjacent: (p) => capitalize(`${p.who} yang bersebelahan`),
  nearby: (p) => capitalize(`${p.who} di sekitar`),
  within3: (p) => `${p.Who} ${p.area ?? `dalam radius ${p.radius}`}`,
  loseThatSame: (p) => `kehilangan ${category(p.category)} yang sama itu`,
  loseAllAll: (p) => `kehilangan semua ${category(p.category)}`,
  onThem: () => "pada mereka",
  loseOneForEachOnThem: (p) =>
    `kehilangan satu ${category(p.category)} untuk setiap ${p.countEach}`,
  lose: (p) => `kehilangan ${p.count} ${categoryNoun(p.count2, p.category)}`,
  enchantmentAnA: () => "",
  with4: (p) => (p.onlyBearing === undefined ? "" : ` yang memiliki ${category(p.onlyBearing)}`),
  usingSkills: (p) =>
    p.onlyUsing === undefined ? "" : ` yang sedang memakai ${typeName(p.onlyUsing)}`,
  dead: (p) => (p.dead === true ? `${capitalize(p.living)} yang sudah mati` : p.living),
  targetAndCasterAroundYouCasterAround: (p) =>
    `${p.includesCentre === true ? `Target dan ${lowerFirst(p.reached)}` : p.reached}${p.around === "caster" ? " di sekitarmu" : ""}${p.alsoAround === "caster" ? " di sekitar target dan kamu" : ""}${p.bearing}${p.using}${p.onlyIf}`,
  upTo3: (p) => `Hingga ${p.maxTargets} ${lowerFirst(p.who)}`,
  inItsRange: () => "dalam jangkauannya",
  inTheArea: () => "di area ini",
  foes: () => "musuh",
  allEveryoneYouAndAlliesAllies: (p) =>
    p.affects === "all" ? "semua makhluk" : p.includesCaster ? "kamu dan sekutu" : "sekutu",
  enemiesFoesAllEveryoneYouAndAllies: (p) => `${p.value} ${areaOr(p.radius, p.radius2)}`,
  whenSprung: () => "saat jebakan terpicu",
  after: (p) => `setelah ${seconds(p.delaySeconds)}`,
  everyFor: (p) => `setiap ${seconds(p.everySeconds)} selama ${seconds(p.count)}`,
  whenItEnds: (p) => `Saat efek ini berakhir, ${p.whom}: `,
  springsByItselfAsItsTimeRuns: () => "Terpicu sendiri saat waktunya habis",
  composedWhoText: (p) => `${capitalize(p.who)}: ${lowerFirst(p.text)}`,
  composedEndingText: (p) => `${p.ending}${lowerFirst(p.text)}`,
  composedConditionText: (p) => `${p.condition}: ${lowerFirst(p.text)}`,
  itsAttacksDealDamage: (p) => `Serangannya memberi ${p.magnitude} kerusakan`,
  thisSpiritLosesHealth: (p) => `roh ini kehilangan ${p.magnitude} Darah`,
  composedCondition: (p) => `${lowerFirst(p.condition)}: `,
  itsAttacks: (p) => `Serangannya: ${p.when}${p.what}`,
  health3: (p) => `${p.health} Darah`,
  health4: (p) => `${p.health} Darah (${p.health2})`,
  level: (p) => `level ${p.marked}, `,
  lastsSeconds: (p) => `, bertahan ${p.durationSeconds} detik`,
  composedCountNameLevelTextHealthTextLasts: (p) =>
    `${p.count} ${creature(p.name)} (${p.levelText}${p.healthText}${p.lasts})`,
  itsAttacksDealDamage2: (p) => `Serangannya memberi ${p.value} kerusakan`,
  onlyOneAtATimeANew: () => "Hanya satu dalam satu waktu: yang baru membunuh yang lama",
  leavesCorpseCorpsesWhenItDies: (p) => `Meninggalkan ${p.corpses} mayat saat mati`,
  whenItDiesStandsUpInIts: (p) => `Saat ia mati, ${p.text} bangkit menggantikannya`,
  listSemicolon: () => "; ",
  inItsRange2: (p) => AREA_TEXT.get(p.radius) ?? "dalam jangkauannya",
  composedAffectsWhere: (p) => `${lowerFirst(AURA_WHO[p.affects])} ${p.where}`,
  whenItDiesUnderHealthBeginFor: (p) =>
    `Saat ia mati, ${p.who} dengan Darah di bawah ${p.below} mulai terkena ${p.statusName} selama ${p.duration} detik`,
  whenItDiesDeadPartyMembersAre: (p) =>
    `Saat ia mati, anggota party yang sudah mati ${p.where} hidup kembali dengan ${p.health}% Darah dan 0 Energi`,
  damageTakeDamageAreHealedForHealth: (p) =>
    p.effect === "damage"
      ? `menerima ${p.amount} kerusakan`
      : `dipulihkan sebanyak ${p.amount} Darah`,
  max: (p) => ` (maksimal ${p.max})`,
  whenItDiesPerSecondItLived: (p) =>
    `Saat ia mati, ${p.who} ${p.what} untuk setiap detik ia hidup${p.max}`,
  everySecondsHealsTheMostHurtNon: (p) =>
    `Setiap ${p.everySeconds} detik: memulihkan ${p.heal} Darah sekutu bukan roh yang paling terluka ${p.where}`,
  whenANonSpiritDiesInIts: () => "Saat makhluk yang bukan roh mati dalam jangkauannya",
  nearby2: (p) => AREA_TEXT.get(p.radius) ?? "di sekitar",
  itsConditionsSpreadToEachNonSpirit: (p) =>
    `${p.when}, kondisinya menyebar ke setiap makhluk bukan roh ${p.where} yang terkena kondisi`,
  eachOfItsTypeInItsRange: (p) =>
    `${p.when}, setiap roh sejenis dalam jangkauannya dengan Darah di bawah ${p.below} menerima ${p.damage} kerusakan`,
  holdingAnItem: (p) => (p.onlyWhileHoldingItem ? " yang memegang item" : ""),
  composedWhoWhereHoldingStatus: (p) => `${p.who} ${p.where}${p.holding}: ${p.status}`,
  perFoeHit: (p) => (p.perTarget === undefined ? "" : " untuk setiap musuh yang terkena"),
  forEachMeleeAttackSkillOnYour: (p) =>
    ` untuk setiap skill serangan jarak dekat di bar skillmu (maksimal ${p.max})`,
  withinEarshot: (p) => (p.radius === EARSHOT ? "dalam jangkauan suara" : p.area),
  forEverySummonedCreatureYouControlMaximum: (p) =>
    ` untuk setiap makhluk panggilan yang kamu kendalikan ${p.where} (maksimal ${p.max} Energi)`,
  composedZeroAloneEachText: (p) => (p.zero ? `${p.alone} ${p.each}` : `${p.text}, +${p.each}`),
  maximum: (p) => ` (maksimal ${p.max})`,
  forEach: (p) => `untuk setiap ${counter(p.countEach)}${p.max}`,
  pointOfEnergyGained: () => "poin Energi yang didapat",
  pointOfEnergyRestrictedByOvercast: () => "poin Energi yang dibatasi Overcast",
  skillDisabledInThisWay: () => "skill yang dinonaktifkan dengan cara ini",
  orCasterOnYou: (p) => `${ids(p.categories)} ${p.on === "caster" ? "padamu" : p.onTarget}`,
  ofYourRecharging: (p) => `${counter(p.rechargingSkillsNoun)} milikmu yang sedang cooldown`,
  pointOfEnergyCasterYouHaveThey: (p) =>
    `poin Energi yang ${p.on === "caster" ? "kamu miliki" : "dimilikinya"}`,
  orRemoved: (p) => `${ids(p.categories)} yang dihapus`,
  orLost: (p) => `${ids(p.categories)} ${p.name} yang hilang`,
  enchantmentYouAreMaintaining: () => "berkah yang sedang kamu pertahankan",
  secondItWasInEffect: () => "detik efek ini aktif",
  foeKnockedDown: () => "musuh yang dijatuhkan",
  youHaveEquipped: (p) => `${SKILL_WORD[p.type]} yang kamu pasang`,
  adrenalineSkillTheyHave: () => "skill Adrenalin yang dimilikinya",
  foeHit: () => "musuh yang terkena",
  within4: (p) => `${counter(p.perCountNoun)} ${areaOr(p.radius, p.radius2)}`,
  attacksSkillsS: (p) =>
    p.weapon !== undefined
      ? attacksWith(p.weapon)
      : p.type === undefined
        ? "skill"
        : SKILL_WORD[p.type],
  casterYourTargetS: (p) => (p.on === "caster" ? "kamu⁣" : "target⁣"),
  s3: (p) => counter(p.perCountNoun),
  pointOfOvercast: () => "poin Overcast",
  skillDisabled: () => "skill yang dinonaktifkan",
  rechargingSkill: () => "skill yang sedang cooldown",
  pointOfEnergy: () => "poin Energi",
  removedOr: (p) => `${ids(p.categories)} yang dihapus`,
  removedOr2: (p) => `${ids(p.categories)} ${p.name} yang dihapus`,
  maintainedEnchantment: () => "berkah yang dipertahankan",
  secondHeld: () => "detik ditahan",
  adrenalineSkill: () => "skill Adrenalin",
  deadAlly: () => "sekutu yang sudah mati",
  knockedDownFoeFoe: (p) => (p.knockedDown === true ? "musuh yang sedang jatuh" : "musuh"),
  ally: () => "sekutu",
  neverAbove: (p) => `, tidak pernah lebih dari ${p.upTo}`,
  forEachRemoved: (p) =>
    p.toTarget === true || p.perRemoved === undefined
      ? ""
      : ` untuk setiap ${category(p.perRemoved)} yang dihapus`,
  perPointLost: (p) => (p.perEnergyLost === undefined ? "" : " untuk setiap poin yang hilang"),
  armorPenetration: (p) => ` (menembus ${p.armorPenetration}% zirah)`,
  dealsDamage2: (p) => `Memberi ${damage(p.magnitude, p.type)}${p.perPointLost}${p.penetration}`,
  deals: () => "Memberi",
  damage2: (p) => ` kerusakan${typeWord(p.type)}`,
  composedCountedConditionAmount: (p) => `${p.counted}; ${lowerFirst(p.condition)}: +${p.amount}`,
  gainHealthEqualToThisSpellS: () => `Mendapat Darah sebanyak bonus ${DIVINE_FAVOR} mantra ini`,
  healsIfRelievedOf: (p) => `Memulihkan ${p.amount} Darah jika terbebas dari ${p.name}`,
  healsForOfYourCurrentHealthMaximum: (p) =>
    `Memulihkan ${p.magnitude} Darahmu saat ini (maksimal ${p.max} Darah)`,
  youGainHealth: (p) => `Kamu mendapat ${p.amount} Darah`,
  yourPetGainsHealth: (p) => `Pet milikmu mendapat ${p.amount} Darah`,
  ownerHealsItsOwnerForHealsFor: (p) =>
    p.recipient === "owner"
      ? `Memulihkan ${p.amount} Darah pemiliknya`
      : `Memulihkan ${p.amount} Darah`,
  healsForEachRemovedHealsForEach: (p) =>
    p.perRemoved !== undefined
      ? `Memulihkan ${p.amount} Darah untuk setiap ${category(p.perRemoved)} yang dihapus`
      : p.perDestroyedSpirit === true
        ? `Memulihkan ${p.amount} Darah untuk setiap roh yang dihancurkan`
        : p.perEnergyLost === true
          ? `${p.recipient === "caster" ? "Kamu dipulihkan sebanyak" : "Memulihkan"} ${p.amount} Darah untuk setiap poin Energi yang hilang`
          : p.perUsedSkillEnergy === true
            ? `Memulihkan Darah sebanyak ${p.magnitude} biaya Energi mantra`
            : p.value,
  casterYouGainHeals: (p) => (p.recipient === "caster" ? "Kamu mendapat" : "Memulihkan"),
  health5: () => " Darah",
  casterOnTargetFoeOnThem: (p) => (p.recipient === "caster" ? "pada musuh target" : "pada mereka"),
  underHealth: (p) => `, saat di bawah ${p.onlyBelowHealthFraction}% Darah`,
  gainOfTheSkillSBaseEnergy: (p) => `Mendapat ${p.magnitude} dari biaya Energi dasar skill itu`,
  targetGainsOwnerYouGainGain: (p) =>
    p.toTarget === true
      ? "Target mendapat"
      : p.recipient === "owner"
        ? "Kamu mendapat"
        : "Mendapat",
  energy5: (p) =>
    `${p.gains} ${p.magnitude} Energi${p.perPointLost}${p.perFoeHit}${p.perOwnCreature}${p.perRemoved}`,
  energy6: () => " Energi",
  gain2: () => "Mendapat",
  onTargetFoe: () => "pada musuh target",
  strikeStrikesOfAdrenalineAdrenaline: (p) =>
    p.units ? `${p.magnitude} serangan Adrenalin` : `${p.magnitude} Adrenalin`,
  youGain2: () => "Kamu mendapat",
  targetTargetGainsGain: (p) => (p.recipient === "target" ? "Target mendapat" : "Mendapat"),
  strikesOfAdrenaline: () => " serangan Adrenalin",
  targetRegainsAllEnergy: () => "Target mendapat kembali seluruh Energinya",
  casterYouLoseTargetLoses: (p) => (p.on === "caster" ? "Kamu kehilangan" : "Target kehilangan"),
  energy7: (p) => `${p.who} ${p.magnitude} Energi`,
  stealsUpToEnergy: (p) => `Menyerap hingga ${p.magnitude} Energi`,
  stealsUpToHealth: (p) => `Menyerap hingga ${p.magnitude} Darah`,
  youStealHealth: (p) => `Kamu menyerap ${p.magnitude} Darah`,
  youSacrificeOfYourMaximumHealth: (p) => `Kamu mengorbankan ${p.percentOfMax}% Darah maksimal`,
  targetFoeLosesHealth: (p) => `Target kehilangan ${p.magnitude} Darah`,
  targetFoeLoses: () => "Target kehilangan",
  youLoseHealth: (p) => `Kamu kehilangan ${p.magnitude} Darah`,
  forEachEnchantmentRemoved: (p) => `${p.lose} untuk setiap berkah ${p.whose} yang dihapus`,
  loseAllButHealth: (p) => `Kehilangan seluruh Darah, hanya tersisa ${p.magnitude}`,
  transferOfYourConditionsToFoes: (p) => `Memindahkan ${p.magnitude} kondisimu ke ${p.foesWithin}`,
  max2: (p) => (p.maxSeconds === undefined ? "" : ` (maksimal ${seconds(p.maxSeconds)})`),
  withTheTimeEachHasLeft: () => "dengan sisa waktu masing-masing",
  withMoreTime: (p) => `dengan tambahan ${p.extend}% waktu${p.max}`,
  foesGetTheTargetSConditionsWith: (p) => `${p.foesWithin} terkena kondisi target, ${p.value}`,
  loseYourHealthHealForOfIt: (p) =>
    `Kehilangan ${share(p.fractionOfCurrent)} Darahmu; memulihkan ${p.magnitude}% dari jumlah itu`,
  whoeverOfYouAndTargetFoeHas: () =>
    "Di antara kamu dan musuh target, yang Darahnya lebih banyak kehilangan separuh selisihnya; yang lain mendapat sebanyak itu",
  stacksOnceForEachOnThem: (p) => `. Bertumpuk sekali untuk setiap ${p.countEach}`,
  stacksOnceForEachOnThem2: (p) => `${p.status}${p.value}`,
  forWord3: (p) => `Selama ${p.durationSeconds}, ${p.what}`,
  forEachHexRemoved: (p) => ` untuk setiap kutukan ${p.name} yang dihapus)`,
  stackingOnceForEachOnThem: (p) => `, bertumpuk sekali untuk setiap ${p.countEach}`,
  appliesCasterToYouForUntilIt: (p) =>
    `Memberi ${p.statusName}${p.on === "caster" ? " padamu" : ""} ` +
    (p.ends ? `selama ${p.statusDuration} ` : "hingga efek itu berakhir ") +
    `(${p.status}` +
    p.value +
    p.value2,
  composedStatusNameDurationSeconds: (p) => `${p.statusName} (${p.durationSeconds})`,
  appliesOneOfAtRandom: (p) => `Memberi salah satu secara acak: ${p.choices}`,
  maintainedCasterOnYouEnergyRegenerationWhile: (p) =>
    `Dipertahankan${p.on === "caster" ? " padamu" : ""}: −1 regenerasi Energi selama aktif. ` +
    `${capitalize(p.what)}.`,
  losesThatSame: (p) => `Kehilangan ${category(p.category)} yang sama itu`,
  casterLoseRemoves: (p) => (p.from === "caster" ? "Kehilangan" : "Menghapus"),
  oneForEachRemovedMax: (p) =>
    `${p.verb} satu ${category(p.category)} untuk setiap ${category(p.category2)} yang dihapus (maksimal ${p.max})`,
  oneForEachOnTarget: (p) => `${p.verb} satu ${category(p.category)} untuk setiap ${p.countEach}`,
  lose2: (p) =>
    `Kehilangan ${p.count === "all" ? "semua" : p.count} ${categoryNoun(p.count2, p.category)}${p.whose === "" ? "" : ` ${p.whose.trim()}`}`,
  endsTheTargetSStance: () => "Mengakhiri kuda-kuda target",
  forEachSpiritWithinOfIt: (p) =>
    ` untuk setiap roh ${AREA_AROUND_TARGET.get(p.near) ?? `dalam radius ${p.near2} darinya`}`,
  numberUpTo: (p) => (typeof p.count === "number" && p.count > 1 ? "hingga " : ""),
  and4: (p) => (p.orCategory === undefined ? "" : ` dan ${categoryNoun(p.count, p.orCategory)}`),
  removes: (p) =>
    `Menghapus ${p.upTo}${p.count === "all" ? "semua" : p.count} ${categoryNoun(p.count2, p.category)}${p.and}${p.whose === "" ? "" : ` ${p.whose.trim()}`}${p.perSpirit}`,
  interruptsTheTargetSSpellIfThey: () => "Menginterupsi mantra target, jika ia sedang merapal",
  interruptsTheTargetSSpellOrChant: () =>
    "Menginterupsi mantra atau nyanyian target, jika ia sedang merapal",
  skillInterruptsTheTargetSSkillIf: (p) =>
    p.only === "skill"
      ? "Menginterupsi skill target, jika ia sedang memakainya"
      : "Menginterupsi tindakan target: skill atau serangan",
  youAreKnockedDownFor: (p) => `Kamu dijatuhkan selama ${seconds(p.durationSeconds)}`,
  knocksDownFor: (p) => `Menjatuhkan selama ${seconds(p.durationSeconds)}`,
  shadowStepsToTheTarget: () => "Melakukan Langkah Bayangan ke target",
  youAndTheTargetShadowStepTo: () => "Kamu dan target bertukar tempat dengan Langkah Bayangan",
  corpseTeleportsYouToThatCorpseShadow: (p) =>
    p.to === "corpse"
      ? "Memindahkanmu ke mayat itu"
      : "Melakukan Langkah Bayangan ke titik di dekatmu, menjauh dari targetmu",
  health6: (p) => `${p.percent}% Darah`,
  upToYourCurrentHealthYourHealth: (p) =>
    p.casterLosesFractionOfCurrent === 0
      ? "paling banyak sebesar Darahmu saat ini"
      : `Darahmu setelah kehilangan ${share(p.casterLosesFractionOfCurrent)}`,
  perPartyMemberWithin: (p) => ` untuk setiap anggota party ${areaOr(p.radius, p.radius2)}`,
  casterAndTeleportsTheTargetToYou: (p) =>
    p.at === "caster" ? ", dan memindahkan target ke dekatmu" : "",
  returnsTheTargetToLifeWithAnd: (p) =>
    `Menghidupkan kembali target dengan ${p.healthText} dan ${p.energy}% Energi${p.per}${p.teleport}`,
  returnsEveryDeadAlliedPetToLife: (p) =>
    `Menghidupkan kembali semua pet sekutu yang sudah mati ${p.where} dengan ${p.health}% Darah`,
  youLoseAllYourRemainingEnergy: () => "Kamu kehilangan seluruh sisa Energimu",
  youGainFor: (p) =>
    `Kamu mendapat ${p.statusName} selama ${seconds(p.durationSeconds)} (${p.status})`,
  yourPetGainsFor: (p) => `Pet milikmu mendapat ${p.statusName} selama ${p.duration} (${p.status})`,
  yourPetMovesToYourTargetAnd: () => "Pet milikmu melesat ke targetmu dan menyerangnya",
  teleportsTargetToYou: () => "Memindahkan target ke dekatmu",
  destroysTargetAlliedSpirit: () => "Menghancurkan roh sekutu target",
  destroysTargetMinion: () => "Menghancurkan minion target",
  nearestSpiritLosesHealthTargetAllyIs: (p) =>
    `Roh terdekat kehilangan ${p.magnitude} Darah; ` +
    `sekutu target dipulihkan sebanyak ${p.healPerPoint} Darah untuk setiap poinnya`,
  nearestSpiritLosesAllEnergyYouGain: (p) =>
    `Roh terdekat kehilangan seluruh Energinya; kamu mendapat ${p.magnitude}% dari jumlah itu`,
  itsOwnerGainsHealthEqualToThe: () =>
    "Pemiliknya mendapat Darah sebanyak kerusakan yang diberikannya",
  destroysEveryAlliedSpiritWithin: (p) =>
    `Menghancurkan semua roh sekutu ${areaOr(p.radius, p.radius2)}`,
  thisSkillRecharges: () => "Cooldown skill ini lebih cepat",
  secondsFaster: () => " detik",
  thisSkillRechargesInstantly: () => "Skill ini langsung selesai cooldown",
  thisSkillRechargesFaster: (p) => `Cooldown skill ini ${p.fraction}% lebih cepat`,
  usedSkillThatSkillRechargesInstantlyThis: (p) =>
    p.of === "used-skill"
      ? "Skill itu langsung selesai cooldown"
      : "Skill ini langsung selesai cooldown",
  loseAllAdrenaline: () => "Kehilangan seluruh Adrenalin",
  rechargesAllYourOtherSkills: () => "Menyelesaikan cooldown semua skill lain milikmu",
  rechargesAllYourStances: () => "Menyelesaikan cooldown semua kuda-kuda milikmu",
  rechargesAllYourOtherSkills2: (p) =>
    `Menyelesaikan cooldown semua skill ${ids(p.which)} lain milikmu`,
  rechargesAllYour: (p) =>
    `Menyelesaikan cooldown semua ${ownedNoun(p.rechargedKind, SPELL_WORDS)} milikmu`,
  allOfYourSpiritsDie: () => "Semua roh milikmu mati",
  summonsPlusOnePerCorpseExploited: (p) =>
    `Memanggil ${p.text}` +
    (p.perExploitedCorpse === true ? ", ditambah satu untuk setiap mayat yang dieksploitasi" : ""),
  setsATrap: () => "Memasang jebakan",
  pulseTargetCreatesASymbolMarksThe: (p) =>
    p.kind === "pulse"
      ? p.anchor === "target"
        ? "Menciptakan simbol"
        : "Menandai tanah"
      : p.anchor === "corpse"
        ? "Menciptakan sumur"
        : "Menciptakan pelindung",
  forSeconds: (p) => `${p.what} ${p.where} selama ${p.magnitude} detik`,
  seconds3: (p) => `${p.magnitude} detik`,
  forEachSignetYouHaveEquipped: (p) =>
    p.perOwnSignet === true ? " untuk setiap segel yang kamu pasang" : "",
  allOfTheTargetSSkillsAre: (p) => `Semua skill target dinonaktifkan selama ${p.time}`,
  theTargetSEliteSkillIsDisabled: (p) => `Skill Elite target dinonaktifkan selama ${p.time}`,
  oneOfTheTargetSSpellsAt: (p) => `Satu mantra acak milik target dinonaktifkan selama ${p.time}`,
  allOfTheTargetSAttackSkills: (p) => `Semua skill serangan target dinonaktifkan selama ${p.time}`,
  theInterruptedSkillIsDisabledFor: (p) =>
    `Skill yang terinterupsi dinonaktifkan selama ${p.time}${p.perSignet}`,
  centreInterruptedHoldingThatSkillHaveIt: (p) =>
    p.which === "centre-interrupted"
      ? `yang memiliki skill itu, skill tersebut dinonaktifkan selama ${p.time}`
      : `Skill itu dan semua skill dengan atribut yang sama dinonaktifkan selama ${p.time}`,
  thisSkillBecomesTheOneYouRemoved: (p) =>
    `Skill ini berubah menjadi skill yang kamu hapus selama ${p.seconds} detik`,
  thisSkillBecomesThatRandomSpellSpell: (p) =>
    `Skill ini berubah menjadi ${p.which === "random-spell" ? "mantra" : "skill"} itu selama waktu yang sama`,
  thisSkillBecomesItsTargetSNon: (p) =>
    `Skill ini berubah menjadi skill Elite target yang bukan wujud selama ${p.magnitude} detik`,
  takeControlOfTargetEnemySpirit: () => "Mengambil alih kendali roh musuh target",
  becomeYourMinionsWhileYouBear: (p) => `Menjadi minion milikmu selama kamu memiliki ${p.name}`,
  targetMinionWithAMasterBecomesMasterless: (p) =>
    `Minion target yang bertuan menjadi tanpa tuan; minion tanpa tuan menjadi milikmu dan dipulihkan sebanyak ${p.magnitude} Darah`,
  leadCountsAsALeadAttackCounts: (p) =>
    p.role === "lead"
      ? "Dihitung sebagai serangan pembuka"
      : "Dihitung sebagai serangan tangan kedua",
  targetSuffersOvercast: (p) => `Target terkena ${p.magnitude} Overcast`,
  thisSkillThisSkillThatSkill: (p) => (p.of === "this-skill" ? "Skill ini" : "Skill itu"),
  forEachRemoved2: (p) =>
    p.perRemoved === undefined ? "" : ` untuk setiap ${category(p.perRemoved)} yang dihapus`,
  takesSecondsLongerToRecharge: (p) =>
    `Cooldown ${lowerFirst(p.which)} ${p.magnitude} detik lebih lama${p.each}`,
  that: (p) => ` yang ${p.onlyIf}`,
  ifItStrikesAFoe: (p) => `Jika ini mengenai musuh${p.whom}: ${lowerFirst(p.text)}`,
  from: (p) => `${p.text} dari ${p.from}`,
  takeDamageForEachPointOfEnergy: (p) =>
    `menerima ${damage(p.amount, p.type)}` +
    (p.perEnergyLost === undefined ? "" : " untuk setiap poin Energi yang hilang"),
  areInterruptedAreInterruptedIfCasting: (p) =>
    p.only === undefined ? "terinterupsi" : "terinterupsi jika sedang merapal",
  areKnockedDownForS: (p) => `dijatuhkan selama ${p.durationSeconds} detik`,
  foesFoeCreaturesGain: (p) =>
    p.hits === "foes" || p.hits === "foe-creatures" ? p.suffered : `mendapat ${p.sufferedWhat}`,
  gainHealthEqualToThisSpellS2: () => `mendapat Darah sebanyak bonus ${DIVINE_FAVOR} mantra ini`,
  gain3: (p) => `mendapat ${lowerFirst(p.text).replace(/^memulihkan /, "")}`,
  gainHealth: (p) => `mendapat ${p.amount} Darah`,
  loseHealth: (p) => `kehilangan ${p.amount} Darah`,
  youFromEach: (p) => `kamu ${lowerFirst(p.text)} dari masing-masing`,
  transferAllTheirConditionsToYou: () => "memindahkan semua kondisi mereka kepadamu",
  resurrect: (p) =>
    p.kind === "resurrect"
      ? lowerFirst(p.text).replace(/^menghidupkan kembali target/, "dihidupkan kembali")
      : lowerFirst(p.text),
  and5: (p) => (p.length === 0 ? (p.last ?? "") : `${p.parts} dan ${p.last2}`),
  perAlliedMinionsOwnMinionsMinionOne: (p) =>
    `; ${lowerFirst(p.text)} untuk setiap ${p.hits === "allied-minions" || p.hits === "own-minions" ? "minion" : "yang terkena"}`,
  per: (p) => ` untuk setiap ${counter(p.perCountNoun)}`,
  damage3: (p) => `${damage(p.amount, p.type)}${p.each}`,
  healHealsEnergy: (p) =>
    p.kind === "heal" ? `memulihkan ${p.amount} Darah${p.each}` : `+${p.amount} Energi${p.each}`,
  drainsEnergy: (p) => `menguras ${p.magnitude} Energi`,
  stealsEnergy: (p) => `menyerap ${p.magnitude} Energi`,
  stealsHealth: (p) => `menyerap ${p.magnitude} Darah`,
  resurrectsEnergy: (p) => `menghidupkan kembali, ${p.energy}% Energi`,
  resurrectsHealth: (p) => `menghidupkan kembali, ${p.health}% Darah`,
  resurrectsPetsHealth: (p) => `menghidupkan kembali pet, ${p.health}% Darah`,
  healsOfYourHealth: (p) => `memulihkan ${p.percent}% dari ${share(p.fractionOfCurrent)} Darahmu`,
  balancesHealthWithTargetFoe: () => "menyeimbangkan Darah dengan musuh target",
  allUpTo: (p) => (p.current === p.Infinity ? "semua" : `hingga ${p.moving}`),
  andFoesWithinOfIt: (p) =>
    ` dan musuh ${AREA_AROUND_TARGET.get(p.copyToFoesWithin) ?? `dalam radius ${p.copyToFoesWithin2} darinya`}`,
  withOfTheirRemainingDurations: (p) => ` dengan ${p.durationMultiplier}% sisa durasinya`,
  movesConditionsFromFoesWithinOfIt: (p) =>
    `Memindahkan ${p.count} kondisi${p.lasting} dari musuh ${AREA_AROUND_TARGET.get(p.foesWithin) ?? `dalam radius ${p.foesWithin2} darinya`} ke target`,
  casterMovesOfYourConditionsToThe: (p) =>
    p.from === "caster"
      ? `Memindahkan ${p.count} kondisimu${p.lasting} ke target${p.copies}`
      : `Memindahkan ${p.count} kondisi target${p.lasting} kepadamu`,
  youAreHealedForForEach: (p) =>
    `${p.moves}; kamu dipulihkan sebanyak ${p.magnitude} Darah untuk masing-masing`,
  areDisabledForSeconds: (p) => `dinonaktifkan selama ${p.seconds} detik`,
  allOfYourSkills: (p) => `Semua skillmu ${p.time}`,
  allOfYourOtherSkills: (p) => `Semua skill lain milikmu ${p.time}`,
  allOfYourOtherNonAttackSkills: (p) => `Semua skill lain milikmu yang bukan serangan ${p.time}`,
  allOfYourOtherAttackSkillsYour: (p) =>
    p.exceptWeapon === undefined
      ? `Semua skill serangan lain milikmu ${p.time}`
      : `Skill serangan milikmu yang bukan ${WEAPON_WORD[p.exceptWeapon]} ${p.time}`,
  allOfYourNonAttackSkills: (p) => `Semua skill milikmu yang bukan serangan ${p.time}`,
  s4: (p) => typeName(p.type),
  yourAnd: (p) => `${capitalize(p.types)} milikmu ${p.time}`,
  allOfYourSpells: (p) => `Semua mantramu ${p.time}`,
  allOfYourOther: (p) => `Semua skill ${p.name} ${p.others ? "lain " : ""}milikmu ${p.time}`,
  exceptAnd: (p) => (p.length === 0 ? "" : ` kecuali ${p.except}`),
  allOfYourNonSkills: (p) =>
    `Semua skill milikmu yang bukan ${ids(p.name)}${p.exceptText} ${p.time}`,
  yourWholeParty: () => "Seluruh party-mu",
  composedAffectsWhere2: (p) => `${AREA_WHO[p.affects]} ${p.where}`,
  radius: (p) => `radius ${p.radius}`,
  andAroundYou: (p) =>
    `${TARGET_TEXT[p.target]}, dan ${lowerFirst(AREA_WHO[p.affects])} ${aroundYou(p.where)}`,
  range: (p) => `jangkauan ${p.range}`,
  upTo4: (p) => `hingga ${p.maxTargets} ${p.who}`,
  withinOfIt: (p) => AREA_AROUND_TARGET.get(p.radius) ?? `dalam radius ${p.radius2} darinya`,
  and6: (p) => `${TARGET_TEXT[p.target]}, dan ${p.count} ${p.where}`,
  rangeRadius: (p) => `jangkauan ${p.range}, radius ${p.radius}`,
  free: () => "Gratis",
  adrenaline: (p) => `${p.amount} Adrenalin`,
  composedAmount: (p) => ` (${p.amount})`,
  energy8: (p) => `${p.cost} Energi${p.base}${p.overcast}`,
  overcast: (p) => `, ${p.overcast} Overcast`,
  instant: () => "Seketika",
  composedActivationBase: (p) => (p.activation === p.base ? p.base : `${p.activation} (${p.base})`),
  dealsNoDamage: () => "Tidak memberi kerusakan",
  dealsOnlyDamageDamage: (p) =>
    p.weaponless
      ? `Hanya memberi ${p.bonus} kerusakan${p.damageType}`
      : `+${p.bonus} kerusakan${p.damageType}`,
  damage4: (p) => `${p.condition}: +${p.more} kerusakan`,
  damageOnThem: (p) => `+${p.amount} kerusakan ${p.perCount}`,
  cannotBeBlocked2: () => "Tidak bisa ditangkis",
  cannotBeBlocked3: (p) => `${p.condition}: tidak bisa ditangkis`,
  chanceToMissWithOrLess: (p) =>
    `${p.chance}% peluang meleset jika ${p.name} di peringkat ${p.rank} atau lebih rendah`,
  resultsInACriticalHit: () => "Menghasilkan serangan kritis",
  resultsInACriticalHit2: (p) => `${p.condition}: menghasilkan serangan kritis`,
  hitsUpToAdjacentFoesToo: (p) => `Juga mengenai hingga ${p.cleaveTargets} musuh yang bersebelahan`,
  hitsEveryAdjacentFoe: (p) => `${p.condition}: mengenai semua musuh yang bersebelahan`,
  armorPenetration2: (p) => `menembus ${p.armorPenetration}% zirah`,
  ifBlocked: (p) => `Jika ditangkis: ${lowerFirst(p.text)}`,
  onACriticalHit: (p) => `Saat serangan kritis: ${lowerFirst(p.text)}`,
  ifItFailsToHit: (p) => `Jika meleset: ${lowerFirst(p.text)}`,
  asItIsUsed: (p) => `Saat dipakai: ${lowerFirst(p.text)}`,
  allYourPreparationsAreRemoved: () => "Semua persiapanmu dihapus",
  fliesAsFast: (p) => `Melesat ${p.multiplier} kali lebih cepat`,
  fliesAsFast2: (p) => `${p.condition}: melesat ${p.multiplier} kali lebih cepat`,
  only: (p) => `; ${lowerFirst(p.condition)}, hanya 1`,
  eachDealingLessDamage: (p) => `, masing-masing memberi ${p.value}% kerusakan lebih sedikit`,
  strikesTwice: () => "Menyerang dua kali",
  strikesTimes: (p) => `Menyerang ${p.count} kali`,
  shootsArrowsAtOnce: (p) => `Menembakkan ${p.count} anak panah sekaligus${p.weaker}${p.fewer}`,
  whileActivating: (p) => `Saat diaktifkan: ${p.status}`,
  easilyInterrupted: () => "Mudah diinterupsi",
  failureChanceWithOrLess: (p) =>
    `${p.chance}% peluang gagal jika ${p.name} di peringkat ${p.rank} atau lebih rendah`,
  activatesFasterSlower: (p) =>
    `${p.condition}: aktif ${p.value}% lebih ${p.multiplier < 1 ? "cepat" : "lambat"}`,
  healthGainFromDivineFavorIsDoubled: () =>
    `Darah yang didapat dari ${DIVINE_FAVOR} menjadi dua kali lipat`,
  projectilesEachCanBeDodged: (p) => `${p.shots} proyektil: masing-masing bisa dihindari`,
  aProjectileAtEachFoeEachCan: (p) =>
    p.spread === true
      ? "Satu proyektil ke setiap musuh: masing-masing bisa dihindari"
      : "Proyektil: bisa dihindari",
  halfTheNormalRange: () => "Setengah jangkauan normal",
  orSacrificesHealthIfNoneIsNear: (p) =>
    `, atau mengorbankan ${p.elseSacrificePercent}% Darah jika tidak ada yang di dekat`,
  targetExploitsTheCorpseNearestYourTarget: (p) =>
    (p.near === "target"
      ? "Mengeksploitasi mayat yang paling dekat dengan targetmu"
      : p.all === true
        ? `Mengeksploitasi semua mayat baru ${areaOr(p.radius, p.radius2)}`
        : p.pick === "random"
          ? "Mengeksploitasi mayat acak"
          : "Mengeksploitasi mayat terdekat") + p.value,
  whileOnYourBarAHealthFights: (p) =>
    `Selama ada di bar skillmu, ${creature(p.name)} (${p.companionHealth} Darah) bertarung di sisimu`,
  disabledForAfterUse: (p) =>
    `Dinonaktifkan selama ${seconds(p.disabledAfterUseSeconds)} setelah dipakai`,
  takeAllConditionsFromYourAlliesWith: () =>
    "Mengambil semua kondisi dari sekutumu, dengan sisa waktu masing-masing",
  hitOrMiss: (p) => `${p.text}, entah kena atau meleset`,
  eliteFlash: (p) =>
    `${TYPE_TEXT[p.type].replace(/\.$/, "")}${p.flash ? " kilat" : ""}${p.elite ? " Elite" : ""}.`,
  moraleBoost: (p) =>
    p.rechargesOnMoraleBoost === true ? "Dorongan Moral" : seconds(p.rechargeSeconds),
  hexHexesS2: (p) => p.kind,
} satisfies DescribeWords as DescribeWords;
