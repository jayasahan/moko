# Privacy

Last reviewed: 2026-12-02. This describes the v0.2.1 development-preview scope. Check the installed build's permission prompt and the provider you select before use.

## What moko? handles

In demo mode, responses are generated locally and no provider request is made. moko? does not read the active webpage or capture selected text. In Gemini or OpenRouter mode, submitting a message sends that prompt and the conversation turns needed for context to the selected provider, along with the provider key in its authentication header. Model discovery and connection tests also contact the selected provider. Requests go directly from the extension to Google or OpenRouter; moko? has no backend.

For Gemini, requests use Google's Gemini Developer API at `generativelanguage.googleapis.com`. Chat uses the Interactions API with `store:false`; this asks the API not to retain interaction state for server-side follow-up. It does not mean that Google receives no data or makes no service-side processing/retention under its applicable terms. Review Google's [API terms](https://ai.google.dev/gemini-api/terms) and [privacy information](https://ai.google.dev/gemini-api/docs/privacy). For OpenRouter, prompts and context may be routed to selected model providers; review [OpenRouter privacy](https://openrouter.ai/privacy), [terms](https://openrouter.ai/terms), and the selected model provider's terms.

## Provider keys and storage

Keys are supplied by the user and sent to the selected provider for authentication. They are not sent to a moko? server. Google recommends keeping production Gemini API keys server-side and warns against exposing them client-side. In moko?'s direct browser integration, a key must be available to the extension at request time. Someone who compromises the extension, a dependency, the browser profile, or the device may access the key. Google documents API and browser HTTP-referrer restrictions, but extension-origin support has not been verified here; do not rely on a browser restriction as protection for an extension-held key. Restrict keys to the relevant API where available, monitor usage, and rotate exposed keys. See Google's [API key guidance](https://ai.google.dev/gemini-api/docs/api-key) and [key best practices](https://docs.cloud.google.com/docs/authentication/api-keys-best-practices).

For either provider, session mode uses Chrome session storage, which is cleared when the browser session ends. Vault mode stores an AES-GCM encrypted key in extension local storage, protected by a passphrase-derived key. The passphrase and derived key are not saved with the encrypted record. While unlocked, plaintext is held in extension memory. This is at-rest protection, not protection from malware, a compromised browser/extension/dependency, DevTools, a weak passphrase, or access to an unlocked session. A weak passphrase can be guessed offline if someone obtains the encrypted record. Revoke exposed keys in the provider account.

## Other data

Chat turns stay in side-panel memory and are not retained as chat history by moko?. Theme, language, provider/model selection, credential-storage preferences, and other non-secret settings are stored in Chrome extension local storage. moko? does not use analytics or telemetry. There are no content scripts or page-access permissions in this version.

## Your choices

Use demo mode to avoid provider transmission. You can remove a saved key in Settings, lock an unlocked vault, or revoke a key in its provider account. Removing the extension or clearing its data removes local preferences and any encrypted vault record.

This policy describes moko? behavior only; it does not promise anything about Google, OpenRouter, or model-provider data handling. See [Threat model](THREAT_MODEL.md), [Provider configuration](PROVIDERS.md), and [Troubleshooting](TROUBLESHOOTING.md).
