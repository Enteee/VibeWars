/**
 * The canvas's text font (#4862): names, chat lines and floating numbers
 * are read in combat, so they are `--font-read`'s Alegreya Sans, with the
 * same system fallbacks. A canvas cannot read a CSS variable.
 */
export const CANVAS_FONT =
  '"Alegreya Sans", system-ui, "Noto Sans", "Noto Sans Arabic", "Noto Sans Hebrew", ' +
  '"Noto Sans Thai", "Noto Sans CJK SC", "Noto Sans CJK KR", sans-serif';

/**
 * Resolves once the canvas's faces are loaded: Phaser draws a label once,
 * so one drawn before them keeps the fallback for good. A face that fails
 * to load leaves the fallback, which is fine.
 */
export async function loadCanvasFont(): Promise<void> {
  await Promise.all([
    document.fonts.load(`11px ${CANVAS_FONT}`),
    document.fonts.load(`bold 11px ${CANVAS_FONT}`),
  ]).catch(() => undefined);
}
