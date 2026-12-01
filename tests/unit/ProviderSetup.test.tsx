import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  ProviderSetup,
  type ProviderSetupProps,
} from "../../components/settings/ProviderSetup";

const baseProps = (
  overrides: Partial<ProviderSetupProps> = {},
): ProviderSetupProps => ({
  provider: "gemini",
  models: [],
  selectedModel: "",
  primaryLanguage: "en",
  secondaryLanguage: "",
  credentialMode: "session",
  connectionState: "idle",
  configured: false,
  vaultLocked: false,
  languages: [{ id: "en", name: "English" }],
  onProviderChange: vi.fn(),
  onSaveKey: vi.fn(() => Promise.resolve()),
  onTestConnection: vi.fn(() => Promise.resolve()),
  onDiscoverModels: vi.fn(() => Promise.resolve()),
  onModelChange: vi.fn(),
  onPrimaryLanguageChange: vi.fn(),
  onSecondaryLanguageChange: vi.fn(),
  onCredentialModeChange: vi.fn(),
  onDemoMode: vi.fn(),
  onDeleteKey: vi.fn(() => Promise.resolve()),
  onLockVault: vi.fn(() => Promise.resolve()),
  ...overrides,
});

describe("provider setup", () => {
  it("recommends Gemini and links to the official AI Studio key page", () => {
    render(<ProviderSetup {...baseProps()} />);

    expect(screen.getByLabelText("AI provider")).toHaveValue("gemini");
    expect(
      screen.getByRole("option", { name: /Google Gemini.*recommended/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Get a Gemini API key/i }),
    ).toHaveAttribute("href", "https://aistudio.google.com/apikey");
  });

  it("asks the parent to switch provider without managing credentials", () => {
    const onProviderChange = vi.fn();
    const { rerender } = render(
      <ProviderSetup {...baseProps({ onProviderChange })} />,
    );
    fireEvent.change(screen.getByLabelText("Gemini API key"), {
      target: { value: "gemini-only-form-value" },
    });

    fireEvent.change(screen.getByLabelText("AI provider"), {
      target: { value: "openrouter" },
    });

    expect(onProviderChange).toHaveBeenCalledWith("openrouter");
    rerender(
      <ProviderSetup
        {...baseProps({ provider: "openrouter", onProviderChange })}
      />,
    );
    expect(screen.getByLabelText("OpenRouter API key")).toHaveValue("");
    expect(
      screen.getByRole("link", { name: /Get an OpenRouter API key/i }),
    ).toHaveAttribute("href", "https://openrouter.ai/settings/keys");
  });

  it("hides provider credentials and model controls in zero-network demo mode", () => {
    render(<ProviderSetup {...baseProps({ provider: "demo" })} />);

    expect(
      screen.getByText(/Demo mode sends no prompts to an AI provider/i),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText(/API key/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Model")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Test connection/i }),
    ).not.toBeInTheDocument();
  });
});
