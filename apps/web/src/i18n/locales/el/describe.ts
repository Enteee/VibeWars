import type { DescribeWords } from "@vibewars/game-core";
import { AREA_EARSHOT, EN_WORDS } from "@vibewars/game-core";

type Category = Parameters<DescribeWords["aCategory"]>[0];
type DamageKind = Parameters<DescribeWords["typeWord"]>[0];
type SkillKind = keyof DescribeWords["typeText"];
type Weapon = keyof DescribeWords["weaponText"];
type ChainRoleName = keyof DescribeWords["chainRoleText"];
type Gender = "m" | "f" | "n";

interface Noun {
  readonly one: string;
  readonly many: string;
  readonly gender: Gender;
}

const CATEGORY: Record<Category, Noun> = {
  condition: { one: "πάθηση", many: "παθήσεις", gender: "f" },
  hex: { one: "κατάρα", many: "κατάρες", gender: "f" },
  enchantment: { one: "μάγεμα", many: "μαγέματα", gender: "n" },
  stance: { one: "στάση", many: "στάσεις", gender: "f" },
  preparation: { one: "προετοιμασία", many: "προετοιμασίες", gender: "f" },
  glyph: { one: "γλύφος", many: "γλύφοι", gender: "m" },
  shout: { one: "κραυγή", many: "κραυγές", gender: "f" },
  chant: { one: "ψαλμωδία", many: "ψαλμωδίες", gender: "f" },
  echo: { one: "ηχώ", many: "ηχώ", gender: "f" },
  "weapon-spell": { one: "ξόρκι όπλου", many: "ξόρκια όπλου", gender: "n" },
  item: { one: "αντικείμενο", many: "αντικείμενα", gender: "n" },
  form: { one: "μορφή", many: "μορφές", gender: "f" },
  "skill-effect": { one: "επίδραση ικανότητας", many: "επιδράσεις ικανότητας", gender: "f" },
  environment: {
    one: "περιβαλλοντική επίδραση",
    many: "περιβαλλοντικές επιδράσεις",
    gender: "f",
  },
};

/** Each head noun a description pluralizes, its plural and gender; genitive tails stay. */
const HEADS: Readonly<Record<string, { readonly many: string; readonly gender: Gender }>> = {
  ξόρκι: { many: "ξόρκια", gender: "n" },
  κατάρα: { many: "κατάρες", gender: "f" },
  μάγεμα: { many: "μαγέματα", gender: "n" },
  πάθηση: { many: "παθήσεις", gender: "f" },
  στάση: { many: "στάσεις", gender: "f" },
  προετοιμασία: { many: "προετοιμασίες", gender: "f" },
  γλύφος: { many: "γλύφοι", gender: "m" },
  κραυγή: { many: "κραυγές", gender: "f" },
  ψαλμωδία: { many: "ψαλμωδίες", gender: "f" },
  ηχώ: { many: "ηχώ", gender: "f" },
  σφραγίδα: { many: "σφραγίδες", gender: "f" },
  τελετή: { many: "τελετές", gender: "f" },
  παγίδα: { many: "παγίδες", gender: "f" },
  μορφή: { many: "μορφές", gender: "f" },
  επίθεση: { many: "επιθέσεις", gender: "f" },
  ικανότητα: { many: "ικανότητες", gender: "f" },
  αντικείμενο: { many: "αντικείμενα", gender: "n" },
  επίδραση: { many: "επιδράσεις", gender: "f" },
  περιβαλλοντική: { many: "περιβαλλοντικές", gender: "f" },
  διπλή: { many: "διπλές", gender: "f" },
  πλάσμα: { many: "πλάσματα", gender: "n" },
  πνεύμα: { many: "πνεύματα", gender: "n" },
  υπηρέτης: { many: "υπηρέτες", gender: "m" },
  σύμμαχος: { many: "σύμμαχοι", gender: "m" },
  εχθρός: { many: "εχθροί", gender: "m" },
  πόντος: { many: "πόντοι", gender: "m" },
  πόντο: { many: "πόντους", gender: "m" },
  δευτερόλεπτο: { many: "δευτερόλεπτα", gender: "n" },
};

/** Pluralizes a noun phrase: every nominative head noun in it, genitives untouched. */
function plural(phrase: string): string {
  return phrase
    .split(" ")
    .map((word) => HEADS[word]?.many ?? word)
    .join(" ");
}

function genderOf(phrase: string): Gender {
  for (const word of phrase.split(" ")) {
    const head = HEADS[word];
    if (head !== undefined) {
      return head.gender;
    }
    const many = Object.values(HEADS).find((entry) => entry.many === word);
    if (many !== undefined) {
      return many.gender;
    }
  }
  return "n";
}

const INDEFINITE: Record<Gender, string> = { m: "έναν", f: "μια", n: "ένα" };

/** "ένα ξόρκι", "μια παγίδα", "έναν γλύφο": the object of a verb. */
function indefinite(phrase: string): string {
  const gender = genderOf(phrase);
  const accusative = gender === "m" ? phrase.replace(/^(\S+)ος(?=\s|$)/, "$1ο") : phrase;
  return `${INDEFINITE[gender]} ${accusative}`;
}

/** The definite article of a plural noun, as a subject or as an object. */
function pluralArticle(gender: Gender, object: boolean): string {
  if (gender === "n") {
    return "τα";
  }
  if (gender === "f") {
    return object ? "τις" : "οι";
  }
  return object ? "τους" : "οι";
}

/** The genitive of each game name a description puts after a noun. */
const GENITIVE: Readonly<Record<string, string>> = {
  Πολεμιστής: "Πολεμιστή",
  Ιχνηλάτης: "Ιχνηλάτη",
  Μοναχός: "Μοναχού",
  Νεκρομάντης: "Νεκρομάντη",
  Υπνωτιστής: "Υπνωτιστή",
  Στοιχειομάντης: "Στοιχειομάντη",
  Δολοφόνος: "Δολοφόνου",
  Τελετουργός: "Τελετουργού",
  Πρόμαχος: "Προμάχου",
  Δερβίσης: "Δερβίση",
  Δύναμη: "Δύναμης",
  "Μαεστρία τσεκουριού": "Μαεστρίας τσεκουριού",
  "Μαεστρία σφυριού": "Μαεστρίας σφυριού",
  Ξιφασκία: "Ξιφασκίας",
  Τακτική: "Τακτικής",
  Εμπειρογνωμοσύνη: "Εμπειρογνωμοσύνης",
  Σκοποβολή: "Σκοποβολής",
  "Επιβίωση στην άγρια φύση": "Επιβίωσης στην άγρια φύση",
  "Κυριαρχία στα θηρία": "Κυριαρχίας στα θηρία",
  "Θεία εύνοια": "Θείας εύνοιας",
  "Προσευχές θεραπείας": "Προσευχών θεραπείας",
  "Προσευχές προστασίας": "Προσευχών προστασίας",
  "Προσευχές τιμωρίας": "Προσευχών τιμωρίας",
  "Θερισμός ψυχών": "Θερισμού ψυχών",
  "Μαγεία αίματος": "Μαγείας αίματος",
  Κατάρες: "Καταρών",
  "Μαγεία θανάτου": "Μαγείας θανάτου",
  "Γρήγορη εκτέλεση": "Γρήγορης εκτέλεσης",
  "Μαγεία κυριαρχίας": "Μαγείας κυριαρχίας",
  "Μαγεία ψευδαισθήσεων": "Μαγείας ψευδαισθήσεων",
  "Μαγεία έμπνευσης": "Μαγείας έμπνευσης",
  "Αποθήκευση ενέργειας": "Αποθήκευσης ενέργειας",
  "Μαγεία φωτιάς": "Μαγείας φωτιάς",
  "Μαγεία γης": "Μαγείας γης",
  "Μαγεία νερού": "Μαγείας νερού",
  "Μαγεία αέρα": "Μαγείας αέρα",
  "Κρίσιμα χτυπήματα": "Κρίσιμων χτυπημάτων",
  "Μαεστρία στιλέτου": "Μαεστρίας στιλέτου",
  "Θανάσιμες τέχνες": "Θανάσιμων τεχνών",
  "Τέχνες της σκιάς": "Τεχνών της σκιάς",
  "Δύναμη αναπαραγωγής": "Δύναμης αναπαραγωγής",
  "Μαγεία διοχέτευσης": "Μαγείας διοχέτευσης",
  "Μαγεία αποκατάστασης": "Μαγείας αποκατάστασης",
  "Επικοινωνία με πνεύματα": "Επικοινωνίας με πνεύματα",
  Ηγεσία: "Ηγεσίας",
  "Μαεστρία δόρατος": "Μαεστρίας δόρατος",
  Διοίκηση: "Διοίκησης",
  Παρακίνηση: "Παρακίνησης",
  Μυστικισμός: "Μυστικισμού",
  "Μαεστρία δρεπανιού": "Μαεστρίας δρεπανιού",
  "Προσευχές ανέμου": "Προσευχών ανέμου",
  "Προσευχές γης": "Προσευχών γης",
  elemental: "στοιχείων",
  primary: "πρωτεύοντος χαρακτηριστικού",
};

/** A game name after the noun it qualifies: "ξόρκι Υπνωτιστή". */
function genitive(name: string): string {
  return name
    .trim()
    .split(/( ή | και )/)
    .map((part) => GENITIVE[part] ?? part)
    .join("");
}

const DAMAGE_WORD: Record<DamageKind, string> = {
  slashing: "κοπής",
  piercing: "διάτρησης",
  blunt: "κρούσης",
  fire: "φωτιάς",
  cold: "ψύχους",
  lightning: "κεραυνού",
  earth: "γης",
  chaos: "χάους",
  dark: "σκότους",
  holy: "ιερότητας",
  shadow: "σκιάς",
  typeless: "",
};

const DAMAGE_LOOKUP: Readonly<Record<string, string>> = DAMAGE_WORD;

/** The broad kinds, said as an adjective before "ζημιά". */
const BROAD_DAMAGE: Readonly<Record<string, readonly [string, string]>> = {
  physical: ["φυσική", "φυσικής"],
  elemental: ["στοιχειακή", "στοιχειακής"],
};

function isDamageToken(word: string): boolean {
  return word in BROAD_DAMAGE || (word in DAMAGE_LOOKUP && word !== "typeless");
}

function typeWord(type: DamageKind): string {
  return type === "typeless" ? "" : ` ${DAMAGE_WORD[type]}`;
}

/** "63 ζημιά φωτιάς". */
function damageOf(amount: string, type: DamageKind): string {
  return `${amount} ζημιά${typeWord(type)}`;
}

/** "ζημιά φωτιάς", "φυσική ζημιά", "ζημιά". */
function damageNoun(type: string): string {
  const broad = BROAD_DAMAGE[type];
  if (broad !== undefined) {
    return `${broad[0]} ζημιά`;
  }
  const word = DAMAGE_LOOKUP[type] ?? "";
  return word === "" ? "ζημιά" : `ζημιά ${word}`;
}

/** `damageNoun` in the genitive: "ζημιάς φωτιάς", "φυσικής ζημιάς". */
function damageGenitive(type: string): string {
  const broad = BROAD_DAMAGE[type];
  if (broad !== undefined) {
    return `${broad[1]} ζημιάς`;
  }
  const word = DAMAGE_LOOKUP[type] ?? "";
  return word === "" ? "ζημιάς" : `ζημιάς ${word}`;
}

function capitalize(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

function lowerFirst(text: string): string {
  return `${text.charAt(0).toLowerCase()}${text.slice(1)}`;
}

function lowerAll(text: string): string {
  return text.toLowerCase();
}

const TYPE_TEXT: Record<SkillKind, string> = {
  attack: "Επίθεση.",
  spell: "Ξόρκι.",
  enchantment: "Ξόρκι μαγέματος.",
  hex: "Ξόρκι κατάρας.",
  signet: "Σφραγίδα.",
  shout: "Κραυγή.",
  stance: "Στάση.",
  preparation: "Προετοιμασία.",
  glyph: "Γλύφος.",
  chant: "Ψαλμωδία.",
  echo: "Ηχώ.",
  "weapon-spell": "Ξόρκι όπλου.",
  "nature-ritual": "Τελετή φύσης.",
  "binding-ritual": "Τελετή δέσμευσης.",
  ward: "Ξόρκι φραγμού.",
  well: "Ξόρκι πηγαδιού.",
  "item-spell": "Ξόρκι αντικειμένου.",
  trap: "Παγίδα.",
  "pet-attack": "Επίθεση κατοικίδιου.",
  form: "Μορφή.",
  skill: "Ικανότητα.",
};

function typeName(type: SkillKind): string {
  return TYPE_TEXT[type].replace(/\.$/, "").toLowerCase();
}

/** What sets a type apart from the others: "κατάρα" for a hex spell, "ξόρκι" for a spell. */
const TYPE_FIRST_WORD: Record<SkillKind, string> = {
  attack: "επίθεση",
  spell: "ξόρκι",
  enchantment: "μάγεμα",
  hex: "κατάρα",
  signet: "σφραγίδα",
  shout: "κραυγή",
  stance: "στάση",
  preparation: "προετοιμασία",
  glyph: "γλύφος",
  chant: "ψαλμωδία",
  echo: "ηχώ",
  "weapon-spell": "ξόρκι όπλου",
  "nature-ritual": "τελετή φύσης",
  "binding-ritual": "τελετή δέσμευσης",
  ward: "φραγμός",
  well: "πηγάδι",
  "item-spell": "ξόρκι αντικειμένου",
  trap: "παγίδα",
  "pet-attack": "επίθεση κατοικίδιου",
  form: "μορφή",
  skill: "ικανότητα",
};

function spaced(word: string): string {
  const type = TYPE_TEXT[word as SkillKind] as string | undefined;
  return type === undefined ? word.replaceAll("-", " ") : typeName(word as SkillKind);
}

/** Every skill type as it reads in the middle of a line, singular and plural, longest first. */
const TYPE_PHRASES: readonly string[] = (Object.keys(TYPE_TEXT) as SkillKind[])
  .flatMap((type) => [typeName(type), plural(typeName(type))])
  .sort((a, b) => b.length - a.length);

function splitTypeSuffix(words: string): readonly [string, string | undefined] {
  for (const phrase of TYPE_PHRASES) {
    if (words === phrase) {
      return ["", phrase];
    }
    if (words.endsWith(` ${phrase}`)) {
      return [words.slice(0, -phrase.length - 1), phrase];
    }
  }
  return [words, undefined];
}

/** "Υπνωτιστής ξόρκι" as "ξόρκι Υπνωτιστή": the noun leads, its owner after it. */
function nounFirst(words: string): string {
  const [qualifier, noun] = splitTypeSuffix(words.trim());
  if (noun === undefined) {
    return words.trim();
  }
  return qualifier === "" ? noun : `${noun} ${genitive(qualifier)}`;
}

const NOT_MARK = "μη:";
const ELITE = "ελίτ";
const ADRENAL = "αδρεναλίνης";

/** The English word order of a used skill's qualifiers, put in Greek order. */
function skillPhrase(joined: string): string {
  let rest = joined
    .trim()
    .replace(/ ?ικανότητα$/, "")
    .trim();
  const not = new RegExp(`^${NOT_MARK}(\\S+) ?`).exec(rest);
  if (not !== null) {
    rest = rest.slice(not[0].length);
  }
  const elite = rest.startsWith(ELITE);
  if (elite) {
    rest = rest.slice(ELITE.length).trim();
  }
  const adrenal = rest.startsWith(ADRENAL);
  if (adrenal) {
    rest = rest.slice(ADRENAL.length).trim();
  }
  const [qualifier, type] = splitTypeSuffix(rest);
  const noun = type === undefined ? "ικανότητα" : type === "επίθεση" ? "ικανότητα επίθεσης" : type;
  const parts = [
    elite ? ELITE : "",
    noun,
    adrenal ? ADRENAL : "",
    qualifier === "" ? "" : genitive(qualifier),
    not === null ? "" : `που δεν είναι ${(not[1] ?? "").replaceAll("_", " ")}`,
  ];
  return parts.filter((part) => part !== "").join(" ");
}

function typeFirstWord(type: SkillKind): string {
  return TYPE_FIRST_WORD[type];
}

const CATEGORY_LOOKUP: Readonly<Record<string, Noun>> = CATEGORY;

function categoryOne(raw: string): string {
  return CATEGORY_LOOKUP[raw]?.one ?? raw;
}

const LIST_SPLIT = /( ή | και )/;

/** A list of raw category ids joined by this file's " ή " or " και ". */
function categoryList(text: string): string {
  return text
    .split(LIST_SPLIT)
    .map((part) => categoryOne(part))
    .join("");
}

/** The same list, each with its article: "μια κατάρα ή ένα μάγεμα". */
function categoryListIndefinite(text: string): string {
  return text
    .split(LIST_SPLIT)
    .map((part) => (LIST_SPLIT.test(part) ? part : indefinite(CATEGORY_LOOKUP[part]?.one ?? part)))
    .join("");
}

function aCategory(category: Category): string {
  return indefinite(CATEGORY[category].one);
}

function categoryNoun(count: number | "all", category: Category): string {
  return count === 1 ? CATEGORY[category].one : CATEGORY[category].many;
}

/** A count, or "all": "3 κατάρες", "όλες τις κατάρες". */
function countedCategory(count: string, count2: number | "all", category: Category): string {
  return count === "all" || count2 === "all"
    ? allCategory(category)
    : `${count} ${categoryNoun(count2, category)}`;
}

const NONE: Record<Gender, string> = { m: "κανέναν", f: "καμία", n: "κανένα" };
const OTHER: Record<Gender, string> = { m: "άλλον", f: "άλλη", n: "άλλο" };

/** "κανένα μάγεμα", "καμία άλλη πάθηση", "καμία κατάρα Υπνωτιστή". */
function noneOf(category: Category, other: boolean, name?: string): string {
  const { one, gender } = CATEGORY[category];
  const accusative = gender === "m" ? one.replace(/ος$/, "ο") : one;
  const another = other ? `${OTHER[gender]} ` : "";
  return `${NONE[gender]} ${another}${accusative}${name === undefined ? "" : ` ${genitive(name)}`}`;
}

function seconds(value: number): string {
  return Number.isInteger(value) ? `${String(value)} δ` : `${value.toFixed(1).replace(".", ",")} δ`;
}

function damageTaken(multiplier: number): string {
  if (multiplier === 2) {
    return "διπλάσια";
  }
  if (multiplier === 0.5) {
    return "τη μισή";
  }
  return `${String(Math.round(multiplier * 100))}%`;
}

function share(fraction: number): string {
  return fraction === 0.5 ? "το μισό" : `το ${String(Math.round(fraction * 100))}%`;
}

/** `share` before a genitive: "το μισό της ζημιάς", "το 25% της ζημιάς". */
function shareOf(fraction: number, rest: string): string {
  return `${share(fraction)} ${rest}`;
}

/** `pluralPredicate` undone, for a single foe: "που έχουν" -> "που έχει". */
function singularPredicate(text: string): string {
  return Object.entries(THIRD_PLURAL).reduce(
    (said, [one, many]) => said.replace(new RegExp(`(που (?:δεν )?)${many}(?=\\s|$)`), `$1${one}`),
    text,
  );
}

/** Each third-person verb a trigger says, as said to its holder. */
const SECOND_PERSON: Readonly<Record<string, string>> = {
  αποκρούει: "αποκρούεις",
  αποκτά: "αποκτάς",
  αστοχεί: "αστοχείς",
  ανατρέπεται: "ανατρέπεσαι",
  βλέπει: "βλέπεις",
  γίνεται: "γίνεσαι",
  γλιτώνει: "γλιτώνεις",
  δέχεται: "δέχεσαι",
  δημιουργεί: "δημιουργείς",
  διακόπτεται: "διακόπτεσαι",
  είναι: "είσαι",
  εφαρμόζει: "εφαρμόζεις",
  επιτίθεται: "επιτίθεσαι",
  έχει: "έχεις",
  θεραπεύεται: "θεραπεύεσαι",
  θυσιάζει: "θυσιάζεις",
  κάνει: "κάνεις",
  κινείται: "κινείσαι",
  κλέβει: "κλέβεις",
  λήγει: "λήγεις",
  μένει: "μένεις",
  μπορεί: "μπορείς",
  πέφτει: "πέφτεις",
  πεθαίνει: "πεθαίνεις",
  ρίχνει: "ρίχνεις",
  στοχεύεται: "στοχεύεσαι",
  τελειώνει: "τελειώνεις",
  χάνει: "χάνεις",
  χρησιμοποιεί: "χρησιμοποιείς",
  χτυπά: "χτυπάς",
  χτυπιέται: "χτυπιέσαι",
};

/** A third-person phrase said to its holder: "ρίχνει ξόρκι" -> "ρίχνεις ξόρκι". */
function secondPerson(phrase: string): string {
  return phrase
    .split(" ")
    .map((word) => SECOND_PERSON[word] ?? word)
    .join(" ")
    .replace(/ πάνω του$/, " πάνω σου");
}

/** Each third-person verb a condition opens with, said of many. */
const THIRD_PLURAL: Readonly<Record<string, string>> = {
  έχει: "έχουν",
  είναι: "είναι",
  κινείται: "κινούνται",
  βρίσκεται: "βρίσκονται",
  ρίχνει: "ρίχνουν",
  χρησιμοποιεί: "χρησιμοποιούν",
  επιτίθεται: "επιτίθενται",
};

/** A bearer's condition, as those a splash reaches: plural, without "Αν". */
function pluralPredicate(body: string): string {
  const negated = body.startsWith("δεν ");
  const rest = negated ? body.slice("δεν ".length) : body;
  const [verb = "", ...tail] = rest.split(" ");
  const said = [THIRD_PLURAL[verb] ?? verb, ...tail]
    .join(" ")
    .replace(/^είναι εχθρός$/, "είναι εχθροί")
    .replace(/^είναι ένα αποκαλεσμένο πλάσμα$/, "είναι αποκαλεσμένα πλάσματα");
  return negated ? `δεν ${said}` : said;
}

const TRIGGER_WHEN: DescribeWords["triggerWhen"] = {
  "bearer-casts-spell": "ρίχνει ξόρκι",
  "bearer-attacks": "επιτίθεται",
  "bearer-attack-begins": "επιτίθεται",
  "bearer-uses-skill": "χρησιμοποιεί ικανότητα",
  "bearer-applies-hex": "εφαρμόζει κατάρα",
  "bearer-hits": "χτυπά με επίθεση",
  "bearer-fails-to-hit": "αστοχεί",
  "bearer-takes-physical-damage": "δέχεται φυσική ζημιά",
  "bearer-takes-elemental-damage": "δέχεται στοιχειακή ζημιά",
  "bearer-takes-damage": "δέχεται ζημιά",
  "bearer-takes-damage-from-foe": "δέχεται ζημιά ή κλοπή ζωής από εχθρό",
  "bearer-health-drops-below": "πέφτει κάτω από ένα όριο Υγείας λόγω ζημιάς",
  "bearer-fatal-damage-negated": "γλιτώνει από θανάσιμη ζημιά",
  "bearer-hit-by-attack": "χτυπιέται από επίθεση εχθρού",
  "bearer-targeted-by-foe": "στοχεύεται από ξόρκι ή επίθεση εχθρού",
  "bearer-healed-by-skill": "θεραπεύεται από ικανότητα",
  "bearer-blocks-melee": "αποκρούει επίθεση εγγύς μάχης",
  "bearer-blocks-projectile": "αποκρούει επίθεση εξ αποστάσεως",
  "bearer-blocks": "αποκρούει",
  "bearer-interrupted": "διακόπτεται",
  "bearer-knocked-down": "ανατρέπεται",
  "bearer-sacrifices-health": "θυσιάζει Υγεία",
  "bearer-knockdown-prevented": "γλιτώνει από ανατροπή",
  "bearer-gains-hex-or-enchantment": "αποκτά κατάρα ή μάγεμα",
  "bearer-gains-enchantment": "αποκτά μάγεμα",
  "bearer-loses-enchantment": "χάνει μάγεμα",
  "bearer-loses-condition": "χάνει πάθηση",
  "bearer-creates-creature": "δημιουργεί πλάσμα",
  "bearer-gains-condition": "αποκτά νέα πάθηση",
  "bearer-chant-or-shout-ends": "βλέπει να τελειώνει ψαλμωδία ή κραυγή πάνω του",
  "bearer-energy-empty": "μένει χωρίς Ενέργεια",
  "bearer-energy-drops-empty": "πέφτει στο 0 Ενέργεια",
  "source-targets-bearer": "στοχεύεται από ικανότητά σου",
  "source-bearer-apart": "είναι μακριά σου",
  "bearer-dies": "πεθαίνει",
  ends: "τελειώνει",
  "ends-early": "τελειώνει πρόωρα",
  expires: "λήγει",
};

const YOUR_NEXT_SKILL = "την επόμενη φορά που χρησιμοποιείς ικανότητα";
const NEXT_SKILL = "την επόμενη φορά που χρησιμοποιεί ικανότητα";
const DROPPED = "όταν αφεθεί";

const NEEDED_WEAPON: Record<Weapon, string> = {
  axe: "τσεκούρι",
  sword: "σπαθί",
  hammer: "σφυρί",
  daggers: "στιλέτα",
  scythe: "δρεπάνι",
  spear: "δόρυ",
  bow: "τόξο",
  melee: "όπλο εγγύς μάχης",
};

const WEAPON_WORD: Record<Weapon, string> = {
  axe: "με τσεκούρι",
  sword: "με σπαθί",
  hammer: "με σφυρί",
  daggers: "με στιλέτα",
  scythe: "με δρεπάνι",
  spear: "με δόρυ",
  bow: "με τόξο",
  melee: "εγγύς μάχης",
};

function wielding(weapon: Weapon | undefined): string {
  return weapon === undefined ? "" : ` όσο κρατάς ${NEEDED_WEAPON[weapon]}`;
}

function weaponAttacks(weapon: Weapon | undefined): string {
  return weapon === undefined ? "οι επιθέσεις" : `οι επιθέσεις ${WEAPON_WORD[weapon]}`;
}

function weaponSkills(weapon: Weapon | undefined): string {
  return weapon === undefined
    ? "ικανότητες επίθεσης"
    : `ικανότητες επίθεσης ${WEAPON_WORD[weapon]}`;
}

const CHAIN_WORD: Record<ChainRoleName, string> = {
  lead: "πρώτου χεριού",
  "off-hand": "δεύτερου χεριού",
  dual: "διπλή",
};

/** Each chain role as a whole attack: "διπλή επίθεση". */
const CHAIN_ATTACK: Readonly<Record<string, string>> = {
  lead: "επίθεση πρώτου χεριού",
  "off-hand": "επίθεση δεύτερου χεριού",
  dual: "διπλή επίθεση",
};

const BLOCK_WORD: Readonly<Record<string, string>> = {
  melee: "εγγύς μάχης",
  projectile: "εξ αποστάσεως",
};

function blockWord(kind: string): string {
  return BLOCK_WORD[kind] ?? kind;
}

const BLOCKED_ATTACKS: DescribeWords["blockedAttacks"] = {
  all: "τις επιθέσεις",
  melee: "τις επιθέσεις εγγύς μάχης",
  projectile: "τα βλήματα",
};

const BLOCKED_ATTACK: DescribeWords["blockedAttack"] = {
  all: "επίθεση",
  melee: "επίθεση εγγύς μάχης",
  projectile: "βλήμα",
};

/** A borrowed attribute's kind of skill, in the genitive: "ξορκιού", "σφραγίδων". */
const KIND_GENITIVE: Readonly<Record<string, readonly [string, string]>> = {
  spell: ["ξορκιού", "ξορκιών"],
  signet: ["σφραγίδας", "σφραγίδων"],
  elite: ["ελίτ ικανότητας", "ελίτ ικανοτήτων"],
};

function kindGenitive(kind: string, many: boolean): string {
  const word = KIND_GENITIVE[kind];
  return word === undefined ? kind : word[many ? 1 : 0];
}

/** The radii are keyed in game-core; each map here keeps those keys and says them in Greek. */
function sayRadii(
  english: ReadonlyMap<number, string>,
  greek: Readonly<Record<string, string>>,
): ReadonlyMap<number, string> {
  return new Map([...english].map(([radius, text]) => [radius, greek[text] ?? text]));
}

const AREA_TEXT = sayRadii(EN_WORDS.areaText, {
  adjacent: "δίπλα",
  nearby: "κοντά",
  "in the area": "στην περιοχή",
  "in earshot": "εντός ακοής",
  "in compass range": "εντός εμβέλειας πυξίδας",
});

const AREA_AROUND_TARGET = sayRadii(EN_WORDS.areaAroundTarget, {
  "adjacent to it": "δίπλα του",
  "nearby it": "κοντά του",
  "in the area around it": "στην περιοχή γύρω του",
  "in earshot of it": "εντός ακοής του",
});

const AREA_AROUND_CREATED = sayRadii(EN_WORDS.areaAroundCreated, {
  "adjacent to that creature": "δίπλα σε εκείνο το πλάσμα",
  "near that creature": "κοντά σε εκείνο το πλάσμα",
  "in earshot of that creature": "εντός ακοής εκείνου του πλάσματος",
});

function within(radius: number, shown: string): string {
  return AREA_TEXT.get(radius) ?? `εντός ${shown}`;
}

const SPLASH_SIDE: DescribeWords["splashSide"] = {
  foes: "εχθροί",
  "foe-creatures": "εχθρικά πλάσματα",
  "foe-minions": "εχθρικοί υπηρέτες",
  allies: "σύμμαχοι",
  "non-spirit-allies": "σύμμαχοι που δεν είναι πνεύματα",
  party: "μέλη της παρέας",
  "own-spirits": "τα πνεύματά σου",
  "own-minions": "οι άλλοι υπηρέτες σου",
  "allied-minions": "συμμαχικοί υπηρέτες",
};

/** "other" before each side, in its gender. */
const OTHER_SIDE: Readonly<Record<keyof DescribeWords["splashSide"], string>> = {
  foes: "άλλοι εχθροί",
  "foe-creatures": "άλλα εχθρικά πλάσματα",
  "foe-minions": "άλλοι εχθρικοί υπηρέτες",
  allies: "άλλοι σύμμαχοι",
  "non-spirit-allies": "άλλοι σύμμαχοι που δεν είναι πνεύματα",
  party: "άλλα μέλη της παρέας",
  "own-spirits": "τα άλλα πνεύματά σου",
  "own-minions": "οι άλλοι υπηρέτες σου",
  "allied-minions": "άλλοι συμμαχικοί υπηρέτες",
};

const AURA_WHO: DescribeWords["auraWho"] = {
  all: "Πλάσματα που δεν είναι πνεύματα",
  allies: "Σύμμαχοι που δεν είναι πνεύματα",
  foes: "Εχθροί που δεν είναι πνεύματα",
};

const AREA_WHO: DescribeWords["areaWho"] = {
  enemies: "Εχθροί",
  allies: "Σύμμαχοι",
  all: "Όλοι",
};

const TARGET_TEXT: DescribeWords["targetText"] = {
  self: "Ο εαυτός σου",
  "single-enemy": "Ένας εχθρός",
  "single-ally": "Ένας σύμμαχος",
  "single-other-ally": "Ένας άλλος σύμμαχος",
  "single-any": "Οποιοσδήποτε στόχος",
  "single-dead-ally": "Ένας νεκρός σύμμαχος",
  "allied-spirit": "Ένα συμμαχικό πνεύμα",
  "enemy-spirit": "Ένα εχθρικό πνεύμα",
  "enemy-minion": "Ο υπηρέτης ενός εχθρού",
  "own-minion": "Ένας από τους υπηρέτες σου",
  "allied-minion": "Ένας συμμαχικός υπηρέτης",
  "allied-summoned-creature": "Ένα συμμαχικό αποκαλεσμένο πλάσμα",
  "single-ally-not-spirit": "Ένας σύμμαχος που δεν είναι πνεύμα",
  companion: "Το κατοικίδιό σου",
  "living-companion": "Το ζωντανό κατοικίδιό σου",
};

const IF = /^Αν /;
const TARGET = "Αν ο στόχος ";
const TARGET_IF = /^Αν ο στόχος /;

function onlyIfWording(text: string): string {
  return text.startsWith(TARGET) ? pluralPredicate(text.slice(TARGET.length)) : lowerFirst(text);
}

/** A relative clause, or a plain "αν" clause left as it is. */
function relative(condition: string): string {
  return condition.startsWith("αν ") ? condition : `που ${condition}`;
}

function splashOnlyClause(condition: string): string {
  return condition === "" ? "" : ` ${relative(condition)}`;
}

function eachOfWording(reached: string, condition: string): string {
  return condition === "" ? reached : `${reached} ${relative(condition)}`;
}

/** The verbs a "you" condition opens with, which "δεν" goes before. */
const YOU_VERBS = /^Αν (έχεις|είσαι|κρατάς|ελέγχεις|χτυπάς|ρίχνεις|χρησιμοποιείς|κινείσαι) /;

function negatedText(text: string): string {
  const rules: readonly (readonly [RegExp, string])[] = [
    [/^Αν ο στόχος δεν /, "Αν ο στόχος "],
    [TARGET_IF, "Αν ο στόχος δεν "],
    [/^Αν δεν /, "Αν "],
    [YOU_VERBS, "Αν δεν $1 "],
  ];
  for (const [pattern, replacement] of rules) {
    if (pattern.test(text)) {
      return text.replace(pattern, replacement);
    }
  }
  return text.startsWith("Αν ") ? `Εκτός αν ${text.slice(3)}` : `Εκτός αν ${lowerFirst(text)}`;
}

function yourCondition(text: string): string {
  return text.startsWith(TARGET) ? `Αν ${secondPerson(text.slice(TARGET.length))}` : text;
}

function ifItWording(text: string): string {
  return text.replace(TARGET_IF, "Αν ");
}

function stealsWording(text: string): string {
  return lowerFirst(text).replace(/^κλέβει /, "κλέβεις ");
}

function gainWording(text: string): string {
  return lowerFirst(text).replace(/^θεραπεύει κατά /, "");
}

function joinConditions(texts: readonly string[], fallback: string, joiner: string): string {
  const [first, ...rest] = texts;
  return [first ?? fallback, ...rest.map((text) => text.replace(IF, ""))].join(joiner);
}

function blockAnswerWording(text: string): string {
  return text.replace(
    /^την επόμενη φορά που (?:αποκρούεις|αποκρούει) επίθεση /,
    "αν είναι επίθεση ",
  );
}

const OTHER_SKILLS: Readonly<Record<string, string>> = {
  attack: "ικανότητες επίθεσης",
  signet: "σφραγίδες",
};

const kindWord = (kind: string): string => {
  const raw = kind.trim();
  return raw in DAMAGE_WORD ? typeWord(raw as DamageKind) : kind;
};

const COUNTED: Readonly<Record<string, string>> = {
  enchantment: "μάγεμα",
  hex: "κατάρα",
  condition: "πάθηση",
};

const countedNoun = (text: string): string =>
  text.replace(/\b(enchantment|hex|condition)\b/g, (word) => COUNTED[word] ?? word);

/** `countAll`'s owners, marked so a condition can put them in Greek order. */
const YOURS = "@σου";
const TARGETS = "@στόχου";

/** "τα μαγέματα που έχεις", "τις κατάρες του στόχου", or a plain count. */
function ownedPhrase(countAll: string, object: boolean): string {
  for (const [mark, owner] of [
    [YOURS, "που έχεις"],
    [TARGETS, "του στόχου"],
  ] as const) {
    if (countAll.startsWith(`${mark} `)) {
      const nouns = countAll.slice(mark.length + 1);
      return `${pluralArticle(genderOf(nouns), object)} ${nouns} ${owner}`;
    }
  }
  return countAll;
}

const MORE: Record<Gender, string> = { m: "περισσότεροι", f: "περισσότερες", n: "περισσότερα" };

/** "Αν ο στόχος έχει τουλάχιστον 2 κατάρες". */
function atLeastText(countAll: string, atLeast: string): string {
  if (countAll.startsWith(`${YOURS} `)) {
    return `Αν έχεις τουλάχιστον ${atLeast} ${countAll.slice(YOURS.length + 1)}`;
  }
  if (countAll.startsWith(`${TARGETS} `)) {
    return `Αν ο στόχος έχει τουλάχιστον ${atLeast} ${countAll.slice(TARGETS.length + 1)}`;
  }
  return `Αν ${countAll}: τουλάχιστον ${atLeast}`;
}

/** "Αν τα μαγέματα που έχεις δεν είναι περισσότερα από τα μαγέματα του στόχου". */
function atMostText(countAll: string, than: string): string {
  const nouns = countAll.replace(/^@\S+ /, "");
  return `Αν ${ownedPhrase(countAll, false)} δεν είναι ${MORE[genderOf(nouns)]} από ${ownedPhrase(than, true)}`;
}

export default {
  capitalize,
  lowerAll,
  spaced,
  typeName,
  typeFirstWord,
  blockAnswerWording,
  loseWording: (text, fromSource, bearerIsFoe) =>
    text
      .replace(/^Ο εχθρικός στόχος χάνει/, fromSource || !bearerIsFoe ? "χάνεις" : "χάνει")
      .replace(/Ενέργειας που έχει(?=[\s.,)]|$)/, "Ενέργειας που έχεις"),
  bearerWording: (text, bearerIsCaster) =>
    text
      .replace(/^Ο στόχος αποκτά/, "αποκτά")
      .replace(/^Ο στόχος χάνει/, bearerIsCaster ? "χάνεις" : "χάνει"),
  ifItWording,
  gainWording,
  loseTargetWording: (text) => lowerFirst(text).replace(/^ο στόχος χάνει/, "χάνουν"),
  stealsWording,
  returnedWording: (text) =>
    lowerFirst(text).replace(/^επαναφέρει στη ζωή τον στόχο/, "επανέρχονται στη ζωή"),
  yourMinionsWording: (text) => text.replace(/^Οι άλλοι υπηρέτες σου/, "Οι υπηρέτες σου"),
  onlyIfWording,
  splashOnlyClause,
  eachOfWording,
  requiresWording: (text) => text.replace(IF, "Μόνο αν "),
  requirementWording: (text) =>
    text.startsWith("Αν ") ? `μόνο ${lowerFirst(text)}` : lowerFirst(text),
  requirementLine: (text) => lowerFirst(text).replace(/\.$/, ""),
  anyOfWording: (texts) => joinConditions(texts, "Ποτέ", " ή "),
  allOfWording: (texts) => joinConditions(texts, "Πάντα", " και "),
  seconds,
  blockedAttacks: BLOCKED_ATTACKS,
  blockedAttack: BLOCKED_ATTACK,
  damageTaken,
  triggerWhen: TRIGGER_WHEN,
  secondPerson,
  arrowsWhen: { "bearer-hits": "χτυπούν", "bearer-fails-to-hit": "αστοχούν" },
  chantOrShoutEnds: "κάθε φορά που τελειώνει ψαλμωδία ή κραυγή πάνω του",
  energyEmpty: "αν η Ενέργειά του πέσει στο 0",
  dropped: DROPPED,
  targetsWords: {
    ally: "σύμμαχο",
    "other-ally": "άλλον σύμμαχο",
    foe: "εχθρό",
  },
  nextSkill: NEXT_SKILL,
  yourNextSkill: YOUR_NEXT_SKILL,
  creates: "κάθε φορά που δημιουργείς πλάσμα",
  areaAroundCreated: AREA_AROUND_CREATED,
  nextSkillKind: {
    "attack-skill": ["ικανότητα επίθεσης", "ικανότητες επίθεσης"],
    spell: ["ξόρκι", "ξόρκια"],
    hex: ["κατάρα", "κατάρες"],
    signet: ["σφραγίδα", "σφραγίδες"],
    "signet-at-foe": ["σφραγίδα που στοχεύει εχθρό", "σφραγίδες που στοχεύουν εχθρό"],
    "shout-or-chant": ["κραυγή ή ψαλμωδία", "κραυγές ή ψαλμωδίες"],
    any: ["ικανότητα", "ικανότητες"],
  },
  lowerFirst,
  aCategory,
  negatedText,
  yourCondition,
  typeWord,
  splashSide: SPLASH_SIDE,
  auraWho: AURA_WHO,
  groundAnchorText: {
    caster: "στη θέση σου",
    corpse: "στη θέση του",
    target: "στη θέση του στόχου σου",
  },
  share,
  categoryNoun,
  weaponText: {
    axe: "Επίθεση με τσεκούρι",
    sword: "Επίθεση με σπαθί",
    hammer: "Επίθεση με σφυρί",
    daggers: "Επίθεση με στιλέτα",
    scythe: "Επίθεση με δρεπάνι",
    spear: "Επίθεση με δόρυ",
    bow: "Επίθεση με τόξο",
    melee: "Επίθεση εγγύς μάχης",
  },
  chainRoleText: {
    lead: "Επίθεση πρώτου χεριού.",
    "off-hand": "Επίθεση δεύτερου χεριού.",
    dual: "Διπλή επίθεση.",
  },
  followsText: {
    lead: "Πρέπει να ακολουθεί επίθεση πρώτου χεριού.",
    "off-hand": "Πρέπει να ακολουθεί επίθεση δεύτερου χεριού.",
    dual: "Πρέπει να ακολουθεί διπλή επίθεση.",
  },
  neededWeapon: NEEDED_WEAPON,
  weaponWord: WEAPON_WORD,
  typeText: TYPE_TEXT,
  areaText: AREA_TEXT,
  areaAroundTarget: AREA_AROUND_TARGET,
  targetText: TARGET_TEXT,
  areaWho: AREA_WHO,
  s: () => " δ",
  onTarget: () => "πάνω στον στόχο",
  composedLastsAtBase: (p) => (p.lasts === p.at ? p.base : `${seconds(p.lasts)} (${p.base})`),
  attributes: (p) => `χαρακτηριστικά ${genitive(p.name)}`,
  attributes2: () => "χαρακτηριστικά",
  attributePrimaryS: (p) =>
    p.scope === "primary" ? "πρωτεύον χαρακτηριστικό" : `χαρακτηριστικά ${genitive(p.scope)}`,
  setTo: (p) => `${p.scope}: ορίζονται στο ${p.rank}`,
  allAttributes: () => "όλα τα χαρακτηριστικά",
  toAllAllAttributes: (p) => `${p.amount} σε ${p.value}`,
  renewedWheneverAChantOrShoutEnds: (p) =>
    `ανανεώνεται κάθε φορά που τελειώνει ψαλμωδία ή κραυγή ${p.selfOnly ? "πάνω σου" : "πάνω του"}`,
  renewedWheneverYouCastItCastsA: (p) =>
    `ανανεώνεται κάθε φορά που ${p.selfOnly ? "ρίχνεις" : "ρίχνει"} ξόρκι`,
  reappliedWheneverYouCastItCastsA: (p) =>
    `εφαρμόζεται ξανά κάθε φορά που ${p.selfOnly ? "ρίχνεις" : "ρίχνει"} ξόρκι σε εχθρό`,
  renewedWheneverYouTakeItTakesElemental: (p) =>
    `ανανεώνεται κάθε φορά που ${p.selfOnly ? "δέχεσαι" : "δέχεται"} στοιχειακή ζημιά`,
  renewedWheneverAnEnchantmentOnYouIt: (p) =>
    `ανανεώνεται κάθε φορά που τελειώνει ένα μάγεμα ${p.selfOnly ? "πάνω σου" : "πάνω του"}`,
  gainAdrenalineFasterSlower: (p) =>
    `αποκτάς Αδρεναλίνη ${p.shown} ${p.faster > 0 ? "γρηγορότερα" : "αργότερα"}`,
  onTheBearerExpireFaster: (p) => `${p.what} πάνω στον φορέα λήγουν ${p.stat} γρηγορότερα`,
  enchantmentsAndStances: () => "μαγέματα και στάσεις",
  enchantments: () => "μαγέματα",
  stances: () => "στάσεις",
  yourAttacksAgainstItHaveCriticalChance: (p) =>
    `οι επιθέσεις σου εναντίον του έχουν ${p.criticalChanceBonus}% πιθανότητα κρίσιμου χτυπήματος`,
  armorAgainstYourAttacksWhileItHas: (p) =>
    `${p.armorModifier} πανοπλία απέναντι στις επιθέσεις σου${p.onlyWhileNoOtherHex ? " όσο δεν έχει άλλες κατάρες" : ""}`,
  youTheBearer: (p) => (p.selfOnly ? "εσένα" : "τον φορέα"),
  endsIfYouEndsIfTheBearer: (p) =>
    p.selfOnly ? `τελειώνει αν ${secondPerson(p.phrase)}` : `τελειώνει αν ο φορέας ${p.phrase}`,
  healthDegeneration: (p) => `−${p.healthPips} εκφυλισμός Υγείας`,
  healthRegeneration: (p) => `+${p.healthPips} αναγέννηση Υγείας`,
  healthRegenerationForEachEnchantmentOnYou: (p) =>
    `+${p.pips} αναγέννηση Υγείας για κάθε μάγεμα πάνω σου (έως ${p.max})`,
  energyDegeneration: (p) => `−${p.energyPips} εκφυλισμός Ενέργειας`,
  energyRegeneration: (p) => `+${p.energyPips} αναγέννηση Ενέργειας`,
  healthLostPerSkill: (p) => `−${p.amount} Υγεία για κάθε ικανότητα που χρησιμοποιείται`,
  healthRegenerationForEachConditionOnYou: (p) =>
    `${p.healthPipsPerCondition} αναγέννηση Υγείας για κάθε πάθηση πάνω σου`,
  health: () => "Υγείας",
  hex: () => "κατάρα",
  energy: () => "Ενέργειας",
  condition: () => "πάθηση",
  regenerationForEachOnYou: (p) => `${p.pips} αναγέννηση ${p.what} για κάθε ${p.each} πάνω σου`,
  armorWhileWielding: (p) => `${p.sign}${p.armorModifier} πανοπλία${wielding(p.weapon)}`,
  armorWhileNotMoving: (p) => `${p.armorWhileStill} πανοπλία όσο στέκεσαι ακίνητος`,
  healthPerSecondWhileMoving: (p) =>
    `${p.healthPerSecondWhileMoving} Υγεία το δευτερόλεπτο όσο κινείσαι`,
  healthPerSecond: (p) => `+${p.healthPerSecond} Υγεία το δευτερόλεπτο`,
  healthPerSecondMoreInEarshotOf: (p) =>
    `+${p.healthPerSecondNearSpirit} επιπλέον Υγεία το δευτερόλεπτο εντός ακοής ενός πνεύματος`,
  spellsCastInEarshotOfASpirit: (p) =>
    `τα ξόρκια που ρίχνονται εντός ακοής ενός πνεύματος επαναφορτίζονται ${p.faster}% γρηγορότερα`,
  chanceToDoubleStrikeWhileWielding: (p) =>
    `+${p.chance}% πιθανότητα διπλού χτυπήματος${wielding(p.weapon)}`,
  armorNotBelow: (p) => `−${p.amount} πανοπλία (όχι κάτω από ${p.floor})`,
  movesAtSpeed: (p) => `κινείται με το ${p.speed}% της ταχύτητας`,
  movesAtSpeedWhileEnchanted: (p) => `κινείται με το ${p.speed}% της ταχύτητας όσο έχει μάγεμα`,
  speedBoostsHaveNoEffect: () => "οι αυξήσεις ταχύτητας δεν έχουν αποτέλεσμα",
  cannotGainAdrenaline: () => "δεν μπορεί να αποκτήσει Αδρεναλίνη",
  whenThisEndsYouReturnToWhere: () => "όταν τελειώσει, επιστρέφεις στο σημείο όπου το έριξες",
  whenThisEndsYouShadowStepTo: (p) =>
    `όταν τελειώσει, κάνεις Βήμα Σκιάς προς τον σύμμαχο στον οποίο το έριξες και όλες οι ικανότητές σου απενεργοποιούνται για ${p.seconds} δευτερόλεπτα`,
  ofAttacksMiss: (p) => `το ${p.attackMissChance}% των επιθέσεων αστοχεί`,
  maximumHealthAtMost: (p) => `−${p.fraction}% μέγιστη Υγεία (έως ${p.cap})`,
  maximumHealth: (p) => `+${p.maxHealthBonus} μέγιστη Υγεία`,
  maximumHealthPerEnchantment: (p) =>
    `+${p.maxHealthBonusPerEnchantment} μέγιστη Υγεία για κάθε μάγεμα`,
  maximumEnergy: (p) => `+${p.maxEnergyBonus} μέγιστη Ενέργεια`,
  maximumHealthPerPointOfMaximumEnergy: (p) =>
    `+${p.per} μέγιστη Υγεία για κάθε πόντο μέγιστης Ενέργειας`,
  yourMinionsDealDamage: (p) => `οι υπηρέτες σου προκαλούν ${p.minionDamageBonus} ζημιά`,
  loseMaximumHealthEachTimeAMinion: (p) =>
    `χάνεις το ${p.minionHitHealthLossPercent}% της μέγιστης Υγείας κάθε φορά που ένας υπηρέτης σου χτυπά`,
  conditionsYouWouldReceiveGoToYour: () =>
    "οι παθήσεις που θα δεχόσουν πηγαίνουν στον πλησιέστερο υπηρέτη σου",
  healing: (p) => `${p.more ? "+" : "−"}${p.change} στις θεραπείες`,
  weaponDamage: (p) => `${p.change}% ζημιά όπλου`,
  dealsDamage: (p) => `προκαλεί ${p.more ? "+" : "−"}${p.change} ζημιά`,
  noDeathPenalty: () => "καμία ποινή θανάτου",
  whenTheBearerDiesSoDoesIts: () => "όταν πεθάνει ο φορέας, πεθαίνει και αυτός που το έριξε",
  alliesYouResurrectReturnWithHealthAnd: (p) =>
    `οι σύμμαχοι που ανασταίνεις επιστρέφουν με +${p.health} Υγεία και +${p.energy} Ενέργεια`,
  youDieTheBearerDiesWhenIt: (p) =>
    `${p.selfOnly ? "πεθαίνεις" : "ο φορέας πεθαίνει"} όταν τελειώσει`,
  leavesAnExploitedCorpse: () => "αφήνει ένα αξιοποιημένο πτώμα",
  takeFromPhysicalDamage: (p) => `δέχεσαι ${p.sign}${p.amount} από φυσική ζημιά`,
  elementalDamageTakenIsDamage: (p) =>
    `η στοιχειακή ζημιά που δέχεσαι γίνεται ${damageNoun(p.elementalDamageTakenAs)}`,
  physicalDamageTakenIsDamage: (p) =>
    `η φυσική ζημιά που δέχεσαι γίνεται ${damageNoun(p.physicalDamageTakenAs)}`,
  physicalDamageDealtIsDamage: (p) =>
    `η φυσική ζημιά που προκαλείς γίνεται ${damageNoun(p.physicalDamageDealtAs)}`,
  elementalDamageDealtIsDamage: (p) =>
    `η στοιχειακή ζημιά που προκαλείς γίνεται ${damageNoun(p.elementalDamageDealtAs)}`,
  takeFromSpiritsAttacks: (p) => `δέχεσαι ${p.damageFromSpiritAttacks} από τις επιθέσεις πνευμάτων`,
  attacksAttacksDealDamage: (p) =>
    `${weaponAttacks(p.weapon)} προκαλούν ${damageNoun(p.attackDamageType)}`,
  attacksHaveArmorPenetration: (p) =>
    `οι επιθέσεις έχουν ${p.attackArmorPenetration}% διάτρηση πανοπλίας`,
  attacksAttacksDealLessMoreDamage: (p) =>
    `${weaponAttacks(p.weapon)} προκαλούν ${p.amount} ${p.delta < 0 ? "λιγότερη" : "περισσότερη"} ζημιά`,
  and: () => " και ",
  immuneToAnd: (p) => `άτρωτος σε ${p.names}`,
  setOnFire: () => "φλεγόμενος",
  or: () => " ή ",
  cannotBeOr: (p) => `δεν μπορεί να γίνει ${p.names}`,
  attacksFromAttacks: (p) =>
    `${p.adrenalineGain}${p.adrenalineGainFasterFrom === "attacks" ? " από επιθέσεις" : ""}`,
  yourEliteEliteSkillSUse: (p) =>
    `${p.skillType === "elite" ? "οι ελίτ ικανότητές σου χρησιμοποιούν" : p.skillType === "spell" ? "τα ξόρκια σου χρησιμοποιούν" : "οι σφραγίδες σου χρησιμοποιούν"} ${p.name}`,
  uses: (p) => `η επόμενη χρήση ${kindGenitive(p.skillType, false)}`,
  sUse: (p) => `οι επόμενες ${p.uses} χρήσεις ${kindGenitive(p.skillType, true)}`,
  yourNext: (p) =>
    `${p.next} ${p.next.startsWith("οι ") ? "χρησιμοποιούν" : "χρησιμοποιεί"} το χαρακτηριστικό ${p.name}`,
  spellsTakeAsLongToCast: (p) => `τα ξόρκια χρειάζονται ${p.castTimeMultiplier}× χρόνο ρίψης`,
  skillsButAttacksTakeAsLongTo: (p) =>
    `οι ικανότητες, εκτός από τις επιθέσεις, χρειάζονται ${p.skillActivationMultiplier}× χρόνο ενεργοποίησης`,
  spellsAreInterruptedByAttacks: () => "τα ξόρκια διακόπτονται από επιθέσεις",
  slowerFaster: (p) => (p.attackDurationMultiplier > 1 ? "πιο αργά" : "πιο γρήγορα"),
  attacksWhileWielding: (p) => `επιτίθεται ${p.change}% ${p.way}${wielding(p.weapon)}`,
  conditionsYouApplyLastLongerWhileWielding: (p) =>
    `οι παθήσεις που εφαρμόζεις διαρκούν ${p.longer}% περισσότερο${wielding(p.weapon)}`,
  enchantmentsYouMaintainCostTheUpkeep: (p) =>
    `τα μαγέματα που συντηρείς κοστίζουν ${p.upkeepMultiplier}× συντήρηση`,
  spellsThatCauseOvercastCauseMoreAs: (p) =>
    `τα ξόρκια που προκαλούν Υπερφόρτιση προκαλούν ${p.overcastSurcharge} επιπλέον όταν ολοκληρώνονται`,
  arrowsMoveAsFast: (p) => `τα βέλη κινούνται ${p.projectileSpeedMultiplier}× πιο γρήγορα`,
  cannotCastSpells: () => "δεν μπορεί να ρίξει ξόρκια",
  cannotAttack: () => "δεν μπορεί να επιτεθεί",
  cannotUseResurrectionSkills: () => "δεν μπορεί να χρησιμοποιήσει ικανότητες ανάστασης",
  cannotBeTheTargetOfEnemySpells: (p) =>
    p.whileCasting
      ? "δεν μπορεί να γίνει στόχος εχθρικών ξορκιών όσο ρίχνει ξόρκια"
      : "δεν μπορεί να γίνει στόχος εχθρικών ξορκιών",
  cannotBeTheTargetOfSpells: () => "δεν μπορεί να γίνει στόχος ξορκιών",
  hostileSpellsTargetingYouFail: () => "τα εχθρικά ξόρκια που σε στοχεύουν αποτυγχάνουν",
  attacksAgainstYouMiss: () => "οι επιθέσεις εναντίον σου αστοχούν",
  strippedOfAllEnchantmentsAndCannotBe: () => "χάνει όλα τα μαγέματα και δεν μπορεί να δεχτεί άλλα",
  cannotBeTheTargetOfEnchantments: () => "δεν μπορεί να γίνει στόχος μαγεμάτων",
  cannotUseShoutsOrChants: () => "δεν μπορεί να χρησιμοποιήσει κραυγές ή ψαλμωδίες",
  cannotUseSignets: () => "δεν μπορεί να χρησιμοποιήσει σφραγίδες",
  cannotBlockItsCasterSAttacks: () => "δεν μπορεί να αποκρούσει τις επιθέσεις αυτού που το έριξε",
  cannotBeBlockedByBlindedFoes: () => "δεν μπορεί να αποκρουστεί από τυφλωμένους εχθρούς",
  cannotBlock: () => "δεν μπορεί να αποκρούσει",
  renewedForSecondsIfMovingAsIt: (p) =>
    `ανανεώνεται για ${p.renewsWhileMoving} δευτερόλεπτα αν κινείσαι τη στιγμή που θα τελείωνε`,
  cannotBeKnockedDown: () => "δεν μπορεί να ανατραπεί",
  cannotBeKnockedDownByAFoe: () => "δεν μπορεί να ανατραπεί από εχθρό",
  endsIfItPreventsAKnockdown: () => "τελειώνει αν αποτρέψει μια ανατροπή",
  youDoNotSufferExtraDamageFrom: () => "δεν δέχεσαι επιπλέον ζημιά από κρίσιμο χτύπημα",
  cannotLandCriticalHits: () => "δεν μπορεί να πετύχει κρίσιμα χτυπήματα",
  immuneToCriticalHits: () => "άτρωτος στα κρίσιμα χτυπήματα",
  spellsHaveDoubleTheDivineFavorBonus: (p) =>
    `τα ξόρκια ${genitive(p.attribute)} έχουν διπλό το μπόνους Θείας εύνοιας`,
  attackSkillAttackSkills: (p) =>
    p.once
      ? p.attackSkillsOnly === true
        ? "ικανότητα επίθεσης"
        : BLOCKED_ATTACK[p.against]
      : p.attackSkillsOnly === true
        ? "τις ικανότητες επίθεσης"
        : BLOCKED_ATTACKS[p.against],
  whileBelowHealth: (p) => ` όσο είσαι κάτω από ${p.blockBelowHealth}% Υγεία`,
  whileUnderOr: (p) => ` όσο έχεις ${p.value}`,
  fromFoesUnderOr: (p) => ` από εχθρούς που έχουν ${p.value}`,
  whileAttacking: (p) => (p.blockWhileAttacking ? " όσο επιτίθεσαι" : ""),
  blocksTheNextChanceToBlock: (p) =>
    p.once
      ? `αποκρούει την επόμενη ${p.what}${p.attacker}${p.below}${p.under}${p.attacking}`
      : `${p.chance}% πιθανότητα απόκρουσης για ${p.what}${p.attacker}${p.below}${p.under}${p.attacking}`,
  within: (p) => within(p.radius, p.radius2),
  alliesTo: (p) => `σύμμαχοι ${nearBearer(p.around, p.bearer)}: ${p.status}`,
  whileWielding: (p) => wielding(p.weapon),
  whileHoldingAWeaponOtherThan: (p) => ` όσο κρατάς όπλο που δεν είναι ${NEEDED_WEAPON[p.not]}`,
  againstFoesThatAreNotMoving: (p) =>
    p.criticalChanceBonusVersus === undefined ? "" : " απέναντι σε ακίνητους εχθρούς",
  criticalChance: (p) => `${p.chance}% πιθανότητα κρίσιμου χτυπήματος${p.holding}${p.versus}`,
  gainEnergyPerCriticalHit: (p) =>
    `αποκτάς ${p.energyPerCritical} Ενέργεια για κάθε κρίσιμο χτύπημα`,
  wheneverYouSuccessfullyLandACriticalHit: (p) =>
    `κάθε φορά που πετυχαίνεις κρίσιμο χτύπημα, αποκτάς ${p.healthPerCritical} Υγεία`,
  refreshesEveryTimeYouLandACritical: () => "ανανεώνεται κάθε φορά που πετυχαίνεις κρίσιμο χτύπημα",
  theNextTimeYouLandACritical: (p) =>
    p.endsWhenFired
      ? "την επόμενη φορά που πετυχαίνεις κρίσιμο χτύπημα"
      : "κάθε φορά που πετυχαίνεις κρίσιμο χτύπημα",
  with: (p) =>
    p.weapon === undefined ? p.critical : `${p.critical} με ${NEEDED_WEAPON[p.weapon]}`,
  removeStatusFromYourTarget: (p) =>
    p.kind === "remove-status"
      ? `${p.when}: ${lowerFirst(p.text)} από τον στόχο σου`
      : `${p.when}: ${lowerFirst(p.text)}`,
  ifOneIsRemovedYouLoseEnergy: (p) =>
    `αν αφαιρεθεί ένα, χάνεις ${p.energyIfRemoved} Ενέργεια ή τελειώνει`,
  endsAfterIncomingAttackS: (p) =>
    `τελειώνει μετά από ${p.endsAfterAttacks} ${p.endsAfterAttacks2 === 1 ? "επίθεση" : "επιθέσεις"} που δέχεσαι`,
  endsAfterYourNextAttackSHit: (p) =>
    p.endsAfterAttackCount2 === 1
      ? "τελειώνει μετά την επόμενη επίθεσή σου, είτε χτυπήσει είτε αστοχήσει είτε αποκρουστεί"
      : `τελειώνει μετά τις επόμενες ${p.endsAfterAttackCount} επιθέσεις σου, είτε χτυπήσουν είτε αστοχήσουν είτε αποκρουστούν`,
  noEffectWhileUnderOr: (p) => `κανένα αποτέλεσμα όσο έχεις ${p.suppressedWhileUnder}`,
  yourNextAttackSCannotBeBlocked: (p) =>
    p.unblockableAttacks2 === 1
      ? "η επόμενη επίθεσή σου δεν μπορεί να αποκρουστεί"
      : `οι επόμενες ${p.unblockableAttacks} επιθέσεις σου δεν μπορούν να αποκρουστούν`,
  attacksCannotBeBlocked: (p) => `${weaponAttacks(p.weapon)} δεν μπορούν να αποκρουστούν`,
  whileYouWieldAnAWeapon: (p) =>
    `όσο κρατάς όπλο που προκαλεί ${damageNoun(p.weaponDamage)}, ${p.hit}`,
  forEachEnchantmentRemovedSCasterLoses: (p) =>
    `για κάθε μάγεμα ${genitive(p.name)} που αφαιρείται, αυτός που έριξε ${p.name2} χάνει το ${p.percentOfMax}% της μέγιστης Υγείας`,
  with2: (p) => (p.weapon === undefined ? "" : ` με ${NEEDED_WEAPON[p.weapon]}`),
  endsAfterHitS: (p) =>
    `τελειώνει μετά από ${p.count} ${p.count2 === 1 ? "χτύπημα" : "χτυπήματα"}${p.how}`,
  spellSpells: (p) => (p.one ? "ξόρκι" : `${p.count} ξόρκια`),
  yourNextCostsCostLessEnergy: (p) =>
    p.one
      ? `το επόμενο ${p.next} που ρίχνεις κοστίζει ${p.costReduction} λιγότερη Ενέργεια`
      : `τα επόμενα ${p.next} που ρίχνεις κοστίζουν ${p.costReduction} λιγότερη Ενέργεια`,
  yourNextRechargesRechargeFaster: (p) =>
    p.one
      ? `το επόμενο ${p.next} που ρίχνεις επαναφορτίζεται ${p.rechargeFaster}% γρηγορότερα`
      : `τα επόμενα ${p.next} που ρίχνεις επαναφορτίζονται ${p.rechargeFaster}% γρηγορότερα`,
  forYourNext: (p) =>
    /^\d/.test(p.next)
      ? `για τα επόμενα ${p.next} που ρίχνεις`
      : `για το επόμενο ${p.next} που ρίχνεις`,
  theirProjectilesMoveAsFast: (p) =>
    `τα βλήματά τους κινούνται ${p.projectileSpeedMultiplier}× πιο γρήγορα`,
  noOvercast: () => "καμία Υπερφόρτιση",
  spreadsToAdjacentCombatants: () => "εξαπλώνεται στους διπλανούς μαχητές",
  nextAttackSkillDamage: (p) => `επόμενη ικανότητα επίθεσης: ${p.condition}: +${p.more} ζημιά`,
  attacks: () => "επιτίθεται",
  makesAMeleeAttack: () => "κάνει επίθεση εγγύς μάχης",
  moves: () => "κινείται",
  takesDamage: (p) => `δέχεται ${p.damageTakenMultiplier} ζημιά`,
  takesDamageFromTheNextAttack: (p) =>
    `δέχεται ${damageTaken(p.attackDamageTakenMultiplier)} ζημιά από την επόμενη επίθεση`,
  damageTaken2: (p) => `−${p.damageReduction} ζημιά που δέχεσαι`,
  damageTakenPerRankOfAtMost: (p) =>
    `−${p.now} ζημιά που δέχεσαι (${p.perRank} ανά βαθμό ${genitive(p.attribute)}, έως ${p.max})`,
  damageTakenMoreEachHit: (p) =>
    `−${p.step} ζημιά που δέχεσαι, ${p.step} περισσότερη με κάθε χτύπημα`,
  theNextHitDealsLessDamage: (p) =>
    `το επόμενο χτύπημα προκαλεί ${p.nextDamageReduction} λιγότερη ζημιά`,
  damageTakenWhileCastingS: (p) =>
    `−${p.amount} ζημιά που δέχεσαι όσο ρίχνεις ${plural(typeName(p.skillType))}`,
  lessDamage: (p) => `${p.value}% λιγότερη ${damageNoun(p.type)}`,
  lessDamageFromFoesWithAHex: (p) =>
    `${p.fraction}% λιγότερη ζημιά από εχθρούς με κατάρα ${genitive(p.name)}`,
  lessDamageFromFoesSufferingFrom: (p) =>
    `${p.fraction}% λιγότερη ζημιά από εχθρούς που έχουν ${p.name}`,
  damageTakenFromFoesWithLessHealth: (p) =>
    `−${p.damageReductionFromWeakerFoe} ζημιά που δέχεσαι από εχθρούς με λιγότερη Υγεία`,
  damageTakenFromFoesWithACondition: (p) =>
    `−${p.damageReductionFromConditionedFoe} ζημιά που δέχεσαι από εχθρούς με πάθηση`,
  lessDamageFromSpells: (p) => `${p.less}% λιγότερη ζημιά από ξόρκια`,
  damageOverInASecondIsHealed: (p) =>
    `η ζημιά πάνω από ${p.cap} μέσα σε ένα δευτερόλεπτο θεραπεύεται`,
  physicalItsPhysicalDamageTheDamageIt: (p) =>
    p.from === "physical"
      ? "της φυσικής ζημιάς που δέχεται"
      : "της ζημιάς που δέχεται από επιθέσεις",
  whichTakesLessOfIt: (p) => `, ο οποίος δέχεται ${p.reduction} λιγότερη από αυτήν`,
  goesToItsCaster: (p) => `${shareOf(p.fraction, p.hits)} πηγαίνει σε αυτόν που το έριξε${p.less}`,
  theDamageYouTakeGoesToYour: (p) =>
    `${shareOf(p.redirectsDamageToMinion, "της ζημιάς που δέχεσαι")} πηγαίνει στον πλησιέστερο υπηρέτη σου`,
  damageFromASingleHitIsCapped: (p) =>
    `η ζημιά από ένα μόνο χτύπημα περιορίζεται στο ${p.maxDamageFractionPerHit}% της μέγιστης Υγείας`,
  eachHitItCapsCostsTheCaster: (p) =>
    `κάθε χτύπημα που περιορίζει κοστίζει σε αυτόν που το έριξε ${p.casterEnergyPerReduction} Ενέργεια, και τελειώνει όταν εκείνος δεν μπορεί να πληρώσει`,
  damageFromASingleAttackIsCapped: (p) =>
    `η ζημιά από μία μόνο επίθεση περιορίζεται στο ${p.attackDamageCapFraction}% της μέγιστης Υγείας`,
  lifeStolen: (p) => `−${p.lifeStealReduction} κλεμμένη ζωή`,
  yourHealthSacrificesAreLarger: (p) =>
    `οι θυσίες Υγείας σου είναι ${p.sacrificeMultiplier}% μεγαλύτερες`,
  knockdownsLastAtLeastS: (p) => `οι ανατροπές διαρκούν τουλάχιστον ${p.knockdownMinSeconds} δ`,
  itsSpiritLosesHealthEachTime: (p) => `το πνεύμα του χάνει ${p.sourceLosesHealth} Υγεία κάθε φορά`,
  reappliedAsItWouldEndWhileYou: (p) =>
    `εφαρμόζεται ξανά όταν θα τελείωνε, όσο ${p.selfOnly ? "έχεις" : "έχει"} άλλη κατάρα`,
  chantsAndShoutsLastLongerOnIt: (p) =>
    `οι ψαλμωδίες και οι κραυγές διαρκούν ${p.longer}% περισσότερο πάνω του`,
  attacksDealLessMoreDamage: (p) =>
    `οι επιθέσεις προκαλούν ${p.attackDamageDelta} ${p.attackDamageDelta2 < 0 ? "λιγότερη" : "περισσότερη"} ζημιά`,
  movesFaster: (p) => `κινείται ${p.moveSpeedMultiplier}% γρηγορότερα`,
  healthRegenerationDegeneration: (p) =>
    `${p.healthPips} ${p.healthPips2 > 0 ? "αναγέννηση" : "εκφυλισμός"} Υγείας`,
  armor: (p) => `${p.armorModifier} πανοπλία`,
  attacksFaster: (p) => `επιτίθεται ${p.value}% γρηγορότερα`,
  aOr: (p) => categoryListIndefinite(p.categories),
  listComma: () => ", ",
  whileUnderOr2: (p) => `όσο έχεις ${p.under}: ${p.gains}`,
  once: () => "μία φορά",
  times: (p) => `${p.stat} φορές`,
  endsAfterItTakesEffect: (p) => `τελειώνει αφού δράσει ${p.times}`,
  theNextHexFailsAndItsCaster: (p) =>
    `η επόμενη κατάρα αποτυγχάνει και αυτός που τη ρίχνει δέχεται ${p.damage} ζημιά`,
  theNextSpellItCastsAtFoe: (p) =>
    `το επόμενο ξόρκι που ρίχνει σε ${p.on === "foe-targeted" ? "εχθρό" : "σύμμαχο"} αποτυγχάνει: ${p.what}`,
  theNextTouchSkillsUsedAgainstYou: (p) =>
    `οι επόμενες ${p.failsFoeTouchSkills} ικανότητες αφής που χρησιμοποιούνται εναντίον σου αποτυγχάνουν`,
  foesWithinFoes: (p) => (p.area === undefined ? `εχθροί εντός ${p.radius}` : `εχθροί ${p.area}`),
  moreEachSecond: (p) => `, ${p.growth} περισσότερη κάθε δευτερόλεπτο`,
  eachSecondItAndTakeDamage: (p) =>
    `κάθε δευτερόλεπτο, ${p.hitsBearer ? "ο ίδιος και " : ""}${p.foes} δέχονται ${p.damage} ζημιά${kindWord(p.kind)}${p.more}`,
  second: () => "δευτερόλεπτο",
  seconds2: (p) => `${p.every} δευτερόλεπτα`,
  everySecondSeconds: (p) => `κάθε ${p.value}: ${p.what}`,
  itsSpiritLosesHealthForEachOne: (p) =>
    `το πνεύμα του χάνει ${p.amount} Υγεία για κάθε πλάσμα που πληγώνεται`,
  itsSpiritLosesHealthForEachOne2: (p) =>
    `το πνεύμα του χάνει ${p.amount} Υγεία για κάθε πλάσμα που θεραπεύεται`,
  everyAttack: () => "κάθε επίθεσης",
  theNextAttack: () => "της επόμενης επίθεσης",
  theNextAttacks: (p) => `των επόμενων ${p.times} επιθέσεων`,
  typelessAsDamage: (p) => (p.type === "typeless" ? "" : ` ως ${damageNoun(p.type)}`),
  ofTheDamageOfThatHitIt: (p) =>
    `το ${p.share}% της ζημιάς ${p.attacks} που το χτυπούν επιστρέφει στον επιτιθέμενο${p.kind}, έως ${p.max}`,
  eachAttackItLandsHasAChance: (p) =>
    `κάθε επίθεση που πετυχαίνει έχει ${p.chance}% πιθανότητα να προκαλέσει τη ζημιά στον εαυτό του αντί για τον στόχο, έως ${p.max}`,
  theNextDamageOrLifeStealHeals: (p) =>
    `η επόμενη ζημιά ή κλοπή ζωής θεραπεύει αντί γι' αυτό την ίδια ποσότητα, έως ${p.reversesNextDamage}`,
  theNextDamageIsNegatedAndIts: (p) =>
    `η επόμενη ζημιά ακυρώνεται και την ίδια ποσότητα τη δέχεται η πηγή της, έως ${p.cap}`,
  meleeAttacksNeitherHitNorFailTo: (p) =>
    `οι επιθέσεις εγγύς μάχης ούτε χτυπούν ούτε αστοχούν, αλλά προκαλούν ${p.damage} ζημιά η καθεμία`,
  allDamageHealsForThatMuchInstead: (p) =>
    `κάθε ζημιά θεραπεύει αντί γι' αυτό την ίδια ποσότητα, έως ${p.cap} ανά χτύπημα`,
  theNextDamageOrLifeStealThat: (p) =>
    `η επόμενη ζημιά ή κλοπή ζωής που θα ${p.selfOnly ? "σε" : "τον"} σκότωνε ακυρώνεται`,
  whenOneAllySIsSpentIt: () => "όταν εξαντληθεί σε έναν σύμμαχο, τελειώνει σε όλους τους άλλους",
  gainMoreStrikeStrikesOfAdrenalinePer: (p) =>
    `αποκτάς ${p.extraStrikesPerHit} ${p.extraStrikesPerHit2 === 1 ? "επιπλέον χτύπημα" : "επιπλέον χτυπήματα"} Αδρεναλίνης για κάθε χτύπημα`,
  skillsRechargeFaster: (p) =>
    `οι ικανότητες επαναφορτίζονται ${p.skillRechargeFaster}% γρηγορότερα`,
  skillsCostMoreLessEnergy: (p) =>
    `οι ικανότητες κοστίζουν ${p.change}% ${p.change2 > 0 ? "περισσότερη" : "λιγότερη"} Ενέργεια`,
  spellsAndBindingRitualsRechargeFaster: (p) =>
    `τα ξόρκια και οι τελετές δέσμευσης επαναφορτίζονται ${p.faster}% γρηγορότερα`,
  spellsRechargeFaster: (p) => `τα ξόρκια επαναφορτίζονται ${p.spellRechargeFaster}% γρηγορότερα`,
  bindingRitualsRechargeFaster: (p) =>
    `οι τελετές δέσμευσης επαναφορτίζονται ${p.faster}% γρηγορότερα`,
  enchantmentsRechargeFaster: (p) =>
    `τα μαγέματα ${genitive(p.name)} επαναφορτίζονται ${p.faster}% γρηγορότερα`,
  hexTheTargetSYour: (p) => (p.category === "hex" ? "στον στόχο:" : "για σένα:"),
  skillsHaveArmorPenetration: (p) =>
    `οι ικανότητες ${genitive(p.name)} έχουν ${p.pierce}% διάτρηση πανοπλίας`,
  yourTheBearerSSkillsCannotBe: (p) =>
    `οι ικανότητες ${p.selfOnly ? "σου" : "του φορέα"} δεν μπορούν να διακοπούν`,
  theNextTimeYouWouldBeInterrupted: () => "την επόμενη φορά που θα διακοπτόσουν, δεν διακόπτεσαι",
  youCannotBeInterruptedEachTimeYou: (p) =>
    `δεν μπορείς να διακοπείς· κάθε φορά που θα διακοπτόσουν, χάνεις ${p.amount} Ενέργεια ή αυτό τελειώνει`,
  youCannotBeInterruptedEachTimeYou2: (p) =>
    `δεν μπορείς να διακοπείς· κάθε φορά που θα διακοπτόσουν, χάνεις 1 μάγεμα ${genitive(p.profession)} ή αυτό τελειώνει`,
  conditionsOnExpireFaster: (p) =>
    `οι παθήσεις ${uponBearer(p.bearer)} λήγουν ${p.faster} γρηγορότερα`,
  hexesOnExpireFaster: (p) => `οι κατάρες ${uponBearer(p.bearer)} λήγουν ${p.faster}% γρηγορότερα`,
  theNextHexOnLastsLonger: (p) =>
    `η επόμενη κατάρα ${genitive(p.of)} ${uponBearer(p.bearer)} διαρκεί ${p.longer} περισσότερο`,
  hexesCastOnTakeAsLongTo: (p) =>
    `οι κατάρες που ρίχνονται ${onBearer(p.bearer)} χρειάζονται ${p.times}× χρόνο ρίψης`,
  otherAlliesSpellsOnTakeAsLong: (p) =>
    `τα ξόρκια άλλων συμμάχων ${onBearer(p.bearer)} χρειάζονται ${p.times}× χρόνο ρίψης`,
  yourSpellsOnTakeAsLongTo: (p) =>
    `τα ξόρκια σου ${onBearer(p.bearer)} χρειάζονται ${p.times}× χρόνο ρίψης`,
  enchantmentsCastOnCostLessEnergyMinimum: (p) =>
    `τα μαγέματα που ρίχνονται ${onBearer(p.bearer)} κοστίζουν ${p.less} λιγότερη Ενέργεια, τουλάχιστον 1`,
  hitsWithAnAttack: () => "χτυπά με επίθεση",
  failsToHit: () => "αστοχεί",
  hitsWithAnAttackSkill: () => "χτυπά με ικανότητα επίθεσης",
  skillEffectEndsIfYouUseA: (p) =>
    p.selfOnly || p.category === "skill-effect"
      ? "τελειώνει αν χρησιμοποιήσεις ικανότητα"
      : "τελειώνει αν ο φορέας χρησιμοποιήσει ικανότητα",
  endsIfYouUseAnAdrenalSkill: () => "τελειώνει αν χρησιμοποιήσεις ικανότητα αδρεναλίνης",
  endsIfYouUseANonAdrenal: () => "τελειώνει αν χρησιμοποιήσεις ικανότητα που δεν είναι αδρεναλίνης",
  endsIfYouUseANonSkill: (p) =>
    `τελειώνει αν χρησιμοποιήσεις ικανότητα που δεν είναι ${spaced(p.kind)}`,
  endsIfYouUseAnAttackSkill: () => "τελειώνει αν χρησιμοποιήσεις ικανότητα επίθεσης",
  endsIfYouUseASkillOn: () => "τελειώνει αν χρησιμοποιήσεις ικανότητα πάνω του",
  endsIfYouUseASkillThat: (p) =>
    `τελειώνει αν χρησιμοποιήσεις ικανότητα που δεν είναι ${p.NEXT_SKILL_KIND}`,
  hexHexedEnchanted: (p) => (p.category === "hex" ? "καταραμένος" : "μαγεμένος"),
  becomesOr: (p) => `γίνεται ${p.gained}`,
  theBearerIsDestroyedWhenItExpires: () => "ο φορέας καταστρέφεται όταν λήξει",
  theMinionsYouItTookBecomeMasterless: (p) =>
    `οι υπηρέτες που ${p.selfOnly ? "πήρες" : "πήρε"} μένουν χωρίς αφέντη όταν τελειώσει`,
  whenTheBearerDiesRisesWhereIt: (p) =>
    p.masterless === true
      ? `όταν πεθάνει ο φορέας, ${p.stands} σηκώνεται εκεί που έπεσε, χωρίς αφέντη`
      : `όταν πεθάνει, ${p.stands} σηκώνεται στη θέση του`,
  composedKindBoundWhenOn: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.on],
  endsIfItEndsIfYou: (p) =>
    p.onFoe ? `τελειώνει αν ${p.when}` : `τελειώνει αν ${secondPerson(p.when)}`,
  all: (p) => (p.once && p.against === "all" ? blockAnswerWording(p.text) : p.text),
  whileHoldingAnItem: (p) =>
    p.onlyWhileHoldingItem && !p.holdingSaid ? `${p.stats} όσο κρατάς αντικείμενο` : p.stats,
  composedIndexText: (p) => (p.index === 0 ? p.text : capitalize(p.text)),
  listSentence: () => ". ",
  physicalAttacks: (p) =>
    p.weapon !== undefined
      ? `επιθέσεις ${WEAPON_WORD[p.weapon]}`
      : p.physicalOnly
        ? "φυσικές επιθέσεις"
        : "επιθέσεις",
  attackSkillsPhysicalAttacks: (p) => (p.attackSkillsOnly ? weaponSkills(p.weapon) : p.value),
  foesYourHitGetFor: (p) =>
    `οι εχθροί που χτυπούν οι ${p.attacks} σου αποκτούν ${p.statusName} για ${p.durationSeconds}`,
  foesYourHitTake: (p) => `οι εχθροί που χτυπούν οι ${p.attacks} σου δέχονται ${p.riderDamage}`,
  foesYourHitLose: (p) =>
    `οι εχθροί που χτυπούν οι ${p.attacks} σου χάνουν ${countedCategory(p.count, p.count2, p.category)}`,
  andSoDoFoesAdjacentToThem: (p) => `${p.pop}, και το ίδιο οι εχθροί δίπλα τους`,
  stealUpToHealth: (p) => `οι ${p.attacks} κλέβουν έως ${p.amount} Υγεία`,
  yourPetSAttacksHealYouFor: (p) =>
    `οι επιθέσεις του κατοικίδιού σου σε θεραπεύουν κατά ${p.amount}`,
  yourInterruptFoesTheyHit: (p) => `οι ${p.attacks} σου διακόπτουν τους εχθρούς που χτυπούν`,
  your: (p) => `οι ${p.attacks} σου: ${lowerFirst(p.text)}`,
  attackSkillsPhysicalAttacks2: (p) =>
    p.attackSkillsOnly
      ? weaponSkills(p.weapon)
      : p.weapon === undefined
        ? "φυσικές επιθέσεις"
        : `επιθέσεις ${WEAPON_WORD[p.weapon]}`,
  foesThatBlockYourGetFor: (p) =>
    `οι εχθροί που αποκρούουν τις ${p.attacks} σου αποκτούν ${p.statusName} για ${p.durationSeconds}`,
  foesThatBlockYour: (p) => `οι εχθροί που αποκρούουν τις ${p.attacks} σου: ${lowerFirst(p.text)}`,
  damage: (p) => damageOf(p.amount, p.type),
  physical: () => "physical",
  elemental: () => "elemental",
  armor2: () => "πανοπλία",
  listSpace: () => " ",
  listColon: () => ": ",
  fullStop: () => ".",
  againstProjectileAttacks: (p) => {
    const text = armorAgainst(p.text);
    return p.projectile ? `${text} έναντι επιθέσεων εξ αποστάσεως` : text;
  },
  thatAllyIsHealedFor: (p) => `εκείνος ο σύμμαχος θεραπεύεται κατά ${p.amount}`,
  youLoseItsCasterLoses: (p) => (p.bearerIsCaster ? "χάνεις" : "αυτός που το έριξε χάνει"),
  energy2: (p) => `${p.who} ${p.amount} Ενέργεια`,
  orSpell: (p) => `ξόρκι ${genitive(p.value)}`,
  wheneverYouCastItCastsAnA: (p) =>
    `κάθε φορά που ${p.bearerIsCaster ? "ρίχνεις" : "ρίχνει"} ${indefinite(nounFirst(p.spell))} σε σύμμαχο, ${p.value}`,
  composedKindBoundWhenEvent: (p) => p.kindBoundWhen ?? TRIGGER_WHEN[p.event],
  youOrItOr: (p) => (p.bearerIsCaster ? p.phrases : p.phrases2),
  whenItOrOrAtOnce: (p) => (p.length === 0 ? p.death : `όταν ${p.others}, ή αμέσως ${p.death}`),
  whenItOr: (p) => `όταν ${p.on}`,
  composedBearerIsCaster: (p) => (p.bearerIsCaster ? YOUR_NEXT_SKILL : NEXT_SKILL),
  theNextTime: (p) => `την επόμενη φορά που ${p.doer}`,
  composedEventWhenOf: (p) =>
    p.event === "bearer-hits"
      ? "χτυπούν"
      : p.event === "bearer-fails-to-hit"
        ? "αστοχούν"
        : p.whenOf,
  wheneverYourArrowsOr: (p) => `κάθε φορά που τα βέλη σου ${p.on}`,
  wheneverOnACreatureWithLessHealth: (p) =>
    `κάθε φορά που ${p.doer}${p.victimHasLessHealth === undefined ? "" : " σε πλάσμα με λιγότερη Υγεία"}`,
  and2: () => ", και ",
  andAnd: (p) => (p.when === undefined ? p.each : `${p.when}: ${p.each}`),
  youItAnd: (p) => `${p.when}: ${p.bearerIsCaster ? "εσύ" : "αυτός"} και ${p.answer}`,
  youAndAllPartyMembersAreHealed: (p) =>
    `${DROPPED}: εσύ και όλα τα μέλη της παρέας θεραπεύεστε κατά ${p.healed}`,
  composedWhat: (p) => `${DROPPED}: ${p.what}`,
  meleeHitsWithAMeleeAttackHits: (p) =>
    p.weapon === "melee" ? "χτυπά με επίθεση εγγύς μάχης" : `χτυπά με ${NEEDED_WEAPON[p.weapon]}`,
  meleeIsHitByAFoeS: (p) =>
    p.weapon === "melee"
      ? "χτυπιέται από επίθεση εγγύς μάχης εχθρού"
      : `χτυπιέται από επίθεση εχθρού με ${NEEDED_WEAPON[p.weapon]}`,
  with3: (p) => `${TRIGGER_WHEN[p.event]} με ${NEEDED_WEAPON[p.weapon]}`,
  youGainEnergy: (p) => `αποκτάς ${p.amount} Ενέργεια`,
  allYourSkillsAreRecharged: () => "όλες οι ικανότητές σου επαναφορτίζονται",
  yourPartyIsHealedFor: (p) => `η παρέα σου θεραπεύεται κατά ${p.amount}`,
  takeDamage: (p) => `${lowerFirst(p.upTo)} δέχονται ${damageOf(p.amount, p.type)}`,
  areHealedFor: (p) => `${lowerFirst(p.upTo)} θεραπεύονται κατά ${p.amount}`,
  composedUpToText: (p) => `${lowerFirst(p.upTo)}: ${lowerFirst(p.text)}`,
  ifTargetFoeDiesWhileHexedWith: (p) =>
    p.bearerIsFoe
      ? "αν ο εχθρικός στόχος πεθάνει όσο έχει αυτή την κατάρα"
      : "αν ένας σύμμαχος πεθάνει όσο έχει αυτό το μάγεμα",
  and3: (p) => `${p.who}, ${p.flatMap}`,
  hasASpellInterrupted: () => "διακόπτεται ενώ ρίχνει ξόρκι",
  isStruckForDamageWhileUsingA: (p) =>
    `δέχεται ${damageNoun(p.damageType)} ενώ χρησιμοποιεί ικανότητα`,
  takesDamageFromAFoe: (p) => `δέχεται ${damageNoun(p.damageType)} από εχθρό`,
  takesMoreThanDamageFromAFoe: (p) => `δέχεται περισσότερη από ${p.minDamage} ζημιά από εχθρό`,
  hasItsHealthDroppedBelowByDamage: (p) => `πέφτει κάτω από ${p.healthBelow}% Υγεία λόγω ζημιάς`,
  isMoreThanFromYou: (p) => `είναι πάνω από ${p.apartBeyond} μακριά σου`,
  hitsWithAAttack: (p) =>
    p.chainRole === "dual"
      ? "χτυπά με διπλή επίθεση"
      : `χτυπά με επίθεση ${CHAIN_WORD[p.chainRole]}`,
  isHitByAnAttackAAttack: (p) =>
    `χτυπιέται από ${p.role === undefined ? "επίθεση" : p.role === "dual" ? "διπλή επίθεση" : `επίθεση ${CHAIN_WORD[p.role]}`} αυτού που το έριξε`,
  blocksAAttack: (p) => `αποκρούει επίθεση ${blockWord(p.blocked)}`,
  losesAEnchantment: (p) => `χάνει μάγεμα ${genitive(p.name)}`,
  hex2: (p) => (p.scopeAdjective === "" ? "κατάρα" : `κατάρα ${genitive(p.scopeAdjective)}`),
  appliesAnAToAFoe: (p) => `εφαρμόζει ${indefinite(p.words)} σε εχθρό`,
  spell: (p) => (p.type === undefined ? "ξόρκι" : typeName(p.type)),
  onAllyAnAllyAFoe: (p) => ` σε ${p.targets === "ally" ? "σύμμαχο" : "εχθρό"}`,
  castsAnA: (p) => `ρίχνει ${indefinite(nounFirst(p.words))}${p.on}`,
  non: (p) => `${NOT_MARK}${typeFirstWord(p.notType).replaceAll(" ", "_")}`,
  elite: () => ELITE,
  adrenal: () => ADRENAL,
  skill: () => "ικανότητα",
  isTargetedByYour: (p) => `στοχεύεται από ${indefinite(skillPhrase(p.words))} που χρησιμοποιείς`,
  on: (p) =>
    p.targets === undefined
      ? ""
      : ` σε ${{ ally: "σύμμαχο", "other-ally": "άλλον σύμμαχο", foe: "εχθρό" }[p.targets]}`,
  usesAnA: (p) => `χρησιμοποιεί ${indefinite(skillPhrase(p.words))}${p.on}`,
  health2: (p) => `${p.amount} Υγεία`,
  energy3: (p) => `${p.amount} Ενέργεια`,
  takeDamage2: (p) => `δέχονται ${damageOf(p.amount, p.type)}`,
  loseAllAllS: (p) =>
    p.count === "all"
      ? `χάνουν ${allCategory(p.category)}`
      : `χάνουν ${p.value} ${p.count === 1 ? CATEGORY[p.category].one : CATEGORY[p.category].many}`,
  all2: (p) => `όλοι οι ${p.side}`,
  upTo: (p) => `έως ${p.maxTargets} ${p.side}`,
  withinOfThatCreature: (p) =>
    AREA_AROUND_CREATED.get(p.radius) ?? `εντός ${p.radius2} από εκείνο το πλάσμα`,
  gain: (p) => `αποκτάς ${p.answer}`,
  youGain: (p) => `${p.when}: ${p.gains ? `αποκτάς ${p.answers}` : p.answers}`,
  onIt: () => "πάνω του",
  damageOnIt: (p) => p.value + `${damageOf(p.amount, p.type)} ${p.perCount}`,
  composedWhenWhat: (p) => `${p.when}: ${p.what}`,
  itsAdjacentAllies: () => "οι διπλανοί σύμμαχοί του",
  itsAlliesWithin: (p) => `οι σύμμαχοί του ${p.area ?? `εντός ${p.radius}`}`,
  itsAdjacentAlliesItsAlliesWithin: (p) =>
    !p.bearerIsFoe ? `${lowerFirst(p.foesWithin)}${p.only}` : p.value,
  bearerBlocksMeleeMeleeProjectile: (p) =>
    p.on === "bearer-blocks-melee" ? "εγγύς μάχης" : "εξ αποστάσεως",
  whenYouBlockYouAndAlliesAre: (p) =>
    `όταν αποκρούεις, εσύ και οι σύμμαχοι ${p.area} θεραπεύεστε κατά ${p.amount}`,
  eachBlockCostsYouEnergyOrThis: (p) =>
    `κάθε απόκρουση σού κοστίζει ${p.amount} Ενέργεια ή αυτό τελειώνει`,
  youGainEnergyForEachSuccessfulAttack: (p) =>
    `αποκτάς ${p.amount} Ενέργεια για κάθε επίθεση ${blockWord(p.kind)} που αποκρούεις`,
  wheneverYouBlockAAttackThisWay: (p) =>
    `κάθε φορά που αποκρούεις έτσι επίθεση ${blockWord(p.kind)}, ο επιτιθέμενος δέχεται ${damageOf(p.amount, p.type)}`,
  withinOfYouFoes: (p) => `εχθροί ${AREA_TEXT.get(p.radius) ?? `εντός ${p.radius2} από σένα`}`,
  ifYouBlockAAttackSufferFrom: (p) =>
    `αν αποκρούσεις επίθεση ${blockWord(p.kind)}, ${p.foes} παθαίνουν ${p.statusName} για ${p.resolveMagnitudeAtRanks} δευτερόλεπτα`,
  ifYouBlockAAttack: (p) =>
    `αν αποκρούσεις επίθεση ${blockWord(p.kind)}, ${p.foes}: ${lowerFirst(p.text)}`,
  stealsHealthFromThatFoe: (p) => `κλέβει ${p.amount} Υγεία από εκείνον τον εχθρό`,
  loses: (p) => `χάνει ${countedCategory(p.count, p.count2, p.category)}`,
  itTakesDamage: (p) => `δέχεται ${damageOf(p.amount, p.type)}`,
  takeDamage3: (p) => `${p.splashed} δέχονται ${damageOf(p.amount, p.type)}`,
  thatAttackIsInterruptedAndAnd: (p) => `${p.when}, εκείνη η επίθεση διακόπτεται και ${p.hurt}`,
  itIsInterruptedAndYouLoseEnergy: (p) =>
    `${p.when}, διακόπτεται και χάνεις ${p.amount} Ενέργεια ή αυτό τελειώνει`,
  ofThatSkillSBaseEnergyCost: (p) =>
    `${p.share} του βασικού κόστους Ενέργειας εκείνης της ικανότητας`,
  energy4: (p) => `${p.amount} Ενέργεια`,
  youAreHealedAreHealedIsHealed: (p) => (p.bearerIsCaster ? "θεραπεύεσαι" : "θεραπεύεται"),
  forOfThatSkillSEnergyCost: (p) =>
    `${p.healed} κατά το ${p.share} του κόστους Ενέργειας εκείνης της ικανότητας`,
  forWord: (p) => `${p.healed} κατά ${p.amount}`,
  plus: () => " συν ",
  youGainGainsPlus: (p) => `${p.bearerIsCaster ? "αποκτάς" : "αποκτά"} ${p.gains}`,
  theNearestOf: (p) => `ο πλησιέστερος από ${p.splashed}`,
  upTo2: (p) => `έως ${p.maxTargets} ${p.splashed}`,
  itAndLoseEnergy: (p) => `ο ίδιος και ${p.others} χάνουν ${p.amount} Ενέργεια`,
  bearerFoesFoesOtherFoes: (p) => (p.to === "bearer-foes" ? "εχθροί" : "άλλοι εχθροί"),
  inTheAreaSufferItToo: (p) => `το παθαίνουν επίσης ${p.who} στην περιοχή`,
  ifASpellItThatSkill: (p) => (p.spellsOnly ? "αν είναι ξόρκι, αυτό" : "εκείνη η ικανότητα"),
  takesThisSkillSSlotForSeconds: (p) =>
    `${p.which} παίρνει τη θέση αυτής της ικανότητας για ${p.seconds} δευτερόλεπτα`,
  youEnterTheSameStance: () => "μπαίνεις στην ίδια στάση",
  youLoseEnergyOrThisEnds: (p) => `χάνεις ${p.amount} Ενέργεια ή αυτό τελειώνει`,
  thatAttackIsInterrupted: (p) => `${p.when}, εκείνη η επίθεση διακόπτεται`,
  takes: (p) => `δέχεται ${p.dealt} ${p.when}`,
  bearerFatalDamageNegatedAnd: (p) =>
    p.on === "bearer-fatal-damage-negated" ? "και" : `${p.when},`,
  theFoeWhoDealtItTakesDamage: (p) =>
    `${p.then} ο εχθρός που την προκάλεσε δέχεται ${damageOf(p.amount, p.type)}`,
  thatAttackerIsHealedFor: (p) => `${p.when}, εκείνος ο επιτιθέμενος θεραπεύεται κατά ${p.amount}`,
  bearerGainsEnchantmentEnchantmentHexOrEnchantment: (p) =>
    p.on === "bearer-gains-enchantment" ? "μάγεμα" : "κατάρα ή μάγεμα",
  theCasterOfThatTakesDamage: (p) =>
    `${p.when}, αυτός που έριξε εκείνο το ${p.gained} δέχεται ${damageOf(p.amount, p.type)}`,
  theHealerTakesDamage: (p) => `${p.when}, ο θεραπευτής δέχεται ${damageOf(p.amount, p.type)}`,
  ofThatTarget: (p) => `${lowerFirst(p.upTo)} εκείνου του στόχου ${p.what}${p.paid}`,
  healsItsCasterFor: (p) => `θεραπεύει αυτόν που το έριξε κατά ${p.amount} ${p.when}`,
  itsCasterGainsEnergy: (p) => `αυτός που το έριξε αποκτά ${p.amount} Ενέργεια ${p.when}`,
  theNextSkillYouUseItUses: (p) =>
    `η επόμενη ικανότητα που ${p.bearerIsCaster ? "χρησιμοποιείς" : "χρησιμοποιεί"} χρειάζεται ${p.seconds} δευτερόλεπτα περισσότερα για επαναφόρτιση`,
  itsCasterStealsHealth: (p) => `αυτός που το έριξε κλέβει ${p.amount} Υγεία ${p.when}`,
  theNearestOfTakes: (p) => `ο πλησιέστερος από ${p.allies} δέχεται`,
  take: (p) => `${p.allies} δέχονται`,
  upToTake: (p) => `έως ${p.maxTargets} ${p.allies} δέχονται`,
  composedAlliesText: (p) => `${p.allies}: ${lowerFirst(p.text)}`,
  onAFoe: (p) => `${p.when} σε εχθρό`,
  adjacentToYou: () => "δίπλα σου",
  withinAroundYou: (p) => `${p.area ?? `εντός ${p.radius}`} γύρω σου`,
  otherAdjacentToYouWithinAroundYou: (p) =>
    p.includesCentre === true
      ? `${SPLASH_SIDE[p.hits]} ${p.value}`
      : `${OTHER_SIDE[p.hits]} ${p.value}`,
  takeDamage4: (p) => `${p.yours}, ${p.reached} δέχονται ${damageOf(p.amount, p.type)}`,
  composedYoursReachedText: (p) => `${p.yours}, ${p.reached}: ${lowerFirst(p.text)}`,
  composedBearerIsCasterSaid: (p) =>
    p.bearerIsCaster ? yourCondition(p.said) : ifItWording(p.said),
  composedWhenConditionText: (p) => `${p.when}, ${p.condition}: ${lowerFirst(p.text)}`,
  bearer: (p) => lowerFirst(p.target === "bearer" ? p.bearer : p.text),
  nextAttackSkill: (p) => `επόμενη ικανότητα επίθεσης: ${p.statusName} ${p.durationSeconds}`,
  nextAttackSkill2: (p) => `επόμενη ικανότητα επίθεσης: ${p.text}`,
  skillTargetAroundItsTarget: (p) => (p.at === "skill-target" ? " (γύρω από τον στόχο της)" : ""),
  withYourNext: (p) => `με ${yourNextObject(p.next)}${p.around}: ${lowerFirst(p.text)}`,
  costsCostEnergy: (p) => `${p.one ? "κοστίζει" : "κοστίζουν"} ${p.energyBase} Ενέργεια`,
  costsCostLessEnergy: (p) =>
    `${p.one ? "κοστίζει" : "κοστίζουν"} ${p.energyPercentOff} λιγότερη Ενέργεια`,
  costsCostLessEnergyMinimum: (p) =>
    `${p.one ? "κοστίζει" : "κοστίζουν"} ${p.energyDiscount} λιγότερη Ενέργεια (τουλάχιστον ${p.energyFloor})`,
  costsCostMoreEnergy: (p) =>
    `${p.one ? "κοστίζει" : "κοστίζουν"} ${p.energySurcharge} περισσότερη Ενέργεια`,
  castsCastInstantly: (p) => (p.one ? "ρίχνεται αμέσως" : "ρίχνονται αμέσως"),
  castsCastFaster: (p) =>
    `${p.one ? "ρίχνεται" : "ρίχνονται"} ${p.activationMultiplier} γρηγορότερα`,
  takesTakeAsLongToCast: (p) =>
    `${p.one ? "χρειάζεται" : "χρειάζονται"} ${p.activationMultiplier}× χρόνο ρίψης`,
  castsCastFaster2: (p) =>
    `${p.one ? "ρίχνεται" : "ρίχνονται"} ${p.activationSecondsLess} γρηγορότερα`,
  rechargesRechargeFaster: (p) =>
    `${p.one ? "επαναφορτίζεται" : "επαναφορτίζονται"} ${p.rechargeFaster} γρηγορότερα`,
  rechargesRechargeSlower: (p) =>
    `${p.one ? "επαναφορτίζεται" : "επαναφορτίζονται"} ${p.rechargeSlower} πιο αργά`,
  lastsLastLongerShorter: (p) =>
    `${p.one ? "διαρκεί" : "διαρκούν"} ${p.durationMultiplier} ${p.durationMultiplier2 > 1 ? "περισσότερο" : "λιγότερο"}`,
  healsHealLessMoreNotTheDivine: (p) =>
    `${p.one ? "θεραπεύει" : "θεραπεύουν"} ${p.value} ${p.healMultiplier < 1 ? "λιγότερο" : "περισσότερο"}${p.sparesDivineFavor ? ", χωρίς το μπόνους Θείας εύνοιας" : ""}`,
  isAreNotEasilyInterrupted: (p) => (p.one ? "δεν διακόπτεται εύκολα" : "δεν διακόπτονται εύκολα"),
  overcastYouBy: (p) => `σου προκαλούν ${p.overcastPerUse} Υπερφόρτιση`,
  andAttack: (p) =>
    p.chainRoles
      .split(" και ")
      .map((role) => CHAIN_ATTACK[role] ?? role)
      .join(" και "),
  attackSkillSkill: (p) =>
    p.weapon !== undefined
      ? weaponSkills(p.weapon).replace(/^ικανότητες/, "ικανότητα")
      : p.type === undefined
        ? "ικανότητα"
        : typeName(p.type),
  hexHexesS: (p) => (p.one ? p.kind : plural(p.kind)),
  thatTargetsAFoeThatTargetA: (p) => (p.one ? "που στοχεύει εχθρό" : "που στοχεύουν εχθρό"),
  thatTargetsYouThatTargetYou: (p) => (p.one ? "που στοχεύει εσένα" : "που στοχεύουν εσένα"),
  halfRanged: () => "μισής εμβέλειας",
  notFlashEnchantments: (p) => (p.notFlash ? " (εκτός από τα μαγέματα αστραπής)" : ""),
  whileHoldingAnItem2: (p) => (p.whileHoldingItem ? "όσο κρατάς αντικείμενο, " : ""),
  nextNext: (p) => {
    const target = p.whose.includes("στόχο");
    return p.one
      ? `${target ? "στον στόχο, επόμενη" : "επόμενη"} χρήση:`
      : `${target ? "στον στόχο, επόμενες" : "επόμενες"} ${p.uses} χρήσεις:`;
  },
  cannotBeInterrupted: () => "δεν μπορεί να διακοπεί",
  cannotBeBlocked: () => "δεν μπορεί να αποκρουστεί",
  costsLessEnergy: (p) => `κοστίζει ${p.energyDiscount} λιγότερη Ενέργεια`,
  castsInstantly: () => "ρίχνεται αμέσως",
  rechargesInstantly: () => "επαναφορτίζεται αμέσως",
  s2: (p) => `${p.value} δ`,
  takesSLongerToRecharge: (p) =>
    `χρειάζεται ${p.extraRechargeSeconds} περισσότερο για επαναφόρτιση`,
  yourNextAnd: (p) => `${theNextSubject(p.NEXT_SKILL_KIND)} που χρησιμοποιείς ${p.does}`,
  youLoseAllEnergyAsItIs: () => "χάνεις όλη την Ενέργεια τη στιγμή της ρίψης",
  youGainOfItsEnergyCost: (p) => `αποκτάς ${p.energyGainOfCost} του κόστους Ενέργειάς της`,
  itRechargesFaster: (p) => `επαναφορτίζεται ${p.fraction}% γρηγορότερα`,
  rechargesInstantly2: (p) => `${p.name}: επαναφορτίζεται αμέσως`,
  forYourNextSkill: () => "για την επόμενη ικανότητα που χρησιμοποιείς",
  ifItIsAAnd: (p) => `αν είναι ${p.kind}, ${p.does}`,
  suffer: (p) => `παθαίνουν ${p.sufferedWhat}`,
  forWord2: (p) => `${p.statusName} για ${p.durationSeconds} (${p.status})`,
  a: (p) => `${aCategory(p.category)} ${genitive(p.owners)}`,
  ifItInterruptsASkill: () => "Αν διακόψει ικανότητα",
  ifThatActionWasASpell: () => "Αν εκείνη η ενέργεια ήταν ξόρκι",
  ifThatActionWasAnAttack: () => "Αν εκείνη η ενέργεια ήταν επίθεση",
  ifItKillsTheTarget: () => "Αν σκοτώσει τον στόχο",
  ifItResurrects: () => "Αν αναστήσει",
  ifASpiritDiedInThisWay: () => "Αν ένα πνεύμα πέθανε με αυτόν τον τρόπο",
  ifWasRemoved: (p) => `Αν αφαιρέθηκε ${aCategory(p.category)}`,
  ifItRemoves: (p) => `Αν αφαιρέσει ${aCategory(p.category)}`,
  ifTargetIsBelowHealth: (p) => `Αν ο στόχος είναι κάτω από ${p.fraction}% Υγεία`,
  ifTargetIsAboveHealth: (p) => `Αν ο στόχος είναι πάνω από ${p.fraction}% Υγεία`,
  ifYouHaveLessThanHealth: (p) => `Αν έχεις λιγότερο από ${p.fraction}% Υγεία`,
  ifYouHaveLessHealthThanYour: () => "Αν έχεις λιγότερη Υγεία από το κατοικίδιό σου",
  ifYourPetHasLessHealthThan: () => "Αν το κατοικίδιό σου έχει λιγότερη Υγεία από σένα",
  ifItFollowsOffHandAnOff: (p) =>
    p.role === "dual" ? "Αν ακολουθεί διπλή επίθεση" : `Αν ακολουθεί επίθεση ${CHAIN_WORD[p.role]}`,
  ifTargetHas: (p) => `Αν ο στόχος έχει ${p.filteredCategory}`,
  ifTargetHasOr: (p) => `Αν ο στόχος έχει ${p.categories}`,
  ifYouHave: (p) => `Αν έχεις ${aCategory(p.category)}`,
  ifYouHaveA: (p) => `Αν έχεις ${aCategory(p.category)} ${genitive(p.name)}`,
  other: (p) => (p.excluding === undefined ? "" : "άλλο "),
  ifYouHaveNo: (p) => `Αν δεν έχεις ${noneOf(p.category, p.other !== "")}`,
  ifYouHaveNo2: (p) => `Αν δεν έχεις ${noneOf(p.category, p.other !== "", p.name)}`,
  ifTargetIsCastingASpellOr: (p) =>
    p.orChant === true ? "Αν ο στόχος ρίχνει ξόρκι ή ψαλμωδία" : "Αν ο στόχος ρίχνει ξόρκι",
  ifTargetIsUsingASkill: () => "Αν ο στόχος χρησιμοποιεί ικανότητα",
  ifTargetHasNoOtherHex: (p) => `Αν ο στόχος δεν έχει άλλες κατάρες ${genitive(p.name)}`,
  ifTargetIsNotAdjacentToAny: () => "Αν ο στόχος δεν είναι δίπλα σε κανέναν σύμμαχο",
  ifTargetIsNotNearAnyAllies: () => "Αν ο στόχος δεν είναι κοντά σε κανέναν σύμμαχο",
  ifTargetHasNoAlliesWithin: (p) => `Αν ο στόχος δεν έχει συμμάχους εντός ${p.radius}`,
  ifTargetIsNearAnyOfYour: () => "Αν ο στόχος είναι κοντά σε κάποιον από τους συμμάχους σου",
  ifAnyOfYourAlliesIsWithin: (p) =>
    `Αν κάποιος από τους συμμάχους σου είναι εντός ${p.radius} από τον στόχο`,
  ifTargetIsWithinEarshot: () => "Αν ο στόχος είναι εντός ακοής",
  ifTargetIsWithinOfYou: (p) => `Αν ο στόχος είναι εντός ${p.radius} από σένα`,
  ifTargetIsNotMoving: () => "Αν ο στόχος δεν κινείται",
  ifTargetIsKnockedDown: () => "Αν ο στόχος έχει ανατραπεί",
  ifTargetIsMoving: () => "Αν ο στόχος κινείται",
  ifTargetIsAFoe: () => "Αν ο στόχος είναι εχθρός",
  ifTargetIsMovingFasterThanNormal: () => "Αν ο στόχος κινείται γρηγορότερα από το κανονικό",
  ifAnyFoeIsKnockedDownIf: (p) =>
    p.knockedDown === true
      ? `Αν κάποιος εχθρός ${p.where} έχει ανατραπεί`
      : `Αν κάποιος εχθρός είναι ${p.where}`,
  ifYouHitOrMoreFoes: (p) => `Αν χτυπήσεις ${p.atLeast} ή περισσότερους εχθρούς`,
  ifNumberOrMore: (p) => atLeastText(p.countAll, p.atLeast),
  ifAreNoMoreThan: (p) => atMostText(p.countAll, p.countAll2),
  ifTargetHas2: (p) => `Αν ο στόχος έχει ${p.statusName}`,
  ifTargetDoesNotHave: (p) => `Αν ο στόχος δεν έχει ${p.statusName}`,
  ifYouHaveMoreEnergyThanTarget: () => "Αν έχεις περισσότερη Ενέργεια από τον στόχο",
  ifYouHaveLessThanEnergy: (p) => `Αν έχεις λιγότερη από ${p.amount} Ενέργεια`,
  ifYouAreOvercast: () => "Αν έχεις Υπερφόρτιση",
  ifYouWield: (p) => `Αν κρατάς ${NEEDED_WEAPON[p.weapon]}`,
  ifYouHoldAShield: () => "Αν κρατάς ασπίδα",
  ifYouAreHoldingAnItem: () => "Αν κρατάς αντικείμενο",
  ifTargetHasLessHealthThanYou: () => "Αν ο στόχος έχει λιγότερη Υγεία από σένα",
  ifTargetHasMoreHealthThanYou: () => "Αν ο στόχος έχει περισσότερη Υγεία από σένα",
  ifTargetIsAttacking: () => "Αν ο στόχος επιτίθεται",
  ifTargetIsNotAttacking: () => "Αν ο στόχος δεν επιτίθεται",
  ifTargetIsCastingASpellOr2: () => "Αν ο στόχος ρίχνει ξόρκι ή επιτίθεται",
  ifTargetIsASummonedCreature: () => "Αν ο στόχος είναι ένα αποκαλεσμένο πλάσμα",
  ifNoSpiritIsWithinOfYou: (p) => `Αν κανένα πνεύμα δεν είναι ${withinYou(p.radius, p.radius2)}`,
  ifASpiritIsWithinOfYou: (p) => `Αν κάποιο πνεύμα είναι ${withinYou(p.radius, p.radius2)}`,
  ifYouControlOrFewerS: (p) => `Αν ελέγχεις ${p.count} ή ${pluralCreature(p.creature)}`,
  ifASpiritOrACorpseIs: (p) => `Αν κάποιο πνεύμα ή πτώμα είναι ${withinYou(p.radius, p.radius2)}`,
  ifAnAllyIsDeadWithin: (p) => `Αν κάποιος σύμμαχος είναι νεκρός ${within(p.radius, p.radius2)}`,
  ifTargetIsNearACorpseOr: () => "Αν ο στόχος είναι κοντά σε πτώμα ή το κατοικίδιό του είναι νεκρό",
  ifTargetIsWithinOfACorpse: (p) =>
    `Αν ο στόχος είναι εντός ${p.radius} από πτώμα ή το κατοικίδιό του είναι νεκρό`,
  composedType: (p) => (p.type === undefined ? "" : typeWord(p.type)),
  healthForEachAllyMax: (p) => `, +${p.amount} Υγεία για κάθε σύμμαχο ${p.area} (έως ${p.max})`,
  allPartyMembers: () => "Όλα τα μέλη της παρέας",
  allItsPartyMembers: () => "Όλα τα μέλη της παρέας του",
  allAlliedMinions: () => "Όλοι οι συμμαχικοί υπηρέτες",
  yourOtherMinions: () => "Οι άλλοι υπηρέτες σου",
  within2: (p) => `${p.Who} ${p.area ?? `εντός ${p.radius}`}`,
  adjacent: (p) => `${capitalize(p.who)} δίπλα`,
  nearby: (p) => `${capitalize(p.who)} κοντά`,
  within3: (p) => (p.area === undefined ? `${p.Who} εντός ${p.radius}` : `${p.Who} ${p.area}`),
  loseThatSame: (p) => `χάνουν ${sameCategory(p.category)}`,
  loseAllAll: (p) => `χάνουν ${allCategory(p.category)}`,
  onThem: () => "πάνω τους",
  loseOneForEachOnThem: (p) =>
    `χάνουν ${indefinite(CATEGORY[p.category].one)} για κάθε ${p.countEach}`,
  lose: (p) => `χάνουν ${countedCategory(p.count, p.count2, p.category)}`,
  enchantmentAnA: (p) =>
    p.onlyBearing === undefined ? "ένα" : INDEFINITE[CATEGORY[p.onlyBearing].gender],
  with4: (p) => (p.onlyBearing === undefined ? "" : ` με ${aCategory(p.onlyBearing)}`),
  usingSkills: (p) =>
    p.onlyUsing === undefined
      ? ""
      : ` που χρησιμοποιούν ${p.onlyUsing === "attack" ? "ικανότητες επίθεσης" : plural(typeName(p.onlyUsing))}`,
  dead: (p) => (p.dead === true ? `Νεκροί ${lowerFirst(p.living)}` : p.living),
  targetAndCasterAroundYouCasterAround: (p) =>
    `${p.includesCentre === true ? `Ο στόχος και ${lowerFirst(p.reached)}` : p.reached}${p.around === "caster" ? " γύρω σου" : ""}${p.alsoAround === "caster" ? " γύρω από τον στόχο και εσένα" : ""}${p.bearing}${p.using}${p.onlyIf}`,
  upTo3: (p) => `Έως ${p.maxTargets} ${lowerFirst(p.who)}`,
  inItsRange: () => "στην εμβέλειά του",
  inTheArea: () => "στην περιοχή",
  foes: () => "εχθροί",
  allEveryoneYouAndAlliesAllies: (p) =>
    p.affects === "all" ? "όλοι" : p.includesCaster ? "εσύ και οι σύμμαχοι" : "σύμμαχοι",
  enemiesFoesAllEveryoneYouAndAllies: (p) => `${p.value} ${within(p.radius, p.radius2)}`,
  whenSprung: () => "όταν ενεργοποιηθεί",
  after: (p) => `μετά από ${seconds(p.delaySeconds)}`,
  everyFor: (p) => `κάθε ${seconds(p.everySeconds)} για ${seconds(p.count)}`,
  whenItEnds: (p) => `Όταν τελειώσει, ${p.whom}: `,
  springsByItselfAsItsTimeRuns: () => "Ενεργοποιείται μόνη της όταν τελειώσει ο χρόνος της",
  composedWhoText: (p) => `${capitalize(p.who)}: ${lowerFirst(p.text)}`,
  composedEndingText: (p) => `${p.ending}${lowerFirst(p.text)}`,
  composedConditionText: (p) => `${p.condition}: ${lowerFirst(p.text)}`,
  itsAttacksDealDamage: (p) => `Οι επιθέσεις του προκαλούν ${p.magnitude} ζημιά`,
  thisSpiritLosesHealth: (p) => `αυτό το πνεύμα χάνει ${p.magnitude} Υγεία`,
  composedCondition: (p) => `${lowerFirst(p.condition)}: `,
  itsAttacks: (p) => `Οι επιθέσεις του: ${p.when}${p.what}`,
  health3: (p) => `${p.health} Υγεία`,
  health4: (p) => `${p.health} Υγεία (${p.health2})`,
  level: (p) => `επίπεδο ${p.marked}, `,
  lastsSeconds: (p) => `, διαρκεί ${p.durationSeconds} δευτερόλεπτα`,
  composedCountNameLevelTextHealthTextLasts: (p) =>
    `${p.count} ${p.name} (${p.levelText}${p.healthText}${p.lasts})`,
  itsAttacksDealDamage2: (p) => `Οι επιθέσεις του προκαλούν ${p.value} ζημιά`,
  onlyOneAtATimeANew: () => "Μόνο ένα κάθε φορά: ένα νέο σκοτώνει το προηγούμενο",
  leavesCorpseCorpsesWhenItDies: (p) =>
    `Αφήνει ${p.corpses} ${p.current === 1 ? "πτώμα" : "πτώματα"} όταν πεθάνει`,
  whenItDiesStandsUpInIts: (p) => `Όταν πεθάνει, ${p.text} σηκώνεται στη θέση του`,
  listSemicolon: () => "; ",
  inItsRange2: (p) => AREA_TEXT.get(p.radius) ?? "στην εμβέλειά του",
  composedAffectsWhere: (p) => `${lowerAll(AURA_WHO[p.affects])} ${p.where}`,
  whenItDiesUnderHealthBeginFor: (p) =>
    `Όταν πεθάνει, ${p.who} κάτω από ${p.below} Υγεία αποκτούν ${p.statusName} για ${p.duration} δευτερόλεπτα`,
  whenItDiesDeadPartyMembersAre: (p) =>
    `Όταν πεθάνει, τα νεκρά μέλη της παρέας ${p.where} ανασταίνονται με ${p.health}% Υγεία και 0 Ενέργεια`,
  damageTakeDamageAreHealedForHealth: (p) =>
    p.effect === "damage" ? `δέχονται ${p.amount} ζημιά` : `θεραπεύονται κατά ${p.amount} Υγεία`,
  max: (p) => ` (έως ${p.max})`,
  whenItDiesPerSecondItLived: (p) =>
    `Όταν πεθάνει, ${p.who} ${p.what} για κάθε δευτερόλεπτο που έζησε${p.max}`,
  everySecondsHealsTheMostHurtNon: (p) =>
    `Κάθε ${p.everySeconds} δευτερόλεπτα: θεραπεύει κατά ${p.heal} Υγεία τον πιο πληγωμένο σύμμαχο που δεν είναι πνεύμα ${p.where}`,
  whenANonSpiritDiesInIts: () => "Όταν πεθαίνει πλάσμα που δεν είναι πνεύμα στην εμβέλειά του",
  nearby2: (p) => AREA_TEXT.get(p.radius) ?? "κοντά",
  itsConditionsSpreadToEachNonSpirit: (p) =>
    `${p.when}, οι παθήσεις του εξαπλώνονται σε κάθε πλάσμα που δεν είναι πνεύμα ${p.where} και έχει πάθηση`,
  eachOfItsTypeInItsRange: (p) =>
    `${p.when}, κάθε πλάσμα του είδους του στην εμβέλειά του κάτω από ${p.below} Υγεία δέχεται ${p.damage} ζημιά`,
  holdingAnItem: (p) => (p.onlyWhileHoldingItem ? " που κρατούν αντικείμενο" : ""),
  composedWhoWhereHoldingStatus: (p) => `${p.who} ${p.where}${p.holding}: ${p.status}`,
  perFoeHit: (p) => (p.perTarget === undefined ? "" : " για κάθε εχθρό που χτυπιέται"),
  forEachMeleeAttackSkillOnYour: (p) =>
    ` για κάθε ικανότητα επίθεσης εγγύς μάχης στην μπάρα σου (έως ${p.max})`,
  withinEarshot: (p) => (p.radius === AREA_EARSHOT ? "εντός ακοής" : p.area),
  forEverySummonedCreatureYouControlMaximum: (p) =>
    ` για κάθε αποκαλεσμένο πλάσμα που ελέγχεις ${p.where} (έως ${p.max} Ενέργεια)`,
  composedZeroAloneEachText: (p) => (p.zero ? `${p.alone} ${p.each}` : `${p.text}, +${p.each}`),
  maximum: (p) => ` (έως ${p.max})`,
  forEach: (p) => `για κάθε ${p.countEach}${p.max}`,
  pointOfEnergyGained: () => "πόντο Ενέργειας που αποκτάς",
  pointOfEnergyRestrictedByOvercast: () => "πόντο Ενέργειας που περιορίζεται από Υπερφόρτιση",
  skillDisabledInThisWay: () => "ικανότητα που απενεργοποιείται έτσι",
  orCasterOnYou: (p) =>
    `${categoryList(p.categories)} ${p.on === "caster" ? "πάνω σου" : p.onTarget}`,
  ofYourRecharging: (p) => `${rechargingNoun(p.rechargingSkillsNoun)} σου σε επαναφόρτιση`,
  pointOfEnergyCasterYouHaveThey: (p) =>
    `πόντο Ενέργειας που ${p.on === "caster" ? "έχεις" : "έχει"}`,
  orRemoved: (p) => `${categoryList(p.categories)} που αφαιρείται`,
  orLost: (p) => `${categoryList(p.categories)} ${genitive(p.name)} που χάνεται`,
  enchantmentYouAreMaintaining: () => "μάγεμα που συντηρείς",
  secondItWasInEffect: () => "δευτερόλεπτο που ήταν ενεργό",
  foeKnockedDown: () => "εχθρό που ανατράπηκε",
  youHaveEquipped: (p) => `${typeName(p.type)} στην μπάρα σου`,
  adrenalineSkillTheyHave: () => "ικανότητα αδρεναλίνης που έχει",
  foeHit: () => "εχθρό που χτυπήθηκε",
  within4: (p) => `${p.perCountNoun} ${within(p.radius, p.radius2)}`,
  attacksSkillsS: (p) =>
    p.weapon !== undefined
      ? `επιθέσεις ${WEAPON_WORD[p.weapon]}`
      : p.type === undefined
        ? "ικανότητες"
        : plural(typeName(p.type)),
  casterYourTargetS: (p) => (p.on === "caster" ? YOURS : TARGETS),
  s3: (p) => plural(countedNoun(p.perCountNoun)),
  pointOfOvercast: () => "πόντο Υπερφόρτισης",
  skillDisabled: () => "απενεργοποιημένη ικανότητα",
  rechargingSkill: () => "ικανότητα σε επαναφόρτιση",
  pointOfEnergy: () => "πόντο Ενέργειας",
  removedOr: (p) => `${categoryList(p.categories)} που αφαιρείται`,
  removedOr2: (p) => `${categoryList(p.categories)} ${genitive(p.name)} που αφαιρείται`,
  maintainedEnchantment: () => "μάγεμα που συντηρείται",
  secondHeld: () => "δευτερόλεπτο ενεργοποίησης",
  adrenalineSkill: () => "ικανότητα αδρεναλίνης",
  deadAlly: () => "νεκρό σύμμαχο",
  knockedDownFoeFoe: (p) => (p.knockedDown === true ? "εχθρό που ανατράπηκε" : "εχθρό"),
  ally: () => "σύμμαχο",
  neverAbove: (p) => `, ποτέ πάνω από ${p.upTo}`,
  forEachRemoved: (p) =>
    p.toTarget === true || p.perRemoved === undefined
      ? ""
      : ` για κάθε ${CATEGORY[p.perRemoved].one} που αφαιρείται`,
  perPointLost: (p) => (p.perEnergyLost === undefined ? "" : " για κάθε πόντο που χάνεται"),
  armorPenetration: (p) => ` (${p.armorPenetration}% διάτρηση πανοπλίας)`,
  dealsDamage2: (p) => `Προκαλεί ${damageOf(p.magnitude, p.type)}${p.perPointLost}${p.penetration}`,
  deals: () => "Προκαλεί",
  damage2: (p) => ` ζημιά${typeWord(p.type)}`,
  composedCountedConditionAmount: (p) => `${p.counted}· ${lowerFirst(p.condition)}: +${p.amount}`,
  gainHealthEqualToThisSpellS: () =>
    "Αποκτάς Υγεία ίση με το μπόνους Θείας εύνοιας αυτού του ξορκιού",
  healsIfRelievedOf: (p) => `Θεραπεύει κατά ${p.amount} αν απαλλαγεί από ${p.name}`,
  healsForOfYourCurrentHealthMaximum: (p) =>
    `Θεραπεύει κατά το ${p.magnitude} της τρέχουσας Υγείας σου (έως ${p.max} Υγεία)`,
  youGainHealth: (p) => `Αποκτάς ${p.amount} Υγεία`,
  yourPetGainsHealth: (p) => `Το κατοικίδιό σου αποκτά ${p.amount} Υγεία`,
  ownerHealsItsOwnerForHealsFor: (p) =>
    p.recipient === "owner"
      ? `Θεραπεύει τον αφέντη του κατά ${p.amount}`
      : `Θεραπεύει κατά ${p.amount}`,
  healsForEachRemovedHealsForEach: (p) =>
    p.perRemoved !== undefined
      ? `Θεραπεύει κατά ${p.amount} για κάθε ${CATEGORY[p.perRemoved].one} που αφαιρείται`
      : p.perDestroyedSpirit === true
        ? `Θεραπεύει κατά ${p.amount} για κάθε πνεύμα που καταστρέφεται`
        : p.perEnergyLost === true
          ? p.recipient === "caster"
            ? `Θεραπεύεσαι κατά ${p.amount} για κάθε πόντο Ενέργειας που χάνεται`
            : `Θεραπεύει κατά ${p.amount} για κάθε πόντο Ενέργειας που χάνεται`
          : p.perUsedSkillEnergy === true
            ? `Θεραπεύει κατά το ${p.magnitude} του κόστους Ενέργειας του ξορκιού`
            : p.value,
  casterYouGainHeals: (p) => (p.recipient === "caster" ? "Αποκτάς" : "Θεραπεύει κατά"),
  health5: () => " Υγεία",
  casterOnTargetFoeOnThem: (p) =>
    p.recipient === "caster" ? "πάνω στον εχθρικό στόχο" : "πάνω τους",
  underHealth: (p) => `, κάτω από ${p.onlyBelowHealthFraction}% Υγεία`,
  gainOfTheSkillSBaseEnergy: (p) =>
    `Αποκτάς το ${p.magnitude} του βασικού κόστους Ενέργειας της ικανότητας`,
  targetGainsOwnerYouGainGain: (p) => (p.toTarget === true ? "Ο στόχος αποκτά" : "Αποκτάς"),
  energy5: (p) =>
    `${p.gains} ${p.magnitude} Ενέργεια${p.perPointLost}${p.perFoeHit}${p.perOwnCreature}${p.perRemoved}`,
  energy6: () => " Ενέργεια",
  gain2: () => "Αποκτάς",
  onTargetFoe: () => "πάνω στον εχθρικό στόχο",
  strikeStrikesOfAdrenalineAdrenaline: (p) =>
    p.units
      ? `${p.magnitude} ${p.current === 1 ? "χτύπημα" : "χτυπήματα"} Αδρεναλίνης`
      : `${p.magnitude} Αδρεναλίνη`,
  youGain2: () => "Αποκτάς",
  targetTargetGainsGain: (p) => (p.recipient === "target" ? "Ο στόχος αποκτά" : "Αποκτάς"),
  strikesOfAdrenaline: () => " χτυπήματα Αδρεναλίνης",
  targetRegainsAllEnergy: () => "Ο στόχος ανακτά όλη την Ενέργεια",
  casterYouLoseTargetLoses: (p) => (p.on === "caster" ? "Χάνεις" : "Ο στόχος χάνει"),
  energy7: (p) => `${p.who} ${p.magnitude} Ενέργεια`,
  stealsUpToEnergy: (p) => `Κλέβει έως ${p.magnitude} Ενέργεια`,
  stealsUpToHealth: (p) => `Κλέβει έως ${p.magnitude} Υγεία`,
  youStealHealth: (p) => `Κλέβεις ${p.magnitude} Υγεία`,
  youSacrificeOfYourMaximumHealth: (p) => `Θυσιάζεις το ${p.percentOfMax}% της μέγιστης Υγείας σου`,
  targetFoeLosesHealth: (p) => `Ο εχθρικός στόχος χάνει ${p.magnitude} Υγεία`,
  targetFoeLoses: () => "Ο εχθρικός στόχος χάνει",
  youLoseHealth: (p) => `Χάνεις ${p.magnitude} Υγεία`,
  forEachEnchantmentRemoved: (p) => `${p.lose} για κάθε μάγεμα ${genitive(p.whose)} που αφαιρείται`,
  loseAllButHealth: (p) => `Χάνεις όλη την Υγεία εκτός από ${p.magnitude}`,
  transferOfYourConditionsToFoes: (p) =>
    `Μεταφέρεις ${p.magnitude} από τις παθήσεις σου σε ${p.foesWithin}`,
  max2: (p) => (p.maxSeconds === undefined ? "" : ` (έως ${seconds(p.maxSeconds)})`),
  withTheTimeEachHasLeft: () => "με τον χρόνο που απομένει στην καθεμία",
  withMoreTime: (p) => `με ${p.extend}% περισσότερο χρόνο${p.max}`,
  foesGetTheTargetSConditionsWith: (p) =>
    `${p.foesWithin} αποκτούν τις παθήσεις του στόχου, ${p.value}`,
  loseYourHealthHealForOfIt: (p) =>
    `Χάνεις ${shareOf(p.fractionOfCurrent, "της Υγείας σου")}· θεραπεύεσαι κατά το ${p.magnitude}% αυτής`,
  whoeverOfYouAndTargetFoeHas: () =>
    "Όποιος από εσένα και τον εχθρικό στόχο έχει περισσότερη Υγεία χάνει τη μισή διαφορά· ο άλλος κερδίζει το ίδιο",
  stacksOnceForEachOnThem: (p) => `. Στοιβάζεται μία φορά για κάθε ${p.countEach}`,
  stacksOnceForEachOnThem2: (p) => p.status + p.value,
  forWord3: (p) => `Για ${p.durationSeconds}, ${p.what}`,
  forEachHexRemoved: (p) => ` για κάθε κατάρα ${genitive(p.name)} που αφαιρείται)`,
  stackingOnceForEachOnThem: (p) => `, στοιβάζεται μία φορά για κάθε ${p.countEach}`,
  appliesCasterToYouForUntilIt: (p) =>
    `Εφαρμόζει ${p.statusName}${p.on === "caster" ? " σε σένα" : ""} ` +
    (p.ends ? `για ${p.statusDuration} ` : "μέχρι να τελειώσει ") +
    `(${p.status}` +
    p.value +
    p.value2,
  composedStatusNameDurationSeconds: (p) => `${p.statusName} (${p.durationSeconds})`,
  appliesOneOfAtRandom: (p) => `Εφαρμόζει ένα τυχαίο από: ${p.choices}`,
  maintainedCasterOnYouEnergyRegenerationWhile: (p) =>
    `Συντηρείται${p.on === "caster" ? " πάνω σου" : ""}: −1 αναγέννηση Ενέργειας όσο διαρκεί. ` +
    `${capitalize(p.what)}.`,
  losesThatSame: (p) => `Χάνει ${sameCategory(p.category)}`,
  casterLoseRemoves: (p) => (p.from === "caster" ? "Χάνεις" : "Αφαιρεί"),
  oneForEachRemovedMax: (p) =>
    `${p.verb} ${indefinite(CATEGORY[p.category].one)} για κάθε ${CATEGORY[p.category2].one} που αφαιρείται (έως ${p.max})`,
  oneForEachOnTarget: (p) =>
    `${p.verb} ${indefinite(CATEGORY[p.category].one)} για κάθε ${p.countEach}`,
  lose2: (p) =>
    p.count === "all" || p.count2 === "all"
      ? `Χάνεις ${allCategory(p.category)}${ofProfession(p.whose)}`
      : `Χάνεις ${p.count} ${categoryNoun(p.count2, p.category)}${ofProfession(p.whose)}`,
  endsTheTargetSStance: () => "Τερματίζει τη στάση του στόχου",
  forEachSpiritWithinOfIt: (p) =>
    ` για κάθε πνεύμα ${AREA_AROUND_TARGET.get(p.near) ?? `εντός ${p.near2} από αυτόν`}`,
  numberUpTo: (p) => (typeof p.count === "number" && p.count > 1 ? "έως " : ""),
  and4: (p) => (p.orCategory === undefined ? "" : ` και ${categoryNoun(p.count, p.orCategory)}`),
  removes: (p) =>
    p.count === "all" || p.count2 === "all"
      ? `Αφαιρεί ${allCategory(p.category)}${ofProfession(p.whose)}${p.and}${p.perSpirit}`
      : `Αφαιρεί ${p.upTo}${p.count} ${categoryNoun(p.count2, p.category)}${ofProfession(p.whose)}${p.and}${p.perSpirit}`,
  interruptsTheTargetSSpellIfThey: () => "Διακόπτει το ξόρκι του στόχου, αν ρίχνει κάποιο",
  interruptsTheTargetSSpellOrChant: () =>
    "Διακόπτει το ξόρκι ή την ψαλμωδία του στόχου, αν ρίχνει κάποιο",
  skillInterruptsTheTargetSSkillIf: (p) =>
    p.only === "skill"
      ? "Διακόπτει την ικανότητα του στόχου, αν χρησιμοποιεί κάποια"
      : "Διακόπτει την ενέργεια του στόχου: ικανότητα ή επίθεση",
  youAreKnockedDownFor: (p) => `Ανατρέπεσαι για ${seconds(p.durationSeconds)}`,
  knocksDownFor: (p) => `Ανατρέπει για ${seconds(p.durationSeconds)}`,
  shadowStepsToTheTarget: () => "Κάνει Βήμα Σκιάς προς τον στόχο",
  youAndTheTargetShadowStepTo: () => "Εσύ και ο στόχος κάνετε Βήμα Σκιάς ο ένας στη θέση του άλλου",
  corpseTeleportsYouToThatCorpseShadow: (p) =>
    p.to === "corpse"
      ? "Σε τηλεμεταφέρει σε εκείνο το πτώμα"
      : "Κάνεις Βήμα Σκιάς σε κοντινό σημείο, μακριά από τον στόχο σου",
  health6: (p) => `${p.percent}% Υγεία`,
  upToYourCurrentHealthYourHealth: (p) =>
    p.casterLosesFractionOfCurrent === 0
      ? "έως την τρέχουσα Υγεία σου"
      : `την Υγεία σου αφού χάσεις ${share(p.casterLosesFractionOfCurrent)} αυτής`,
  perPartyMemberWithin: (p) => ` για κάθε μέλος της παρέας ${within(p.radius, p.radius2)}`,
  casterAndTeleportsTheTargetToYou: (p) =>
    p.at === "caster" ? ", και τηλεμεταφέρει τον στόχο κοντά σου" : "",
  returnsTheTargetToLifeWithAnd: (p) =>
    `Επαναφέρει στη ζωή τον στόχο με ${p.healthText} και ${p.energy}% Ενέργεια${p.per}${p.teleport}`,
  returnsEveryDeadAlliedPetToLife: (p) =>
    `Επαναφέρει στη ζωή κάθε νεκρό συμμαχικό κατοικίδιο ${p.where} με ${p.health}% Υγεία`,
  youLoseAllYourRemainingEnergy: () => "Χάνεις όλη την Ενέργεια που σου απομένει",
  youGainFor: (p) => `Αποκτάς ${p.statusName} για ${seconds(p.durationSeconds)} (${p.status})`,
  yourPetGainsFor: (p) =>
    `Το κατοικίδιό σου αποκτά ${p.statusName} για ${p.duration} (${p.status})`,
  yourPetMovesToYourTargetAnd: () => "Το κατοικίδιό σου πηγαίνει στον στόχο σου και του επιτίθεται",
  teleportsTargetToYou: () => "Τηλεμεταφέρει τον στόχο κοντά σου",
  destroysTargetAlliedSpirit: () => "Καταστρέφει το συμμαχικό πνεύμα-στόχο",
  destroysTargetMinion: () => "Καταστρέφει τον υπηρέτη-στόχο",
  nearestSpiritLosesHealthTargetAllyIs: (p) =>
    `Το πλησιέστερο πνεύμα χάνει ${p.magnitude} Υγεία· ο σύμμαχος-στόχος θεραπεύεται κατά ${p.healPerPoint} ανά πόντο`,
  nearestSpiritLosesAllEnergyYouGain: (p) =>
    `Το πλησιέστερο πνεύμα χάνει όλη την Ενέργεια· αποκτάς το ${p.magnitude}% αυτής`,
  itsOwnerGainsHealthEqualToThe: () => "Ο αφέντης του αποκτά Υγεία ίση με τη ζημιά που προκαλεί",
  destroysEveryAlliedSpiritWithin: (p) =>
    `Καταστρέφει κάθε συμμαχικό πνεύμα ${within(p.radius, p.radius2)}`,
  thisSkillRecharges: () => "Αυτή η ικανότητα επαναφορτίζεται",
  secondsFaster: () => " δευτερόλεπτα γρηγορότερα",
  thisSkillRechargesInstantly: () => "Αυτή η ικανότητα επαναφορτίζεται αμέσως",
  thisSkillRechargesFaster: (p) => `Αυτή η ικανότητα επαναφορτίζεται ${p.fraction}% γρηγορότερα`,
  usedSkillThatSkillRechargesInstantlyThis: (p) =>
    p.of === "used-skill"
      ? "Εκείνη η ικανότητα επαναφορτίζεται αμέσως"
      : "Αυτή η ικανότητα επαναφορτίζεται αμέσως",
  loseAllAdrenaline: () => "Χάνεις όλη την Αδρεναλίνη",
  rechargesAllYourOtherSkills: () => "Επαναφορτίζει όλες τις άλλες ικανότητές σου",
  rechargesAllYourStances: () => "Επαναφορτίζει όλες τις στάσεις σου",
  rechargesAllYourOtherSkills2: (p) =>
    `Επαναφορτίζει όλες τις άλλες ${OTHER_SKILLS[p.which] ?? p.which} σου`,
  rechargesAllYour: (p) => {
    const noun = rechargingNoun(p.rechargedKind);
    return `Επαναφορτίζει ${allOf(noun)} ${noun} σου`;
  },
  allOfYourSpiritsDie: () => "Όλα τα πνεύματά σου πεθαίνουν",
  summonsPlusOnePerCorpseExploited: (p) =>
    `Αποκαλεί ${p.text}` +
    (p.perExploitedCorpse === true ? ", συν ένα για κάθε πτώμα που αξιοποιείται" : ""),
  setsATrap: () => "Στήνει παγίδα",
  pulseTargetCreatesASymbolMarksThe: (p) =>
    p.kind === "pulse"
      ? p.anchor === "target"
        ? "Δημιουργεί ένα σύμβολο"
        : "Σημαδεύει το έδαφος"
      : p.anchor === "corpse"
        ? "Δημιουργεί ένα πηγάδι"
        : "Δημιουργεί έναν φραγμό",
  forSeconds: (p) => `${p.what} ${p.where} για ${p.magnitude} δευτερόλεπτα`,
  seconds3: (p) => `${p.magnitude} δευτερόλεπτα`,
  forEachSignetYouHaveEquipped: (p) =>
    p.perOwnSignet === true ? " για κάθε σφραγίδα στην μπάρα σου" : "",
  allOfTheTargetSSkillsAre: (p) => `Όλες οι ικανότητες του στόχου απενεργοποιούνται για ${p.time}`,
  theTargetSEliteSkillIsDisabled: (p) =>
    `Η ελίτ ικανότητα του στόχου απενεργοποιείται για ${p.time}`,
  oneOfTheTargetSSpellsAt: (p) => `Ένα τυχαίο ξόρκι του στόχου απενεργοποιείται για ${p.time}`,
  allOfTheTargetSAttackSkills: (p) =>
    `Όλες οι ικανότητες επίθεσης του στόχου απενεργοποιούνται για ${p.time}`,
  theInterruptedSkillIsDisabledFor: (p) =>
    `Η ικανότητα που διακόπηκε απενεργοποιείται για ${p.time}${p.perSignet}`,
  centreInterruptedHoldingThatSkillHaveIt: (p) =>
    p.which === "centre-interrupted"
      ? `που έχουν εκείνη την ικανότητα τη βλέπουν να απενεργοποιείται για ${p.time}`
      : `Εκείνη η ικανότητα και όλες οι ικανότητες του ίδιου χαρακτηριστικού απενεργοποιούνται για ${p.time}`,
  thisSkillBecomesTheOneYouRemoved: (p) =>
    `Αυτή η ικανότητα γίνεται εκείνη που αφαίρεσες για ${p.seconds} δευτερόλεπτα`,
  thisSkillBecomesThatRandomSpellSpell: (p) =>
    `Αυτή η ικανότητα γίνεται ${p.which === "random-spell" ? "εκείνο το ξόρκι" : "εκείνη η ικανότητα"} για τον ίδιο χρόνο`,
  thisSkillBecomesItsTargetSNon: (p) =>
    `Αυτή η ικανότητα γίνεται η ελίτ ικανότητα του στόχου της που δεν είναι μορφή για ${p.magnitude} δευτερόλεπτα`,
  takeControlOfTargetEnemySpirit: () => "Παίρνεις τον έλεγχο του εχθρικού πνεύματος-στόχου",
  becomeYourMinionsWhileYouBear: (p) => `Γίνονται υπηρέτες σου όσο έχεις ${p.name}`,
  targetMinionWithAMasterBecomesMasterless: (p) =>
    `Ο υπηρέτης-στόχος με αφέντη μένει χωρίς αφέντη· ένας χωρίς αφέντη γίνεται δικός σου και θεραπεύεται κατά ${p.magnitude} Υγεία`,
  leadCountsAsALeadAttackCounts: (p) =>
    p.role === "lead" ? "Μετράει ως επίθεση πρώτου χεριού" : "Μετράει ως επίθεση δεύτερου χεριού",
  targetSuffersOvercast: (p) => `Ο στόχος παθαίνει ${p.magnitude} Υπερφόρτιση`,
  thisSkillThisSkillThatSkill: (p) =>
    p.of === "this-skill" ? "Αυτή η ικανότητα" : "Εκείνη η ικανότητα",
  forEachRemoved2: (p) =>
    p.perRemoved === undefined ? "" : ` για κάθε ${CATEGORY[p.perRemoved].one} που αφαιρείται`,
  takesSecondsLongerToRecharge: (p) =>
    `${p.which} χρειάζεται ${p.magnitude} δευτερόλεπτα περισσότερα για επαναφόρτιση${p.each}`,
  that: (p) => ` ${relative(p.onlyIf)}`,
  ifItStrikesAFoe: (p) => `Αν χτυπήσει εχθρό${singularPredicate(p.whom)}: ${lowerFirst(p.text)}`,
  from: (p) => `${p.text} από ${toAccusative(p.from)}`,
  takeDamageForEachPointOfEnergy: (p) =>
    `δέχονται ${damageOf(p.amount, p.type)}` +
    (p.perEnergyLost === undefined ? "" : " για κάθε πόντο Ενέργειας που χάνεται"),
  areInterruptedAreInterruptedIfCasting: (p) =>
    p.only === undefined ? "διακόπτονται" : "διακόπτονται αν ρίχνουν ξόρκι",
  areKnockedDownForS: (p) => `ανατρέπονται για ${p.durationSeconds} δ`,
  foesFoeCreaturesGain: (p) =>
    p.hits === "foes" || p.hits === "foe-creatures" ? p.suffered : `αποκτούν ${p.sufferedWhat}`,
  gainHealthEqualToThisSpellS2: () =>
    "αποκτούν Υγεία ίση με το μπόνους Θείας εύνοιας αυτού του ξορκιού",
  gain3: (p) =>
    /^θεραπεύει κατά /i.test(p.text)
      ? `θεραπεύονται κατά ${gainWording(p.text)}`
      : `αποκτούν ${lowerFirst(p.text).replace(/^αποκτάς /, "")}`,
  gainHealth: (p) => `αποκτούν ${p.amount} Υγεία`,
  loseHealth: (p) => `χάνουν ${p.amount} Υγεία`,
  youFromEach: (p) => `${stealsWording(p.text)} από τον καθένα`,
  transferAllTheirConditionsToYou: () => "μεταφέρεις σε σένα όλες τις παθήσεις τους",
  resurrect: (p) =>
    p.kind === "resurrect"
      ? lowerFirst(p.text).replace(/^επαναφέρει στη ζωή τον στόχο/, "επανέρχονται στη ζωή")
      : lowerFirst(p.text),
  and5: (p) => (p.length === 0 ? (p.last ?? "") : `${p.parts} και ${p.last2}`),
  perAlliedMinionsOwnMinionsMinionOne: (p) =>
    `· ${lowerFirst(p.text)} ${p.hits === "allied-minions" || p.hits === "own-minions" ? "ανά υπηρέτη" : "για τον καθένα"}`,
  per: (p) => ` για κάθε ${countedNoun(p.perCountNoun)}`,
  damage3: (p) => `${damageOf(p.amount, p.type)}${p.each}`,
  healHealsEnergy: (p) =>
    p.kind === "heal" ? `θεραπεύει κατά ${p.amount}${p.each}` : `+${p.amount} Ενέργεια${p.each}`,
  drainsEnergy: (p) => `αποστραγγίζει ${p.magnitude} Ενέργεια`,
  stealsEnergy: (p) => `κλέβει ${p.magnitude} Ενέργεια`,
  stealsHealth: (p) => `κλέβει ${p.magnitude} Υγεία`,
  resurrectsEnergy: (p) => `ανασταίνει, ${p.energy}% Ενέργεια`,
  resurrectsHealth: (p) => `ανασταίνει, ${p.health}% Υγεία`,
  resurrectsPetsHealth: (p) => `ανασταίνει τα κατοικίδια, ${p.health}% Υγεία`,
  healsOfYourHealth: (p) =>
    `θεραπεύει κατά ${p.percent}% από ${shareOf(p.fractionOfCurrent, "της Υγείας σου")}`,
  balancesHealthWithTargetFoe: () => "εξισορροπεί την Υγεία με τον εχθρικό στόχο",
  allUpTo: (p) => (p.current === p.Infinity ? ALL_CONDITIONS : `έως ${p.moving}`),
  andFoesWithinOfIt: (p) =>
    ` και σε εχθρούς ${AREA_AROUND_TARGET.get(p.copyToFoesWithin) ?? `εντός ${p.copyToFoesWithin2} από αυτόν`}`,
  withOfTheirRemainingDurations: (p) =>
    ` με το ${p.durationMultiplier}% της διάρκειας που τους απομένει`,
  movesConditionsFromFoesWithinOfIt: (p) =>
    `Μεταφέρει ${p.count === ALL_CONDITIONS ? "όλες τις" : p.count} παθήσεις${p.lasting} από τους εχθρούς ${AREA_AROUND_TARGET.get(p.foesWithin) ?? `εντός ${p.foesWithin2} από αυτόν`} στον στόχο`,
  casterMovesOfYourConditionsToThe: (p) =>
    p.from === "caster"
      ? `Μεταφέρει ${p.count === ALL_CONDITIONS ? "όλες τις" : `${p.count} από τις`} παθήσεις σου${p.lasting} στον στόχο${p.copies}`
      : `Μεταφέρει ${p.count === ALL_CONDITIONS ? "όλες τις" : `${p.count} από τις`} παθήσεις του στόχου${p.lasting} σε σένα`,
  youAreHealedForForEach: (p) => `${p.moves}· θεραπεύεσαι κατά ${p.magnitude} για την καθεμία`,
  areDisabledForSeconds: (p) => `απενεργοποιούνται για ${p.seconds} δευτερόλεπτα`,
  allOfYourSkills: (p) => `Όλες οι ικανότητές σου ${p.time}`,
  allOfYourOtherSkills: (p) => `Όλες οι άλλες ικανότητές σου ${p.time}`,
  allOfYourOtherNonAttackSkills: (p) =>
    `Όλες οι άλλες ικανότητές σου που δεν είναι επιθέσεις ${p.time}`,
  allOfYourOtherAttackSkillsYour: (p) =>
    p.exceptWeapon === undefined
      ? `Όλες οι άλλες ικανότητες επίθεσης σου ${p.time}`
      : `Οι ικανότητες επίθεσης σου που δεν είναι ${WEAPON_WORD[p.exceptWeapon]} ${p.time}`,
  allOfYourNonAttackSkills: (p) => `Όλες οι ικανότητές σου που δεν είναι επιθέσεις ${p.time}`,
  s4: (p) => plural(typeName(p.type)),
  yourAnd: (p) => `${capitalize(p.types)} σου ${p.time}`,
  allOfYourSpells: (p) => `Όλα τα ξόρκια σου ${p.time}`,
  allOfYourOther: (p) => {
    const noun = rechargingNoun(p.name);
    const gender = genderOf(noun);
    return `${ALL_SUBJECT[gender]} ${p.others ? `${OTHER_PLURAL[gender]} ` : ""}${noun} σου ${p.time}`;
  },
  exceptAnd: (p) => (p.length === 0 ? "" : ` εκτός από ${p.except}`),
  allOfYourNonSkills: (p) =>
    `Όλες οι ικανότητές σου που δεν είναι ${genitive(p.name)}${p.exceptText} ${p.time}`,
  yourWholeParty: () => "Όλη η παρέα σου",
  composedAffectsWhere2: (p) => `${AREA_WHO[p.affects]} ${p.where}`,
  radius: (p) => `ακτίνα ${p.radius}`,
  andAroundYou: (p) =>
    `${TARGET_TEXT[p.target]}, και ${lowerAll(AREA_WHO[p.affects])} ${p.where} γύρω σου`,
  range: (p) => `εμβέλεια ${p.range}`,
  upTo4: (p) => `έως ${p.maxTargets} ${p.who}`,
  withinOfIt: (p) => AREA_AROUND_TARGET.get(p.radius) ?? `εντός ${p.radius2} από αυτόν`,
  and6: (p) => `${TARGET_TEXT[p.target]}, και ${p.count} ${p.where}`,
  rangeRadius: (p) => `εμβέλεια ${p.range}, ακτίνα ${p.radius}`,
  free: () => "Δωρεάν",
  adrenaline: (p) => `${p.amount} Αδρεναλίνη`,
  composedAmount: (p) => ` (${p.amount})`,
  energy8: (p) => `${p.cost} Ενέργεια${p.base}${p.overcast}`,
  overcast: (p) => `, ${p.overcast} Υπερφόρτιση`,
  instant: () => "Άμεση",
  composedActivationBase: (p) => (p.activation === p.base ? p.base : `${p.activation} (${p.base})`),
  dealsNoDamage: () => "Δεν προκαλεί ζημιά",
  dealsOnlyDamageDamage: (p) =>
    p.weaponless
      ? `Προκαλεί μόνο ${p.bonus} ζημιά${p.damageType}`
      : `+${p.bonus} ζημιά${p.damageType}`,
  damage4: (p) => `${p.condition}: +${p.more} ζημιά`,
  damageOnThem: (p) => `+${p.amount} ζημιά ${p.perCount}`,
  cannotBeBlocked2: () => "Δεν μπορεί να αποκρουστεί",
  cannotBeBlocked3: (p) => `${p.condition}: δεν μπορεί να αποκρουστεί`,
  chanceToMissWithOrLess: (p) =>
    `${p.chance}% πιθανότητα αστοχίας με ${p.name} στο ${p.rank} ή λιγότερο`,
  resultsInACriticalHit: () => "Πετυχαίνει κρίσιμο χτύπημα",
  resultsInACriticalHit2: (p) => `${p.condition}: πετυχαίνει κρίσιμο χτύπημα`,
  hitsUpToAdjacentFoesToo: (p) => `Χτυπά επίσης έως ${p.cleaveTargets} εχθρούς δίπλα`,
  hitsEveryAdjacentFoe: (p) => `${p.condition}: χτυπά κάθε εχθρό δίπλα`,
  armorPenetration2: (p) => `${p.armorPenetration}% διάτρηση πανοπλίας`,
  ifBlocked: (p) => `Αν αποκρουστεί: ${lowerFirst(p.text)}`,
  onACriticalHit: (p) => `Με κρίσιμο χτύπημα: ${lowerFirst(p.text)}`,
  ifItFailsToHit: (p) => `Αν αστοχήσει: ${lowerFirst(p.text)}`,
  asItIsUsed: (p) => `Μόλις χρησιμοποιηθεί: ${lowerFirst(p.text)}`,
  allYourPreparationsAreRemoved: () => "Όλες οι προετοιμασίες σου αφαιρούνται",
  fliesAsFast: (p) => `Πετά ${p.multiplier}× πιο γρήγορα`,
  fliesAsFast2: (p) => `${p.condition}: πετά ${p.multiplier}× πιο γρήγορα`,
  only: (p) => `· ${lowerAll(p.condition)}, μόνο 1`,
  eachDealingLessDamage: (p) => `, καθένα με ${p.value}% λιγότερη ζημιά`,
  strikesTwice: () => "Χτυπά δύο φορές",
  strikesTimes: (p) => `Χτυπά ${p.count} φορές`,
  shootsArrowsAtOnce: (p) => `Ρίχνει ${p.count} βέλη ταυτόχρονα${p.weaker}${p.fewer}`,
  whileActivating: (p) => `Κατά την ενεργοποίηση: ${p.status}`,
  easilyInterrupted: () => "Διακόπτεται εύκολα",
  failureChanceWithOrLess: (p) =>
    `${p.chance}% πιθανότητα αποτυχίας με ${p.name} στο ${p.rank} ή λιγότερο`,
  activatesFasterSlower: (p) =>
    `${p.condition}: ενεργοποιείται ${p.value}% ${p.multiplier < 1 ? "γρηγορότερα" : "πιο αργά"}`,
  healthGainFromDivineFavorIsDoubled: () =>
    "Η Υγεία που αποκτάται από τη Θεία εύνοια διπλασιάζεται",
  projectilesEachCanBeDodged: (p) => `${p.shots} βλήματα: το καθένα μπορεί να αποφευχθεί`,
  aProjectileAtEachFoeEachCan: (p) =>
    p.spread === true
      ? "Ένα βλήμα σε κάθε εχθρό: το καθένα μπορεί να αποφευχθεί"
      : "Βλήμα: μπορεί να αποφευχθεί",
  halfTheNormalRange: () => "Η μισή από την κανονική εμβέλεια",
  orSacrificesHealthIfNoneIsNear: (p) =>
    `, ή θυσιάζει ${p.elseSacrificePercent}% Υγεία αν δεν υπάρχει κανένα κοντά`,
  targetExploitsTheCorpseNearestYourTarget: (p) =>
    (p.near === "target"
      ? "Αξιοποιεί το πτώμα που είναι πιο κοντά στον στόχο σου"
      : p.all === true
        ? `Αξιοποιεί κάθε φρέσκο πτώμα ${within(p.radius, p.radius2)}`
        : p.pick === "random"
          ? "Αξιοποιεί ένα τυχαίο πτώμα"
          : "Αξιοποιεί το πλησιέστερο πτώμα") + p.value,
  whileOnYourBarAHealthFights: (p) =>
    `Όσο είναι στην μπάρα σου, ${p.name} (${p.companionHealth} Υγεία) μάχεται στο πλευρό σου`,
  disabledForAfterUse: (p) =>
    `Απενεργοποιείται για ${seconds(p.disabledAfterUseSeconds)} μετά τη χρήση`,
  takeAllConditionsFromYourAlliesWith: () =>
    "Παίρνεις όλες τις παθήσεις των συμμάχων σου, με τον χρόνο που απομένει στην καθεμία",
  hitOrMiss: (p) => `${p.text}, είτε χτυπήσει είτε αστοχήσει`,
  eliteFlash: (p) => {
    const type = TYPE_TEXT[p.type].replace(/\.$/, "");
    const said = p.elite ? `Ελίτ ${lowerFirst(type)}` : type;
    return `${said}${p.flash ? " αστραπής" : ""}.`;
  },
  moraleBoost: (p) =>
    p.rechargesOnMoraleBoost === true ? "Ενίσχυση ηθικού" : seconds(p.rechargeSeconds),
  hexHexesS2: (p) => plural(p.kind),
} satisfies DescribeWords as DescribeWords;

const ALL_CONDITIONS = "όλες";

const ALL_SUBJECT: Record<Gender, string> = { m: "Όλοι οι", f: "Όλες οι", n: "Όλα τα" };

const OTHER_PLURAL: Record<Gender, string> = { m: "άλλοι", f: "άλλες", n: "άλλα" };

/** "όλες τις", "όλα τα", "όλους τους": before a plural object. */
function allOf(noun: string): string {
  const gender = genderOf(noun);
  return gender === "f" ? "όλες τις" : gender === "n" ? "όλα τα" : "όλους τους";
}

/** "όλες τις κατάρες", "όλα τα μαγέματα". */
function allCategory(category: Category): string {
  return `${allOf(CATEGORY[category].many)} ${CATEGORY[category].many}`;
}

/** "την ίδια κατάρα", "το ίδιο μάγεμα", "τον ίδιο γλύφο". */
function sameCategory(category: Category): string {
  const { one, gender } = CATEGORY[category];
  if (gender === "f") {
    return `την ίδια ${one}`;
  }
  return gender === "n" ? `το ίδιο ${one}` : `τον ίδιο ${one.replace(/ος$/, "ο")}`;
}

/** "την επόμενη ικανότητα", "το επόμενο ξόρκι": the next one, as an object. */
function theNextObject(noun: string): string {
  const gender = genderOf(noun);
  if (gender === "f") {
    return `την επόμενη ${noun}`;
  }
  return gender === "n"
    ? `το επόμενο ${noun}`
    : `τον επόμενο ${noun.replace(/^(\S+)ος(?=\s|$)/, "$1ο")}`;
}

const NEXT_MANY: Record<Gender, string> = {
  m: "τους επόμενους",
  f: "τις επόμενες",
  n: "τα επόμενα",
};

/** "την επόμενη σφραγίδα που χρησιμοποιείς που στοχεύει εχθρό", "τις επόμενες 3 ικανότητες που χρησιμοποιείς". */
function yourNextObject(next: string): string {
  const counted = /^(\S*\d\S*) (.*)$/.exec(next);
  const noun = counted === null ? next : (counted[2] ?? "");
  const cut = noun.indexOf(" που ");
  const [head, tail] = cut === -1 ? [noun, ""] : [noun.slice(0, cut), noun.slice(cut)];
  const said = `${head} που χρησιμοποιείς${tail}`;
  return counted === null
    ? theNextObject(said)
    : `${NEXT_MANY[genderOf(head)]} ${counted[1] ?? ""} ${said}`;
}

/** "η επόμενη ικανότητα", "το επόμενο ξόρκι": the next one, as a subject. */
function theNextSubject(noun: string): string {
  const gender = genderOf(noun);
  if (gender === "f") {
    return `η επόμενη ${noun}`;
  }
  return gender === "n" ? `το επόμενο ${noun}` : `ο επόμενος ${noun}`;
}

/** The creatures a caster controls, plural, with "fewer" agreeing. */
const FEWER_CREATURES: Readonly<Record<string, string>> = {
  minion: "λιγότερους υπηρέτες",
  spirit: "λιγότερα πνεύματα",
};

function pluralCreature(creature: string): string {
  return FEWER_CREATURES[creature] ?? `λιγότερα ${creature}`;
}

/** A plural kind of skill, its owner after it: "Κυριαρχία στα θηρία ικανότητες" -> "ικανότητες Κυριαρχίας στα θηρία". */
function rechargingNoun(text: string): string {
  const [qualifier, noun] = splitTypeSuffix(text.trim());
  if (noun !== undefined) {
    return qualifier === "" ? noun : `${noun} ${genitive(qualifier)}`;
  }
  const weapon = /^(.+) (επιθέσεις .+)$/.exec(text.trim());
  return weapon === null ? text.trim() : `${weapon[2] ?? ""} ${genitive(weapon[1] ?? "")}`;
}

/** A plural subject said as the object of "από" or "σε": "άλλοι σύμμαχοι" -> "άλλους συμμάχους". */
const ACCUSATIVE: Readonly<Record<string, string>> = {
  οι: "τους",
  Οι: "τους",
  ο: "τον",
  Ο: "τον",
  στόχος: "στόχο",
  σύμμαχοι: "συμμάχους",
  Σύμμαχοι: "συμμάχους",
  Εχθροί: "εχθρούς",
};

function toAccusative(phrase: string): string {
  return phrase
    .split(" ")
    .map((word) => ACCUSATIVE[word] ?? word.replace(/οί$/, "ούς").replace(/([^ο])οι$/, "$1ους"))
    .join(" ");
}

function armorAgainst(text: string): string {
  if (!text.endsWith(" πανοπλία")) {
    return text;
  }
  const words = text.slice(0, -" πανοπλία".length).split(" ");
  const types: string[] = [];
  while (words.length > 1 && isDamageToken(words[words.length - 1] ?? "")) {
    types.unshift(damageGenitive(words.pop() ?? ""));
  }
  return types.length === 0 ? text : `${words.join(" ")} πανοπλία έναντι ${types.join(" και ")}`;
}

function withinYou(radius: number, shown: string): string {
  return AREA_TEXT.get(radius) ?? `εντός ${shown} από σένα`;
}

/** The describe.ts `whose` is "Υπνωτιστής " or "": " Υπνωτιστή" after the noun. */
function ofProfession(whose: string): string {
  return whose === "" ? "" : ` ${genitive(whose)}`;
}

/** "σε σένα", "στον φορέα": `youTheBearer` after "σε". */
function onBearer(bearer: string): string {
  return bearer === "εσένα" ? "σε σένα" : `σ${bearer}`;
}

/** "πάνω σου", "πάνω στον φορέα". */
function uponBearer(bearer: string): string {
  return bearer === "εσένα" ? "πάνω σου" : `πάνω ${onBearer(bearer)}`;
}

/** "δίπλα σου", "κοντά στον φορέα", "εντός ακοής γύρω από τον φορέα". */
function nearBearer(around: string, bearer: string): string {
  if (around === "δίπλα" || around === "κοντά") {
    return bearer === "εσένα" ? `${around} σου` : `${around} ${onBearer(bearer)}`;
  }
  return bearer === "εσένα" ? `${around} γύρω σου` : `${around} γύρω από ${bearer}`;
}
