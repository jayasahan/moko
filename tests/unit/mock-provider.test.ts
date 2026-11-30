import { describe, expect, it, vi } from "vitest";
import { MockProvider } from "../../lib/ai/mock-provider";

describe("mock provider", () => {
  it("streams Sinhala without a network request", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const provider = new MockProvider();
    const controller = new AbortController();
    let output = "";
    for await (const event of provider.stream(
      { requestId: crypto.randomUUID(), prompt: "test", language: "si" },
      controller.signal,
    )) {
      if (event.type === "delta") output += event.text;
    }
    expect(output).toContain("පැහැදිලි");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("honors cancellation", async () => {
    const provider = new MockProvider();
    const controller = new AbortController();
    const iterator = provider
      .stream(
        { requestId: crypto.randomUUID(), prompt: "test", language: "en" },
        controller.signal,
      )
      [Symbol.asyncIterator]();
    await iterator.next();
    controller.abort();
    await expect(iterator.next()).rejects.toMatchObject({ name: "AbortError" });
  });
});
