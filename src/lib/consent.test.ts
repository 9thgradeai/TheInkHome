import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  CONSENT_STORAGE_KEY,
  DEFAULT_CONSENT,
  clearConsent,
  readConsent,
  saveConsent,
} from "./consent";

const store = new Map<string, string>();

beforeEach(() => {
  store.clear();
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
      removeItem: (key: string) => store.delete(key),
    },
    dispatchEvent: vi.fn(),
  });
  vi.stubGlobal("CustomEvent", class extends Event {
    detail: unknown;
    constructor(type: string, init?: { detail?: unknown }) {
      super(type);
      this.detail = init?.detail;
    }
  });
});

describe("consent", () => {
  it("returns null before a choice is made", () => {
    expect(readConsent()).toBeNull();
  });

  it("defaults optional categories to off", () => {
    expect(DEFAULT_CONSENT.analytics).toBe(false);
    expect(DEFAULT_CONSENT.marketing).toBe(false);
  });

  it("persists analytics consent with a timestamp", () => {
    const saved = saveConsent({ analytics: true, marketing: false });
    expect(saved.analytics).toBe(true);
    expect(saved.marketing).toBe(false);
    expect(saved.updatedAt).toBeTruthy();
    expect(readConsent()?.analytics).toBe(true);
  });

  it("rejects malformed or old records instead of assuming consent", () => {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, "not-json");
    expect(readConsent()).toBeNull();
    window.localStorage.setItem(
      CONSENT_STORAGE_KEY,
      JSON.stringify({ necessary: true, analytics: true, marketing: true, version: 0 }),
    );
    expect(readConsent()).toBeNull();
  });

  it("clears the stored choice", () => {
    saveConsent({ analytics: true, marketing: true });
    clearConsent();
    expect(readConsent()).toBeNull();
  });
});
