import { PROFESSIONS, type ProfessionId } from "@vibewars/game-core";

import { attributeName, professionName } from "../i18n/game-names.js";
import { t, type MessageKey } from "../i18n/index.js";
import { professionIcon } from "./icons.js";
import { button, h } from "./kit.js";

/**
 * The Primary and Secondary profession pickers (#568, #4325): the
 * Character Builder's, and the cosmetics preview's. Each is a button with
 * the chosen profession's icon and name, which opens a grid of every
 * profession it may be, never the other picker's. Esc, a click outside,
 * or the button again closes it.
 */

/** Words under a cell: the builder's "keeps N of M skills", `loss` when it drops any. */
export interface ProfessionNote {
  readonly text: string;
  readonly loss: boolean;
}

/** One cell of a picker's grid. */
export interface ProfessionCell {
  /** `undefined` is the secondary's "(none)". */
  readonly id: ProfessionId | undefined;
  readonly name: string;
  /** The attributes it brings, by name; a primary's own attribute starred. */
  readonly attributes: readonly string[];
  readonly note: ProfessionNote | undefined;
  readonly current: boolean;
}

export interface ProfessionPickerOptions {
  readonly primary: ProfessionId;
  readonly secondary: ProfessionId | undefined;
  /** Whether the secondary may be "(none)". */
  readonly secondaries: "none-allowed" | "required";
  /** What picking the pair `primary`/`secondary` would mean, said under its cell. */
  readonly note?: (
    primary: ProfessionId,
    secondary: ProfessionId | undefined,
  ) => ProfessionNote | undefined;
  /** A cell other than the current one was picked: the pair it makes. */
  readonly onPick: (primary: ProfessionId, secondary: ProfessionId | undefined) => void;
}

export interface ProfessionPicker {
  /** Show `primary`/`secondary` as picked, telling no one. */
  set(primary: ProfessionId, secondary: ProfessionId | undefined): void;
}

const PROFESSION_IDS = Object.keys(PROFESSIONS) as ProfessionId[];

/**
 * The cells of the `which` picker, with `primary`/`secondary` picked:
 * every profession but the other picker's, the secondary's "(none)"
 * first when it is allowed, each with what it brings.
 */
export function professionCells(
  which: "primary" | "secondary",
  { primary, secondary, secondaries, note }: Omit<ProfessionPickerOptions, "onPick">,
): ProfessionCell[] {
  const cell = (id: ProfessionId | undefined): ProfessionCell => {
    const attributes =
      id === undefined
        ? []
        : PROFESSIONS[id].attributes
            // A secondary brings everything but its primary attribute.
            .filter((attribute) => which === "primary" || !attribute.isPrimary)
            .map((attribute) => `${attributeName(attribute.id)}${attribute.isPrimary ? " ★" : ""}`);
    return {
      id,
      name: id === undefined ? t("buildEditor.noProfession") : professionName(id),
      attributes,
      note:
        which === "primary"
          ? id === undefined
            ? undefined
            : note?.(id, secondary)
          : note?.(primary, id),
      current: (which === "primary" ? primary : secondary) === id,
    };
  };
  const other = which === "primary" ? secondary : primary;
  const ids = PROFESSION_IDS.filter((id) => id !== other);
  const none = which === "secondary" && secondaries === "none-allowed";
  return [...(none ? [cell(undefined)] : []), ...ids.map(cell)];
}

/** The words of the `which` profession picker. */
const PICKER_TEXT: Readonly<
  Record<
    "primary" | "secondary",
    { readonly label: MessageKey; readonly opener: MessageKey; readonly grid: MessageKey }
  >
> = {
  primary: {
    label: "buildEditor.primary",
    opener: "buildEditor.primaryProfession",
    grid: "buildEditor.choosePrimary",
  },
  secondary: {
    label: "buildEditor.secondary",
    opener: "buildEditor.secondaryProfession",
    grid: "buildEditor.chooseSecondary",
  },
};

/** How far an open grid stays from the window's sides, in px (#4342). */
const GRID_MARGIN = 8;

/**
 * The shift, in px along the inline axis, that brings a grid at `left`,
 * `width` wide, inside `[margin, viewport - margin]` (#4342). A grid too
 * wide for that keeps its start at the start margin. Physical: a
 * right-to-left caller passes its distance from the right edge and negates.
 */
export function gridShift(left: number, width: number, viewport: number, margin: number): number {
  const start = margin - left;
  const end = viewport - margin - (left + width);
  if (start > 0 || width > viewport - 2 * margin) {
    return start;
  }
  return Math.min(0, end);
}

/** The two pickers, appended to `host`, showing `options`' pair until `set` says otherwise. */
export function mountProfessionPicker(
  host: HTMLElement,
  options: ProfessionPickerOptions,
): ProfessionPicker {
  let shown = { primary: options.primary, secondary: options.secondary };
  const cells = (which: "primary" | "secondary"): ProfessionCell[] =>
    professionCells(which, { ...options, ...shown });
  const primary = professionField("primary", cells, (id) => {
    if (id !== undefined) {
      options.onPick(id, shown.secondary);
    }
  });
  const secondary = professionField("secondary", cells, (id) => {
    options.onPick(shown.primary, id);
  });
  host.append(primary.element, secondary.element);
  const set = (next: ProfessionId, nextSecondary: ProfessionId | undefined): void => {
    shown = { primary: next, secondary: nextSecondary };
    primary.update(next);
    secondary.update(nextSecondary);
  };
  set(shown.primary, shown.secondary);
  return { set };
}

function professionField(
  which: "primary" | "secondary",
  cells: (which: "primary" | "secondary") => readonly ProfessionCell[],
  onChange: (value: ProfessionId | undefined) => void,
): { readonly element: HTMLElement; update(selected: ProfessionId | undefined): void } {
  const text = PICKER_TEXT[which];
  const wrapper = h("div", "editor-field editor-profession-field");
  wrapper.appendChild(h("span", "editor-label", t(text.label)));
  // Menus only: in the arena, colour means team.
  const icon = document.createElement("img");
  icon.className = "profession-icon";
  icon.alt = "";
  const name = h("span", "editor-profession-name");
  const opener = button("", "editor-profession", () => {
    if (grid.hidden) {
      open();
    } else {
      close();
    }
  });
  opener.dataset.which = which;
  opener.setAttribute("aria-haspopup", "dialog");
  opener.setAttribute("aria-expanded", "false");
  opener.setAttribute("aria-label", t(text.opener));
  opener.append(icon, name);
  const grid = h("div", "profession-grid");
  grid.setAttribute("role", "dialog");
  grid.setAttribute("aria-label", t(text.grid));
  grid.hidden = true;
  wrapper.append(opener, grid);

  const onOutside = (event: PointerEvent): void => {
    if (event.target instanceof Node && !wrapper.contains(event.target)) {
      close();
    }
  };
  const close = (): void => {
    grid.hidden = true;
    shiftTo(0);
    // Built afresh on every open, from the pair as it is then.
    grid.replaceChildren();
    opener.setAttribute("aria-expanded", "false");
    document.removeEventListener("pointerdown", onOutside, { capture: true });
    window.removeEventListener("resize", onResize);
  };
  // A phone fires resize as its URL bar slides away on scroll or its keyboard
  // shows: only a change of width, a rotation, closes it.
  let openWidth = 0;
  const onResize = (): void => {
    if (document.documentElement.clientWidth !== openWidth) {
      close();
    }
  };
  let shift = 0;
  const shiftTo = (px: number): void => {
    shift = px;
    grid.style.setProperty("--profession-grid-shift", px === 0 ? "" : `${String(px)}px`);
  };
  // Kept inside the window: a field mid-screen on a phone would run it off
  // the edge. Laid out even once past it, a phone widens the page to it and
  // keeps it wide, so it is never measured there: shown first at the window's
  // edge on its own side, where nothing it holds can reach past, and moved in
  // from that. Measured against the page's width, not innerWidth.
  const preplace = (rtl: boolean): void => {
    let holder = wrapper;
    while (holder.parentElement !== null && getComputedStyle(holder).position === "static") {
      holder = holder.parentElement;
    }
    const box = holder.getBoundingClientRect();
    const viewport = document.documentElement.clientWidth;
    shiftTo(rtl ? viewport - GRID_MARGIN - box.right : GRID_MARGIN - box.left);
  };
  const place = (rtl: boolean): void => {
    const rect = grid.getBoundingClientRect();
    // Where it opens unshifted, and with no scroll.
    const left = rect.left - shift + scrollX;
    const viewport = document.documentElement.clientWidth;
    shiftTo(
      rtl
        ? -gridShift(viewport - (left + rect.width), rect.width, viewport, GRID_MARGIN)
        : gridShift(left, rect.width, viewport, GRID_MARGIN),
    );
  };
  const open = (): void => {
    grid.replaceChildren(
      ...cells(which).map((choice) => {
        const cell = button("", "profession-cell", () => {
          close();
          opener.focus();
          if (!choice.current) {
            onChange(choice.id);
          }
        });
        cell.dataset.profession = choice.id ?? "none";
        cell.classList.toggle("is-current", choice.current);
        if (choice.current) {
          cell.setAttribute("aria-current", "true");
        }
        const head = h("span", "profession-cell-head");
        if (choice.id !== undefined) {
          const glyph = document.createElement("img");
          glyph.className = "profession-icon";
          glyph.alt = "";
          glyph.src = professionIcon(choice.id);
          head.appendChild(glyph);
        }
        head.appendChild(h("span", "profession-cell-name", choice.name));
        cell.appendChild(head);
        if (choice.attributes.length > 0) {
          cell.appendChild(h("span", "profession-cell-attributes", choice.attributes.join(" · ")));
        }
        if (choice.note !== undefined) {
          const note = h("span", "profession-cell-keeps", choice.note.text);
          note.classList.toggle("is-loss", choice.note.loss);
          cell.appendChild(note);
        }
        return cell;
      }),
    );
    const rtl = getComputedStyle(grid).direction === "rtl";
    preplace(rtl);
    grid.hidden = false;
    place(rtl);
    opener.setAttribute("aria-expanded", "true");
    document.addEventListener("pointerdown", onOutside, { capture: true });
    // A rotated or narrowed window closes it, and the button re-measures.
    openWidth = document.documentElement.clientWidth;
    window.addEventListener("resize", onResize);
    (grid.querySelector<HTMLElement>(".is-current") ?? grid.querySelector("button"))?.focus();
    // Again: bringing the focused cell into view can scroll what holds the field.
    place(rtl);
  };
  grid.addEventListener("keydown", (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      // The grid's, not the editor's: Esc here closes it and nothing else.
      event.preventDefault();
      event.stopPropagation();
      close();
      opener.focus();
    }
  });

  return {
    element: wrapper,
    update(selected) {
      const shown =
        selected === undefined ? t("buildEditor.noProfession") : professionName(selected);
      if (name.textContent !== shown) {
        name.textContent = shown;
      }
      opener.dataset.value = selected ?? "none";
      if (selected === undefined) {
        icon.hidden = true;
        return;
      }
      icon.hidden = false;
      const src = professionIcon(selected);
      if (icon.getAttribute("src") !== src) {
        icon.src = src;
      }
    },
  };
}
