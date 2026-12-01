# Project status

Updated: 2026-12-02

Current checkpoint: **v0.2.0 is implemented, built, and locally verified.** The v0.1.0 ZIP and screenshots remain preserved. No v0.3.0 work is in scope.

## Implemented

- OpenRouter-only provider integration with model discovery/manual model IDs, streamed multi-turn chat, cancellation, safe text/code rendering, normalized errors, and no automatic billable retry.
- First-run setup and settings for provider connection, model, API key, session-only or encrypted-vault storage, lock/unlock, languages, theme, and demo mode.
- Multilingual response prompts, secondary-language regeneration, and RTL direction handling.
- Minimal MV3 host access for `https://openrouter.ai/*`; no content scripts or page access.
- Privacy, threat model, provider, user, troubleshooting, compliance, and release documentation.

## Verification

- Format, lint, type check, unit/component tests (33/33), source secret scan, production build, and built-package validation passed using local npm script shims.
- Playwright loaded the unpacked extension and passed two browser tests: demo-mode zero-egress behavior and a mocked OpenRouter setup/model/stream interaction. No live API call or charge was made.
- Actual v0.2.0 screenshots are in `docs/releases/v0.2.0-screenshots/`.
- ZIP inspection confirmed a Manifest V3 v0.2.0 package with only `sidePanel` and `storage` permissions and the OpenRouter origin.
- Source review covered credential storage, provider communication, and the updated trust boundaries. The vault does not protect an unlocked key or weak passphrases from offline guessing.

## Outstanding release evidence

- Dependency advisory audit could not run: the pinned pnpm wrapper could not launch its native executable under this Windows environment, npm audit requires a package-lock absent from this pnpm repository, and bootstrapping another pnpm version stalled at the registry.
- Native Chrome toolbar activation was not verified; Playwright Chromium loaded and exercised the extension page, but this environment did not provide native Chrome UI evidence.
- The requested local commit was not created because workspace permissions expose `.git` as read-only (`.git/index.lock` could not be created).
- Live OpenRouter compatibility remains unverified without an owner-provided key. Mock fixtures do not prove live account/model access.
- axe-core found no serious or critical findings in the component test. Browser-side axe injection was blocked by the extension CSP, so no browser axe result is claimed.

See [the v0.2.0 release report](../releases/v0.2.0.md) for exact commands, artifact paths, and hashes. The built extension and ZIP are in ignored `.output/` paths; no publication occurred.
