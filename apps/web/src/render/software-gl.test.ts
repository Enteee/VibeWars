import { describe, expect, it } from "vitest";

import { fullLightingAsked, softwareRenderer } from "./software-gl.js";

describe("softwareRenderer (#4432)", () => {
  it("names a software rasterizer", () => {
    expect(
      softwareRenderer(
        "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)",
      ),
    ).toBe(true);
    expect(softwareRenderer("llvmpipe (LLVM 15.0.7, 256 bits)")).toBe(true);
    expect(softwareRenderer("Microsoft Basic Render Driver (Software)")).toBe(true);
  });

  it("does not name a GPU", () => {
    expect(
      softwareRenderer("ANGLE (NVIDIA, NVIDIA GeForce RTX 3070 Direct3D11 vs_5_0 ps_5_0, D3D11)"),
    ).toBe(false);
    expect(softwareRenderer("Apple M2")).toBe(false);
    expect(softwareRenderer("Mesa Intel(R) UHD Graphics 620 (KBL GT2)")).toBe(false);
    expect(softwareRenderer("")).toBe(false);
  });
});

describe("fullLightingAsked (#4432)", () => {
  it("is ?lighting=full alone", () => {
    expect(fullLightingAsked("?lighting=full")).toBe(true);
    expect(fullLightingAsked("?frametiming&lighting=full")).toBe(true);
    expect(fullLightingAsked("?lighting")).toBe(false);
    expect(fullLightingAsked("?lighting=flat")).toBe(false);
    expect(fullLightingAsked("")).toBe(false);
  });
});
