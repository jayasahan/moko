# Changelog

## 0.2.1 — 2026-12-02

- Added direct Google Gemini Developer API support, including model discovery and streaming Interactions API requests with `store:false`.
- Added separate Gemini and OpenRouter provider selections, model preferences, and credential slots alongside local demo mode.
- Added Gemini host access and CSP origin, plus provider-specific setup, privacy, threat-model, testing, and troubleshooting guidance.
- Added Gemini mocked browser coverage and v0.2.1 package evidence. Automated checks passed; live Gemini compatibility and dependency advisory audit remain unverified/unavailable as recorded in the [release report](docs/releases/v0.2.1.md).

## 0.2.0 — 2026-12-02

- Added the OpenRouter provider adapter with model discovery and streaming chat; live compatibility still requires separate verification.
- Added session credentials and a passphrase-encrypted local vault.
- Added provider setup/onboarding UI, persisted settings, conversation integration, and credential/provider tests.
- Updated the documentation for provider transmission, credential limitations and the v0.2.0 development-preview scope.

Verification and packaging evidence are recorded in [the v0.2.0 report](docs/releases/v0.2.0.md).

## 0.1.0 — 2026-11-30

- Established the repository-local agent and skill environment.
- Added WXT/React Manifest V3 architecture and a native side panel.
- Added the Swiss-brutalist design system, light/dark/system themes, and responsive panel UI.
- Added local zero-network mock streaming, cancellation, retry, copy, clear, and English/Sinhala/Tamil switching.
- Added typed runtime boundaries, security controls, tests, CI, compliance research, and release documentation.
