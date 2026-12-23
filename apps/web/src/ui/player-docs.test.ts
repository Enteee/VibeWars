import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { Lexer, marked } from "marked";
import { describe, expect, it } from "vitest";

import {
  PLAYER_DOC_PAGES,
  PLAYER_DOC_SOURCES,
  headingAnchors,
  loadPlayerDocPages,
  playerDocPages,
  renderPlayerDoc,
  type DocTargets,
} from "./player-docs-source.js";
import { loadedPlayerDocs, loadPlayerDocs, type DocNode } from "./player-docs.js";

const TARGETS: DocTargets = {
  pages: new Set(["getting-started", "controls"]),
  images: new Map([["img/lobby.png", "/assets/lobby-abc.png"]]),
  base: "/vibewars/",
};

/** Every element in `nodes`, depth first. */
function elements(nodes: readonly DocNode[]): Extract<DocNode, { kind: "element" }>[] {
  return nodes.flatMap((node) =>
    node.kind === "element" ? [node, ...elements(node.children)] : [],
  );
}

function textOf(nodes: readonly DocNode[]): string {
  return nodes.map((node) => (node.kind === "text" ? node.text : textOf(node.children))).join("");
}

/** Every `docs/player/<code>/*.md`, by language and then by file name. */
const TRANSLATED_DOCS = new Map<string, Map<string, string>>();
for (const [path, markdown] of Object.entries(
  import.meta.glob<string>("../../../../docs/player/*/*.md", {
    query: "?raw",
    import: "default",
    eager: true,
  }),
)) {
  const [code = "", file = ""] = path.split("/").slice(-2);
  TRANSLATED_DOCS.set(
    code,
    (TRANSLATED_DOCS.get(code) ?? new Map<string, string>()).set(file, markdown),
  );
}

/** The anchors a page's headings get, as GitHub writes them. */
function anchors(markdown: string): Set<string> {
  const anchor = headingAnchors();
  return new Set(
    [...markdown.matchAll(/^#{1,6}\s+(.+?)\s*$/gm)].map(([, heading = ""]) => anchor(heading)),
  );
}

/** Each `[..](page.md#anchor)` in `sources` that no heading answers. */
function brokenAnchors(sources: ReadonlyMap<string, string>): string[] {
  return [...sources].flatMap(([file, markdown]) =>
    [...markdown.matchAll(/\]\(([a-z0-9-]+\.md)#([^)]+)\)/g)]
      .filter(([, page = "", anchor = ""]) => !anchors(sources.get(page) ?? "").has(anchor))
      .map(([, page = "", anchor = ""]) => `${file} -> ${page}#${anchor}`),
  );
}

describe("docs/player in other languages (#2665)", () => {
  it("every language folder has exactly the English file set", () => {
    const english = [...PLAYER_DOC_SOURCES.keys()].sort();
    for (const [code, sources] of TRANSLATED_DOCS) {
      expect([...sources.keys()].sort(), code).toEqual(english);
    }
  });

  it("every link to an anchor resolves to a heading in its own language", () => {
    expect(brokenAnchors(PLAYER_DOC_SOURCES)).toEqual([]);
    for (const [code, sources] of TRANSLATED_DOCS) {
      expect(brokenAnchors(sources), code).toEqual([]);
    }
  });

  it("finds an anchor no heading in that language answers", () => {
    const sources = new Map([
      ["a.md", "[x](b.md#armor) [y](b.md#rustung) [z](b.md#rustung-1)"],
      ["b.md", "# Rüstung\n\n## Rustung\n\n## Rustung\n"],
    ]);
    expect(brokenAnchors(sources)).toEqual(["a.md -> b.md#armor"]);
  });

  it("a link to a section names it, and the page's headings carry their anchors (#3812)", () => {
    const targets: DocTargets = { pages: new Set(["modes"]), images: new Map(), base: "/" };
    const [link] = elements(renderPlayerDoc("[HA](modes.md#heroes-ascent)", targets)).filter(
      (node) => node.tag === "a",
    );
    expect(link?.attrs).toEqual({
      href: "#modes",
      "data-page": "modes",
      "data-anchor": "heroes-ascent",
    });
    const page = renderPlayerDoc(
      "# Modes\n\n## Heroes' Ascent\n\n## Notes\n\n### Notes\n",
      targets,
    );
    expect(
      elements(page)
        .filter((node) => node.tag === "h2")
        .map((node) => node.attrs.id),
    ).toEqual(["heroes-ascent", "notes"]);
    expect(
      elements(page)
        .filter((node) => node.tag === "h3")
        .map((node) => node.attrs.id),
    ).toEqual(["notes-1"]);
  });

  it("an Arabic anchor, percent-encoded or not, links to its heading (#3812)", () => {
    const targets: DocTargets = { pages: new Set(["modes"]), images: new Map(), base: "/" };
    const heading = elements(renderPlayerDoc("## صعود الأبطال\n", targets)).find(
      (node) => node.tag === "h2",
    );
    expect(heading?.attrs.id).toBe("صعود-الأبطال");
    for (const href of [
      "modes.md#صعود-الأبطال",
      `modes.md#${encodeURIComponent("صعود-الأبطال")}`,
    ]) {
      const [link] = elements(renderPlayerDoc(`[x](${href})`, targets)).filter(
        (node) => node.tag === "a",
      );
      expect(link?.attrs["data-anchor"]).toBe(heading?.attrs.id);
    }
  });

  it("anchors keep a translated heading's letters", () => {
    expect(anchors("## Équipe & Rüstung")).toEqual(new Set(["équipe--rüstung"]));
  });

  it("shows English for a language with no folder", async () => {
    expect(
      await loadPlayerDocPages("de", {
        "../../docs/player/fr/index.md": () => Promise.resolve(""),
      }),
    ).toBe(PLAYER_DOC_PAGES);
  });

  it("shows a language's pages in the order of its own index.md", async () => {
    const page = (markdown: string) => () => Promise.resolve(markdown);
    const pages = await loadPlayerDocPages("de", {
      "../../docs/player/de/index.md": page("- [Zwei](two.md)\n- [Eins](one.md)\n"),
      "../../docs/player/de/one.md": page("# Eins\n"),
      "../../docs/player/de/two.md": page("# Zwei\n"),
      "../../docs/player/fr/one.md": page("# Un\n"),
    });
    expect(pages.map((doc) => [doc.id, doc.title, doc.markdown])).toEqual([
      ["two", "Zwei", "# Zwei\n"],
      ["one", "Eins", "# Eins\n"],
    ]);
  });
});

describe("loadPlayerDocs (#5798)", () => {
  it("has a language's docs once they are loaded, and keeps them", async () => {
    expect(loadedPlayerDocs("de")).toBeUndefined();
    const docs = await loadPlayerDocs("de");
    expect(loadedPlayerDocs("de")).toBe(docs);
    expect(await loadPlayerDocs("de")).toBe(docs);
    expect(docs.pages.map(({ id }) => id)).toEqual(PLAYER_DOC_PAGES.map(({ id }) => id));
    const [first] = docs.pages;
    expect(first === undefined ? [] : docs.render(first)).not.toEqual([]);
  });
});

describe("docs/player (#1257)", () => {
  it("index.md lists every page in docs/player once, and each one it lists exists", () => {
    const index = PLAYER_DOC_SOURCES.get("index.md") ?? "";
    const listed = [...index.matchAll(/\]\(([^)]+)\)/g)].map((match) => match[1]);
    const files = [...PLAYER_DOC_SOURCES.keys()].filter((name) => name !== "index.md");
    expect(new Set(listed).size).toBe(listed.length);
    expect([...listed].sort()).toEqual([...files].sort());
    expect(PLAYER_DOC_PAGES.map((page) => `${page.id}.md`)).toEqual(listed);
  });

  it("has no page `licences`: Help draws that page itself (#2559)", () => {
    expect(PLAYER_DOC_PAGES.map((page) => page.id)).not.toContain("licences");
  });

  it("starts with Getting started", () => {
    expect(PLAYER_DOC_PAGES[0]?.id).toBe("getting-started");
    expect(PLAYER_DOC_PAGES[0]?.title).toBe("Getting started");
  });

  it("ends with Support VibeWars, whose sponsor link opens in a new tab (#2097)", () => {
    expect(PLAYER_DOC_PAGES.at(-1)?.id).toBe("support");
    const nodes = renderPlayerDoc(PLAYER_DOC_SOURCES.get("support.md") ?? "", TARGETS);
    const sponsor = elements(nodes).filter(
      (node) => node.tag === "a" && node.attrs.href?.includes("/sponsors/"),
    );
    expect(sponsor.map((node) => node.attrs)).toEqual([
      { href: "https://github.com/sponsors/Enteee", target: "_blank", rel: "noopener noreferrer" },
    ]);
  });

  it("keeps index.md's order and names, and leaves out a file that is not there", () => {
    const pages = playerDocPages(
      new Map([
        ["index.md", "# Help\n\n- [B page](b.md)\n- [Gone](gone.md)\n- [A page](a.md)\n"],
        ["a.md", "# A"],
        ["b.md", "# B"],
      ]),
    );
    expect(pages.map((page) => [page.id, page.title])).toEqual([
      ["b", "B page"],
      ["a", "A page"],
    ]);
  });
});

describe("renderPlayerDoc (#1257)", () => {
  it("keeps headings, paragraphs, lists, tables, emphasis and code", () => {
    const nodes = renderPlayerDoc(
      "# Title\n\nSome **bold** and *em* and `code`.\n\n1. one\n2. two\n\n" +
        "| a | b |\n|---|---|\n| 1 | 2 |\n\n```\nx < y\n```\n",
      TARGETS,
    );
    expect(elements(nodes).map((node) => node.tag)).toEqual([
      "h1",
      "p",
      "strong",
      "em",
      "code",
      "ol",
      "li",
      "li",
      "div",
      "table",
      "thead",
      "tr",
      "th",
      "th",
      "tbody",
      "tr",
      "td",
      "td",
      "pre",
      "code",
    ]);
    expect(textOf(nodes)).toContain("x < y");
  });

  it("puts a table in its own scroll box (#3733)", () => {
    const [box] = renderPlayerDoc("| a | b |\n|---|---|\n| 1 | 2 |\n", TARGETS);
    expect(box).toMatchObject({ tag: "div", attrs: { class: "doc-table" } });
    expect(
      box?.kind === "element"
        ? box.children.map((node) => node.kind === "element" && node.tag)
        : [],
    ).toEqual(["table"]);
  });

  it("shows inline code and entities literally, never escaped twice", () => {
    const nodes = renderPlayerDoc(
      "Press `<Esc>` &amp; go, `a &amp;& b` &lt;3 &#x41;&#66; &bogus;\n",
      TARGETS,
    );
    expect(textOf(nodes)).toBe("Press <Esc> & go, a &amp;& b <3 AB &bogus;");
  });

  it("drops <script>, event handlers and any other raw HTML", () => {
    const nodes = renderPlayerDoc(
      '<script>alert(1)</script>\n\nHi <b onclick="alert(2)">there</b><img src=x onerror=alert(3)>\n',
      TARGETS,
    );
    expect(elements(nodes).map((node) => node.tag)).toEqual(["p"]);
    expect(textOf(nodes)).toBe("Hi there");
  });

  it("links a page in the screen, the web in a new tab, and javascript: nowhere", () => {
    const nodes = renderPlayerDoc(
      "[keys](controls.md#move) [site](https://example.com/a) [bad](javascript:alert(1)) " +
        "[gone](missing.md) [rel](../secret.md)",
      TARGETS,
    );
    const links = elements(nodes).filter((node) => node.tag === "a");
    expect(links.map((node) => node.attrs)).toEqual([
      { href: "#controls", "data-page": "controls", "data-anchor": "move" },
      { href: "https://example.com/a", target: "_blank", rel: "noopener noreferrer" },
    ]);
    expect(textOf(nodes)).toBe("keys site bad gone rel");
  });

  it("shows a game icon by the path GitHub follows too, from either folder depth (#3556)", () => {
    const nodes = renderPlayerDoc(
      "![Burning](../../apps/web/public/icons/status/burning.svg) " +
        "![Brennen](../../../apps/web/public/icons/status/burning.svg) " +
        "![old](/icons/status/burning.svg) ![x](https://evil.example/x.png) " +
        "![y](../../apps/web/public/icons/../../secret.svg) " +
        "![w](../../apps/web/public/icons/status/../../../x.svg) " +
        "![z](../apps/web/public/icons/status/burning.svg) ![q](javascript:1)",
      TARGETS,
    );
    expect(
      elements(nodes)
        .filter((node) => node.tag === "img")
        .map((node) => node.attrs),
    ).toEqual([
      {
        src: "/vibewars/icons/status/burning.svg",
        alt: "Burning",
        title: "Burning",
        class: "doc-icon",
      },
      {
        src: "/vibewars/icons/status/burning.svg",
        alt: "Brennen",
        title: "Brennen",
        class: "doc-icon",
      },
    ]);
  });

  it("makes an icon with bold text right after it one chip, and nothing else (#3556)", () => {
    const icon = "../../apps/web/public/icons/status/burning.svg";
    const nodes = renderPlayerDoc(
      `![Burning](${icon}) **Burning** hurts. ![Burning](${icon}) burns *a* **lot**.\n\n` +
        `- ![Burning](${icon})**Burning**\n\n| a |\n|---|\n| ![Burning](${icon}) **Burning** |\n\n` +
        `## ![Burning](${icon}) **Burning**\n`,
      TARGETS,
    );
    const chips = elements(nodes).filter((node) => node.tag === "span");
    expect(chips.map((chip) => chip.attrs)).toEqual([
      { class: "doc-chip" },
      { class: "doc-chip" },
      { class: "doc-chip" },
    ]);
    expect(
      chips.map((chip) => chip.children.map((child) => child.kind === "element" && child.tag)),
    ).toEqual([
      ["img", "strong"],
      ["img", "strong"],
      ["img", "strong"],
    ]);
    const heading = elements(nodes).find((node) => node.tag === "h2");
    expect(heading?.children.map((child) => child.kind === "element" && child.tag)).toEqual([
      "img",
      false,
      "strong",
    ]);
    expect(textOf(nodes)).toContain("hurts.");
  });

  it("makes a paragraph of only a diagram a captioned figure (#3556)", () => {
    const nodes = renderPlayerDoc(
      "![The lobby, three teams](img/lobby.png)\n\n![The lobby](../img/lobby.png) beside text\n",
      TARGETS,
    );
    expect(elements(nodes).map((node) => [node.tag, node.attrs])).toEqual([
      ["figure", { class: "doc-figure" }],
      ["img", { src: "/assets/lobby-abc.png", alt: "The lobby, three teams" }],
      ["figcaption", {}],
      ["p", {}],
      ["img", { src: "/assets/lobby-abc.png", alt: "The lobby" }],
    ]);
    expect(textOf(nodes)).toBe("The lobby, three teams beside text");
  });

  it("shows no image without alt text (#3556)", () => {
    const nodes = renderPlayerDoc(
      "![](img/lobby.png)\n\n![ ](../../apps/web/public/icons/status/burning.svg) **Burning**\n",
      TARGETS,
    );
    expect(elements(nodes).filter((node) => node.tag === "img")).toEqual([]);
    expect(elements(nodes).filter((node) => node.tag === "span")).toEqual([]);
  });

  it("produces no class but its own, whatever the Markdown says (#3556)", () => {
    const nodes = renderPlayerDoc(
      '<span class="x">a</span> ![a{.x}](img/lobby.png "t") **b**\n\n' +
        '<figure class="y"></figure>\n\n![c](../../apps/web/public/icons/status/burning.svg "class=z") **d**\n',
      TARGETS,
    );
    const classes = new Set(elements(nodes).flatMap((node) => node.attrs.class ?? []));
    expect(
      [...classes].every((name) =>
        ["doc-icon", "doc-chip", "doc-figure", "doc-table"].includes(name),
      ),
    ).toBe(true);
    expect(
      elements(nodes).filter((node) => node.tag === "span" && node.attrs.class !== "doc-chip"),
    ).toEqual([]);
  });
});

describe("docs/player images (#3556)", () => {
  const root = fileURLToPath(new URL("../../../../", import.meta.url));
  const docs = path.join(root, "docs/player");
  const images = fs
    .readdirSync(docs, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".md"))
    .flatMap((file) => {
      const found: { file: string; href: string; alt: string }[] = [];
      void marked.walkTokens(Lexer.lex(fs.readFileSync(path.join(docs, file), "utf8")), (token) => {
        if (token.type === "image") {
          found.push({ file, href: token.href, alt: token.text });
        }
      });
      return found;
    });

  it("every image in docs/player has alt text", () => {
    expect(images.filter((image) => image.alt.trim() === "")).toEqual([]);
  });

  it("every image in docs/player is a game icon or a diagram that exists", () => {
    const missing = images.filter(({ file, href }) => {
      const target = path.resolve(docs, path.dirname(file), href);
      const allowed = [path.join(root, "apps/web/public/icons"), path.join(docs, "img")];
      return (
        !allowed.some((dir) => target.startsWith(`${dir}${path.sep}`)) || !fs.existsSync(target)
      );
    });
    expect(missing).toEqual([]);
  });
});
