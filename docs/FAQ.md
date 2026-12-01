# FAQ

## Does moko? use a real AI service?

v0.2.0 supports OpenRouter when you configure your own API key. Demo mode remains local and makes no provider requests. Automated tests use mocked responses; that is not proof of live provider compatibility.

## What leaves my browser?

When you use OpenRouter, prompts and the conversation turns sent for context go to OpenRouter, along with your key for authentication. Model discovery and connection tests also contact OpenRouter. moko? does not read webpages in this version. See [Privacy](PRIVACY.md).

## Do I need an API key?

No. Continue in demo mode to try the interface without network requests. Real model usage needs your OpenRouter account and may incur charges.

## Where are chats stored?

The active conversation is held in side-panel memory for follow-up context. moko? does not save chat history. Non-secret preferences are stored in Chrome extension local storage.

## Is my key fully protected?

No storage method protects a key from all threats. Session mode uses Chrome session storage. Vault mode encrypts the key at rest with AES-GCM and a passphrase-derived key, but an unlocked key is available in extension memory. See the [security limitations](PRIVACY.md#credential-storage).

## Can I use selected webpage text?

No. Webpage access and selection capture are outside v0.2.0 scope.

## Is this open source?

The repository uses PolyForm Noncommercial 1.0.0. It is source-available and limits commercial use; it is not an OSI-approved open-source license.
