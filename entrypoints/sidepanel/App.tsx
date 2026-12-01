import {
  Check,
  Clipboard,
  Globe2,
  Moon,
  Plus,
  RotateCcw,
  Send,
  Settings2,
  Square,
  Sun,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ProviderSetup,
  type ConnectionState,
} from "../../components/settings/ProviderSetup";
import { MockProvider } from "../../lib/ai/mock-provider";
import { GeminiProvider, GeminiProviderError } from "../../lib/ai/gemini";
import { OpenRouterProvider, ProviderError } from "../../lib/ai/openrouter";
import {
  CredentialVault,
  type CredentialProvider,
} from "../../lib/security/credentials";
import { safeCopyText } from "../../lib/security/text";
import {
  defaultSettings,
  loadSettings,
  saveSettings,
  type Settings as MokoSettings,
} from "../../lib/storage/settings";

type Message = Readonly<{
  id: string;
  role: "user" | "assistant";
  text: string;
  language?: string;
  replyTo?: string;
}>;

const languages = [
  { id: "en", name: "English", short: "EN" },
  { id: "si", name: "සිංහල", short: "සිං" },
  { id: "ta", name: "தமிழ்", short: "த" },
  { id: "es", name: "Español", short: "ES" },
  { id: "fr", name: "Français", short: "FR" },
  { id: "de", name: "Deutsch", short: "DE" },
  { id: "ar", name: "العربية", short: "AR" },
  { id: "ja", name: "日本語", short: "JA" },
] as const;

const welcome: Message = {
  id: "welcome",
  role: "assistant",
  text: "Ask about anything you are reading. Connect Gemini or OpenRouter in settings, or continue in demo mode.",
  language: "en",
};

const storageAdapter = (area: typeof browser.storage.local) => ({
  get: async (key: string) => (await area.get(key))[key],
  set: async (key: string, value: unknown) => area.set({ [key]: value }),
  remove: async (key: string) => area.remove(key),
});

function resolvedTheme(theme: MokoSettings["theme"]): "light" | "dark" {
  if (theme !== "system") return theme;
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function responseNodes(text: string) {
  return text
    .split(/(```[\s\S]*?```)/g)
    .filter(Boolean)
    .map((part, index) => {
      if (part.startsWith("```") && part.endsWith("```")) {
        const lines = part.slice(3, -3).replace(/^\w+\r?\n/, "");
        return (
          <pre className="response-code" key={index}>
            <code>{lines}</code>
          </pre>
        );
      }
      return <span key={index}>{part}</span>;
    });
}

function explainError(error: unknown): string {
  if (error instanceof GeminiProviderError) return error.message;
  if (error instanceof ProviderError) {
    if (error.code === "unauthorized")
      return "OpenRouter rejected this key. Check it in Settings, then test the connection again.";
    if (error.code === "rate_limited")
      return "OpenRouter rate limited this request. Wait briefly, then retry.";
    if (error.code === "unavailable")
      return "OpenRouter is temporarily unavailable. Check its status page and retry later.";
    if (error.code === "insufficient_credits")
      return "Your OpenRouter account needs credits or the key's spending limit has been reached. Check billing before retrying.";
    if (error.code === "unsupported_model")
      return "This model is unavailable for your account. Choose a different model in Settings.";
    if (error.code === "timed_out")
      return "OpenRouter did not respond in time. Check your connection and retry.";
    if (error.code === "interrupted_stream")
      return "The response ended before completion. Retry to create a new response request.";
    if (error.code === "invalid_request")
      return "The selected model or conversation is not valid. Choose another model in Settings.";
    if (error.code === "network_error")
      return "Could not reach OpenRouter. Check your internet connection and try again.";
    if (error.code === "invalid_response")
      return "OpenRouter returned an unexpected response. Try again or choose another model.";
    return "The provider could not complete the request. Check your model access and account credits.";
  }
  return "The response was interrupted. Check your connection and retry.";
}

export function App() {
  const mockProvider = useMemo(() => new MockProvider(), []);
  const vaults = useMemo(
    () => ({
      gemini: new CredentialVault({
        provider: "gemini",
        session: storageAdapter(browser.storage.session),
        persistent: storageAdapter(browser.storage.local),
      }),
      openrouter: new CredentialVault({
        provider: "openrouter",
        session: storageAdapter(browser.storage.session),
        persistent: storageAdapter(browser.storage.local),
      }),
    }),
    [],
  );
  const [settings, setSettings] = useState<MokoSettings>(defaultSettings);
  const activeProvider: CredentialProvider =
    settings.provider === "openrouter" ? "openrouter" : "gemini";
  const vault = vaults[activeProvider];
  const selectedModel = settings.models[activeProvider];
  const credentialMode = settings.credentialModes[activeProvider];
  const [settingsReady, setSettingsReady] = useState(false);
  const [configured, setConfigured] = useState(false);
  const [locked, setLocked] = useState(false);
  const [connectionState, setConnectionState] =
    useState<ConnectionState>("idle");
  const [connectionMessage, setConnectionMessage] = useState("");
  const [models, setModels] = useState<
    readonly { id: string; label: string }[]
  >([]);
  const [showSettings, setShowSettings] = useState(false);
  const [activeLanguage, setActiveLanguage] = useState("en");
  const [messages, setMessages] = useState<readonly Message[]>([welcome]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [showLanguages, setShowLanguages] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const stopRef = useRef<HTMLButtonElement>(null);
  const wasStreaming = useRef(false);

  useEffect(() => {
    void Promise.all([
      loadSettings(),
      Promise.all([
        vaults.gemini.getCredential(),
        vaults.gemini.hasPersistentVault(),
      ]),
      Promise.all([
        vaults.openrouter.getCredential(),
        vaults.openrouter.hasPersistentVault(),
      ]),
    ]).then(([saved, geminiState, openRouterState]) => {
      setSettings(saved);
      setActiveLanguage(saved.language);
      const [credential, hasVault] =
        saved.provider === "openrouter" ? openRouterState : geminiState;
      setConfigured(Boolean(credential) || hasVault);
      setLocked(hasVault && !credential);
      setShowSettings(
        !saved.onboardingComplete ||
          (saved.provider !== "demo" && hasVault && !credential),
      );
      setSettingsReady(true);
    });
  }, [vaults]);

  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const applyTheme = () => {
      document.documentElement.dataset.theme =
        settings.theme === "system"
          ? media.matches
            ? "dark"
            : "light"
          : settings.theme;
    };
    applyTheme();
    if (settings.theme === "system")
      media.addEventListener("change", applyTheme);
    if (settingsReady) void saveSettings(settings);
    return () => media.removeEventListener("change", applyTheme);
  }, [settings, settingsReady]);

  useEffect(() => {
    endRef.current?.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
      block: "end",
    });
  }, [messages]);

  useEffect(() => {
    if (streaming) {
      stopRef.current?.focus();
      wasStreaming.current = true;
    } else if (wasStreaming.current) {
      inputRef.current?.focus();
      wasStreaming.current = false;
    }
  }, [streaming]);

  const credential = useCallback(
    async (provider: CredentialProvider = activeProvider) => {
      const selectedVault = vaults[provider];
      const key = await selectedVault.getCredential();
      if (!key)
        throw new Error(
          `Open Settings and unlock your ${provider === "gemini" ? "Gemini" : "OpenRouter"} key first.`,
        );
      return key;
    },
    [activeProvider, vaults],
  );

  const saveKey = async (
    key: string,
    mode: "session" | "vault",
    passphrase?: string,
  ) => {
    if (mode === "vault") {
      if (!passphrase)
        throw new Error("Enter a vault passphrase of at least 8 characters.");
      await vault.savePersistent(key, passphrase);
    } else await vault.saveSession(key);
    setConfigured(true);
    setLocked(false);
    setSettings((current) => ({
      ...current,
      credentialModes: { ...current.credentialModes, [activeProvider]: mode },
    }));
    setConnectionMessage(
      `Key saved locally. It is sent only to ${activeProvider === "gemini" ? "Google Gemini" : "OpenRouter"} when you test or send a prompt.`,
    );
  };

  const testConnection = async (temporaryKey?: string) => {
    setConnectionState("testing");
    setConnectionMessage("");
    try {
      const key = temporaryKey?.trim() || (await credential());
      const provider =
        activeProvider === "gemini"
          ? new GeminiProvider(key)
          : new OpenRouterProvider(key);
      const found = await provider.listModels(new AbortController().signal);
      setModels(found);
      setConnectionState("connected");
      setConnectionMessage(`Connected. ${found.length} models available.`);
      if (!selectedModel && found[0])
        setSettings((current) => ({
          ...current,
          models: { ...current.models, [activeProvider]: found[0]!.id },
        }));
    } catch (error) {
      setConnectionState("error");
      setConnectionMessage(explainError(error));
    }
  };

  const discoverModels = async () => {
    try {
      const key = await credential();
      const provider =
        activeProvider === "gemini"
          ? new GeminiProvider(key)
          : new OpenRouterProvider(key);
      setModels(await provider.listModels(new AbortController().signal));
      setConnectionMessage("Model list refreshed.");
    } catch (error) {
      setConnectionState("error");
      setConnectionMessage(explainError(error));
    }
  };

  const generate = useCallback(
    async (prompt: string, forcedLanguage?: string, regenerateId?: string) => {
      const cleaned = prompt.trim();
      if (!cleaned || streaming) return;
      const language = forcedLanguage ?? activeLanguage;
      const requestId = crypto.randomUUID();
      const assistantId = crypto.randomUUID();
      const regenerated = messages.find(
        (message) => message.id === regenerateId,
      );
      const history: { role: "user" | "assistant"; content: string }[] =
        messages
          .filter(
            (message) =>
              message.id !== "welcome" &&
              message.text &&
              message.id !== regenerateId &&
              message.id !== regenerated?.replyTo,
          )
          .map((message) => ({ role: message.role, content: message.text }));
      history.push({ role: "user", content: cleaned });
      const languageName =
        languages.find((item) => item.id === language)?.name ?? language;
      const secondaryName = languages.find(
        (item) => item.id === settings.secondaryLanguage,
      )?.name;
      const system = `Explain clearly and naturally in ${languageName}. Preserve the meaning and do not translate word-for-word.${secondaryName ? ` The user also has ${secondaryName} available as a response language.` : ""}`;
      setMessages((current) => [
        ...current,
        { id: requestId, role: "user", text: cleaned },
        {
          id: assistantId,
          role: "assistant",
          text: "",
          language,
          replyTo: requestId,
        },
      ]);
      setInput("");
      setStreaming(true);
      const abortController = new AbortController();
      controller.current = abortController;
      try {
        if (settings.provider === "demo") {
          for await (const event of mockProvider.stream(
            { requestId, prompt: cleaned, language },
            abortController.signal,
          )) {
            if (event.type === "delta")
              setMessages((current) =>
                current.map((item) =>
                  item.id === assistantId
                    ? { ...item, text: item.text + event.text }
                    : item,
                ),
              );
          }
        } else {
          const key = await credential();
          const provider =
            settings.provider === "gemini"
              ? new GeminiProvider(key, fetch, settings.models.gemini)
              : new OpenRouterProvider(key, fetch, settings.models.openrouter);
          for await (const event of provider.streamConversation(
            {
              requestId,
              model: selectedModel,
              messages: [{ role: "system", content: system }, ...history],
            },
            abortController.signal,
          )) {
            if (event.type === "delta")
              setMessages((current) =>
                current.map((item) =>
                  item.id === assistantId
                    ? { ...item, text: item.text + event.text }
                    : item,
                ),
              );
          }
        }
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError"))
          setMessages((current) =>
            current.map((item) =>
              item.id === assistantId
                ? { ...item, text: explainError(error) }
                : item,
            ),
          );
      } finally {
        controller.current = null;
        setStreaming(false);
      }
    },
    [
      activeLanguage,
      credential,
      messages,
      mockProvider,
      settings.models,
      selectedModel,
      settings.provider,
      settings.secondaryLanguage,
      streaming,
    ],
  );

  const cycleTheme = () =>
    setSettings((current) => ({
      ...current,
      theme:
        current.theme === "light"
          ? "dark"
          : current.theme === "dark"
            ? "system"
            : "light",
    }));
  const copy = async (message: Message) => {
    await navigator.clipboard.writeText(safeCopyText(message.text));
    setCopied(message.id);
    window.setTimeout(() => setCopied(null), 1200);
  };
  const resetConversation = () => {
    controller.current?.abort();
    setMessages([welcome]);
  };
  const useDemo = () => {
    setSettings((current) => ({
      ...current,
      provider: "demo",
      onboardingComplete: true,
    }));
    setShowSettings(false);
  };
  const finishSetup = () => {
    setSettings((current) => ({ ...current, onboardingComplete: true }));
    setShowSettings(false);
  };

  if (!settingsReady)
    return (
      <main className="shell" aria-busy="true">
        <p className="loading-label">Loading moko?</p>
      </main>
    );

  if (showSettings)
    return (
      <main className="shell settings-shell">
        <header className="topbar">
          <span />
          <a className="brand" href="#conversation">
            moko<span>?</span>
          </a>
          <button
            className="icon-button"
            onClick={cycleTheme}
            aria-label={`Theme: ${settings.theme}`}
          >
            {resolvedTheme(settings.theme) === "dark" ? (
              <Moon size={18} />
            ) : (
              <Sun size={18} />
            )}
          </button>
        </header>
        <div className="settings-content">
          <ProviderSetup
            provider={settings.provider}
            models={models}
            selectedModel={selectedModel}
            primaryLanguage={settings.language}
            secondaryLanguage={settings.secondaryLanguage}
            credentialMode={credentialMode}
            connectionState={locked ? "error" : connectionState}
            connectionMessage={
              locked
                ? "Vault locked. Unlock it to continue using the saved key."
                : connectionMessage
            }
            configured={configured}
            vaultLocked={locked}
            languages={languages.map(({ id, name }) => ({ id, name }))}
            onProviderChange={(provider) => {
              setSettings((current) => ({ ...current, provider }));
              setConnectionState("idle");
              setConnectionMessage("");
              setModels([]);
              if (provider !== "demo") {
                const target = vaults[provider];
                void Promise.all([
                  target.getCredential(),
                  target.hasPersistentVault(),
                ]).then(([savedKey, hasVault]) => {
                  setConfigured(Boolean(savedKey) || hasVault);
                  setLocked(hasVault && !savedKey);
                });
              } else {
                setConfigured(false);
                setLocked(false);
              }
            }}
            onSaveKey={saveKey}
            onTestConnection={testConnection}
            onDiscoverModels={discoverModels}
            onModelChange={(model) =>
              setSettings((current) => ({
                ...current,
                models: { ...current.models, [activeProvider]: model },
              }))
            }
            onPrimaryLanguageChange={(language) => {
              setActiveLanguage(language);
              setSettings((current) => ({ ...current, language }));
            }}
            onSecondaryLanguageChange={(secondaryLanguage) =>
              setSettings((current) => ({ ...current, secondaryLanguage }))
            }
            onCredentialModeChange={(credentialMode) =>
              setSettings((current) => ({
                ...current,
                credentialModes: {
                  ...current.credentialModes,
                  [activeProvider]: credentialMode,
                },
              }))
            }
            onDemoMode={useDemo}
            onDeleteKey={async () => {
              await vault.delete();
              setConfigured(false);
              setLocked(false);
              setConnectionState("idle");
              setConnectionMessage("Saved provider key deleted.");
            }}
            onLockVault={async () => {
              await vault.lock();
              setLocked(true);
              setConnectionMessage(
                `Vault locked. Unlock it to use ${activeProvider === "gemini" ? "Gemini" : "OpenRouter"} again.`,
              );
            }}
            onUnlockVault={async (passphrase) => {
              await vault.unlock(passphrase);
              setLocked(false);
              setConnectionMessage(
                "Vault unlocked for this extension session.",
              );
            }}
          />
          {settings.onboardingComplete ? (
            <button
              className="setup-button secondary"
              onClick={() => setShowSettings(false)}
            >
              Back to conversation
            </button>
          ) : configured && !locked && connectionState === "connected" ? (
            <button className="setup-button" onClick={finishSetup}>
              Start using moko?
            </button>
          ) : null}
        </div>
      </main>
    );

  return (
    <main className="shell">
      <header className="topbar">
        <span aria-hidden="true" />
        <a className="brand" href="#conversation" aria-label="moko? home">
          moko<span>?</span>
        </a>
        <div className="topbar-actions">
          <button
            className="icon-button"
            onClick={() => setShowSettings(true)}
            aria-label="Settings"
          >
            <Settings2 size={18} />
          </button>
          <button
            className="icon-button"
            onClick={cycleTheme}
            aria-label={`Theme: ${settings.theme}`}
          >
            {resolvedTheme(settings.theme) === "dark" ? (
              <Moon size={18} />
            ) : (
              <Sun size={18} />
            )}
          </button>
        </div>
      </header>
      <section className="utility-row" aria-label="Conversation controls">
        <button className="new-chat" onClick={resetConversation} type="button">
          <Plus size={15} /> New conversation
        </button>
        <div className="language-wrap">
          <button
            className="language-button"
            onClick={() => setShowLanguages((value) => !value)}
            aria-expanded={showLanguages}
            aria-haspopup="menu"
            aria-label={`Response language: ${languages.find((language) => language.id === activeLanguage)?.name}`}
            type="button"
          >
            <Globe2 size={15} />
            {
              languages.find((language) => language.id === activeLanguage)
                ?.short
            }
          </button>
          {showLanguages ? (
            <div
              className="language-menu"
              role="menu"
              aria-label="Response language"
            >
              {languages.map((language) => (
                <button
                  role="menuitemradio"
                  aria-checked={activeLanguage === language.id}
                  key={language.id}
                  onClick={() => {
                    setActiveLanguage(language.id);
                    setShowLanguages(false);
                  }}
                  type="button"
                >
                  <span>{language.name}</span>
                  {activeLanguage === language.id ? <Check size={14} /> : null}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </section>
      <section id="conversation" className="conversation" aria-busy={streaming}>
        <div className="intro">
          <p className="eyebrow">READ WITH CLARITY</p>
          <h1>
            Your browser.
            <br />
            Your AI.
            <br />
            <em>Your language.</em>
          </h1>
          <p>Private-by-design explanations, right beside the page.</p>
          <div className="privacy-chip">
            <span aria-hidden="true" />
            {settings.provider === "demo"
              ? "DEMO · ZERO NETWORK"
              : `${settings.provider === "gemini" ? "GEMINI" : "OPENROUTER"} · ${selectedModel || "MODEL NOT SET"}`}
          </div>
          {settings.provider === "openrouter" ? (
            <p className="transmission-note">
              When you send a message, its text and conversation history go to
              OpenRouter and the selected model.
            </p>
          ) : null}
        </div>
        <div className="messages">
          {messages.map((message) => (
            <article className={`message ${message.role}`} key={message.id}>
              <div className="message-label">
                {message.role === "assistant" ? "moko?" : "YOU"}
              </div>
              <div
                className="message-content"
                lang={
                  message.role === "assistant" ? message.language : undefined
                }
                dir="auto"
              >
                {message.text ? (
                  responseNodes(message.text)
                ) : (
                  <span className="typing" aria-hidden="true">
                    ● ● ●
                  </span>
                )}
              </div>
              {message.role === "assistant" &&
              message.id !== "welcome" &&
              message.text ? (
                <div className="message-actions">
                  <button onClick={() => void copy(message)} type="button">
                    {copied === message.id ? (
                      <Check size={14} />
                    ) : (
                      <Clipboard size={14} />
                    )}
                    {copied === message.id ? "Copied" : "Copy"}
                  </button>
                  <button
                    onClick={() => {
                      const prior = messages.find(
                        (item) => item.id === message.replyTo,
                      );
                      if (prior)
                        void generate(prior.text, undefined, message.id);
                    }}
                    disabled={streaming}
                    type="button"
                  >
                    <RotateCcw size={14} /> Regenerate
                  </button>
                  {settings.secondaryLanguage ? (
                    <button
                      onClick={() => {
                        const prior = messages.find(
                          (item) => item.id === message.replyTo,
                        );
                        if (prior)
                          void generate(
                            prior.text,
                            settings.secondaryLanguage,
                            message.id,
                          );
                      }}
                      disabled={streaming}
                      type="button"
                    >
                      In{" "}
                      {
                        languages.find(
                          (item) => item.id === settings.secondaryLanguage,
                        )?.name
                      }
                    </button>
                  ) : null}
                </div>
              ) : null}
            </article>
          ))}
          <div ref={endRef} />
        </div>
      </section>
      <footer className="composer-wrap">
        <div className="composer">
          <label htmlFor="prompt" className="sr-only">
            Message moko?
          </label>
          <textarea
            ref={inputRef}
            id="prompt"
            value={input}
            onChange={(event) => setInput(event.target.value.slice(0, 8000))}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();
                void generate(input);
              }
            }}
            rows={1}
            placeholder="Ask moko? anything…"
            disabled={streaming || (settings.provider !== "demo" && locked)}
          />
          {streaming ? (
            <button
              ref={stopRef}
              className="send-button stop"
              onClick={() => controller.current?.abort()}
              aria-label="Stop generation"
              type="button"
            >
              <Square size={16} fill="currentColor" />
            </button>
          ) : (
            <button
              className="send-button"
              onClick={() => void generate(input)}
              disabled={
                !input.trim() || (settings.provider !== "demo" && locked)
              }
              aria-label="Send message"
              type="button"
            >
              <Send size={17} />
            </button>
          )}
        </div>
        <div className="composer-meta">
          <span>
            <i />
            {settings.provider === "demo"
              ? "Demo mode · moko? demo"
              : `${settings.provider === "gemini" ? "Gemini" : "OpenRouter"} · ${selectedModel || "choose a model"}`}
          </span>
          <button onClick={resetConversation} type="button">
            <Trash2 size={13} /> Clear
          </button>
        </div>
        <div className="sr-only" role="status" aria-live="polite">
          {streaming
            ? "Generating response. Use Stop generation to cancel."
            : "Ready."}
        </div>
      </footer>
    </main>
  );
}
