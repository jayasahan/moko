export type ThemeMode = "light" | "dark" | "system";

export type Settings = Readonly<{
  theme: ThemeMode;
  language: "en" | "si" | "ta";
}>;

const defaults: Settings = { theme: "system", language: "en" };
const key = "moko.settings.v1";

export async function loadSettings(): Promise<Settings> {
  const stored = await browser.storage.local.get(key);
  const value = stored[key] as Partial<Settings> | undefined;
  return {
    theme:
      value?.theme === "light" || value?.theme === "dark"
        ? value.theme
        : "system",
    language:
      value?.language === "si" || value?.language === "ta"
        ? value.language
        : "en",
  };
}

export async function saveSettings(settings: Settings): Promise<void> {
  await browser.storage.local.set({ [key]: settings });
}

export { defaults as defaultSettings };
