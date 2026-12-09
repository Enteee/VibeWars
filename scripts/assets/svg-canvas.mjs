// A CanvasRenderingContext2D stand-in that writes SVG, for the subset the
// character renderer (`render/character/vector-render.ts`) draws with: paths
// of lines and curves, fills, strokes, rect clips, save/restore, alpha, and
// linear or radial gradients. Scripts render a figure through the game's
// own draw code in Node, then rasterise the SVG with inkscape. Composite
// operations other than source-over are not drawn (`destination-out` is
// only used erasing or layering, which no sheet does).

/** @typedef {{ offset: number, colour: string }} Stop */

/**
 * `#rrggbbaa` or `#rrggbb` as an SVG colour and opacity pair.
 * @param {string} colour
 * @returns {{ colour: string, opacity: number }}
 */
function split(colour) {
  if (/^#[0-9a-f]{8}$/i.test(colour)) {
    return { colour: colour.slice(0, 7), opacity: parseInt(colour.slice(7), 16) / 255 };
  }
  return { colour, opacity: 1 };
}

const fmt = (/** @type {number} */ v) => String(Math.round(v * 1000) / 1000);

class Gradient {
  /** @param {string} id @param {string} open */
  constructor(id, open) {
    this.id = id;
    this.open = open;
    /** @type {Stop[]} */
    this.stops = [];
  }
  /** @param {number} offset @param {string} colour */
  addColorStop(offset, colour) {
    this.stops.push({ offset, colour });
  }
  toString() {
    const stops = this.stops
      .map((s) => {
        const c = split(s.colour);
        return `<stop offset="${fmt(s.offset)}" stop-color="${c.colour}" stop-opacity="${fmt(c.opacity)}"/>`;
      })
      .join("");
    return `${this.open}${stops}</${this.open.startsWith("<linear") ? "linearGradient" : "radialGradient"}>`;
  }
}

export class SvgCanvas {
  /** @param {number} width @param {number} height */
  constructor(width, height) {
    this.width = width;
    this.height = height;
    /** @type {string[]} */
    this.defs = [];
    /** @type {string[]} */
    this.body = [];
    /** @type {string} */
    this.d = "";
    this.n = 0;
    /** @type {string | Gradient} */
    this.fillStyle = "#000000";
    /** @type {string | Gradient} */
    this.strokeStyle = "#000000";
    /** @type {number} */
    this.lineWidth = 1;
    /** @type {string} */
    this.lineJoin = "miter";
    /** @type {number} */
    this.globalAlpha = 1;
    /** @type {string} */
    this.globalCompositeOperation = "source-over";
    /** @type {string | undefined} */
    this.clipId = undefined;
    /** @type {Array<Partial<SvgCanvas>>} */
    this.stack = [];
  }
  beginPath() {
    this.d = "";
  }
  /** @param {number} x @param {number} y */
  moveTo(x, y) {
    this.d += `M${fmt(x)} ${fmt(y)}`;
  }
  /** @param {number} x @param {number} y */
  lineTo(x, y) {
    this.d += `L${fmt(x)} ${fmt(y)}`;
  }
  /** @param {number} x1 @param {number} y1 @param {number} x2 @param {number} y2 @param {number} x @param {number} y */
  bezierCurveTo(x1, y1, x2, y2, x, y) {
    this.d += `C${fmt(x1)} ${fmt(y1)} ${fmt(x2)} ${fmt(y2)} ${fmt(x)} ${fmt(y)}`;
  }
  /** @param {number} x1 @param {number} y1 @param {number} x @param {number} y */
  quadraticCurveTo(x1, y1, x, y) {
    this.d += `Q${fmt(x1)} ${fmt(y1)} ${fmt(x)} ${fmt(y)}`;
  }
  closePath() {
    this.d += "Z";
  }
  /** @param {number} x @param {number} y @param {number} w @param {number} h */
  rect(x, y, w, h) {
    this.d += `M${fmt(x)} ${fmt(y)}h${fmt(w)}v${fmt(h)}h${fmt(-w)}Z`;
  }
  clearRect() {
    // Nothing to clear: a sheet draws each figure once onto a fresh canvas.
  }
  translate() {
    throw new Error("svg-canvas: translate is not drawn");
  }
  scale() {
    throw new Error("svg-canvas: scale is not drawn");
  }
  save() {
    this.stack.push({
      fillStyle: this.fillStyle,
      strokeStyle: this.strokeStyle,
      lineWidth: this.lineWidth,
      lineJoin: this.lineJoin,
      globalAlpha: this.globalAlpha,
      globalCompositeOperation: this.globalCompositeOperation,
      clipId: this.clipId,
    });
  }
  restore() {
    const s = this.stack.pop();
    if (s !== undefined) Object.assign(this, s);
  }
  clip() {
    const id = `clip${String(this.n++)}`;
    this.defs.push(`<clipPath id="${id}"><path d="${this.d}"/></clipPath>`);
    this.clipId = id;
  }
  /** @param {number} x0 @param {number} y0 @param {number} x1 @param {number} y1 */
  createLinearGradient(x0, y0, x1, y1) {
    const id = `g${String(this.n++)}`;
    return new Gradient(
      id,
      `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${fmt(x0)}" y1="${fmt(y0)}" x2="${fmt(x1)}" y2="${fmt(y1)}">`,
    );
  }
  /** @param {number} x0 @param {number} y0 @param {number} r0 @param {number} x1 @param {number} y1 @param {number} r1 */
  createRadialGradient(x0, y0, r0, x1, y1, r1) {
    const id = `g${String(this.n++)}`;
    return new Gradient(
      id,
      `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${fmt(x1)}" cy="${fmt(y1)}" r="${fmt(r1)}" fx="${fmt(x0)}" fy="${fmt(y0)}" fr="${fmt(r0)}">`,
    );
  }
  /** @param {string | Gradient} style @param {"fill" | "stroke"} attr */
  paint(style, attr) {
    if (style instanceof Gradient) {
      this.defs.push(style.toString());
      return `${attr}="url(#${style.id})" ${attr}-opacity="${fmt(this.globalAlpha)}"`;
    }
    const c = split(style);
    return `${attr}="${c.colour}" ${attr}-opacity="${fmt(c.opacity * this.globalAlpha)}"`;
  }
  clipAttr() {
    return this.clipId === undefined ? "" : ` clip-path="url(#${this.clipId})"`;
  }
  fill() {
    if (this.globalCompositeOperation !== "source-over" || this.d === "") return;
    this.body.push(`<path d="${this.d}" ${this.paint(this.fillStyle, "fill")}${this.clipAttr()}/>`);
  }
  stroke() {
    if (this.globalCompositeOperation !== "source-over" || this.d === "") return;
    this.body.push(
      `<path d="${this.d}" fill="none" ${this.paint(this.strokeStyle, "stroke")} stroke-width="${fmt(this.lineWidth)}" stroke-linejoin="${this.lineJoin}" stroke-linecap="round"${this.clipAttr()}/>`,
    );
  }
  /** @param {string} markup raw SVG placed before the drawing: a background, a grid. */
  under(markup) {
    this.body.unshift(markup);
  }
  toString() {
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" width="${String(this.width)}" height="${String(this.height)}" viewBox="0 0 ${String(this.width)} ${String(this.height)}" shape-rendering="geometricPrecision">` +
      `<defs>${this.defs.join("")}</defs>${this.body.join("")}</svg>`
    );
  }
}
