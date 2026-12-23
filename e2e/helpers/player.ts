import { expect, type Page } from "@playwright/test";

import { clickTopbarIcon, optionsEntry } from "./overlay.js";

/**
 * Play as `name` (#1513): typed into the Player section of Options, as a
 * player would, then Options closed again. The menu's
 * screens and their lobbies read it from there.
 */
export async function namePlayer(page: Page, name: string): Promise<void> {
  await clickTopbarIcon(page, ".topbar-options");
  // Already open on a wide screen; narrow, drilled into from the list (#4216).
  await optionsEntry(page, "player").click();
  await page
    .locator(".player-section")
    .getByRole("textbox", { name: "Name", exact: true })
    .fill(name);
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await expect(page.locator(".options-screen")).toHaveCount(0);
}

/**
 * Give `page` a player key of its own (#3680): pages of one context
 * share localStorage, and so one key, which a ranked match cannot seat
 * twice. The key and its receipt chain live in the tab's sessionStorage.
 */
export async function ownPlayerKey(page: Page): Promise<void> {
  // Source text, as the e2e tsconfig has no DOM lib (see builds.spec.ts).
  await page.addInitScript(`
    const own = (key) => key.endsWith(".playerKey") || key.endsWith(".rankedPrev");
    const get = Storage.prototype.getItem;
    const set = Storage.prototype.setItem;
    Storage.prototype.getItem = function (key) {
      return this === localStorage && own(key) ? get.call(sessionStorage, key) : get.call(this, key);
    };
    Storage.prototype.setItem = function (key, value) {
      return this === localStorage && own(key)
        ? set.call(sessionStorage, key, value)
        : set.call(this, key, value);
    };
  `);
}

/** The menu as `name`: load it, see its heading, play as `name`. */
export async function openMenu(page: Page, name: string): Promise<void> {
  await page.goto("./");
  await expect(page).toHaveTitle("VibeWars");
  await expect(page.getByRole("heading", { name: "VibeWars" })).toBeVisible();
  await namePlayer(page, name);
}

/**
 * Make `page`'s ticket keys from `seed`, so its group's map is known.
 * The map follows from the tickets' ids (`formGroups`), and the map
 * decides the mode (#476): a 1v1 drawn onto Ember Pits would play Kill
 * Count, where Bob respawns and one kill wins nothing. Pinning the keys
 * keeps the product free of a test hook. Only 48-byte draws are seeded,
 * which is what @noble/secp256k1 makes a secret key from, each the same
 * whatever drew before it; every other draw stays random. Seeds 1 and 2
 * meet on Long Hall, an Annihilation map; the test checks it, so a
 * change to formation fails here, loudly.
 */
export async function seedTicketKeys(page: Page, seed: number): Promise<void> {
  // Source text, as the e2e tsconfig has no DOM lib (see builds.spec.ts).
  await page.addInitScript(`
    const random = crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues = (array) => {
      if (!(array instanceof Uint8Array) || array.length !== 48) return random(array);
      for (let i = 0; i < 48; i += 1) array[i] = (${String(seed)} * 97 + i * 13) & 0xff;
      return array;
    };
  `);
}
