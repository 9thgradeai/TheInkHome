/* Applies the stored theme and paper palette before first paint to avoid a flash.
   Kept as a separate file so the strict CSP can allow it. */
(function () {
  var THEME_KEY = "the-ink-home:theme";
  var PALETTE_KEY = "the-ink-home:paper-palette";
  var PALETTES = ["parchment", "porcelain", "sandstone", "sage", "rose", "lavender"];
  var PAPER_COLORS = {
    parchment: "#f7f2e7",
    porcelain: "#f6f7f9",
    sandstone: "#f3ecdf",
    sage: "#eef1e9",
    rose: "#f8eff0",
    lavender: "#f2eff7",
  };
  var theme = null;
  var palette = null;

  try {
    theme = window.localStorage.getItem(THEME_KEY);
    palette = window.localStorage.getItem(PALETTE_KEY);
  } catch (error) {
    theme = null;
    palette = null;
  }

  if (theme !== "paper" && theme !== "night") {
    theme = "night";
  }
  if (PALETTES.indexOf(palette) === -1) {
    palette = "parchment";
  }

  document.documentElement.setAttribute("data-theme", theme);
  document.documentElement.setAttribute("data-palette", palette);

  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", theme === "night" ? "#14161c" : PAPER_COLORS[palette]);
  }
})();
