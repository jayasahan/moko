import { describe, expect, it } from "vitest";
import { parseRuntimeRequest } from "../../lib/contracts/runtime";

describe("runtime request boundary", () => {
  it("accepts a bounded known request", () => {
    const request = parseRuntimeRequest({
      kind: "chat/mock.start",
      requestId: crypto.randomUUID(),
      prompt: "Explain this",
      language: "en",
    });
    expect(request?.kind).toBe("chat/mock.start");
  });

  it.each([
    {
      kind: "admin/fetch",
      requestId: crypto.randomUUID(),
      url: "https://attacker.test",
    },
    {
      kind: "chat/mock.start",
      requestId: "not-a-uuid",
      prompt: "hello",
      language: "en",
    },
    {
      kind: "chat/mock.start",
      requestId: crypto.randomUUID(),
      prompt: "x".repeat(8_001),
      language: "en",
    },
    { kind: "panel/open", requestId: crypto.randomUUID(), arbitraryTabId: 7 },
  ])("rejects malformed or privileged-looking payload %#", (payload) => {
    expect(parseRuntimeRequest(payload)).toBeNull();
  });
});
