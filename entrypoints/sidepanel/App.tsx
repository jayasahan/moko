import {
  Check,
  Clipboard,
  Globe2,
  Moon,
  Plus,
  RotateCcw,
  Send,
  Square,
  Sun,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MockProvider } from "../../lib/ai/mock-provider";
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
  language?: MokoSettings["language"];
  replyTo?: string;
}>;

const languages = [
  { id: "en", label: "English", short: "EN" },
  { id: "si", label: "සිංහල", short: "සිං" },
  { id: "ta", label: "தமிழ்", short: "த" },
] as const;

const welcome: Message = {
  id: "welcome",
  role: "assistant",
  text: "Ask about anything you are reading. This foundation build uses a local demo response and sends nothing to the internet.",
  language: "en",
};

function resolvedTheme(theme: MokoSettings["theme"]): "light" | "dark" {
  if (theme !== "system") return theme;
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function App() {
  const provider = useMemo(() => new MockProvider(), []);
  const [settings, setSettings] = useState<MokoSettings>(defaultSettings);
  const [settingsReady, setSettingsReady] = useState(false);
  const [activeLanguage, setActiveLanguage] =
    useState<MokoSettings["language"]>("en");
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
    void loadSettings().then((storedSettings) => {
      setSettings(storedSettings);
      setActiveLanguage(storedSettings.language);
      setSettingsReady(true);
    });
  }, []);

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

  const generate = useCallback(
    async (prompt: string) => {
      const cleaned = prompt.trim();
      if (!cleaned || streaming) return;
      const requestId = crypto.randomUUID();
      const assistantId = crypto.randomUUID();
      setMessages((current) => [
        ...current,
        { id: requestId, role: "user", text: cleaned },
        {
          id: assistantId,
          role: "assistant",
          text: "",
          language: activeLanguage,
          replyTo: requestId,
        },
      ]);
      setInput("");
      setStreaming(true);
      const abortController = new AbortController();
      controller.current = abortController;
      try {
        for await (const event of provider.stream(
          { requestId, prompt: cleaned, language: activeLanguage },
          abortController.signal,
        )) {
          if (event.type === "delta") {
            setMessages((current) =>
              current.map((message) =>
                message.id === assistantId
                  ? { ...message, text: message.text + event.text }
                  : message,
              ),
            );
          }
        }
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          setMessages((current) =>
            current.map((message) =>
              message.id === assistantId
                ? {
                    ...message,
                    text: "The demo response could not be generated. Please retry.",
                  }
                : message,
            ),
          );
        }
      } finally {
        controller.current = null;
        setStreaming(false);
      }
    },
    [activeLanguage, provider, streaming],
  );

  const cycleTheme = () => {
    setSettings((current) => ({
      ...current,
      theme:
        current.theme === "light"
          ? "dark"
          : current.theme === "dark"
            ? "system"
            : "light",
    }));
  };

  const copy = async (message: Message) => {
    await navigator.clipboard.writeText(safeCopyText(message.text));
    setCopied(message.id);
    window.setTimeout(() => setCopied(null), 1200);
  };

  const resetConversation = () => {
    controller.current?.abort();
    setMessages([welcome]);
  };

  const retry = (message: Message) => {
    const prompt = messages.find(
      (candidate) => candidate.id === message.replyTo,
    );
    if (prompt) void generate(prompt.text);
  };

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
            aria-label={`Response language: ${languages.find((language) => language.id === activeLanguage)?.label}`}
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
                  <span>{language.label}</span>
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
            <span aria-hidden="true" /> DEMO · ZERO NETWORK
          </div>
        </div>

        <div className="messages">
          {messages.map((message) => (
            <article className={`message ${message.role}`} key={message.id}>
              <div className="message-label">
                {message.role === "assistant" ? "moko?" : "YOU"}
              </div>
              <p
                lang={
                  message.role === "assistant" ? message.language : undefined
                }
              >
                {message.text || (
                  <span className="typing" aria-hidden="true">
                    ● ● ●
                  </span>
                )}
              </p>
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
                    onClick={() => retry(message)}
                    disabled={streaming}
                    type="button"
                  >
                    <RotateCcw size={14} /> Retry
                  </button>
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
            disabled={streaming}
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
              disabled={!input.trim()}
              aria-label="Send message"
              type="button"
            >
              <Send size={17} />
            </button>
          )}
        </div>
        <div className="composer-meta">
          <span>
            <i /> Demo mode · moko? demo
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
