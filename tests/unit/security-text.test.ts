import { describe, expect, it } from "vitest";
import { normalizeUntrustedText } from "../../lib/security/text";

describe("untrusted text normalization", () => {
  it("removes unsafe controls, preserves Unicode, and bounds length", () => {
    expect(normalizeUntrustedText("සිංහල\u0000தமிழ்", 10)).toBe(
      "සිංහලதமிழ்".slice(0, 10),
    );
  });

  it("does not interpret malicious HTML", () => {
    const attack = "<img src=x onerror=alert(1)>";
    expect(normalizeUntrustedText(attack)).toBe(attack);
  });
});
