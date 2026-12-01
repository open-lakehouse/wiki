// Light, dark or follow the system: the same choice as the main site.
// openlakehouse.io keeps it in localStorage under "theme" ("light", "dark" or
// "auto"), and the wiki shares its origin, so one choice covers both.

export type ThemeChoice = "light" | "dark" | "auto";
export const THEME_KEY = "theme";

/** Runs before paint, so a dark-mode reader never sees a light flash. */
export const themeScript = `(function(){try{var t=localStorage.getItem("${THEME_KEY}")||"auto";var d=t==="dark"||(t==="auto"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d)}catch(e){}})();`;

export function applyTheme(choice: ThemeChoice) {
  const dark =
    choice === "dark" || (choice === "auto" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
}
