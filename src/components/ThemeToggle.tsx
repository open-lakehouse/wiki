import { Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

import { THEME_KEY, applyTheme, type ThemeChoice } from "../lib/theme";

const NEXT: Record<ThemeChoice, ThemeChoice> = { auto: "light", light: "dark", dark: "auto" };
const LABEL: Record<ThemeChoice, string> = { auto: "Theme: system", light: "Theme: light", dark: "Theme: dark" };

/** Cycles system → light → dark, sharing openlakehouse.io's stored choice. */
export function ThemeToggle() {
  const [choice, setChoice] = useState<ThemeChoice>("auto");

  useEffect(() => {
    setChoice((localStorage.getItem(THEME_KEY) as ThemeChoice | null) ?? "auto");
  }, []);

  useEffect(() => {
    applyTheme(choice);
    if (choice !== "auto") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const follow = () => applyTheme("auto");
    media.addEventListener("change", follow);
    return () => media.removeEventListener("change", follow);
  }, [choice]);

  const Icon = choice === "auto" ? Monitor : choice === "dark" ? Moon : Sun;
  return (
    <button
      type="button"
      onClick={() => {
        const next = NEXT[choice];
        localStorage.setItem(THEME_KEY, next);
        setChoice(next);
      }}
      className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      aria-label={`${LABEL[choice]}. Change theme`}
      title={LABEL[choice]}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}
