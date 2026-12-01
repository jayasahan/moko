import type {
  AiProvider,
  AiRequest,
  AiStreamEvent,
  ModelDescriptor,
} from "./types";

const API = "https://generativelanguage.googleapis.com/v1beta";
export type GeminiMessage = Readonly<{
  role: "system" | "user" | "assistant";
  content: string;
}>;
export type GeminiConversationRequest = Readonly<{
  requestId: string;
  messages: readonly GeminiMessage[];
  model?: string;
}>;
export type GeminiErrorCode =
  | "unauthorized"
  | "unsupported_model"
  | "rate_limited"
  | "unavailable"
  | "timed_out"
  | "interrupted_stream"
  | "incomplete_response"
  | "safety_blocked"
  | "empty_response"
  | "request_failed"
  | "network_error"
  | "invalid_response"
  | "invalid_request";
const messages: Record<GeminiErrorCode, string> = {
  unauthorized: "Google rejected the API key.",
  unsupported_model: "This Gemini model is unavailable.",
  rate_limited: "Google is receiving too many requests. Try again later.",
  unavailable: "Google is temporarily unavailable.",
  timed_out:
    "Gemini did not respond in time. Check your connection and try again.",
  interrupted_stream: "Gemini ended the response before completing it.",
  incomplete_response: "Gemini returned an incomplete response.",
  safety_blocked: "Gemini blocked this response under its safety policies.",
  empty_response: "Gemini returned no text in its response.",
  request_failed: "Gemini could not complete the request.",
  network_error: "Could not connect to Google. Check your connection.",
  invalid_response: "Gemini returned an invalid response.",
  invalid_request: "The request is missing a valid model or conversation.",
};
export class GeminiProviderError extends Error {
  readonly status: number | undefined;
  constructor(
    readonly code: GeminiErrorCode,
    status?: number,
  ) {
    super(messages[code]);
    this.name = "GeminiProviderError";
    this.status = status;
  }
}
type Model = {
  name?: unknown;
  displayName?: unknown;
  supportedGenerationMethods?: unknown;
  inputTokenLimit?: unknown;
};
function mapStatus(status: number): GeminiProviderError {
  if (status === 401 || status === 403)
    return new GeminiProviderError("unauthorized", status);
  if (status === 404)
    return new GeminiProviderError("unsupported_model", status);
  if (status === 429) return new GeminiProviderError("rate_limited", status);
  if (status === 408 || status === 504)
    return new GeminiProviderError("timed_out", status);
  if (status >= 500) return new GeminiProviderError("unavailable", status);
  return new GeminiProviderError("request_failed", status);
}

export class GeminiProvider implements AiProvider {
  readonly id = "gemini";
  readonly label = "Google Gemini";
  constructor(
    private readonly apiKey: string,
    private readonly fetcher: typeof fetch = globalThis.fetch,
    private readonly defaultModel?: string,
  ) {}
  async listModels(signal: AbortSignal): Promise<readonly ModelDescriptor[]> {
    const response = await this.request(
      `${API}/models`,
      { method: "GET" },
      signal,
    );
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new GeminiProviderError("invalid_response");
    }
    if (
      !payload ||
      typeof payload !== "object" ||
      !("models" in payload) ||
      !Array.isArray(payload.models)
    )
      throw new GeminiProviderError("invalid_response");
    return (payload.models as Model[]).flatMap((model): ModelDescriptor[] => {
      if (typeof model.name !== "string" || !model.name.startsWith("models/"))
        return [];
      const id = model.name.slice(7);
      const methods = Array.isArray(model.supportedGenerationMethods)
        ? model.supportedGenerationMethods
        : [];
      if (
        !id.startsWith("gemini-") ||
        !methods.some(
          (method) => method === "interactions" || method === "generateContent",
        ) ||
        /(?:image|tts|transcrib|audio|embedding|robotics|veo|lyria)/i.test(id)
      )
        return [];
      return [
        {
          id,
          label: typeof model.displayName === "string" ? model.displayName : id,
          ...(typeof model.inputTokenLimit === "number" &&
          Number.isFinite(model.inputTokenLimit)
            ? { contextWindow: model.inputTokenLimit }
            : {}),
        },
      ];
    });
  }
  async testConnection(): Promise<Readonly<{ ok: true }>> {
    await this.listModels(new AbortController().signal);
    return { ok: true };
  }
  stream(
    request: AiRequest,
    signal: AbortSignal,
  ): AsyncIterable<AiStreamEvent> {
    return this.streamConversation(
      {
        requestId: request.requestId,
        messages: [{ role: "user", content: request.prompt }],
      },
      signal,
    );
  }
  async *streamConversation(
    request: GeminiConversationRequest,
    signal: AbortSignal,
  ): AsyncIterable<AiStreamEvent> {
    const model = request.model ?? this.defaultModel;
    if (
      !model ||
      !request.requestId ||
      request.messages.length === 0 ||
      request.messages.some((m) => !m.content.trim())
    )
      throw new GeminiProviderError("invalid_request");
    const system = request.messages
      .filter((m) => m.role === "system")
      .map((m) => m.content)
      .join("\n");
    const turns = request.messages.filter((m) => m.role !== "system");
    const input = turns.map((m) =>
      m.role === "assistant"
        ? { type: "model_output", content: [{ type: "text", text: m.content }] }
        : { type: "user_input", content: [{ type: "text", text: m.content }] },
    );
    const streamTimeout = new AbortController();
    const streamSignal = AbortSignal.any([signal, streamTimeout.signal]);
    const timeout = globalThis.setTimeout(() => streamTimeout.abort(), 45_000);
    let response: Response;
    try {
      response = await this.request(
        `${API}/interactions?alt=sse`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "text/event-stream",
            "Api-Revision": "2026-05-20",
          },
          body: JSON.stringify({
            model,
            input,
            ...(system ? { system_instruction: system } : {}),
            stream: true,
            store: false,
          }),
        },
        streamSignal,
      );
    } catch (error) {
      globalThis.clearTimeout(timeout);
      if (streamTimeout.signal.aborted)
        throw new GeminiProviderError("timed_out");
      throw error;
    }
    if (!response.body) {
      globalThis.clearTimeout(timeout);
      throw new GeminiProviderError("invalid_response");
    }
    yield { type: "start", requestId: request.requestId };
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let data: string[] = [];
    let completed = false;
    let seenText = false;
    const consume = (raw: string): string | undefined => {
      let event: {
        event_type?: unknown;
        delta?: { type?: unknown; text?: unknown };
        interaction?: { status?: unknown };
        error?: { code?: unknown };
      };
      try {
        event = JSON.parse(raw) as typeof event;
      } catch {
        throw new GeminiProviderError("invalid_response");
      }
      if (event.event_type === "error") {
        const rawCode = event.error?.code;
        const code = typeof rawCode === "string" ? rawCode.toLowerCase() : "";
        if (code.includes("resource_exhausted") || code.includes("rate"))
          throw new GeminiProviderError("rate_limited");
        if (code.includes("safety") || code.includes("blocked"))
          throw new GeminiProviderError("safety_blocked");
        throw new GeminiProviderError("request_failed");
      }
      if (
        event.event_type === "step.delta" &&
        event.delta?.type === "text" &&
        typeof event.delta.text === "string"
      ) {
        seenText ||= !!event.delta.text;
        return event.delta.text;
      }
      if (event.event_type === "interaction.completed") {
        completed = true;
        if (event.interaction?.status === "incomplete")
          throw new GeminiProviderError("incomplete_response");
        if (event.interaction?.status !== "completed")
          throw new GeminiProviderError("request_failed");
        if (!seenText) throw new GeminiProviderError("empty_response");
      }
      return undefined;
    };
    try {
      while (!completed) {
        if (signal.aborted)
          throw new DOMException("Generation stopped", "AbortError");
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let n = buffer.indexOf("\n");
        while (n >= 0) {
          const line = buffer.slice(0, n).replace(/\r$/, "");
          buffer = buffer.slice(n + 1);
          if (!line) {
            if (data.length) {
              const text = consume(data.join("\n"));
              data = [];
              if (text !== undefined) yield { type: "delta", text };
            }
          } else if (line.startsWith("data:"))
            data.push(line.slice(5).replace(/^ /, ""));
          n = buffer.indexOf("\n");
        }
      }
      if (data.length) {
        const text = consume(data.join("\n"));
        if (text !== undefined) yield { type: "delta", text };
      }
      if (!completed) throw new GeminiProviderError("interrupted_stream");
    } catch (error) {
      if (streamTimeout.signal.aborted)
        throw new GeminiProviderError("timed_out");
      throw error;
    } finally {
      globalThis.clearTimeout(timeout);
      if (signal.aborted || streamTimeout.signal.aborted || !completed)
        await reader.cancel().catch(() => undefined);
      reader.releaseLock();
    }
    yield { type: "complete" };
  }
  private async request(
    url: string,
    init: RequestInit,
    signal: AbortSignal,
  ): Promise<Response> {
    if (!this.apiKey.trim()) throw new GeminiProviderError("unauthorized");
    if (!url.startsWith(`${API}/`))
      throw new GeminiProviderError("invalid_request");
    if (signal.aborted)
      throw new DOMException("Generation stopped", "AbortError");
    const timed = new AbortController();
    const timeout = globalThis.setTimeout(() => timed.abort(), 45000);
    const combined = AbortSignal.any([signal, timed.signal]);
    try {
      const response = await this.fetcher(url, {
        ...init,
        signal: combined,
        headers: { ...init.headers, "x-goog-api-key": this.apiKey },
      });
      if (!response.ok) throw mapStatus(response.status);
      return response;
    } catch (error) {
      if (signal.aborted)
        throw new DOMException("Generation stopped", "AbortError");
      if (timed.signal.aborted) throw new GeminiProviderError("timed_out");
      if (
        error instanceof GeminiProviderError ||
        (error instanceof DOMException && error.name === "AbortError")
      )
        throw error;
      throw new GeminiProviderError("network_error");
    } finally {
      globalThis.clearTimeout(timeout);
    }
  }
}
