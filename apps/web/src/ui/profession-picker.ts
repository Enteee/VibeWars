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

/** Room kept clear between an open grid and the window's sides, in px. */
const GRID_MARGIN = 8;

/**
 * How far to move a grid at `left`, `width` wide, so it lies inside
 * `[margin, viewport - margin]`: 0 where it fits, and one wider than that
 * keeps to the start margin (#4342). Left to right; mirror it for RTL.
 */
export function gridShift(left: number, width: number, viewport: number, margin: number): number {
  if (left < margin || width > viewport - 2 * margin) {
    return margin - left;
  }
  return Math.min(0, viewport - margin - (left + width));
}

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
    // Built afresh on every open, from the pair as it is then.
    grid.replaceChildren();
    grid.style.setProperty("--profession-grid-shift", "");
    opener.setAttribute("aria-expanded", "false");
    document.removeEventListener("pointerdown", onOutside, { capture: true });
    window.removeEventListener("resize", close);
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
    grid.hidden = false;
    // Kept inside the window: a field mid-screen on a phone would open it past the edge (#4342).
    // Where it lies with the page unscrolled: until it is moved, the page may scroll sideways to it.
    const box = grid.getBoundingClientRect();
    const left = box.left + window.scrollX;
    const viewport = document.documentElement.clientWidth;
    const shift =
      document.documentElement.dir === "rtl"
        ? -gridShift(viewport - (left + box.width), box.width, viewport, GRID_MARGIN)
        : gridShift(left, box.width, viewport, GRID_MARGIN);
    grid.style.setProperty("--profession-grid-shift", `${String(shift)}px`);
    opener.setAttribute("aria-expanded", "true");
    document.addEventListener("pointerdown", onOutside, { capture: true });
    // Measured once: a resize or a turned phone closes it, and the opener measures afresh.
    window.addEventListener("resize", close);
    (grid.querySelector<HTMLElement>(".is-current") ?? grid.querySelector("button"))?.focus();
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
