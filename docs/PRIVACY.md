# Privacy

Last reviewed: 2026-12-02. This describes the v0.2.0 development-preview scope. Review the installed build and its permission prompt before use.

## What moko? handles

In demo mode, chat generation is local and does not contact an AI provider. In OpenRouter mode, when you submit a prompt, moko? sends that prompt and the conversation turns needed for context to `https://openrouter.ai/api/v1`. The API key is sent to OpenRouter in an HTTPS Authorization header. Model discovery and connection testing also contact OpenRouter. moko? does not read the active webpage or send page contents in this version.

OpenRouter receives the requests and processes them under its own terms and privacy practices. Model routing may involve third-party model providers. Review [OpenRouter's privacy policy](https://openrouter.ai/privacy) and [terms](https://openrouter.ai/terms) before use. Provider billing and retention are governed by your OpenRouter account and chosen model route.

## Credential storage

You can keep the key in Chrome session storage, which is cleared when the browser session ends, or save it as an AES-GCM encrypted record in extension local storage protected by a passphrase-derived key. The extension does not synchronize the credential. The passphrase and derived encryption key are not saved with the encrypted record. When unlocked, plaintext is held in memory for provider requests.

This is an at-rest protection measure, not a password manager or protection from malware, a compromised browser/extension/dependency, DevTools, or access to an unlocked session. A weak passphrase can be guessed offline if someone obtains the encrypted record. You are responsible for revoking keys at OpenRouter if exposed.

## Other data

Chat turns remain in side-panel memory and are not retained as chat history by moko?. Theme, language, selected provider/model and non-secret preferences are stored locally in Chrome extension storage. moko? does not use analytics or telemetry, and has no moko?-operated backend. No webpage content is captured in v0.2.0.

## Your choices

Use demo mode to avoid provider transmission. You can delete a saved key from Settings, lock an unlocked vault, or revoke the key in your OpenRouter account. Removing the extension or clearing its data removes local preferences and any encrypted vault record.

This policy is not a promise about OpenRouter or model-provider handling. See [Threat model](THREAT_MODEL.md), [Provider configuration](PROVIDERS.md), and [Troubleshooting](TROUBLESHOOTING.md).
