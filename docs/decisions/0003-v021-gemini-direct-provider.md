# ADR 0003: add direct Gemini BYOK with explicit client-risk disclosure

Date: 2026-12-02. Status: accepted for v0.2.1.

v0.2.1 adds Google's Gemini Developer API as a direct provider alongside OpenRouter and local demo mode. Requests use a fixed Google HTTPS origin, `x-goog-api-key`, model discovery, and streamed Interactions API requests with `store:false`. Each provider has a separate credential slot and model preference; keys are not migrated when providers change.

Google recommends server-side key handling for production applications. This extension accepts a user-provided key and holds it in the browser runtime while requests run, so the feature carries client-side credential exposure risk. The setup and privacy documentation disclose that risk and do not claim that at-rest encryption protects an unlocked key. The `store:false` request option asks for stateless interaction handling but does not promise that Google receives no data or makes no service-side processing/retention.

The feature is supported as a user-initiated development-preview provider, with live account/browser compatibility remaining separate from mocked test evidence. Any future gateway or change in credential/data flow requires a fresh privacy and threat-model review.
