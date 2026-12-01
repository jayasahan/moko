export type ThemeMode = "light" | "dark" | "system";

export type Settings = Readonly<{
  theme: ThemeMode;
  language: string;
  secondaryLanguage: string;
  provider: "demo" | "openrouter";
  model: string;
  credentialMode: "session" | "vault";
  onboardingComplete: boolean;
}>;

const defaults: Settings = {
  theme: "system",
  language: "en",
  secondaryLanguage: "",
  provider: "demo",
  model: "",
  credentialMode: "session",
  onboardingComplete: false,
};
const key = "moko.settings.v1";

export async function loadSettings(): Promise<Settings> {
  const stored = await browser.storage.local.get(key);
  const value = stored[key] as Partial<Settings> | undefined;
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
    provider: value?.provider === "openrouter" ? "openrouter" : "demo",
    model: typeof value?.model === "string" ? value.model : "",
    credentialMode: value?.credentialMode === "vault" ? "vault" : "session",
    onboardingComplete: value?.onboardingComplete === true,
  };
}

export async function saveSettings(settings: Settings): Promise<void> {
  await browser.storage.local.set({ [key]: settings });
}

export { defaults as defaultSettings };
