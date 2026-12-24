import { STORAGE_NAMESPACE } from "../storage/namespace.js";

/**
 * What a guest's page leaves behind when it goes away mid-match (#4110),
 * so the next page it opens takes the seat back while the host holds it:
 * the lobby's code and host, the seat, both tokens, and when the hold
 * ends. Secrets: never logged. One record, gone within the window.
 * Written as the guest enters its match (#4329), so a reload always
 * finds one; its hold is set only as the page goes.
 */
export interface RejoinRecord {
  /** The lobby's invite code. */
  readonly code: string;
  /** The peer that hosts it: the lobby token goes to it alone. */
  readonly hostId: string;
  readonly matchId: string;
  readonly playerId: string;
  readonly lobbyToken: string;
  readonly matchToken: string;
  /** Ms epoch: the page first went, plus `RECONNECT_WINDOW_SECONDS`. */
  readonly expiresAt: number;
}

/** As stored: `expiresAt` is `null` while its page is still in the match (#4329). */
export type StoredRejoinRecord = Omit<RejoinRecord, "expiresAt"> & {
  readonly expiresAt: number | null;
};

/** Where the record is kept: `localStorage`, but for tests. */
type RecordStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const REJOIN_KEY = `${STORAGE_NAMESPACE}.rejoin`;

/** How many fields a record has: every one is required, and no other. */
const FIELD_COUNT = 7;

function isText(value: unknown): value is string {
  return typeof value === "string" && value !== "";
}

/** `value` as a record, if it is exactly one; anything else is not. */
function parseRejoinRecord(value: unknown): StoredRejoinRecord | undefined {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return undefined;
  }
  const fields = value as Record<string, unknown>;
  const { code, hostId, matchId, playerId, lobbyToken, matchToken, expiresAt } = fields;
  if (
    Object.keys(fields).length !== FIELD_COUNT ||
    !isText(code) ||
    !isText(hostId) ||
    !isText(matchId) ||
    !isText(playerId) ||
    !isText(lobbyToken) ||
    !isText(matchToken) ||
    (expiresAt !== null && (typeof expiresAt !== "number" || !Number.isFinite(expiresAt)))
  ) {
    return undefined;
  }
  return { code, hostId, matchId, playerId, lobbyToken, matchToken, expiresAt };
}

/** Leave `record` for the next page. Best effort. */
export function writeRejoinRecord(
  record: StoredRejoinRecord,
  storage: RecordStorage = localStorage,
): void {
  try {
    storage.setItem(REJOIN_KEY, JSON.stringify(record));
  } catch {
    // Storage refused: this page's seat is held all the same, unclaimed.
  }
}

export function clearRejoinRecord(storage: RecordStorage = localStorage): void {
  try {
    storage.removeItem(REJOIN_KEY);
  } catch {
    // Nothing stored to clear.
  }
}

/** Ends the guard on the record this page took, while there is one. */
let endGuard: (() => void) | undefined;

/**
 * From here a page going away writes `record`, just taken, back as it was
 * (#5874): the page still has to load before its lobby join, which writes
 * a newer one, can take over.
 */
export function guardRejoinRecord(record: RejoinRecord): void {
  releaseRejoinRecord();
  const onPageHide = (): void => {
    writeRejoinRecord(record);
  };
  window.addEventListener("pagehide", onPageHide);
  endGuard = () => {
    window.removeEventListener("pagehide", onPageHide);
  };
}

/** The guard goes: the lobby join has the record now, or the rejoin was given up. */
export function releaseRejoinRecord(): void {
  endGuard?.();
  endGuard = undefined;
}

/**
 * The record a page left, taken: it is deleted as it is read, so only one
 * page tries at a time; one that goes before it is back in writes it back
 * (#5874). One whose hold is over, or malformed, is `"failed"`, for
 * the player to be told once (#4329). One with no hold yet is another
 * tab's, still in its match: left alone, and no record here.
 */
export function takeRejoinRecord(
  nowMs: number,
  storage: RecordStorage = localStorage,
): RejoinRecord | "failed" | undefined {
  let raw: string | null;
  try {
    raw = storage.getItem(REJOIN_KEY);
  } catch {
    return undefined;
  }
  if (raw === null) {
    return undefined;
  }
  let record: StoredRejoinRecord | undefined;
  try {
    record = parseRejoinRecord(JSON.parse(raw));
  } catch {
    record = undefined;
  }
  if (record?.expiresAt === null) {
    return undefined;
  }
  clearRejoinRecord(storage);
  if (record === undefined || record.expiresAt <= nowMs) {
    return "failed";
  }
  return { ...record, expiresAt: record.expiresAt };
}
