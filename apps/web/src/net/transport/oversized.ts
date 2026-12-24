import { MAX_MESSAGE_BYTES, textBytes } from "@vibewars/game-session";

/**
 * What a peer sent, parsed from its JSON text, or `undefined` if it is
 * dropped: no string, over `MAX_MESSAGE_BYTES` (#403), which is checked
 * before anything parses it, or no JSON. It warns once per peer. No
 * VibeWars peer sends one, so one that arrives is from a broken or
 * hostile peer. JSON never parses to `undefined`.
 */
export function inbound(label: string): (data: unknown, from: string) => unknown {
  const warned = new Set<string>();
  const drop = (what: string, from: string): void => {
    if (!warned.has(from)) {
      warned.add(from);
      console.warn(`${label}: dropped a ${what} message from ${from}`);
    }
  };
  return (data, from) => {
    if (typeof data !== "string") {
      drop("non-text", from);
      return undefined;
    }
    const bytes = textBytes(data);
    if (bytes > MAX_MESSAGE_BYTES) {
      drop(`${String(bytes)}-byte`, from);
      return undefined;
    }
    try {
      return JSON.parse(data) as unknown;
    } catch {
      drop("malformed", from);
      return undefined;
    }
  };
}
