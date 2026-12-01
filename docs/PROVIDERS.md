# Provider support

Last reviewed: 2026-12-02. moko? v0.2.1 supports direct Gemini Developer API and OpenRouter requests, plus a local demo mode. Provider requests originate from the extension; moko? has no server-side proxy. Demo mode makes no provider requests.

## Google Gemini

The Gemini adapter uses Google's fixed `https://generativelanguage.googleapis.com/v1beta` API origin. It sends the user's key in the `x-goog-api-key` header, lists models with `GET /models`, and streams responses through `POST /interactions?alt=sse`. The request sets `stream: true`, `store: false`, and `Api-Revision: 2026-05-20`; stream text is read from `step.delta` events and completion is checked before reporting success. The endpoint's `store:false` requests stateless interaction handling; it is not a promise that Google retains no request data under its service policies. See Google's [model list reference](https://ai.google.dev/api/models), [Interactions API](https://ai.google.dev/gemini-api/docs/interactions), and [text generation and streaming guide](https://ai.google.dev/gemini-api/docs/text-generation).

Google's [API key guidance](https://ai.google.dev/gemini-api/docs/api-key) recommends keeping production keys server-side and warns against exposing keys client-side. In direct mode, the user supplies a key that must be available to the browser extension while requests run. A compromised extension, dependency, browser profile, device, or unlocked session can expose it. The vault encrypts a saved key at rest; it does not protect the key while in use. Google documents API restrictions and browser HTTP-referrer restrictions, but moko? has not verified that a Chrome extension origin can use those restrictions. Do not assume a browser restriction will protect an extension-held key. Restrict a key to the Gemini API where available, set usage limits and monitor usage, and rotate it if exposed. Review Google's [API key best practices](https://docs.cloud.google.com/docs/authentication/api-keys-best-practices) and [key restrictions](https://docs.cloud.google.com/docs/authentication/api-keys).

Google receives the submitted prompt and conversation context when you send a chat request, and also receives the key for authentication. Model discovery and connection checks contact Google. Review the [Gemini API terms](https://ai.google.dev/gemini-api/terms) and [privacy information](https://ai.google.dev/gemini-api/docs/privacy) before sending sensitive material. A user-controlled gateway is another option, but its operator would receive prompts and context.

Google describes the [Interactions API](https://ai.google.dev/gemini-api/docs/interactions) as recommended for new projects. The adapter uses it with explicit `store:false`. Its implementation and request fixtures do not prove live account, model, CORS, billing, or browser compatibility; live verification requires the user's own key and is not represented by mock tests.

### Configure Gemini

1. Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/apikey).
2. In moko? Settings, choose Google Gemini, enter the key, and select browser-session storage or the encrypted local vault.
3. Test the connection, refresh models or enter a model ID, then select the model.
4. Submit a prompt only after reviewing the provider's terms and privacy information.

The key is never included in the moko? source or sent to a moko? server. Direct browser use still exposes it to the extension runtime and local browser environment.

## OpenRouter

moko? sends requests directly from its trusted extension page to the fixed OpenRouter HTTPS API at `https://openrouter.ai/api/v1`. It uses bearer authentication, `GET /models` for model discovery and connection checks, and `POST /chat/completions` with `stream: true` for chat. Conversation messages are sent only after the user submits them. moko? does not silently switch the chosen model or provider.

OpenRouter documents the bearer header and endpoints in its [model list reference](https://openrouter.ai/docs/api/api-reference/models/get-model) and [chat completion reference](https://openrouter.ai/docs/api/api-reference/chat/send-chat-completion-request?explorer=true). Its streaming response uses SSE, `choices[0].delta.content`, and a `[DONE]` sentinel. Stream chunks can also contain an error after HTTP 200; moko? normalizes those errors and treats a connection ending without `[DONE]` as interrupted. See OpenRouter's [streaming guide](https://learn.openrouter.ai/courses/first-request/stream-it).

The API key belongs to the user. It is sent in the Authorization header directly to OpenRouter, never to a moko? server. OpenRouter receives submitted prompts and conversation context and processes them according to its privacy settings and selected model provider's terms. Review [OpenRouter privacy](https://openrouter.ai/privacy) and [model/provider choices](https://openrouter.ai/models).

### Configure OpenRouter

Create a key at [OpenRouter API keys](https://openrouter.ai/settings/keys), select OpenRouter in Settings, save the key, test the connection, and choose a listed or manually entered model ID. Use demo mode to return to local responses.

## Credential storage and retry behavior

For either live provider, the key can be kept in Chrome session storage or saved as an AES-GCM encrypted record in extension local storage, protected by a passphrase-derived key. Session storage is cleared when Chrome closes; the vault protects at-rest data but is not a password manager or protection against a compromised unlocked session. Use a separate provider key for each provider; moko? does not transfer a key when you change providers.

moko? does not automatically retry chat requests because repeating a request may incur another charge. Non-success HTTP bodies and provider error text are not included in user-facing errors. Cancellation aborts the browser request; whether upstream processing and billing stop depends on the provider.

Model discovery and protocol tests use deterministic fixtures. They do not prove live account compatibility. Live verification requires the user's own key and is not performed by automated tests.
