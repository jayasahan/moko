# User guide

## Choose a mode

Open Settings from the side panel. **Demo mode** provides a local sample conversation and makes no provider requests. To use real AI, select OpenRouter, enter your own API key, choose how it is stored, and test the connection. You can obtain a key at [OpenRouter settings](https://openrouter.ai/settings/keys). Provider use may incur charges on your OpenRouter account.

## Configure model and language

Discover available models with **Refresh**, or enter a model ID manually. The chosen model is used for new requests; moko? does not silently switch models. Choose a primary response language and an optional secondary language. The quick language control changes the language for the next response. Conversation turns are kept in panel memory for follow-up context.

## Credentials

Session storage clears when Chrome closes, so a key must be entered again in a later session. The encrypted vault stores ciphertext locally and requires your passphrase to unlock. Keep the passphrase safe: moko? cannot recover it. Lock the vault when finished, replace the key in Settings, or delete it there. Revoke a key from your OpenRouter account if you believe it was exposed.

An unlocked key must be available in memory to make requests. Encryption at rest cannot protect it from malware, compromised extension code, browser debugging tools, or someone using an unlocked profile. See [Privacy](PRIVACY.md).

## Conversations

Send a prompt to receive a streaming response. Use **Stop** to cancel generation, **Retry** to request another answer to the associated prompt, **Copy** to copy a response, and **New conversation** to clear the in-memory thread. No response or chat history is stored by moko? after the panel is closed.

Provider replies are untrusted text. Do not treat generated content as authoritative, and do not paste sensitive information unless you accept sending it to OpenRouter and the selected model provider.
