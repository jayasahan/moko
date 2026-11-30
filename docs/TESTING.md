# Testing strategy

The v0.1.0 gate is formatting, ESLint, strict TypeScript, Vitest unit/component tests, production build, real unpacked-extension Playwright, manifest/package inspection, dependency audit, secret scan, and visual/accessibility review.

Unit tests cover message rejection, untrusted Unicode, zero-network mock streaming, cancellation, privacy labeling, language switching, and serious/critical axe findings. The automated browser test loads `.output/chrome-mv3` into installed Chrome through a persistent context, opens the unpacked extension page, exercises streaming, and rejects unexpected requests observed across the browser context. It does not by itself prove the native side-panel toolbar lifecycle; that requires a separate Chrome UI/manual evidence step until reliable native-chrome automation is established.

No live paid API is used. Mock tests are never reported as live provider verification. If Chrome automation, accessibility tooling, or a required scan cannot run, the release report records the exact limitation.
