import { t } from "../i18n/index.js";
import { REPLAY_SPEEDS, type ReplaySpeed } from "../replay/replay-player.js";
import { formatClock } from "./hud.js";
import { button, h } from "./kit.js";

export interface ReplayBarOptions {
  readonly totalSeconds: number;
  /** The recording stops early: said from the start. */
  readonly cutShort: boolean;
  readonly onPlaying: (playing: boolean) => void;
  readonly onSpeed: (speed: ReplaySpeed) => void;
}

export interface ReplayBar {
  readonly element: HTMLElement;
  /** Play or Pause, whichever its button says (Space). */
  toggle(): void;
  update(elapsedSeconds: number): void;
  /** Nothing more to play: its buttons are done. */
  over(): void;
}

/** A replay's strip (#6133): Play or Pause, the speeds, and how far it is. */
export function createReplayBar(options: ReplayBarOptions): ReplayBar {
  const { totalSeconds, cutShort, onPlaying, onSpeed } = options;
  const element = h("div", "replay-bar");
  element.setAttribute("role", "group");
  element.setAttribute("aria-label", t("replay.title"));
  let playing = true;
  let ended = false;

  /** A mouse's press leaves no focus behind, or the next Space would press it again. */
  const press = (label: string, className: string, onClick: () => void): HTMLButtonElement => {
    const pressed = button(label, className, onClick);
    pressed.addEventListener("click", (event) => {
      if (event.detail > 0) {
        pressed.blur();
      }
    });
    return pressed;
  };

  const toggle = (): void => {
    if (ended) {
      return;
    }
    playing = !playing;
    play.textContent = t(playing ? "replay.pause" : "replay.play");
    onPlaying(playing);
  };
  const play = element.appendChild(press(t("replay.pause"), "replay-play", toggle));

  const speeds = element.appendChild(h("div", "replay-speeds"));
  speeds.setAttribute("role", "group");
  speeds.setAttribute("aria-label", t("replay.speedLabel"));
  const choices = REPLAY_SPEEDS.map((speed) => {
    const choice = press(t("replay.speed", { speed }), "replay-speed", () => {
      choose(speed);
      onSpeed(speed);
    });
    speeds.appendChild(choice);
    return { speed, choice };
  });
  function choose(chosen: ReplaySpeed): void {
    for (const { speed, choice } of choices) {
      choice.setAttribute("aria-pressed", String(speed === chosen));
    }
  }
  choose(1);

  const time = element.appendChild(h("span", "replay-time"));
  if (cutShort) {
    element.appendChild(h("span", "replay-cut-short", t("replay.cutShort")));
  }
  const update = (elapsedSeconds: number): void => {
    const text = `${formatClock(elapsedSeconds)} / ${formatClock(totalSeconds)}`;
    if (time.textContent !== text) {
      time.textContent = text;
    }
  };
  update(0);
  return {
    element,
    toggle,
    update,
    over() {
      ended = true;
      play.disabled = true;
      for (const { choice } of choices) {
        choice.disabled = true;
      }
    },
  };
}
