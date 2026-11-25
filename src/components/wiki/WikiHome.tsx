// The Main Page, in the blog index's layout (openlakehouse.io /blog): a hero
// with search over an aurora wash, category chips with counts, the Main
// Page's topic cards (its MDX body), recently updated pages, and a band
// that invites contributions.
import { Link } from "@tanstack/react-router";
import { GitHubIcon } from "../icons/GitHubIcon";
import { Search } from "lucide-react";
import type { ReactNode } from "react";

import type { CategoryCount, PageSummary } from "../../lib/pages";
import { GITHUB_REPO } from "../../lib/site";
import { useSearch } from "../search/SearchDialog";
import { PageCard } from "./PageCard";

export interface HomeData {
  pageCount: number;
  categories: CategoryCount[];
  recent: PageSummary[];
}

const CHIPS = 10;

const chipClass =
  "inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-background px-3.5 text-sm font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-muted";

export function WikiHome({ data, children }: { data: HomeData; children: ReactNode }) {
  const { open } = useSearch();
  return (
    <section className="relative isolate overflow-hidden pb-24 pt-14 md:pt-20">
      <div aria-hidden="true" className="bg-aurora pointer-events-none absolute inset-x-0 top-0 -z-10 h-[34rem]" />
      <div className="container">
        <header className="mb-10 grid gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-end lg:gap-12">
          <div className="flex max-w-2xl flex-col gap-5">
            <p className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.08em] text-muted-foreground">
              <span className="text-primary">Wiki</span>
              <span aria-hidden="true" className="h-px w-8 bg-border" />
              <span>Open Lakehouse</span>
            </p>
            <h1 className="text-balance text-[clamp(2.5rem,5vw,4rem)] font-semibold leading-[1.05] tracking-[-0.035em]">
              Open Lakehouse Wiki
            </h1>
            <p className="text-lg leading-relaxed text-muted-foreground">
              The open reference for the{" "}
              <Link to="/wiki/$" params={{ _splat: "Open_lakehouse" }} className="font-medium text-foreground underline decoration-primary/40 underline-offset-4 hover:decoration-primary">
                open lakehouse
              </Link>{" "}
              and the{" "}
              <Link to="/wiki/$" params={{ _splat: "Agentic_lakehouse" }} className="font-medium text-foreground underline decoration-primary/40 underline-offset-4 hover:decoration-primary">
                agentic lakehouse
              </Link>
              : open table formats, catalogs, engines, pipelines, and the AI agents that work on them. Every fact is
              cited and dated.
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={open}
              className="relative flex h-11 w-full items-center rounded-lg border border-input bg-card/80 pl-10 pr-14 text-left font-mono text-sm text-muted-foreground shadow-sm backdrop-blur transition-colors hover:border-primary/40"
            >
              <Search aria-hidden="true" className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2" />
              Search {data.pageCount} pages…
              <kbd className="absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[0.6875rem] sm:block">
                ⌘K
              </kbd>
            </button>
            <p className="font-mono text-[0.8125rem] text-muted-foreground">
              {data.pageCount} pages · {data.categories.length} categories
            </p>
          </div>
        </header>

        <nav aria-label="Categories" className="mb-12 flex flex-wrap gap-2 border-b border-border pb-6">
          {data.categories.slice(0, CHIPS).map((c) => (
            <Link key={c.key} to="/wiki/$" params={{ _splat: c.key }} className={chipClass}>
              {c.name} <span className="font-mono text-xs opacity-70">{c.count}</span>
            </Link>
          ))}
          <Link to="/wiki/$" params={{ _splat: "Special:Categories" }} className={chipClass}>
            All categories →
          </Link>
        </nav>

        {/* The Main Page's topic cards (src/content/wiki/Main_Page.mdx). */}
        <div className="mb-16">{children}</div>

        <div className="grid gap-12 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
          <section aria-labelledby="recent">
            <div className="mb-2 flex items-baseline justify-between gap-4">
              <h2 id="recent" className="text-2xl font-semibold tracking-tight">
                Recently updated
              </h2>
              <Link
                to="/wiki/$"
                params={{ _splat: "Special:RecentChanges" }}
                className="text-sm font-medium text-primary underline-offset-4 hover:underline"
              >
                More →
              </Link>
            </div>
            <div>
              {data.recent.map((p) => (
                <PageCard key={p.key} page={p} variant="row" />
              ))}
            </div>
          </section>

          <aside className="bg-cta-glow self-start rounded-2xl border border-border p-8">
            <h2 className="mb-2 text-2xl font-semibold tracking-tight">Write for the wiki</h2>
            <p className="leading-relaxed text-muted-foreground">
              Every page is an MDX file on GitHub. Fix a fact, add a citation, or write a missing article, then open a
              pull request. Maintainers review every change against the style guide.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={GITHUB_REPO}
                className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <GitHubIcon className="h-4 w-4" /> Contribute on GitHub
              </a>
              <Link
                to="/wiki/$"
                params={{ _splat: "Open_Lakehouse_Wiki:Style_guide" }}
                className="inline-flex h-10 items-center rounded-md border border-input bg-background px-4 text-sm font-medium transition-colors hover:bg-muted"
              >
                Style guide
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
