import { describe, expect, it, vi } from "vitest";
import { OpenRouterProvider, ProviderError } from "../../lib/ai/openrouter";

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

describe("OpenRouter provider", () => {
  it("discovers models from the fixed endpoint with caller supplied auth", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({
        data: [{ id: "vendor/model", name: "Model", context_length: 8192 }],
      }),
    );
    const provider = new OpenRouterProvider("secret", fetchMock);

    await expect(
      provider.listModels(new AbortController().signal),
    ).resolves.toEqual([
      { id: "vendor/model", label: "Model", contextWindow: 8192 },
    ]);
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("https://openrouter.ai/api/v1/models");
    expect(new Headers(init?.headers).get("Authorization")).toBe(
      "Bearer secret",
    );
  });

  it("tests connection by requesting the model catalog", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse({ data: [] }));
    await expect(
      new OpenRouterProvider("key", fetchMock).testConnection(),
    ).resolves.toEqual({ ok: true });
  });

  it("normalizes malformed model catalog payloads without throwing raw errors", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse(null));
    await expect(
      new OpenRouterProvider("key", fetchMock).listModels(
        new AbortController().signal,
      ),
    ).rejects.toMatchObject({ code: "invalid_response" });
  });

  it("sends multi-turn conversation and yields decoded SSE deltas", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        'data: {"choices":[{"delta":{"content":"Hello"}}]}\n\ndata: {"choices":[{"delta":{"content":" world"}}]}\n\ndata: [DONE]\n\n',
        {
          headers: { "content-type": "text/event-stream" },
        },
      ),
    );
    const provider = new OpenRouterProvider("key", fetchMock, "vendor/model");
    const controller = new AbortController();
    const deltas: string[] = [];
    for await (const event of provider.streamConversation(
      {
        requestId: "r1",
        messages: [
          { role: "system", content: "Answer in Sinhala." },
          { role: "user", content: "first" },
          { role: "assistant", content: "answer" },
          { role: "user", content: "again" },
        ],
      },
      controller.signal,
    ))
      if (event.type === "delta") deltas.push(event.text);

    expect(deltas).toEqual(["Hello", " world"]);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(init.body as string)).toMatchObject({
      model: "vendor/model",
      stream: true,
      messages: [
        { role: "system", content: "Answer in Sinhala." },
        { role: "user", content: "first" },
        { role: "assistant", content: "answer" },
        { role: "user", content: "again" },
      ],
    });
  });

  it("aborts an in-flight stream when its signal is cancelled", async () => {
    let requestSignal: AbortSignal | undefined;
    const fetchMock = vi.fn<typeof fetch>((_input, init) => {
      requestSignal = init?.signal ?? undefined;
      return new Promise<Response>((_resolve, reject) => {
        requestSignal?.addEventListener(
          "abort",
          () => reject(new DOMException("Aborted", "AbortError")),
          { once: true },
        );
      });
    });
    const provider = new OpenRouterProvider("key", fetchMock, "model");
    const controller = new AbortController();
    const iterator = provider
      .streamConversation(
        { requestId: "r2", messages: [{ role: "user", content: "question" }] },
        controller.signal,
      )
      [Symbol.asyncIterator]();
    const pending = iterator.next();
    await Promise.resolve();
    controller.abort();
    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
    expect(requestSignal?.aborted).toBe(true);
  });

  it("normalizes errors without exposing provider response bodies or keys", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        jsonResponse({ error: { message: "secret leaked" } }, 401),
      );
    const provider = new OpenRouterProvider("private-key", fetchMock);
    let error: unknown;
    try {
      await provider.listModels(new AbortController().signal);
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(ProviderError);
    expect(error).toMatchObject({
      code: "unauthorized",
      message: "The provider rejected the API key.",
    });
    expect(String(error)).not.toContain("private-key");
    expect(String(error)).not.toContain("secret leaked");
  });

  it("explains insufficient credits and unsupported models without leaking provider text", async () => {
    for (const [status, code, action] of [
      [
        402,
        "insufficient_credits",
        "Check your OpenRouter credits and key spending limit.",
      ],
      [
        404,
        "unsupported_model",
        "Choose a model available to your OpenRouter account.",
      ],
    ] as const) {
      const fetchMock = vi
        .fn<typeof fetch>()
        .mockResolvedValue(
          jsonResponse(
            { error: { message: "private upstream detail" } },
            status,
          ),
        );
      const provider = new OpenRouterProvider("key", fetchMock, "model");
      const iterator = provider.streamConversation(
        { requestId: "r", messages: [{ role: "user", content: "hello" }] },
        new AbortController().signal,
      );
      await expect(async () => {
        for await (const _event of iterator) {
          /* consume */
        }
      }).rejects.toMatchObject({ code, action });
    }
  });

  it("normalizes an error delivered after the SSE response has started", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response(
          'data: {"choices":[{"delta":{"content":"partial"}}]}\n\ndata: {"error":{"code":402,"message":"private billing detail"}}\n\n',
          { headers: { "content-type": "text/event-stream" } },
        ),
      );
    const provider = new OpenRouterProvider("key", fetchMock, "model");
    const events: string[] = [];
    await expect(async () => {
      for await (const event of provider.streamConversation(
        { requestId: "r", messages: [{ role: "user", content: "hello" }] },
        new AbortController().signal,
      ))
        if (event.type === "delta") events.push(event.text);
    }).rejects.toMatchObject({ code: "insufficient_credits" });
    expect(events).toEqual(["partial"]);
  });

  it("rejects a truncated stream instead of reporting successful completion", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response(
          'data: {"choices":[{"delta":{"content":"partial"}}]}\n\n',
          { headers: { "content-type": "text/event-stream" } },
        ),
      );
    const provider = new OpenRouterProvider("key", fetchMock, "model");
    await expect(async () => {
      for await (const _event of provider.streamConversation(
        { requestId: "r", messages: [{ role: "user", content: "hello" }] },
        new AbortController().signal,
      )) {
        /* consume */
      }
    }).rejects.toMatchObject({ code: "interrupted_stream" });
  });

  it("rejects empty messages before making a request", async () => {
    const fetchMock = vi.fn<typeof fetch>();
    const provider = new OpenRouterProvider("key", fetchMock, "model");
    await expect(async () => {
      for await (const _event of provider.streamConversation(
        { requestId: "r", messages: [] },
        new AbortController().signal,
      )) {
        /* consume */
      }
    }).rejects.toMatchObject({ code: "invalid_request" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
