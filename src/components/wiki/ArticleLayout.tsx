// An article, in openlakehouse.io's blog-post layout: a header with
// breadcrumb, kicker, title and byline; the body beside a rail with the
// infobox and a sticky "On this page"; then the navbox, categories, and the
// pages that link here.
import { Link } from "@tanstack/react-router";
import { GitHubIcon } from "../icons/GitHubIcon";
import { Check, History, Link2, PencilLine } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { formatDate } from "../../lib/dates";
import type { Infobox as InfoboxData } from "../../lib/infobox";
import type { Heading } from "../../lib/page-modules";
import type { PageSummary } from "../../lib/pages";
import { canonicalUrl, editUrl, historyUrl } from "../../lib/site";
import { parseTitle, wikiHref } from "../../lib/titles";
import { MissingPages } from "../mdx/WikiLink";
import { Infobox } from "./Infobox";
import { Navbox } from "./Navbox";
import { PageCard } from "./PageCard";
import { TableOfContents } from "./TableOfContents";

export interface ArticleData {
  key: string;
  ns: string;
  title: string;
  description: string;
  categories: string[];
  verified?: { date: string; againstHtml: string } | undefined;
  infobox?: InfoboxData | undefined;
  navbox: boolean;
  toc: boolean;
  file: string;
  updated?: string | undefined;
  headings: Heading[];
  backlinks: PageSummary[];
  /** Pages this one links to that don't exist. */
  missing: string[];
}

const actionButton =
  "inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground";
const asideTitle = "mb-3.5 font-mono text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground";
const BACKLINKS_SHOWN = 6;

function CategoryChip({ name }: { name: string }) {
  return (
    <Link
      to="/wiki/$"
      params={{ _splat: parseTitle(`Category:${name}`).key }}
      className="inline-flex items-center rounded-full border border-border px-3 py-1 text-[0.8125rem] text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
    >
      {name}
    </Link>
  );
}

function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <button
      type="button"
      className={actionButton}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(url);
          setCopied(true);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => setCopied(false), 1400);
        } catch {
          /* clipboard unavailable */
        }
      }}
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
      {copied ? "Copied" : "Copy link"}
    </button>
  );
}

export function ArticleLayout({ page, children }: { page: ArticleData; children: ReactNode }) {
  const crumb = page.ns === "project" ? "About the wiki" : page.categories[0];
  const crumbKey =
    page.ns === "project" ? "Open_Lakehouse_Wiki:About" : crumb ? parseTitle(`Category:${crumb}`).key : undefined;
  const missing = new Set(page.missing);
  const toc = page.toc ? page.headings.filter((h) => h.depth <= 3) : [];

  return (
    <article className="pb-8">
      <header className="border-b border-border pb-8 pt-10 md:pt-14">
        <div className="container">
          <div className="flex max-w-4xl flex-col gap-5">
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-[0.8125rem] text-muted-foreground">
              <Link to="/wiki/$" params={{ _splat: "Main_Page" }} className="hover:text-foreground">
                Wiki
              </Link>
              {crumb && crumbKey && (
                <>
                  <span aria-hidden="true">/</span>
                  <Link to="/wiki/$" params={{ _splat: crumbKey }} className="hover:text-foreground">
                    {crumb}
                  </Link>
                </>
              )}
            </nav>

            {crumb && <div className="font-mono text-xs uppercase tracking-[0.06em] text-primary">{crumb}</div>}

            <h1 className="text-balance text-[clamp(2.25rem,5vw,3.5rem)] font-semibold leading-[1.05] tracking-[-0.035em]">
              {page.title}
            </h1>

            <div className="flex flex-col gap-4 pt-1">
              <div className="flex flex-col gap-1.5 text-sm text-muted-foreground">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  {page.verified && (
                    <span>
                      Last verified <time dateTime={page.verified.date}>{formatDate(page.verified.date)}</time>
                    </span>
                  )}
                  {page.verified && page.updated && (
                    <span aria-hidden="true" className="opacity-50">
                      ·
                    </span>
                  )}
                  {page.updated && (
                    <span>
                      Updated <time dateTime={page.updated}>{formatDate(page.updated)}</time>
                    </span>
                  )}
                </div>
                {page.verified?.againstHtml && (
                  <p className="max-w-3xl text-[0.8125rem] leading-relaxed [&_a]:text-primary [&_a]:underline">
                    Checked against <span dangerouslySetInnerHTML={{ __html: page.verified.againstHtml }} />.
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a href={editUrl(page.file)} className={actionButton}>
                  <PencilLine className="h-3.5 w-3.5" /> Edit this page
                </a>
                <a href={historyUrl(page.file)} className={actionButton}>
                  <History className="h-3.5 w-3.5" /> History
                </a>
                <CopyLink url={canonicalUrl(wikiHref(page.key))} />
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="container grid grid-cols-1 gap-12 pt-10 md:pt-12 lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-16">
        <div className="min-w-0">
          {page.infobox && <Infobox infobox={page.infobox} className="mb-8 lg:hidden" />}
          <MissingPages.Provider value={missing}>
            <div className="prose post-article">{children}</div>
          </MissingPages.Provider>

          {page.navbox && <Navbox current={page.key} />}

          {page.categories.length > 0 && (
            <div className="mt-10 flex flex-wrap items-center gap-2 border-t border-border pt-6">
              <span className="mr-1 font-mono text-xs uppercase tracking-[0.08em] text-muted-foreground">Categories</span>
              {page.categories.map((c) => (
                <CategoryChip key={c} name={c} />
              ))}
            </div>
          )}
        </div>

        <aside className="hidden flex-col gap-8 lg:flex">
          {page.infobox && <Infobox infobox={page.infobox} />}
          <div className="sticky top-24 flex max-h-[calc(100vh-7rem)] flex-col gap-8 overflow-y-auto pb-4">
            {toc.length > 1 && (
              <div className="border-t border-border pt-5">
                <TableOfContents items={toc} />
              </div>
            )}
            {page.categories.length > 0 && (
              <div className="border-t border-border pt-5">
                <h2 className={asideTitle}>Categories</h2>
                <div className="flex flex-wrap gap-2">
                  {page.categories.map((c) => (
                    <CategoryChip key={c} name={c} />
                  ))}
                </div>
              </div>
            )}
            <div className="border-t border-border pt-5">
              <h2 className={asideTitle}>Improve this page</h2>
              <p className="text-[0.8125rem] leading-relaxed text-muted-foreground">
                Pages are MDX files on GitHub. Edit one there and open a pull request; a maintainer reviews every change.
              </p>
              <a
                href={editUrl(page.file)}
                className="mt-3 inline-flex items-center gap-1.5 text-[0.8125rem] font-medium text-primary hover:underline"
              >
                <GitHubIcon className="h-3.5 w-3.5" /> Edit on GitHub
              </a>
            </div>
          </div>
        </aside>
      </div>

      {page.backlinks.length > 0 && (
        <section aria-labelledby="linked-from" className="mt-8 border-t border-border">
          <div className="container py-12">
            <div className="mb-6 flex items-baseline justify-between gap-4">
              <h2 id="linked-from" className="text-2xl font-semibold tracking-tight">
                Linked from
              </h2>
              {page.backlinks.length > BACKLINKS_SHOWN && (
                <Link
                  to="/wiki/$"
                  params={{ _splat: `Special:WhatLinksHere/${page.key}` }}
                  className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                >
                  All {page.backlinks.length} pages →
                </Link>
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {page.backlinks.slice(0, BACKLINKS_SHOWN).map((p) => (
                <PageCard key={p.key} page={p} variant="card" />
              ))}
            </div>
          </div>
        </section>
      )}
    </article>
  );
}
