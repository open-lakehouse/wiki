// The header, as on openlakehouse.io: the wiki shares its domain, so the
// main site's sections stay one click away. Those are full page loads.
import { Link } from "@tanstack/react-router";
import { Menu, Search, X } from "lucide-react";
import { useEffect, useState } from "react";

import logoUrl from "../assets/olai-logo-white.png";
import { MAIN_SITE } from "../lib/site";
import { useSearch } from "./search/SearchDialog";
import { ThemeToggle } from "./ThemeToggle";

const SECTIONS = [
  { label: "Technologies", href: `${MAIN_SITE}/technologies` },
  { label: "Guides", href: `${MAIN_SITE}/agentic-lakehouse` },
  { label: "Architectures", href: `${MAIN_SITE}/reference-architectures` },
  { label: "Blog", href: `${MAIN_SITE}/blog` },
  { label: "Learn", href: `${MAIN_SITE}/learn` },
];

const linkClass = "px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { open: openSearch } = useSearch();

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/60 backdrop-blur-2xl backdrop-saturate-150 supports-[backdrop-filter]:bg-background/40">
      <div className="container flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <a href={MAIN_SITE} className="group flex items-center" aria-label="Open Lakehouse home">
            <img
              src={logoUrl}
              alt="Open Lakehouse"
              className="h-8 w-auto invert transition-transform group-hover:scale-105 md:h-9 dark:invert-0"
            />
          </a>
          <span aria-hidden="true" className="h-6 w-px bg-border" />
          <Link to="/wiki/$" params={{ _splat: "Main_Page" }} className="font-mono text-xs uppercase tracking-[0.08em] text-primary">
            Wiki
          </Link>
        </div>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Open Lakehouse">
          {SECTIONS.map((s) => (
            <a key={s.label} href={s.href} className={linkClass}>
              {s.label}
            </a>
          ))}
          <Link to="/wiki/$" params={{ _splat: "Main_Page" }} className={`${linkClass} text-foreground`} aria-current="page">
            Wiki
          </Link>
          <a href={`${MAIN_SITE}/community`} className={linkClass}>
            Community
          </a>
        </nav>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={openSearch}
            className="hidden h-9 items-center gap-2 rounded-lg border border-input bg-card/70 pl-3 pr-2 text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground sm:inline-flex"
          >
            <Search aria-hidden="true" className="h-4 w-4" />
            <span>Search</span>
            <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[0.6875rem]">⌘K</kbd>
          </button>
          <button
            type="button"
            onClick={openSearch}
            aria-label="Search the wiki"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground sm:hidden"
          >
            <Search className="h-4 w-4" />
          </button>
          <ThemeToggle />
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-muted lg:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav
          className="fixed inset-x-0 top-16 bottom-0 z-40 overflow-y-auto border-t border-border bg-background px-4 py-6 lg:hidden"
          aria-label="Open Lakehouse"
        >
          {[...SECTIONS, { label: "Community", href: `${MAIN_SITE}/community` }].map((s) => (
            <a
              key={s.label}
              href={s.href}
              className="block rounded-md px-4 py-4 text-lg font-medium text-foreground/90 hover:bg-muted hover:text-foreground"
            >
              {s.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
