#!/usr/bin/env node
/**
 * `node scripts/net/nostr-kind-probe.mjs [relay...]` — do the relays in
 * `relays.ts`, or the ones named, deliver the Random Arena queue's ephemeral
 * events (#872, ADR-0032 §3) and keep a match record's kind (#5880)?
 * Not part of CI: it needs the internet and the public relays, which a
 * runner does not promise.
 *
 * For each relay, alone, two real queue boards (`nostr-queue.ts`): one
 * subscribes, the other publishes a ticket under a fresh key. Prints, per
 * relay, whether the socket opened, what the relay said to the event
 * (`OK true`, `OK false: <reason>`, nothing), and whether the subscriber
 * heard the ticket. Then one event of the match records' kind is published and
 * asked back from the same relay. Exit code 0 only if most relays passed.
 *
 *   --timeout <s>   how long each relay gets to deliver (default 10)
 *   --pair          also play two players behind one address (#5897): two
 *                   sockets open at once and each sends a join's worth of
 *                   events in one go. The line ends in `pair fine` or in what
 *                   the relay refused, and a refused pair fails the relay
 */
import "../assets/ts-resolve.mjs";

import { parseArgs } from "node:util";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    timeout: { type: "string", default: "10" },
    pair: { type: "boolean", default: false },
  },
});
const timeoutMs = Number(values.timeout) * 1000;

// Imported once the hook above is in place: their own imports end in ".js".
const { parseQueueTicket, soloQueueTicket } =
  await import("../../packages/game-protocol/src/queue.ts");
const { createNostrQueue, QUEUE_EVENT_KIND } =
  await import("../../apps/web/src/net/transport/nostr-queue.ts");
const { signEvent } = await import("../../apps/web/src/net/transport/nostr-relays.ts");
const { MATCH_RECORD_EVENT_KIND } =
  await import("../../apps/web/src/net/transport/match-records.ts");
const { NOSTR_RELAYS } = await import("../../apps/web/src/net/transport/relays.ts");
const { newTicketKey, verifyTicketSig } =
  await import("../../apps/web/src/net/transport/ticket-key.ts");
const relays = positionals.length > 0 ? positionals : NOSTR_RELAYS;

const KEPT = "record kept";
const NO_ANSWER = "no answer";
const PAIR_FINE = "pair fine";
/**
 * Events each player of a pair sends at once. nostr.stakey.net takes about
 * eight from one address and then refuses, so one ticket each is no test.
 */
const PAIR_EVENTS = 20;

/** @typedef {{ opened: boolean, ok: string, heard: boolean }} Notes */

/**
 * A board on `url` alone, noting whether it opened and what the relay answered.
 *
 * @param {string} url
 * @param {Notes} notes
 */
function boardOn(url, notes) {
  return createNostrQueue({
    relays: [url],
    now: () => Date.now(),
    newTicketKey,
    verifyTicketSig,
    openSocket: (relayUrl, handlers) => {
      const socket = new WebSocket(relayUrl);
      let closed = false;
      const close = () => {
        if (!closed) {
          closed = true;
          handlers.close();
        }
      };
      socket.onopen = () => {
        notes.opened = true;
        handlers.open();
      };
      socket.onmessage = (event) => {
        /** @type {unknown} */
        let message;
        try {
          message = JSON.parse(String(event.data));
        } catch {
          // The board decides what is malformed.
        }
        if (Array.isArray(message) && message[0] === "OK") {
          notes.ok = message[2] === true ? "OK true" : `OK false: ${String(message[3])}`;
        }
        handlers.message(event.data);
      };
      socket.onerror = close;
      socket.onclose = close;
      return socket;
    },
  });
}

/**
 * @param {string} url
 * @returns {Promise<Notes>}
 */
async function probe(url) {
  /** @type {Notes} */
  const notes = { opened: false, ok: NO_ANSWER, heard: false };
  const listener = boardOn(url, { opened: false, ok: "", heard: false });
  const publisher = boardOn(url, notes);
  const key = publisher.newTicketKey();
  /** @type {Promise<boolean>} */
  const heard = new Promise((resolve) => {
    listener.board.subscribe("random-arena-1v1", (event) => {
      if (event.kind === "ticket" && event.ticket.ticketId === key.ticketId) {
        resolve(true);
      }
    });
    setTimeout(() => {
      resolve(false);
    }, timeoutMs);
  });
  // Published a second in and once more halfway, as a heartbeat would:
  // the first may still beat the listener's subscription to the relay.
  const publish = () => {
    publisher.board.publish(soloQueueTicket(key.ticketId, "random-arena-1v1", Date.now(), false));
  };
  const first = setTimeout(publish, 1000);
  const again = setTimeout(publish, timeoutMs / 2);
  notes.heard = await heard;
  if (notes.heard && notes.ok === NO_ANSWER) {
    // The ticket often reaches the listener before the publisher's `OK` does.
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  clearTimeout(first);
  clearTimeout(again);
  listener.close();
  publisher.close();
  return notes;
}

/**
 * Whether `url` returns an event of the match records' kind it was sent,
 * under a topic of the probe's own so no reader takes it for a record.
 *
 * @param {string} url
 * @returns {Promise<string>}
 */
function probeKept(url) {
  const key = newTicketKey();
  const topic = "vibewars-probe";
  const event = signEvent(
    {
      pubkey: key.ticketId,
      created_at: Math.floor(Date.now() / 1000),
      kind: MATCH_RECORD_EVENT_KIND,
      tags: [
        ["d", `${topic}/${key.ticketId}`],
        ["t", topic],
      ],
      content: "{}",
    },
    (digest) => key.sign(digest),
  );
  return new Promise((resolve) => {
    const socket = new WebSocket(url);
    let verdict = "record: no answer";
    const done = () => {
      clearTimeout(timer);
      resolve(verdict);
      socket.close();
    };
    const timer = setTimeout(done, timeoutMs);
    socket.onerror = done;
    socket.onclose = done;
    socket.onopen = () => {
      socket.send(JSON.stringify(["EVENT", event]));
    };
    socket.onmessage = ({ data }) => {
      /** @type {unknown} */
      let message;
      try {
        message = JSON.parse(String(data));
      } catch {
        return;
      }
      if (!Array.isArray(message)) {
        return;
      }
      if (message[0] === "OK" && message[1] === event.id) {
        if (message[2] !== true) {
          verdict = `record refused: ${String(message[3])}`;
          done();
          return;
        }
        verdict = "record NOT kept";
        const filter = { kinds: [event.kind], authors: [event.pubkey], "#t": [topic] };
        socket.send(JSON.stringify(["REQ", "kept", filter]));
      } else if (message[0] === "EVENT" && message[1] === "kept") {
        verdict = KEPT;
        done();
      } else if (message[0] === "EOSE") {
        done();
      }
    };
  });
}

/**
 * What `url` says to two sockets from this address that each subscribe and
 * send `PAIR_EVENTS` events at once: `PAIR_FINE`, or the first refusal of each
 * socket that met one.
 *
 * @param {string} url
 * @returns {Promise<string>}
 */
async function probePair(url) {
  const verdicts = await Promise.all([pairSocket(url), pairSocket(url)]);
  const refused = verdicts.flatMap((verdict, index) =>
    verdict === PAIR_FINE ? [] : [`socket ${String(index + 1)} ${verdict}`],
  );
  return refused.length === 0 ? PAIR_FINE : `pair: ${refused.join(", ")}`;
}

/**
 * One player of a pair.
 *
 * @param {string} url
 * @returns {Promise<string>} `PAIR_FINE` once every event is accepted
 */
function pairSocket(url) {
  const key = newTicketKey();
  const topic = "vibewars-probe";
  return new Promise((resolve) => {
    const socket = new WebSocket(url);
    let opened = false;
    let accepted = 0;
    /** @param {string} verdict */
    const done = (verdict) => {
      clearTimeout(timer);
      resolve(verdict);
      socket.close();
    };
    const timer = setTimeout(() => {
      done(`${String(accepted)} of ${String(PAIR_EVENTS)} accepted`);
    }, timeoutMs);
    const dropped = () => {
      done(opened ? "dropped" : "refused");
    };
    socket.onerror = dropped;
    socket.onclose = dropped;
    socket.onopen = () => {
      opened = true;
      const now = Math.floor(Date.now() / 1000);
      const filter = { kinds: [QUEUE_EVENT_KIND], since: now, "#t": [topic] };
      socket.send(JSON.stringify(["REQ", "pair", filter]));
      for (let index = 0; index < PAIR_EVENTS; index += 1) {
        const event = signEvent(
          {
            pubkey: key.ticketId,
            created_at: now,
            kind: QUEUE_EVENT_KIND,
            tags: [["t", topic]],
            content: String(index),
          },
          (digest) => key.sign(digest),
        );
        socket.send(JSON.stringify(["EVENT", event]));
      }
    };
    socket.onmessage = ({ data }) => {
      /** @type {unknown} */
      let message;
      try {
        message = JSON.parse(String(data));
      } catch {
        return;
      }
      if (!Array.isArray(message)) {
        return;
      }
      if (message[0] === "OK" && message[2] === true) {
        accepted += 1;
        if (accepted === PAIR_EVENTS) {
          done(PAIR_FINE);
        }
      } else if (message[0] === "OK") {
        done(`OK false: ${String(message[3])}`);
      } else if (message[0] === "CLOSED") {
        done(`CLOSED: ${String(message[2])}`);
      } else if (message[0] === "NOTICE") {
        done(`NOTICE: ${String(message[1])}`);
      }
    };
  });
}

// A ticket the client would refuse reads as every relay failing: refuse to probe with one.
if (
  parseQueueTicket(
    soloQueueTicket(newTicketKey().ticketId, "random-arena-1v1", Date.now(), false),
  ) === undefined
) {
  console.error("probe ticket rejected by parseQueueTicket: the probe is stale, not the relays");
  process.exit(2);
}

const results = await Promise.all(
  relays.map(async (url) => ({
    ...(await probe(url)),
    record: await probeKept(url),
    pair: values.pair ? await probePair(url) : PAIR_FINE,
  })),
);
let passed = 0;
results.forEach((notes, index) => {
  if (notes.heard && notes.record === KEPT && notes.pair === PAIR_FINE) {
    passed += 1;
  }
  const url = relays[index] ?? "";
  console.log(
    `${url.padEnd(32)} ${notes.opened ? "open" : "no socket"}  ${notes.ok.padEnd(24)} ${notes.heard ? "delivered" : "NOT delivered"}  ${notes.record}${values.pair ? `  ${notes.pair}` : ""}`,
  );
});
console.log(
  `\n${String(passed)} of ${String(relays.length)} relays delivered an ephemeral ticket and kept a record${values.pair ? ", and took a pair" : ""}.`,
);
process.exit(passed * 2 > relays.length ? 0 : 1);
