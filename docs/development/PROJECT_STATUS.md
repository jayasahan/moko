# Project status

Updated: 2026-12-02

Current checkpoint: **v0.2.1 is built and locally verified with limitations; no publication is claimed.** The v0.1.0 and v0.2.0 reports and artifacts remain preserved.

## Implemented

- Gemini direct API adapter using a fixed Google origin, model listing, streaming Interactions API requests with `store:false`, header authentication, cancellation, and normalized errors.
- Separate Gemini provider selection, model preference, credential slot, and session/vault mode alongside OpenRouter and local demo mode.
- Gemini API host permission and CSP connection source.
- Provider setup notice describing extension-held key risk; updated user, provider, privacy, threat, and troubleshooting documentation.

## Verification

- Format, lint, typecheck, and source secret scan passed.
- Vitest passed: 46 tests across 9 files. One existing React `act` warning appeared.
- Production build and built-package validation passed.
- Playwright E2E passed: 3/3 (demo zero-egress, mocked OpenRouter, mocked Gemini).
- Built manifest inspected: MV3, only `sidePanel` and `storage` permissions, with the expected OpenRouter and Google API host permissions/CSP origins.
- ZIP built and inspected: `.output/moko-browser-assistant-0.2.1-chrome.zip`, 95.70 kB; SHA-256 `7A09469ACC18BF757F4F0F59C058DAEC8CDD3874160B1EE3BE89C14013DD95BB`.

## Outstanding evidence and limits

- Dependency advisory audit was unavailable: Windows Application Control blocked the pinned pnpm native executable, and Corepack cache setup failed with `EPERM`. Passed scripts ran via `npm.cmd` using already-installed dependencies.
- Live Gemini compatibility was not tested. No real key/request was used; fixtures do not establish CORS, live browser/API compatibility, account/model access, billing, or Google retention behavior.
- Native Chrome toolbar activation was not tested; Playwright used bundled Chromium.
- The onboarding axe-core check found no critical/serious violations with color contrast excluded; no manual screen-reader audit was performed.
- No Chrome Web Store submission, publication, or approval is claimed.
- LICENSE/NOTICE copyright holder and year remain placeholders requiring owner confirmation. Those files were left unchanged. See the [release report](../releases/v0.2.1.md).

See the [v0.2.1 release report](../releases/v0.2.1.md) for commands, artifact details, limitations, and license status. The v0.2.0 ZIP and screenshots remain preserved; their report is [here](../releases/v0.2.0.md).
