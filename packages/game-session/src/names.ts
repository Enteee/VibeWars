import {
  MAX_CHAT_GRAPHEMES,
  MAX_TEAM_BUILD_NAME_WIRE,
  MAX_WIRE_CHAT_TEXT,
  parseWireCape,
  type WireCape,
} from "@vibewars/game-protocol";

/**
 * Display names a player asks for, made safe to show everyone (#375):
 * the lobby, the match and a P2P host all run them through here.
 */

/** Display names are clamped so one player cannot flood everyone's screen. */
const MAX_NAME_LENGTH = 16;

/**
 * Character names are longer (#2636): a built-in one is its PvX build's
 * name in full, and the longest, "Balthazar FFF Zaishen Trappers 3
 * (R/Mo)", is 39. Views ellipsise what is too wide for their box.
 */
const MAX_CHARACTER_NAME_LENGTH = 40;

/**
 * How much of the raw string is looked at, in UTF-16 units. A join body
 * can carry a megabyte of name, and the passes below cost per unit, so
 * the rest is dropped unread: 16 units per kept character leaves room for
 * any real name and its marks (#174).
 */
const MAX_RAW_NAME_UNITS = MAX_NAME_LENGTH * 16;

/**
 * Characters that draw nothing of their own or rearrange what is drawn
 * around them: every control (C0 and C1), every format character (bidi
 * overrides, zero-width joiners and spaces, the BOM, the soft hyphen),
 * the line and paragraph separators, lone surrogate halves, which draw
 * as a replacement box, and the letters and symbols that are blank by
 * design: the Hangul fillers and the braille blank. In a log they corrupt
 * the terminal; over a player's head they make a name invisible, or
 * reverse it and whatever is drawn after it (#174).
 */
const INVISIBLE_CHARACTERS = /[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}\u115f\u1160\u3164\uffa0\u2800]/gu;

/** Leading whitespace, and combining marks before any base letter: they have nothing to sit on. */
const LEADING_MARKS = /^[\s\p{M}]+/u;

/**
 * Combining marks past the second on one letter. Two covers every real
 * accent; a stack of fifteen draws far above and below the line, over
 * other players' health bars.
 */
const STACKED_MARKS = /(\p{M}{2})\p{M}+/gu;

const ZWNJ = 0x200c;
const ZWJ = 0x200d;
/** U+1F3F4 WAVING BLACK FLAG, the base of every subdivision flag. */
const BLACK_FLAG = 0x1f3f4;
const CANCEL_TAG = 0xe007f;
/** The longest tag run a real subdivision flag uses, e.g. `gbsct` is 5. */
const MAX_FLAG_TAGS = 6;
/** Joiners one grapheme may hold: the family emoji has three. */
const MAX_JOINERS_PER_GRAPHEME = 4;
/**
 * Code points one grapheme may hold. A family in four skin tones is 11;
 * a letter under a hundred skin-tone modifiers, or a run of Hangul
 * leading jamo, is also one grapheme, and draws far wider than a letter.
 */
const MAX_CODE_POINTS_PER_GRAPHEME = 12;
/**
 * Code points in the whole name. Each grapheme stays under the cap above,
 * but sixteen of them at eleven swatches each still draw a wall; this is
 * six families, or sixteen of nearly anything else.
 */
const MAX_NAME_CODE_POINTS = 48;

/** The same three code points a grapheme, for a character name. */
const MAX_CHARACTER_NAME_CODE_POINTS = MAX_CHARACTER_NAME_LENGTH * 3;

/** As `MAX_RAW_NAME_UNITS`, for a character name. */
const MAX_RAW_CHARACTER_NAME_UNITS = MAX_CHARACTER_NAME_LENGTH * 16;

/** As `MAX_RAW_NAME_UNITS`, for a Team Build's name. */
const MAX_RAW_TEAM_BUILD_NAME_UNITS = MAX_TEAM_BUILD_NAME_WIRE * 16;

/** What a proposal of a Team Build without a name is called. */
export const UNNAMED_TEAM_BUILD = "Team Build";

/** How much of a chat line is looked at, in UTF-16 units: all the wire carries. */
const MAX_RAW_CHAT_UNITS = MAX_WIRE_CHAT_TEXT;

/**
 * Code points in a whole chat line: three a grapheme on average, so a
 * line of text is never cut, and a line of families stops at about fifty.
 */
const MAX_CHAT_CODE_POINTS = MAX_CHAT_GRAPHEMES * 3;

/** One character of `INVISIBLE_CHARACTERS`, for testing a single code point. */
const INVISIBLE_CHARACTER = new RegExp(INVISIBLE_CHARACTERS.source, "u");
const WHITESPACE_OR_MARK = /[\s\p{M}]/u;

function isTag(codePoint: number): boolean {
  return codePoint >= 0xe0020 && codePoint <= CANCEL_TAG;
}

/** A tag a subdivision flag may spell with: a digit or a lowercase letter. */
function isFlagTag(codePoint: number): boolean {
  return (
    (codePoint >= 0xe0030 && codePoint <= 0xe0039) || (codePoint >= 0xe0061 && codePoint <= 0xe007a)
  );
}

/** Draws something a joiner can join: not blank, not invisible, not itself a joiner. */
function isVisible(char: string | undefined): boolean {
  return char !== undefined && !/\s/u.test(char) && !INVISIBLE_CHARACTER.test(char);
}

/**
 * The format characters real names need, from the code points of a
 * name (#192): a ZWJ or ZWNJ with something visible on both sides (emoji
 * sequences, Persian and Indic letter forms), and the tags of a complete
 * subdivision flag (England, Scotland, Wales). Indexes into `chars`.
 */
function wantedFormatCharacters(chars: readonly string[]): Set<number> {
  const keep = new Set<number>();
  // A mark with only blanks and marks before it is stripped as leading,
  // so it is nothing to join to.
  let leading = true;
  const leadingAt: boolean[] = [];
  for (const char of chars) {
    leading &&= WHITESPACE_OR_MARK.test(char) || INVISIBLE_CHARACTER.test(char);
    leadingAt.push(leading);
  }
  for (let i = 0; i < chars.length; i += 1) {
    const codePoint = chars[i]?.codePointAt(0) ?? 0;
    if (codePoint === ZWJ || codePoint === ZWNJ) {
      if (isVisible(chars[i - 1]) && leadingAt[i - 1] === false && isVisible(chars[i + 1])) {
        keep.add(i);
      }
      continue;
    }
    if (codePoint !== BLACK_FLAG) {
      continue;
    }
    let end = i + 1;
    while (end < chars.length && isTag(chars[end]?.codePointAt(0) ?? 0)) {
      end += 1;
    }
    const tags = chars.slice(i + 1, end - 1).map((char) => char.codePointAt(0) ?? 0);
    const complete =
      chars[end - 1]?.codePointAt(0) === CANCEL_TAG &&
      tags.length >= 1 &&
      tags.length <= MAX_FLAG_TAGS &&
      tags.every(isFlagTag);
    if (complete) {
      for (let tag = i + 1; tag < end; tag += 1) {
        keep.add(tag);
      }
    }
    i = end - 1;
  }
  return keep;
}

/**
 * The first `maxGraphemes` graphemes, whole ones only, up to
 * `maxCodePoints` in all. One holding more than
 * `MAX_JOINERS_PER_GRAPHEME` joiners or `MAX_CODE_POINTS_PER_GRAPHEME`
 * code points keeps only its first code point.
 */
function clampGraphemes(text: string, maxGraphemes: number, maxCodePoints: number): string {
  const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
  const kept: string[] = [];
  let codePointsKept = 0;
  for (const { segment } of segmenter.segment(text)) {
    if (kept.length === maxGraphemes) {
      break;
    }
    const codePoints = Array.from(segment);
    const joiners = codePoints.filter((char) => char.codePointAt(0) === ZWJ).length;
    // A chain of thirty faces is one grapheme, drawn over everyone's bars.
    const tooWide =
      joiners > MAX_JOINERS_PER_GRAPHEME || codePoints.length > MAX_CODE_POINTS_PER_GRAPHEME;
    const grapheme = tooWide ? (codePoints[0] ?? "") : segment;
    codePointsKept += tooWide ? 1 : codePoints.length;
    if (codePointsKept > maxCodePoints) {
      break;
    }
    kept.push(grapheme);
  }
  return kept.join("");
}

/**
 * The first `maxUnits` of `raw`, made safe to draw (brief §32: never
 * trust the client): invisible characters stripped, except the joiners
 * and flag tags real text needs, mark stacks and whitespace runs
 * collapsed, then at most `maxGraphemes` graphemes and `maxCodePoints`
 * code points kept, so an emoji, a family or a flag is never cut apart.
 * Names and chat lines both go through here.
 */
function sanitizeText(
  raw: string,
  maxUnits: number,
  maxGraphemes: number,
  maxCodePoints: number,
): string {
  // Slicing can halve a surrogate pair; the stray half is stripped below.
  const chars = Array.from(raw.slice(0, maxUnits).normalize("NFC"));
  const wanted = wantedFormatCharacters(chars);
  const cleaned = chars
    .map((char, index) => (wanted.has(index) ? char : char.replace(INVISIBLE_CHARACTERS, "")))
    .join("")
    .replace(/\s+/gu, " ")
    .replace(LEADING_MARKS, "")
    .replace(STACKED_MARKS, "$1")
    .trim();
  // The cut can leave a space at the end.
  return clampGraphemes(cleaned, maxGraphemes, maxCodePoints).trim();
}

/**
 * Sanitise a client-supplied display name, as `sanitizeText` does; an
 * empty result falls back to a server-generated name.
 */
export function sanitizeName(raw: unknown, fallback: string): string {
  if (typeof raw !== "string") {
    return fallback;
  }
  const name = sanitizeText(raw, MAX_RAW_NAME_UNITS, MAX_NAME_LENGTH, MAX_NAME_CODE_POINTS);
  return name === "" ? fallback : name;
}

/**
 * A Team Build's name (#4941), sanitised as `sanitizeName` does, then cut
 * to `MAX_TEAM_BUILD_NAME_WIRE` UTF-16 units, never inside a grapheme.
 * Units, as the wire counts them: NFC can lengthen a name, and teammates
 * refuse a longer one from the host too.
 */
export function sanitizeTeamBuildName(raw: unknown, fallback: string): string {
  if (typeof raw !== "string") {
    return fallback;
  }
  const whole = sanitizeText(raw, MAX_RAW_TEAM_BUILD_NAME_UNITS, Infinity, Infinity);
  let name = "";
  for (const { segment } of new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(
    whole,
  )) {
    if (name.length + segment.length > MAX_TEAM_BUILD_NAME_WIRE) {
      break;
    }
    name += segment;
  }
  // The cut can leave a space at the end.
  name = name.trim();
  return name === "" ? fallback : name;
}

/**
 * A build's name as a character in the Team Lobby (#1460), sanitised as
 * `sanitizeName` does, up to `MAX_CHARACTER_NAME_LENGTH` (#2636). One
 * too long is cut at its last space or slash that fits and ends in "…",
 * never mid-word.
 */
export function sanitizeCharacterName(raw: unknown, fallback: string): string {
  if (typeof raw !== "string") {
    return fallback;
  }
  const whole = sanitizeText(raw, MAX_RAW_CHARACTER_NAME_UNITS, Infinity, Infinity);
  const name = sanitizeText(
    raw,
    MAX_RAW_CHARACTER_NAME_UNITS,
    MAX_CHARACTER_NAME_LENGTH,
    MAX_CHARACTER_NAME_CODE_POINTS,
  );
  if (whole === "") {
    return fallback;
  }
  if (whole === name) {
    return name;
  }
  // One grapheme and one code point are left for the ellipsis.
  const room = sanitizeText(
    raw,
    MAX_RAW_CHARACTER_NAME_UNITS,
    MAX_CHARACTER_NAME_LENGTH - 1,
    MAX_CHARACTER_NAME_CODE_POINTS - 1,
  );
  const boundary = Math.max(room.lastIndexOf(" "), room.lastIndexOf("/"));
  const head = boundary > 0 ? room.slice(0, boundary).trim() : room;
  return `${head}…`;
}

/** A guild tag (#1406): 2 to 4 ASCII letters or digits, case kept, as GW1's. */
const GUILD_TAG = /^[A-Za-z0-9]{2,4}$/;

/**
 * A client-supplied guild tag (#1406), trimmed, if it is a valid one;
 * `null` for none and for anything else. Never a refusal: a bad tag only
 * means the player plays untagged.
 */
export function sanitizeGuildTag(raw: unknown): string | null {
  if (typeof raw !== "string") {
    return null;
  }
  const tag = raw.trim();
  return GUILD_TAG.test(tag) ? tag : null;
}

/**
 * A client-supplied guild cape (#1422) if it is a valid one; `null` for
 * none and for anything else, as a tag is. A host also drops it when the
 * tag is `null`: the cape belongs to the guild.
 */
export function sanitizeGuildCape(raw: unknown): WireCape | null {
  return parseWireCape(raw) ?? null;
}

/** A player's guild tag (#1406) and the cape that goes with it (#1422). */
export interface Guild {
  /** `null` for none. */
  readonly guildTag: string | null;
  /** The hero rank shown beside the name (#2702); 0 for none. */
  readonly heroRank: number;
  /** `null` for none, and whenever `guildTag` is. */
  readonly guildCape: WireCape | null;
}

/** A bot's guild: none. */
export const NO_GUILD: Guild = { guildTag: null, heroRank: 0, guildCape: null };

/**
 * What a join or hello brought for a guild (#1406, #1422), sanitised: no
 * tag, no cape.
 */
export function sanitizeGuild(raw: {
  readonly guildTag: unknown;
  readonly heroRank: number;
  readonly guildCape: unknown;
}): Guild {
  const guildTag = sanitizeGuildTag(raw.guildTag);
  return {
    guildTag,
    heroRank: raw.heroRank,
    guildCape: guildTag === null ? null : sanitizeGuildCape(raw.guildCape),
  };
}

/**
 * Sanitise a chat line (#479) as names are, up to `MAX_CHAT_GRAPHEMES`.
 * Empty when nothing drawable is left: the host drops that line.
 */
export function sanitizeChatText(raw: string): string {
  return sanitizeText(raw, MAX_RAW_CHAT_UNITS, MAX_CHAT_GRAPHEMES, MAX_CHAT_CODE_POINTS);
}
