import { test, expect, chromium, type BrowserContext } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import path from "node:path";

let context: BrowserContext | undefined;

declare global {
  interface Window {
    __providerCalls?: string[];
  }
}

test.beforeAll(async () => {
  const extensionPath = path.resolve(".output/chrome-mv3");
  context = await chromium.launchPersistentContext("", {
    // Branded Chrome removed the side-load flags used by extension automation.
    // Playwright's bundled Chromium retains them and exercises the same MV3 build.
    channel: "chromium",
    headless: true,
    args: [
      `--disable-extensions-except=${extensionPath}`,
      `--load-extension=${extensionPath}`,
    ],
  });
});

test.afterAll(async () => {
  await context?.close();
});

test("loads the unpacked extension page and observes extension-context network egress", async () => {
  if (!context) throw new Error("Extension browser context did not launch");
  let serviceWorker = context.serviceWorkers()[0];
  serviceWorker ??= await context.waitForEvent("serviceworker");
  const extensionId = new URL(serviceWorker.url()).host;
  const page = await context.newPage();
  const screenshotDirectory = path.resolve("docs/releases/v0.2.1-screenshots");
  await mkdir(screenshotDirectory, { recursive: true });
  const unexpectedRequests: string[] = [];
  context.on("request", (request) => {
    const url = new URL(request.url());
    if (url.protocol !== "chrome-extension:" && url.protocol !== "data:")
      unexpectedRequests.push(request.url());
  });
  await page.goto(`chrome-extension://${extensionId}/sidepanel.html`);
  await page.setViewportSize({ width: 360, height: 900 });
  await expect(
    page.getByRole("heading", { name: "Make moko? yours." }),
  ).toBeVisible();
  await page.screenshot({
    path: path.join(screenshotDirectory, "onboarding.png"),
  });
  await page.getByRole("button", { name: "Continue in demo mode" }).click();
  await expect(
    page.getByRole("heading", { name: /your browser/i }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Theme: system" }).click();
  await expect(
    page.getByRole("button", { name: "Theme: light" }),
  ).toBeVisible();
  await page.screenshot({
    path: path.join(screenshotDirectory, "sidepanel-light-narrow.png"),
  });

  await page.getByLabel("Message moko?").fill("Explain this phrase");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Explain this phrase")).toBeVisible();
  await expect(
    page.locator(".message.assistant").nth(1).locator(".message-content"),
  ).toContainText("plain-language explanation");
  await expect(
    page.getByRole("button", { name: "Stop generation" }),
  ).toBeHidden();
  await page.locator(".conversation").evaluate((element) => {
    element.scrollTo(0, element.scrollHeight);
  });
  await page.screenshot({
    path: path.join(screenshotDirectory, "mock-conversation.png"),
  });

  await page
    .getByRole("button", { name: "Response language: English" })
    .click();
  await page.getByRole("menuitemradio", { name: "தமிழ்" }).click();
  await page.getByLabel("Message moko?").fill("இந்த கருத்தை விளக்கவும்");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(
    page.locator(".message.assistant").nth(2).locator(".message-content"),
  ).toContainText("இதோ எளிய விளக்கம்");
  await expect(
    page.getByRole("button", { name: "Stop generation" }),
  ).toBeHidden();
  await page.locator(".conversation").evaluate((element) => {
    element.scrollTo(0, element.scrollHeight);
  });
  await page.screenshot({
    path: path.join(screenshotDirectory, "language-tamil.png"),
  });

  await page.getByRole("button", { name: "Theme: light" }).click();
  await expect(page.getByRole("button", { name: "Theme: dark" })).toBeVisible();
  await page.locator(".conversation").evaluate((element) => {
    element.scrollTo(0, 0);
  });
  await page.screenshot({
    path: path.join(screenshotDirectory, "sidepanel-dark-narrow.png"),
  });

  await page.setViewportSize({ width: 640, height: 900 });
  await page.locator(".conversation").evaluate((element) => {
    element.scrollTo(0, 0);
  });
  await page.screenshot({
    path: path.join(screenshotDirectory, "sidepanel-dark-wide.png"),
  });
  expect(unexpectedRequests).toEqual([]);
});

test("sends chat only to the selected OpenRouter origin using a mocked fixture", async () => {
  if (!context) throw new Error("Extension browser context did not launch");
  const serviceWorker = context.serviceWorkers()[0];
  if (!serviceWorker) throw new Error("Extension service worker is missing");
  const extensionId = new URL(serviceWorker.url()).host;
  const page = await context.newPage();
  await page.setViewportSize({ width: 360, height: 900 });
  await page.addInitScript(() => {
    window.__providerCalls = [];
    window.fetch = (input, init) => {
      const address =
        typeof input === "string"
          ? input
          : input instanceof URL
            ? input.href
            : input.url;
      const url = new URL(address);
      if (url.origin !== "https://openrouter.ai") {
        return Promise.reject(
          new Error("Unexpected network request in provider fixture"),
        );
      }
      const method = (init?.method ?? "GET").toUpperCase();
      window.__providerCalls?.push(`${method} ${url.pathname}`);
      if (method === "GET") {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: [{ id: "fixture/model", name: "Fixture model" }],
            }),
            {
              headers: { "content-type": "application/json" },
            },
          ),
        );
      }
      return Promise.resolve(
        new Response(
          'data: {"choices":[{"delta":{"content":"Mocked provider response"}}]}\n\ndata: [DONE]\n\n',
          {
            headers: { "content-type": "text/event-stream" },
          },
        ),
      );
    };
  });
  await page.goto(`chrome-extension://${extensionId}/sidepanel.html`);
  await page.setViewportSize({ width: 360, height: 900 });
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByLabel("AI provider").selectOption("openrouter");
  await page.getByLabel("OpenRouter API key").fill("fixture-provider-token");
  await page.getByRole("button", { name: "Save key" }).click();
  await page.getByRole("button", { name: /Test connection/ }).click();
  await expect(page.getByText("Connected. 1 models available.")).toBeVisible();
  await page.locator("#model-choice").selectOption("fixture/model");
  await page.getByRole("button", { name: "Back to conversation" }).click();
  await page.getByLabel("Message moko?").fill("Explain a test fixture");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Mocked provider response")).toBeVisible();
  await page.screenshot({
    path: path.resolve(
      "docs/releases/v0.2.1-screenshots/openrouter-mocked-conversation.png",
    ),
  });
  const providerRequests = await page.evaluate(
    () => window.__providerCalls ?? [],
  );
  await page.close();

  expect(providerRequests).toEqual([
    "GET /api/v1/models",
    "POST /api/v1/chat/completions",
  ]);
});

test("sends Gemini setup and chat only to Google's fixed API origin", async () => {
  if (!context) throw new Error("Extension browser context did not launch");
  const serviceWorker = context.serviceWorkers()[0];
  if (!serviceWorker) throw new Error("Extension service worker is missing");
  const extensionId = new URL(serviceWorker.url()).host;
  const page = await context.newPage();
  await page.addInitScript(() => {
    window.__providerCalls = [];
    window.fetch = (input, init) => {
      const address =
        typeof input === "string"
          ? input
          : input instanceof URL
            ? input.href
            : input.url;
      const url = new URL(address);
      if (url.origin !== "https://generativelanguage.googleapis.com")
        return Promise.reject(
          new Error("Unexpected network request in Gemini fixture"),
        );
      const method = (init?.method ?? "GET").toUpperCase();
      window.__providerCalls?.push(`${method} ${url.pathname}`);
      if (method === "GET")
        return Promise.resolve(
          new Response(
            JSON.stringify({
              models: [
                {
                  name: "models/gemini-fixture",
                  displayName: "Gemini fixture",
                  supportedGenerationMethods: ["interactions"],
                },
              ],
            }),
            { headers: { "content-type": "application/json" } },
          ),
        );
      return Promise.resolve(
        new Response(
          'data: {"event_type":"step.delta","delta":{"type":"text","text":"Mocked Gemini response"}}\n\ndata: {"event_type":"interaction.completed","interaction":{"status":"completed"}}\n\n',
          { headers: { "content-type": "text/event-stream" } },
        ),
      );
    };
  });
  await page.goto(`chrome-extension://${extensionId}/sidepanel.html`);
  await page.setViewportSize({ width: 360, height: 900 });
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByLabel("AI provider").selectOption("gemini");
  await page.getByLabel("Gemini API key").fill("fixture-gemini-token");
  await page.getByRole("button", { name: "Save key" }).click();
  await page.getByRole("button", { name: /Test connection/ }).click();
  await expect(page.getByText("Connected. 1 models available.")).toBeVisible();
  await page.locator("#model-choice").selectOption("gemini-fixture");
  await page.getByRole("button", { name: "Back to conversation" }).click();
  await page.getByLabel("Message moko?").fill("Explain a Gemini fixture");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Mocked Gemini response")).toBeVisible();
  await page.locator(".conversation").evaluate((element) => {
    element.scrollTo(0, element.scrollHeight);
  });
  await page.screenshot({
    path: path.resolve(
      "docs/releases/v0.2.1-screenshots/gemini-mocked-conversation.png",
    ),
  });
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByLabel("AI provider").selectOption("openrouter");
  await expect(page.getByText("Key saved for OpenRouter")).toBeVisible();
  await expect(page.locator("#model-choice")).toHaveValue("fixture/model");
  await page.getByLabel("AI provider").selectOption("gemini");
  await expect(page.getByText("Key saved for Google Gemini")).toBeVisible();
  await expect(page.locator("#model-choice")).toHaveValue("gemini-fixture");
  const calls = await page.evaluate(() => window.__providerCalls ?? []);
  await page.close();
  expect(calls).toEqual(["GET /v1beta/models", "POST /v1beta/interactions"]);
});
