/**
 * The worker a replay plays in (#6133, ADR-0071): a tick of an 8v8 costs
 * more than the page has to give, and a worker's timers are not throttled.
 * It is handed the replay, the map and its rules once, and from then on is
 * a `ReplayPlayer` at the other end of a port.
 */
import { createReplayRun } from "@vibewars/game-session";

import {
  createReplayPlayer,
  type ReplayCommand,
  type ReplayMessage,
  type ReplayPlayer,
} from "./replay-player.js";

let player: ReplayPlayer | undefined;

const post = (message: ReplayMessage): void => {
  postMessage(message);
};

function obey(command: ReplayCommand): void {
  switch (command.kind) {
    case "load": {
      const { replay, map, matchRules, names, openTick } = command;
      player = createReplayPlayer(
        () => createReplayRun(replay, map, matchRules, names),
        openTick,
        replay.overrunBy !== null,
        post,
        {
          now: () => performance.now(),
          after: (ms, then) => {
            const timer = setTimeout(then, ms);
            return () => {
              clearTimeout(timer);
            };
          },
        },
      );
      return;
    }
    case "play":
      player?.play();
      return;
    case "pause":
      player?.pause();
      return;
    case "speed":
      player?.setSpeed(command.speed);
      return;
    case "follow":
      player?.follow(command.id);
      return;
    case "seek":
      player?.seek(command.tick, command.seek);
      return;
  }
}

// A throw, here or in a tick's timer, reaches the page as the worker's `error`.
onmessage = (event: MessageEvent<ReplayCommand>) => {
  obey(event.data);
};
