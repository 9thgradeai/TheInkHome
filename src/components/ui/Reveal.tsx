import { motion } from "motion/react";
import type { ReactNode } from "react";
import { EASE } from "../../lib/motion";

export type RevealVariant = "rise" | "fade" | "scale" | "left";

interface RevealProps {
  children: ReactNode;
  delay?: number;
  className?: string;
  /** Distance in px the content travels on entry. */
  offset?: number;
  /** Render without animation (used for above-the-fold content). */
  instant?: boolean;
  /** Entrance flavour — `rise` is the house style. */
  variant?: RevealVariant;
}

/** Fades content in once as it enters the viewport. */
export default function Reveal({
  children,
  delay = 0,
  className = "",
  offset = 18,
  instant = false,
  variant = "rise",
}: RevealProps) {
  if (instant) return <div className={className}>{children}</div>;

  const from: Record<string, number> = { opacity: 0 };
  const to: Record<string, number> = { opacity: 1 };

  if (variant === "rise") {
    from.y = offset;
    to.y = 0;
  } else if (variant === "left") {
    from.x = -offset;
    to.x = 0;
  } else if (variant === "scale") {
    from.scale = 0.97;
    to.scale = 1;
  }

  return (
    <motion.div
      initial={from}
      whileInView={to}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: variant === "scale" ? 0.7 : 0.6, delay, ease: EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
