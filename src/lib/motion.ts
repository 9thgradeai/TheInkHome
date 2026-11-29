import { useEffect, useRef } from "react";

/**
 * The product's motion vocabulary.
 *
 * One easing family (a fast start that settles gently) is shared by every
 * entrance, transition and micro-interaction so the whole site feels like a
 * single hand is animating it. Kept in one module so durations and curves
 * never drift apart between components.
 */

/** Editorial curve: quick departure, long graceful settle. */
export const EASE = [0.16, 1, 0.3, 1] as const;

/** Snappy spring for small shared-layout moves (nav rules, filter pills). */
export const PILL_SPRING = { type: "spring", stiffness: 480, damping: 44, mass: 0.9 } as const;

/** Softer spring for panels and larger surfaces. */
export const PANEL_SPRING = { type: "spring", stiffness: 340, damping: 32, mass: 0.9 } as const;

/** Quick-reply chip entrance. */
export const QUICK_ITEM = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE } },
} as const;

/** Standard entrance for a single element. */
export const rise = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.65, ease: EASE } },
} as const;

/** Container that staggers its `rise` children. */
export const stagger = (delayChildren = 0.08, staggerChildren = 0.07) =>
  ({
    hidden: {},
    show: { transition: { delayChildren, staggerChildren } },
  }) as const;

/**
 * Pointer depth for a card.
 *
 * Attaches one rAF-throttled `pointermove` listener that writes four custom
 * properties (`--gx/--gy` for the glow, `--dx/--dy` for the counter-drift).
 * CSS does the rest, so nothing re-renders while the cursor moves.
 *
 * Returns a ref to place on the card container, which must carry the
 * `data-depth` attribute and contain a child with `depth-media`.
 */
export function usePointerDepth<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;

    const write = (clientX: number, clientY: number) => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = (clientX - rect.left) / rect.width;
      const y = (clientY - rect.top) / rect.height;
      el.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
      el.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
      el.style.setProperty("--dx", `${((x - 0.5) * 14).toFixed(2)}px`);
      el.style.setProperty("--dy", `${((y - 0.5) * 10).toFixed(2)}px`);
    };

    const reset = () => {
      el.style.setProperty("--gx", "50%");
      el.style.setProperty("--gy", "50%");
      el.style.setProperty("--dx", "0px");
      el.style.setProperty("--dy", "0px");
    };

    const onMove = (event: PointerEvent) => {
      if (frame) return;
      const { clientX, clientY } = event;
      frame = requestAnimationFrame(() => {
        frame = 0;
        write(clientX, clientY);
      });
    };

    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerleave", reset);

    return () => {
      if (frame) cancelAnimationFrame(frame);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", reset);
    };
  }, []);

  return ref;
}
