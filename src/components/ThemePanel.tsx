import { useEffect, useRef, type CSSProperties, type RefObject } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Moon, RotateCcw, Sparkles, Sun, X } from "lucide-react";
import { EASE, PANEL_SPRING, PILL_SPRING } from "../lib/motion";
import {
  NIGHT_SURFACE,
  PAPER_PALETTES,
  contrastGrade,
  contrastRatio,
  type PaperPalette,
  type ThemeName,
} from "../lib/theme";

interface ThemePanelProps {
  open: boolean;
  theme: ThemeName;
  palette: PaperPalette;
  triggerRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  onThemeChange: (theme: ThemeName) => void;
  onPaletteChange: (palette: PaperPalette) => void;
}

const MODES: readonly { id: ThemeName; label: string; icon: typeof Sun }[] = [
  { id: "paper", label: "Paper", icon: Sun },
  { id: "night", label: "Night", icon: Moon },
];

const SWATCH_ITEM = {
  hidden: { opacity: 0, y: 12, scale: 0.96 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.45, ease: EASE } },
} as const;

export default function ThemePanel({
  open,
  theme,
  palette,
  triggerRef,
  onClose,
  onThemeChange,
  onPaletteChange,
}: ThemePanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    closeRef.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        triggerRef.current?.focus();
        return;
      }
      if (event.key !== "Tab") return;

      const nodes = panelRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
      );
      if (!nodes?.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      onClose();
    };

    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open, onClose, triggerRef]);

  const active = PAPER_PALETTES.find((option) => option.id === palette) ?? PAPER_PALETTES[0];
  const surface = theme === "night" ? NIGHT_SURFACE : active;
  const ratio = contrastRatio(surface.ink, surface.paper);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={panelRef}
          role="dialog"
          aria-label="Appearance settings"
          className="theme-panel"
          initial={{ opacity: 0, y: -12, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.97, transition: { duration: 0.16, ease: EASE } }}
          transition={PANEL_SPRING}
        >
          <div className="theme-panel__content">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-accent-ink">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  Appearance
                </span>
                <h2 className="mt-1.5 font-display text-[23px] font-semibold leading-none text-ink">
                  Set the mood
                </h2>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={() => {
                  onClose();
                  triggerRef.current?.focus();
                }}
                aria-label="Close appearance settings"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line text-ink-soft transition-colors hover:border-ink hover:text-ink"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div
              role="group"
              aria-label="Reading theme"
              className="mt-4 grid grid-cols-2 gap-1 rounded-full border border-line bg-sunken/60 p-1"
            >
              {MODES.map(({ id, label, icon: Icon }) => {
                const selected = theme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onThemeChange(id)}
                    aria-pressed={selected}
                    className={`relative flex items-center justify-center gap-2 rounded-full px-3 py-2 text-xs font-semibold transition-colors ${
                      selected ? "text-ink" : "text-ink-soft hover:text-ink"
                    }`}
                  >
                    {selected && (
                      <motion.span
                        layoutId="appearance-mode-pill"
                        aria-hidden="true"
                        transition={PILL_SPRING}
                        className="absolute inset-0 rounded-full bg-raised shadow-[0_1px_3px_rgba(0,0,0,0.08)]"
                      />
                    )}
                    <Icon className="relative h-3.5 w-3.5" aria-hidden="true" />
                    <span className="relative">{label}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-soft">
                  Paper palettes
                </h3>
                <button
                  type="button"
                  onClick={() => onPaletteChange("parchment")}
                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-ink-faint transition-colors hover:text-accent-ink"
                >
                  <RotateCcw className="h-2.5 w-2.5" aria-hidden="true" />
                  Reset
                </button>
              </div>

              <motion.div
                className="palette-grid mt-2.5"
                initial="hidden"
                animate="show"
                variants={{
                  hidden: {},
                  show: { transition: { staggerChildren: 0.045, delayChildren: 0.08 } },
                }}
              >
                {PAPER_PALETTES.map((option) => {
                  const selected = palette === option.id;
                  return (
                    <motion.button
                      key={option.id}
                      type="button"
                      variants={SWATCH_ITEM}
                      whileHover={{ y: -3 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => onPaletteChange(option.id)}
                      aria-pressed={selected}
                      title={option.note}
                      className="palette-swatch"
                      data-active={selected}
                      style={
                        {
                          "--sw-paper": option.paper,
                          "--sw-raised": option.raised,
                          "--sw-ink": option.ink,
                          "--sw-accent": option.accent,
                        } as CSSProperties
                      }
                    >
                      <span className="palette-swatch__page" aria-hidden="true">
                        <span className="palette-swatch__line" />
                        <span className="palette-swatch__line" />
                        <span className="palette-swatch__line" />
                        <span className="palette-swatch__accent" />
                      </span>
                      <span className="palette-swatch__name">{option.name}</span>
                      {selected && (
                        <motion.span
                          aria-hidden="true"
                          initial={{ scale: 0, rotate: -30 }}
                          animate={{ scale: 1, rotate: 0 }}
                          transition={{ type: "spring", stiffness: 520, damping: 26 }}
                          className="palette-swatch__check"
                        >
                          <Check className="h-2.5 w-2.5" strokeWidth={3} />
                        </motion.span>
                      )}
                    </motion.button>
                  );
                })}
              </motion.div>
            </div>

            <div className="mt-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-soft">
                  Live preview
                </h3>
                <span className="contrast-badge" title="WCAG body-text contrast">
                  {ratio.toFixed(1)}:1 · {contrastGrade(ratio)}
                </span>
              </div>
              <motion.div
                key={`${theme}:${palette}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: EASE }}
                className="theme-preview mt-2.5"
              >
                <span className="relative text-[9px] font-semibold uppercase tracking-[0.2em] text-accent-ink">
                  The Ink Home
                </span>
                <p className="relative mt-1 font-display text-[17px] font-semibold leading-tight text-ink">
                  Notes on the quiet art of reading
                </p>
                <span className="relative mt-2 block h-[3px] w-3/5 rounded-full bg-ink/25" />
                <span className="relative mt-1.5 block h-[3px] w-4/5 rounded-full bg-ink/15" />
                <span
                  className="relative mt-3 inline-flex rounded-full bg-ink px-2.5 py-1 text-[10px] font-semibold"
                  style={{ color: "var(--on-ink)" }}
                >
                  Continue reading →
                </span>
              </motion.div>
            </div>

            <p className="mt-4 flex items-center gap-2 border-t border-line pt-3 text-[10px] text-ink-faint">
              <span className="h-1.5 w-1.5 rounded-full bg-accent shadow-[0_0_0_3px_var(--accent-soft)]" />
              Saved on this device · applied instantly
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
