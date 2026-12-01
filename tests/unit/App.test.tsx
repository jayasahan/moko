import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import axe from "axe-core";
import { beforeEach, describe, expect, it } from "vitest";
import { App } from "../../entrypoints/sidepanel/App";
import { storageGetMock, storageSetMock } from "../setup";

const settingsKey = "moko.settings.v1";

async function continueInDemo() {
  await screen.findByRole("heading", { name: "Make moko? yours." });
  fireEvent.click(
    screen.getByRole("button", { name: "Continue in demo mode" }),
  );
  await screen.findByRole("button", { name: "Send message" });
}

describe("side panel app", () => {
  beforeEach(() => {
    storageGetMock.mockReset();
    storageSetMock.mockReset();
    storageGetMock.mockResolvedValue({});
    storageSetMock.mockResolvedValue(undefined);
  });

  it("offers first-run onboarding, demo mode and response language switching", async () => {
    render(<App />);
    expect(
      await screen.findByRole("heading", { name: "Make moko? yours." }),
    ).toBeInTheDocument();
    await continueInDemo();
    expect(screen.getByText(/zero network/i)).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Response language: English" }),
    );
    fireEvent.click(screen.getByRole("menuitemradio", { name: "தமிழ்" }));
    expect(
      screen.getByRole("button", { name: "Response language: தமிழ்" }),
    ).toBeInTheDocument();
  });

  it("has no detectable serious accessibility violations in onboarding", async () => {
    const { container } = render(<App />);
    await screen.findByRole("heading", { name: "Make moko? yours." });
    const results = await axe.run(container, {
      rules: { "color-contrast": { enabled: false } },
    });
    expect(
      results.violations.filter(
        (violation) =>
          violation.impact === "critical" || violation.impact === "serious",
      ),
    ).toEqual([]);
  });

  it("streams and stops a demo response", async () => {
    render(<App />);
    await continueInDemo();
    const input = screen.getByLabelText("Message moko?");
    fireEvent.change(input, { target: { value: "Explain context" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    expect(await screen.findByText("Explain context")).toBeInTheDocument();
    const stop = await screen.findByRole("button", { name: "Stop generation" });
    await act(() => fireEvent.click(stop));
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: "Stop generation" }),
      ).not.toBeInTheDocument(),
    );
  });

  it("does not overwrite persisted settings before hydration completes", async () => {
    let resolveSettings: ((value: Record<string, unknown>) => void) | undefined;
    storageGetMock.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveSettings = resolve;
      }),
    );
    render(<App />);
    expect(storageSetMock).not.toHaveBeenCalled();
    resolveSettings?.({ [settingsKey]: { theme: "dark", language: "si" } });
    await waitFor(() =>
      expect(storageSetMock).toHaveBeenCalledWith({
        [settingsKey]: {
          theme: "dark",
          language: "si",
          secondaryLanguage: "",
          provider: "demo",
          models: { gemini: "", openrouter: "" },
          credentialModes: { gemini: "session", openrouter: "session" },
          onboardingComplete: false,
        },
      }),
    );
  });

  it("keeps quick response-language selection session-only", async () => {
    render(<App />);
    await continueInDemo();
    await waitFor(() => expect(storageSetMock).toHaveBeenCalled());
    storageSetMock.mockClear();
    fireEvent.click(
      screen.getByRole("button", { name: "Response language: English" }),
    );
    fireEvent.click(screen.getByRole("menuitemradio", { name: "தமிழ்" }));
    expect(
      screen.getByRole("button", { name: "Response language: தமிழ்" }),
    ).toBeInTheDocument();
    expect(storageSetMock).not.toHaveBeenCalled();
  });

  it("does not submit while an input method is composing text", async () => {
    render(<App />);
    await continueInDemo();
    const input = screen.getByLabelText("Message moko?");
    fireEvent.change(input, { target: { value: "தமிழ்" } });
    fireEvent.keyDown(input, { key: "Enter", isComposing: true });
    expect(document.querySelector(".message.user")).toBeNull();
    expect(input).toHaveValue("தமிழ்");
  });
});
