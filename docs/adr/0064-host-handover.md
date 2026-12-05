# ADR-0064: A party host leaving hands its lobby to the next member

## Status

Accepted (2026-12-05). Issue #4753, operator decision Q285. Amends
[ADR-0022](0022-peer-to-peer-networking.md) ("there is no host
migration") and [ADR-0041](0041-always-in-a-lobby.md) (alternative B,
"an ownerless lobby that outlives its host"). Keeps ADR-0041's rule that
a rehost mints a fresh key and never reuses a room name.

## Context

A party lobby lives in its host's browser (ADR-0022, ADR-0041). When
the host pressed **Leave**, the lobby closed for everyone: each guest
landed alone in a fresh lobby of its own, and a party of five had to
gather again by invite link because one of them left. The operator
asked (Q285) that the party stay together under a new host instead.

## Decision

**The leaving host decides, and only while it can.** `close()` on the
lobby host hands the lobby over when it is a coded lobby's waiting
party: phase `"waiting"`, no match, no Team Lobby, not queueing, not a
queued lobby, not moving on with its guests (#1553), and with at least
one other human member. Searching, in a match or in a Team Lobby, the
host leaving closes the lobby as before.

**The successor is the first human in the lobby's order** who is not
the host and not away; if every one is away, the first. The rule is
`handoverSuccessor` in `lobby-host.ts`.

**The host mints the new key** (`LobbyHostOptions.newCode`, the web's
`generateLobbyCode` over `crypto`), one for the lobby's life, and says
it in advance. A closed page's last frames are often lost over a relay:
Trystero closes the connection about 100 ms after its leave, before
they drain. So while the lobby could be handed over, the host keeps each
human member told `lobby-heir` on every change: the key, and the
successor's player key; to the successor alone, the handover itself:
mode, map, team size, open or closed, each human member's player key
and team, and the keys it removed. `code: null` once there is nothing
to hand over. On leaving, it tells each member once more, then
`host-left`. A member acts on the last `lobby-heir` on that `host-left`,
or when it has lost the host from the room for `HEIR_GRACE_MS` (#4803,
5 s); with `code: null` it waits out the reconnect window as before.
The grace is the operator's choice (Q291): a host whose connection blips
in its waiting lobby and is back within 5 s keeps its party, and nobody
moves. Its cost is that a closed page hands over 5 s late. Each member
measures the grace by `Date.now` on its own: one whose own link to the
host dropped longer follows the heir alone, a split this does not
solve. An explicit `host-left` or `lobby-handover` is not delayed.

**A follower joins only the successor.** Every member knows the key
ahead, so any one of them could host it first. A follower's join
(`JoinLobbyOptions.heir`) says `lobby-hello` and waits, as a queued
lobby's does, for a `lobby-welcome` signed by the successor's player key
(`PlayerKey.signHostProof`, under its own `vibewars/host-proof` tag)
over this host's peer id, its own and the key; no other peer is heard.

**The successor hosts the new key, seeded** (`LobbyHostOptions.handover`):
the settings, where they hold; each carried member let in while closed,
onto its team, and waited for in the room for `HANDOVER_WAIT_MS`; each
removed key refused on join as the old host refused it. Bots are not
carried: their seats are empty.

**Everyone who stays is told once**: "{name} left. {successor} is now
the host." The successor knows it from the handover. A follower of a
`lobby-move` notes the old lobby's members; if the host of the lobby it
lands in is one of them, the lobby was handed over, and it says so. The
`lobby-move` wire shape does not change.

**If the successor never comes up**, its followers time out on their
join and fall back to a fresh lobby of their own, as any follower of a
host who moved on does.

## Alternatives

- **A**, the successor rehosts the same derived room: rejected. It
  breaks ADR-0041's fresh key on every rehost, and for a moment two
  hosts answer in one room.
- **B**, the guests elect a new host among themselves when the host
  drops without a word: rejected. There is no authority for them to
  agree under, and two halves of a split network each crown their own.
  The host's own `lobby-heir` is that authority, decided before it went.
- **C**, the lobby closes for everyone: what it did, and what the
  operator asked to change.

## Consequences

- A host's **Leave** no longer breaks up the party; the leaver lands in
  a fresh lobby of its own, as before.
- A new wire channel, `lobby-heir`, and `PROTOCOL_VERSION` moves
  with the wire schema.
- A closed handed-over lobby sits in its room for up to
  `HANDOVER_WAIT_MS` with nobody in it yet, waiting for its members.
- At most `MAX_HANDOVER_REMOVED` removed keys are carried, the latest.
