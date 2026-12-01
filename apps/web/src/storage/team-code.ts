/**
 * A team code's text (#4491): the team's JSON, compressed and written as
 * one opaque line, the way a GW1 template code is a line and not a
 * record. Only the representation changes: `decodeTeamCode` returns the
 * exact JSON `encodeTeamCode` was given, and `team-transfer.ts` reads that
 * JSON as it always has.
 *
 * The line is `VWT:` and then base64url of
 *
 *   compressed(UTF-8 JSON) ++ FNV-1a-32(UTF-8 JSON), big-endian
 *
 * The compression is a small LZ77: a token byte below 0x80 is a run of
 * `byte + 1` literal bytes that follow it; a token at or above 0x80 copies
 * `(byte & 0x7f) + 3` bytes from two bytes' distance back. A team's JSON
 * repeats every key once per member, so it shrinks to about a third.
 *
 * Pasted text is untrusted, so decoding never throws: a code that is cut
 * off, hand-edited or crafted to inflate decodes to `undefined`. The
 * checksum is what tells a damaged code from a valid one that happens to
 * decompress. Whitespace anywhere in it is dropped first: a chat client
 * may wrap a long line, and base64url has none of its own.
 *
 * This module imports nothing, so e2e can write codes with it.
 */

/** What every team code starts with: tells one from any other paste. */
export const TEAM_CODE_PREFIX = "VWT:";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const MIN_MATCH = 3;
const MAX_MATCH = 0x7f + MIN_MATCH;
const MAX_LITERALS = 0x80;
const MAX_DISTANCE = 0xffff;
/** How many earlier places a match is tried at: a team's JSON needs few. */
const MAX_CANDIDATES = 32;
const CHECKSUM_BYTES = 4;
/**
 * The most JSON a code may inflate to. A team of eight is a few KiB; a
 * crafted code of copies must not make a paste allocate without bound.
 */
const MAX_JSON_BYTES = 256 * 1024;

/** `json` as a team code. */
export function encodeTeamCode(json: string): string {
  const bytes = new TextEncoder().encode(json);
  const packed = compress(bytes);
  const out = new Uint8Array(packed.length + CHECKSUM_BYTES);
  out.set(packed);
  new DataView(out.buffer).setUint32(packed.length, checksum(bytes));
  return TEAM_CODE_PREFIX + toBase64Url(out);
}

/** The JSON a team code holds, or `undefined` if it is not a whole, valid code. */
export function decodeTeamCode(text: string): string | undefined {
  const code = text.replace(/\s+/g, "");
  if (!code.startsWith(TEAM_CODE_PREFIX)) {
    return undefined;
  }
  const raw = fromBase64Url(code.slice(TEAM_CODE_PREFIX.length));
  if (raw === undefined || raw.length < CHECKSUM_BYTES) {
    return undefined;
  }
  const end = raw.length - CHECKSUM_BYTES;
  const bytes = decompress(raw.subarray(0, end));
  if (bytes === undefined) {
    return undefined;
  }
  if (new DataView(raw.buffer, raw.byteOffset).getUint32(end) !== checksum(bytes)) {
    return undefined;
  }
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return undefined;
  }
}

/** Whether `text` is meant as a team code, whole or not. */
export function looksLikeTeamCode(text: string): boolean {
  return text.trimStart().startsWith(TEAM_CODE_PREFIX);
}

function compress(input: Uint8Array): Uint8Array {
  const out: number[] = [];
  // Every earlier place a three-byte key starts, newest last.
  const seen = new Map<number, number[]>();
  let literalStart = 0;
  const flushLiterals = (end: number): void => {
    for (let start = literalStart; start < end; start += MAX_LITERALS) {
      const run = Math.min(MAX_LITERALS, end - start);
      out.push(run - 1);
      for (let i = start; i < start + run; i += 1) {
        out.push(input[i] ?? 0);
      }
    }
  };
  const keyAt = (i: number): number =>
    ((input[i] ?? 0) << 16) | ((input[i + 1] ?? 0) << 8) | (input[i + 2] ?? 0);
  const remember = (i: number): void => {
    if (i + MIN_MATCH > input.length) {
      return;
    }
    const key = keyAt(i);
    const places = seen.get(key);
    if (places === undefined) {
      seen.set(key, [i]);
      return;
    }
    places.push(i);
    if (places.length > MAX_CANDIDATES) {
      places.shift();
    }
  };

  let i = 0;
  while (i < input.length) {
    let bestLength = 0;
    let bestDistance = 0;
    if (i + MIN_MATCH <= input.length) {
      const places = seen.get(keyAt(i)) ?? [];
      for (let p = places.length - 1; p >= 0; p -= 1) {
        const from = places[p] ?? 0;
        const distance = i - from;
        if (distance > MAX_DISTANCE) {
          break;
        }
        let length = 0;
        while (
          length < MAX_MATCH &&
          i + length < input.length &&
          input[from + length] === input[i + length]
        ) {
          length += 1;
        }
        if (length > bestLength) {
          bestLength = length;
          bestDistance = distance;
        }
      }
    }
    if (bestLength < MIN_MATCH) {
      remember(i);
      i += 1;
      continue;
    }
    flushLiterals(i);
    out.push(0x80 | (bestLength - MIN_MATCH), bestDistance >> 8, bestDistance & 0xff);
    for (let j = i; j < i + bestLength; j += 1) {
      remember(j);
    }
    i += bestLength;
    literalStart = i;
  }
  flushLiterals(input.length);
  return Uint8Array.from(out);
}

function decompress(input: Uint8Array): Uint8Array | undefined {
  const out: number[] = [];
  let i = 0;
  while (i < input.length) {
    const token = input[i] ?? 0;
    i += 1;
    if (token < 0x80) {
      const run = token + 1;
      if (i + run > input.length || out.length + run > MAX_JSON_BYTES) {
        return undefined;
      }
      for (let j = i; j < i + run; j += 1) {
        out.push(input[j] ?? 0);
      }
      i += run;
      continue;
    }
    if (i + 2 > input.length) {
      return undefined;
    }
    const length = (token & 0x7f) + MIN_MATCH;
    const distance = ((input[i] ?? 0) << 8) | (input[i + 1] ?? 0);
    i += 2;
    if (distance === 0 || distance > out.length || out.length + length > MAX_JSON_BYTES) {
      return undefined;
    }
    // Byte by byte: a match may overlap what it is writing.
    const from = out.length - distance;
    for (let j = 0; j < length; j += 1) {
      out.push(out[from + j] ?? 0);
    }
  }
  return Uint8Array.from(out);
}

function checksum(bytes: Uint8Array): number {
  let hash = 0x811c9dc5;
  for (const byte of bytes) {
    hash = Math.imul(hash ^ byte, 0x01000193);
  }
  return hash >>> 0;
}

function toBase64Url(bytes: Uint8Array): string {
  let text = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i] ?? 0;
    const b = bytes[i + 1] ?? 0;
    const c = bytes[i + 2] ?? 0;
    const triple = (a << 16) | (b << 8) | c;
    const chars = i + 2 < bytes.length ? 4 : i + 1 < bytes.length ? 3 : 2;
    for (let k = 0; k < chars; k += 1) {
      text += ALPHABET.charAt((triple >> (18 - 6 * k)) & 0x3f);
    }
  }
  return text;
}

function fromBase64Url(text: string): Uint8Array | undefined {
  // One leftover character holds under a byte: no encoder writes that.
  if (text.length % 4 === 1) {
    return undefined;
  }
  const out = new Uint8Array(Math.floor((text.length * 3) / 4));
  let bits = 0;
  let pending = 0;
  let o = 0;
  for (const char of text) {
    const value = ALPHABET.indexOf(char);
    if (value < 0) {
      return undefined;
    }
    pending = (pending << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[o] = (pending >> bits) & 0xff;
      o += 1;
      pending &= (1 << bits) - 1;
    }
  }
  return out;
}
