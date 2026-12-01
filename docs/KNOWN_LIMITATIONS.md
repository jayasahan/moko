# Known limitations — v0.2.1

- Gemini and OpenRouter requests are made directly from the extension. Google recommends server-side handling of Gemini API keys; the extension-held key is exposed to the browser runtime while in use.
- Automated provider tests use mocks and do not prove live account, model, CORS, billing, retention, or browser compatibility.
- Gemini's `store:false` request option asks for stateless interaction handling; it is not a no-data-transmission or no-retention guarantee.
- No selected-text capture, webpage reading, floating button, context menu, or site permissions are implemented.
- Chat history is in side-panel memory and is intentionally not retained by moko?.
- Chrome/Chromium side-panel behavior is targeted; cross-browser behavior and native Chrome toolbar activation require separate verification.
- The intended license and legal identity remain subject to owner confirmation. LICENSE/NOTICE still contain copyright holder/year placeholders.
- See the versioned release report for exact dependency, browser, accessibility, package, and provider evidence or limitations.
