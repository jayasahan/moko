# Testing strategy

The local gate covers formatting, ESLint, strict TypeScript, Vitest unit/component tests, unpacked-extension Playwright, production build, manifest/package inspection, dependency advisories, secret scanning, and accessibility review. The exact v0.2.1 outcomes and any unavailable checks belong in its release report; a listed check is not evidence that it passed.

Provider unit tests use deterministic fixtures to cover Gemini model filtering, request shape, streaming events and error handling, and OpenRouter model discovery, SSE parsing, and normalized failures. They do not call Google or OpenRouter, prove CORS/live browser compatibility, confirm current account/model availability, or test billing. In particular, fixture tests that assert `store:false` do not establish Google's service-side retention policy.

Browser E2E loads `.output/chrome-mv3` into Playwright Chromium. It can verify extension UI and mocked provider flows when tests are present and run. Intercepted/fake responses do not contact the provider and do not prove live connection compatibility or native Chrome toolbar activation. Do not describe an unrun test as passed.

No owner API key or paid request should be used by automated tests. Accessibility checks in component tests and browser checks are separate: if axe injection is blocked by extension CSP, report that limitation and make no browser axe claim. Any unavailable release gate must be recorded with the exact limitation in the release report.
