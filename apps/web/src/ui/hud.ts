import {
  FLAG_MORALE_BOOST,
  FLAG_STAND_ID,
  flagTeamOf,
  relicTeamOf,
  switchIdOf,
  breakableIdOf,
  isCallable,
  getSkill,
  POINT_TICK_SECONDS,
  maxHealthLossOfStatusIds,
  neededWeaponText,
  type ActivationRejection,
  type ChainRole,
  PRIEST_WAVE_SECONDS,
  CAPTURE_WAVE_SECONDS,
  STAND_HOLD_SECONDS,
  STATUS_DEFINITIONS,
  type MatchMode,
  type ProfessionId,
  type Segment,
  type StandState,
  type StatusId,
} from "@vibewars/game-core";
import type { CastRefusedMessage } from "@vibewars/game-protocol";
import type {
  CombatMessage,
  MatchSnapshot,
  PlayerSnapshot,
  SkillSlot,
  SlotRecharge,
} from "@vibewars/game-session";

import { itemName, skillName } from "../i18n/game-names.js";
import { formatNumber, t, type MessageKey } from "../i18n/index.js";
import type { KeyLabeller } from "../input/key-labels.js";
import { SKILL_ACTIONS, actionLabel, codeLabel, type Keymap } from "../input/keymap.js";
import { THIRD_TEAM_MARK, markedForTeam, teamColour, teamSide } from "../render/arena-snapshot.js";
import type { RenderableBreakable } from "../render/breakable-objects.js";
import type { LinkedTarget, RenderableSwitch } from "../render/flag-objects.js";
import type { SwitchTargetKind } from "../render/switch-link.js";
import { botTagElement } from "./bot-tag.js";
import { createProfessionGlyph, cssColour, professionLabel } from "./character-preview.js";
import { paintHealthTint } from "./health-tint.js";
import {
  attackingIcon,
  chainMarkIcon,
  helpIcon,
  isEliteSkill,
  leaveIcon,
  settingsIcon,
  skillBadgeHtml,
  skillIcon,
  skillIconHtml,
  soundIcon,
  weaponIcon,
} from "./icons.js";
import {
  createEffectsMonitor,
  type EffectCaster,
  effectRows,
  maintainedRows,
  type EffectRow,
  type EffectsMonitor,
} from "./effects-monitor.js";
import { percent, setHidden, setStyle, setText } from "./dom-write.js";
import { iconButton, TOPBAR_FOLD_GLYPH } from "./kit.js";
import { energyLabel, overcastBandElement, renderOvercastBand } from "./overcast-band.js";
import { pipsElement, renderPips } from "./pips.js";
import { preMatchLine } from "./pre-match-line.js";
import { closeTopbarPopover, refocusVia } from "./topbar-popover.js";
import {
  SIGNET_ROW_PX,
  bodyName,
  setSignet,
  signedNameElement,
  signetElement,
  type SignedLine,
} from "./player-label.js";
import { paintRecharge, prefersReducedMotion } from "./recharge-overlay.js";
import {
  castFailures,
  castFill,
  flashSlot,
  outOfRange,
  ownCompanion,
  adrenalineFading,
  adrenalineFill,
  adrenalineGaugeHtml,
  paintAdrenalineFill,
  paintCastFill,
  paintKnockdown,
  midAction,
  slotAffordable,
  silenced,
  wrongWeapon,
} from "./skill-slot-state.js";
import { createSlotTooltips, type SlotTooltips } from "./slot-tooltip.js";
import { echoStripHtml, paintEchoStrip } from "./echo-strip.js";
import { describeWords } from "../i18n/describe-words.js";

/**
 * The player's heads-up display: health/energy, skill bar, and status
 * readout.
 *
 * Plain DOM, not Phaser (brief §21: "use normal HTML/CSS UI where that is
 * superior"). Bars and buttons are exactly what the DOM is good at, and
 * keeping them out of the canvas means they stay crisp, accessible, and
 * styleable without touching the renderer.
 */

export interface HudElements {
  /** Your block, bottom centre (#1042): hint, message, effects, bars, skill bar. */
  readonly root: HTMLElement;
  /** Morale and gear, health and energy: from its top down, the HUD hides the arena. */
  readonly bars: HTMLElement;
  /**
   * Top centre (#1042): the scoreboard and the target frame under it; down
   * to its bottom, the HUD hides the arena.
   */
  readonly top: HTMLElement;
  /** Your health bar, tinted by your worst degeneration (#807). */
  readonly healthRow: HTMLElement;
  readonly healthFill: HTMLElement;
  /** The greyed end of the bar: maximum health a deep wound took (#764). */
  readonly healthLost: HTMLElement;
  readonly healthText: HTMLElement;
  /** Net regeneration or degeneration arrows in the bar (#504). */
  readonly healthPips: HTMLElement;
  /** Your morale next to the health bar (#843): "−15%", "+10%"; hidden at 0. */
  readonly morale: HTMLElement;
  /** GW1's Drop button above the health bar (#1225): shown while you carry a flag or relic (#1374). */
  readonly dropBundle: HTMLButtonElement;
  readonly energyFill: HTMLElement;
  /** Overcast's grey band at the energy bar's right end (#461). */
  readonly energyOvercast: HTMLElement;
  readonly energyText: HTMLElement;
  readonly energyPips: HTMLElement;
  readonly gearText: HTMLElement;
  /** The skill bar's row: the weapon-set slots go first in it (#489). */
  readonly skillRow: HTMLElement;
  /** Your statuses as icons with draining bars (#834); `dispose` it with the HUD. */
  readonly effects: EffectsMonitor;
  /**
   * The match clock of the latest snapshot, and `performance.now()` when
   * it arrived: the effects count down between snapshots from it.
   */
  clock: { matchSeconds: number; arrivedMs: number };
  readonly skillBar: HTMLElement;
  /** The skill bar's hover tooltips (#485); `dispose` it with the HUD. */
  readonly slotTips: SlotTooltips;
  /** One line above your bars, for why a key did nothing. */
  readonly message: HTMLElement;
  readonly targetPanel: HTMLElement;
  /** Whether the target frame shows with nothing targeted: "no target". */
  readonly showsNoTarget: boolean;
  /** The target's statuses, as your own monitor shows them (#835). */
  readonly targetEffects: EffectsMonitor;
  /** The target's primary and secondary profession icons, before its name (#281). */
  readonly targetProfessions: HTMLElement;
  /** The target's signet (#2819), hidden for a bot, creature or nothing. */
  readonly targetSignet: HTMLImageElement;
  /** The bits it shows, so an unchanged one touches nothing. */
  targetSignetShown: number | undefined;
  /** The target's name, or "no target", in the panel's header. */
  readonly targetText: HTMLElement;
  /** Whom your team's Ghostly Hero follows, or that it stays (#1377). */
  readonly targetLeader: HTMLElement;
  /** The BOT tag after a lobby bot's name (#1194); hidden for anyone else. */
  readonly targetBot: HTMLElement;
  /** The target's health bar (#484), labelled with its percentage. */
  readonly targetHealth: HTMLElement;
  readonly targetHealthFill: HTMLElement;
  readonly targetHealthLost: HTMLElement;
  readonly targetHealthText: HTMLElement;
  readonly targetHealthPips: HTMLElement;
  /** Your dagger chain mark on the target, right of its health (#916). */
  readonly targetChain: HTMLImageElement;
  /** What the target is casting (#484): icon (#727), badge, name and a filling bar. */
  readonly targetCast: HTMLElement;
  readonly targetCastIcon: HTMLImageElement;
  readonly targetCastBadge: HTMLElement;
  readonly targetCastName: HTMLElement;
  readonly targetCastFill: HTMLElement;
  /** Crossed swords and "attacking", shown while self attacks the target (#160). */
  readonly attacking: HTMLElement;
  /** "Invulnerable 0:04" while a shrine raise protects the target (#1233). */
  readonly targetInvulnerable: HTMLElement;
  /** The count and clock, and beside them the foes' pips (#881). */
  readonly scoreboard: HTMLElement;
  readonly scoreboardText: HTMLElement;
  readonly enemies: HTMLElement;
  /** Before the match starts, who it waits for or when it starts, under the scoreboard (#3818). */
  readonly preMatch: HTMLElement;
  /** While you are dead, when you are back, under the scoreboard (#3367). */
  readonly respawn: HTMLElement;
  /** A Guild Battle's flag carriers under the scoreboard, a line a flag (#1226), or a Relic Run's relics (#1374). */
  readonly carriers: HTMLElement;
  /** The end of a match, one column (#3563): the end line, `result`, the summary. */
  readonly end: HTMLElement;
  readonly result: HTMLElement;
  /** The match's buttons, top right (#454): ☰ and the menu it drops (#3923). */
  readonly controls: HTMLElement;
  /** ☰, which opens and shuts `menu`; `attachHudMenu` drives the two. */
  readonly menuToggle: HTMLButtonElement;
  /** The list under ☰: Leave Queue in a warmup, leave, mute, Help, Options, fullscreen and music, in that order. */
  readonly menu: HTMLElement;
  /** Leave Queue (#4416), the list's first row while a warmup's queue may be left; `attachWarmup` shows it. */
  readonly leaveQueue: HTMLButtonElement;
  /** Sound on or off (#112); `renderMute` keeps it showing which. */
  readonly mute: HTMLButtonElement;
  /** Opens the jukebox (#372), showing whether the music is muted. */
  readonly music: HTMLButtonElement;
  /** Leave the match, after a yes (#160): Esc cancels an attack now. */
  readonly leave: HTMLElement;
  /** Opens Help, the player docs, over the running match (#1257). */
  readonly help: HTMLButtonElement;
  /** Opens Options over the running match (#454). */
  readonly options: HTMLButtonElement;
  /** Fullscreen on and off (#454). */
  readonly fullscreen: HTMLButtonElement;
}

/** A signet's size in the target frame, beside its larger name (#2819), px. */
const SIGNET_TARGET_PX = 14;

function element(tag: string, className: string, parent: HTMLElement): HTMLElement {
  const node = document.createElement(tag);
  node.className = className;
  parent.appendChild(node);
  return node;
}

/**
 * Label the skill slots' hotkeys from `keymap`: once by code when the
 * HUD is drawn, and again once the keyboard's layout is known.
 */
export function renderKeyLabels(
  hud: HudElements,
  keymap: Keymap,
  label: KeyLabeller = codeLabel,
): void {
  hud.skillBar.querySelectorAll(".hud-skill-key").forEach((node, index) => {
    const action = SKILL_ACTIONS[index];
    node.textContent = action === undefined ? "" : actionLabel(keymap, action, label, true);
  });
}

/**
 * The HUD, in `parent`. `onEndUpkeep` ends an enchantment you maintain,
 * double-clicked in your effects monitor (#838); `onCall` calls your
 * target for your team, clicked on the target frame (#2737). Without
 * `inMatch`, as in the tutorial (#3221), the scoreboard and the carrier
 * lines never show (#4631: its relic is no Relic Run), and
 * the target frame only while there is a target (#3222): an empty one
 * covered the teleporter's pad.
 */
export function createHud(
  parent: HTMLElement,
  onEndUpkeep: (targetId: string, statusId: StatusId) => void,
  onDropBundle: () => void,
  onCall: () => void,
  inMatch = true,
): HudElements {
  const root = element("div", "hud", parent);

  // Top centre, as GW1 (#1042): score and clock, away from the skill bar,
  // so a glance for "am I winning" never competes with a glance for "what
  // can I cast"; the target frame under them.
  const top = element("div", "hud-top", parent);
  const scoreboard = element("div", "hud-scoreboard", top);
  scoreboard.hidden = !inMatch;
  const scoreboardText = element("span", "hud-scoreboard-text", scoreboard);
  const enemies = element("span", "hud-enemies", scoreboard);
  const preMatch = element("div", "hud-pre-match", top);
  preMatch.setAttribute("role", "status");
  preMatch.hidden = true;
  const respawn = element("div", "hud-respawn", top);
  respawn.setAttribute("role", "status");
  respawn.hidden = true;
  const carriers = element("div", "hud-carriers", top);
  carriers.hidden = !inMatch;
  const end = element("div", "hud-end", parent);
  const result = element("div", "hud-result", end);
  // The result is announced (#4090); the running score is not, it changes too often.
  result.setAttribute("role", "status");
  result.style.display = "none";
  // Top right (#454), folded into one ☰ (#3923): the arena keeps the room,
  // and M and F10 still mute and leave without it. Each row is its icon
  // and its name, so the list needs no tooltips.
  const controls = element("div", "hud-controls", parent);
  const menuToggle = controls.appendChild(document.createElement("button"));
  menuToggle.type = "button";
  menuToggle.className = "hud-menu-toggle";
  menuToggle.textContent = TOPBAR_FOLD_GLYPH;
  menuToggle.setAttribute("aria-label", t("hud.menu"));
  menuToggle.setAttribute("aria-haspopup", "true");
  menuToggle.setAttribute("aria-expanded", "false");
  const menu = element("div", "hud-menu", controls);
  menu.hidden = true;
  const row = (className: string, label: string, icon = ""): HTMLButtonElement => {
    const node = menu.appendChild(iconButton(className, label, icon));
    element("span", "hud-menu-label", node).textContent = label;
    return node;
  };
  // A warmup's queue (#4416), above leave: the queue's ring is its icon.
  const leaveQueue = menu.appendChild(document.createElement("button"));
  leaveQueue.type = "button";
  leaveQueue.className = "hud-leave-queue";
  leaveQueue.setAttribute("aria-label", t("queue.leaveQueue"));
  leaveQueue.appendChild(queueRing());
  element("span", "hud-menu-label", leaveQueue).textContent = t("queue.leaveQueue");
  leaveQueue.hidden = true;
  const leave = element("div", "hud-leave", menu);
  const mute = row("hud-mute", t("hud.muteSounds"));
  const help = row("hud-help", t("hud.help"), helpIcon());
  help.setAttribute("aria-haspopup", "dialog");
  const options = row("hud-options", t("hud.options"), settingsIcon());
  options.setAttribute("aria-haspopup", "dialog");
  const fullscreen = row("hud-fullscreen", t("hud.fullscreen"));
  const music = row("hud-music", t("hud.music"));
  music.setAttribute("aria-haspopup", "dialog");

  // Three rows (#484): who, how hurt, and what they are casting. The cast
  // row keeps its space when empty, so the HUD never jumps; the effects
  // under it grow downward (#1042), so the health bar never moves.
  const targetPanel = element("div", "hud-target", top);
  // A click calls the target (#2737); a press keeps the keyboard with the
  // arena, as a party row does. An effect's icon or a button is its own.
  targetPanel.addEventListener("mousedown", (event) => {
    event.preventDefault();
  });
  targetPanel.addEventListener("click", (event) => {
    if (isTargetCallClick(event)) {
      onCall();
    }
  });
  // Focused, Enter calls it too (#4090).
  targetPanel.setAttribute("role", "button");
  targetPanel.tabIndex = 0;
  targetPanel.addEventListener("keydown", (event) => {
    if (event.target === targetPanel && event.key === "Enter") {
      event.preventDefault();
      event.stopPropagation();
      onCall();
    }
  });
  const targetHeader = element("div", "hud-target-header", targetPanel);
  const targetProfessions = element("span", "hud-target-professions", targetHeader);
  const targetSignet = targetHeader.appendChild(signetElement(undefined, SIGNET_TARGET_PX));
  const targetText = element("span", "hud-target-text", targetHeader);
  const targetBot = targetHeader.appendChild(botTagElement("hud-target-bot"));
  const attacking = element("span", "hud-attacking", targetHeader);
  const swords = attacking.appendChild(document.createElement("img"));
  swords.src = attackingIcon();
  swords.alt = "";
  attacking.append(t("hud.attacking"));
  attacking.hidden = true;
  const targetInvulnerable = element("span", "hud-target-invulnerable", targetHeader);
  targetInvulnerable.hidden = true;
  const targetLeader = element("span", "hud-target-leader", targetHeader);
  targetLeader.hidden = true;
  const targetHealthRow = element("div", "hud-target-health-row", targetPanel);
  const targetHealth = element("div", "hud-bar hud-target-health", targetHealthRow);
  const targetHealthFill = element("div", "hud-bar-fill", targetHealth);
  const targetHealthLost = element("div", "hud-bar-lost", targetHealth);
  const targetHealthText = element("span", "hud-bar-label", targetHealth);
  const targetHealthPips = targetHealth.appendChild(pipsElement());
  const targetChain = targetHealthRow.appendChild(document.createElement("img"));
  targetChain.className = "hud-target-chain";
  targetChain.alt = "";
  targetChain.hidden = true;
  targetHealth.hidden = true;
  const targetCast = element("div", "hud-target-cast", targetPanel);
  const targetCastIcon = targetCast.appendChild(document.createElement("img"));
  targetCastIcon.className = "skill-icon hud-target-cast-icon";
  targetCastIcon.alt = "";
  targetCastIcon.width = TARGET_CAST_ICON_PX;
  targetCastIcon.height = TARGET_CAST_ICON_PX;
  const targetCastBadge = element("span", "hud-target-cast-badge", targetCast);
  const targetCastName = element("span", "hud-target-cast-name", targetCast);
  const targetCastBar = element("span", "hud-target-cast-bar", targetCast);
  const targetCastFill = element("span", "hud-target-cast-fill", targetCastBar);
  const targetEffects = createEffectsMonitor(
    targetPanel,
    TARGET_EFFECT_ICON_PX,
    t("hud.targetEffects"),
    "below",
  );

  // Bottom centre, as GW1 (#1042), bottom up: the skill bar, energy,
  // health, morale and gear, your effects growing upward, and a message.
  const message = element("div", "hud-message", root);
  message.setAttribute("role", "status");
  // As wide as the skill bar: everything else in it takes its width.
  const column = element("div", "hud-column", root);
  const effects = createEffectsMonitor(
    column,
    EFFECT_ICON_PX,
    t("hud.yourEffects"),
    "above",
    onEndUpkeep,
  );
  const bars = element("div", "hud-bars", column);

  const status = element("div", "hud-status", bars);
  const morale = element("span", "hud-morale", status);
  morale.hidden = true;
  const gearText = element("span", "hud-gear", status);
  const dropBundle = document.createElement("button");
  dropBundle.type = "button";
  dropBundle.className = "hud-drop";
  dropBundle.textContent = t("hud.dropFlag");
  dropBundle.hidden = true;
  dropBundle.addEventListener("click", onDropBundle);
  status.append(dropBundle);

  const healthRow = element("div", "hud-bar hud-bar-health", bars);
  const healthFill = element("div", "hud-bar-fill", healthRow);
  const healthLost = element("div", "hud-bar-lost", healthRow);
  const healthText = element("span", "hud-bar-label", healthRow);
  const healthPips = healthRow.appendChild(pipsElement());

  const energyRow = element("div", "hud-bar hud-bar-energy", bars);
  const energyFill = element("div", "hud-bar-fill", energyRow);
  const energyOvercast = energyRow.appendChild(overcastBandElement());
  const energyText = element("span", "hud-bar-label", energyRow);
  const energyPips = energyRow.appendChild(pipsElement());

  const skillRow = element("div", "hud-skill-row", column);
  const skillBar = element("div", "hud-skills", skillRow);

  return {
    root,
    bars,
    top,
    healthRow,
    healthFill,
    healthLost,
    healthText,
    healthPips,
    morale,
    dropBundle,
    energyFill,
    energyOvercast,
    energyText,
    energyPips,
    gearText,
    skillRow,
    effects,
    clock: { matchSeconds: Number.NaN, arrivedMs: 0 },
    skillBar,
    slotTips: createSlotTooltips(),
    message,
    targetPanel,
    showsNoTarget: inMatch,
    targetEffects,
    targetProfessions,
    targetSignet,
    targetSignetShown: undefined,
    targetText,
    targetLeader,
    targetBot,
    targetHealth,
    targetHealthFill,
    targetHealthLost,
    targetHealthText,
    targetHealthPips,
    targetChain,
    targetCast,
    targetCastIcon,
    targetCastBadge,
    targetCastName,
    targetCastFill,
    attacking,
    targetInvulnerable,
    scoreboard,
    scoreboardText,
    enemies,
    preMatch,
    respawn,
    carriers,
    end,
    result,
    controls,
    menuToggle,
    menu,
    leaveQueue,
    mute,
    music,
    leave,
    help,
    options,
    fullscreen,
  };
}

/**
 * Show whether the sound is on. The icon is the current state, not what a
 * click does (art-direction §UI controls), and the label says both.
 */
export function muteButtonState(muted: boolean): {
  readonly label: string;
  readonly pressed: "true" | "false";
  readonly icon: string;
} {
  return {
    // A toggle keeps one name; whether it is on is what aria-pressed says.
    label: t("hud.muteSounds"),
    pressed: muted ? "true" : "false",
    icon: soundIcon(muted),
  };
}

export function renderMute(hud: HudElements, muted: boolean): void {
  paintMuteButton(hud.mute, muted);
}

/** Any mute-all button, the HUD's or the top bar's (#454), as `muteButtonState` says. */
export function paintMuteButton(button: HTMLButtonElement, muted: boolean): void {
  const state = muteButtonState(muted);
  const icon = button.querySelector("img");
  if (icon !== null) {
    icon.src = state.icon;
  }
  button.setAttribute("aria-label", state.label);
  button.setAttribute("aria-pressed", state.pressed);
}

/**
 * What the player is told when the server refuses a cast, in the terse,
 * one-line style of the genre. A `Record` over every rejection, so a new
 * one in game-core does not compile until it has a message here.
 */
const REFUSALS: Readonly<Record<ActivationRejection, MessageKey>> = {
  "caster-dead": "hud.refusalCasterDead",
  "caster-knocked-down": "hud.refusalCasterKnockedDown",
  "skill-not-on-bar": "hud.refusalSkillNotOnBar",
  "still-recharging": "hud.refusalStillRecharging",
  "spent-until-morale-boost": "hud.refusalSpentUntilMoraleBoost",
  "already-casting": "hud.refusalAlreadyCasting",
  "wrong-weapon": "hud.refusalWrongWeapon",
  "insufficient-energy": "hud.refusalInsufficientEnergy",
  "insufficient-adrenaline": "hud.refusalInsufficientAdrenaline",
  "no-target": "hud.refusalNoTarget",
  "invalid-target-dead": "hud.refusalInvalidTargetDead",
  "invalid-target-alive": "hud.refusalInvalidTargetAlive",
  "invalid-target-self": "hud.refusalInvalidTargetSelf",
  "invalid-target-ally": "hud.refusalInvalidTargetAlly",
  "invalid-target-enemy": "hud.refusalInvalidTargetEnemy",
  "invalid-target-not-allied-spirit": "hud.refusalInvalidTargetNotAlliedSpirit",
  "invalid-target-not-enemy-spirit": "hud.refusalInvalidTargetNotEnemySpirit",
  "invalid-target-not-enemy-minion": "hud.refusalInvalidTargetNotEnemyMinion",
  "invalid-target-not-own-minion": "hud.refusalInvalidTargetNotOwnMinion",
  "invalid-target-not-allied-minion": "hud.refusalInvalidTargetNotAlliedMinion",
  "invalid-target-not-allied-summoned-creature":
    "hud.refusalInvalidTargetNotAlliedSummonedCreature",
  "invalid-target-spirit": "hud.refusalInvalidTargetSpirit",
  "out-of-range": "hud.refusalOutOfRange",
  "no-line-of-sight": "hud.refusalNoLineOfSight",
  "no-corpse": "hud.refusalNoCorpse",
  "no-spirit": "hud.refusalNoSpirit",
  "no-companion": "hud.refusalNoCompanion",
  "companion-dead": "hud.refusalCompanionDead",
  "companion-too-far": "hud.refusalCompanionTooFar",
  "no-animal-to-charm": "hud.refusalNoAnimalToCharm",
  "invalid-target-creature": "hud.refusalInvalidTargetCreature",
  "cannot-cast-spells": "hud.refusalCannotCastSpells",
  "cannot-attack": "hud.refusalCannotAttack",
  "cannot-resurrect": "hud.refusalCannotResurrect",
  "cannot-shout-or-chant": "hud.refusalCannotShoutOrChant",
  "cannot-use-signets": "hud.refusalCannotUseSignets",
  "invalid-target-untargetable": "hud.refusalInvalidTargetUntargetable",
  "invalid-target-wall": "hud.refusalInvalidTargetWall",
  "wall-before-start": "hud.refusalWallBeforeStart",
  "invalid-target-unenchantable": "hud.refusalInvalidTargetUnenchantable",
  "no-spells": "hud.refusalNoSpells",
  "hands-full": "hud.refusalHandsFull",
  "not-your-flag": "hud.refusalNotYourFlag",
  "flag-on-stand": "hud.refusalFlagOnStand",
  "no-flag-carried": "hud.refusalNoFlagCarried",
  "not-your-relic": "hud.refusalNotYourRelic",
};

/** Where an attack's refusal differs from a cast's: it is about the weapon, not a skill. */
const ATTACK_REFUSALS: Readonly<Partial<Record<ActivationRejection, MessageKey>>> = {
  "invalid-target-self": "hud.attackRefusalInvalidTargetSelf",
  "invalid-target-ally": "hud.attackRefusalInvalidTargetAlly",
};

/**
 * The line for a refusal as the server sent it. A reason this client does
 * not know (wrong data, not old data) still says something.
 */
export function describeRefusal(refusal: CastRefusedMessage): string {
  const { reason } = refusal;
  if (!isRejection(reason)) {
    return refusal.kind === "attack" ? t("hud.refusalUnknownAttack") : t("hud.refusalUnknownSkill");
  }
  if (refusal.kind === "skill" && reason === "wrong-weapon") {
    const needed = getSkill(refusal.skillId)?.attack?.weapon;
    // An attack skill refused for the weapon in hand names the one it needs (ADR-0029).
    return needed === undefined
      ? t(REFUSALS[reason])
      : t("hud.refusalNeedsWeapon", { weapon: neededWeaponText(needed, describeWords()) });
  }
  return t((refusal.kind === "attack" ? ATTACK_REFUSALS[reason] : undefined) ?? REFUSALS[reason]);
}

function isRejection(reason: string): reason is ActivationRejection {
  return Object.hasOwn(REFUSALS, reason);
}

/** How long a refusal stays on screen. */
export const MESSAGE_SECONDS = 2;

const messageTimers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();

/**
 * Show `text` on the message line for MESSAGE_SECONDS. A newer message
 * replaces the old one and restarts the clock, so mashing a key that is out
 * of range keeps the reason up rather than flickering.
 */
export function flashMessage(hud: HudElements, text: string): void {
  hud.message.textContent = text;
  hud.message.classList.add("is-visible");
  const previous = messageTimers.get(hud.message);
  if (previous !== undefined) {
    clearTimeout(previous);
  }
  messageTimers.set(
    hud.message,
    setTimeout(() => {
      hud.message.classList.remove("is-visible");
    }, MESSAGE_SECONDS * 1000),
  );
}

/**
 * The inside of one skill-bar button (#719): the skill's icon edge to
 * edge, and over it an empty hotkey span for `renderKeyLabels` to fill,
 * the type badge, the out-of-range mark and an echo's copy's strip (#1154). No name and no cost: the
 * button's `aria-label` names it and the tooltip prices it (Q77). The
 * type comes from game-core's catalogue, so the wire needs no field for
 * it; a skill this client does not know gets the bare plate and no badge.
 */
export function skillSlotHtml(slot: SkillSlot): string {
  // The echo strip first, so the hotkey and the range mark, lifted as
  // high, draw over it.
  return (
    echoStripHtml(slot) +
    skillIconHtml(slot.id, SKILL_SLOT_ICON_PX) +
    adrenalineGaugeHtml(slot) +
    `<span class="hud-skill-key"></span>` +
    skillBadgeHtml(slot.id) +
    `<span class="skill-range-mark" aria-hidden="true"></span>`
  );
}

/** A combat bar slot's icon, px (#719). */
export const SKILL_SLOT_ICON_PX = 48;

/**
 * Render the skill bar once; its slots keep their places for the match's
 * lifetime, and `refreshSkillBar` redraws one whose skill changed (#469).
 * `bar` is read again on each hover, so the tooltip prices and names a
 * slot as the host last sent it, a glyph's discount included (#637).
 */
export function renderSkillBar(
  hud: HudElements,
  bar: () => readonly (SkillSlot | null)[],
  ranks: ReadonlyMap<string, number>,
  onUse: (slot: number) => void,
): void {
  hud.skillBar.replaceChildren();
  bar().forEach((slot, index) => {
    const button = document.createElement("button");
    button.className = "hud-skill";
    button.type = "button";
    if (slot === null) {
      // An empty slot keeps its place and its key, as in GW1, and does
      // nothing (#347).
      button.classList.add("is-empty");
      button.disabled = true;
      button.innerHTML = `<span class="hud-skill-key"></span>`;
      hud.skillBar.appendChild(button);
      return;
    }
    paintSkillSlot(button, slot);
    button.addEventListener("click", () => {
      onUse(index);
    });
    hud.slotTips.bind(
      button,
      index,
      () => bar()[index] ?? null,
      () => ranks,
      () => hud.clock.matchSeconds,
    );
    hud.skillBar.appendChild(button);
  });
}

/** Draw `slot` on `button`: its icon, gauge, badge and name. */
function paintSkillSlot(button: HTMLButtonElement, slot: SkillSlot): void {
  button.innerHTML = skillSlotHtml(slot);
  button.dataset.skillId = slot.id;
  button.classList.toggle("is-elite", isEliteSkill(slot.id));
  button.setAttribute("aria-label", skillName(slot.id));
}

/**
 * The slots of `bar` that hold another skill than `painted` drew there
 * (#469): an echo's copy standing in its slot, or the echo back. A slot
 * empty in either is never one: an empty slot stays empty.
 */
export function changedSlots(
  painted: readonly (string | null)[],
  bar: readonly (SkillSlot | null)[],
): number[] {
  return bar.flatMap((slot, index) => {
    const before = painted[index] ?? null;
    return slot !== null && before !== null && slot.id !== before ? [index] : [];
  });
}

/**
 * Redraw each slot whose skill changed since it was drawn (#469), from the
 * render loop, keeping its key label. Its click and tooltip read the slot
 * by index, so they follow on their own; an open tooltip is hidden, as it
 * still names the skill that was there. A redrawn slot starts with no
 * recharge mark: the next `updateRecharges` puts one back if it waits.
 */
export function refreshSkillBar(hud: HudElements, bar: readonly (SkillSlot | null)[]): void {
  const buttons = [...hud.skillBar.querySelectorAll("button")];
  const painted = buttons.map((button) => button.dataset.skillId ?? null);
  const changed = changedSlots(painted, bar);
  hud.slotTips.repainted(changed);
  for (const index of changed) {
    const button = buttons[index];
    const slot = bar[index];
    if (button === undefined || slot === undefined || slot === null) {
      continue;
    }
    const key = button.querySelector(".hud-skill-key")?.textContent ?? "";
    button.classList.remove("is-recharging");
    paintSkillSlot(button, slot);
    const label = button.querySelector(".hud-skill-key");
    if (label !== null) {
      label.textContent = key;
    }
  }
}

/**
 * Paint each slot's recharge wipe (#152), and ring the one queued to go
 * next (#1722), from the render loop.
 */
export function updateRecharges(
  hud: HudElements,
  skillBar: readonly (SkillSlot | null)[],
  recharges: readonly SlotRecharge[],
  queued: number | undefined,
): void {
  const buttons = hud.skillBar.querySelectorAll("button");
  const reducedMotion = prefersReducedMotion();
  skillBar.forEach((slot, index) => {
    const button = buttons[index];
    if (button !== undefined && slot !== null) {
      paintRecharge(button, recharges[index], skillName(slot.id), reducedMotion);
      button.classList.toggle("is-queued", index === queued);
    }
  });
}

function setBar(
  fill: HTMLElement,
  label: HTMLElement,
  value: number,
  max: number,
  text: string,
): void {
  const fraction = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  setStyle(fill.style, "width", percent(fraction));
  setText(label, text);
}

const SWITCH_TARGET_NAMES: Readonly<Record<SwitchTargetKind, MessageKey>> = {
  door: "hud.switchTarget.door",
  portcullis: "hud.switchTarget.portcullis",
  passage: "hud.switchTarget.passage",
  barrier: "hud.switchTarget.barrier",
  portal: "hud.switchTarget.portal",
  bridge: "hud.switchTarget.bridge",
  lift: "hud.switchTarget.lift",
};

/** What a lever's next throw does to `target`, as it stands now. */
function leverVerb({ kind, on }: LinkedTarget): MessageKey {
  switch (kind) {
    case "portal":
      return on ? "hud.switchOff" : "hud.switchOn";
    case "bridge":
    case "lift":
      return on ? "hud.switchLowers" : "hud.switchRaises";
    default:
      return on ? "hud.switchCloses" : "hud.switchOpens";
  }
}

/**
 * The target frame's name for a lever (#3236): what its next throw does to
 * its first target, and how many more it works; plain "Lever" for one
 * that works nothing there.
 */
export function leverName(targets: readonly LinkedTarget[]): string {
  const [first] = targets;
  if (first === undefined) {
    return t("hud.switch");
  }
  const named = t(SWITCH_TARGET_NAMES[first.kind]);
  const target =
    targets.length > 1 ? t("hud.switchMore", { target: named, more: targets.length - 1 }) : named;
  return t(leverVerb(first), { target });
}

/**
 * The target frame's name for a flag or the stand selected (#1225),
 * which are no body, the stand with its holder (#1226), a relic
 * (#1374), a switch (#3025) or a breakable wall (#3031) still standing
 * (#3476); `undefined` for any other id.
 */
export function objectTargetName(
  targetId: string | undefined,
  selfTeam: number,
  stand: StandState | undefined,
  /** The stand is a Storm Beacon (#2694). */
  beacon = false,
  /** The map's levers, which say what they work (#3236). */
  switches: readonly RenderableSwitch[] = [],
  /** The map's breakable walls: a fallen one is no target. */
  breakables: readonly RenderableBreakable[] = [],
): string | undefined {
  if (targetId === FLAG_STAND_ID) {
    if (stand?.holder === undefined) {
      return t(beacon ? "hud.stormBeacon" : "hud.flagStand");
    }
    if (beacon) {
      return t(stand.holder === selfTeam ? "hud.stormBeaconOurs" : "hud.stormBeaconTheirs");
    }
    return stand.holder === selfTeam ? t("hud.flagStandOurs") : t("hud.flagStandTheirs");
  }
  if (targetId !== undefined && switchIdOf(targetId) !== undefined) {
    return leverName(switches.find((lever) => lever.id === targetId)?.targets ?? []);
  }
  if (targetId !== undefined && breakableIdOf(targetId) !== undefined) {
    const wall = targetWall(targetId, breakables);
    if (wall === undefined) {
      return undefined;
    }
    // A target a gate hangs on (#4527) is no wall, nor is a statue (#4581).
    if (wall.statue) {
      return t("hud.breakableStatue");
    }
    return t(wall.target === undefined ? "hud.breakableWall" : "hud.breakableTarget");
  }
  const relic = targetId === undefined ? undefined : relicTeamOf(targetId);
  if (relic !== undefined) {
    return relic === selfTeam ? t("hud.relicOurs") : t("hud.relicTheirs");
  }
  const team = targetId === undefined ? undefined : flagTeamOf(targetId);
  if (team === undefined) {
    return undefined;
  }
  return team === selfTeam ? t("hud.flagOurs") : t("hud.flagTheirs");
}

/** One line under the scoreboard (#1226): a flag's or relic's carrier, or where it lies. */
export interface CarrierLine {
  /** The flag's or relic's team, whose colour the line is in. */
  readonly team: number;
  readonly text: string;
  /** Its carrier's signet (#2819); `undefined` for none carrying it, or a bot. */
  readonly signet: number | undefined;
}

/**
 * A line for every flag away from home (#1226), your team's first: "⚑
 * Name" while carried, "⚑ dropped" on the ground; none at its spawn or on
 * the stand. A Relic Run's relics (#1374) in the same slot, every one,
 * home too: "✦ Name", "✦ dropped" or "✦ at base". A spectator reads team
 * 0's first.
 */
export function carrierLines(
  match: Pick<MatchSnapshot, "flags" | "relics" | "players">,
  selfTeam: number | undefined,
): CarrierLine[] {
  const ours = selfTeam ?? 0;
  const yoursFirst = <T extends { readonly team: number }>(objects: readonly T[]): T[] =>
    [...objects].sort((a, b) => Number(a.team !== ours) - Number(b.team !== ours));
  const carrier = (mark: string, carrierId: string): Pick<CarrierLine, "text" | "signet"> => {
    const held = match.players.find((player) => player.sessionId === carrierId);
    return { text: `${mark} ${held?.name ?? t("hud.carrierDropped")}`, signet: held?.signet };
  };
  const flags = yoursFirst(match.flags).flatMap(({ team, place }): CarrierLine[] => {
    switch (place.kind) {
      case "carried":
        return [{ team, ...carrier("⚑", place.carrierId) }];
      case "ground":
        return [{ team, text: `⚑ ${t("hud.carrierDropped")}`, signet: undefined }];
      case "spawn":
      case "stand":
        return [];
    }
  });
  const relics = yoursFirst(match.relics).flatMap(({ team, place }): CarrierLine[] => {
    switch (place.kind) {
      case "carried":
        return [{ team, ...carrier("✦", place.carrierId) }];
      case "ground":
        return [{ team, text: `✦ ${t("hud.carrierDropped")}`, signet: undefined }];
      case "spawn":
        return [{ team, text: `✦ ${t("hud.carrierAtBase")}`, signet: undefined }];
      case "altar":
        return [];
    }
  });
  return [...flags, ...relics];
}

/** Paint `lines` into `row`, each in its flag's side's colour, rebuilt only when one changes. */
function renderCarriers(
  row: HTMLElement,
  lines: readonly CarrierLine[],
  selfTeam: number | undefined,
): void {
  const key = JSON.stringify(lines);
  if (row.dataset.lines === key) {
    return;
  }
  row.dataset.lines = key;
  row.replaceChildren();
  for (const line of lines) {
    const node = element("div", "hud-carrier", row);
    const side = teamSide(line.team, selfTeam ?? 0);
    node.textContent = markedForTeam(side, line.text);
    if (line.signet !== undefined) {
      node.prepend(signetElement(line.signet, SIGNET_ROW_PX));
    }
    node.style.setProperty("--pip-colour", cssColour(teamColour(side)));
  }
}

/** An objective toast (#1387): what it says, and whose cue it plays. */
export interface ObjectiveToast {
  readonly text: string;
  readonly side: "ours" | "theirs";
}

/** How far a stand's count may miss the boost's and still be it: a few ticks. */
const BOOST_SLACK_SECONDS = 0.5;

/**
 * The toast for a stand boost landing (#1226), from two snapshots: game-core
 * starts the count again at the boost, so the same holder whose time held
 * plus the time between is the boost's period plus the time held now. A
 * lose and retake between the two (missed frames, a reconnect) restarts it
 * too, but at no such time. "Morale boost! +10%" for your side, "Enemy
 * morale boost" for the foe's; a spectator's side is team 0's. `undefined`
 * for no boost.
 */
export function standBoostToast(
  before: Pick<MatchSnapshot, "stand" | "elapsedSeconds"> | undefined,
  after: Pick<MatchSnapshot, "stand" | "elapsedSeconds">,
  selfTeam: number | undefined,
): ObjectiveToast | undefined {
  const held = before?.stand;
  const now = after.stand;
  if (
    before === undefined ||
    held === undefined ||
    now?.holder === undefined ||
    now.holder !== held.holder
  ) {
    return undefined;
  }
  const between = after.elapsedSeconds - before.elapsedSeconds;
  const miss = held.heldSeconds + between - STAND_HOLD_SECONDS - now.heldSeconds;
  if (Math.abs(miss) > BOOST_SLACK_SECONDS) {
    return undefined;
  }
  return now.holder === (selfTeam ?? 0)
    ? { text: t("hud.moraleBoostOurs", { percent: FLAG_MORALE_BOOST }), side: "ours" }
    : { text: t("hud.moraleBoostTheirs"), side: "theirs" };
}

/** What a point says in each mode that toasts one, yours then the foe's. */
const SCORE_TOAST_TEXT: Partial<Record<MatchMode, readonly [MessageKey, MessageKey]>> = {
  "relic-run": ["hud.relicScoredOurs", "hud.relicScoredTheirs"],
  "king-of-the-hill": ["hud.altarPointOurs", "hud.altarPointTheirs"],
};

/**
 * The toast for a point scored (#1387, #1399), from two snapshots: in a
 * Relic Run "Relic scored!" when your side's score went up, "Enemy relic
 * scored" when the foe's did, and in King of the Hill "Altar point!" and
 * "Enemy altar point"; a spectator's side is team 0's. Points missed
 * between two frames toast once, and yours win if both sides scored.
 * Capture Points counts them (#1408): "Shrines: +2", "Enemy shrines: +1",
 * or on the usual tick where both sides score "Shrines: +2, enemy +1",
 * whose sound is ours unless the enemy gained more. `undefined` for the
 * first snapshot, no score, and any other mode (a kill-count score is
 * silent). A `before` without the mode's relics, altar or shrines is no
 * before: the client's placeholder before its first frame is 0-0 with
 * none, so a mid-match rejoin would otherwise toast the score it walked
 * in on.
 */
export function objectiveScoreToast(
  before: Pick<MatchSnapshot, "score" | "relics" | "altar" | "capturePoints"> | undefined,
  after: Pick<MatchSnapshot, "score">,
  selfTeam: number | undefined,
  mode: MatchMode,
): ObjectiveToast | undefined {
  if (before === undefined) {
    return undefined;
  }
  const self = selfTeam ?? 0;
  const gained = after.score.map((points, team) => Math.max(0, points - (before.score[team] ?? 0)));
  // Every other team's gain is the enemy's (#2682).
  const ours = gained[self] ?? 0;
  const theirs = gained.reduce((sum, points, team) => (team === self ? sum : sum + points), 0);
  if (mode === "capture-points") {
    return before.capturePoints.length === 0 ? undefined : shrineScoreToast(ours, theirs);
  }
  const text = SCORE_TOAST_TEXT[mode];
  if (text === undefined) {
    return undefined;
  }
  const placeholder =
    mode === "relic-run" ? before.relics.length === 0 : before.altar === undefined;
  if (placeholder) {
    return undefined;
  }
  if (ours > 0) {
    return { text: t(text[0]), side: "ours" };
  }
  return theirs > 0 ? { text: t(text[1]), side: "theirs" } : undefined;
}

/** Capture Points' toast for `ours` and `theirs` points gained (#1408), or none for none. */
function shrineScoreToast(ours: number, theirs: number): ObjectiveToast | undefined {
  if (ours > 0 && theirs > 0) {
    return {
      text: t("hud.shrinesBoth", { ours, theirs }),
      side: ours >= theirs ? "ours" : "theirs",
    };
  }
  if (ours > 0) {
    return { text: t("hud.shrinesOurs", { ours }), side: "ours" };
  }
  return theirs > 0 ? { text: t("hud.shrinesTheirs", { theirs }), side: "theirs" } : undefined;
}

/** The Drop button's name for what you carry. */
const DROP_LABELS: Readonly<Record<NonNullable<ReturnType<typeof carriedBundle>>, MessageKey>> = {
  flag: "hud.dropFlag",
  relic: "hud.dropRelic",
  ashes: "hud.dropAshes",
};

/**
 * What `playerId` carries, a flag (#1225), a relic (#1374) or a
 * Ritualist's ashes (#1434), or `undefined`: the Drop button shows, named
 * for it.
 */
export function carriedBundle(
  match: Pick<MatchSnapshot, "flags" | "relics" | "players">,
  playerId: string,
): "flag" | "relic" | "ashes" | undefined {
  const carries = ({ place }: { readonly place: { readonly kind: string } }): boolean =>
    "carrierId" in place && place.carrierId === playerId;
  if (match.flags.some(carries)) {
    return "flag";
  }
  if (match.relics.some(carries)) {
    return "relic";
  }
  const holder = match.players.find((player) => player.sessionId === playerId);
  return holder?.statuses.some(({ id }) => STATUS_DEFINITIONS[id].category === "item") === true
    ? "ashes"
    : undefined;
}

/**
 * Morale as GW1 shows it by the health bar (#843): "−15%" for the death
 * penalty, "+10%" for a boost, and `undefined` at 0, where nothing shows.
 */
export function moraleLabel(morale: number): string | undefined {
  if (morale === 0) {
    return undefined;
  }
  return morale < 0 ? `−${String(-morale)}%` : `+${String(morale)}%`;
}

function renderMorale(element: HTMLElement, morale: number): void {
  const label = moraleLabel(morale) ?? "";
  // Every frame calls this; the label says it all, so only a new one is written.
  if (element.textContent === label) {
    return;
  }
  element.hidden = label === "";
  element.textContent = label;
  element.classList.toggle("is-penalty", morale < 0);
}

/**
 * How much of a health bar is greyed (#764): the share of maximum health
 * a loss such as deep wound's took, as a percentage of the whole bar,
 * read from the snapshot's statuses as the host reads its own. None for
 * the dead, whose bar is an empty track.
 */
export function lostHealthPercent(
  player: Pick<PlayerSnapshot, "dead" | "maxHealth" | "statuses">,
): number {
  if (player.dead || player.maxHealth <= 0) {
    return 0;
  }
  const lost = maxHealthLossOfStatusIds(
    player.maxHealth,
    player.statuses.map((status) => status.id),
  );
  return Math.max(0, Math.min(100, (lost / player.maxHealth) * 100));
}

/** Update the HUD from the latest authoritative snapshot of this player. */
/** Format a match clock as m:ss. */
export function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  return `${String(minutes)}:${String(seconds).padStart(2, "0")}`;
}

/** One foe on the HUD's pip row (#881): filled while alive, hollow and grey dead. */
export interface EnemyPip {
  readonly name: string;
  readonly team: number;
  readonly dead: boolean;
  /** Their key's (#3232), beside the name on hover; none for a bot. */
  readonly signet: number | undefined;
}

/**
 * The pips for `players` as `selfTeam` sees them: every player not on it,
 * grouped by team, each in snapshot order. A spectator, with no team,
 * gets every player. Only players in the snapshot get one, so an empty seat has none,
 * and a creature (#1052) never counts.
 */
export function enemyPips(
  players: readonly PlayerSnapshot[],
  selfTeam: number | undefined,
): EnemyPip[] {
  const pips = players
    .filter((player) => player.team !== selfTeam && player.creature === undefined)
    .map(({ name, team, dead, signet }) => ({ name, team, dead, signet }));
  // Stable, so each team keeps its snapshot order.
  return pips.sort((a, b) => a.team - b.team);
}

/** How many of `team`'s players are alive: its creatures never count (#1052). */
export function livingCount(players: readonly PlayerSnapshot[], team: number): number {
  return players.filter(
    (player) => player.team === team && !player.dead && player.creature === undefined,
  ).length;
}
/** Seconds before a priest's wave its countdown pulses (#1199). */
export const RAISE_SOON_SECONDS = 5;

/**
 * One piece of the scoreboard (#1199): text, a side's priest `✚`, alive
 * or struck out, or the countdown to the next priest wave. A Guild Battle
 * (#1226) adds text in a side's colour, struck out `dead`, or grey for
 * no side: a lord's health, the stand's holder.
 */
export type ScoreboardPart =
  | { readonly kind: "text"; readonly text: string }
  | { readonly kind: "priest"; readonly team: number; readonly alive: boolean }
  | { readonly kind: "raise"; readonly text: string; readonly soon: boolean }
  | {
      readonly kind: "side";
      readonly team: number | undefined;
      readonly text: string;
      readonly dead: boolean;
    };

/** What the scoreboard reads of the match besides its bodies and clock. */
export type ScoreboardMatch = Pick<
  MatchSnapshot,
  "phase" | "score" | "stand" | "aggression" | "altarHolder" | "altarHeldSeconds"
>;

/** The clock left at which a Guild Battle shows its aggression (#1226): the last 3 minutes. */
export const AGGRESSION_SHOWN_SECONDS = 180;

/** Whether `team`'s priest stands (#1199): a living priest body of that team. */
export function priestLives(players: readonly PlayerSnapshot[], team: number): boolean {
  return players.some(
    (player) => player.team === team && !player.dead && player.creature?.kind === "priest",
  );
}

/**
 * `team`'s Guild Lord's health in whole percent (#1226), rounded down
 * and 1 at least while it stands, as the target frame reads it; 0 dead,
 * or with no lord in the snapshot.
 */
export function lordPercent(players: readonly PlayerSnapshot[], team: number): number {
  const lord = players.find(
    (player) => player.team === team && player.creature?.kind === "guild-lord",
  );
  return lord === undefined ? 0 : targetHealthPercent(lord);
}

/** 1240 as "1,240". */
function thousands(value: number): string {
  return formatNumber(Math.round(value));
}

/**
 * Your side against theirs, your own first, and the clock (#881): the time
 * left, counting down from the match's limit (#476), or the time played
 * where there is none. A spectator reads team 1 first.
 *
 * What a side is depends on the map's `mode`: Annihilation counts the
 * living, "4 v 3 · 7:12"; Kill Count the team's kills, "4 – 0 · 2:25"
 * (#1200), as the snapshot's `score` carries them, team 1's first, and
 * a Relic Run its relic points the same way, "2 – 1 · 6:40" (#1374).
 * King of the Hill (#1377) reads its points so too, then the altar in
 * the stand's slot: its holder's `▲` and the time to the next point, or
 * "▲ —" held by nobody, "2 – 1 · ▲ 0:18 · 6:40".
 * Priest Annihilation counts the living, then each side's priest and the
 * next wave, "4 v 3 · ✚ ✚ · raise 0:47 · 7:12" (#1199): `raise —` once
 * both priests are dead, and no countdown once time is out. A Guild
 * Battle reads "Lord 82% · 64% · ⚑ 1:12 · raise 0:47 · 21:40" (#1226):
 * each lord's health, the stand's holder and the time to its boost, or
 * "⚑ —" held by nobody, and the shrines' wave; in the last 3 minutes
 * each side's aggression too, "agg 1,240 v 980", before the clock.
 */
export function scoreboardParts(
  players: readonly PlayerSnapshot[],
  selfTeam: number | undefined,
  elapsedSeconds: number,
  timeLimitSeconds: number | null,
  mode: MatchMode,
  match: ScoreboardMatch,
): readonly ScoreboardPart[] {
  const ours = selfTeam ?? 0;
  // Every team but ours, in order: one, or two in a three-team match
  // (#2684), whose snapshot scores each.
  const foes = Array.from({ length: Math.max(2, match.score.length) }, (_, team) => team).filter(
    (team) => team !== ours,
  );
  const theirs = foes[0] ?? 1;
  // Rounded up, so the clock reads 0:00 only once time is out.
  const left = timeLimitSeconds === null ? null : Math.ceil(timeLimitSeconds - elapsedSeconds);
  // A kill-count match still on past its time is tied in sudden death (#4069): no clock.
  const suddenDeath =
    mode === "kill-count" &&
    match.phase === "active" &&
    timeLimitSeconds !== null &&
    elapsedSeconds >= timeLimitSeconds;
  const clock: ScoreboardPart = {
    kind: "text",
    text: suddenDeath
      ? t("hud.suddenDeath")
      : left === null
        ? formatClock(elapsedSeconds)
        : formatClock(left),
  };
  const { score } = match;
  const living: ScoreboardPart = {
    kind: "text",
    text:
      foes.length === 1
        ? t("hud.versus", {
            ours: livingCount(players, ours),
            theirs: livingCount(players, theirs),
          })
        : t("hud.versusThree", {
            ours: livingCount(players, ours),
            first: livingCount(players, theirs),
            second: livingCount(players, foes[1] ?? theirs),
          }),
  };
  const points: ScoreboardPart = {
    kind: "text",
    text: [ours, ...foes].map((team) => String(score[team] ?? 0)).join(" – "),
  };
  switch (mode) {
    case "annihilation":
      return [living, clock];
    case "kill-count":
    case "relic-run":
      return [points, clock];
    case "capture-points":
      return [points, waveCountdown(elapsedSeconds, CAPTURE_WAVE_SECONDS), clock];
    case "king-of-the-hill":
      return [points, altarPart(match.altarHolder, match.altarHeldSeconds), clock];
    case "guild-battle": {
      const lords = [ours, theirs].map((team, index): ScoreboardPart => {
        const percent = lordPercent(players, team);
        const text = `${String(percent)}%`;
        return {
          kind: "side",
          team,
          text: index === 0 ? t("hud.lordPercent", { percent }) : text,
          dead: percent === 0,
        };
      });
      const stand = standPart(match.stand);
      const aggression: ScoreboardPart[] =
        left !== null && left <= AGGRESSION_SHOWN_SECONDS
          ? [
              {
                kind: "text",
                text: t("hud.aggression", {
                  ours: thousands(match.aggression[ours] ?? 0),
                  theirs: thousands(match.aggression[theirs] ?? 0),
                }),
              },
            ]
          : [];
      return [
        ...lords,
        ...(stand === undefined ? [] : [stand]),
        waveCountdown(elapsedSeconds, PRIEST_WAVE_SECONDS),
        ...aggression,
        clock,
      ];
    }
    case "priest-annihilation": {
      const priests = [ours, ...foes].map((team): ScoreboardPart => ({
        kind: "priest",
        team,
        alive: priestLives(players, team),
      }));
      const timeUp = timeLimitSeconds !== null && elapsedSeconds >= timeLimitSeconds;
      if (timeUp) {
        return [living, ...priests, clock];
      }
      return [living, ...priests, raisePart(players, [ours, ...foes], elapsedSeconds), clock];
    }
  }
}

/** The next priest wave's countdown (#1199), rounded up as the clock is. */
function raisePart(
  players: readonly PlayerSnapshot[],
  teams: readonly number[],
  elapsedSeconds: number,
): ScoreboardPart {
  if (!teams.some((team) => priestLives(players, team))) {
    return { kind: "raise", text: t("hud.raise", { clock: "—" }), soon: false };
  }
  return waveCountdown(elapsedSeconds, PRIEST_WAVE_SECONDS);
}

/** The countdown to the next wave: a priests' (#1199), or the shrines' of a Guild Battle (#1226) or Capture Points (#2845). */
function waveCountdown(elapsedSeconds: number, intervalSeconds: number): ScoreboardPart {
  const left = Math.ceil(intervalSeconds - (elapsedSeconds % intervalSeconds));
  return {
    kind: "raise",
    text: t("hud.raise", { clock: formatClock(left) }),
    soon: left <= RAISE_SOON_SECONDS,
  };
}

/**
 * The stand on the scoreboard (#1226): its holder's `⚑` and the time to
 * the boost, rounded up as the clock is; a grey `⚑ —` held by nobody;
 * nothing on a map without a stand.
 */
function standPart(stand: StandState | undefined): ScoreboardPart | undefined {
  if (stand === undefined) {
    return undefined;
  }
  if (stand.holder === undefined) {
    return { kind: "side", team: undefined, text: "⚑ —", dead: false };
  }
  const left = Math.max(0, Math.ceil(STAND_HOLD_SECONDS - stand.heldSeconds));
  return { kind: "side", team: stand.holder, text: `⚑ ${formatClock(left)}`, dead: false };
}

/**
 * King of the Hill's altar on the scoreboard (#1377), in the stand's
 * slot: its holder's `▲` and the time to its next point, rounded up as
 * the clock is; a grey `▲ —` held by nobody.
 */
function altarPart(holder: number | undefined, heldSeconds: number): ScoreboardPart {
  if (holder === undefined) {
    return { kind: "side", team: undefined, text: "▲ —", dead: false };
  }
  const left = Math.max(0, Math.ceil(POINT_TICK_SECONDS - heldSeconds));
  return { kind: "side", team: holder, text: `▲ ${formatClock(left)}`, dead: false };
}

/** What goes before `parts[index]`: nothing first, a space between two priests, else ` · `. */
function separatorBefore(parts: readonly ScoreboardPart[], index: number): string {
  if (index === 0) {
    return "";
  }
  return parts[index - 1]?.kind === "priest" && parts[index]?.kind === "priest" ? " " : " · ";
}

/** The scoreboard as one line of text, as `renderScoreboard` paints it. */
export function scoreboardText(...args: Parameters<typeof scoreboardParts>): string {
  return scoreboardParts(...args)
    .map(
      (part, index, parts) =>
        separatorBefore(parts, index) + (part.kind === "priest" ? "✚" : part.text),
    )
    .join("");
}

/**
 * Paint the scoreboard's `parts` into `row` (#1199), rebuilt only when one
 * changes. A priest is drawn in its side's colour, as the foes' pips, and
 * struck out dead; the wave countdown pulses for its last seconds.
 */
function renderScoreboard(
  row: HTMLElement,
  parts: readonly ScoreboardPart[],
  selfTeam: number | undefined,
): void {
  const key = JSON.stringify(parts);
  if (row.dataset.parts === key) {
    return;
  }
  row.dataset.parts = key;
  row.replaceChildren();
  parts.forEach((part, index) => {
    row.append(separatorBefore(parts, index));
    switch (part.kind) {
      case "text":
        element("span", "hud-score-part", row).textContent = part.text;
        return;
      case "priest": {
        const node = element("span", part.alive ? "hud-priest" : "hud-priest is-dead", row);
        node.textContent = "✚";
        node.style.setProperty(
          "--pip-colour",
          cssColour(teamColour(teamSide(part.team, selfTeam ?? 0))),
        );
        node.setAttribute("aria-label", part.alive ? t("hud.priest") : t("hud.priestDead"));
        return;
      }
      case "raise": {
        const node = element("span", part.soon ? "hud-raise hud-raise-soon" : "hud-raise", row);
        node.textContent = part.text;
        return;
      }
      case "side": {
        const node = element("span", part.dead ? "hud-side is-dead" : "hud-side", row);
        node.textContent = part.text;
        if (part.team !== undefined) {
          const side = teamSide(part.team, selfTeam ?? 0);
          node.textContent = markedForTeam(side, part.text);
          node.style.setProperty("--pip-colour", cssColour(teamColour(side)));
        }
        return;
      }
    }
  });
}

/**
 * Paint `pips` into `row`, one line a team, rebuilt only when one changes.
 * Each team in the colour `teamSide` gives it: a spectator sees team 1
 * in the ally's, as the splash shows a side.
 */
function renderEnemyPips(
  row: HTMLElement,
  pips: readonly EnemyPip[],
  selfTeam: number | undefined,
): void {
  const key = JSON.stringify(pips);
  if (row.dataset.pips === key) {
    return;
  }
  row.dataset.pips = key;
  const lines = new Map<number, HTMLElement>();
  const ours = selfTeam ?? 0;
  row.replaceChildren();
  for (const pip of pips) {
    let line = lines.get(pip.team);
    if (line === undefined) {
      line = element("span", "hud-enemy-row", row);
      if (teamSide(pip.team, ours) === "third") {
        element("span", "hud-team-mark", line).textContent = THIRD_TEAM_MARK;
      }
      line.style.setProperty("--pip-colour", cssColour(teamColour(teamSide(pip.team, ours))));
      lines.set(pip.team, line);
    }
    const node = element("span", pip.dead ? "hud-enemy-pip is-dead" : "hud-enemy-pip", line);
    // A hover label, not a `title`, as a `title` holds no signet (#3232).
    const label = element("span", "hud-enemy-label", node);
    label.setAttribute("aria-hidden", "true");
    label.append(signedNameElement({ name: pip.name, signet: pip.signet }));
    node.setAttribute("aria-label", pip.dead ? t("hud.pipDead", { name: pip.name }) : pip.name);
  }
}

/** What the end-of-match line adds for a reason; nothing for a score or a wipe. */
const OUTCOME_REASONS: Readonly<Record<string, MessageKey>> = {
  time: "hud.outcomeTime",
  "sudden-death": "hud.outcomeSuddenDeath",
  morale: "hud.outcomeMorale",
  "guild-lord": "hud.outcomeGuildLord",
};

/**
 * Starts the end-of-match column under the top cluster (#3563), however
 * tall the target frame and the carriers make it; call it whenever that
 * cluster resizes.
 */
export function placeEnd(hud: Pick<HudElements, "top" | "end">): void {
  const bottom = hud.top.hidden ? 0 : hud.top.offsetTop + hud.top.offsetHeight;
  hud.end.style.setProperty("--hud-top-bottom", `${String(bottom)}px`);
}

/**
 * The end-of-match line a player reads, from their own team's point of
 * view. An annihilation match nobody won is lost by every team (GW1,
 * #846), and so is a Guild Battle (#1222); only a Relic Run or King of the
 * Hill draws, kill-count going to sudden death instead (#4069). A
 * Guild Battle decided at time says both sides' `aggression`, yours first
 * (#1226): short, as every one of these lines fits one line of the banner.
 */
export function describeOutcome(
  winningTeam: number | undefined,
  reason: string | undefined,
  selfTeam: number | undefined,
  aggression: readonly number[],
): string {
  const ours = selfTeam ?? 0;
  const theirs = ours === 0 ? 1 : 0;
  const reasonKey = reason === undefined ? undefined : OUTCOME_REASONS[reason];
  const why =
    reason === "aggression"
      ? t("hud.outcomeAggression", {
          ours: thousands(aggression[ours] ?? 0),
          theirs: thousands(aggression[theirs] ?? 0),
        })
      : reasonKey === undefined
        ? undefined
        : t(reasonKey);
  const result = outcomeResult(winningTeam, reason, selfTeam);
  return why === undefined ? result : t("hud.outcomeWithReason", { result, reason: why });
}

/** Who won, as `describeOutcome` says it before the reason. */
function outcomeResult(
  winningTeam: number | undefined,
  reason: string | undefined,
  selfTeam: number | undefined,
): string {
  if (winningTeam === undefined) {
    if (
      reason === "annihilation" ||
      reason === "morale" ||
      reason === "guild-lord" ||
      reason === "aggression"
    ) {
      return selfTeam === undefined ? t("hud.outcomeNoWinner") : t("hud.outcomeDefeat");
    }
    return t("hud.outcomeDraw");
  }
  if (selfTeam === undefined) {
    return t("hud.outcomeTeamWins", { team: winningTeam + 1 });
  }
  return winningTeam === selfTeam ? t("hud.outcomeVictory") : t("hud.outcomeDefeat");
}

/**
 * The target's health as a whole percentage of its current maximum (#484),
 * rounded down, except that the living never read 0%: 1 hp of 480 is 1%.
 */
export function targetHealthPercent(target: PlayerSnapshot): number {
  if (target.dead || target.maxHealth <= 0 || target.health <= 0) {
    return 0;
  }
  return Math.max(1, Math.min(100, Math.floor((target.health / target.maxHealth) * 100)));
}

/**
 * The breakable wall `targetId` names, among the map's (#3317); `undefined`
 * for any other target, for a wall the map does not have, and for one that
 * has fallen (#3476): the server may still name it, but there is nothing left.
 */
export function targetWall(
  targetId: string | undefined,
  breakables: readonly RenderableBreakable[],
): RenderableBreakable | undefined {
  return targetId === undefined || breakableIdOf(targetId) === undefined
    ? undefined
    : breakables.find(({ id, health }) => id === targetId && health > 0);
}

/**
 * A wall's health as a whole percentage of its maximum (#3317), rounded as
 * a body's is: down, and never 0% while it stands.
 */
export function wallHealthPercent(wall: Pick<RenderableBreakable, "health" | "maxHealth">): number {
  if (wall.maxHealth <= 0 || wall.health <= 0) {
    return 0;
  }
  return Math.max(1, Math.min(100, Math.floor((wall.health / wall.maxHealth) * 100)));
}

/** The target frame's health bar. */
export type TargetHealthBar = Pick<
  HudElements,
  "targetHealth" | "targetHealthFill" | "targetHealthLost" | "targetHealthText" | "targetHealthPips"
>;

/**
 * A wall's health on the target frame's bar (#3317): neutral, as a wall is
 * nobody's, the percentage alone, no pips, as walls do not regenerate, and
 * an empty track once it has crumbled.
 */
export function renderWallHealth(hud: TargetHealthBar, wall: RenderableBreakable): void {
  hud.targetHealth.classList.toggle("is-dead", wall.health <= 0);
  hud.targetHealth.classList.toggle("is-wall", true);
  paintHealthTint(hud.targetHealth, { dead: true, statuses: [] });
  const health = wallHealthPercent(wall);
  setStyle(hud.targetHealthFill.style, "width", percent(health / 100));
  setStyle(hud.targetHealthLost.style, "width", percent(0));
  setText(hud.targetHealthText, `${String(health)}%`);
  renderPips(hud.targetHealthPips, 0);
}

/**
 * The label on the target's health bar (#484): the percentage, which is
 * what players call, and for yourself and allies the hit points as well.
 * A foe, or anyone to a spectator, shows the percentage alone, as GW1
 * shows a foe's bar alone.
 */
export function targetHealthLabel(target: PlayerSnapshot, selfTeam: number | undefined): string {
  const percent = `${String(targetHealthPercent(target))}%`;
  if (target.dead) {
    return `${percent} · ${t("hud.targetDead")}`;
  }
  return target.team === selfTeam
    ? `${percent} · ${String(Math.round(target.health))} / ${String(Math.round(target.maxHealth))}`
    : percent;
}

/** The target frame's cast row icon, px (#727). */
const TARGET_CAST_ICON_PX = 20;

/** What the target frame's cast row shows (#484). */
export interface TargetCast {
  /** The skill's id, which picks its type badge: none for an unknown one. */
  readonly skillId: string;
  /** Its name, or its id if this client does not know it. */
  readonly name: string;
  /** How far the cast has run, 0 to 1. */
  readonly progress: number;
}

/** What the target is casting, or undefined: nothing, or an instant skill. */
export function targetCast(target: PlayerSnapshot): TargetCast | undefined {
  if (target.castingSkillId === undefined || target.castTotal <= 0) {
    return undefined;
  }
  return {
    skillId: target.castingSkillId,
    name: skillName(target.castingSkillId),
    progress: Math.max(0, Math.min(1, 1 - target.castRemaining / target.castTotal)),
  };
}

/** Whether self's weapon is swinging at the target the panel shows. */
export function isAttackingTarget(
  self: PlayerSnapshot,
  target: PlayerSnapshot | undefined,
): boolean {
  return target !== undefined && self.attackTargetSessionId === target.sessionId;
}

/** The leave question, shared by the button and the keyboard (#221). */
export interface LeaveControl {
  /** Ask "leave? yes / no", with focus on "no" so a stray Enter is harmless. */
  readonly open: () => void;
  /** Back to the button, and focus back to the game. */
  readonly close: () => void;
  readonly isOpen: () => boolean;
  /** Tab while asking: between "yes" and "no", never out to the page. */
  readonly cycleFocus: () => void;
}

/**
 * Fill the leave control: a "leave match (F10)" button that asks "leave?
 * yes / no" first, so a stray click or key cannot drop a player out of a
 * match.
 * In a `ranked` match (#3680) the question says leaving counts as a loss.
 */
export function renderLeave(hud: HudElements, onLeave: () => void, ranked: boolean): LeaveControl {
  let answers: readonly HTMLButtonElement[] = [];
  let left = false;
  const button = (label: string, onClick: () => void): HTMLButtonElement => {
    const node = document.createElement("button");
    node.type = "button";
    node.textContent = label;
    node.addEventListener("click", onClick);
    return node;
  };
  // Its icon, as every row in ☰ has (#3956); the name says it all, so alt "".
  const icon = (): HTMLImageElement => {
    const img = document.createElement("img");
    img.src = leaveIcon();
    img.alt = "";
    return img;
  };
  const control: LeaveControl = {
    open: () => {
      const question = document.createElement("span");
      question.textContent = t(ranked ? "hud.leaveRanked" : "hud.leaveQuestion");
      const yes = button(t("hud.leaveYes"), () => {
        if (!left) {
          left = true;
          onLeave();
        }
      });
      const no = button(t("hud.leaveNo"), control.close);
      answers = [yes, no];
      hud.leave.replaceChildren(icon(), question, yes, no);
      no.focus();
    },
    close: () => {
      answers = [];
      // The game listens on the window: nothing in the HUD keeps the keys.
      const focused = document.activeElement;
      if (focused instanceof HTMLElement && hud.leave.contains(focused)) {
        focused.blur();
      }
      // A phone shows only "leave" (#1297); the rest stays in its name.
      const leave = button("", control.open);
      const label = document.createElement("span");
      label.textContent = t("hud.leave");
      const extra = document.createElement("span");
      extra.className = "hud-leave-extra";
      extra.textContent = t("hud.leaveExtra");
      label.append(extra);
      leave.append(icon(), label);
      hud.leave.replaceChildren(leave);
    },
    isOpen: () => {
      return answers.length > 0;
    },
    cycleFocus: () => {
      const at = answers.findIndex((answer) => answer === document.activeElement);
      answers[(at + 1) % answers.length]?.focus();
    },
  };
  control.close();
  return control;
}

/** The queue's turning ring (#2743), as the top bar shows it. */
function queueRing(): HTMLElement {
  const ring = document.createElement("span");
  ring.className = "topbar-queue-ring";
  return ring;
}

/** A warmup as ☰ shows it (#4416): the queue's line, and whether this tab may leave the queue. */
export interface HudWarmup {
  readonly title: string;
  readonly canLeave: boolean;
}

/**
 * While the match is a warmup (#4416), ☰ is the queue's ring, the queue's
 * line its tooltip, and the list's first row is Leave Queue, which calls
 * `onLeaveQueue`. None puts ☰ back. The row going takes focus to leave's.
 * The line changes each second, so it stays out of the button's name.
 */
export function attachWarmup(
  hud: Pick<HudElements, "menuToggle" | "leaveQueue" | "leave">,
  onLeaveQueue: () => void,
): (warmup: HudWarmup | undefined) => void {
  hud.leaveQueue.addEventListener("click", onLeaveQueue);
  let warming = false;
  return (warmup) => {
    if (warmup === undefined) {
      if (warming) {
        hud.menuToggle.textContent = TOPBAR_FOLD_GLYPH;
        hud.menuToggle.setAttribute("aria-label", t("hud.menu"));
        hud.menuToggle.removeAttribute("title");
      }
    } else {
      if (!warming) {
        hud.menuToggle.replaceChildren(queueRing());
        hud.menuToggle.setAttribute("aria-label", t("hud.menuWarmup"));
      }
      hud.menuToggle.title = warmup.title;
    }
    warming = warmup !== undefined;
    const canLeave = warmup?.canLeave === true;
    if (!canLeave && document.activeElement === hud.leaveQueue) {
      hud.leave.querySelector("button")?.focus();
    }
    hud.leaveQueue.hidden = !canLeave;
  };
}

/** The match's ☰ (#3923), as the keyboard and the match drive it. */
export interface HudMenu {
  readonly isOpen: () => boolean;
  /** Drop the list, and shut any top-bar popover: one drop-down at a time. */
  readonly open: () => void;
  /** Put the list away, and the leave question in it; focus in it goes back to ☰. */
  readonly close: () => void;
  dispose(): void;
}

/**
 * Make ☰ open and shut the HUD's menu. A press on ☰ toggles it; one
 * anywhere else shuts it, as does a press on a row once the row has done
 * its work, as the top bar's fold does. Leave's row stays open: its
 * question asks in the row. A window a row opened sends focus back to ☰
 * when it shuts, its own button being folded away.
 */
export function attachHudMenu(
  hud: Pick<HudElements, "menuToggle" | "menu" | "leave" | "help" | "options" | "music">,
  leave: LeaveControl,
): HudMenu {
  const isOpen = (): boolean => !hud.menu.hidden;
  const paint = (open: boolean): void => {
    hud.menu.hidden = !open;
    hud.menuToggle.setAttribute("aria-expanded", String(open));
  };
  const open = (): void => {
    if (!isOpen()) {
      closeTopbarPopover();
      paint(true);
    }
  };
  const close = (): void => {
    if (!isOpen()) {
      return;
    }
    if (leave.isOpen()) {
      leave.close();
    }
    const focused = document.activeElement;
    paint(false);
    if (focused instanceof HTMLElement && hud.menu.contains(focused)) {
      hud.menuToggle.focus();
    }
  };
  const toggle = (): void => {
    if (isOpen()) {
      close();
    } else {
      open();
    }
  };
  // By the path the press took: leave's buttons are gone from the row by
  // the time it gets here, swapped for the question or back.
  const onRow = (event: MouseEvent): void => {
    const path = event.composedPath();
    if (path.some((node) => node instanceof HTMLButtonElement) && !path.includes(hud.leave)) {
      close();
    }
  };
  const onOutside = (event: PointerEvent): void => {
    const target = event.target;
    if (target instanceof Node && !hud.menuToggle.contains(target) && !hud.menu.contains(target)) {
      close();
    }
  };
  for (const trigger of [hud.help, hud.options, hud.music]) {
    refocusVia(trigger, () => (isOpen() ? trigger : hud.menuToggle));
  }
  hud.menuToggle.addEventListener("click", toggle);
  hud.menu.addEventListener("click", onRow);
  document.addEventListener("pointerdown", onOutside);
  return {
    isOpen,
    open,
    close,
    dispose() {
      document.removeEventListener("pointerdown", onOutside);
    },
  };
}

/** One profession icon for the target panel. */
export interface ProfessionIcon {
  readonly src: string;
  /** The profession's name, for `alt` and `title`. */
  readonly name: string;
}

/** A character's professions, as its one glyph shows them (#4520). */
export interface Professions {
  readonly primary: ProfessionId;
  readonly secondary: ProfessionId | undefined;
}

/**
 * The target's professions (#281), for its one glyph: the primary's icon
 * in the secondary's colour (#4520). None for no target, or for one
 * without a profession, like a training dummy.
 */
export function targetProfessions(target: PlayerSnapshot | undefined): Professions | undefined {
  return target?.primaryProfession === undefined
    ? undefined
    : { primary: target.primaryProfession, secondary: target.secondaryProfession };
}

/**
 * The target's weapon icon (#419), after its professions: what to watch
 * for in the fight. None for no target, no weapon or one this client does
 * not know.
 */
export function targetWeaponIcon(target: PlayerSnapshot | undefined): ProfessionIcon | undefined {
  return target?.weaponId === undefined ? undefined : weaponIcon(target.weaponId);
}

/** What each chain mark's icon says on hover (#916), as GW1 means it. */
const CHAIN_MARK_TITLE: Readonly<Record<ChainRole, MessageKey>> = {
  lead: "hud.chainLead",
  "off-hand": "hud.chainOffHand",
  dual: "hud.chainDual",
};

/**
 * The icon for your dagger chain mark on `target` (#916): which of your
 * chain attacks last hit it, while that mark runs. Nothing with no target
 * or no mark of yours on it; nobody else's mark ever shows.
 */
export function targetChainIcon(
  target: PlayerSnapshot | undefined,
  chainMark: (targetId: string) => ChainRole | undefined,
): ProfessionIcon | undefined {
  const role = target === undefined ? undefined : chainMark(target.sessionId);
  return role === undefined
    ? undefined
    : { src: chainMarkIcon(role), name: t(CHAIN_MARK_TITLE[role]) };
}

/** Touch the chain icon only when its mark changes, never every frame. */
function renderTargetChain(img: HTMLImageElement, icon: ProfessionIcon | undefined): void {
  setHidden(img, icon === undefined);
  if (icon !== undefined && img.title !== icon.name) {
    img.src = icon.src;
    img.alt = icon.name;
    img.title = icon.name;
  }
}

/** Replace the glyph and the weapon only when the target or its professions changed, never every frame. */
function renderTargetProfessions(container: HTMLElement, target: PlayerSnapshot | undefined): void {
  const professions = targetProfessions(target);
  const held = targetWeaponIcon(target);
  const key = [
    ...(professions === undefined
      ? []
      : [professionLabel(professions.primary, professions.secondary)]),
    ...(held === undefined ? [] : [held.name]),
  ].join(" / ");
  if (container.dataset.professions === key) {
    return;
  }
  container.dataset.professions = key;
  container.title = key;
  const shown: HTMLElement[] = [];
  if (professions !== undefined) {
    shown.push(createProfessionGlyph(professions.primary, professions.secondary));
  }
  if (held !== undefined) {
    const img = document.createElement("img");
    img.src = held.src;
    img.alt = held.name;
    img.title = held.name;
    shown.push(img);
  }
  container.replaceChildren(...shown);
}

/** What the cast row shows of a skill (#727): its icon, its type badge's markup and its name. */
export interface CastRowSkill {
  /** The bare plate for a skill this client does not know. */
  readonly icon: string;
  /** Empty for a skill this client does not know. */
  readonly badgeHtml: string;
  /** Its id, for a skill this client does not know. */
  readonly name: string;
}

export function castRowSkill(skillId: string): CastRowSkill {
  return {
    icon: skillIcon(skillId),
    badgeHtml: skillBadgeHtml(skillId),
    name: skillName(skillId),
  };
}

/** Paint the cast row's icon, badge and name, only when the skill changes. */
function setTargetCastSkill(hud: HudElements, skillId: string): void {
  if (hud.targetCast.dataset.skill === skillId) {
    return;
  }
  hud.targetCast.dataset.skill = skillId;
  const cast = castRowSkill(skillId);
  hud.targetCastIcon.src = cast.icon;
  hud.targetCastBadge.innerHTML = cast.badgeHtml;
  hud.targetCastName.textContent = cast.name;
}

function isFlashing(row: HTMLElement): boolean {
  return row.classList.contains("is-interrupted") || row.classList.contains("is-cancelled");
}

/**
 * Paint the target's cast, or clear the row the frame it ends. A flash
 * still running for this target keeps the row as it failed; one for an
 * earlier target is cleared, since it belongs to someone no longer shown.
 */
function renderTargetCast(hud: HudElements, target: PlayerSnapshot | undefined): void {
  const row = hud.targetCast;
  if (isFlashing(row)) {
    if (target !== undefined && row.dataset.target === target.sessionId) {
      return;
    }
    row.classList.remove("is-interrupted", "is-cancelled");
  }
  const cast = target === undefined ? undefined : targetCast(target);
  row.classList.toggle("is-active", cast !== undefined);
  if (target === undefined || cast === undefined) {
    return;
  }
  row.dataset.target = target.sessionId;
  setTargetCastSkill(hud, cast.skillId);
  setStyle(hud.targetCastFill.style, "width", percent(cast.progress));
}

/**
 * Flash the cast row when the target's cast is interrupted or cancelled
 * (#484), as a failed slot flashes (#300), however the snapshot that
 * ends the cast and this message are ordered.
 */
export function flashTargetCast(
  hud: HudElements,
  events: CombatMessage["events"],
  targetId: string | undefined,
): void {
  if (targetId === undefined) {
    return;
  }
  for (const failure of castFailures(events, targetId)) {
    hud.targetCast.dataset.target = targetId;
    setTargetCastSkill(hud, failure.skillId);
    hud.targetCast.classList.add("is-active");
    flashSlot(hud.targetCast, failure.kind);
  }
}

/** "Invulnerable 0:04": the seconds left, rounded up, as a clock (#1233). */
export function invulnerableLabel(seconds: number): string {
  const whole = Math.ceil(seconds);
  const minutes = Math.floor(whole / 60);
  return t("hud.invulnerable", {
    clock: `${String(minutes)}:${String(whole % 60).padStart(2, "0")}`,
  });
}

/**
 * Your team's Ghostly Hero's state (#1377), so Space on it is seen to
 * work: "follows you", "follows <name>" or "stays". `undefined` for any
 * other target.
 */
export function ghostLeaderLabel(
  self: PlayerSnapshot,
  target: PlayerSnapshot | undefined,
  names: ReadonlyMap<string, string>,
): string | undefined {
  const creature = target?.creature;
  if (creature?.kind !== "ghostly-hero" || target?.team !== self.team || target.dead) {
    return undefined;
  }
  const { leaderId } = creature;
  if (leaderId === null) {
    return t("hud.ghostStays");
  }
  return t("hud.ghostFollows", { leader: leaderName(leaderId, self.sessionId, names) });
}

/** A Ghostly Hero's leader as a viewer names it (#1419): "you", or the leader's name. */
function leaderName(
  leaderId: string,
  selfId: string | undefined,
  names: ReadonlyMap<string, string>,
): string {
  return leaderId === selfId ? t("hud.leaderYou") : (names.get(leaderId) ?? t("hud.leaderAlly"));
}

/**
 * The toast for your team's Ghostly Hero changing leader (#1419), from
 * two snapshots: "Ghostly Hero follows you", "… follows <name>", or
 * "Ghostly Hero stays" once it follows nobody, a leader named with their
 * signet (#3232). `undefined` for the first
 * snapshot, a spectator (`selfTeam` undefined), a foe's ghost, no change,
 * and a ghost dead in either snapshot: its death and its rise say nothing.
 */
export function ghostLeaderToast(
  before: Pick<MatchSnapshot, "players"> | undefined,
  after: Pick<MatchSnapshot, "players">,
  selfId: string,
  selfTeam: number | undefined,
  names: ReadonlyMap<string, string>,
): SignedLine | undefined {
  if (before === undefined || selfTeam === undefined) {
    return undefined;
  }
  const ghost = after.players.find(
    (player) => player.creature?.kind === "ghostly-hero" && player.team === selfTeam,
  );
  const was = before.players.find((player) => player.sessionId === ghost?.sessionId);
  if (ghost?.creature === undefined || was?.creature === undefined || ghost.dead || was.dead) {
    return undefined;
  }
  const { leaderId } = ghost.creature;
  if (leaderId === was.creature.leaderId) {
    return undefined;
  }
  if (leaderId === null) {
    return { key: "hud.ghostNameStays", params: { name: ghost.name } };
  }
  const leader = after.players.find((player) => player.sessionId === leaderId);
  return {
    key: "hud.ghostNameFollows",
    params: {
      name: ghost.name,
      leader:
        leaderId === selfId
          ? t("hud.leaderYou")
          : { name: leaderName(leaderId, selfId, names), signet: leader?.signet },
    },
  };
}

/**
 * A body's arena name plate (#3252): `name` with `signet` just left
 * of it, and `lead` before both when there is one.
 */
export interface Nameplate {
  readonly lead: string | undefined;
  readonly name: string;
  readonly signet: number | undefined;
}

/**
 * The arena name of a Ghostly Hero that follows someone (#1419),
 * "Ghostly Hero ›" before "you" or before its leader's signet (#3252)
 * and name; any other body's, a staying ghost's and a foe's ghost's
 * plain name and own signet. A spectator (`self` undefined) sees both
 * sides' leaders.
 */
export function ghostNameplate(
  player: PlayerSnapshot,
  self: PlayerSnapshot | undefined,
  players: readonly PlayerSnapshot[],
  names: ReadonlyMap<string, string>,
): Nameplate {
  const leaderId = player.creature?.kind === "ghostly-hero" ? player.creature.leaderId : null;
  if (leaderId === null || (self !== undefined && self.team !== player.team)) {
    return { lead: undefined, name: bodyName(player), signet: player.signet };
  }
  return {
    lead: `${player.name} ›`,
    name: leaderName(leaderId, self?.sessionId, names),
    // "you" goes unsigned, as in the leader toast (#3232).
    signet:
      leaderId === self?.sessionId
        ? undefined
        : players.find((other) => other.sessionId === leaderId)?.signet,
  };
}

/**
 * Whether a click on the target frame calls its target (#2737): the
 * primary button, and not on an effect's icon or a button in it.
 */
export function isTargetCallClick(event: MouseEvent): boolean {
  const from = event.target;
  return (
    event.button === 0 && !(from instanceof Element && from.closest("button, .effect") !== null)
  );
}

/**
 * Whether a click on the target frame calls `target`, or the breakable
 * `wall` when the target is one (#2737, #4585): a living foe or a
 * standing breakable while you are alive, as the `call-target` key. A
 * watcher calls nothing.
 */
export function isCallableTarget(
  self: PlayerSnapshot | undefined,
  target: PlayerSnapshot | undefined,
  wall: Pick<RenderableBreakable, "health"> | undefined,
): boolean {
  return (
    self !== undefined &&
    !self.dead &&
    isCallable(
      self.team,
      target !== undefined
        ? { kind: "body", team: target.team, dead: target.dead }
        : wall === undefined
          ? undefined
          : { kind: "breakable", health: wall.health },
    )
  );
}

/** Show `signet` on the target frame (#2819), touching it only when it changes. */
export function renderTargetSignet(
  hud: Pick<HudElements, "targetSignet" | "targetSignetShown">,
  signet: number | undefined,
): void {
  if (hud.targetSignetShown !== signet) {
    hud.targetSignetShown = signet;
    setSignet(hud.targetSignet, signet, SIGNET_TARGET_PX);
  }
}

/**
 * The target frame (#484): header, health bar and cast row.
 * `self` is `undefined` for a watcher (#480), who has no target but the player it follows.
 */
function renderTarget(
  hud: HudElements,
  self: PlayerSnapshot | undefined,
  target: PlayerSnapshot | undefined,
  stand: StandState | undefined,
  beacon: boolean,
  names: ReadonlyMap<string, string>,
  switches: readonly RenderableSwitch[],
  breakables: readonly RenderableBreakable[],
): void {
  renderTargetProfessions(hud.targetProfessions, target);
  renderTargetSignet(hud, target?.signet);
  const name =
    (target === undefined ? undefined : bodyName(target)) ??
    (self === undefined
      ? undefined
      : objectTargetName(self.targetSessionId, self.team, stand, beacon, switches, breakables));
  setHidden(hud.targetPanel, name === undefined && !hud.showsNoTarget);
  setText(hud.targetText, name ?? t("hud.noTarget"));
  setHidden(hud.targetBot, target?.bot !== true);
  setHidden(hud.attacking, self === undefined || !isAttackingTarget(self, target));
  const invulnerable = target === undefined || target.dead ? 0 : target.invulnerableSeconds;
  setHidden(hud.targetInvulnerable, invulnerable <= 0);
  setText(hud.targetInvulnerable, invulnerable > 0 ? invulnerableLabel(invulnerable) : "");
  const leader = self === undefined ? undefined : ghostLeaderLabel(self, target, names);
  setHidden(hud.targetLeader, leader === undefined);
  setText(hud.targetLeader, leader ?? "");
  // Armor on hover: a number to look up, not to read at a glance. A
  // living foe or a standing breakable, while you are alive, is one a
  // click calls (#2737, #4585).
  const armor = target === undefined ? "" : t("hud.armor", { armor: target.armor });
  const wall = target === undefined ? targetWall(self?.targetSessionId, breakables) : undefined;
  const callable = isCallableTarget(self, target, wall);
  const title = callable ? [armor, t("hud.callTarget")].filter(Boolean).join("\n") : armor;
  if (hud.targetPanel.title !== title) {
    hud.targetPanel.title = title;
  }
  hud.targetPanel.classList.toggle("is-callable", callable);
  setHidden(hud.targetHealth, target === undefined && wall === undefined);
  if (wall !== undefined) {
    renderWallHealth(hud, wall);
  }
  if (target !== undefined) {
    hud.targetHealth.classList.toggle("is-dead", target.dead);
    hud.targetHealth.classList.toggle("is-wall", false);
    paintHealthTint(hud.targetHealth, target);
    setStyle(hud.targetHealthFill.style, "width", percent(targetHealthPercent(target) / 100));
    setStyle(hud.targetHealthLost.style, "width", percent(lostHealthPercent(target) / 100));
    setText(hud.targetHealthText, targetHealthLabel(target, self?.team));
    renderPips(hud.targetHealthPips, target.healthPips);
  }
  renderTargetCast(hud, target);
}

/** The effects monitor's icons in the HUD, px (#834). */
const EFFECT_ICON_PX = 24;

/** The target frame's effect icons, px (#835). */
const TARGET_EFFECT_ICON_PX = 16;

/**
 * The target frame's effects (#835): the target's statuses as your own
 * monitor would show them, the tick on an enchantment you put on it.
 * None with no target, a dead one, or no match clock.
 */
export function targetEffectRows(
  selfId: string,
  target: PlayerSnapshot | undefined,
  casters: ReadonlyMap<string, EffectCaster>,
  now: number | undefined,
): EffectRow[] {
  return target === undefined || target.dead || now === undefined
    ? []
    : effectRows(target, selfId, casters, now);
}

/** How far past the latest snapshot the effects count down, s: ten snapshots. */
const MAX_CLOCK_LEAD_SECONDS = 0.5;

/**
 * The match clock now: the latest snapshot's, plus the time since it
 * arrived, so a duration bar drains between snapshots. Each new snapshot
 * starts it again; a host gone quiet, or a match over, stops it soon after.
 */
function matchNow(hud: HudElements, matchSeconds: number): number {
  const nowMs = performance.now();
  if (matchSeconds !== hud.clock.matchSeconds) {
    hud.clock = { matchSeconds, arrivedMs: nowMs };
  }
  return matchSeconds + Math.min(MAX_CLOCK_LEAD_SECONDS, (nowMs - hud.clock.arrivedMs) / 1000);
}

/**
 * A watcher's target frame (#480): the player it follows, as a player's
 * frame shows its target. `viewerId` is the watcher's, which no body has.
 * `updateHud` draws the rest, with no self.
 */
export function updateFollowed(
  hud: HudElements,
  viewerId: string,
  followed: PlayerSnapshot | undefined,
  match: MatchSnapshot,
): void {
  const names = new Map(match.players.map((player) => [player.sessionId, player.name]));
  const casters = new Map(match.players.map((player) => [player.sessionId, player]));
  renderTarget(hud, undefined, followed, match.stand, false, names, [], []);
  renderTargetChain(hud.targetChain, undefined);
  hud.targetEffects.update(
    targetEffectRows(viewerId, followed, casters, matchNow(hud, match.elapsedSeconds)),
  );
}

/**
 * What the centre line says while you are dead (#3367): when you are
 * back, or to wait for a resurrection; `undefined` alive, while the
 * host has not said, and once the match is over: a finished match stops
 * ticking, and its last count would stand frozen under the result.
 */
export function respawnLine(
  self: PlayerSnapshot,
  phase: MatchSnapshot["phase"] | undefined,
): string | undefined {
  if (!self.dead || self.respawnIn === undefined || phase === "finished") {
    return undefined;
  }
  return self.respawnIn === null
    ? t("hud.respawnResurrectionOnly")
    : t("hud.respawnIn", { seconds: Math.max(1, self.respawnIn) });
}

export function updateHud(
  hud: HudElements,
  self: PlayerSnapshot | undefined,
  target: PlayerSnapshot | undefined,
  skillBar: readonly (SkillSlot | null)[],
  /** Units each slot's skill holds, by slot (#463). */
  adrenaline: readonly number[],
  /** Seconds until that is lost out of combat, `null` with none held (#828). */
  adrenalineLossIn: number | null,
  /** Your chain mark on a target, still running (#916). */
  chainMark: (targetId: string) => ChainRole | undefined,
  walls: readonly Segment[],
  /** The match's length, from the host (#476); `null` for none. */
  timeLimitSeconds: number | null,
  /** The map's mode (#476), which decides what the scoreboard counts (#1200). */
  mode: MatchMode,
  /** The map's stand is a Storm Beacon (#2694). */
  beacon: boolean,
  /** The map's levers, for the target frame to say what one works (#3236). */
  switches: readonly RenderableSwitch[],
  /** The map's breakable walls, for the target frame to show one's health (#3317). */
  breakables: readonly RenderableBreakable[],
  match?: MatchSnapshot,
): void {
  if (match !== undefined) {
    renderScoreboard(
      hud.scoreboardText,
      scoreboardParts(
        match.players,
        self?.team,
        match.elapsedSeconds,
        timeLimitSeconds,
        mode,
        match,
      ),
      self?.team,
    );
    renderEnemyPips(hud.enemies, enemyPips(match.players, self?.team), self?.team);
    renderCarriers(hud.carriers, carrierLines(match, self?.team), self?.team);
    // Held in the spawn until the start (#3818).
    const waiting = preMatchLine(match);
    setHidden(hud.preMatch, waiting === undefined);
    if (waiting !== undefined) {
      setText(hud.preMatch, waiting);
    }

    if (match.phase === "finished") {
      setStyle(hud.result.style, "display", "");
      setText(
        hud.result,
        describeOutcome(match.winningTeam, match.endReason, self?.team, match.aggression),
      );
    } else {
      setStyle(hud.result.style, "display", "none");
    }
  }

  if (self === undefined) {
    setHidden(hud.respawn, true);
    return;
  }

  const respawn = respawnLine(self, match?.phase);
  setHidden(hud.respawn, respawn === undefined);
  if (respawn !== undefined) {
    setText(hud.respawn, respawn);
  }

  const healthText = t("hud.health", {
    health: Math.round(self.health),
    max: Math.round(self.maxHealth),
  });
  setBar(hud.healthFill, hud.healthText, self.health, self.maxHealth, healthText);
  setStyle(hud.healthLost.style, "width", percent(lostHealthPercent(self) / 100));
  paintHealthTint(hud.healthRow, self);
  renderMorale(hud.morale, self.morale);
  const bundle = match === undefined ? undefined : carriedBundle(match, self.sessionId);
  setHidden(hud.dropBundle, bundle === undefined);
  if (bundle !== undefined) {
    setText(hud.dropBundle, t(DROP_LABELS[bundle]));
  }
  // Counted to the ceiling overcast leaves, the rest of the bar greyed (#461).
  const energyText = t("hud.energy", {
    energy: energyLabel(self.energy, self.maxEnergy, self.overcast),
  });
  setBar(hud.energyFill, hud.energyText, self.energy, self.maxEnergy, energyText);
  renderOvercastBand(hud.energyOvercast, self.overcast, self.maxEnergy);
  renderPips(hud.healthPips, self.healthPips);
  renderPips(hud.energyPips, self.energyPips);
  // Armor and weapon: both are numbers that change what a fight does, so
  // hiding them would be the HUD lying by omission. Adrenaline is each
  // slot's own (#463).
  setText(
    hud.gearText,
    self.weaponId === undefined
      ? t("hud.armor", { armor: self.armor })
      : t("hud.armorWeapon", { armor: self.armor, weapon: itemName(self.weaponId) }),
  );

  const names = new Map(match?.players.map((player) => [player.sessionId, player.name]));
  const casters = new Map(match?.players.map((player) => [player.sessionId, player]));
  const now = match === undefined ? undefined : matchNow(hud, match.elapsedSeconds);
  hud.effects.update(
    self.dead || now === undefined
      ? []
      : [
          ...effectRows(self, self.sessionId, casters, now),
          ...maintainedRows(match?.players ?? [], self.sessionId),
        ],
  );

  renderTarget(hud, self, target, match?.stand, beacon, names, switches, breakables);
  renderTargetChain(hud.targetChain, targetChainIcon(target, chainMark));
  hud.targetEffects.update(targetEffectRows(self.sessionId, target, casters, now));

  // Grey out skills the player cannot currently afford or the weapon in
  // hand cannot use (#417), and mark those that cannot reach the target. The server is still the authority on
  // whether a cast is legal — these are hints, not gates (brief §32).
  const buttons = hud.skillBar.querySelectorAll("button");
  const reducedMotion = prefersReducedMotion();
  const fill = castFill(skillBar, self);
  const companion = match === undefined ? undefined : ownCompanion(match.players, self);
  const far = outOfRange(skillBar, self, target, companion, walls);
  const unwielded = wrongWeapon(skillBar, self);
  const barred = silenced(skillBar, self);
  const lit = midAction(skillBar);
  hud.slotTips.casting(fill?.slot);
  hud.slotTips.refresh();
  paintKnockdown(hud.skillBar, self.knockdownRemaining);
  skillBar.forEach((slot, index) => {
    const button = buttons[index];
    if (button === undefined || slot === null) {
      return;
    }
    // Lit for as long as the snapshot says it casts, however it ends (#300),
    // and filling as it goes (#485).
    button.classList.toggle("is-casting", index === fill?.slot);
    paintCastFill(button, index === fill?.slot ? fill.fraction : undefined);
    button.classList.toggle("is-out-of-range", far[index] === true);
    button.classList.toggle("is-unaffordable", !slotAffordable(slot, self, adrenaline[index] ?? 0));
    // Lit from the bottom as it charges (#826): empty before any message.
    paintAdrenalineFill(button, adrenalineFill(slot, adrenaline[index] ?? 0));
    // Blinking for the last seconds before it is lost (#828).
    button.classList.toggle(
      "is-adrenaline-fading",
      adrenalineFading(adrenaline[index] ?? 0, adrenalineLossIn),
    );
    button.classList.toggle("is-wrong-weapon", unwielded[index] === true);
    button.classList.toggle("is-silenced", barred[index] === true);
    button.classList.toggle("is-mid-action", lit[index] === true);
    // An echo's copy drains its strip as its time runs out (#1154).
    if (now !== undefined) {
      paintEchoStrip(button, slot, now, reducedMotion);
    }
  });
}
