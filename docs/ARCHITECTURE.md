# Architecture

Last reviewed: 2026-11-30.

```text
toolbar action → MV3 service worker → native side panel
                                      ├─ React UI + design tokens
                                      ├─ provider-neutral AiProvider
                                      ├─ zero-network MockProvider
                                      └─ trusted chrome.storage repository
```

WXT builds locally bundled Manifest V3 entrypoints. `entrypoints/background.ts` configures action-click behavior and restricts local storage access to trusted extension contexts. `entrypoints/sidepanel/` owns the UI. `lib/contracts/` defines bounded validated messages, `lib/ai/` owns provider interfaces, `lib/storage/` hides Chrome storage, and `lib/security/` normalizes untrusted text.

v0.1.0 deliberately has no content script, host permission, provider origin, credentials, webpage capture, remote runtime code, or developer backend. Service-worker globals are not durable state. Future provider and context work must preserve separate selected-text, evidence, title, URL, generated explanation, and model-assumption fields.

See ADRs in `docs/decisions/` for scope and permission decisions.
