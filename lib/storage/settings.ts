export type ThemeMode = "light" | "dark" | "system";

export type Settings = Readonly<{
  theme: ThemeMode;
  language: string;
  secondaryLanguage: string;
  provider: "demo" | "openrouter" | "gemini";
  models: Readonly<{ gemini: string; openrouter: string }>;
  credentialModes: Readonly<{
    gemini: "session" | "vault";
    openrouter: "session" | "vault";
  }>;
  onboardingComplete: boolean;
}>;

const defaults: Settings = {
  theme: "system",
  language: "en",
  secondaryLanguage: "",
  provider: "gemini",
  models: { gemini: "", openrouter: "" },
  credentialModes: { gemini: "session", openrouter: "session" },
  onboardingComplete: false,
};
const key = "moko.settings.v1";

export async function loadSettings(): Promise<Settings> {
  const stored = await browser.storage.local.get(key);
  const value = stored[key] as
    | (Partial<Settings> & { model?: unknown; credentialMode?: unknown })
    | undefined;
  const storedProvider = value?.provider;
  const provider =
    storedProvider === "gemini" || storedProvider === "openrouter"
      ? storedProvider
      : storedProvider === "demo" || value
        ? "demo"
        : defaults.provider;
  const rawModels = value?.models as Partial<Settings["models"]> | undefined;
  const rawModes = value?.credentialModes as
    Partial<Settings["credentialModes"]> | undefined;
  const legacyMode = value?.credentialMode;
  return {
    theme:
      value?.theme === "light" || value?.theme === "dark"
        ? value.theme
        : "system",
    language: typeof value?.language === "string" ? value.language : "en",
    secondaryLanguage:
      typeof value?.secondaryLanguage === "string"
        ? value.secondaryLanguage
        : "",
    provider,
    models: {
      gemini: typeof rawModels?.gemini === "string" ? rawModels.gemini : "",
      openrouter:
        typeof rawModels?.openrouter === "string"
          ? rawModels.openrouter
          : provider === "openrouter" && typeof value?.model === "string"
            ? value.model
            : "",
    },
    credentialModes: {
      gemini:
        rawModes?.gemini === "vault" || rawModes?.gemini === "session"
          ? rawModes.gemini
          : provider === "gemini" && legacyMode === "vault"
            ? "vault"
            : "session",
      openrouter:
        rawModes?.openrouter === "vault" || rawModes?.openrouter === "session"
          ? rawModes.openrouter
          : provider === "openrouter" && legacyMode === "vault"
            ? "vault"
            : "session",
    },
    onboardingComplete: value?.onboardingComplete === true,
  };
}

export async function saveSettings(settings: Settings): Promise<void> {
  await browser.storage.local.set({ [key]: settings });
}

export { defaults as defaultSettings };
