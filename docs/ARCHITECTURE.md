# Architecture

Last reviewed: 2026-12-02.

```text
Chrome toolbar action → MV3 service worker → native side panel
                                      ├─ React UI and design tokens
                                      ├─ AiProvider interface
                                      │  ├─ local zero-network MockProvider
                                      │  ├─ Google Gemini HTTPS adapter
                                      │  └─ OpenRouter HTTPS adapter
                                      ├─ trusted extension storage
                                      └─ Web Crypto credential vault
```

WXT builds locally bundled Manifest V3 entrypoints. `entrypoints/background.ts` configures native side-panel behavior and trusted storage access. `entrypoints/sidepanel/` owns the React application. `lib/contracts/` contains runtime request schemas, `lib/ai/` provider interfaces and adapters, `lib/storage/` settings persistence, and `lib/security/` credential and untrusted-text handling.

v0.2.1 supports Google Gemini and OpenRouter through fixed HTTPS origins. Gemini uses `https://generativelanguage.googleapis.com/v1beta`, `x-goog-api-key`, `GET /models`, and the streaming Interactions API with `store:false`. OpenRouter uses `https://openrouter.ai/api/v1`, bearer authentication, `GET /models`, and streaming chat completions. The manifest and extension-page CSP allow only these provider origins in addition to the extension itself. Each provider has a separate credential slot and model preference. Provider changes do not migrate keys.

Chat context remains in side-panel memory and is sent only when the user requests a response. The local demo provider makes no network requests. Provider output and user prompts remain untrusted text. Requests are made directly from the extension; there is no moko? backend or arbitrary endpoint setting.

Credentials use Chrome session storage or AES-GCM ciphertext in local storage with a PBKDF2 passphrase-derived key. No plaintext key or passphrase is intentionally persisted. An unlocked credential exists in memory for requests and is not protected from a compromised extension or local debugging access. Google's Gemini key guidance recommends server-side handling; direct browser use carries the client credential risk described in the [threat model](THREAT_MODEL.md) and [privacy notes](PRIVACY.md).

There are no content scripts, webpage access, selected-text capture, analytics, or developer-operated backend. See [provider details](PROVIDERS.md) and [Testing](TESTING.md).
