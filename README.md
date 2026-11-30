# moko?

**Your browser. Your AI. Your language.**

moko? is a privacy-conscious multilingual browser assistant for user-initiated explanations beside the page you are reading. Version 0.1.0 is a design-and-architecture preview: it provides a native Chrome side panel, responsive light/dark UI, English/Sinhala/Tamil response selection, and a streaming local demo conversation. It does not read webpages, accept credentials, call AI providers, or send network requests.

## Try v0.1.0

1. Install Node.js 22.12+ and pnpm 12.25.0.
2. Run `pnpm install`, `pnpm build`, then `pnpm zip`.
3. Open `chrome://extensions`, enable Developer mode, choose **Load unpacked**, and select `.output/chrome-mv3`.
4. Select the moko? toolbar icon to open the native side panel.

See [Getting started](docs/GETTING_STARTED.md), [architecture](docs/ARCHITECTURE.md), [privacy](docs/PRIVACY.md), and the [v0.1.0 report](docs/releases/v0.1.0.md).

## Development

Run `pnpm quality` for formatting, linting, type checking, unit tests, and a production build. Browser verification uses `pnpm test:e2e` after `pnpm build` and requires locally installed Chrome.

## License status

The intended license is PolyForm Noncommercial 1.0.0, a source-available noncommercial license, not an OSI-approved open-source license. The copyright-holder identity is intentionally a placeholder and the product owner must confirm the final decision before public release.
