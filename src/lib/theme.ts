export type ThemeName = "paper" | "night";

export type PaperPalette = "parchment" | "porcelain" | "sandstone" | "sage" | "rose" | "lavender";

export interface PaperPaletteOption {
  id: PaperPalette;
  name: string;
  note: string;
  paper: string;
  raised: string;
  ink: string;
  accent: string;
}

/**
 * The light-mode color library. Each entry is a complete, contrast-checked
 * paper surface — not just an accent swap — so the whole product can change
 * character without breaking readability.
 */
export const PAPER_PALETTES: readonly PaperPaletteOption[] = [
  {
    id: "parchment",
    name: "Parchment",
    note: "The original warm ivory and amber",
    paper: "#f7f2e7",
    raised: "#fffdf8",
    ink: "#191b21",
    accent: "#c98a2b",
  },
  {
    id: "porcelain",
    name: "Porcelain",
    note: "Cool white with a clean blue accent",
    paper: "#f6f7f9",
    raised: "#ffffff",
    ink: "#151922",
    accent: "#3f6fb5",
  },
  {
    id: "sandstone",
    name: "Sandstone",
    note: "Desert warmth with a terracotta spine",
    paper: "#f3ecdf",
    raised: "#fbf6ec",
    ink: "#262017",
    accent: "#a6612f",
  },
  {
    id: "sage",
    name: "Sage",
    note: "Soft green paper, botanical ink",
    paper: "#eef1e9",
    raised: "#f8faf5",
    ink: "#18231b",
    accent: "#4f7a55",
  },
  {
    id: "rose",
    name: "Rose",
    note: "Blushed paper with a mulberry accent",
    paper: "#f8eff0",
    raised: "#fff8f8",
    ink: "#241a1d",
    accent: "#b85a6c",
  },
  {
    id: "lavender",
    name: "Lavender",
    note: "Quiet lilac paper, violet accent",
    paper: "#f2eff7",
    raised: "#faf8fd",
    ink: "#1d1a26",
    accent: "#6d5aa8",
  },
] as const;

export const NIGHT_SURFACE = {
  paper: "#14161c",
  raised: "#1b1e26",
  ink: "#f2ecdd",
  accent: "#e8b555",
} as const;

const THEME_KEY = "the-ink-home:theme";
const PALETTE_KEY = "the-ink-home:paper-palette";

export function getStoredTheme(): ThemeName | null {
  try {
    const value = window.localStorage.getItem(THEME_KEY);
    return value === "paper" || value === "night" ? value : null;
  } catch {
    return null;
  }
}

/** Night is the house default; only an explicit choice overrides it. */
export function getTheme(): ThemeName {
  return getStoredTheme() ?? "night";
}

function applyThemeColor(theme: ThemeName, palette: PaperPalette): void {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) return;
  const option = PAPER_PALETTES.find((item) => item.id === palette) ?? PAPER_PALETTES[0];
  meta.content = theme === "night" ? NIGHT_SURFACE.paper : option.paper;
}

export function setTheme(theme: ThemeName): void {
  document.documentElement.setAttribute("data-theme", theme);
  applyThemeColor(
    theme,
    (document.documentElement.getAttribute("data-palette") as PaperPalette | null) ?? "parchment",
  );
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* private mode — the in-memory attribute still applies */
  }
}

export function getStoredPalette(): PaperPalette | null {
  try {
    const value = window.localStorage.getItem(PALETTE_KEY);
    return PAPER_PALETTES.some((option) => option.id === value) ? (value as PaperPalette) : null;
  } catch {
    return null;
  }
}

export function getPalette(): PaperPalette {
  return getStoredPalette() ?? "parchment";
}

export function setPalette(palette: PaperPalette): void {
  document.documentElement.setAttribute("data-palette", palette);
  applyThemeColor(
    (document.documentElement.getAttribute("data-theme") as ThemeName | null) ?? "night",
    palette,
  );
  try {
    window.localStorage.setItem(PALETTE_KEY, palette);
  } catch {
    /* private mode — the in-memory attribute still applies */
  }
}

/** WCAG relative luminance for a 6-digit hex color. */
function luminance(hex: string): number {
  const value = hex.replace("#", "");
  const channels = [0, 2, 4].map((offset) => {
    const raw = Number.parseInt(value.slice(offset, offset + 2), 16) / 255;
    return raw <= 0.04045 ? raw / 12.92 : ((raw + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

/** Contrast ratio between two hex colors, from 1:1 to 21:1. */
export function contrastRatio(foreground: string, background: string): number {
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export function contrastGrade(ratio: number): string {
  if (ratio >= 7) return "AAA";
  if (ratio >= 4.5) return "AA";
  if (ratio >= 3) return "AA large";
  return "Low";
}
