import { useState } from "react";
import { hashString } from "../lib/format";

interface StoryCoverProps {
  src?: string;
  alt: string;
  seed?: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
}

const MEDIUM_IMAGE_HOSTS = new Set(["cdn-images-1.medium.com", "miro.medium.com"]);
const UNSPLASH_WIDTHS = [480, 768, 960, 1200, 1600, 2000];
const MEDIUM_WIDTHS = [480, 768, 1024, 1400, 1600];

/**
 * Build a responsive, modern-format `srcset` for supported cover hosts.
 * Medium's image CDN exposes an on-the-fly WebP transform; Unsplash accepts
 * `w`/`fm`/`q` params. Unknown hosts fall back to the single original `src`.
 */
function buildCoverSrcSet(src: string): string | undefined {
  try {
    const url = new URL(src);

    if (url.hostname === "images.unsplash.com") {
      return UNSPLASH_WIDTHS.map((width) => {
        const variant = new URL(url);
        variant.searchParams.set("w", String(width));
        variant.searchParams.set("fm", "webp");
        variant.searchParams.set("q", "75");
        return `${variant.toString()} ${width}w`;
      }).join(", ");
    }

    if (MEDIUM_IMAGE_HOSTS.has(url.hostname)) {
      const id = url.pathname.split("/").filter(Boolean).pop();
      if (!id) return undefined;
      // `/max/1024/…` and `/v2/resize:fit:2000/…` both expose their cap.
      const declared = Number(
        url.pathname.match(/\/(?:max|resize:fit):?\/?(\d+)\//)?.[1] ?? NaN,
      );
      const maxWidth = Number.isFinite(declared) && declared > 0 ? declared : 1600;
      const widths = MEDIUM_WIDTHS.filter((width) => width <= maxWidth);
      if (widths.length === 0) widths.push(480);
      return widths
        .map(
          (width) =>
            `https://${url.hostname}/v2/resize:fit:${width}/format:webp/${id} ${width}w`,
        )
        .join(", ");
    }

    return undefined;
  } catch {
    return undefined;
  }
}

/** Warm, theme-aware washes used when a story has no usable cover image. */
const WASHES = [
  "linear-gradient(145deg, color-mix(in srgb, var(--accent) 55%, var(--sunken)) 0%, var(--sunken) 70%)",
  "linear-gradient(145deg, color-mix(in srgb, var(--ink) 22%, var(--sunken)) 0%, var(--sunken) 75%)",
  "linear-gradient(160deg, color-mix(in srgb, var(--accent) 30%, var(--sunken)) 0%, color-mix(in srgb, var(--ink) 14%, var(--sunken)) 100%)",
  "linear-gradient(200deg, var(--sunken) 0%, color-mix(in srgb, var(--accent) 38%, var(--sunken)) 100%)",
];

export default function StoryCover({
  src,
  alt,
  seed = alt,
  className = "",
  sizes,
  priority,
}: StoryCoverProps) {
  const [failed, setFailed] = useState(false);
  const srcSet = src ? buildCoverSrcSet(src) : undefined;
  const resolvedSizes = sizes ?? "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw";

  if (!src || failed) {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden ${className}`}
        style={{ background: WASHES[hashString(seed) % WASHES.length] }}
        role="img"
        aria-label={alt}
      >
        <span
          aria-hidden="true"
          className="font-display text-[clamp(2.5rem,8vw,4rem)] font-semibold leading-none"
          style={{ color: "color-mix(in srgb, var(--ink) 26%, transparent)" }}
        >
          {alt.trim().charAt(0).toUpperCase() || "T"}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      srcSet={srcSet}
      sizes={resolvedSizes}
      width={1200}
      height={750}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      referrerPolicy="no-referrer"
      fetchPriority={priority ? "high" : "auto"}
      onError={() => setFailed(true)}
      className={`h-full w-full object-cover ${className}`}
    />
  );
}
