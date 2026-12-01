# Getting started

## Development preview

moko? v0.2.1 supports direct Google Gemini and OpenRouter connections. The extension does not include a provider key. You supply your own key and pay for account/model usage. Demo mode remains available and makes no network requests. Google recommends keeping production Gemini keys server-side; when you connect directly from this extension, the key is available to the extension while requests run.

Requirements: Chrome 116 or later, Node.js 22.12 or later, and pnpm 12.25.0.

1. Install dependencies with `pnpm install`.
2. Build with `pnpm build`.
3. Open `chrome://extensions`, enable Developer mode, select **Load unpacked**, and choose `.output/chrome-mv3`.
4. Select the moko? toolbar icon. On first run, choose demo mode or configure OpenRouter in Settings.
5. In Settings, choose Google Gemini or OpenRouter. Create a key in [Google AI Studio](https://aistudio.google.com/apikey) or [OpenRouter settings](https://openrouter.ai/settings/keys), paste it into moko?, choose session storage or the encrypted local vault, and test the connection.
6. Choose a listed model or enter its provider model ID manually. Select your response language and return to the conversation.

The first network request is made only after you configure a live provider and send a message or test/discover models. Prompts and conversation turns go directly to that provider. Gemini chat uses Google's Interactions API with `store:false`; this setting does not mean Google receives no data. Read [Privacy](PRIVACY.md) and [Provider configuration](PROVIDERS.md) before connecting.

To update a development install, rebuild and select **Reload** on `chrome://extensions`. See [Troubleshooting](TROUBLESHOOTING.md) for connection and vault issues.
