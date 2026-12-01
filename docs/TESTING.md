# Testing strategy

The v0.2.0 local gate covers formatting, ESLint, strict TypeScript, Vitest unit/component tests, unpacked-extension Playwright, production build, manifest/package inspection, dependency advisories, secret scanning, and accessibility review.

Unit tests cover bounded contracts, untrusted Unicode, zero-network demo streaming, cancellation, response-language behavior, OpenRouter model discovery and SSE parsing, normalized failures, credential storage, vault encryption/locking, and component accessibility. OpenRouter protocol tests use deterministic fixtures; they do not make a live API request or prove account/model availability.

Playwright loads `.output/chrome-mv3` into bundled Chromium. The v0.2.0 browser suite checks onboarding, theme and language controls, demo-mode zero egress, and a mocked OpenRouter setup/model/stream path. The mocked path intercepts `fetch` in the extension page and never contacts OpenRouter. It does not prove browser-to-provider CORS or native Chrome toolbar activation; verify those separately when the environment permits.

No owner API key or paid request is used by automated tests. Browser-side axe injection is blocked by the extension page CSP; component tests run axe-core and report serious/critical findings. Any unavailable release gate must be recorded with the exact limitation in the release report.
