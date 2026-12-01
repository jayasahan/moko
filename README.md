# moko?

**Your browser. Your AI. Your language.**

moko? is a privacy-conscious browser assistant for user-initiated explanations and follow-up help. Version 0.2.1 adds a direct Google Gemini connection alongside OpenRouter and zero-network demo mode. The extension does not read webpages in this release.

## Install the development build

1. Install Node.js 22.12+ and pnpm 12.25.0.
2. Run `pnpm install`, `pnpm build`, then `pnpm zip`.
3. In Chrome, open `chrome://extensions`, enable Developer mode, and choose **Load unpacked** with `.output/chrome-mv3`.
4. Open moko? from the toolbar. Choose demo mode or configure your own Gemini or OpenRouter key and model in Settings.

Live provider modes send your prompt and conversation context directly to the selected provider and use your account for billing. Google recommends keeping production Gemini API keys server-side; direct browser use means the key is available to the extension while requests run. Read [Privacy](docs/PRIVACY.md), [Getting started](docs/GETTING_STARTED.md), and [Provider configuration](docs/PROVIDERS.md) before connecting. Demo mode sends no provider requests.

## Development

Run `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build`. Run `pnpm test:e2e` for the unpacked-extension browser test when local Chrome is available. Verify package output separately; these checks do not establish live API compatibility.

See [architecture](docs/ARCHITECTURE.md), [threat model](docs/THREAT_MODEL.md), and [v0.2.1 release report](docs/releases/v0.2.1.md) for design, risks, and version-specific verification status.

## License status

The repository currently contains a PolyForm Noncommercial 1.0.0 license. It is source-available and restricts commercial use; it is not an OSI-approved open-source license. Confirm rights and copyright details before redistribution.
