// The reader's choices from Vector 2022's Appearance menu (text size, width,
// color), and whether the contents and that menu sit in the sidebars. Each is
// kept in localStorage and copied to <html> as a data attribute before the
// first paint (appearanceScript), so CSS lays the prerendered page out the
// reader's way without a flash.
//
// The color choice is openlakehouse.io's: it keeps "light", "dark" or "auto"
// in localStorage under "theme", and the wiki shares its origin, so one
// choice covers both.
import { useEffect, useSyncExternalStore } from "react";

export const PREFERENCES = {
  text: { key: "wiki-text", values: ["small", "standard", "large"], fallback: "small" },
  width: { key: "wiki-width", values: ["standard", "wide"], fallback: "standard" },
  toc: { key: "wiki-toc", values: ["pinned", "unpinned"], fallback: "pinned" },
  appearance: { key: "wiki-appearance", values: ["pinned", "unpinned"], fallback: "pinned" },
  theme: { key: "theme", values: ["auto", "light", "dark"], fallback: "auto" },
} as const;

export type PreferenceName = keyof typeof PREFERENCES;
export type PreferenceValue<N extends PreferenceName> = (typeof PREFERENCES)[N]["values"][number];

const DARK_QUERY = "(prefers-color-scheme: dark)";

/** Runs before paint: <html data-text="large" data-toc="unpinned" ... class="dark">. */
export const appearanceScript = `(function(){var d=document.documentElement,p=${JSON.stringify(
  Object.entries(PREFERENCES).map(([name, pref]) => [name, pref.key, pref.values, pref.fallback]),
)};try{for(var i=0;i<p.length;i++){var v=localStorage.getItem(p[i][1]);d.dataset[p[i][0]]=p[i][2].indexOf(v)<0?p[i][3]:v}}catch(e){}var t=d.dataset.theme||"auto";d.classList.toggle("dark",t==="dark"||(t==="auto"&&matchMedia("${DARK_QUERY}").matches))})();`;

function applyTheme(theme: string) {
  const dark = theme === "dark" || (theme === "auto" && window.matchMedia(DARK_QUERY).matches);
  document.documentElement.classList.toggle("dark", dark);
}

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function read<N extends PreferenceName>(name: N): PreferenceValue<N> {
  const { values, fallback } = PREFERENCES[name];
  const value = document.documentElement.dataset[name] ?? "";
  return ((values as readonly string[]).includes(value) ? value : fallback) as PreferenceValue<N>;
}

export function setPreference<N extends PreferenceName>(name: N, value: PreferenceValue<N>) {
  document.documentElement.dataset[name] = value;
  try {
    localStorage.setItem(PREFERENCES[name].key, value);
  } catch {
    // Storage is blocked: the choice lasts until the page is reloaded.
  }
  if (name === "theme") applyTheme(value);
  for (const listener of listeners) listener();
}

/** A preference's current value. Prerendering and hydration see the default. */
export function usePreference<N extends PreferenceName>(name: N): PreferenceValue<N> {
  return useSyncExternalStore(
    subscribe,
    () => read(name),
    () => PREFERENCES[name].fallback as PreferenceValue<N>,
  );
}

/** While the color is "auto", follows the system's light or dark mode as it changes. */
export function useSystemTheme() {
  const theme = usePreference("theme");
  useEffect(() => {
    if (theme !== "auto") return;
    const media = window.matchMedia(DARK_QUERY);
    const follow = () => applyTheme("auto");
    media.addEventListener("change", follow);
    return () => media.removeEventListener("change", follow);
  }, [theme]);
}
