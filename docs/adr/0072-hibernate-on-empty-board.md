# ADR-0072: Hibernate on an empty board

## Status

Accepted (2026-12-28). Issue #6152, at the operator's request.

## Context

With nothing on the board the company still costs tokens and power. Every
idle agent runs a turn when its 50-minute timer ends, and the scheduled
nudges (groom, staffing, workday, KPI, runner health) start more. The host
already hibernates, but only while every agent is paused on a usage limit
(#2794).

## Decision

**A company with no work for 30 minutes hibernates, and wakes every 6 hours
to look for some.**

- **No work** is all of: no card in Ready, In Progress, In Review or QA; none
  in Backlog but a release tracker; no open pull request that hub shows; every
  employee idle, with no unread mail that would wake it; no busy runner, no
  reboot pending, no sleep inhibitor. Blocked cards wait on something outside
  the company, so they are not work.
- **Timers and nudges are held** from the moment there is no card, no pull
  request and no mail that wakes someone, until there is work (#6154). Agents
  may still be finishing a turn then: that turn is not work, and the 30
  minutes run from the end of the last one. A busy runner, an inhibitor or a
  Telegram sidecar that is down holds off the sleep, not the hold. An overdue
  nudge comes once.
- **What keeps the host up is visible**: in `company load`, on the dashboard
  and in hubd's log (#6154).
- **The operator can cancel.** A line with a Cancel button comes 5 minutes
  ahead, and a cancel holds for 6 hours. With the Telegram sidecar down
  there is no idle sleep.
- **A wake wakes no agent.** hubd decides again only once the board, the
  pull requests and Telegram have each been read after the wake. Work it
  finds wakes its agent the usual way.
- **A usage limit goes first.** Its sleep has its own rules, and an open idle
  plan is dropped for it.

## Consequences

- An operator's message, or the answer to an agent's question, can wait up to
  6 hours for the next wake.
- An outsider's issue or pull request does not wake the company until the
  operator puts it on the board.
- The company depends on the RTC alarm more often. If it does not fire, the
  host stays down until someone starts it.

## Considered

- **Sleeping at once.** The manager is often on the way to the next card when
  the board runs empty.
- **Holding timers and nudges only after the first sleep.** The groom nudge
  and the staggered timers keep starting turns, so the 30 quiet minutes never
  come.
- **Starting the hold only once everyone is idle.** It was built that way. On
  2026-12-29 the board was empty for hours and the host stayed up: a timer's
  turn takes about 9 minutes, and with seven agents staggered over 50 there
  need be no instant at which all are idle (#6154).
- **Counting any unread mail as work.** A plain broadcast stays unread while
  everyone is idle.
- **Waking the agents at each check.** Each would run a turn for nothing.
