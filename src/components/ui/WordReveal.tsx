import { motion } from "motion/react";
import { EASE } from "../../lib/motion";

interface WordRevealProps {
  text: string;
  /** Heading level / element to render. */
  as?: "h1" | "h2" | "p" | "span" | "div";
  className?: string;
  /** Seconds before the first word starts to rise. */
  delay?: number;
  /** Seconds between words. */
  stagger?: number;
}

/**
 * Words rise out of an invisible baseline, one after another.
 *
 * Each word sits in its own clipping mask so the letters appear to surface
 * from below the line rather than fade in — the kind of reveal usually only
 * seen on award-site heroes. The heading keeps a plain `aria-label` for
 * screen readers and every animated span is hidden from them, so assistive
 * technology still reads the sentence once, normally.
 *
 * The mask carries a small bottom padding (cancelled by an equal negative
 * margin) so descenders are never clipped at rest while the words stay
 * fully hidden before they animate.
 */
export default function WordReveal({
  text,
  as = "span",
  className = "",
  delay = 0,
  stagger = 0.045,
}: WordRevealProps) {
  const Tag = as;
  const words = text.split(/\s+/).filter(Boolean);

  return (
    <Tag className={className} aria-label={text}>
      {words.map((word, index) => (
        <span
          key={`${word}-${index}`}
          aria-hidden="true"
          className="mr-[0.22em] inline-block overflow-hidden pb-[0.16em] -mb-[0.16em]"
        >
          <motion.span
            className="inline-block"
            initial={{ y: "135%" }}
            animate={{ y: 0 }}
            transition={{ duration: 0.85, delay: delay + index * stagger, ease: EASE }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}
