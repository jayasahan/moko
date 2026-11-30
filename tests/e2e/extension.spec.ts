import { test, expect, chromium, type BrowserContext } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import path from "node:path";

let context: BrowserContext | undefined;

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
  const screenshotDirectory = path.resolve("test-results/screenshots/v0.1.0");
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
  await expect(page.getByText(/plain-language explanation/i)).toBeVisible();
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
  await expect(page.getByText(/இதோ எளிய விளக்கம்/)).toBeVisible();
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
