import { STARTER_TEAMS } from "@vibewars/game-core";
import { mapMatchRules } from "@vibewars/game-maps/match-fields";
import { createReplayRun, type MatchReplay } from "@vibewars/game-session";
import { describe, expect, it, vi } from "vitest";

import "../net/loaded-maps.test-support.js";
import { fileMap, hostMap } from "../net/maps.js";
import { connectReplay, type ReplayWorker } from "./replay-connection.js";
import { createReplayPlayer, type ReplayCommand, type ReplayMessage } from "./replay-player.js";

const MAP = "arena-crossroads";

vi.stubGlobal("__VIBEWARS_BUILD__", "test");

function replayOf(ticks: number, overrunBy: string | null = null): MatchReplay {
  const build = STARTER_TEAMS[0]?.members[0]?.build;
  if (build === undefined) {
    throw new Error("no starter build");
  }
  const seat = { build, teammates: 0, bot: true, holds: false, startMorale: 0 };
  return {
    buildHash: "test",
    seed: "6133",
    map: MAP,
    teamCount: 2,
    mode: "hosted-game",
    ticks,
    overrunBy,
    inputs: [
      [0, "add", { ...seat, id: "me", team: 0 }],
      [0, "add", { ...seat, id: "foe", team: 1 }],
      [0, "start"],
    ],
  };
}

/** The worker's far end in this thread, its messages cloned as a port does, its timer a hand's. */
function connect(replay: MatchReplay) {
  const map = hostMap(MAP, 2);
  if (map === undefined) {
    throw new Error("no map");
  }
  const sent: string[] = [];
  let beat: (() => void) | undefined;
  let terminated = false;
  let player: ReturnType<typeof createReplayPlayer> | undefined;
  const worker: ReplayWorker = {
    onmessage: null,
    onerror: null,
    postMessage(command: ReplayCommand) {
      const heard = structuredClone(command);
      sent.push(heard.kind);
      if (heard.kind === "load") {
        const post = (message: ReplayMessage): void => {
          worker.onmessage?.({ data: structuredClone(message) } as MessageEvent<ReplayMessage>);
        };
        player = createReplayPlayer(
          createReplayRun(heard.replay, heard.map, heard.matchRules, heard.names),
          heard.replay.overrunBy !== null,
          post,
          {
            now: () => 0,
            after: (_, then) => {
              beat = then;
              return () => {
                beat = undefined;
              };
            },
          },
        );
      } else if (heard.kind === "play") {
        player?.play();
      } else if (heard.kind === "pause") {
        player?.pause();
      }
    },
    terminate() {
      terminated = true;
    },
  };
  const connection = connectReplay(
    {
      replay,
      map,
      matchRules: mapMatchRules(fileMap(MAP), map.mode),
      names: [{ id: "me", name: "Ann", guildTag: "VIBE", heroRank: 3, signet: null }],
    },
    () => worker,
  );
  const step = (times: number): void => {
    for (let i = 0; i < times; i += 1) {
      beat?.();
    }
  };
  return { connection, worker, sent, step, isTerminated: () => terminated };
}

describe("connectReplay (#6133)", () => {
  it("shows the match as its worker plays it, by the names it was given, and its totals at the end", () => {
    const { connection, step } = connect(replayOf(40));
    const over = vi.fn();
    connection.onOver(over);
    expect(connection.totalSeconds).toBe(2);
    step(5);
    expect(connection.elapsedSeconds()).toBe(0);
    connection.play();
    step(20);
    expect(connection.elapsedSeconds()).toBe(1);
    expect(connection.getSnapshot()?.players.map(({ name }) => name)).toEqual(["Ann", "foe"]);
    connection.pause();
    const held = connection.getSnapshot();
    step(5);
    expect(connection.getSnapshot()).toBe(held);
    connection.play();
    step(30);
    expect(connection.elapsedSeconds()).toBe(2);
    expect(over).toHaveBeenCalledOnce();
    expect(connection.getSnapshot()?.summary?.map(({ id }) => id)).toEqual(["me", "foe"]);
  });

  it("holds the last frame of a recording cut short, with no totals", () => {
    const { connection, step } = connect(replayOf(10, "me"));
    const over = vi.fn();
    connection.onOver(over);
    connection.play();
    step(20);
    expect(connection.cutShort).toBe(true);
    expect(over).toHaveBeenCalledOnce();
    expect(connection.getSnapshot()?.summary).toBeUndefined();
  });

  it("says it is lost, once, when the worker throws, and hears nothing after", () => {
    const { connection, worker, step, isTerminated } = connect(replayOf(40));
    const states: string[] = [];
    connection.onConnectionChange((state) => states.push(state));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    connection.play();
    step(3);
    worker.onerror?.({ message: "a bad spawn" } as ErrorEvent);
    worker.onerror?.({ message: "again" } as ErrorEvent);
    step(3);
    expect(states).toEqual(["lost"]);
    expect(isTerminated()).toBe(true);
    expect(connection.elapsedSeconds()).toBe(3 / 20);
  });

  it("leaves by ending the worker, asking it nothing: it may be stuck in a tick", async () => {
    const { connection, sent, isTerminated } = connect(replayOf(40));
    await connection.disconnect();
    expect(isTerminated()).toBe(true);
    expect(sent).toEqual(["load"]);
  });

  it("refuses a replay recorded on another game version, before any worker runs it", () => {
    const map = hostMap(MAP, 2);
    if (map === undefined) {
      throw new Error("no map");
    }
    const createWorker = vi.fn<() => ReplayWorker>();
    const replay = { ...replayOf(5), buildHash: "another-build" };
    const matchRules = mapMatchRules(fileMap(MAP), map.mode);
    expect(() => connectReplay({ replay, map, matchRules, names: [] }, createWorker)).toThrow(
      "another-build",
    );
    expect(createWorker).not.toHaveBeenCalled();
  });
});
