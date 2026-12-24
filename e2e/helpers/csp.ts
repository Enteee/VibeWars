import type { Page } from "@playwright/test";

/**
 * Collect what the game page's Content-Security-Policy (#5805) blocks. Call
 * it before the first `goto`; it hears every load after. End the test with
 * `expect(violations()).toEqual([])`. The music host has its own policy, so
 * its frame is left out.
 */
export async function watchCsp(page: Page): Promise<() => string[]> {
  const seen: string[] = [];
  await page.exposeFunction("cspViolated", (violation: string) => {
    seen.push(violation);
  });
  await page.addInitScript(() => {
    if (window !== window.top) {
      return;
    }
    document.addEventListener("securitypolicyviolation", (event) => {
      void (window as unknown as { cspViolated: (violation: string) => Promise<void> }).cspViolated(
        `${event.violatedDirective} ${event.blockedURI}`,
      );
    });
  });
  return () => [...seen];
}
