/**
 * Whether a replay was recorded on this game version (#6133, ADR-0071): on
 * any other its inputs would play out as another match, so it is refused.
 */
export function recordedHere({ buildHash }: { readonly buildHash: string }): boolean {
  return buildHash === __VIBEWARS_BUILD__;
}
