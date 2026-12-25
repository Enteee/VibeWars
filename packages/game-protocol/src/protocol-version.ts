import schema from "./wire-schema.json" with { type: "json" };

/**
 * The version of the wire, computed when this module loads from
 * `wire-schema.json`, the committed description of everything that
 * crosses between peers (`pnpm run wire:snapshot` writes it). Nothing
 * else is committed, so two PRs that change the wire do not conflict on
 * a hash. Every peer sends it as `protocolVersion` in its hello and
 * lobby join, and a host refuses one whose value is absent or different
 * (`protocol-mismatch`), so a stale tab fails loudly at join
 * time instead of desynchronising mid-match. It only ever rejects;
 * there is no code path per version (ADR-0016). The salt stands for the
 * framing, which the schema does not describe: a message crosses as JSON
 * text.
 */
export const PROTOCOL_VERSION = fingerprint(`${JSON.stringify(schema)}\nframe:text`);

/**
 * The first 12 hex digits of FNV-1a 64-bit over the UTF-16 code units of
 * `text`. Pure and synchronous, with no dependency: this package keeps
 * none, and the version is read at the first hello.
 *
 * The hash is four 16-bit limbs, `h0` the lowest, because a BigInt per
 * character cost the boot tens of milliseconds (#5799). The prime is
 * `2^40 + 0x1b3`: a small multiply of every limb, plus the hash shifted
 * up by two limbs and a byte, and what passes 64 bits drops off.
 */
export function fingerprint(text: string): string {
  let [h3, h2, h1, h0] = [0xcbf2, 0x9ce4, 0x8422, 0x2325];
  for (let index = 0; index < text.length; index += 1) {
    const low = h0 ^ text.charCodeAt(index);
    const r0 = Math.imul(low, 0x1b3);
    const r1 = Math.imul(h1, 0x1b3) + (r0 >>> 16);
    const r2 = Math.imul(h2, 0x1b3) + (low << 8) + (r1 >>> 16);
    const r3 = Math.imul(h3, 0x1b3) + (h1 << 8) + (r2 >>> 16);
    h0 = r0 & 0xffff;
    h1 = r1 & 0xffff;
    h2 = r2 & 0xffff;
    h3 = r3 & 0xffff;
  }
  return [h3, h2, h1].map((limb) => limb.toString(16).padStart(4, "0")).join("");
}
