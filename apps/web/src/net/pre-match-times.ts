import { PRE_MATCH, PRE_MATCH_E2E, type PreMatchTimes } from "@vibewars/game-session";

import { steppedCapture } from "../capture-clock.js";

/**
 * The wait a hosted match runs before its start (#3855): `PRE_MATCH_E2E`
 * in a build with `VITE_VIBEWARS_PRE_MATCH=short`, so e2e specs do not
 * spend their budget in a 10 s countdown, unless the host's URL has
 * `?pre-match=real`; else the real `PRE_MATCH`. Under `?capture=step`
 * (#4866) it does not wait for the players' first frames, so the
 * countdown starts on the same tick every run.
 */
export function preMatchTimes(env: string | undefined, search: string): PreMatchTimes {
  const times =
    env === "short" && new URLSearchParams(search).get("pre-match") !== "real"
      ? PRE_MATCH_E2E
      : PRE_MATCH;
  return steppedCapture(search) ? { ...times, waitForScenes: false } : times;
}
