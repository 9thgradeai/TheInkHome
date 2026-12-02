import { useCallback, useEffect, useRef, useState } from "react";
import { Cookie, ShieldCheck, X } from "lucide-react";
import {
  OPEN_CONSENT_EVENT,
  readConsent,
  saveConsent,
  type ConsentPreferences,
} from "../lib/consent";
import { useNavigate } from "../router";

type Panel = "banner" | "preferences" | null;

/**
 * Privacy-conscious consent surface.
 *
 * The banner is informational; the preference dialog is the only modal. No
 * optional script is rendered until the stored choice allows it (see App.tsx).
 */
export default function CookieConsent() {
  const navigate = useNavigate();
  const [stored, setStored] = useState<ConsentPreferences | null>(() => readConsent());
  const [panel, setPanel] = useState<Panel>(() => (readConsent() ? null : "banner"));
  const [draft, setDraft] = useState({
    analytics: stored?.analytics ?? false,
    marketing: stored?.marketing ?? false,
  });
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onOpen = () => {
      const current = readConsent();
      setStored(current);
      setDraft({
        analytics: current?.analytics ?? false,
        marketing: current?.marketing ?? false,
      });
      setPanel("preferences");
    };
    window.addEventListener(OPEN_CONSENT_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (panel !== "preferences") return;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPanel(null);
        return;
      }
      if (event.key !== "Tab") return;
      const node = dialogRef.current;
      if (!node) return;
      const focusables = Array.from(
        node.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.offsetParent !== null);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [panel]);

  const apply = useCallback((choice: { analytics: boolean; marketing: boolean }) => {
    const saved = saveConsent(choice);
    setStored(saved);
    setPanel(null);
  }, []);

  if (panel === null) return null;

  if (panel === "banner") {
    return (
      <section
        aria-label="Cookie preferences"
        className="fixed inset-x-4 bottom-20 z-[1200] rounded-2xl border border-line bg-raised p-5 shadow-[var(--shadow-raise)] sm:bottom-6 sm:left-6 sm:right-auto sm:max-w-md"
      >
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent-ink">
            <Cookie className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-base font-semibold text-ink">A note on cookies</h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-ink-soft" id="consent-summary">
              Essential storage remembers your reading list, drafts and appearance. With your
              permission we also use privacy-friendly analytics to see which essays are read. No
              marketing or advertising cookies are active today.
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => apply({ analytics: true, marketing: true })} className="btn btn-solid">
            Accept All
          </button>
          <button type="button" onClick={() => apply({ analytics: false, marketing: false })} className="btn btn-outline">
            Reject Optional
          </button>
          <button
            type="button"
            onClick={() => {
              setDraft({ analytics: stored?.analytics ?? false, marketing: stored?.marketing ?? false });
              setPanel("preferences");
            }}
            className="btn btn-quiet"
          >
            Customize Preferences
          </button>
        </div>
        <p className="mt-3 text-[11.5px] leading-relaxed text-ink-faint">
          Read the{" "}
          <button
            type="button"
            onClick={() => {
              setPanel(null);
              navigate("/privacy");
            }}
            className="underline decoration-accent underline-offset-2 hover:text-ink"
          >
            privacy policy
          </button>
          . Essential storage is always on.
        </p>
      </section>
    );
  }

  return (
    <div className="fixed inset-0 z-[1300] flex items-end justify-center bg-ink/50 p-4 backdrop-blur-sm sm:items-center">
      <button
        type="button"
        aria-label="Close cookie preferences"
        className="absolute inset-0 cursor-default"
        onClick={() => setPanel(null)}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="consent-title"
        aria-describedby="consent-description"
        className="relative w-full max-w-lg rounded-2xl border border-line bg-raised p-6 shadow-[var(--shadow-raise)]"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Your choice
            </p>
            <h2 id="consent-title" className="mt-2 font-display text-xl font-semibold text-ink">
              Cookie preferences
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={() => setPanel(null)}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-ink-faint transition-colors hover:bg-sunken hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p id="consent-description" className="mt-3 text-[13.5px] leading-relaxed text-ink-soft">
          Choose what this browser may store. Essential storage keeps your reading list, drafts,
          appearance and this decision on your device.
        </p>

        <ul className="mt-5 space-y-3">
          <li className="rounded-xl border border-line bg-sunken px-4 py-3.5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[14px] font-semibold text-ink">Strictly necessary</p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-ink-soft">
                  Theme, saved/liked stories, Desk drafts and your consent record. Always active;
                  nothing is sent to a server.
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-ink/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-soft">
                Always on
              </span>
            </div>
          </li>

          <li className="rounded-xl border border-line px-4 py-3.5">
            <label className="flex cursor-pointer items-start justify-between gap-4">
              <span>
                <span className="block text-[14px] font-semibold text-ink">Analytics</span>
                <span className="mt-1 block text-[12.5px] leading-relaxed text-ink-soft">
                  Vercel Analytics records aggregate page views and Web Vitals without cookies or
                  cross-site tracking. Off until you opt in.
                </span>
              </span>
              <input
                type="checkbox"
                checked={draft.analytics}
                onChange={(event) => setDraft((current) => ({ ...current, analytics: event.target.checked }))}
                className="mt-1 h-5 w-5 shrink-0 accent-[var(--accent)]"
              />
            </label>
          </li>

          <li className="rounded-xl border border-line px-4 py-3.5">
            <label className="flex cursor-pointer items-start justify-between gap-4">
              <span>
                <span className="block text-[14px] font-semibold text-ink">Marketing</span>
                <span className="mt-1 block text-[12.5px] leading-relaxed text-ink-soft">
                  No marketing or advertising tools are integrated today. This preference is saved
                  so the site remains explicit if one is added.
                </span>
              </span>
              <input
                type="checkbox"
                checked={draft.marketing}
                onChange={(event) => setDraft((current) => ({ ...current, marketing: event.target.checked }))}
                className="mt-1 h-5 w-5 shrink-0 accent-[var(--accent)]"
              />
            </label>
          </li>
        </ul>

        <div className="mt-6 flex flex-wrap gap-2">
          <button type="button" onClick={() => apply({ analytics: true, marketing: true })} className="btn btn-solid">
            Accept All
          </button>
          <button type="button" onClick={() => apply({ analytics: false, marketing: false })} className="btn btn-outline">
            Reject Optional
          </button>
          <button type="button" onClick={() => apply(draft)} className="btn btn-accent">
            Save my choices
          </button>
        </div>
      </div>
    </div>
  );
}
