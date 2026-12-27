/**
 * Whether two secrets are the same text, in time depending on their
 * lengths alone (#5804), so a guess learns nothing from how long its
 * refusal took.
 */
export function equalSecrets(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    // Past an end `charCodeAt` is NaN, which `|` makes 0.
    diff |= (a.charCodeAt(i) | 0) ^ (b.charCodeAt(i) | 0);
  }
  return diff === 0;
}
