---
name: moko-provider-integration
description: Add or update a moko? AI provider adapter, model discovery, streaming, cancellation, retries, and normalized errors.
---

# moko? provider integration

Use current first-party provider documentation. Record authentication mode, browser compatibility, model-list support, streaming format, cancellation, rate-limit headers, and troubleshooting URL in `docs/PROVIDERS.md`.

Implement behind `AiProvider`; never silently change provider, model, endpoint, or billing behavior. Retry only pre-response transient failures with bounded jitter and `Retry-After`. Redact secrets and raw sensitive bodies. Mock tests prove protocol handling, not live provider compatibility; label evidence accordingly.
