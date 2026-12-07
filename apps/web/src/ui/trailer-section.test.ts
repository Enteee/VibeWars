import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { formatNumber, t } from "../i18n/index.js";
import { FakeElement } from "./fake-dom.test-support.js";
import { TRAILER_MB, TRAILER_SECONDS, TRAILER_URL, mountTrailer } from "./trailer-section.js";

/** The trailer page, freshly drawn into a fake page. */
function trailer(): FakeElement {
  const container = new FakeElement();
  mountTrailer(container as unknown as HTMLElement);
  return container;
}

describe("mountTrailer (#3835)", () => {
  beforeEach(() => {
    vi.stubGlobal("document", { createElement: () => new FakeElement() });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("loads nothing until Play: no preload, no autoplay, the 16:9 cut", () => {
    const video = trailer().querySelector(".trailer-video");
    expect(video?.getAttribute("preload")).toBe("none");
    expect(video?.hasAttribute("autoplay")).toBe(false);
    expect(video?.hasAttribute("controls")).toBe(true);
    expect(video?.hasAttribute("playsinline")).toBe(true);
    expect(video?.getAttribute("src")).toBe(TRAILER_URL);
  });

  it("downloads the same file, says its length and size, and offers no phone cut", () => {
    const page = trailer();
    expect(page.querySelector(".trailer-download")?.getAttribute("href")).toBe(TRAILER_URL);
    expect(page.querySelector(".trailer-info")?.textContent).toBe(
      t("help.trailerInfo", { seconds: TRAILER_SECONDS, mb: formatNumber(TRAILER_MB) }),
    );
    expect(page.querySelector(".trailer-vertical")).toBeNull();
  });

  it("gives way to the offline line when the video cannot load; Download stays", () => {
    const page = trailer();
    page.querySelector(".trailer-video")?.fire("error");
    expect(page.querySelector(".trailer-video")).toBeNull();
    expect(page.querySelector(".trailer-offline")?.textContent).toBe(t("help.trailerOffline"));
    expect(page.querySelector(".trailer-download")?.getAttribute("href")).toBe(TRAILER_URL);
  });

  // Measured off the release asset (#4987): `ffprobe` 54.5 s, 15,426,291 bytes.
  it("is pinned to the v0.18.0 cut, with that file's length and size", () => {
    expect(TRAILER_URL).toBe(
      "https://github.com/Enteee/VibeWars/releases/download/v0.18.0/vibewars-trailer-16x9.mp4",
    );
    expect(TRAILER_SECONDS).toBe(55);
    expect(TRAILER_MB).toBe(15.4);
  });
});
