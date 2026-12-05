import { expect, test, type Locator, type Page } from "@playwright/test";

import { en } from "../apps/web/src/i18n/en.js";
import arUi from "../apps/web/src/i18n/locales/ar/ui.js";
import ruUi from "../apps/web/src/i18n/locales/ru/ui.js";
import { key } from "./keys.js";
import { hudMenuRow } from "./helpers/hud-menu.js";
import { openLibraryGroup } from "./helpers/library.js";
import { openRail, pickCharacter } from "./helpers/menu.js";
import { enterHouseTeams, enterOwnTeams, hostLobby, saveSoloTeam } from "./helpers/peers.js";
import { chooseProfession } from "./helpers/professions.js";
import {
  PIXEL_8A_LANDSCAPE,
  PIXEL_8A_PORTRAIT,
  TOUCH_TARGET,
  expectChatOneBox,
  expectFitsPhone,
} from "./helpers/phone.js";

/**
 * A phone in a match (#1297, #1306): the HUD's top band is narrower than
 * the scoreboard and target frame beside the match's ☰, so on a phone
 * they lay out apart. Every box here must miss every other, at 390x844 and
 * at 360x740. A Pixel 8a held either way (#3778) also keeps the arena's
 * middle free, its skill bar one row of finger-sized slots.
 */

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

const PARTS = [
  ".hud-scoreboard",
  ".hud-target",
  ".hud-menu-toggle",
  ".compass",
  ".hud-skills",
  ".weapon-sets",
  ".hud-bars",
  ".party-window",
  ".party-toggle",
  ".chat",
] as const;

/** The phones the HUD must fit. */
const PHONES = [
  { width: 390, height: 844 },
  { width: 360, height: 740 },
] as const;

interface Phone {
  readonly width: number;
  readonly height: number;
}

function overlaps(a: Box, b: Box): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

/** Every box of one frame, each part's, null where hidden; and the window's size. */
interface Frame {
  readonly width: number;
  readonly height: number;
  readonly boxes: Record<string, Box | null>;
}

/**
 * A match against a bot from the menu on show, the bot targeted, the HUD
 * noted; in `lobby`'s size and map when given, else 1v1 on ember-pits. A
 * `touch` phone has no drag to build a Team Build with.
 */
async function phoneMatch(
  page: Page,
  phone: Phone,
  lobby?: { readonly size: 1 | 2 | 4 | 8; readonly map: string },
  touch = false,
  pet = false,
): Promise<void> {
  await page.setViewportSize(phone);
  await page.goto("./");
  if (pet) {
    await page.setViewportSize({ width: 1280, height: 800 });
    await petRanger(page);
    await page.setViewportSize(phone);
  }
  // A mouse page in a team lobby proposes its own Team Build and votes
  // for it (#3778). It is built at a desktop's width, where a character
  // drags onto a member; a touch page has no drag to build one with, so
  // it votes for a random preset team (#4447).
  let team: string | undefined;
  if (!touch && lobby !== undefined && lobby.size !== 1) {
    await page.setViewportSize({ width: 1280, height: 800 });
    team = await saveSoloTeam(page, lobby.size);
    await page.setViewportSize(phone);
  }
  // Every part is noted in the same frame (#1793): the build banner still grows early
  // in a match, so boxes read in different frames come from different
  // layouts.
  await page.evaluate((parts) => {
    const screens = document.querySelector<HTMLElement>("#screens");
    if (screens === null) {
      throw new Error("no #screens");
    }
    /** Its box, or null where it is not shown, as Playwright's `isVisible` judges. */
    const boxOf = (element: Element | null): DOMRectReadOnly | null => {
      if (element === null || getComputedStyle(element).visibility === "hidden") {
        return null;
      }
      const box = element.getBoundingClientRect();
      return box.width > 0 && box.height > 0 ? box : null;
    };
    const note = (): void => {
      if (screens.style.display === "none") {
        const boxes: Record<string, unknown> = {};
        for (const part of parts) {
          boxes[part] = boxOf(document.querySelector(part))?.toJSON() ?? null;
        }
        const frame = { width: innerWidth, height: innerHeight, boxes };
        // Only once the bot is targeted, which also means the HUD is up.
        const target = document.querySelector(".hud-target-text")?.textContent ?? "";
        if (target !== "") {
          Object.assign(window, { hudFrame: frame });
        }
      }
      requestAnimationFrame(note);
    };
    note();
  }, PARTS);
  await hostLobby(page, lobby);
  // Team 2's empty side plays a house team of bots (#2029).
  await page.getByRole("button", { name: "join team 1" }).click();
  await page.getByRole("button", { name: "Ready", exact: true }).click();
  await page.getByRole("button", { name: "start match" }).click();
  // Any character will do: a 1v1's house team's one seat (#1525), or the
  // own Team Build's first in a team lobby. Targeted while held before
  // the start (#3818).
  await (team === undefined ? enterHouseTeams([page]) : enterOwnTeams([{ page, team }]));
  await page.keyboard.press(key("target-closest"));
  await expect(page.locator(".hud-target-text")).toBeVisible();
}

/**
 * A ranger with Charm Animal, saved and picked, as pet-calls.spec.ts
 * makes one (#4523): its wolf is a party row and its commands, every run,
 * not only when the house team happens to hand out a pet.
 */
async function petRanger(page: Page): Promise<void> {
  await openRail(page, "Character Builder");
  await page.getByRole("button", { name: "new character" }).click();
  await chooseProfession(page, "primary", "ranger");
  await page.locator("input.editor-name").fill("Houndmaster");
  await openLibraryGroup(page, "Beast Mastery");
  await page.locator(".skill-box", { hasText: "Charm Animal" }).locator(".skill-box-equip").click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await pickCharacter(page, "Houndmaster");
}

/**
 * What a mouse's 1v1 leaves out: the party toggle, and the party window
 * unless the house handed out a pet, which makes a party of two.
 */
async function soloAbsent(page: Page): Promise<readonly string[]> {
  const pet = (await page.locator(".party-row").count()) > 0;
  return pet ? [".party-toggle"] : [".party-window", ".party-toggle"];
}

/**
 * The last frame noted at `phone`'s size: every box in it misses every
 * other. Only fullscreen, which shows only where the browser offers it,
 * and the parts named in `absent` may be missing; those in `ignored` are
 * not measured. Returns the boxes measured.
 */
async function expectApart(
  page: Page,
  {
    absent = [],
    ignored = [],
    phone,
  }: {
    readonly absent?: readonly string[];
    readonly ignored?: readonly string[];
    readonly phone?: Phone;
  } = {},
): Promise<Map<string, Box>> {
  const read = (): Promise<Frame | null> =>
    page.evaluate(() => (window as unknown as { hudFrame?: Frame }).hudFrame ?? null);
  await expect
    .poll(
      async () => {
        const frame = await read();
        return (
          frame !== null &&
          (phone === undefined || (frame.width === phone.width && frame.height === phone.height))
        );
      },
      // A frame at a new size waits for the HUD's observers, on a slow
      // software renderer.
      { timeout: 15_000 },
    )
    .toBe(true);
  const boxes = new Map<string, Box>();
  for (const [part, box] of Object.entries((await read())?.boxes ?? {})) {
    if (ignored.includes(part)) {
      continue;
    }
    if (box === null) {
      expect(absent, `${part} is missing`).toContain(part);
      continue;
    }
    expect(absent, `${part} is shown`).not.toContain(part);
    boxes.set(part, box);
  }
  const named = [...boxes];
  for (const [i, [name, box]] of named.entries()) {
    for (const [other, otherBox] of named.slice(i + 1)) {
      expect(overlaps(box, otherBox), `${name} overlaps ${other}`).toBe(false);
    }
  }
  return boxes;
}

/**
 * The arena's room on `phone` (#3778): every box wholly on screen; the
 * boxes together cover at most half of it, sampled every 8 px; and the
 * centred rectangle `free` (shares of the width and height) misses them all.
 */
function expectArenaFree(
  boxes: ReadonlyMap<string, Box>,
  phone: Phone,
  free: { readonly width: number; readonly height: number },
): void {
  const slack = 0.5;
  for (const [name, box] of boxes) {
    expect(
      box.x >= -slack &&
        box.y >= -slack &&
        box.x + box.width <= phone.width + slack &&
        box.y + box.height <= phone.height + slack,
      `${name} is wholly on screen: ${JSON.stringify(box)}`,
    ).toBe(true);
  }
  let covered = 0;
  let samples = 0;
  for (let y = 4; y < phone.height; y += 8) {
    for (let x = 4; x < phone.width; x += 8) {
      samples += 1;
      const inside = [...boxes.values()].some(
        (box) => x >= box.x && x < box.x + box.width && y >= box.y && y < box.y + box.height,
      );
      covered += inside ? 1 : 0;
    }
  }
  expect(covered / samples, "the HUD covers at most half the arena").toBeLessThanOrEqual(0.5);
  const middle: Box = {
    x: (phone.width * (1 - free.width)) / 2,
    y: (phone.height * (1 - free.height)) / 2,
    width: phone.width * free.width,
    height: phone.height * free.height,
  };
  for (const [name, box] of boxes) {
    expect(overlaps(box, middle), `${name} is in the arena's middle`).toBe(false);
  }
}

/**
 * The skill bar (#3778): eight slots, each a finger's size, in one row along
 * the bottom. A phone narrower than eight fingers shrinks them to `slot`.
 */
async function expectSkillRow(page: Page, phone: Phone, slot = TOUCH_TARGET): Promise<void> {
  const slots = page.locator(".hud-skills > .hud-skill");
  await expect(slots).toHaveCount(8);
  const boxes = await slots.evaluateAll((nodes) =>
    nodes.map((node) => node.getBoundingClientRect().toJSON() as Box),
  );
  for (const [i, box] of boxes.entries()) {
    expect(box.width, `slot ${String(i + 1)} width`).toBeGreaterThanOrEqual(slot);
    expect(box.height, `slot ${String(i + 1)} height`).toBeGreaterThanOrEqual(slot);
    expect(box.y, `slot ${String(i + 1)} is in the first's row`).toBeCloseTo(boxes[0]?.y ?? -1, 0);
    expect(box.x + box.width, `slot ${String(i + 1)} is on screen`).toBeLessThanOrEqual(
      phone.width,
    );
  }
  const bottom = (boxes[0]?.y ?? 0) + (boxes[0]?.height ?? 0);
  expect(phone.height - bottom, "the row is along the bottom edge").toBeLessThanOrEqual(24);
}

for (const phone of PHONES) {
  const size = `${String(phone.width)}x${String(phone.height)}`;

  test(`on a ${size} phone the match HUD's top boxes do not overlap (#1297, #1306)`, async ({
    page,
  }) => {
    await phoneMatch(page, phone);
    // Alone on a team, no party window unless the house hands out a pet;
    // a mouse, no party toggle.
    await expectApart(page, { absent: await soloAbsent(page) });
    // In ☰'s list (#3923), named in full, its key shown to a mouse.
    const leave = await hudMenuRow(page, "leave");
    await expect(leave.getByRole("button", { name: "leave match (F10)" })).toBeVisible();
    await expect(leave).toContainText("F10", { useInnerText: true });
    await page.keyboard.press("Escape");
    // A mouse keeps its keys' hints (#3889).
    await expect(page.locator(".hud-skill-key").first()).toBeVisible();
    await expect(page.locator(".weapon-set-key").first()).toBeVisible();
  });

  test(`on a ${size} phone with the new-version banner up, they still do not (#1297, #1306)`, async ({
    page,
  }) => {
    await page.route("**/build.json", (route) => route.fulfill({ json: { build: "newer" } }));
    await phoneMatch(page, phone);
    await expect(page.locator(".build-banner")).toBeVisible();
    await expectApart(page, { absent: await soloAbsent(page) });
  });

  // The party window under the target frame, its pet rows too (#4523).
  for (const banner of [false, true]) {
    test(`on a ${size} phone with a pet${banner ? " and the new-version banner up" : ""}, the party window clears the target frame (#4523)`, async ({
      page,
    }) => {
      if (banner) {
        await page.route("**/build.json", (route) => route.fulfill({ json: { build: "newer" } }));
      }
      await phoneMatch(page, phone, undefined, false, true);
      await expect(page.locator(".party-companion")).not.toHaveCount(0);
      await expectApart(page, { absent: [".party-toggle"] });
      // A long line in the chat above the HUD grows it up beside the
      // window, not under it. Measured a frame after the line shows.
      await page.keyboard.press("Enter");
      await page.locator(".chat-input").fill("gg, well played, see you all in the next match");
      await page.keyboard.press("Enter");
      await expect(page.locator("#viewport > .chat .chat-line")).toBeVisible();
      await page.evaluate(
        () =>
          new Promise<void>((resolve) => {
            requestAnimationFrame(() => {
              requestAnimationFrame(() => {
                resolve();
              });
            });
          }),
      );
      await expectApart(page, { absent: [".party-toggle"] });
      // The window stays put whatever the target carries: its effects are
      // marks inside the bar (#4629), all four shown, never cut, the name
      // giving way. Put in and measured in one task, so no frame's update
      // takes them out first.
      const measured = await page.evaluate(() => {
        const marks = document.querySelector<HTMLElement>(".hud-target .effect-marks");
        const party = document.querySelector<HTMLElement>(".party-window");
        if (marks === null || party === null) {
          throw new Error("no target effect marks or party window");
        }
        const bar = marks.closest(".hud-bar")?.getBoundingClientRect();
        const top = (): number => party.getBoundingClientRect().top;
        const none = top();
        for (const kind of ["enchantment", "hex", "condition", "weapon-spell"]) {
          const mark = document.createElement("span");
          mark.className = `effect-mark is-${kind}`;
          marks.append(mark);
        }
        const inside = [...marks.children].filter((mark) => {
          const box = mark.getBoundingClientRect();
          return (
            bar !== undefined &&
            box.width > 0 &&
            box.left >= bar.left &&
            box.right <= bar.right &&
            box.top >= bar.top &&
            box.bottom <= bar.bottom
          );
        }).length;
        return { none, full: top(), inside };
      });
      expect(Math.abs(measured.full - measured.none)).toBeLessThanOrEqual(1);
      expect(measured.inside).toBe(4);
    });
  }

  test(`on a ${size} phone a Guild Battle's scoreboard stays clear of them too (#1226, #4630)`, async ({
    page,
  }) => {
    // A Guild Hall is played eight a side (#2104).
    await phoneMatch(page, phone, { size: 8, map: "guild-hall-isle" });
    await expect(page.locator(".hud-scoreboard")).toContainText("Lord");
    // A mouse keeps the party window open, under the compass, where the
    // scoreboard and target frame may reach: a phone collapses it.
    await expectApart(page, { absent: [".party-toggle"], ignored: [".party-window"] });
  });
}

for (const [held, device, free] of [
  ["upright", PIXEL_8A_PORTRAIT, { width: 0.5, height: 0.5 }],
  ["on its side", PIXEL_8A_LANDSCAPE, { width: 0.4, height: 0.3 }],
] as const) {
  test.describe(`a Pixel 8a held ${held} (#3778)`, () => {
    test.use(device);
    const phone = device.viewport;

    test("every HUD part is on screen, apart, the skill bar one row of fingers, the arena's middle free", async ({
      page,
    }) => {
      await phoneMatch(page, phone, undefined, true);
      // A 1v1 has no party, unless the house hands out a pet: then its
      // toggle shows, the panel behind it closed.
      const pet = (await page.locator(".party-row").count()) > 0;
      const boxes = await expectApart(page, {
        absent: pet ? [".party-window"] : [".party-window", ".party-toggle"],
      });
      expectArenaFree(boxes, phone, free);
      await expectSkillRow(page, phone);
    });

    test("in an 8v8 the party window waits behind a toggle a press opens and closes", async ({
      page,
    }) => {
      await phoneMatch(page, phone, { size: 8, map: "ember-pits" }, true);
      const boxes = await expectApart(page, { absent: [".party-window"] });
      expectArenaFree(boxes, phone, free);
      await expectSkillRow(page, phone);
      const toggle = page.locator(".party-toggle");
      const panel = page.locator(".party-window");
      await expect(toggle).toHaveText("Party");
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await toggle.click();
      await expect(panel).toBeVisible();
      await expect(panel.locator(".party-row")).toHaveCount(8);
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
      // Open, it stays inside the window and misses the toggle.
      const [open, button] = await Promise.all([panel.boundingBox(), toggle.boundingBox()]);
      expect(open, "the open party window has a box").not.toBeNull();
      expect(button, "the toggle has a box").not.toBeNull();
      if (open !== null && button !== null) {
        expect(overlaps(open, button), "the open window misses its toggle").toBe(false);
        expect(open.y + open.height, "the open window ends on screen").toBeLessThanOrEqual(
          phone.height,
        );
      }
      await toggle.click();
      await expect(panel).toBeHidden();
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
    });

    test("every control but the weapon sets is a finger's size, and no key's hint shows (#3889)", async ({
      page,
    }) => {
      await phoneMatch(page, phone, undefined, true);
      const small = await page
        .locator(".hud button:not(.weapon-set), .hud-controls button, #topbar button")
        .filter({ visible: true })
        .evaluateAll(
          (nodes, target) =>
            nodes.flatMap((node) => {
              const { width, height } = node.getBoundingClientRect();
              return width < target || height < target
                ? [`${node.getAttribute("class") ?? ""} ${String(width)}x${String(height)}`]
                : [];
            }),
          TOUCH_TARGET,
        );
      expect(small, "buttons under a finger's size").toEqual([]);
      await expect(
        page.locator(".hud-skill-key, .weapon-set-key").filter({ visible: true }),
      ).toHaveCount(0);
      // In ☰'s list (#3923), "leave" is its word alone.
      const leave = await hudMenuRow(page, "leave");
      await expect(leave.getByRole("button")).toBeVisible();
      await expect(leave.getByRole("button")).not.toContainText("F10", { useInnerText: true });
      // Each weapon set is told apart by its number instead (#3889).
      await expect(page.locator(".hud .weapon-set")).toHaveText(["1", "2", "3", "4"], {
        useInnerText: true,
      });
    });

    test("a chat line shows nowhere over the arena while the chat is closed", async ({ page }) => {
      await phoneMatch(page, phone, undefined, true);
      const chat = page.locator("#viewport > .chat");
      // A line in, as the host's own: the icon is not marked for it, and it
      // shows nowhere over the arena while the panel is closed.
      await page.keyboard.press("Enter");
      await page.locator(".chat-input").fill("gg");
      await page.keyboard.press("Enter");
      await expect(chat.locator(".chat-line")).toHaveCount(1);
      await expect(chat.locator(".chat-lines")).toBeHidden();
      await expect(chat).not.toHaveClass(/has-unread/);
      await chat.locator(".chat-toggle").click();
      await expect(chat.locator(".chat-lines")).toBeVisible();
    });

    test("the whole HUD is back, tappable, after the chat opens and closes with a keyboard (#4488)", async ({
      page,
    }) => {
      await phoneMatch(page, phone, undefined, true);
      const toggle = page.locator("#viewport > .chat .chat-toggle");
      const arena = page.locator("#viewport canvas:not(.compass)");
      const before = await arena.boundingBox();
      expect(before, "the arena has a box").not.toBeNull();
      // Emulation has no on-screen keyboard: what one leaves behind is
      // played instead, the page shrunk under it and scrolled to the box.
      for (let round = 0; round < 2; round += 1) {
        await toggle.click();
        await expect(page.locator(".chat-input")).toBeFocused();
        await page.setViewportSize({ width: phone.width, height: Math.round(phone.height / 2) });
        await page.evaluate(() => {
          window.scrollTo(0, 200);
          const scrolling = document.scrollingElement;
          if (scrolling !== null) {
            scrolling.scrollTop = 200;
          }
        });
        await toggle.click();
        await page.setViewportSize(phone);
        await expect(page.locator(".chat-input")).toBeHidden();
        await expect
          .poll(() =>
            page.evaluate(() => [window.scrollY, document.scrollingElement?.scrollTop ?? 0]),
          )
          .toEqual([0, 0]);
        await expect.poll(async () => (await arena.boundingBox())?.height).toBe(before?.height);
        const slot = await page.locator(".hud-skills > .hud-skill").first().boundingBox();
        expect(slot, "slot 1 has a box").not.toBeNull();
        if (slot !== null) {
          expect(slot.y + slot.height, "slot 1 ends on screen").toBeLessThanOrEqual(phone.height);
          const hit = await page.evaluate(
            ({ x, y }) => document.elementFromPoint(x, y)?.closest(".hud-skill") !== null,
            { x: slot.x + slot.width / 2, y: slot.y + slot.height / 2 },
          );
          expect(hit, "a tap on slot 1 lands on it").toBe(true);
        }
      }
    });
  });
}

/**
 * The line before the start: the usual one, and the longest, in English,
 * in Russian and, right to left, in Arabic (#4502).
 */
const PRE_MATCH_LINES = [
  { text: en["hud.preMatchStartsIn"].replace("{seconds}", "3"), dir: "ltr" },
  ...(
    [
      [en, "ltr"],
      [ruUi, "ltr"],
      [arUi, "rtl"],
    ] as const
  ).map(([catalog, dir]) => ({
    text: catalog["hud.preMatchStartingAnyway"]
      .replace("{joined}", "7")
      .replace("{expected}", "8")
      .replace("{seconds}", "12"),
    dir,
  })),
];

for (const viewport of [
  PIXEL_8A_LANDSCAPE.viewport,
  { width: 844, height: 390 },
  { width: 740, height: 360 },
]) {
  test.describe(`a phone held on its side at ${String(viewport.width)}x${String(viewport.height)}, before the start, its target targeted (#4484)`, () => {
    test.use({ ...PIXEL_8A_LANDSCAPE, viewport });

    test("the line before the start sits left of the scoreboard, any wording of it: the frame grows no taller, the arena's middle free", async ({
      page,
    }) => {
      await phoneMatch(page, viewport, undefined, true);
      for (const { text, dir } of PRE_MATCH_LINES) {
        // The line before the start, put in and measured in one task, so
        // no frame's update takes it out first. The target's effects are
        // marks inside its bar (#4629), so they cannot grow the frame.
        const { before, after, line, scoreboard, compass, chat } = await page.evaluate(
          ({ text, dir }) => {
            document.documentElement.dir = dir;
            const frame = document.querySelector<HTMLElement>(".hud-target");
            const pre = document.querySelector<HTMLElement>(".hud-pre-match");
            const score = document.querySelector<HTMLElement>(".hud-scoreboard");
            const rose = document.querySelector<HTMLElement>(".compass");
            const talk = document.querySelector<HTMLElement>("#viewport > .chat");
            if (
              frame === null ||
              pre === null ||
              score === null ||
              rose === null ||
              talk === null
            ) {
              throw new Error("no target frame, pre-match line, scoreboard, compass or chat");
            }
            const boxOf = (element: Element): Box => {
              const { x, y, width, height } = element.getBoundingClientRect();
              return { x, y, width, height };
            };
            pre.hidden = true;
            const shown = boxOf(frame);
            pre.textContent = text;
            pre.hidden = false;
            return {
              before: shown,
              after: boxOf(frame),
              line: boxOf(pre),
              scoreboard: boxOf(score),
              compass: boxOf(rose),
              chat: boxOf(talk),
            };
          },
          { text, dir },
        );
        expect(after.height, "the frame is as tall as with no line").toBeCloseTo(before.height, 0);
        expect(after.y, "the frame stays where it was").toBeCloseTo(before.y, 0);
        expect(after.y + after.height, "the frame ends above the arena's middle").toBeLessThan(
          (viewport.height * (1 - 0.3)) / 2,
        );
        expect(after.x + after.width, "the frame ends left of the compass").toBeLessThanOrEqual(
          compass.x,
        );
        expect(overlaps(line, scoreboard), "the line misses the scoreboard").toBe(false);
        expect(overlaps(line, after), "the line misses the frame").toBe(false);
        expect(overlaps(line, chat), "the line misses the chat").toBe(false);
        expect(line.x + line.width, "the line ends left of the compass").toBeLessThanOrEqual(
          compass.x,
        );
        for (const [box, name] of [
          [line, "line"],
          [scoreboard, "scoreboard"],
        ] as const) {
          expect(box.x, `the ${name} starts on the screen`).toBeGreaterThanOrEqual(0);
          expect(box.y + box.height, `the ${name} ends on the screen`).toBeLessThanOrEqual(
            viewport.height,
          );
        }
      }
    });
  });
}

for (const [held, device] of [
  ["upright, 360 px wide", { ...PIXEL_8A_PORTRAIT, viewport: { width: 360, height: 780 } }],
  ["on its side", PIXEL_8A_LANDSCAPE],
] as const) {
  test.describe(`the match's ☰ on a touch phone held ${held} (#3923)`, () => {
    test.use(device);

    test("only ☰ shows top right; its list's rows take a finger, clear of the chat and the skill bar", async ({
      page,
    }) => {
      await phoneMatch(page, device.viewport, undefined, true);
      const toggle = page.locator(".hud-menu-toggle");
      await expect(page.locator(".hud-controls button").filter({ visible: true })).toHaveCount(1);
      await expect(toggle).toBeVisible();
      const toggleBox = await toggle.boundingBox();
      expect(toggleBox?.width ?? 0).toBeGreaterThanOrEqual(TOUCH_TARGET);
      expect(toggleBox?.height ?? 0).toBeGreaterThanOrEqual(TOUCH_TARGET);

      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
      const menu = page.locator(".hud-menu");
      await expect(menu).toBeVisible();
      const short = await menu.locator(":scope > *").evaluateAll(
        (rows, target) =>
          rows.flatMap((row) => {
            const { height } = row.getBoundingClientRect();
            return height > 0 && height < target
              ? [`${row.getAttribute("class") ?? ""} ${String(height)}`]
              : [];
          }),
        TOUCH_TARGET,
      );
      expect(short, "rows under a finger's height").toEqual([]);
      const menuBox = await menu.boundingBox();
      expect(menuBox).not.toBeNull();
      if (menuBox !== null) {
        expect(menuBox.y + menuBox.height).toBeLessThanOrEqual(device.viewport.height);
        for (const part of [".chat-toggle", ".hud-skills"]) {
          const box = await page.locator(part).first().boundingBox();
          expect(box, `${part} is shown`).not.toBeNull();
          if (box !== null) {
            expect(overlaps(menuBox, box), `☰'s list overlaps ${part}`).toBe(false);
          }
        }
      }

      // Leave asks in its row, and "no" leaves the list open.
      const leave = menu.locator(".hud-leave");
      await leave.getByRole("button").click();
      await expect(leave).toContainText("leave?");
      await leave.getByRole("button", { name: "no" }).click();
      await expect(leave.getByRole("button", { name: "no" })).toHaveCount(0);
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
      await expect(menu).toBeVisible();

      await page.keyboard.press("Escape");
      await expect(menu).toBeHidden();
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
    });

    test("Leave's question keeps the rows' inset: its icon and words start where Help's do (#3956)", async ({
      page,
    }) => {
      await phoneMatch(page, device.viewport, undefined, true);
      const leave = await hudMenuRow(page, "leave");
      const help = await hudMenuRow(page, "help");
      const left = async (part: Locator): Promise<number> =>
        (await part.boundingBox())?.x ?? Number.NaN;
      // Help's icon and name, measured again each time: the list is as wide
      // as its widest row, so the question can move every row.
      const expectInset = async (icon: Locator, words: Locator): Promise<void> => {
        const helpIcon = await left(help.locator("img"));
        const helpLabel = await left(help.locator(".hud-menu-label"));
        expect(Math.abs((await left(icon)) - helpIcon)).toBeLessThanOrEqual(2);
        expect(Math.abs((await left(words)) - helpLabel)).toBeLessThanOrEqual(2);
      };
      await expectInset(leave.locator("img"), leave.locator("button > span"));

      await leave.getByRole("button").click();
      await expect(leave).toContainText("leave?");
      await expectInset(leave.locator(":scope > img"), leave.locator(":scope > span"));
      await leave.getByRole("button", { name: "no" }).click();
      await expect(leave.locator("button img")).toHaveCount(1);
    });
  });
}

// A phone upright and on its side, small and large, its pet's party
// window open on the right (#4523): the open chat keeps left of it and
// above or beside the HUD, never on either.
for (const viewport of [
  { width: 390, height: 844 },
  { width: 360, height: 640 },
  { width: 844, height: 390 },
  { width: 667, height: 375 },
  { width: 740, height: 360 },
] as const) {
  test.describe(`a touch phone at ${String(viewport.width)}x${String(viewport.height)} in a match with a pet (#4754)`, () => {
    test.use({ ...PIXEL_8A_PORTRAIT, viewport });

    test("the open chat is one box: its lines and its bar as wide as it, clear of the HUD and the party window", async ({
      page,
    }) => {
      await phoneMatch(page, viewport, undefined, false, true);
      // Its party window open, where a toggle keeps it.
      const party = page.locator(".party-window");
      if (!(await party.isVisible())) {
        await page.locator(".party-toggle").click();
      }
      await expect(party).toBeVisible();
      const chat = page.locator("#viewport > .chat");
      await chat.locator(".chat-toggle").click();
      await page.locator(".chat-input").fill("gg, well played, see you all in the next match");
      await page.keyboard.press("Enter");
      await expect(chat.locator(".chat-line")).toHaveCount(1);
      // Sent, it closes: open again, its line and its bar on show.
      await chat.locator(".chat-toggle").click();
      await expect(chat).toHaveClass(/is-open/);
      await expectChatOneBox(page, "#viewport > .chat", [
        ".party-window",
        ".hud-bars",
        ".hud-skills",
        ".weapon-sets",
      ]);
    });
  });
}

test.describe("a 360 px touch phone (#3778)", () => {
  test.use({ ...PIXEL_8A_PORTRAIT, viewport: { width: 360, height: 740 } });

  test("the skill bar stays one row on screen, its slots shrunk to fit", async ({ page }) => {
    await phoneMatch(page, { width: 360, height: 740 }, undefined, true);
    // (360 - 1rem padding - 7 × 4 px gaps) / 8 = 39.5 px a slot.
    await expectSkillRow(page, { width: 360, height: 740 }, 39);
  });
});

test.describe("a Pixel 8a turned mid-match (#3778)", () => {
  test.use(PIXEL_8A_PORTRAIT);

  test("upright, then on its side, then upright: the HUD lays out apart each time", async ({
    page,
  }) => {
    await phoneMatch(page, PIXEL_8A_PORTRAIT.viewport, { size: 8, map: "ember-pits" }, true);
    await expectApart(page, { absent: [".party-window"] });
    for (const [phone, free] of [
      [PIXEL_8A_LANDSCAPE.viewport, { width: 0.4, height: 0.3 }],
      [PIXEL_8A_PORTRAIT.viewport, { width: 0.5, height: 0.5 }],
    ] as const) {
      await page.setViewportSize(phone);
      // A few frames for the HUD's observers to re-measure.
      await page.waitForTimeout(300);
      const boxes = await expectApart(page, { absent: [".party-window"], phone });
      expectArenaFree(boxes, phone, free);
      await expectSkillRow(page, phone);
    }
  });
});

test.describe("a Pixel 8a at the end of a match (#3778)", () => {
  test.use(PIXEL_8A_PORTRAIT);

  test("the match summary fits it either way: no sideways scroll, a finger's targets, readable text", async ({
    page,
  }) => {
    await page.goto("./?summary-fixture");
    await expect(page.locator(".hud-summary")).toBeVisible();
    await expectFitsPhone(page, "match summary", [".hud-end"]);
  });
});

for (const [held, device] of [
  ["upright", PIXEL_8A_PORTRAIT],
  ["on its side", PIXEL_8A_LANDSCAPE],
] as const) {
  test.describe(`a touch phone held ${held}, its small buttons (#4487)`, () => {
    test.use(device);

    test("each weapon set is square and as tall as two bars and their gap; the chat icon is 28 px", async ({
      page,
    }) => {
      await phoneMatch(page, device.viewport, undefined, true);
      const health = await page.locator(".hud-bar-health").boundingBox();
      const energy = await page.locator(".hud-bar-energy").boundingBox();
      expect(health).not.toBeNull();
      expect(energy).not.toBeNull();
      if (health === null || energy === null) return;
      // Health and energy side by side (#4629), not over each other any more.
      expect(Math.abs(health.y - energy.y)).toBeLessThan(1);
      expect(health.width).toBeGreaterThanOrEqual(120);
      const gap = await page
        .locator(".hud-bars")
        .evaluate((bars) => parseFloat(getComputedStyle(bars).rowGap));
      const bars = 2 * health.height + gap;
      const sets = await page
        .locator(".hud .weapon-set")
        .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().toJSON() as Box));
      expect(sets).toHaveLength(4);
      for (const set of sets) {
        expect(set.height).toBeLessThanOrEqual(bars + 1);
        expect(set.height).toBeGreaterThanOrEqual(bars - 1);
        expect(Math.abs(set.width - set.height)).toBeLessThanOrEqual(1);
      }
      const icon = await page.locator(".chat-toggle").boundingBox();
      expect(icon).not.toBeNull();
      if (icon === null) return;
      expect(Math.abs(icon.width - 28)).toBeLessThanOrEqual(1);
      expect(Math.abs(icon.height - 28)).toBeLessThanOrEqual(1);
    });
  });
}

// Open in an 8v8, the party window keeps clear of the screen's centre,
// where your own character stands, in either direction (#4645).
for (const phone of [
  { width: 390, height: 844 },
  { width: 360, height: 780 },
]) {
  test.describe(`a ${String(phone.width)}x${String(phone.height)} touch phone's open party window (#4645)`, () => {
    test.use({ ...PIXEL_8A_PORTRAIT, viewport: phone });

    for (const dir of ["ltr", "rtl"] as const) {
      test(`misses your character at the centre, ${dir}`, async ({ page }) => {
        await phoneMatch(page, phone, { size: 8, map: "ember-pits" }, true);
        await page.evaluate((value) => {
          document.documentElement.dir = value;
        }, dir);
        await page.locator(".party-toggle").click();
        const panel = page.locator(".party-window");
        await expect(panel.locator(".party-row")).toHaveCount(8);
        const box = await panel.boundingBox();
        expect(box, "the open party window has a box").not.toBeNull();
        if (box === null) return;
        const centre = phone.width / 2;
        const clear = box.x >= centre + 24 || box.x + box.width <= centre - 24;
        expect(clear, `the window spans x ${String(box.x)}..${String(box.x + box.width)}`).toBe(
          true,
        );
      });
    }

    // That narrow window still names everyone, bots included and told
    // apart: four characters of each name and its ellipsis, even beside ten arrows
    // and a row of effect marks, which never cover it (#4649).
    test("shows four characters of every name", async ({ page }) => {
      await phoneMatch(page, phone, { size: 8, map: "ember-pits" }, true);
      await page.locator(".party-toggle").click();
      const rows = page.locator(".party-window .party-row");
      await expect(rows).toHaveCount(8);
      // The worst a row shows in a match, set and measured in one task, so
      // no frame repaints it in between.
      const measured = await rows.evaluateAll((elements) =>
        elements.map((row) => {
          const name = row.querySelector<HTMLElement>(".party-row-name");
          const pips = row.querySelector<HTMLElement>(".vital-pips");
          const marks = row.querySelector<HTMLElement>(".effect-marks");
          if (name === null || pips === null || marks === null) return undefined;
          pips.hidden = false;
          pips.textContent = "‹".repeat(10);
          marks.replaceChildren(
            ...["enchantment", "hex", "condition", "hex"].map((mark) => {
              const node = document.createElement("span");
              node.className = `effect-mark is-${mark}`;
              return node;
            }),
          );
          const probe = document.body.appendChild(document.createElement("span"));
          probe.style.cssText = "position:absolute;visibility:hidden;white-space:pre";
          probe.style.font = getComputedStyle(name).font;
          probe.textContent = `${name.innerText.slice(0, 4)}…`;
          const fourAndEllipsis = probe.getBoundingClientRect().width;
          probe.remove();
          const box = name.getBoundingClientRect();
          const others = [pips, marks].map((other) => other.getBoundingClientRect());
          const clear = others.every(
            ({ left, right }) => right <= box.left + 0.5 || left >= box.right - 0.5,
          );
          const spans = [box, ...others]
            .map(({ left, right }) => `${left.toFixed(1)}..${right.toFixed(1)}`)
            .join(", ");
          const chip = row.querySelector<HTMLElement>(".party-row-bot");
          const chipShown = chip !== null && chip.getBoundingClientRect().width > 0;
          return {
            name: name.innerText,
            bot: chip?.hidden === false,
            width: box.width,
            fourAndEllipsis,
            clear,
            spans,
            chipShown,
          };
        }),
      );
      for (const row of measured) {
        expect(row, "a party row has a name, arrows and marks").toBeDefined();
        if (row === undefined) continue;
        const { name, width, fourAndEllipsis, clear, spans, chipShown } = row;
        expect(width, `${name} is ${String(width)} px wide`).toBeGreaterThanOrEqual(
          Math.floor(fourAndEllipsis),
        );
        expect(clear, `arrows or marks cover ${name} (name, arrows, marks: ${spans})`).toBe(true);
        expect(chipShown, `${name} shows the bot chip`).toBe(false);
      }
      // The start every bot shares is left out, so those four characters
      // tell each bot apart.
      const bots = measured.filter((row) => row?.bot === true).map((row) => row?.name.slice(0, 4));
      expect(bots.length, "the party has bots").toBeGreaterThan(1);
      expect(new Set(bots).size, `the bots read ${bots.join(", ")}`).toBe(bots.length);
    });
  });
}
