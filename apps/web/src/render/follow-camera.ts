import type { Vec2 } from "@vibewars/game-core";

import { createSecondaryPress } from "../input/secondary-press.js";
import { FINGER_SLOP_PX } from "../input/touch-gesture.js";
import { prefersReducedMotion } from "../ui/recharge-overlay.js";
import type { ArenaViewport } from "./arena-viewport.js";
import {
  NO_COVER,
  VIEW_STEPS,
  createCameraRig,
  dropPan,
  leash,
  panBy,
  releasePan,
  stepCamera,
  unleash,
  wheelNotch,
  type CameraView,
  type Cover,
  type Size,
} from "./camera-rig.js";

/**
 * The follow camera's per-frame wiring (#440), one helper the match view
 * and the Training Ground both call, so the two cameras cannot drift. It
 * owns the right button (#442): a drag pans, a click goes to
 * `onSecondaryClick`. It owns fingers too (#3781): a drag pans, a pinch
 * zooms as the wheel, a tap goes to `onTap` and a long-press to
 * `onLongPress` (#3878).
 *
 * The stage carries `data-zoom-step`, `data-zoom` (CSS px per world
 * unit) and `data-camera="<x>,<y>"` for the e2e specs, written only when
 * they change.
 */
/** Where you are, whether you are dead, and when you may next take a portal. */
export interface Body extends Vec2 {
  readonly dead: boolean;
  /** Changes on each teleport (#3030): the view snaps to the exit, with no glide. */
  readonly teleportReadyAt: number;
}

/** What the camera shows now (#3222): read-only, for the tutorial's checks. */
export interface CameraLook {
  /** Index into `VIEW_STEPS`: the step zoomed to, not the eased height. */
  readonly step: number;
  /** The right button is held in a drag. */
  readonly panning: boolean;
  readonly view: CameraView;
  /** The canvas, CSS px. */
  readonly viewport: Size;
}

export interface FollowCamera {
  /**
   * Step the camera toward `self`, or hold it where it is without one.
   * A dead `self` drops a pan at once, with no glide (#442).
   */
  frame(deltaSeconds: number, self: Body | undefined): void;
  /** An RMB click, not a drag, at the world point under the pointer on release (#438). */
  onSecondaryClick(handler: (world: Vec2) => void): void;
  /**
   * A finger's tap, at the world point it pressed (#3781), with how many
   * world units `FINGER_SLOP_PX` is at the zoom shown.
   */
  onTap(handler: (world: Vec2, slop: number) => void): void;
  /** A finger's long-press, at the world point it pressed (#3878). */
  onLongPress(handler: (world: Vec2) => void): void;
  /**
   * A new session on `arena`, e.g. another training scenario: back to
   * `Default`, and the view snaps there with no glide.
   */
  restart(arena: Size): void;
  /** The match jumped to another time (#6134): the view snaps to the body, its zoom kept; a free one stays. */
  snap(): void;
  /**
   * `false` frees the camera (#6135): a pan takes the view anywhere, and
   * it stays there. `true` brings it back to the body of the next frame.
   */
  setLeashed(leashed: boolean): void;
  /** What it shows as of the last frame, or nothing before the first. */
  look(): CameraLook | undefined;
  /** What the HUD covers from now on, kept clear by the edge markers; none until this is called. */
  setCover(next: Cover): void;
  dispose(): void;
}

export function attachFollowCamera(
  viewport: ArenaViewport,
  stage: HTMLElement,
  arena: Size,
  /** The canvas whose view box sets the zoom: a match's (#709). */
  scaleTo: () => Size,
): FollowCamera {
  let rig = createCameraRig();
  let cover = NO_COVER;
  let teleportReadyAt: number | undefined;
  let shown: CameraView | undefined;
  /** Back on the leash with the next frame, which knows whose. */
  let leashing = false;
  viewport.setArenaBounds(arena.width, arena.height);
  const offWheel = viewport.onWheelNotch((direction) => {
    rig = wheelNotch(rig, direction);
  });
  let onFingerTap: (world: Vec2, slop: number) => void = () => undefined;
  let onFingerLongPress: (world: Vec2) => void = () => undefined;
  const offFinger = viewport.onFinger((event) => {
    switch (event.kind) {
      case "pan":
        // The world follows the finger, so the view looks against it.
        rig = panBy(rig, { x: -event.delta.x, y: -event.delta.y }, viewport.size(), scaleTo());
        break;
      case "pan-end":
        rig = releasePan(rig);
        break;
      case "pinch":
        rig = wheelNotch(rig, event.notch);
        break;
      case "tap":
        onFingerTap(event.world, FINGER_SLOP_PX / (shown?.zoom ?? 1));
        break;
      case "long-press":
        onFingerLongPress(event.world);
        break;
    }
  });
  const press = createSecondaryPress();
  let onClick: (world: Vec2) => void = () => undefined;
  const offButton = viewport.onButton(({ button, phase, world, screen }) => {
    if (button !== "right") {
      return;
    }
    if (phase === "down") {
      press.down(screen, performance.now());
      return;
    }
    const outcome = phase === "move" ? press.move(screen) : press.up(performance.now());
    switch (outcome.kind) {
      case "pan-start":
      case "pan-move":
        rig = panBy(rig, outcome.delta, viewport.size(), scaleTo());
        break;
      case "click":
        rig = releasePan(rig);
        onClick(world);
        break;
      case "pan-end":
        rig = releasePan(rig);
        break;
      case "none":
        if (phase === "up") {
          rig = releasePan(rig);
        }
        break;
    }
  });

  const mark = (name: string, value: string): void => {
    if (stage.dataset[name] !== value) {
      stage.dataset[name] = value;
    }
  };

  return {
    frame(deltaSeconds, self) {
      if (self === undefined) {
        return;
      }
      if (leashing) {
        leashing = false;
        rig = leash(rig, self);
        teleportReadyAt = undefined;
      }
      if (self.dead && rig.leashed) {
        rig = dropPan(rig);
      }
      if (
        rig.leashed &&
        teleportReadyAt !== undefined &&
        self.teleportReadyAt !== teleportReadyAt
      ) {
        rig = { ...rig, last: undefined };
      }
      teleportReadyAt = self.teleportReadyAt;
      const stepped = stepCamera(
        rig,
        {
          self: { x: self.x, y: self.y },
          viewport: viewport.size(),
          scaleTo: scaleTo(),
          reducedMotion: prefersReducedMotion(),
        },
        deltaSeconds,
      );
      rig = stepped.rig;
      shown = stepped.view;
      viewport.setCamera(stepped.view, cover);
      mark("zoomStep", VIEW_STEPS[rig.step]?.name ?? "");
      mark("zoom", stepped.view.zoom.toFixed(4));
      mark("camera", `${String(Math.round(stepped.view.x))},${String(Math.round(stepped.view.y))}`);
    },
    onSecondaryClick(handler) {
      onClick = handler;
    },
    onTap(handler) {
      onFingerTap = handler;
    },
    onLongPress(handler) {
      onFingerLongPress = handler;
    },
    look() {
      return shown === undefined
        ? undefined
        : { step: rig.step, panning: rig.panning, view: shown, viewport: viewport.size() };
    },
    restart(next) {
      viewport.setArenaBounds(next.width, next.height);
      rig = createCameraRig();
      leashing = false;
      teleportReadyAt = undefined;
    },
    snap() {
      if (!rig.leashed) {
        return;
      }
      rig = { ...dropPan(rig), last: undefined };
      teleportReadyAt = undefined;
    },
    setLeashed(leashed) {
      leashing = leashed && !rig.leashed;
      if (!leashed) {
        rig = unleash(rig);
      }
    },
    setCover(next) {
      cover = next;
    },
    dispose() {
      offWheel();
      offButton();
      offFinger();
      delete stage.dataset.zoomStep;
      delete stage.dataset.zoom;
      delete stage.dataset.camera;
    },
  };
}
