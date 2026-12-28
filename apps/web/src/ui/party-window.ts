import { PET_ATTACK_SECONDS, type CompanionMode } from "@vibewars/game-core";
import type { ArmedAttackSnapshot, MatchSnapshot, PlayerSnapshot } from "@vibewars/game-session";

import { skillName } from "../i18n/game-names.js";
import { t, type MessageKey } from "../i18n/index.js";
import { botTagElement } from "./bot-tag.js";
import {
  SIGNET_ROW_PX,
  guildTagElement,
  heroRankElement,
  setGuildTag,
  setHeroRank,
  setSignet,
  signetElement,
} from "./player-label.js";
import { createProfessionGlyph, professionLabel } from "./character-preview.js";
import { setHidden } from "./dom-write.js";
import { healthTint, paintHealthTint, type HealthTint } from "./health-tint.js";
import {
  lostHealthPercent,
  targetHealthPercent,
  targetProfessions,
  type Professions,
} from "./hud.js";
import { skillIcon } from "./icons.js";
import { pipsElement, renderPips } from "./pips.js";
import {
  effectMarks,
  effectMarksElement,
  renderEffectMarks,
  type EffectMark,
} from "./effect-marks.js";

/**
 * The party window (#1055, docs/art/art-direction.md "Party window"): your
 * team's health at a glance, right middle, you first. A click on a row
 * targets that member. No energy, as GW1. Of the creatures (#1052), only
 * your own companion is listed, under you, with its Guard, Fight and Heel
 * buttons (#1110), and the pet attack its next blow is armed with (#1167).
 */

/** Past this many rows, they go compact: name and bar on one line. */
export const FULL_ROWS = 8;

/** One member's row, as the window paints it. */
export interface PartyRow {
  readonly id: string;
  readonly name: string;
  /**
   * The words at the start of the name that every bot in the party shares
   * (#4649), as a lobby names its bots after one team's builds; a phone
   * leaves them out, so the bots stay told apart. Empty for none.
   */
  readonly shared: string;
  /** Just before the name, kept whole when the name is cut short (#2805); undefined for none. */
  readonly signet: number | undefined;
  /** After the name, kept whole when the name is cut short (#1406). */
  readonly guildTag: string | undefined;
  /** After the tag (#2702); 0 for none. */
  readonly heroRank: number;
  /** As the target frame shows them (#4520); undefined for none. */
  readonly professions: Professions | undefined;
  /** A lobby's bot (#1194): its name wears the BOT tag. */
  readonly bot: boolean;
  readonly self: boolean;
  readonly dead: boolean;
  /** Whole seconds until it is back (#3367), after the name; undefined alive, or never back. */
  readonly respawnIn: number | undefined;
  readonly targeted: boolean;
  /** How full the bar is, 0 … 100; 0 when dead. Never shown as a number (#4629). */
  readonly fill: number;
  readonly tint: HealthTint | null;
  readonly pips: number;
  /** GW1's effect marks at the bar's right end (#4629); none when dead. */
  readonly marks: readonly EffectMark[];
  /** Your companion's mode, lit on its row (#1110); undefined on a person's row. */
  readonly companionMode: CompanionMode | undefined;
  /** The pet attack your companion's next blow carries (#1167); undefined when none. */
  readonly armedAttack: ArmedAttackSnapshot | undefined;
}

/**
 * The whole words, and the space after them, that every one of `names`
 * starts with, leaving each at least one word of its own; empty for fewer
 * than two names.
 */
export function sharedLead(names: readonly string[]): string {
  const [first, ...rest] = names.map((name) => name.split(" "));
  if (first === undefined || rest.length === 0) {
    return "";
  }
  let count = 0;
  while (
    [first, ...rest].every((words) => count < words.length - 1 && words[count] === first[count])
  ) {
    count++;
  }
  return count === 0 ? "" : `${first.slice(0, count).join(" ")} `;
}

function partyRow(player: PlayerSnapshot, self: PlayerSnapshot, lead: string): PartyRow {
  return {
    id: player.sessionId,
    name: player.name,
    shared: player.bot ? lead : "",
    signet: player.signet,
    guildTag: player.guildTag,
    heroRank: player.heroRank,
    professions: targetProfessions(player),
    bot: player.bot,
    self: player.sessionId === self.sessionId,
    dead: player.dead,
    respawnIn: player.respawnIn ?? undefined,
    targeted: player.sessionId === self.targetSessionId,
    fill: player.dead ? 0 : targetHealthPercent(player),
    tint: player.dead ? null : healthTint(player.statuses.map((status) => status.id)),
    pips: player.healthPips,
    marks: player.dead ? [] : effectMarks(player.statuses),
    companionMode: player.creature?.mode ?? undefined,
    armedAttack: player.creature?.armedAttack ?? undefined,
  };
}

/**
 * How much of an armed pet attack's wait has run (#1167), 0 just armed
 * to 1 lapsing, at match clock `now`: the share its sweep darkens.
 */
export function armedSweep(armedAttack: ArmedAttackSnapshot, now: number): number {
  return Math.min(1, Math.max(0, 1 - (armedAttack.endsAt - now) / PET_ATTACK_SECONDS));
}

/**
 * Your team, you first, then your companion (#1110), then the others in
 * seat order; empty when you are alone with no pet, or spectating. With
 * `only`, as in the tutorial (#3221), nobody else is listed.
 *
 * A replay lists the team of whom it follows, `followed` (#6135), all in
 * seat order: a click on a row moves none of them.
 */
export function partyRows(
  snapshot: MatchSnapshot,
  only?: ReadonlySet<string>,
  followed?: string,
): readonly PartyRow[] {
  const selfId = followed ?? snapshot.selfSessionId;
  const self = snapshot.players.find((player) => player.sessionId === selfId);
  if (self === undefined) {
    return [];
  }
  const team = snapshot.players.filter(
    (player) => player.team === self.team && player.creature === undefined,
  );
  const others = team.filter((player) => player !== self);
  const companions = snapshot.players.filter(
    (player) => player.creature?.ownerId === self.sessionId && player.creature.mode !== null,
  );
  const members = (followed === undefined ? [self, ...companions, ...others] : team).filter(
    (player) => only === undefined || only.has(player.sessionId),
  );
  if (members.length === 1) {
    return [];
  }
  const lead = sharedLead(members.filter((player) => player.bot).map((player) => player.name));
  return members.map((player) => partyRow(player, self, lead));
}

export interface PartyWindow {
  /** The panel, for what it covers of the arena (#1424); no size while hidden. */
  readonly element: HTMLElement;
  /** Paint from this frame's snapshot; the DOM is touched only where a row changed. */
  update(snapshot: MatchSnapshot, followed?: string): void;
  dispose(): void;
}

/** A member's row elements, made once and reused while they stay (ADR-0030). */
interface RowElements {
  /** What sits in the panel: the row, or a companion's row and its buttons. */
  readonly element: HTMLElement;
  readonly row: HTMLButtonElement;
  readonly professions: HTMLElement;
  readonly signet: HTMLImageElement;
  /** The name's shared start (#4649), and the rest of it. */
  readonly lead: HTMLElement;
  readonly own: HTMLElement;
  readonly guildTag: HTMLElement;
  readonly heroRank: HTMLElement;
  readonly botTag: HTMLElement;
  readonly bar: HTMLElement;
  readonly fill: HTMLElement;
  readonly lost: HTMLElement;
  readonly pips: HTMLElement;
  readonly marks: HTMLElement;
  /** When a dead member is back (#3367), inside the bar after the name (#4629). */
  readonly respawn: HTMLElement;
  /** A companion's Guard, Fight and Heel buttons (#1110), by mode; empty on a person's row. */
  readonly commands: ReadonlyMap<CompanionMode, HTMLButtonElement>;
  /** A companion's armed pet attack (#1167): the icon and its sweep; `undefined` on a person's row. */
  readonly armed: { readonly root: HTMLElement; readonly icon: HTMLImageElement } | undefined;
  /** What was last painted, so an unchanged row costs nothing. */
  key: string;
}

function span(className: string, parent: HTMLElement): HTMLElement {
  const element = document.createElement("span");
  element.className = className;
  parent.appendChild(element);
  return element;
}

/** The armed pet attack's icon size, px: `.party-armed`'s in styles.css (#5258). */
const ARMED_ICON_PX = 24;

/** The modes a companion's row offers, in its buttons' order (#1110). */
const COMMANDS: readonly { readonly mode: CompanionMode; readonly label: MessageKey }[] = [
  { mode: "guard", label: "partyWindow.guard" },
  { mode: "fight", label: "partyWindow.fight" },
  { mode: "heel", label: "partyWindow.heel" },
];

/** Neither focusable nor taking focus on a press: the keyboard stays with the arena. */
function keepFocus(button: HTMLButtonElement): void {
  button.tabIndex = -1;
  button.addEventListener("mousedown", (event) => {
    event.preventDefault();
  });
}

function createRow(
  id: string,
  companion: boolean,
  onTarget: (sessionId: string) => void,
  onCommand: (creatureId: string, mode: CompanionMode) => void,
): RowElements {
  const row = document.createElement("button");
  row.type = "button";
  row.className = "party-row";
  row.dataset.member = id;
  // Targeting from the window must not take the keyboard away from the arena.
  keepFocus(row);
  row.addEventListener("click", () => {
    onTarget(id);
  });
  // Who, inside the bar (#4629): glyph and name at its left, the pips
  // and effect marks at its right, and no numbers.
  const bar = span("hud-bar party-health", row);
  const fill = span("hud-bar-fill", bar);
  const lost = span("hud-bar-lost", bar);
  const overlay = span("bar-overlay", bar);
  const header = span("bar-who party-row-header", overlay);
  const professions = span("party-row-professions", header);
  const signet = header.appendChild(signetElement(undefined, SIGNET_ROW_PX));
  const name = span("party-row-name", header);
  const lead = span("party-row-lead", name);
  const own = span("party-row-own", name);
  const guildTag = header.appendChild(guildTagElement());
  const heroRank = header.appendChild(heroRankElement());
  const botTag = header.appendChild(botTagElement("party-row-bot"));
  const respawn = span("party-row-respawn", header);
  const pips = overlay.appendChild(pipsElement());
  const marks = overlay.appendChild(effectMarksElement());
  const commands = new Map<CompanionMode, HTMLButtonElement>();
  let element: HTMLElement = row;
  let armed: RowElements["armed"];
  if (companion) {
    // Right of the bar; the sweep is its ::after, from `--armed` (styles.css).
    const root = span("party-armed", row);
    root.hidden = true;
    const icon = document.createElement("img");
    icon.alt = "";
    icon.width = ARMED_ICON_PX;
    icon.height = ARMED_ICON_PX;
    root.appendChild(icon);
    armed = { root, icon };
    // Buttons cannot nest in the row's button: they sit beside it, in one block.
    element = document.createElement("div");
    element.className = "party-companion";
    element.appendChild(row);
    const orders = span("party-commands", element);
    orders.setAttribute("role", "group");
    orders.setAttribute("aria-label", t("partyWindow.petOrders"));
    for (const { mode, label } of COMMANDS) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "party-command";
      button.dataset.mode = mode;
      button.textContent = t(label);
      keepFocus(button);
      button.addEventListener("click", () => {
        onCommand(id, mode);
      });
      orders.appendChild(button);
      commands.set(mode, button);
    }
  }
  return {
    element,
    row,
    professions,
    signet,
    lead,
    own,
    guildTag,
    heroRank,
    botTag,
    bar,
    fill,
    lost,
    pips,
    marks,
    respawn,
    commands,
    armed,
    key: "",
  };
}

function paintRow(
  elements: RowElements,
  row: PartyRow,
  player: PlayerSnapshot,
  now: number,
  watched: boolean,
): void {
  renderPips(elements.pips, row.pips);
  if (elements.armed !== undefined && row.armedAttack !== undefined) {
    // Every frame, but only a hundredth's change touches the DOM.
    const sweep = (Math.round(armedSweep(row.armedAttack, now) * 100) / 100).toFixed(2);
    if (elements.armed.root.style.getPropertyValue("--armed") !== sweep) {
      elements.armed.root.style.setProperty("--armed", sweep);
    }
  }
  const lost = lostHealthPercent(player);
  const key = JSON.stringify([row, lost]);
  if (elements.key === key) {
    return;
  }
  elements.key = key;
  const { professions } = row;
  const label =
    professions === undefined ? "" : professionLabel(professions.primary, professions.secondary);
  if (elements.professions.dataset.professions !== label) {
    elements.professions.dataset.professions = label;
    elements.professions.replaceChildren(
      ...(professions === undefined
        ? []
        : [createProfessionGlyph(professions.primary, professions.secondary)]),
    );
  }
  setSignet(elements.signet, row.signet, SIGNET_ROW_PX);
  elements.lead.textContent = row.shared;
  elements.own.textContent = row.name.slice(row.shared.length);
  setGuildTag(elements.guildTag, row.guildTag);
  setHeroRank(elements.heroRank, row.heroRank);
  elements.botTag.hidden = !row.bot;
  // A replay's click follows, and targets nobody (#6135).
  elements.row.title = watched
    ? row.name
    : row.self
      ? t("partyWindow.targetSelf")
      : t("partyWindow.target", { name: row.name });
  elements.row.classList.toggle("is-self", row.self);
  elements.row.classList.toggle("is-dead", row.dead);
  elements.row.classList.toggle("is-targeted", row.targeted);
  elements.respawn.textContent =
    row.respawnIn === undefined ? "" : String(Math.max(1, row.respawnIn));
  paintHealthTint(elements.bar, player);
  elements.fill.style.width = `${String(row.fill)}%`;
  elements.lost.style.width = `${String(lost)}%`;
  renderEffectMarks(elements.marks, row.marks);
  for (const [mode, button] of elements.commands) {
    const lit = mode === row.companionMode;
    button.classList.toggle("is-lit", lit);
    button.setAttribute("aria-pressed", String(lit));
  }
  if (elements.armed !== undefined) {
    const { root, icon } = elements.armed;
    root.hidden = row.armedAttack === undefined;
    if (row.armedAttack !== undefined) {
      icon.src = skillIcon(row.armedAttack.skillId, ARMED_ICON_PX);
      root.title = skillName(row.armedAttack.skillId);
    }
  }
}

/**
 * The window, in `parent`: hidden while there is no party to show. A
 * companion's buttons call `onCommand` (#1110).
 */
export function createPartyWindow(
  parent: HTMLElement,
  onTarget: (sessionId: string) => void,
  onCommand: (creatureId: string, mode: CompanionMode) => void,
  only?: ReadonlySet<string>,
): PartyWindow {
  // The dock spans the right edge and centres the panel in it, clamped
  // under the compass (styles.css).
  const dock = document.createElement("div");
  dock.className = "party-dock";
  const panel = document.createElement("div");
  panel.className = "party-window";
  panel.setAttribute("aria-label", t("partyWindow.party"));
  panel.hidden = true;
  dock.appendChild(panel);
  // A phone collapses the panel behind this (#3778, styles.css): a press
  // opens it, the next closes it. Hidden elsewhere, and never stored. It
  // keeps the keyboard in the arena, as a row does.
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "party-toggle";
  toggle.textContent = t("partyWindow.party");
  toggle.tabIndex = -1;
  let open = false;
  const setOpen = (value: boolean): void => {
    open = value;
    toggle.setAttribute("aria-expanded", String(value));
    dock.classList.toggle("is-open", value);
  };
  setOpen(false);
  toggle.addEventListener("mousedown", (event) => {
    event.preventDefault();
  });
  toggle.addEventListener("click", () => {
    setOpen(!open);
  });
  dock.appendChild(toggle);
  parent.appendChild(dock);
  const rows = new Map<string, RowElements>();
  let order = "";

  return {
    element: panel,
    update(snapshot, followed) {
      const party = partyRows(snapshot, only, followed);
      setHidden(panel, party.length === 0);
      panel.classList.toggle("is-compact", party.length > FULL_ROWS);
      const ids = new Set(party.map((row) => row.id));
      for (const [id, elements] of rows) {
        if (!ids.has(id)) {
          elements.element.remove();
          rows.delete(id);
        }
      }
      for (const row of party) {
        const player = snapshot.players.find((candidate) => candidate.sessionId === row.id);
        if (player === undefined) {
          continue;
        }
        let elements = rows.get(row.id);
        if (elements === undefined) {
          elements = createRow(row.id, row.companionMode !== undefined, onTarget, onCommand);
          rows.set(row.id, elements);
        }
        paintRow(elements, row, player, snapshot.elapsedSeconds, followed !== undefined);
      }
      const nextOrder = party.map((row) => row.id).join(" ");
      if (nextOrder !== order) {
        order = nextOrder;
        panel.replaceChildren(
          ...party.flatMap((row) => {
            const elements = rows.get(row.id);
            return elements === undefined ? [] : [elements.element];
          }),
        );
      }
    },
    dispose() {
      dock.remove();
      rows.clear();
    },
  };
}
