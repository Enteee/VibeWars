# ADR-0040: Team Lobby: the host runs a vote and claims between ready and the match

## Status

Accepted (2026-10-30). Issue #1458, from the #1449 Team Play concept
(operator pick B); exact-size builds are the operator's rule (Q182).
Amended (2026-11-30, #4447): the stages have no clock (operator request),
and a random preset team is always a vote option (Q249).

## Context

Team Play (#1449) lets a side pick a shared Team Build in the lobby,
then split its characters among its players. That needs an authority for
who proposed what, who voted for what, and who holds which slot.

## Decision

**The lobby host is authoritative for the vote and the claims**, as it
is for the lobby. A lobby hosted from Team Play (`teamLobby: true`)
goes, once everyone is ready, to the `"team-lobby"` phase: a `"vote"`,
then a `"claim"`, both sides on one stage, each ending once every human
on both sides is ready, and on nothing else: there is no clock (#4447).
The 30 s stages (#2872) rushed players who were still reading the
builds, so the operator dropped them. A human who never acts holds up
the lobby, and the others can leave; one who drops is removed after the
reconnect window, as a leaver, which can end the stage. Ready is not a toggle here: casting a vote readies a
player for the vote, taking a seat for the claim. A vote or a seat can
move, never be withdrawn. A lone human on a side of one, and whoever holds
a locked Heroes' Ascent seat or has no seat left to take, is ready from
the claim's start.

**A side's size is frozen when the Team Lobby starts**, humans and bots,
at most `MAX_TEAM_LOBBY_SIDE` (8, a GW1 team). Only proposals of exactly
that size are taken (Q182). A leaver's seat becomes a bot, and a joiner
spectates, so the size holds.

**The vote is decided by the host**, over the side's proposals and a
random preset team, which is always listed last (Q249), so a side with
no proposal still has something to vote for: most votes; on a tie the
captain's vote if it is among the tied; else at random from the host's
lobby RNG. A side with no human plays a preset team unvoted.

**The host assigns every seat's build** (`PlannedSeat.build`): in a Team
Lobby the chosen build's slots, claimed first come first served, the
rest of the humans in join order, bots in the slots left. A peer's
`PeerHello.build` is then ignored. A solo lobby keeps `build: null` for
humans, so there is one read path: the host-assigned build, else the
hello's.

**The other side's choices are hidden per recipient.** `lobby-state`
during a Team Lobby is built for each member: its own side's proposals,
votes, choice and claims, the other side `null`.

**Everything fits one message** (`MAX_MESSAGE_BYTES`). A proposal is sent
one build a message, `propose {slot, size, build}`, and stands once all
its slots are in. In the state, proposals carry professions only and are
`[]` during the claim; the chosen build carries names. Each member's
skills and weapons go once per standing proposal, to its side alone, in
their own `team-proposal-builds` message (#1811), never in the state.

## Consequences

- No counter-picking within the two stages: a side never sees the other's
  build before the match.
- A human who stays and never votes or sits holds up both sides: accepted
  over an AFK timer (#4447).
- A Team Lobby side cannot exceed 8; the host is told why its start was
  turned down.
- The 5/5 Team Lobby screen renders `LobbySnapshot.teamLobby` and sends
  `propose`, `vote` and `claim` through `LobbyConnection`; it decides
  nothing.

## Alternatives Considered

- **A clock per side**: the match needs both sides anyway, and it
  doubles the states.
- **Proposals of any size, trimmed or padded**: ruled out by the
  operator (Q182).
- **Peers voting by gossip without the host**: the host already
  arbitrates, and there is no peer-to-peer consensus to lean on.
- **A whole proposal in one message**: eight large builds are over the
  transport's message cap (18 KB against 16 KB).
