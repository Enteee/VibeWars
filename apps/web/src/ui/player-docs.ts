import type { LanguageCode } from "../i18n/languages.js";

/**
 * The player docs as the Help screen reads them (#1257), and their loading
 * when they are wanted (#5798). The pages and what turns them into nodes are
 * `player-docs-source.ts`, a chunk of its own.
 */

/** Every tag a page can produce. */
export type DocTag =
  | "h1"
  | "h2"
  | "h3"
  | "h4"
  | "p"
  | "ul"
  | "ol"
  | "li"
  | "table"
  | "thead"
  | "tbody"
  | "tr"
  | "th"
  | "td"
  | "strong"
  | "em"
  | "del"
  | "code"
  | "pre"
  | "blockquote"
  | "hr"
  | "br"
  | "a"
  | "img"
  | "span"
  | "div"
  | "figure"
  | "figcaption";

/** The only classes a page can produce; none comes from the Markdown. */
export type DocClass = "doc-icon" | "doc-chip" | "doc-figure" | "doc-table";

export type DocNode =
  | { readonly kind: "text"; readonly text: string }
  | {
      readonly kind: "element";
      readonly tag: DocTag;
      readonly attrs: Readonly<Record<string, string>>;
      readonly children: readonly DocNode[];
    };

/** A page of the Help screen, in `index.md`'s order. */
export interface PlayerDocPage {
  /** The file's name without `.md`. */
  readonly id: string;
  /** The page list's name for it, from `index.md`. */
  readonly title: string;
  readonly markdown: string;
}

/** One language's docs. */
export interface PlayerDocs {
  readonly pages: readonly PlayerDocPage[];
  /** `page` as the nodes the Help screen draws. */
  readonly render: (page: PlayerDocPage) => readonly DocNode[];
}

/** The docs that came, by language. */
const loaded = new Map<LanguageCode, PlayerDocs>();

/** `code`'s docs, if `loadPlayerDocs` brought them. */
export function loadedPlayerDocs(code: LanguageCode): PlayerDocs | undefined {
  return loaded.get(code);
}

/** Load `code`'s docs. One that failed is asked for anew the next time. */
export async function loadPlayerDocs(code: LanguageCode): Promise<PlayerDocs> {
  const have = loaded.get(code);
  if (have !== undefined) {
    return have;
  }
  const { playerDocsIn } = await import("./player-docs-source.js");
  const docs = await playerDocsIn(code);
  loaded.set(code, docs);
  return docs;
}
