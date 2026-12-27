/**
 * A `Transport` over Trystero (#15, #392): WebRTC between browsers, found
 * through public Nostr relays. The only file that imports Trystero; lint
 * holds every other file to `Transport`.
 *
 * Trystero gives each action, and each room event, one handler slot. The
 * adapter owns every slot and fans out to its own handler sets, so any
 * number of listeners can come and go.
 *
 * It says what keeps a join from working (#707): `peer-unreachable` when
 * Trystero found a peer and exchanged SDP but never connected, and
 * `no-relay` when, `RELAY_CHECK_MS` in and with nobody met, not one
 * relay socket is open.
 *
 * A TURN relay the player saved (#972) goes to Trystero as `turnConfig`.
 * A peer can be moved onto another TURN login in place (#2245): an ICE
 * restart, which Trystero renegotiates over the open data channel.
 *
 * It never sees a lobby key (#1681, ADR-0043): only the room and the
 * password derived from it, which is all the relays may learn.
 */
import { CHANNELS } from "@vibewars/game-protocol";
import type { Channel } from "@vibewars/game-protocol";
import { oversizedSend, textBytes } from "@vibewars/game-session";
import type { LobbyRoom, Transport } from "@vibewars/game-session";
import { getRelaySockets, joinRoom, selfId } from "trystero/nostr";
import type { MessageAction } from "trystero/nostr";

import { HandlerSets } from "./handler-sets.js";
import { inbound } from "./oversized.js";
import { loadOwnTurnConfig, type TurnConfig } from "./turn-config.js";
import {
  APP_ID,
  MAX_RECEIVE_BYTES,
  NOSTR_RELAYS,
  RELAY_CHECK_MS,
  RELAY_REDUNDANCY,
} from "./relays.js";

/** What the adapter takes from Trystero; the unit test hands in fakes. */
export interface TrysteroDeps {
  readonly joinRoom: typeof joinRoom;
  readonly selfId: string;
  /** Every relay's socket, by URL. */
  readonly relaySockets: () => Readonly<Record<string, { readonly readyState: number }>>;
  /** The player's own TURN relay (#972), if they saved one. */
  readonly turnConfig: () => TurnConfig | undefined;
}

/** A Trystero room's `Transport`, which can also move one peer onto another relay. */
export interface TrysteroTransport extends Transport {
  /**
   * Gather this page's candidates toward `peerId` through `turn` instead of
   * the TURN servers it has, and restart ICE (#2245): the pair in use
   * carries traffic until the new one is up. Nothing for an unknown peer,
   * or in a browser without `restartIce`.
   */
  swapIceServers(peerId: string, turn: TurnConfig): void;
  /** The ICE state of the connection to `peerId`, `undefined` for an unknown peer (#2529). */
  iceState(peerId: string): RTCIceConnectionState | undefined;
}

/** Whether an ICE server entry is a TURN relay rather than STUN. */
function isTurnServer(server: RTCIceServer): boolean {
  const urls = typeof server.urls === "string" ? [server.urls] : server.urls;
  return urls.some((url) => url.startsWith("turn:") || url.startsWith("turns:"));
}

/** This page's peer id in every Trystero room: Trystero picks it once a page. */
export const TRYSTERO_SELF_ID = selfId;

/** Trystero itself. `getRelaySockets` is untyped there; this is its shape. */
const TRYSTERO: TrysteroDeps = {
  joinRoom,
  selfId,
  relaySockets: getRelaySockets as TrysteroDeps["relaySockets"],
  turnConfig: () => loadOwnTurnConfig(),
};

/** Trystero's `onJoinError` text when SDP went both ways and no connection came of it. */
const SDP_EXCHANGED = "after exchanging SDP";

/** `WebSocket.OPEN`, which a fake socket in the unit test does not carry. */
const SOCKET_OPEN = 1;

/**
 * Join `room`, with `offered` the relay a lobby host shares (#2091) when
 * Options has none. `deps` is for the unit test; the app passes nothing.
 */
export function joinTrysteroRoom(
  room: LobbyRoom,
  offered?: TurnConfig,
  deps: TrysteroDeps = TRYSTERO,
): TrysteroTransport {
  const handlers = new HandlerSets();
  // Read at join, so a relay saved in Options counts from the next lobby,
  // and wins over an offered one. Added to Trystero's STUN, not instead:
  // ICE still prefers a direct path.
  const turn = deps.turnConfig() ?? offered;
  const trystero = deps.joinRoom(
    {
      appId: APP_ID,
      password: room.password,
      relayConfig: { urls: [...NOSTR_RELAYS], redundancy: RELAY_REDUNDANCY },
      maxReceiveBytes: MAX_RECEIVE_BYTES,
      ...(turn === undefined
        ? {}
        : {
            turnConfig: [
              { urls: [...turn.urls], username: turn.username, credential: turn.credential },
            ],
          }),
    },
    room.roomId,
    {
      // No retry: a joiner that reaches nobody is caught by its own
      // connect timeout, and told it couldn't reach the host (#15).
      onJoinError: (details) => {
        console.warn("trystero transport: could not join", details.error);
        // Only this one: a wrong password cannot come from a typo, since
        // the key names the room and the password both.
        if (details.error.includes(SDP_EXCHANGED)) {
          handlers.trouble("peer-unreachable");
        }
      },
    },
  );
  let met = false;
  const relayCheck = setTimeout(() => {
    const open = Object.values(deps.relaySockets()).some(
      (socket) => socket.readyState === SOCKET_OPEN,
    );
    if (!met && !open) {
      handlers.trouble("no-relay");
    }
  }, RELAY_CHECK_MS);
  const receive = inbound("trystero transport");
  const checkSize = oversizedSend();

  // Every action up front: one made lazily would miss what arrived first.
  const actions = new Map<Channel, MessageAction>();
  for (const channel of CHANNELS) {
    const action = trystero.makeAction(channel);
    action.onMessage = (data, context) => {
      const value = receive(data, context.peerId);
      if (value !== undefined) {
        handlers.message(channel, value, context.peerId);
      }
    };
    actions.set(channel, action);
  }
  trystero.onPeerJoin = (peerId) => {
    met = true;
    handlers.joined(peerId);
  };
  trystero.onPeerLeave = (peerId) => {
    handlers.left(peerId);
  };

  return {
    selfId: deps.selfId,
    send(channel, data, to) {
      const warn = (error: unknown) => {
        console.warn("trystero transport: could not send", channel, "to", to ?? "all", error);
      };
      // An empty list reaches nobody: Trystero would serialize it anyway.
      if (typeof to === "object" && to.length === 0) {
        return;
      }
      const text = JSON.stringify(data);
      checkSize(channel, textBytes(text));
      try {
        actions
          .get(channel)
          ?.send(text, { target: typeof to === "object" ? [...to] : (to ?? null) })
          .catch(warn);
      } catch (error) {
        warn(error);
      }
    },
    on: (channel, handler) => handlers.on(channel, handler),
    onPeerJoin: (handler) => handlers.onPeerJoin(handler),
    onPeerLeave: (handler) => handlers.onPeerLeave(handler),
    onTrouble: (handler) => handlers.onTrouble(handler),
    swapIceServers(peerId, swap) {
      const connection = trystero.getPeers()[peerId];
      // `restartIce` is typed as always there; an old browser lacks it.
      if (connection === undefined || typeof connection.restartIce !== "function") {
        return;
      }
      try {
        const config = connection.getConfiguration();
        // STUN stays, so ICE can still find a direct path.
        const kept = (config.iceServers ?? []).filter((server) => !isTurnServer(server));
        connection.setConfiguration({
          ...config,
          iceServers: [
            ...kept,
            { urls: [...swap.urls], username: swap.username, credential: swap.credential },
          ],
        });
        connection.restartIce();
      } catch (error) {
        // The old login runs out and the host drops, which rejoins (ADR-0049).
        console.warn("trystero transport: could not swap the relay", error);
      }
    },
    iceState(peerId) {
      return trystero.getPeers()[peerId]?.iceConnectionState;
    },
    async leave() {
      clearTimeout(relayCheck);
      handlers.clear();
      await trystero.leave();
    },
  };
}
