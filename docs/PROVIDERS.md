# Provider support

## OpenRouter (v0.2.0)

moko? sends requests directly from its trusted extension page to the fixed OpenRouter HTTPS API at `https://openrouter.ai/api/v1`. It uses bearer authentication, `GET /models` for model discovery and connection checks, and `POST /chat/completions` with `stream: true` for chat. Conversation messages are sent only after the user submits them. moko? does not silently switch the chosen model or provider.

OpenRouter documents the bearer header and endpoints in its [model list reference](https://openrouter.ai/docs/api/api-reference/models/get-model) and [chat completion reference](https://openrouter.ai/docs/api/api-reference/chat/send-chat-completion-request?explorer=true). Its streaming response uses SSE, `choices[0].delta.content`, and a `[DONE]` sentinel. Stream chunks can also contain an error after HTTP 200; moko? normalizes those errors and treats a connection ending without `[DONE]` as interrupted. See OpenRouter's [streaming guide](https://learn.openrouter.ai/courses/first-request/stream-it).

The API key belongs to the user. It is sent in the Authorization header directly to OpenRouter, never to a moko? server. OpenRouter receives the submitted prompts and conversation context and processes them according to its privacy settings and the selected model provider's terms. Review [OpenRouter privacy](https://openrouter.ai/privacy) and the [model/provider choices](https://openrouter.ai/models) before sending sensitive material.

### Configure

1. Create a key at [OpenRouter API keys](https://openrouter.ai/settings/keys).
2. In moko? settings, select OpenRouter, choose session-only storage or the encrypted local vault, and save the key.
3. Test the connection, discover a model or enter its model ID, then save the selected model.
4. Use demo mode at any time to return to the zero-network local demo.

Keys should be scoped and spending-limited where the account supports it. A browser extension is a client environment: encryption at rest does not prevent a compromised extension, browser profile, operating system, or unlocked vault from accessing a key. Session-only storage reduces persistence. The vault mitigates casual storage inspection but is not a password manager or protection against a compromised unlocked session.

### Errors and retry behavior

| Condition             | User guidance                                                                                                        |
| --------------------- | -------------------------------------------------------------------------------------------------------------------- |
| 401/403               | Check whether the key is valid and enabled; replace it in settings if needed.                                        |
| 402                   | Check OpenRouter credits and the key's spending limit.                                                               |
| 404                   | Select a model available to the account or verify the model ID.                                                      |
| 429                   | Wait before submitting another request.                                                                              |
| 5xx / network failure | Check OpenRouter status and the network, then retry manually.                                                        |
| Interrupted stream    | The response may be incomplete; retry creates a new request.                                                         |
| Cancellation          | moko? aborts the browser request. Whether upstream generation and billing stop depends on the routed model provider. |

moko? does not automatically retry chat requests because a repeated request can incur another charge. Non-success HTTP bodies and provider error text are not included in user-facing error messages. Model discovery and protocol tests use deterministic fixtures; they do not prove live account compatibility. Live verification requires the user's own key and is not performed by automated tests.

## Later integrations

OpenAI, Gemini, Anthropic, Groq, DeepSeek, Mistral, Ollama, and user-controlled OpenAI-compatible gateways are not implemented in v0.2.0. Each adapter requires its own first-party API, browser security, credential, and privacy review before it is advertised.
