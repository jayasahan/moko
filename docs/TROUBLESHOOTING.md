# Troubleshooting

- **Side panel does not open:** confirm Chrome 116+, reload the extension at `chrome://extensions`, then use the moko? toolbar icon.
- **Provider reports an authentication error:** check that the key is active and belongs to the selected provider account. Replace it in Settings if necessary. Do not send the key to support or paste it into chat.
- **Model is unavailable:** refresh the model list or check the exact model ID and availability in your provider account. Choose another model yourself; moko? does not switch automatically.
- **Insufficient credits or billing error:** review the selected provider account's billing and limits. moko? cannot add credits or change account settings.
- **Rate limit or provider outage:** wait and retry once the provider is available. A retry can make a new billable request; do not repeatedly submit if the first request may still be processing.
- **Connection or network error:** check that you are online and that your network permits HTTPS requests to `openrouter.ai` or `generativelanguage.googleapis.com`, depending on the selected provider. Demo mode remains available without a provider connection.
- **Encrypted vault will not unlock:** verify the passphrase. moko? cannot recover a forgotten passphrase. Delete the vault and save a replacement key if you can reissue it from your provider.
- **Key is unavailable after restarting Chrome:** session credentials are cleared at browser-session end. Use the encrypted vault if you want local persistence, and unlock it after restart.
- **Theme or language did not persist:** check that Chrome extension storage has not been cleared, then reopen the panel.
- **Sinhala or Tamil glyphs look wrong:** use an OS/browser with appropriate Unicode fonts; moko? does not fetch fonts remotely.
- **Updating:** rebuild and select **Reload** on `chrome://extensions`.

Provider tests in the automated suite use deterministic fixtures. They verify request parsing and error handling, not live account/browser compatibility, current model availability, billing, or provider uptime. Google's guidance recommends server-side key handling; direct extension use carries client credential exposure risk. See [Provider configuration](PROVIDERS.md) and [Privacy](PRIVACY.md).
