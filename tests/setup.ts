import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

afterEach(() => {
  cleanup();
});

export const storageGetMock = vi.fn(() => Promise.resolve({}));
export const storageSetMock = vi.fn(() => Promise.resolve());
export const sessionGetMock = vi.fn(() => Promise.resolve({}));
export const sessionSetMock = vi.fn(() => Promise.resolve());
export const storageRemoveMock = vi.fn(() => Promise.resolve());

Object.defineProperty(globalThis, "browser", {
  configurable: true,
  value: {
    storage: {
      local: {
        get: storageGetMock,
        set: storageSetMock,
        remove: storageRemoveMock,
        setAccessLevel: vi.fn(() => Promise.resolve()),
      },
      session: {
        get: sessionGetMock,
        set: sessionSetMock,
        remove: storageRemoveMock,
        setAccessLevel: vi.fn(() => Promise.resolve()),
      },
    },
  },
});

Object.defineProperty(globalThis, "matchMedia", {
  configurable: true,
  value: vi.fn(() => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })),
});

Object.defineProperty(Element.prototype, "scrollIntoView", {
  configurable: true,
  value: vi.fn(),
});

Object.defineProperty(navigator, "clipboard", {
  configurable: true,
  value: { writeText: vi.fn(() => Promise.resolve()) },
});

Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
  configurable: true,
  value: vi.fn(() => null),
});
