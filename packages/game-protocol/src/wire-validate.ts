/**
 * The shape checks every wire parser builds on (#5779): a plain object's
 * fields, bounded strings, finite numbers, counts, bounded arrays and
 * lowercase hex of an exact byte length. It imports nothing, so any
 * package may share it without an edge back into the protocol.
 */

/** A message's fields, read and never written. */
export type Fields = Readonly<Record<string, unknown>>;

/** A plain object: not null, not an array. */
export function fields(value: unknown): Fields | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Fields)
    : undefined;
}

/** A string of at most `max` UTF-16 units. */
export function isString(value: unknown, max: number): value is string {
  return typeof value === "string" && value.length <= max;
}

/** A finite number. */
export function isNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/**
 * A finite non-negative integer. Accepts integers past 2^53, unlike
 * replay.ts's own `isCount`, which takes only safe integers.
 */
export function isCount(value: unknown): value is number {
  return isNumber(value) && Number.isInteger(value) && value >= 0;
}

/**
 * Each element of `value` through `parse`, or `undefined` if `value` is not
 * an array of at most `max`, or any element fails.
 */
export function parseArray<T>(
  value: unknown,
  max: number,
  parse: (item: unknown) => T | undefined,
): T[] | undefined {
  if (!Array.isArray(value) || value.length > max) {
    return undefined;
  }
  const parsed: T[] = [];
  for (const item of value as unknown[]) {
    const one = parse(item);
    if (one === undefined) {
      return undefined;
    }
    parsed.push(one);
  }
  return parsed;
}

// Lowercase hex, named by the bytes it encodes. No flags: one shared
// instance keeps no `lastIndex` state.

/** 8 bytes, 16 lowercase hex digits. */
export const HEX_8_BYTES = /^[0-9a-f]{16}$/;
/** 16 bytes, 32 lowercase hex digits. */
export const HEX_16_BYTES = /^[0-9a-f]{32}$/;
/** 32 bytes, 64 lowercase hex digits. */
export const HEX_32_BYTES = /^[0-9a-f]{64}$/;
/** 64 bytes, 128 lowercase hex digits. */
export const HEX_64_BYTES = /^[0-9a-f]{128}$/;
