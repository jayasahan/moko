# Architecture

Last reviewed: 2026-12-02.

```text
Chrome toolbar action → MV3 service worker → native side panel
                                      ├─ React UI and design tokens
                                      ├─ AiProvider interface
                                      │   ├─ local zero-network MockProvider
                                      │   └─ OpenRouter HTTPS adapter
                                      ├─ trusted extension storage
                                      └─ Web Crypto credential vault
```

WXT builds locally bundled Manifest V3 entrypoints. `entrypoints/background.ts` configures native side-panel behavior and trusted storage access. `entrypoints/sidepanel/` owns the React application. `lib/contracts/` contains runtime request schemas, `lib/ai/` provider interfaces and adapters, `lib/storage/` settings persistence, and `lib/security/` credential and untrusted-text handling.

OpenRouter is the only live provider in v0.2.0. The adapter targets a fixed HTTPS API origin. Model discovery and connection checks use OpenRouter's models API; chat responses use its streaming chat completions endpoint. Chat context is held in panel memory and sent only when the user requests a response. The local demo provider does not make network requests.

Credentials are isolated to trusted extension contexts. Session credentials use Chrome session storage. Persistent credentials are stored as AES-GCM ciphertext in local storage and derived from a user passphrase with PBKDF2. No plaintext key or passphrase is intentionally persisted. An unlocked credential exists in memory for requests and is not protected from a compromised extension or local debugging access.

v0.2.0 has no content script, webpage access, selected-text capture, analytics, or developer-operated backend. Provider output and user prompts remain untrusted text. See [Threat model](THREAT_MODEL.md), [Privacy](PRIVACY.md), and the provider guide.
