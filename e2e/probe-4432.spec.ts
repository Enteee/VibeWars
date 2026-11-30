import { expect, test, type Page } from "@playwright/test";
import { joinFriend } from "./helpers/menu.js";
import { hostLobby, openPeers, playHouseTeams } from "./helpers/peers.js";
import { namePlayer } from "./helpers/player.js";

test.setTimeout(240_000);

async function openMenu(page: Page, playerName: string): Promise<void> {
  await page.goto("./");
  await expect(page.getByRole("heading", { name: "VibeWars" })).toBeVisible();
  await namePlayer(page, playerName);
}

test("probe 4432: trace a two-page match start", async ({ browser }) => {
  const { context, pages } = await openPeers(browser, 2);
  const [host, guest] = pages as [Page, Page];
  const t0 = Date.now();
  const lap = (what: string): void => {
    console.log(`LAP ${what} ${String(Date.now() - t0)}`);
  };
  await openMenu(host, "Ann");
  const code = await hostLobby(host);
  await openMenu(guest, "Bob");
  await joinFriend(guest, code);
  await host.getByRole("button", { name: "join team 1" }).click();
  await guest.getByRole("button", { name: "join team 2" }).click();
  await host.getByRole("button", { name: "Ready", exact: true }).click();
  await guest.getByRole("button", { name: "Ready", exact: true }).click();
  lap("lobby");
  await host.getByRole("button", { name: "start match" }).click();
  await playHouseTeams([host, guest]);
  lap("in-match");
  const renderer = await host.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl");
    const info = gl?.getExtension("WEBGL_debug_renderer_info");
    return info === undefined || info === null || gl === null
      ? "unknown"
      : String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
  });
  console.log(`RENDERER ${renderer}`);
  const fps = (page: Page): Promise<number> =>
    page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          let frames = 0;
          const start = performance.now();
          const tick = (): void => {
            frames += 1;
            if (performance.now() - start < 8000) requestAnimationFrame(tick);
            else resolve((frames * 1000) / (performance.now() - start));
          };
          requestAnimationFrame(tick);
        }),
    );
  const [a, b] = await Promise.all([fps(host), fps(guest)]);
  console.log(`FPS host ${a.toFixed(1)} guest ${b.toFixed(1)}`);
  await context.close();
});
