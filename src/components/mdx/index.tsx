// The components every page body can use without importing them
// (docs/mdx-content.md), plus overrides for Markdown elements.
import clsx from "clsx";
import type { MDXComponents } from "mdx/types";
import type { ReactNode, TableHTMLAttributes } from "react";

import { Ref, RefItem, References } from "./citations";
import { Main, Note, SeeAlso, Status, Warning } from "./notes";
import { WikiLink } from "./WikiLink";

/** Wide tables scroll inside the column instead of widening the page. */
function Table(props: TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="table-scroll">
      <table {...props} />
    </div>
  );
}

const TONES: Record<string, string> = {
  green: "before:bg-primary",
  blue: "before:bg-accent",
  yellow: "before:bg-highlight",
  navy: "before:bg-navy-500",
};

/** The home page's grid of topic cards. */
export function CardGrid({ children }: { children?: ReactNode }) {
  return <div className="not-prose my-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{children}</div>;
}

export function Card({ tone = "green", title, children }: { tone?: string; title?: string; children?: ReactNode }) {
  return (
    <section
      className={clsx(
        "relative overflow-hidden rounded-2xl border border-border bg-card p-5 pt-6 shadow-sm transition-colors hover:border-primary/40",
        "before:absolute before:inset-x-0 before:top-0 before:h-1",
        TONES[tone] ?? TONES.green,
        "[&_a]:font-medium [&_a]:text-foreground [&_a]:underline [&_a]:decoration-primary/35 [&_a]:underline-offset-[3px] hover:[&_a]:decoration-primary",
        "[&_li]:my-1.5 [&_li]:text-[0.9375rem] [&_li]:leading-snug [&_li]:text-muted-foreground [&_p]:my-2 [&_p]:text-[0.9375rem] [&_p]:text-muted-foreground [&_ul]:list-none [&_ul]:pl-0",
      )}
    >
      {title && <h2 className="mb-3 text-lg font-semibold tracking-tight">{title}</h2>}
      {children}
    </section>
  );
}

export const mdxComponents: MDXComponents = {
  a: WikiLink,
  table: Table,
  Ref,
  References,
  RefItem,
  Main,
  SeeAlso,
  Note,
  Warning,
  Status,
  CardGrid,
  Card,
};
