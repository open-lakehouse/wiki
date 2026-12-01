import { Link } from "@tanstack/react-router";
import { GitHubIcon } from "./icons/GitHubIcon";

import logoUrl from "../assets/olai-logo-white.png";
import { GITHUB_REPO, LICENSE, MAIN_SITE } from "../lib/site";

const WIKI_LINKS = [
  { label: "Main page", key: "Main_Page" },
  { label: "All pages", key: "Special:AllPages" },
  { label: "Categories", key: "Special:Categories" },
  { label: "Glossary", key: "Open_Lakehouse_Wiki:Glossary" },
  { label: "About the wiki", key: "Open_Lakehouse_Wiki:About" },
  { label: "Style guide", key: "Open_Lakehouse_Wiki:Style_guide" },
];

const SITE_LINKS = [
  { label: "Technologies", href: `${MAIN_SITE}/technologies` },
  { label: "Reference architectures", href: `${MAIN_SITE}/reference-architectures` },
  { label: "Blog", href: `${MAIN_SITE}/blog` },
  { label: "Learn", href: `${MAIN_SITE}/learn` },
  { label: "Community", href: `${MAIN_SITE}/community` },
];

const heading = "mb-5 text-xs font-semibold uppercase tracking-widest text-primary";
const link = "text-sm text-muted-foreground transition-colors hover:text-foreground";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border bg-card/40">
      <div className="container grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="max-w-sm">
          <img src={logoUrl} alt="Open Lakehouse" className="h-9 w-auto invert dark:invert-0" />
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            The open lakehouse encyclopedia. Every fact is cited and dated, and anyone can propose a change on GitHub.
          </p>
        </div>
        <div>
          <h4 className={heading}>Wiki</h4>
          <ul className="space-y-3">
            {WIKI_LINKS.map((l) => (
              <li key={l.key}>
                <Link to="/wiki/$" params={{ _splat: l.key }} className={link}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className={heading}>Contribute</h4>
          <ul className="space-y-3">
            <li>
              <a href={GITHUB_REPO} className={`${link} inline-flex items-center gap-1.5`}>
                <GitHubIcon className="h-3.5 w-3.5" /> Wiki on GitHub
              </a>
            </li>
            <li>
              <a href={`${GITHUB_REPO}/blob/main/docs/mdx-content.md`} className={link}>
                Writing pages in MDX
              </a>
            </li>
            <li>
              <a href={`${GITHUB_REPO}/blob/main/docs/STYLE.md`} className={link}>
                Style guide
              </a>
            </li>
          </ul>
        </div>
        <div>
          <h4 className={heading}>Open Lakehouse</h4>
          <ul className="space-y-3">
            {SITE_LINKS.map((l) => (
              <li key={l.label}>
                <a href={l.href} className={link}>
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="container flex flex-wrap items-center justify-between gap-3 py-6 text-sm text-muted-foreground">
          <span>© {new Date().getFullYear()} openlakehouse.io · Open by design.</span>
          <span>
            Text is available under{" "}
            <a href={LICENSE.url} rel="license" className="underline underline-offset-2 hover:text-foreground">
              {LICENSE.name}
            </a>
            .
          </span>
        </div>
      </div>
    </footer>
  );
}
