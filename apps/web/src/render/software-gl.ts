/**
 * Whether a WebGL context is drawn by a software rasterizer (#4432):
 * SwiftShader, llvmpipe, or anything that names itself software. Its
 * cost is paid on the CPU at the frame's read back, where a pass's own
 * timing never sees it, so the arena asks once at boot instead.
 */
export function softwareRenderer(renderer: string): boolean {
  return /swiftshader|llvmpipe|software/i.test(renderer);
}

/** The name of what draws `gl`, unmasked where the browser allows it. */
export function rendererName(gl: WebGLRenderingContext): string {
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const name: unknown = gl.getParameter(info === null ? gl.RENDERER : info.UNMASKED_RENDERER_WEBGL);
  return typeof name === "string" ? name : "";
}

/**
 * Whether the page asked for full lighting whatever draws it:
 * `?lighting=full`, which the render bench and one e2e pass so CI's
 * SwiftShader still drives the light maps (#4432).
 */
export function fullLightingAsked(search: string): boolean {
  return new URLSearchParams(search).get("lighting") === "full";
}
