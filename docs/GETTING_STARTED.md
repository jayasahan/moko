# Getting started

## Development preview

moko? v0.2.0 adds an optional direct connection to OpenRouter. The extension does not include a provider key. You supply and pay for your own OpenRouter account and model usage. Demo mode remains available and makes no network requests.

Requirements: Chrome 116 or later, Node.js 22.12 or later, and pnpm 12.25.0.

1. Install dependencies with `pnpm install`.
2. Build with `pnpm build`.
3. Open `chrome://extensions`, enable Developer mode, select **Load unpacked**, and choose `.output/chrome-mv3`.
4. Select the moko? toolbar icon. On first run, choose demo mode or configure OpenRouter in Settings.
5. For a provider connection, create an API key in [OpenRouter settings](https://openrouter.ai/settings/keys), paste it into moko?, choose session storage or the encrypted local vault, and test the connection.
6. Choose a listed model or enter an OpenRouter model ID manually. Select your response language and return to the conversation.

The first network request is made only after you configure OpenRouter and send a message or test/discover models. Prompts and conversation turns are sent to OpenRouter. Read [Privacy](PRIVACY.md) and [Provider configuration](PROVIDERS.md) before connecting.

To update a development install, rebuild and select **Reload** on `chrome://extensions`. See [Troubleshooting](TROUBLESHOOTING.md) for connection and vault issues.
