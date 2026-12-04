/**
 * The music takes' onsets (#3811, #4699), for the cut and for the capture
 * that checks its takes line up. Needs ffmpeg.
 */
import { execFileSync } from "node:child_process";

/**
 * Onsets of the music, seconds: peaks of the rise in its loudness.
 *
 * @param {string} file
 */
export function onsets(file) {
  const rate = 8000;
  const pcm = execFileSync(
    "ffmpeg",
    ["-v", "error", "-i", file, "-ac", "1", "-ar", String(rate), "-f", "s16le", "-"],
    { maxBuffer: 1 << 28 },
  );
  const hop = 160;
  const energy = [];
  for (let at = 0; at + hop <= pcm.length / 2; at += hop) {
    let sum = 0;
    for (let k = 0; k < hop; k += 1) {
      const sample = pcm.readInt16LE((at + k) * 2);
      sum += sample * sample;
    }
    energy.push(Math.sqrt(sum / hop));
  }
  const flux = energy.map((value, i) => Math.max(0, value - (energy[i - 1] ?? value)));
  const mean = flux.reduce((a, b) => a + b, 0) / flux.length;
  const found = [];
  for (let i = 2; i < flux.length - 2; i += 1) {
    const f = flux[i] ?? 0;
    const window = flux.slice(i - 2, i + 3);
    if (f > mean * 3 && f === Math.max(...window)) {
      const t = (i * hop) / rate;
      if (found.length === 0 || t - (found.at(-1) ?? 0) > 0.2) {
        found.push(t);
      }
    }
  }
  return found;
}
