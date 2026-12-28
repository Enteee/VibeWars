import { STARTER_TEAMS } from "@vibewars/game-core";
import type { WireMatchChart } from "@vibewars/game-protocol";
import { mapMatchRules } from "@vibewars/game-maps/match-fields";
import { createReplayRun, type MatchReplay } from "@vibewars/game-session";
import { describe, expect, it, vi } from "vitest";

import "../net/loaded-maps.test-support.js";
import { fileMap, hostMap } from "../net/maps.js";
import { connectReplay, type ReplayWorker } from "./replay-connection.js";
import { createReplayPlayer, type ReplayCommand, type ReplayMessage } from "./replay-player.js";

const MAP = "arena-crossroads";

vi.stubGlobal("__VIBEWARS_BUILD__", "test");

/** A swing's combat as it is sent, but for its events. */
const COMBAT = {
  casterId: "me",
  cause: "attack",
  skillId: "",
  weaponId: "sword",
  attributeId: "",
  doubleStrike: false,
};

/** `countdownAt` is the tick its countdown began at, for one that had any. */
function replayOf(
  ticks: number,
  overrunBy: string | null = null,
  startTick = 0,
  countdownAt?: number,
): MatchReplay {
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
      ...(countdownAt === undefined
        ? []
        : ([[countdownAt, "countdown", startTick - countdownAt]] as const)),
      [startTick, "start"],
    ],
  };
}

/** The worker's far end in this thread, its messages cloned as a port does, its timer a hand's. */
function connect(replay: MatchReplay, chart: WireMatchChart | null = null) {
  const map = hostMap(MAP, 2);
  if (map === undefined) {
    throw new Error("no map");
  }
  const sent: string[] = [];
  let beat: (() => void) | undefined;
  let now = 0;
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
          () => createReplayRun(heard.replay, heard.map, heard.matchRules, heard.names),
          heard.openTick,
          heard.replay.overrunBy !== null,
          post,
          {
            // Asked twice a tick sought, so some 30 ticks go to a yield.
            now: () => (now += 0.5),
            after: (_, then) => {
              beat = then;
              return () => {
                if (beat === then) {
                  beat = undefined;
                }
              };
            },
          },
        );
      } else if (heard.kind === "play") {
        player?.play();
      } else if (heard.kind === "pause") {
        player?.pause();
      } else if (heard.kind === "seek") {
        player?.seek(heard.tick, heard.seek);
      } else if (heard.kind === "follow") {
        player?.follow(heard.id);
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
      chart,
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
    step(1 + 3);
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

  it("opens at the countdown, the wait before it neither shown nor counted (#6134)", () => {
    const { connection, step } = connect(replayOf(200, null, 159, 59));
    const landed = vi.fn();
    connection.onLanded(landed);
    expect(connection.openTick).toBe(60);
    expect(connection.startTick).toBe(159);
    expect(connection.totalSeconds).toBe(7);
    step(1);
    expect(connection.getSnapshot()).toBeUndefined();
    step(3);
    expect(landed).toHaveBeenCalledOnce();
    expect(connection.elapsedSeconds()).toBe(0);
    expect(connection.getSnapshot()?.preMatch?.secondsLeft).toBe(5);
    connection.play();
    step(100);
    expect(connection.getSnapshot()?.preMatch).toBeNull();
  });

  it("opens at the start of a match without a countdown, and at 0 of one without either (#6134)", () => {
    expect(connect(replayOf(100, null, 59)).connection.openTick).toBe(60);
    const held = replayOf(100);
    const { connection } = connect({
      ...held,
      inputs: held.inputs.filter((input) => input[1] !== "start"),
    });
    expect(connection.openTick).toBe(0);
    expect(connection.totalSeconds).toBe(5);
  });

  it("holds what is shown until a seek lands, and tells how far it is (#6134)", () => {
    const { connection, step } = connect(replayOf(400));
    step(1);
    const held = connection.getSnapshot();
    const progress: number[] = [];
    const order: string[] = [];
    connection.onProgress((done) => progress.push(done));
    connection.onLanded(() => order.push("landed"));
    connection.onOver(() => order.push("over"));
    connection.seek(120);
    step(1);
    expect(connection.getSnapshot()).toBe(held);
    expect(progress).toEqual([0]);
    step(5);
    expect(connection.elapsedSeconds()).toBe(6);
    connection.seek(9999);
    step(20);
    expect(connection.elapsedSeconds()).toBe(connection.totalSeconds);
    expect(connection.getSnapshot()?.summary).toBeDefined();
    connection.seek(-5);
    step(1);
    expect(connection.elapsedSeconds()).toBe(0);
    expect(connection.getSnapshot()?.summary).toBeUndefined();
    expect(order).toEqual(["landed", "landed", "over", "landed"]);
  });

  it("has the followed player's bar, and never another's as theirs (#6135)", () => {
    const { connection, worker, sent, step } = connect(replayOf(400));
    // Seated by the first tick played.
    connection.play();
    step(3);
    expect(connection.bar()).toBeNull();
    connection.follow("me");
    expect(sent.at(-1)).toBe("follow");
    const mine = connection.bar();
    expect(mine?.id).toBe("me");
    expect(mine?.slots).toHaveLength(8);
    connection.follow("foe");
    expect(connection.bar()?.id).toBe("foe");
    // Posted before the worker heard of the last follow.
    worker.onmessage?.({ data: { kind: "bar", bar: mine } } as MessageEvent<ReplayMessage>);
    expect(connection.bar()).toBeNull();
    connection.seek(100);
    step(20);
    expect(connection.bar()?.id).toBe("foe");
    connection.follow(null);
    expect(connection.bar()).toBeNull();
  });

  it("lands only the last of the seeks asked for, and shows no tick posted before it (#6134)", () => {
    const { connection, worker, step } = connect(replayOf(400));
    step(1);
    const landed = vi.fn();
    connection.onLanded(landed);
    connection.seek(300);
    step(1);
    connection.seek(20);
    worker.onmessage?.({
      data: { kind: "progress", tick: 50, target: 300, seek: 1 },
    } as MessageEvent<ReplayMessage>);
    step(1);
    expect(landed).toHaveBeenCalledOnce();
    expect(connection.elapsedSeconds()).toBe(1);
  });

  it("knows the deaths of the chart, and marks one played that it lacks (#6134)", () => {
    const { connection, worker, step } = connect(replayOf(400, null, 119, 19), {
      period: 1,
      players: [],
      events: [
        { t: 3, kind: "death", id: "foe", by: "me" },
        { t: 4, kind: "resurrected", id: "foe" },
      ],
      dropped: 0,
    });
    step(2);
    // From the start, not the opening.
    expect(connection.deaths).toEqual([{ tick: 179, id: "foe" }]);
    expect(connection.seats.get("me")).toEqual({ name: "Ann", team: 0 });
    /** A tick as the worker posts it, with a death in its combat. */
    const deathAt = (tick: number, targetId: string): void => {
      const post = worker.onmessage;
      worker.onmessage = (event) => {
        const { data } = event;
        const combat = { ...COMBAT, events: [{ kind: "death", targetId }] };
        post?.({
          data: data.kind === "tick" ? { ...data, combat: [combat] } : data,
        } as unknown as MessageEvent<ReplayMessage>);
      };
      connection.seek(tick);
      step(20);
      worker.onmessage = post;
    };
    // The chart's own, told to the tick; then one it dropped, twice; then no player's.
    deathAt(192, "foe");
    expect(connection.deaths).toHaveLength(1);
    deathAt(300, "me");
    deathAt(300, "me");
    deathAt(320, "a-minion");
    expect(connection.deaths).toEqual([
      { tick: 179, id: "foe" },
      { tick: 300, id: "me" },
    ]);
  });

  it("refuses a replay recorded on another game version, before any worker runs it", () => {
    const map = hostMap(MAP, 2);
    if (map === undefined) {
      throw new Error("no map");
    }
    const createWorker = vi.fn<() => ReplayWorker>();
    const replay = { ...replayOf(5), buildHash: "another-build" };
    const matchRules = mapMatchRules(fileMap(MAP), map.mode);
    expect(() =>
      connectReplay({ replay, map, matchRules, names: [], chart: null }, createWorker),
    ).toThrow("another-build");
    expect(createWorker).not.toHaveBeenCalled();
  });
});
