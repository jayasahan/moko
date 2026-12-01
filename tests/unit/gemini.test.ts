import { describe, expect, it, vi } from "vitest";
import { GeminiProvider } from "../../lib/ai/gemini";

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

describe("Gemini provider", () => {
  it("discovers conversational models and sends the API key only to Google's fixed host", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({
        models: [
          {
            name: "models/gemini-4-hydrogen",
            displayName: "Hydrogen",
            supportedGenerationMethods: ["interactions"],
          },
          {
            name: "models/imagen-4",
            supportedGenerationMethods: ["generateImages"],
          },
        ],
      }),
    );
    const provider = new GeminiProvider("secret", fetchMock);
    await expect(
      provider.listModels(new AbortController().signal),
    ).resolves.toEqual([{ id: "gemini-4-hydrogen", label: "Hydrogen" }]);
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("https://generativelanguage.googleapis.com/v1beta/models");
    expect(new Headers(init?.headers).get("x-goog-api-key")).toBe("secret");
  });

  it("sends a multi-turn interaction and decodes SSE text deltas", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response(
          'data: {"event_type":"step.delta","delta":{"type":"text","text":"Hi"}}\n\ndata: {"event_type":"interaction.completed","interaction":{"status":"completed"}}\n\n',
          { headers: { "content-type": "text/event-stream" } },
        ),
      );
    const provider = new GeminiProvider("key", fetchMock, "gemini-4-hydrogen");
    const events = [];
    for await (const event of provider.streamConversation(
      {
        requestId: "r1",
        messages: [
          { role: "system", content: "Be concise" },
          { role: "user", content: "first" },
          { role: "assistant", content: "answer" },
          { role: "user", content: "again" },
        ],
      },
      new AbortController().signal,
    ))
      events.push(event);
    expect(events).toEqual([
      { type: "start", requestId: "r1" },
      { type: "delta", text: "Hi" },
      { type: "complete" },
    ]);
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/interactions?alt=sse",
    );
    expect(new Headers(init?.headers).get("Api-Revision")).toBe("2026-05-20");
    const payload: unknown = JSON.parse(init?.body as string);
    expect(payload).toMatchObject({
      stream: true,
      model: "gemini-4-hydrogen",
      system_instruction: "Be concise",
      store: false,
    });
    expect(payload).toHaveProperty("input", [
      { type: "user_input", content: [{ type: "text", text: "first" }] },
      { type: "model_output", content: [{ type: "text", text: "answer" }] },
      { type: "user_input", content: [{ type: "text", text: "again" }] },
    ]);
    expect(new Headers(init?.headers).get("x-goog-api-key")).toBe("key");
  });

  it("rejects an incomplete terminal status", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response(
          'data: {"event_type":"interaction.completed","interaction":{"status":"incomplete"}}\n\n',
          { headers: { "content-type": "text/event-stream" } },
        ),
      );
    const provider = new GeminiProvider("key", fetchMock, "gemini-4-hydrogen");
    await expect(async () => {
      for await (const _event of provider.streamConversation(
        { requestId: "r", messages: [{ role: "user", content: "hello" }] },
        new AbortController().signal,
      )) {
        /* consume */
      }
    }).rejects.toMatchObject({ code: "incomplete_response" });
  });

  it("cancels an active stream when its signal is aborted", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockImplementation((_input, init) => {
        const signal = init?.signal;
        const body = new ReadableStream<Uint8Array>({
          start(controller) {
            signal?.addEventListener("abort", () => {
              controller.error(new DOMException("Aborted", "AbortError"));
            });
          },
        });
        return Promise.resolve(new Response(body));
      });
    const provider = new GeminiProvider("key", fetchMock, "gemini-4-hydrogen");
    const controller = new AbortController();
    const iterator = provider
      .streamConversation(
        { requestId: "r", messages: [{ role: "user", content: "hello" }] },
        controller.signal,
      )
      [Symbol.asyncIterator]();
    await expect(iterator.next()).resolves.toMatchObject({
      value: { type: "start", requestId: "r" },
    });
    const pending = iterator.next();
    controller.abort();
    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  });

  it("normalizes quota and safety failures", async () => {
    const quota = new GeminiProvider(
      "key",
      vi
        .fn<typeof fetch>()
        .mockResolvedValue(new Response(null, { status: 429 })),
    );
    await expect(
      quota.listModels(new AbortController().signal),
    ).rejects.toMatchObject({ code: "rate_limited" });

    const safety = new GeminiProvider(
      "key",
      vi
        .fn<typeof fetch>()
        .mockResolvedValue(
          new Response(
            'data: {"event_type":"error","error":{"code":"SAFETY_BLOCKED"}}\n\n',
            { headers: { "content-type": "text/event-stream" } },
          ),
        ),
      "gemini-4-hydrogen",
    );
    await expect(async () => {
      for await (const _event of safety.streamConversation(
        { requestId: "r", messages: [{ role: "user", content: "hello" }] },
        new AbortController().signal,
      )) {
        /* consume */
      }
    }).rejects.toMatchObject({ code: "safety_blocked" });
  });
});
