# moko?

**Your browser. Your AI. Your language.**

moko? is a privacy-conscious browser assistant for user-initiated explanations and follow-up help. Version 0.2.0 adds an OpenRouter connection alongside a zero-network demo mode. The extension does not read webpages in this release.

## Install the development build

1. Install Node.js 22.12+ and pnpm 12.25.0.
2. Run `pnpm install`, `pnpm build`, then `pnpm zip`.
3. In Chrome, open `chrome://extensions`, enable Developer mode, and choose **Load unpacked** with `.output/chrome-mv3`.
4. Open moko? from the toolbar. Choose demo mode or configure your own OpenRouter key and model in Settings.

OpenRouter mode sends your prompt and conversation context to OpenRouter and uses your OpenRouter account for billing. Read [Privacy](docs/PRIVACY.md), [Getting started](docs/GETTING_STARTED.md), and [Provider configuration](docs/PROVIDERS.md) before connecting. Demo mode sends no provider requests.

## Development

Run `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build`. Run `pnpm test:e2e` for the unpacked-extension browser test when local Chrome is available. Verify package output separately; these checks do not establish live API compatibility.

See [architecture](docs/ARCHITECTURE.md), [threat model](docs/THREAT_MODEL.md), and [v0.2.0 release report](docs/releases/v0.2.0.md). The v0.2.0 report records evidence and limitations as checks are completed.

## License status

The repository currently contains a PolyForm Noncommercial 1.0.0 license. It is source-available and restricts commercial use; it is not an OSI-approved open-source license. Confirm rights and copyright details before redistribution.
