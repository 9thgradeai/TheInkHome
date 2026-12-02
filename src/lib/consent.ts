/**
 * Cookie/consent state for optional browser storage.
 *
 * Strictly necessary storage (theme, saved stories, drafts, this consent
 * record) always works. Analytics and marketing only run after an explicit
 * choice. The record is versioned so a future category change can re-prompt
 * instead of silently inheriting an old decision.
 */

export const CONSENT_STORAGE_KEY = "the-ink-home:consent:v1";
export const CONSENT_VERSION = 1;
export const CONSENT_CHANGE_EVENT = "ink:consent-change";
export const OPEN_CONSENT_EVENT = "ink:open-consent";

export type OptionalConsent = "analytics" | "marketing";

export interface ConsentPreferences {
  necessary: true;
  analytics: boolean;
  marketing: boolean;
  /** ISO timestamp of the choice, or null before the first choice. */
  updatedAt: string | null;
  version: number;
}

export const DEFAULT_CONSENT: ConsentPreferences = {
  necessary: true,
  analytics: false,
  marketing: false,
  updatedAt: null,
  version: CONSENT_VERSION,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** Reads and validates the stored record. Returns null when no valid choice exists. */
export function readConsent(): ConsentPreferences | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return null;
    if (parsed.version !== CONSENT_VERSION) return null;
    if (typeof parsed.analytics !== "boolean" || typeof parsed.marketing !== "boolean") return null;
    return {
      necessary: true,
      analytics: parsed.analytics,
      marketing: parsed.marketing,
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : null,
      version: CONSENT_VERSION,
    };
  } catch {
    return null;
  }
}

export function hasConsent(category: OptionalConsent): boolean {
  const prefs = readConsent();
  return prefs ? prefs[category] === true : false;
}

/** Persists a choice and notifies listeners. Returns the saved record. */
export function saveConsent(
  choice: Pick<ConsentPreferences, "analytics" | "marketing">,
): ConsentPreferences {
  const prefs: ConsentPreferences = {
    necessary: true,
    analytics: choice.analytics === true,
    marketing: choice.marketing === true,
    updatedAt: new Date().toISOString(),
    version: CONSENT_VERSION,
  };
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    /* storage unavailable: the choice still applies for this page view */
  }
  window.dispatchEvent(new CustomEvent<ConsentPreferences>(CONSENT_CHANGE_EVENT, { detail: prefs }));
  return prefs;
}

/** Removes the stored record and notifies listeners. */
export function clearConsent(): void {
  try {
    window.localStorage.removeItem(CONSENT_STORAGE_KEY);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent(CONSENT_CHANGE_EVENT, { detail: null }));
}

/** Opens the preferences panel from anywhere (e.g. the footer link). */
export function openConsentPreferences(): void {
  window.dispatchEvent(new Event(OPEN_CONSENT_EVENT));
}
