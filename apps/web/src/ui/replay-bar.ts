import { t } from "../i18n/index.js";
import { REPLAY_SPEEDS, type ReplaySpeed } from "../replay/replay-player.js";
import { formatClock } from "./hud.js";
import { button, h } from "./kit.js";

/** How far an arrow key goes (#6134), and with Shift, s. */
const JUMP_SECONDS = 5;
const LONG_JUMP_SECONDS = 30;

/** What the pointer's label keeps clear of the window's edges, px. */
const HOVER_INSET = 4;

/** A death on the timeline (#6134). */
export interface DeathMark {
  readonly seconds: number;
  readonly name: string;
  /** On the side the replay is watched from. */
  readonly own: boolean;
}

export interface ReplayBarOptions {
  readonly totalSeconds: number;
  /** The recording stops early: said from the start. */
  readonly cutShort: boolean;
  readonly onPlaying: (playing: boolean) => void;
  readonly onSpeed: (speed: ReplaySpeed) => void;
  /** To this many seconds past the start. */
  readonly onSeek: (seconds: number) => void;
  /** The camera is let go (#6135), or is to follow again. */
  readonly onFreeCamera: (free: boolean) => void;
}

export interface ReplayBar {
  readonly element: HTMLElement;
  /** Presses the key if it is one of a replay's; whether it is. */
  press(key: ReplayKey): boolean;
  update(elapsedSeconds: number): void;
  /** Marks `deaths`, and no others. */
  mark(deaths: readonly DeathMark[]): void;
  /** Whom the camera follows (#6135), by name; `null` while it is nobody. */
  following(name: string | null): void;
  /** The camera is free, or follows again, by other means than the bar. */
  freeCamera(free: boolean): void;
  /** A seek is under way, `done` of it, 0 to 1. */
  seeking(done: number): void;
  /** It has landed: the time is the replay's again, and there may be more to play. */
  landed(): void;
  /** Nothing more to play: its buttons are done. */
  over(): void;
}

/** What a replay's keys are told by. */
export type ReplayKey = Pick<
  KeyboardEvent,
  "code" | "shiftKey" | "ctrlKey" | "altKey" | "metaKey" | "repeat"
>;

/** The time at `clientX` on a track of `total` s that spans `left` to `left + width`. */
export function timeAt(
  clientX: number,
  { left, width }: { readonly left: number; readonly width: number },
  total: number,
): number {
  return width > 0 ? Math.min(1, Math.max(0, (clientX - left) / width)) * total : 0;
}

/** Where `seconds` is on a track of `total` s, 0 to 1. */
export function trackShare(seconds: number, total: number): number {
  return total > 0 ? Math.min(1, Math.max(0, seconds / total)) : 0;
}

/**
 * Where a label `width` wide that is to be centred on `x` is centred
 * instead, to stay inside a window `room` wide (#6135). One wider than
 * the window keeps its start.
 */
export function hoverCentre(x: number, width: number, room: number): number {
  const half = width / 2 + HOVER_INSET;
  return Math.max(half, Math.min(room - half, x));
}

/** A replay's strip (#6133): the timeline (#6134), Play or Pause, the speeds, whom the camera follows (#6135), and how far it is. */
export function createReplayBar(options: ReplayBarOptions): ReplayBar {
  const { totalSeconds, cutShort, onPlaying, onSpeed, onSeek, onFreeCamera } = options;
  const element = h("div", "replay-bar");
  element.setAttribute("role", "group");
  element.setAttribute("aria-label", t("replay.title"));
  let playing = true;
  let ended = false;
  let speedNow: ReplaySpeed = 1;
  let elapsed = 0;
  /** Where the seek under way goes, and where the handle is dragged to, s. */
  let target: number | undefined;
  let dragged: number | undefined;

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

  const timeline = element.appendChild(h("div", "replay-timeline"));
  const track = timeline.appendChild(h("div", "replay-track"));
  track.setAttribute("role", "slider");
  track.setAttribute("aria-label", t("replay.timeline"));
  track.setAttribute("aria-valuemin", "0");
  track.setAttribute("aria-valuemax", String(Math.floor(totalSeconds)));
  track.tabIndex = 0;
  const played = track.appendChild(h("div", "replay-played"));
  const marks = track.appendChild(h("div", "replay-deaths"));
  const handle = track.appendChild(h("div", "replay-handle"));
  const hover = track.appendChild(h("div", "replay-hover"));
  hover.hidden = true;
  const time = timeline.appendChild(h("span", "replay-time"));

  const percent = (seconds: number): string =>
    `${(trackShare(seconds, totalSeconds) * 100).toFixed(2)}%`;
  const show = (): void => {
    const at = dragged ?? target ?? elapsed;
    const left = percent(at);
    if (handle.style.left !== left) {
      handle.style.left = left;
      played.style.width = left;
    }
    const text = `${formatClock(at)} / ${formatClock(totalSeconds)}`;
    if (time.textContent !== text) {
      time.textContent = text;
      track.setAttribute("aria-valuenow", String(Math.floor(at)));
      track.setAttribute("aria-valuetext", text);
    }
  };
  const seek = (seconds: number): void => {
    target = Math.min(totalSeconds, Math.max(0, seconds));
    show();
    onSeek(target);
  };

  /** The deaths' marks, and what each says under the pointer. */
  let said = new Map<unknown, string>();
  const pointedAt = (event: PointerEvent): number =>
    timeAt(event.clientX, track.getBoundingClientRect(), totalSeconds);
  const point = (event: PointerEvent): void => {
    const at = pointedAt(event);
    const death = dragged === undefined ? said.get(event.target) : undefined;
    hover.hidden = false;
    hover.textContent = death ?? formatClock(at);
    const { left, width } = track.getBoundingClientRect();
    const centre = hoverCentre(
      left + trackShare(at, totalSeconds) * width,
      hover.getBoundingClientRect().width,
      document.documentElement.clientWidth,
    );
    hover.style.left = `${(((centre - left) / width) * 100).toFixed(2)}%`;
  };
  track.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) {
      return;
    }
    // No focus either, as `press`; and no text selected under a drag.
    event.preventDefault();
    track.setPointerCapture(event.pointerId);
    dragged = pointedAt(event);
    point(event);
    show();
  });
  track.addEventListener("pointermove", (event) => {
    if (dragged !== undefined) {
      dragged = pointedAt(event);
      show();
    }
    point(event);
  });
  track.addEventListener("pointerup", (event) => {
    if (dragged !== undefined) {
      dragged = undefined;
      seek(pointedAt(event));
    }
    // A finger lifted points at nothing.
    hover.hidden = event.pointerType !== "mouse";
  });
  track.addEventListener("pointercancel", () => {
    dragged = undefined;
    hover.hidden = true;
    show();
  });
  track.addEventListener("pointerleave", () => {
    hover.hidden = true;
  });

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
  const pick = (speed: ReplaySpeed): void => {
    choose(speed);
    onSpeed(speed);
  };
  const choices = REPLAY_SPEEDS.map((speed) => {
    const choice = press(t("replay.speed", { speed }), "replay-speed", () => {
      pick(speed);
    });
    speeds.appendChild(choice);
    return { speed, choice };
  });
  function choose(chosen: ReplaySpeed): void {
    speedNow = chosen;
    for (const { speed, choice } of choices) {
      choice.setAttribute("aria-pressed", String(speed === chosen));
    }
  }
  choose(1);
  /** The next speed up or down, if there is one. */
  const shift = (step: 1 | -1): void => {
    const next = REPLAY_SPEEDS[REPLAY_SPEEDS.indexOf(speedNow) + step];
    if (next !== undefined && !ended) {
      pick(next);
    }
  };
  const setEnded = (over: boolean): void => {
    ended = over;
    play.disabled = over;
    for (const { choice } of choices) {
      choice.disabled = over;
    }
  };

  // One group, so a narrow strip wraps the name and its button together.
  const cameraGroup = element.appendChild(h("div", "replay-camera"));
  const camera = cameraGroup.appendChild(h("span", "replay-following"));
  camera.setAttribute("role", "status");
  let free = false;
  let followed: string | null = null;
  const showCamera = (): void => {
    const text = free
      ? t("replay.freeCamera")
      : followed === null
        ? ""
        : t("replay.following", { name: followed });
    if (camera.textContent !== text) {
      camera.textContent = text;
      camera.title = text;
    }
    freeButton.setAttribute("aria-pressed", String(free));
  };
  const toggleFree = (): void => {
    free = !free;
    showCamera();
    onFreeCamera(free);
  };
  const freeButton = cameraGroup.appendChild(
    press(t("replay.freeCamera"), "replay-free", toggleFree),
  );
  showCamera();

  const progress = element.appendChild(h("span", "replay-seeking"));
  if (cutShort) {
    element.appendChild(h("span", "replay-cut-short", t("replay.cutShort")));
  }
  show();
  return {
    element,
    press({ code, shiftKey, ctrlKey, altKey, metaKey, repeat }) {
      if (ctrlKey || altKey || metaKey) {
        return false;
      }
      const jump = shiftKey ? LONG_JUMP_SECONDS : JUMP_SECONDS;
      const once = (act: () => void): void => {
        if (!repeat) {
          act();
        }
      };
      switch (code) {
        case "Space":
          once(toggle);
          return true;
        case "ArrowLeft":
          seek((target ?? elapsed) - jump);
          return true;
        case "ArrowRight":
          seek((target ?? elapsed) + jump);
          return true;
        case "BracketLeft":
          once(() => {
            shift(-1);
          });
          return true;
        case "BracketRight":
          once(() => {
            shift(1);
          });
          return true;
        case "KeyV":
          once(toggleFree);
          return true;
        case "Home":
          once(() => {
            seek(0);
          });
          return true;
        default:
          return false;
      }
    },
    update(elapsedSeconds) {
      elapsed = elapsedSeconds;
      show();
    },
    mark(deaths) {
      said = new Map();
      const stacked = new Map<number, number>();
      marks.replaceChildren(
        ...deaths.map(({ seconds, name, own }) => {
          const mark = h("div", "replay-death");
          mark.classList.toggle("is-own", own);
          // Two at one time stand side by side.
          const before = stacked.get(seconds) ?? 0;
          stacked.set(seconds, before + 1);
          mark.style.left = `calc(${percent(seconds)} + ${String(before * 2)}px)`;
          said.set(mark, t("replay.diedAt", { name, time: formatClock(seconds) }));
          return mark;
        }),
      );
    },
    following(name) {
      followed = name;
      showCamera();
    },
    freeCamera(on) {
      free = on;
      showCamera();
    },
    seeking(done) {
      progress.textContent = t("replay.seeking", { percent: Math.floor(done * 100) });
    },
    landed() {
      target = undefined;
      progress.textContent = "";
      setEnded(false);
    },
    over() {
      setEnded(true);
    },
  };
}
