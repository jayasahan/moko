# Troubleshooting

- **Side panel does not open:** confirm Chrome 116+, reload the extension on `chrome://extensions`, then select the toolbar icon again.
- **Theme or language does not persist:** check that extension storage has not been cleared; reload the side panel.
- **Demo response stops:** select Retry or send the prompt again. Stop intentionally cancels generation.
- **Sinhala/Tamil looks wrong:** use an OS/browser with suitable Unicode fonts; moko? includes system Noto fallbacks but does not remotely fetch fonts.
- **Updating:** rebuild, then select Reload on `chrome://extensions`.
- **Remove saved data:** remove the extension or clear its storage from Chrome's extension details. v0.1.0 stores no credentials or page content.

Invalid keys, credits, rate limits, models, vault locking, provider outages, and site permissions do not apply until those features ship; future guides must add tested steps rather than speculative advice.
