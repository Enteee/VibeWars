import { formatNumber, t } from "../i18n/index.js";
import { h } from "./kit.js";

/**
 * Help's Trailer page (#3835): the promo cut, drawn by code like the
 * licences. `.github/workflows/trailer.yml` (#3922) attaches a fresh cut to
 * each release; this page is pinned to one release's asset (#4987), so the
 * length and size it states stay true. Moving to a newer cut changes the
 * URL, `TRAILER_SECONDS`, `TRAILER_MB` and the poster together.
 */
export const TRAILER_URL =
  "https://github.com/Enteee/VibeWars/releases/download/v0.18.0/vibewars-trailer-16x9.mp4";

/**
 * The length of the file at `TRAILER_URL`, `ffprobe`'s duration rounded to
 * whole seconds: the v0.18.0 release asset, 54.5 s.
 */
export const TRAILER_SECONDS = 55;

/** The v0.18.0 16:9 cut's size: 15,426,291 bytes, in MB to one decimal place. */
export const TRAILER_MB = 15.4;

/** A still of a fight from the v0.18.0 16:9 cut (at 29 s), shown until Play. */
const POSTER_URL = `${import.meta.env.BASE_URL}promo/trailer-poster.webp`;

/**
 * The trailer into `container`. `preload="none"`: nothing is fetched until
 * Play. When the video cannot load, offline or blocked, the player gives
 * way to a line saying so; the Download link stays.
 */
export function mountTrailer(container: HTMLElement): void {
  const panel = h("div", "trailer-section");
  const video = h("video", "trailer-video");
  video.setAttribute("controls", "");
  video.setAttribute("preload", "none");
  video.setAttribute("playsinline", "");
  video.setAttribute("poster", POSTER_URL);
  video.setAttribute("src", TRAILER_URL);
  video.addEventListener("error", () => {
    video.after(h("p", "trailer-offline", t("help.trailerOffline")));
    video.remove();
  });

  const download = h("a", "trailer-download", t("help.trailerDownload"));
  download.setAttribute("href", TRAILER_URL);

  panel.append(
    video,
    h(
      "p",
      "trailer-info",
      t("help.trailerInfo", { seconds: TRAILER_SECONDS, mb: formatNumber(TRAILER_MB) }),
    ),
    download,
  );
  container.appendChild(panel);
}
