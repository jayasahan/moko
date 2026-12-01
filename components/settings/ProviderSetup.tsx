import { useState, type FormEvent } from "react";
import { ExternalLink, KeyRound, RefreshCw, ShieldCheck } from "lucide-react";
import "./provider-setup.css";

export type ExplanationLanguage = Readonly<{ id: string; name: string }>;
export type ProviderId = "gemini" | "openrouter" | "demo";
export type CredentialMode = "session" | "vault";
export type ConnectionState = "idle" | "testing" | "connected" | "error";

export type ProviderSetupProps = Readonly<{
  provider: ProviderId;
  models: readonly Readonly<{ id: string; label: string }>[];
  selectedModel: string;
  primaryLanguage: string;
  secondaryLanguage: string;
  credentialMode: CredentialMode;
  connectionState: ConnectionState;
  connectionMessage?: string;
  configured: boolean;
  vaultLocked: boolean;
  languages: readonly ExplanationLanguage[];
  onProviderChange: (provider: ProviderId) => void;
  onSaveKey: (
    key: string,
    mode: CredentialMode,
    passphrase?: string,
  ) => Promise<void>;
  onTestConnection: (key?: string) => Promise<void>;
  onDiscoverModels: () => Promise<void>;
  onModelChange: (modelId: string) => void;
  onPrimaryLanguageChange: (language: string) => void;
  onSecondaryLanguageChange: (language: string) => void;
  onCredentialModeChange: (mode: CredentialMode) => void;
  onDemoMode: () => void;
  onDeleteKey: () => Promise<void>;
  onLockVault: () => Promise<void>;
  onUnlockVault?: (passphrase: string) => Promise<void>;
}>;

/** Provider setup UI. Credential persistence and encryption stay in the trusted host layer. */
export function ProviderSetup(props: ProviderSetupProps) {
  const [key, setKey] = useState("");
  const [passphrase, setPassphrase] = useState("");
  const [busy, setBusy] = useState(false);
  const [replacing, setReplacing] = useState(false);
  const [actionError, setActionError] = useState("");
  const isDemo = props.provider === "demo";
  const providerName =
    props.provider === "gemini" ? "Google Gemini" : "OpenRouter";
  const keyLabel =
    props.provider === "gemini" ? "Gemini API key" : "OpenRouter API key";
  const keyUrl =
    props.provider === "gemini"
      ? "https://aistudio.google.com/apikey"
      : "https://openrouter.ai/settings/keys";
  const providerDetail =
    props.provider === "gemini"
      ? "Gemini Developer API · Google AI Studio"
      : "One account · many models";

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setActionError("");
    try {
      await action();
    } catch {
      setActionError(
        "That change could not be saved. Check the settings and try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  const save = (event: FormEvent) => {
    event.preventDefault();
    const cleanKey = key.trim();
    if (
      !cleanKey ||
      (props.credentialMode === "vault" && passphrase.length < 8)
    )
      return;
    void run(async () => {
      await props.onSaveKey(
        cleanKey,
        props.credentialMode,
        props.credentialMode === "vault" ? passphrase : undefined,
      );
      setKey("");
      setPassphrase("");
      setReplacing(false);
    });
  };

  const connectionLabel = {
    idle: "NOT SET UP",
    testing: "TESTING",
    connected: "CONNECTED",
    error: "CHECK CONNECTION",
  }[props.connectionState];

  const changeProvider = (provider: ProviderId) => {
    setKey("");
    setPassphrase("");
    setReplacing(false);
    setActionError("");
    props.onProviderChange(provider);
  };

  return (
    <section className="provider-setup" aria-labelledby="provider-title">
      <p className="setup-kicker">YOUR AI CONNECTION</p>
      <h1 id="provider-title">Make moko? yours.</h1>
      <p className="setup-lede">
        {isDemo
          ? "Demo mode sends no prompts to an AI provider. Choose Gemini or OpenRouter whenever you are ready."
          : props.provider === "gemini"
            ? "Connect Google's Gemini Developer API with a key from AI Studio. Submitted prompts go directly from this extension to Google."
            : "Connect OpenRouter to choose from many AI models. Submitted prompts go directly from this extension to OpenRouter."}
      </p>

      <div className="setup-field provider-choice">
        <label htmlFor="ai-provider">AI provider</label>
        <select
          id="ai-provider"
          value={props.provider}
          disabled={busy || props.connectionState === "testing"}
          onChange={(event) => {
            const next = event.target.value;
            if (next === "gemini" || next === "openrouter" || next === "demo")
              changeProvider(next);
          }}
        >
          <option value="gemini">Google Gemini · recommended</option>
          <option value="openrouter">OpenRouter</option>
          <option value="demo">Demo mode · zero network</option>
        </select>
      </div>

      <div
        className="setup-provider"
        aria-label={`Selected provider: ${isDemo ? "Demo mode" : providerName}`}
      >
        <span className="provider-mark" aria-hidden="true">
          {props.provider === "gemini"
            ? "G"
            : props.provider === "openrouter"
              ? "O"
              : "·"}
        </span>
        <span className="provider-name">
          <strong>{isDemo ? "Local demo" : providerName}</strong>
          <small>{isDemo ? "No provider connection" : providerDetail}</small>
        </span>
        <span
          className={`connection-state ${isDemo ? "connected" : props.connectionState}`}
          role="status"
          aria-live="polite"
        >
          {isDemo ? "ZERO NETWORK" : connectionLabel}
        </span>
      </div>

      {!isDemo ? (
        <form onSubmit={save} className="setup-form">
          {!props.configured || replacing ? (
            <div className="key-entry">
              <label htmlFor="provider-api-key">
                {props.configured ? "Replacement API key" : keyLabel}
              </label>
              <input
                id="provider-api-key"
                type="password"
                autoComplete="new-password"
                value={key}
                onChange={(event) => setKey(event.target.value)}
                placeholder="Paste your API key"
                spellCheck={false}
                required
              />
              <a href={keyUrl} target="_blank" rel="noreferrer">
                {props.provider === "gemini"
                  ? "Get a Gemini API key"
                  : "Get an OpenRouter API key"}{" "}
                <ExternalLink size={13} aria-hidden="true" />
              </a>
            </div>
          ) : (
            <div className="key-saved">
              <KeyRound size={16} aria-hidden="true" />
              <span>
                <strong>Key saved for {providerName}</strong>
                <small>Secret value is hidden</small>
              </span>
              <button
                className="text-button"
                type="button"
                onClick={() => setReplacing(true)}
              >
                Replace
              </button>
            </div>
          )}

          {props.credentialMode === "vault" &&
          (!props.configured || replacing) ? (
            <div className="passphrase-entry">
              <label htmlFor="vault-passphrase">
                Vault passphrase <span>(8 characters minimum)</span>
              </label>
              <input
                id="vault-passphrase"
                type="password"
                autoComplete={
                  props.configured ? "current-password" : "new-password"
                }
                value={passphrase}
                onChange={(event) => setPassphrase(event.target.value)}
                minLength={8}
                placeholder="Use a passphrase you can remember"
              />
            </div>
          ) : null}

          {props.configured &&
          props.credentialMode === "vault" &&
          props.onUnlockVault &&
          props.vaultLocked ? (
            <div className="unlock-row">
              <label htmlFor="vault-unlock">Unlock local vault</label>
              <div className="model-row">
                <input
                  id="vault-unlock"
                  type="password"
                  autoComplete="current-password"
                  value={passphrase}
                  onChange={(event) => setPassphrase(event.target.value)}
                  placeholder="Vault passphrase"
                />
                <button
                  type="button"
                  className="setup-button secondary"
                  disabled={busy || !passphrase}
                  onClick={() =>
                    void run(
                      () =>
                        props.onUnlockVault?.(passphrase) ?? Promise.resolve(),
                    )
                  }
                >
                  Unlock
                </button>
              </div>
            </div>
          ) : null}

          <fieldset
            className="credential-choice"
            disabled={busy || (props.configured && !replacing)}
          >
            <legend>When should moko? remember this key?</legend>
            <label className="credential-option">
              <input
                type="radio"
                name="credential-mode"
                checked={props.credentialMode === "session"}
                onChange={() => props.onCredentialModeChange("session")}
              />
              <span>
                <strong>This browser session</strong>
                <small>Cleared when Chrome closes</small>
              </span>
            </label>
            <label className="credential-option">
              <input
                type="radio"
                name="credential-mode"
                checked={props.credentialMode === "vault"}
                onChange={() => props.onCredentialModeChange("vault")}
              />
              <span>
                <strong>Encrypted local vault</strong>
                <small>Saved encrypted; unlock with a passphrase</small>
              </span>
            </label>
          </fieldset>
          <p className="security-note">
            <ShieldCheck size={14} aria-hidden="true" />
            <span>
              The vault encrypts the saved key on this device. While unlocked,
              the extension can use it. This does not protect against a
              compromised browser or device.
            </span>
          </p>
          <p className="security-note credential-exposure-note">
            <ShieldCheck size={14} aria-hidden="true" />
            <span>
              {props.provider === "gemini"
                ? "Google recommends keeping Gemini keys server-side for production. This direct extension connection keeps the key in your browser profile, where a compromised extension or device could access it. Restrict the key to the Gemini API and set usage limits in Google AI Studio where available."
                : "This direct extension connection keeps the key in your browser profile, where a compromised extension or device could access it. Apply the provider's available key restrictions and usage limits."}
            </span>
          </p>
          {props.configured && !replacing ? (
            <p className="storage-change-note">
              To change how this key is stored, replace it and choose a new
              mode.
            </p>
          ) : null}
          {!props.configured || replacing ? (
            <div className="save-row">
              <button
                className="setup-button"
                type="submit"
                disabled={
                  busy ||
                  !key.trim() ||
                  (props.credentialMode === "vault" && passphrase.length < 8)
                }
              >
                {busy
                  ? "Saving…"
                  : props.configured
                    ? "Save replacement key"
                    : "Save key"}
              </button>
              {replacing ? (
                <button
                  className="text-button"
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setReplacing(false);
                    setKey("");
                  }}
                >
                  Cancel
                </button>
              ) : null}
            </div>
          ) : null}
        </form>
      ) : (
        <div className="demo-provider-note" role="status">
          Demo responses are generated locally. No API key, prompt, or
          conversation is sent to a provider.
        </div>
      )}

      {!isDemo ? (
        <div className="setup-actions">
          <button
            className="setup-button secondary"
            type="button"
            disabled={busy || !props.configured}
            onClick={() =>
              void run(() => props.onTestConnection(key || undefined))
            }
          >
            <span className="button-icon">
              <RefreshCw size={14} aria-hidden="true" />
            </span>
            {props.connectionState === "testing"
              ? "Testing…"
              : "Test connection"}
          </button>
          {props.configured ? (
            <button
              className="text-button danger"
              type="button"
              disabled={busy}
              onClick={() => void run(props.onDeleteKey)}
            >
              Delete key
            </button>
          ) : null}
          {props.configured &&
          props.credentialMode === "vault" &&
          !props.vaultLocked ? (
            <button
              className="text-button"
              type="button"
              disabled={busy}
              onClick={() => void run(props.onLockVault)}
            >
              Lock vault
            </button>
          ) : null}
        </div>
      ) : null}
      {props.connectionMessage || actionError ? (
        <p
          className={`connection-message ${actionError ? "error" : props.connectionState}`}
          role="status"
        >
          {actionError || props.connectionMessage}
        </p>
      ) : null}

      {!isDemo ? (
        <div className="setup-field">
          <label htmlFor="model-choice">Model</label>
          <div className="model-row">
            <select
              id="model-choice"
              value={props.selectedModel}
              onChange={(event) => props.onModelChange(event.target.value)}
            >
              {props.models.length === 0 ? (
                <option value={props.selectedModel}>
                  {props.selectedModel || "Enter a model ID"}
                </option>
              ) : null}
              {props.models.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.label}
                </option>
              ))}
            </select>
            <button
              className="setup-button secondary"
              type="button"
              disabled={busy || !props.configured}
              onClick={() => void run(props.onDiscoverModels)}
            >
              Refresh models
            </button>
          </div>
          <label className="sr-label" htmlFor="manual-model">
            Or enter a model ID
          </label>
          <input
            id="manual-model"
            value={
              props.models.some((model) => model.id === props.selectedModel)
                ? ""
                : props.selectedModel
            }
            onChange={(event) => props.onModelChange(event.target.value)}
            placeholder={
              props.provider === "gemini"
                ? "Enter a Gemini model ID"
                : "For example: provider/model-name"
            }
          />
        </div>
      ) : null}

      <div className="language-grid">
        <div className="setup-field">
          <label htmlFor="primary-language">Primary response language</label>
          <select
            id="primary-language"
            value={props.primaryLanguage}
            onChange={(event) =>
              props.onPrimaryLanguageChange(event.target.value)
            }
          >
            {props.languages.map((language) => (
              <option key={language.id} value={language.id}>
                {language.name}
              </option>
            ))}
          </select>
        </div>
        <div className="setup-field">
          <label htmlFor="secondary-language">Also available (optional)</label>
          <select
            id="secondary-language"
            value={props.secondaryLanguage}
            onChange={(event) =>
              props.onSecondaryLanguageChange(event.target.value)
            }
          >
            <option value="">None</option>
            {props.languages.map((language) => (
              <option key={language.id} value={language.id}>
                {language.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {!isDemo ? (
        <button
          className="text-button demo-button"
          type="button"
          onClick={props.onDemoMode}
        >
          Continue in demo mode
        </button>
      ) : null}
    </section>
  );
}
