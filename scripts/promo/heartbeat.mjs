/**
 * The song's heartbeat in a music take (#4699), for the capture that lines
 * the takes up. Needs ffmpeg.
 */
import { execFileSync } from "node:child_process";

/** The heartbeat's pitch, Hz: `last-stand`'s sub pulse is a sine on B1. */
const PITCH = 61.735;
/** The envelope's step, seconds. */
export const HEARTBEAT_STEP = 0.002;

/**
 * The loudness of the take's heartbeat band, every `HEARTBEAT_STEP` from
 * `from` for `seconds`. Only the sine pulse every level plays is in it, so
 * takes at different levels give the same shape.
 *
 * @param {string} file
 * @param {number} from seconds of the take
 * @param {number} seconds
 */
export function heartbeat(file, from, seconds) {
  const rate = 8000;
  const band = `bandpass=f=${String(PITCH)}:width_type=q:w=4`;
  const pcm = execFileSync(
    "ffmpeg",
    [
      ...["-v", "error", "-ss", String(from), "-t", String(seconds), "-i", file],
      ...["-af", `${band},${band}`, "-ac", "1", "-ar", String(rate), "-f", "s16le", "-"],
    ],
    { maxBuffer: 1 << 28 },
  );
  const hop = Math.round(HEARTBEAT_STEP * rate);
  const envelope = [];
  for (let at = 0; at + hop <= pcm.length / 2; at += hop) {
    let sum = 0;
    for (let k = 0; k < hop; k += 1) {
      const sample = pcm.readInt16LE((at + k) * 2);
      sum += sample * sample;
    }
    envelope.push(Math.sqrt(sum / hop));
  }
  return envelope;
}
