import { beforeEach, describe, expect, it } from "vitest";
import {
  defaultSettings,
  loadSettings,
  saveSettings,
} from "../../lib/storage/settings";
import { storageGetMock, storageSetMock } from "../setup";

const settingsKey = "moko.settings.v1";

describe("provider-scoped settings", () => {
  beforeEach(() => {
    storageGetMock.mockReset();
    storageSetMock.mockReset();
  });

  it("recommends Gemini for a new installation", () => {
    expect(defaultSettings.provider).toBe("gemini");
    expect(defaultSettings.models).toEqual({ gemini: "", openrouter: "" });
  });

  it("preserves the selected OpenRouter provider and model during upgrade", async () => {
    storageGetMock.mockResolvedValue({
      [settingsKey]: {
        theme: "dark",
        language: "si",
        provider: "openrouter",
        model: "vendor/existing-model",
        credentialMode: "vault",
        onboardingComplete: true,
      },
    });

    await expect(loadSettings()).resolves.toMatchObject({
      provider: "openrouter",
      models: { openrouter: "vendor/existing-model", gemini: "" },
      credentialModes: { openrouter: "vault", gemini: "session" },
      onboardingComplete: true,
      theme: "dark",
      language: "si",
    });
  });

  it("keeps legacy demo users in demo mode while enabling first-run setup", async () => {
    storageGetMock.mockResolvedValue({
      [settingsKey]: { theme: "light", language: "ta" },
    });

    await expect(loadSettings()).resolves.toMatchObject({
      provider: "demo",
      onboardingComplete: false,
      theme: "light",
      language: "ta",
    });
  });

  it("persists separate model and credential mode preferences per provider", async () => {
    const updated = {
      ...defaultSettings,
      provider: "gemini" as const,
      models: {
        gemini: "models/live-gemini",
        openrouter: "vendor/saved-openrouter",
      },
      credentialModes: {
        gemini: "vault" as const,
        openrouter: "session" as const,
      },
    };
    await saveSettings(updated);

    expect(storageSetMock).toHaveBeenCalledWith({ [settingsKey]: updated });
  });
});
