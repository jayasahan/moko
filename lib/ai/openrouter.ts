import type {
  AiProvider,
  AiRequest,
  AiStreamEvent,
  ModelDescriptor,
} from "./types";

const API_BASE = "https://openrouter.ai/api/v1";

export type OpenRouterMessage = Readonly<{
  role: "system" | "user" | "assistant";
  content: string;
}>;

export type OpenRouterConversationRequest = Readonly<{
  requestId: string;
  messages: readonly OpenRouterMessage[];
  model?: string;
}>;

export type ProviderErrorCode =
  | "unauthorized"
  | "insufficient_credits"
  | "unsupported_model"
  | "rate_limited"
  | "unavailable"
  | "timed_out"
  | "interrupted_stream"
  | "request_failed"
  | "network_error"
  | "invalid_response"
  | "invalid_request";

const messages: Record<ProviderErrorCode, string> = {
  unauthorized: "The provider rejected the API key.",
  insufficient_credits:
    "Your OpenRouter account has insufficient credits or this key reached its spending limit.",
  unsupported_model: "This model is unavailable for your OpenRouter account.",
  rate_limited: "The provider is receiving too many requests. Try again later.",
  unavailable: "The provider is temporarily unavailable.",
  timed_out:
    "OpenRouter did not respond in time. Check your connection and try again.",
  interrupted_stream:
    "The response ended before OpenRouter completed it. Retry to request a new response.",
  request_failed: "The provider could not complete the request.",
  network_error: "Could not connect to the provider. Check your connection.",
  invalid_response: "The provider returned an invalid response.",
  invalid_request: "The request is missing a valid model or conversation.",
};

export class ProviderError extends Error {
  readonly code: ProviderErrorCode;
  readonly status: number | undefined;
  readonly action: string;

  constructor(code: ProviderErrorCode, status?: number) {
    super(messages[code]);
    this.name = "ProviderError";
    this.code = code;
    this.status = status;
    this.action =
      code === "unauthorized"
        ? "Check or replace your OpenRouter API key."
        : code === "insufficient_credits"
          ? "Check your OpenRouter credits and key spending limit."
          : code === "unsupported_model"
            ? "Choose a model available to your OpenRouter account."
            : code === "rate_limited"
              ? "Wait briefly before sending another request."
              : code === "network_error" || code === "timed_out"
                ? "Check your connection, then try again."
                : "Retry or choose a different model.";
  }
}

type OpenRouterModel = Readonly<{
  id?: unknown;
  name?: unknown;
  context_length?: unknown;
}>;

const providerError = (status: number): ProviderError => {
  if (status === 401 || status === 403)
    return new ProviderError("unauthorized", status);
  if (status === 402) return new ProviderError("insufficient_credits", status);
  if (status === 429) return new ProviderError("rate_limited", status);
  if (status === 404) return new ProviderError("unsupported_model", status);
  if (status === 408 || status === 504)
    return new ProviderError("timed_out", status);
  if (status >= 500) return new ProviderError("unavailable", status);
  return new ProviderError("request_failed", status);
};

export class OpenRouterProvider implements AiProvider {
  readonly id = "openrouter";
  readonly label = "OpenRouter";

  constructor(
    private readonly apiKey: string,
    private readonly fetcher: typeof fetch = globalThis.fetch,
    private readonly defaultModel?: string,
  ) {}

  async listModels(signal: AbortSignal): Promise<readonly ModelDescriptor[]> {
    const response = await this.request(
      `${API_BASE}/models`,
      { method: "GET" },
      signal,
    );
    let payload: unknown;
    try {
      payload = (await response.json()) as { data?: OpenRouterModel[] };
    } catch {
      throw new ProviderError("invalid_response");
    }
    if (
      typeof payload !== "object" ||
      payload === null ||
      !("data" in payload) ||
      !Array.isArray(payload.data)
    )
      throw new ProviderError("invalid_response");
    return payload.data.flatMap((value): ModelDescriptor[] => {
      if (typeof value !== "object" || value === null) return [];
      const model = value as OpenRouterModel;
      if (typeof model.id !== "string" || model.id.length === 0) return [];
      const descriptor: ModelDescriptor = {
        id: model.id,
        label:
          typeof model.name === "string" && model.name.length > 0
            ? model.name
            : model.id,
        ...(typeof model.context_length === "number" &&
        Number.isFinite(model.context_length)
          ? { contextWindow: model.context_length }
          : {}),
      };
      return [descriptor];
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
    request: OpenRouterConversationRequest,
    signal: AbortSignal,
  ): AsyncIterable<AiStreamEvent> {
    const model = request.model ?? this.defaultModel;
    if (
      !model ||
      !request.requestId ||
      request.messages.length === 0 ||
      request.messages.some(
        (message) =>
          !message.content.trim() ||
          (message.role !== "system" &&
            message.role !== "user" &&
            message.role !== "assistant"),
      )
    )
      throw new ProviderError("invalid_request");

    const response = await this.request(
      `${API_BASE}/chat/completions`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
        },
        body: JSON.stringify({
          model,
          messages: request.messages,
          stream: true,
        }),
      },
      signal,
    );
    if (!response.body) throw new ProviderError("invalid_response");
    yield { type: "start", requestId: request.requestId };

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let dataLines: string[] = [];
    let finished = false;
    const consumeEvent = (data: string): string | undefined => {
      if (data === "[DONE]") {
        finished = true;
        return undefined;
      }
      try {
        const event = JSON.parse(data) as {
          choices?: Array<{ delta?: { content?: unknown } }>;
          error?: { code?: unknown } | string;
        };
        if (event.error) {
          const code =
            typeof event.error === "object" && event.error !== null
              ? event.error.code
              : undefined;
          throw providerError(typeof code === "number" ? code : 500);
        }
        const content = event.choices?.[0]?.delta?.content;
        return typeof content === "string" ? content : undefined;
      } catch (error) {
        if (error instanceof ProviderError) throw error;
        throw new ProviderError("invalid_response");
      }
    };

    try {
      while (!finished) {
        if (signal.aborted)
          throw new DOMException("Generation stopped", "AbortError");
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let newline = buffer.indexOf("\n");
        while (newline >= 0) {
          const line = buffer.slice(0, newline).replace(/\r$/, "");
          buffer = buffer.slice(newline + 1);
          if (line === "") {
            if (dataLines.length > 0) {
              const content = consumeEvent(dataLines.join("\n"));
              dataLines = [];
              if (content !== undefined) yield { type: "delta", text: content };
            }
          } else if (line.startsWith("data:")) {
            dataLines.push(line.slice(5).replace(/^ /, ""));
          }
          newline = buffer.indexOf("\n");
        }
      }
      if (!finished) {
        buffer += decoder.decode();
        if (buffer.length > 0) {
          const line = buffer.replace(/\r$/, "");
          if (line.startsWith("data:"))
            dataLines.push(line.slice(5).replace(/^ /, ""));
        }
      }
      if (!finished && dataLines.length > 0) {
        const content = consumeEvent(dataLines.join("\n"));
        if (content !== undefined) yield { type: "delta", text: content };
      }
      if (!finished) throw new ProviderError("interrupted_stream");
    } finally {
      if (signal.aborted || !finished)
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
    if (!this.apiKey.trim()) throw new ProviderError("unauthorized");
    if (signal.aborted)
      throw new DOMException("Generation stopped", "AbortError");
    const timeoutController = new AbortController();
    const timeout = globalThis.setTimeout(
      () => timeoutController.abort(),
      45_000,
    );
    const requestSignal = AbortSignal.any([signal, timeoutController.signal]);
    try {
      const response = await this.fetcher(url, {
        ...init,
        signal: requestSignal,
        headers: { ...init.headers, Authorization: `Bearer ${this.apiKey}` },
      });
      if (!response.ok) throw providerError(response.status);
      return response;
    } catch (error) {
      if (signal.aborted)
        throw new DOMException("Generation stopped", "AbortError");
      if (timeoutController.signal.aborted)
        throw new ProviderError("timed_out");
      if (
        error instanceof ProviderError ||
        (error instanceof DOMException && error.name === "AbortError")
      )
        throw error;
      throw new ProviderError("network_error");
    } finally {
      globalThis.clearTimeout(timeout);
    }
  }
}
