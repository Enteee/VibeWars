import { getSkill, pickSoloFoeBuild } from "@vibewars/game-core";
import { LOBBY_NOTICES, LOBBY_START_REJECTIONS } from "@vibewars/game-protocol";
import {
  LobbyNoAnswerError,
  LobbyRefusedError,
  MatchRefusedError,
  createMemoryBoard,
  createQueueClient,
  type ConnectionState,
  type ObserverConnection,
  type QueueBoardEvent,
} from "@vibewars/game-session";
import { describe, expect, it, vi } from "vitest";

import {
  followHost,
  handoverNotice,
  joinFailureNotice,
  leaveOnPageHide,
  lobbyClosedNotice,
  matchEndedNotice,
  lobbyRandom,
  matchSeed,
  lobbyNoticeText,
  lobbyRefusalNotice,
  startRejectionNotice,
  loopbackHint,
  matchFailureNotice,
  secureRandom,
  stayTogetherEndsAt,
  QUEUED_RESULT_SECONDS,
  STAY_TOGETHER_GRACE_SECONDS,
  STAY_TOGETHER_SECONDS,
  STAY_TOGETHER_WINDOW_SECONDS,
  watchHostMove,
  withItsMap,
  type FollowSteps,
} from "./session.js";
import { t } from "../i18n/index.js";
import { fileMap } from "./maps.js";

describe("the notice for a match that would not start (#1268)", () => {
  it("says a new version is out when the match chunk is gone, not that the connection was lost", () => {
    const gone = new TypeError(
      "error loading dynamically imported module: https://enteee.github.io/VibeWars/next/assets/arena-scene-BD7V1erG.js",
    );
    expect(matchFailureNotice(gone)).toBe(t("buildBanner.newVersion"));
  });

  it("leaves any other failure to the caller", () => {
    expect(matchFailureNotice(new Error("peer went away"))).toBeUndefined();
  });

  it("words the host's refusal from its reason alone (#2651)", () => {
    const notice = (reason: MatchRefusedError["reason"]): string | undefined =>
      matchFailureNotice(new MatchRefusedError({ reason }));
    expect(notice("match-full")).toBe(t("session.matchFull"));
    expect(notice("match-over")).toBe(t("session.matchOver"));
    expect(notice("protocol-mismatch")).toBe(t("session.protocolMismatch"));
    expect(notice("not-a-spectator")).toBe(t("session.notASpectator"));
    expect(notice("wrong-match")).toBe(t("session.wrongMatch"));
  });
});

describe("the notice for a match that ended under the player (#2905)", () => {
  it("says the host left when the host said so", () => {
    expect(matchEndedNotice("host-left")).toBe(t("queue.hostLeft"));
  });

  it("says the connection was lost when the host went without a word", () => {
    expect(matchEndedNotice("lost")).toBe(t("app.lostMatch"));
  });

  it("says nothing while the host may still be there", () => {
    expect(matchEndedNotice("online")).toBeUndefined();
    expect(matchEndedNotice("reconnecting")).toBeUndefined();
  });
});

describe("a watched match's map (#5798)", () => {
  const watched = (
    id: string,
  ): {
    connection: ObserverConnection;
    disconnect: () => Promise<void>;
    tell: (state: ConnectionState) => void;
  } => {
    const disconnect = vi.fn(() => Promise.resolve());
    let tell = (_state: ConnectionState): void => undefined;
    const connection = {
      map: { id },
      onConnectionChange: (handler: (state: ConnectionState) => void) => {
        tell = handler;
      },
      disconnect,
    } as unknown as ObserverConnection;
    return {
      connection,
      disconnect,
      tell: (state) => {
        tell(state);
      },
    };
  };

  it("is loaded once the watcher is in", async () => {
    const { connection } = watched("ember-pits");
    expect(() => fileMap("ember-pits")).toThrow();
    expect(await withItsMap(connection)).toBe(connection);
    expect(fileMap("ember-pits")?.id).toBe("ember-pits");
  });

  it("turns the watcher away when the host is lost while it loads, not when it only drops", async () => {
    const gone = watched("arena-crossroads");
    const lost = withItsMap(gone.connection);
    gone.tell("host-left");
    await expect(lost).rejects.toThrow("the host was lost");
    expect(gone.disconnect).toHaveBeenCalledOnce();

    const back = watched("arena-canyon");
    const kept = withItsMap(back.connection);
    back.tell("reconnecting");
    expect(await kept).toBe(back.connection);
    expect(back.disconnect).not.toHaveBeenCalled();
  });
});

describe("the notice for a closed lobby (#515)", () => {
  it("says the host closed it when the host said so", () => {
    expect(lobbyClosedNotice("host-left")).toBe(t("session.hostClosed"));
  });

  it("says the host removed this player (#2746)", () => {
    expect(lobbyClosedNotice("removed")).toBe(t("session.removed"));
  });

  it("blames no one when the host's peer was gone for the whole window", () => {
    expect(lobbyClosedNotice("connection-lost")).toBe(t("session.connectionLost"));
    expect(t("session.connectionLost")).not.toBe(t("session.hostClosed"));
  });
});

describe("the notice for a refused ask (#1194)", () => {
  it("says the lobby is full, who may ask, or that the host turned it down", () => {
    expect(lobbyRefusalNotice("lobby-full")).toBe(t("session.lobbyFull"));
    expect(lobbyRefusalNotice("party-full")).toBe(t("session.partyFull"));
    expect(lobbyRefusalNotice("not-host")).toBe(t("session.notHost"));
    expect(lobbyRefusalNotice("closed")).toBe(t("session.refused"));
  });
});

describe("the host's codes in the player's words (#5849)", () => {
  it("puts every start rejection and every notice into words, never the code", () => {
    for (const reason of LOBBY_START_REJECTIONS) {
      expect(startRejectionNotice(reason, 4)).toMatch(/^[A-Z].* /);
    }
    for (const notice of LOBBY_NOTICES) {
      expect(lobbyNoticeText(notice, 4, 2)).toMatch(/^[A-Z].* /);
    }
  });

  it("names the size, the players and the team the host sent", () => {
    expect(startRejectionNotice("team-too-big", 4)).toBe("A team plays at most 4");
    expect(startRejectionNotice("side-too-big", 8)).toBe("A side plays 8");
    expect(lobbyNoticeText("team-full", undefined, 2)).toBe("Team 2 is full");
    expect(lobbyNoticeText("team-size-too-small", 3, 1)).toBe(
      "Team 1 has 3 players: team size can't go below 3",
    );
    expect(lobbyNoticeText("proposal-withdrawn", 4)).toBe(
      "Team size is now 4: your proposal was withdrawn",
    );
  });

  it("offers a party only the Team Arena sizes it fits", () => {
    expect(lobbyNoticeText("party-too-big", 3)).toBe("Your party has 3 players: pick 4v4 or 8v8");
    expect(lobbyNoticeText("party-too-big", 5)).toBe("Your party has 5 players: pick 8v8");
  });
});

describe("the notice for a Team Lobby refusal (#1460)", () => {
  it("says what was refused: a proposal, a vote, a seat taken, or no such seat", () => {
    expect(lobbyRefusalNotice("invalid-proposal")).toBe(t("session.proposalRefused"));
    expect(lobbyRefusalNotice("invalid-vote")).toBe(t("session.voteRefused"));
    expect(lobbyRefusalNotice("slot-taken")).toBe(t("session.seatTaken"));
    expect(lobbyRefusalNotice("invalid-slot")).toBe(t("session.seatRefused"));
  });
});

describe("the notice for a join nobody answered (#707)", () => {
  it("names how far it got: no relay, a host it could not reach, or no answer at all", () => {
    const notice = (trouble: "no-relay" | "peer-unreachable" | null): string =>
      joinFailureNotice(
        new LobbyNoAnswerError(20_000, trouble),
        { hostname: "127.0.0.1", port: "5173" },
        true,
      );
    expect(notice("no-relay")).toBe(t("session.noRelay"));
    expect(notice("peer-unreachable")).toBe(t("session.peerUnreachable"));
    expect(notice(null)).toBe(t("session.noAnswer"));
    expect(
      new Set([t("session.noRelay"), t("session.peerUnreachable"), t("session.noAnswer")]).size,
    ).toBe(3);
  });

  it("says a TURN relay link can fix an unreachable host, only when none is saved (#972)", () => {
    const notice = (trouble: "no-relay" | "peer-unreachable" | null, relayed: boolean): string =>
      joinFailureNotice(
        new LobbyNoAnswerError(20_000, trouble),
        { hostname: "enteee.github.io", port: "" },
        relayed,
      );
    expect(notice("peer-unreachable", false)).toBe(
      `${t("session.peerUnreachable")}\n${t("session.turnRelayHint")}`,
    );
    // With a relay saved, it must not claim one would help, nor that it was used.
    expect(notice("peer-unreachable", true)).toBe(t("session.peerUnreachable"));
    expect(notice("no-relay", false)).toBe(t("session.noRelay"));
    expect(notice(null, false)).toBe(t("session.noAnswer"));
  });

  it("on localhost or [::1], says to open 127.0.0.1 for an unreachable host, and only then", () => {
    const at = (hostname: string, trouble: "no-relay" | "peer-unreachable" | null): string =>
      joinFailureNotice(new LobbyNoAnswerError(20_000, trouble), { hostname, port: "5173" }, true);
    const hinted = `${t("session.peerUnreachable")}\nFirefox can't connect over IPv6 loopback (::1). Open http://127.0.0.1:5173 instead.`;
    expect(at("localhost", "peer-unreachable")).toBe(hinted);
    expect(at("[::1]", "peer-unreachable")).toBe(hinted);
    expect(at("localhost", "no-relay")).toBe(t("session.noRelay"));
    expect(at("localhost", null)).toBe(t("session.noAnswer"));
    expect(at("enteee.github.io", "peer-unreachable")).toBe(t("session.peerUnreachable"));
    expect(loopbackHint("")).toBe(
      "Firefox can't connect over IPv6 loopback (::1). Open http://127.0.0.1 instead.",
    );
  });
});

describe("following the host to its next lobby (#1553)", () => {
  const where = { hostname: "example.org", port: "" };
  const ARENS = "a".repeat(64);
  const move = {
    code: "ABCD-EFGH",
    host: "Mira",
    fellows: [ARENS],
    successor: null,
    handover: undefined,
  };

  /** The steps `followHost` takes, recording which ran. */
  const steps = (
    join: (code: string) => Promise<string>,
    movedOn = (): boolean => false,
  ): { calls: string[]; follow: FollowSteps<string> } => {
    const calls: string[] = [];
    return {
      calls,
      follow: {
        join: (code) => {
          calls.push(`join ${code}`);
          return join(code);
        },
        movedOn,
        seat: (joined) => {
          calls.push(`seat ${joined}`);
        },
        drop: (joined) => {
          calls.push(`drop ${joined}`);
          return Promise.resolve();
        },
        fallBack: (notice) => {
          calls.push(`fall back: ${notice ?? "quietly"}`);
        },
      },
    };
  };

  it("joins the key the host moved to and sits in it", async () => {
    const { calls, follow } = steps((code) => Promise.resolve(`lobby ${code}`));
    await followHost(move, follow, where, false);
    expect(calls).toEqual(["join ABCD-EFGH", "seat lobby ABCD-EFGH"]);
  });

  it("falls back to a fresh own lobby, naming the host, when the join fails", async () => {
    const { calls, follow } = steps(() => Promise.reject(new LobbyNoAnswerError(20_000, null)));
    await followHost(move, follow, where, false);
    expect(calls).toEqual([
      "join ABCD-EFGH",
      `fall back: Could not follow Mira: ${t("session.noAnswer")}`,
    ]);
  });

  it("falls back the same way when that lobby is closed", async () => {
    const { calls, follow } = steps(() => Promise.reject(new LobbyRefusedError("closed")));
    await followHost(move, follow, where, false);
    expect(calls).toEqual([
      "join ABCD-EFGH",
      `fall back: Could not follow Mira: ${t("session.lobbyClosed")}`,
    ]);
  });

  it("falls back quietly once the tab moved on, and leaves a join that came in too late", async () => {
    const failed = steps(
      () => Promise.reject(new LobbyRefusedError("closed")),
      () => true,
    );
    await followHost(move, failed.follow, where, false);
    expect(failed.calls).toEqual(["join ABCD-EFGH", "fall back: quietly"]);
    const late = steps(
      (code) => Promise.resolve(`lobby ${code}`),
      () => true,
    );
    await followHost(move, late.follow, where, false);
    expect(late.calls).toEqual(["join ABCD-EFGH", "drop lobby ABCD-EFGH"]);
  });

  it("knows where the host went once its lobby closes, so that close is no host-left", () => {
    let onMove: ((code: string, successor: string | null) => void) | undefined;
    const lobby = {
      onMove: (handler: (code: string, successor: string | null) => void): void => {
        onMove = handler;
      },
      onHandover: (): void => undefined,
      getSnapshot: () => ({
        players: [
          { name: "Aren", isHost: false, playerPubkey: ARENS },
          { name: "Bot", isHost: false, playerPubkey: null },
          { name: "Mira", isHost: true, playerPubkey: "m".repeat(64) },
        ],
      }),
    };
    const hostMove = watchHostMove(lobby);
    expect(hostMove()).toBeUndefined();
    onMove?.("ABCD-EFGH", null);
    expect(hostMove()).toEqual(move);
    // Taken once: a later close of the same lobby is an ordinary one.
    expect(hostMove()).toBeUndefined();
    // A handover's follower joins only under the key it names (#4753).
    onMove?.("ABCD-EFGH", ARENS);
    expect(hostMove()).toEqual({ ...move, successor: ARENS });
  });

  it("says the lobby was handed over when its new host was one of the old one's (#4753)", () => {
    const aren = { name: "Aren", isHost: true, playerPubkey: ARENS };
    const stranger = { name: "Zed", isHost: true, playerPubkey: "z".repeat(64) };
    expect(handoverNotice(move, [aren])).toBe(
      t("lobby.hostHandedOver", { name: "Mira", successor: "Aren" }),
    );
    // A host followed to someone else's lobby (#1553): nothing to say.
    expect(handoverNotice(move, [stranger])).toBeUndefined();
  });
});

describe("closing the tab while queued (#1881)", () => {
  it("withdraws the ticket once on pagehide, and nothing after leaving", async () => {
    const memory = createMemoryBoard();
    const heard: QueueBoardEvent[] = [];
    memory.board().subscribe("random-arena-4v4", (event) => heard.push(event));
    const ticketId = "a".repeat(64);
    const client = createQueueClient({
      board: memory.board(),
      ascentRound: null,
      mode: "random-arena-4v4",
      now: () => 1_700_000_000_000,
      newTicketKey: () => ({ ticketId, sign: () => "b".repeat(128) }),
      round: () => ({ mapPool: ["arena-a"], teamCount: 2, skipping: false, slotted: false }),
      hardNat: false,
      holdsHallSince: null,
      claim: () => ({ rating: 800, asOf: 0 }),
    });
    await client.tick();
    const page = new EventTarget();
    let leaves = 0;
    // As `enterQueue`'s `finish`: leaving, by the tab or by Leave queue, stops listening.
    const stop = leaveOnPageHide(page, () => {
      leaves += 1;
      stop();
      client.leave();
    });
    const withdrawals = (): number => heard.filter((event) => event.kind === "withdrawn").length;

    page.dispatchEvent(new Event("pagehide"));
    await Promise.resolve();
    expect([leaves, withdrawals()]).toEqual([1, 1]);

    page.dispatchEvent(new Event("pagehide"));
    await Promise.resolve();
    expect([leaves, withdrawals()]).toEqual([1, 1]);
  });
});

describe("a Team Lobby's RNG (#2213)", () => {
  it("is crypto's in every build that sets no seed", () => {
    expect(lobbyRandom(undefined)).toBe(secureRandom);
  });

  it("with the e2e build's seed, gives every solo match the same foe, who never hexes", () => {
    const foes = [lobbyRandom("16"), lobbyRandom("16")].map((random) => pickSoloFoeBuild(random));
    expect(foes.map((foe) => foe.name)).toEqual(["Flesh Wound (P/W)", "Flesh Wound (P/W)"]);
    const types = foes[0]?.skillBar.map((id) => (id === null ? null : getSkill(id)?.type));
    expect(types).not.toContain("hex");
  });

  it("refuses a seed that is not a decimal integer, rather than falling back to crypto", () => {
    for (const seed of ["", "1.5", "-3", "eleven"]) {
      expect(() => lobbyRandom(seed)).toThrow(/decimal integer/);
    }
  });
});

describe("a hosted match's seed (#4866)", () => {
  it("is the host's id and the match's without a lobby seed", () => {
    expect(matchSeed(undefined, "host-uuid", "m1")).toBe("host-uuid:m1");
  });

  it("is the lobby seed and the match's with one, so two runs seed the same sim", () => {
    expect(matchSeed("16", "host-uuid", "m1")).toBe("16:m1");
    expect(matchSeed("16", "another-uuid", "m1")).toBe(matchSeed("16", "host-uuid", "m1"));
  });
});

describe("a winning team's countdown to its next match (#4781)", () => {
  const matchOverAt = 1_000_000;

  it("reaches 0 as the host's window, from its lobby back from the match, runs out", () => {
    expect(stayTogetherEndsAt(matchOverAt) - matchOverAt).toBe(STAY_TOGETHER_WINDOW_SECONDS * 1000);
  });

  it("reads its own seconds and the vote's grace once the ended view is up", () => {
    const shownAt = matchOverAt + QUEUED_RESULT_SECONDS * 1000;
    expect((stayTogetherEndsAt(matchOverAt) - shownAt) / 1000).toBe(
      STAY_TOGETHER_SECONDS + STAY_TOGETHER_GRACE_SECONDS,
    );
  });
});
