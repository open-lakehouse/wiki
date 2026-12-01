// Category pages and the special pages (all pages, categories, what links
// here, recent changes, search): the blog index's header over a list.
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import type { CategoryCount, PageSummary } from "../../lib/pages";
import { PageCard } from "./PageCard";

export function ListHeader({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description?: string | undefined;
  children?: ReactNode;
}) {
  return (
    <header className="relative isolate mb-10 overflow-hidden">
      <div className="flex max-w-3xl flex-col gap-5">
        <p className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.08em] text-muted-foreground">
          <Link to="/wiki/$" params={{ _splat: "Main_Page" }} className="text-primary hover:underline">
            Wiki
          </Link>
          <span aria-hidden="true" className="h-px w-8 bg-border" />
          <span>{eyebrow}</span>
        </p>
        <h1 className="text-balance text-[clamp(2.25rem,4.5vw,3.5rem)] font-semibold leading-[1.05] tracking-[-0.035em]">
          {title}
        </h1>
        {description && <p className="text-lg leading-relaxed text-muted-foreground">{description}</p>}
        {children}
      </div>
    </header>
  );
}

export function ListShell({ children }: { children: ReactNode }) {
  return (
    <section className="relative isolate pb-24 pt-14 md:pt-20">
      <div aria-hidden="true" className="bg-aurora pointer-events-none absolute inset-x-0 top-0 -z-10 h-[28rem]" />
      <div className="container">{children}</div>
    </section>
  );
}

export function PageRows({ pages, heading, empty }: { pages: PageSummary[]; heading?: string; empty?: string }) {
  return (
    <section aria-label={heading}>
      {heading && (
        <div className="mb-2 flex items-baseline justify-between gap-4">
          <h2 className="text-2xl font-semibold tracking-tight">{heading}</h2>
          <p className="font-mono text-[0.8125rem] text-muted-foreground">
            {pages.length} {pages.length === 1 ? "page" : "pages"}
          </p>
        </div>
      )}
      {pages.length === 0 && empty && <p className="py-12 text-center text-muted-foreground">{empty}</p>}
      <div>
        {pages.map((p) => (
          <PageCard key={p.key} page={p} variant="row" />
        ))}
      </div>
    </section>
  );
}

export function CategoryGrid({ categories }: { categories: CategoryCount[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {categories.map((c) => (
        <Link
          key={c.key}
          to="/wiki/$"
          params={{ _splat: c.key }}
          className="group flex h-full flex-col gap-2 rounded-2xl border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-card"
        >
          <span className="flex items-baseline justify-between gap-3">
            <span className="font-semibold tracking-tight text-foreground group-hover:text-primary">{c.name}</span>
            <span className="font-mono text-xs text-muted-foreground">{c.count}</span>
          </span>
          {c.description && <span className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">{c.description}</span>}
        </Link>
      ))}
    </div>
  );
}

/** Pages grouped by first letter, for Special:AllPages. */
export function AlphabeticalIndex({ pages }: { pages: PageSummary[] }) {
  const groups = new Map<string, PageSummary[]>();
  for (const page of pages) {
    const letter = /[a-z]/i.test(page.title[0] ?? "") ? page.title[0]!.toUpperCase() : "#";
    groups.set(letter, [...(groups.get(letter) ?? []), page]);
  }
  return (
    <div className="flex flex-col gap-10">
      <nav aria-label="Letters" className="flex flex-wrap gap-1.5">
        {[...groups.keys()].map((letter) => (
          <a
            key={letter}
            href={`#letter-${letter}`}
            className="inline-flex h-8 min-w-8 items-center justify-center rounded-md border border-border px-2 font-mono text-sm hover:border-primary/40 hover:bg-muted"
          >
            {letter}
          </a>
        ))}
      </nav>
      {[...groups].map(([letter, items]) => (
        <section key={letter} id={`letter-${letter}`} className="scroll-mt-24">
          <h2 className="mb-3 border-b border-border pb-2 font-mono text-sm uppercase tracking-[0.08em] text-muted-foreground">
            {letter}
          </h2>
          <ul className="grid gap-x-8 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((p) => (
              <li key={p.key}>
                <Link to="/wiki/$" params={{ _splat: p.key }} className="text-[0.9375rem] font-medium text-foreground hover:text-primary hover:underline">
                  {p.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** Special:WantedPages: titles linked to but not written, with how many pages ask for each. */
export function WantedList({ wanted }: { wanted: Array<{ key: string; title: string; linkedFrom: number }> }) {
  if (wanted.length === 0) return <p className="py-12 text-center text-muted-foreground">Every linked page exists.</p>;
  return (
    <ul className="divide-y divide-border border-y border-border">
      {wanted.map((w) => (
        <li key={w.key} className="flex flex-wrap items-baseline justify-between gap-3 py-3.5">
          <Link to="/wiki/$" params={{ _splat: w.key }} className="font-semibold text-destructive hover:underline">
            {w.title}
          </Link>
          <Link
            to="/wiki/$"
            params={{ _splat: `Special:WhatLinksHere/${w.key}` }}
            className="font-mono text-[0.8125rem] text-muted-foreground hover:text-foreground"
          >
            {w.linkedFrom} {w.linkedFrom === 1 ? "page links" : "pages link"} here
          </Link>
        </li>
      ))}
    </ul>
  );
}
