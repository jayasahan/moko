# Provider development guide

This guide is a checklist for provider work. The adapter must match the provider's current first-party API documentation; OpenAI-compatible endpoints are not assumed to be interchangeable.

## Before implementation

1. Read the provider's official authentication, model-list, generation/streaming, error, privacy, and terms documentation.
2. Record the intended endpoint, request fields, supported models, authentication header, streaming format, and data sent.
3. Review whether the provider permits browser-held credentials. A browser extension is a client application: users can inspect its runtime and network traffic. Encryption at rest does not protect a key while unlocked.
4. Update the threat model and privacy documentation for new endpoints, credentials, permissions, retention, or routing before describing the feature as supported.

## Adapter requirements

- Fix the production API origin in trusted extension code. Do not accept arbitrary endpoints without a separate SSRF, credential-routing, and privacy review.
- Validate provider responses and stream events with bounded schemas. Treat text and errors as untrusted input.
- Normalize errors without logging credentials, prompt content, or raw response bodies.
- Support cancellation and report incomplete streams. Do not retry billable requests automatically unless the provider semantics and user experience are explicitly designed for it.
- Keep the provider's credential separate from other provider slots and bind encrypted records to the intended provider/endpoint context.
- Test deterministic fixtures for success, malformed responses, HTTP errors, stream errors, interruption, cancellation, and model discovery.

## Small working example

[`lib/ai/mock-provider.ts`](../lib/ai/mock-provider.ts) is the repository's minimal provider example. It implements `AiProvider` with `listModels` and an async generator that yields `start`, `delta`, and `complete` events. Its response text is local fixture data, and its delay observes `AbortSignal`; it makes no network request. Start there to understand the adapter contract, then use the focused OpenRouter and Gemini tests as examples of mocked HTTP and SSE protocols.

## Verification and documentation

Tests with fixtures establish protocol behavior against those fixtures; they do not establish live account compatibility. State clearly whether a check was mocked or used a real account, and never include a real key in tests, logs, screenshots, or commits.

For implementation changes, follow repository `AGENTS.md` and run the required checks available in the environment. Update provider setup, privacy, threat-model, troubleshooting, testing, and dated decision/release records as applicable. Link primary provider documentation.
