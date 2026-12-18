// Death Magic, the chill and the disease: the kit for board C of the fourth
// Necromancer slice (#5273), on top of the corpse kit
// (`dark-corpse-vocab.mjs`), which carries the risen, wells, rot, casting,
// curse, status and Blood kits.
//
// What this adds: the rime star (a Dark cold hit: smoke that stiffens into
// six pale spines at the chest), the echo (Deathly Chill's shadow second
// hit, the same star deeper and a step behind), the cold motes (Deathly
// Swarm's projectile, a loose cloud of pale beads over a deep trail) and
// its splash, the miasma (Vile Miasma's olive haze lying over the hex
// pool), the gorge (Rising Bile's level climbing the flank with the
// seconds held), the pox (Contagion's pocks on both shoulders), the taint
// (Tainted Flesh's olive crescent inside the lower rim), the cuff
// (Withering Aura's grey smoke round the weapon wrist, flakes falling),
// the discord (two half rings out of phase round the chest, split white)
// and the vile palm (Vile Touch's palm flash with a bile bruise ring).
//
// Every mark on a body stays inside r+6, in a place no other Dark mark
// uses: the pox on the shoulders, the taint along the lower rim inside
// it, the cuff on the weapon wrist, the gorge up the left flank, the
// miasma over the pool's surface (the knuckle is behind the heels, under
// it). Cold is told by shape, not colour: the Dark palette's pale pulse
// and the crack's white, never Water's blue.
import { darkCorpseVocab, CUE, BILE, PALE } from "./dark-corpse-vocab.mjs";
export { CUE, BONE, FLESH, KINDS, BILE, PALE } from "./dark-corpse-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./dark-risen-vocab.mjs").Kind} Kind */

/** The miasma's olive grey: the disease cue's olive dulled toward the weak cue's grey. */
export const MIASMA = "#6b7452";
/** The hex violet the renderer's halo uses, for the discord's hex half. */
export const VIOLET = "#a77bff";

export const darkChillVocab = (/** @type {number} */ S) => {
  const K = darkCorpseVocab(S);
  const { D, R, disc, stroke, poly, ring, lerp, paleBead, burst, darkPalm } = K;
  const { u, DARK, TAU, dir, ellipse, droplet } = D;
  const f = (/** @type {number} */ v) => String(Math.round(v * 100) / 100);

  /** The chest point a cold hit lands on. @param {Pt} b */
  const chest = (b) => /** @type {Pt} */ ([b[0], b[1] - R * 0.25]);
  /** The weapon (right) wrist: the mirror of the casting hand. @param {Pt} b */
  const wrist = (b) => /** @type {Pt} */ ([b[0] + R * 0.95, b[1] + R * 0.12]);

  /**
   * The rime star: a Dark cold hit. A deep smoke blot at the chest with six
   * straight pale spines out of it, white at the tips: smoke that stiffened.
   * `k` 0..1 grows the spines; the blot is there from the start. Still and
   * symmetric where the body burst is jagged and tumbling. 400 ms, then
   * the spines flake and the blot thins.
   * @param {Pt} b @param {number} [k] @param {number} [a] @param {Pt} [at]
   */
  const rimeStar = (b, k = 1, a = 1, at = chest(b)) => {
    const c = at;
    let s =
      disc(c[0], c[1], u(5.5), DARK.deep, 0.7 * a) + disc(c[0], c[1], u(3.4), DARK.smoke, 0.9 * a);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * TAU - TAU / 4;
      const len = u(2.5 + 6.5 * k);
      const p1 = /** @type {Pt} */ ([c[0] + Math.cos(ang) * u(2.2), c[1] + Math.sin(ang) * u(2.2)]);
      const p2 = /** @type {Pt} */ ([c[0] + Math.cos(ang) * len, c[1] + Math.sin(ang) * len]);
      s += stroke([p1, p2], DARK.deep, u(2.4), 0.6 * a);
      s += stroke([p1, p2], PALE, u(1.3), 0.95 * a);
      s += disc(p2[0], p2[1], u(0.9), CUE.crack, 0.9 * a * k);
    }
    s += disc(c[0], c[1], u(1.4), CUE.crack, 0.8 * a);
    return s;
  };

  /**
   * The echo: Deathly Chill's second hit, the shadow one. The same star a
   * step down and right of the first, deeper (deep spines, pale only at
   * the tips), drawn after it so it reads as behind in time. `k` 0..1.
   * @param {Pt} b @param {number} [k] @param {number} [a]
   */
  const echo = (b, k = 1, a = 1) => {
    const c = /** @type {Pt} */ ([b[0] + u(3.2), b[1] - R * 0.25 + u(3)]);
    let s = disc(c[0], c[1], u(5), DARK.deep, 0.75 * a * k);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * TAU - TAU / 4 + TAU / 12;
      const len = u(2.5 + 6 * k);
      const p1 = /** @type {Pt} */ ([c[0] + Math.cos(ang) * u(2), c[1] + Math.sin(ang) * u(2)]);
      const p2 = /** @type {Pt} */ ([c[0] + Math.cos(ang) * len, c[1] + Math.sin(ang) * len]);
      s += stroke([p1, p2], DARK.deep, u(2.4), 0.9 * a * k);
      s += stroke([p1, p2], DARK.smoke, u(1.1), 0.95 * a * k);
      s += disc(p2[0], p2[1], u(1), PALE, 0.9 * a * k);
    }
    return s;
  };

  /**
   * The cold motes: Deathly Swarm in the air. `n` pale beads in a loose
   * cloud whose centre is at fraction `t` of the way from `from` to `to`,
   * a deep smoke trail of three discs behind it. A projectile at 420 u/s,
   * so a dodge is possible; the cloud is what the renderer flies.
   * @param {Pt} from @param {Pt} to @param {number} t @param {Rnd} rnd @param {number} [n] @param {number} [a]
   */
  const coldMotes = (from, to, t, rnd, n = 7, a = 1) => {
    const c = lerp(from, to, t);
    const d = dir(from, to);
    let s = "";
    for (let i = 1; i <= 3; i++) {
      const p = [c[0] - d[0] * u(4) * i, c[1] - d[1] * u(4) * i];
      s += disc(p[0], p[1], u(3.2 - i * 0.6), DARK.deep, (0.5 - i * 0.12) * a);
    }
    s += disc(c[0], c[1], u(5), DARK.deep, 0.55 * a) + disc(c[0], c[1], u(3), DARK.smoke, 0.8 * a);
    for (let i = 0; i < n; i++) {
      const ang = rnd() * TAU,
        rr = u(1.5 + rnd() * 5);
      s += paleBead(
        [c[0] + Math.cos(ang) * rr, c[1] + Math.sin(ang) * rr * 0.7],
        1.1 + rnd() * 0.5,
        a,
      );
    }
    return s;
  };

  /**
   * The splash: from the struck body's chest to each foe within 109 u (two
   * at most), three motes strung along the way at `k` 0..1, landing as a
   * smaller star. @param {Pt} b @param {Pt[]} foes @param {number} k @param {number} [a]
   */
  const splash = (b, foes, k, a = 1) => {
    let s = "";
    for (const foe of foes) {
      const c0 = chest(b),
        c1 = chest(foe);
      for (let i = 1; i <= 3; i++) {
        const p = lerp(c0, c1, Math.min(1, k) * (i / 3));
        s += paleBead(p, 1.1, a * (0.5 + 0.5 * (i / 3)));
      }
      if (k >= 1) s += rimeStar(foe, 0.6, 0.8 * a);
    }
    return s;
  };

  /**
   * The miasma: Vile Miasma's haze lying over the hex pool, three flat
   * olive-grey wisps drifting with the breath, lit on top with the
   * disease cue's olive. Low, so the knuckle's bone points would still
   * show through it. `k` 0..1 thickens it. @param {Pt} b @param {number} [k] @param {number} [a]
   */
  const miasma = (b, k = 1, a = 1) => {
    const c = /** @type {Pt} */ ([b[0], b[1] + R * 0.62]);
    let s = "";
    const offs = [
      [-0.55, -0.05, 0.42],
      [0.1, 0.1, 0.5],
      [0.6, -0.12, 0.36],
    ];
    for (const [ox, oy, w] of offs) {
      const p = /** @type {Pt} */ ([c[0] + R * ox, c[1] + R * oy]);
      s += ellipse(p, R * w * k, u(1.9) * k, DARK.deep, 0.45 * a);
      s += ellipse(p, R * w * 0.85 * k, u(1.4) * k, MIASMA, 0.8 * a);
      s += ellipse([p[0], p[1] - u(0.9) * k], R * w * 0.55 * k, u(0.5), CUE.disease, 0.7 * a);
    }
    return s;
  };

  /**
   * The gorge: Rising Bile's level. A bile band up the left flank, from the
   * pool at 0 s to the throat at 20 s (`k` 0..1 is the seconds held over
   * the hex's 20), lit along its top with the rot's green, two bubbles in
   * it. The one worn mark on a Dark body that grows with time instead of
   * fading. @param {Pt} b @param {number} k @param {number} [a]
   */
  const gorge = (b, k, a = 1) => {
    const x = b[0] - R * 0.74;
    const y0 = b[1] + R * 0.55;
    const h = R * 1.25 * Math.max(0.08, k);
    const w = u(3.2);
    let s =
      `<rect x="${f(x - w / 2 - u(0.9))}" y="${f(y0 - h - u(0.9))}" width="${f(w + u(1.8))}" height="${f(h + u(0.9))}" rx="${f(u(1.2))}" fill="${DARK.green}" fill-opacity="${f(0.9 * a)}"/>` +
      `<rect x="${f(x - w / 2)}" y="${f(y0 - h)}" width="${f(w)}" height="${f(h)}" rx="${f(u(0.8))}" fill="${BILE}" fill-opacity="${f(0.95 * a)}"/>` +
      stroke(
        [
          [x - w / 2, y0 - h],
          [x + w / 2, y0 - h],
        ],
        DARK.green,
        u(0.9),
        0.9 * a,
      );
    if (k > 0.35) s += disc(x, y0 - h * 0.4, u(0.6), DARK.green, 0.7 * a);
    if (k > 0.7) s += disc(x + u(0.4), y0 - h * 0.75, u(0.5), DARK.green, 0.7 * a);
    return s;
  };

  /**
   * The pox: Contagion's mark, three deep pocks on each shoulder with an
   * olive core and a lit upper edge, the carrier's skin. `k` 0..1 grows
   * them in. @param {Pt} b @param {number} [k] @param {number} [a]
   */
  const pox = (b, k = 1, a = 1) => {
    let s = "";
    for (const side of [-1, 1]) {
      const sx = b[0] + side * R * 0.6,
        sy = b[1] - R * 0.5;
      for (let i = 0; i < 3; i++) {
        const p = [sx + side * (i - 1) * u(2.1), sy + Math.abs(i - 1) * u(1.6)];
        const r = u(1.5) * k;
        s += disc(p[0], p[1], r * 1.4, DARK.deep, 0.75 * a);
        s += disc(p[0], p[1], r, CUE.disease, 0.95 * a);
        s += disc(p[0] - r * 0.3, p[1] - r * 0.4, r * 0.4, PALE, 0.6 * a);
      }
    }
    return s;
  };

  /**
   * The taint: Tainted Flesh's mark, an olive crescent inside the lower
   * rim of the body from eight o'clock to four, deep-edged, the disease
   * held in the skin and going no further. `k` 0..1 grows it from the
   * middle out. @param {Pt} b @param {number} [k] @param {number} [a]
   */
  const taint = (b, k = 1, a = 1) => {
    const r = R * 0.8;
    const span = (TAU / 360) * 70 * k;
    const mid = TAU / 4; // straight down
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 10; i++) {
      const ang = mid - span + (2 * span * i) / 10;
      pts.push([b[0] + Math.cos(ang) * r, b[1] + Math.sin(ang) * r]);
    }
    return (
      stroke(pts, DARK.deep, u(3.4), 0.7 * a) +
      stroke(pts, BILE, u(2.2), 0.95 * a) +
      stroke(
        pts.map(
          (p) => /** @type {Pt} */ ([b[0] + (p[0] - b[0]) * 0.88, b[1] + (p[1] - b[1]) * 0.88]),
        ),
        CUE.disease,
        u(0.7),
        0.8 * a,
      )
    );
  };

  /**
   * The cuff: Withering Aura's mark, a grey smoke ring round the weapon
   * wrist, deep-edged, three flakes of the weak cue's grey falling off it.
   * `k` 0..1 grows it; `flake` 0..1 lets the flakes fall at a hit.
   * @param {Pt} b @param {number} [k] @param {number} [flake] @param {number} [a]
   */
  const cuff = (b, k = 1, flake = 0.3, a = 1) => {
    const w = wrist(b);
    let s =
      ring(w, u(3.2) * k, u(2.2) * k, DARK.deep, u(2.6), 0.7 * a) +
      ring(w, u(3.2) * k, u(2.2) * k, CUE.weak, u(1.4), 0.95 * a) +
      ring(w, u(3.2) * k, u(2.2) * k, DARK.smoke, u(0.5), 0.8 * a);
    for (let i = 0; i < 3; i++) {
      const p = [w[0] + (i - 1) * u(1.6), w[1] + u(3) + flake * u(4 + i * 1.5)];
      s += disc(p[0], p[1], u(0.6), CUE.weakFlake, 0.85 * a * (1 - flake * 0.4));
    }
    return s;
  };

  /**
   * The discord: two half rings round the chest that do not meet, the
   * hex's violet on the left and the condition's cue colour `col` on the
   * right, each slid a step out of phase, and a white split between them:
   * the body's own afflictions clashing. `k` 0..1 widens the split and
   * fires the burst. @param {Pt} b @param {string} col @param {number} k @param {Rnd} rnd @param {number} [a]
   */
  const discord = (b, col, k, rnd, a = 1) => {
    const c = chest(b);
    const r = u(8.5);
    const half = (
      /** @type {number} */ a0,
      /** @type {string} */ colour,
      /** @type {number} */ oy,
    ) => {
      const pts = /** @type {Pt[]} */ ([]);
      for (let i = 0; i <= 8; i++) {
        const ang = a0 + (TAU / 2) * (i / 8);
        pts.push([c[0] + Math.cos(ang) * r, c[1] + oy + Math.sin(ang) * r * 0.8]);
      }
      return stroke(pts, DARK.deep, u(2.6), 0.7 * a) + stroke(pts, colour, u(1.4), 0.95 * a);
    };
    let s = half(TAU / 4, VIOLET, -u(1.6) * k) + half(-TAU / 4, col, u(1.6) * k);
    s += stroke(
      [
        [c[0], c[1] - r * 0.9],
        [c[0], c[1] + r * 0.9],
      ],
      CUE.crack,
      u(1 + k),
      0.85 * a,
    );
    if (k > 0.5) s += burst(c, u(4) * (k - 0.5) * 2, rnd, 0.8 * a);
    return s;
  };

  /**
   * The vile palm: Vile Touch's flash, the dark palm at the chest with a
   * bile bruise ring round it. No thread leaves it: the touch that takes
   * nothing back. @param {Pt} b @param {number} [k]
   */
  const vilePalm = (b, k = 1) =>
    ring(chest(b), u(7.5) * k, u(6.5) * k, DARK.deep, u(2), 0.6) +
    ring(chest(b), u(7.5) * k, u(6.5) * k, BILE, u(1.1), 0.9) +
    darkPalm(b, k);

  /**
   * The taste: Taste of Pain's thread, Blood's life thread from a foe's
   * belly to the caster's hand with no droplet at its start: nothing is
   * taken from the foe, the pain alone feeds. `k` 0..1 is how far it has got.
   * @param {Pt} foe @param {Pt} caster @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const taste = (foe, caster, rnd, k = 1, a = 1) => {
    const from = /** @type {Pt} */ ([foe[0], foe[1] + R * 0.25]);
    const to = D.hand(caster, foe);
    let s = K.lifeThread(from, to, rnd, { k, a: 0.8 * a });
    s +=
      disc(from[0], from[1], u(2.2), DARK.deep, 0.7 * a) +
      disc(from[0], from[1], u(1.2), DARK.maroonLit, 0.9 * a);
    return s;
  };

  /**
   * A cue landing: the condition's clot at the chest in its colour, then
   * the cue itself. The rot board's clot, placed. @param {Pt} b @param {string} col @param {number} k
   */
  const landing = (b, col, k = 1, a = 1) => K.clot(chest(b), col, k, a);

  /** A health pip float of `n` pips in the degeneration's maroon, over the body. @param {Pt} b @param {number} n */
  const pips = (b, n, a = 1) => {
    let s = "";
    for (let i = 0; i < n; i++) {
      s += droplet(
        [b[0] - u(3) * (n - 1) + u(6) * i, b[1] - R - u(16)],
        u(1.6),
        [0, 1],
        0,
        0.9 * a,
      );
    }
    return s;
  };

  return {
    ...K,
    MIASMA,
    VIOLET,
    chest,
    wrist,
    rimeStar,
    echo,
    coldMotes,
    splash,
    miasma,
    gorge,
    pox,
    taint,
    cuff,
    discord,
    vilePalm,
    taste,
    landing,
    pips,
    poly,
  };
};
