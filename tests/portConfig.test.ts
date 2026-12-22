// =============================================================================
// HYDRA-UMC-GATEWAY-INDUSTRIAL - tests/portConfig.test.ts
// Copyright (C) 2026 JuanenRac (Electro Hobby 3D) <electrohobby3d@gmail.com>
// GPL-3.0-or-later - see LICENSE
// =============================================================================

import { describe, expect, it } from "vitest";
import { resolveServicePort } from "../src/portConfig.js";

describe("resolveServicePort", () => {
  it("prefers the variable of the service over the shared PORT, without a warning", () => {
    const r = resolveServicePort({ HYDRA_UMC_GATEWAY_PORT: "8100", PORT: "3000" }, "HYDRA_UMC_GATEWAY_PORT", 1);
    expect(r).toEqual({ port: 8100, source: "specific" });
  });

  it("still honours the shared PORT, but warns", () => {
    const r = resolveServicePort({ PORT: "3000" }, "HYDRA_UMC_GATEWAY_PORT", 1);
    expect(r.port).toBe(3000);
    expect(r.source).toBe("PORT");
    expect(r.warning).toContain("HYDRA_UMC_GATEWAY_PORT");
  });

  it("falls back to the default when nothing valid is set", () => {
    expect(resolveServicePort({}, "HYDRA_UMC_GATEWAY_PORT", 8000)).toEqual({ port: 8000, source: "default" });
    expect(resolveServicePort({ HYDRA_UMC_GATEWAY_PORT: "abc", PORT: "70000" }, "HYDRA_UMC_GATEWAY_PORT", 8000).port).toBe(8000);
    expect(resolveServicePort({ HYDRA_UMC_GATEWAY_PORT: "", PORT: "0" }, "HYDRA_UMC_GATEWAY_PORT", 8000).source).toBe("default");
  });

  it("ignores an invalid specific value in favour of a valid shared one", () => {
    expect(resolveServicePort({ HYDRA_UMC_GATEWAY_PORT: "x", PORT: "4000" }, "HYDRA_UMC_GATEWAY_PORT", 8000).port).toBe(4000);
  });

  it("takes the exact limits of a port: 1 and 65535 are valid, 0 and 65536 are not", () => {
    expect(resolveServicePort({ HYDRA_UMC_GATEWAY_PORT: "1" }, "HYDRA_UMC_GATEWAY_PORT", 8000)).toEqual({ port: 1, source: "specific" });
    expect(resolveServicePort({ HYDRA_UMC_GATEWAY_PORT: "65535" }, "HYDRA_UMC_GATEWAY_PORT", 8000)).toEqual({ port: 65535, source: "specific" });
    expect(resolveServicePort({ HYDRA_UMC_GATEWAY_PORT: "0" }, "HYDRA_UMC_GATEWAY_PORT", 8000).source).toBe("default");
    expect(resolveServicePort({ HYDRA_UMC_GATEWAY_PORT: "65536" }, "HYDRA_UMC_GATEWAY_PORT", 8000).source).toBe("default");
  });

  it("accepts only plain decimal digits: hexadecimal, exponent, sign, fraction, separators and other scripts fall back", () => {
    for (const raw of ["0x50", "0b101", "0o120", "1e3", "8e1", "+80", "-80", "80.0", "80.", ".5", "1_0", "8 0", "٨٠", "８０", "NaN", "Infinity"]) {
      expect(resolveServicePort({ HYDRA_UMC_GATEWAY_PORT: raw }, "HYDRA_UMC_GATEWAY_PORT", 8000), raw).toEqual({ port: 8000, source: "default" });
    }
  });

  it("ignores surrounding spaces and a final line break, and keeps leading zeros as the same number", () => {
    expect(resolveServicePort({ HYDRA_UMC_GATEWAY_PORT: " 8100 " }, "HYDRA_UMC_GATEWAY_PORT", 1).port).toBe(8100);
    expect(resolveServicePort({ HYDRA_UMC_GATEWAY_PORT: "8100\n" }, "HYDRA_UMC_GATEWAY_PORT", 1).port).toBe(8100);
    expect(resolveServicePort({ HYDRA_UMC_GATEWAY_PORT: "08100" }, "HYDRA_UMC_GATEWAY_PORT", 1).port).toBe(8100);
  });

  it("a number too long for a port is refused, a blank value counts as not set and the warning names the shared port", () => {
    expect(resolveServicePort({ HYDRA_UMC_GATEWAY_PORT: "99999999999999999999" }, "HYDRA_UMC_GATEWAY_PORT", 8000).source).toBe("default");
    expect(resolveServicePort({ HYDRA_UMC_GATEWAY_PORT: "   ", PORT: "4000" }, "HYDRA_UMC_GATEWAY_PORT", 8000).source).toBe("PORT");
    expect(resolveServicePort({ PORT: "0x50" }, "HYDRA_UMC_GATEWAY_PORT", 8000).warning).toBeUndefined();
  });
});
