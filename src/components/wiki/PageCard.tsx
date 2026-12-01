// A page in a list: the blog redesign's BlogCard (openlakehouse.io), without
// the cover image, since wiki pages have none. `row` for category and search
// lists, `card` for grids, `compact` for short stacks.
import { Link } from "@tanstack/react-router";
import clsx from "clsx";

import type { PageSummary } from "../../lib/pages";
import { formatDate } from "../../lib/dates";

export type PageCardVariant = "row" | "card" | "compact";

const styles: Record<PageCardVariant, { root: string; title: string; desc: string }> = {
  row: {
    root: "flex-col gap-2 border-b border-border py-5 first:border-t",
    title: "text-lg leading-snug",
    desc: "max-w-3xl text-[0.9375rem] line-clamp-2",
  },
  card: {
    root: "h-full flex-col gap-2.5 rounded-2xl border border-border bg-card p-5 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-card",
    title: "text-base leading-snug",
    desc: "text-sm line-clamp-3",
  },
  compact: {
    root: "flex-col gap-1 px-4 py-3 hover:bg-muted/60",
    title: "text-[0.9375rem] leading-snug line-clamp-2",
    desc: "hidden",
  },
};

export function PageCard({
  page,
  variant = "row",
  kicker,
  className,
}: {
  page: PageSummary;
  variant?: PageCardVariant;
  /** The small upper-case line above the title; the first category by default. */
  kicker?: string | false;
  className?: string;
}) {
  const s = styles[variant];
  const label = kicker === false ? undefined : (kicker ?? page.categories[0]);
  const date = page.updated ?? page.verified;
  return (
    <Link
      to="/wiki/$"
      params={{ _splat: page.key }}
      className={clsx("group flex text-inherit no-underline transition-all duration-200", s.root, className)}
    >
      {label && (
        <span className="font-mono text-xs uppercase tracking-[0.04em] text-primary">{label}</span>
      )}
      <span className={clsx("font-semibold tracking-tight text-foreground transition-colors group-hover:text-primary", s.title)}>
        {page.title}
      </span>
      {page.description && <span className={clsx("leading-relaxed text-muted-foreground", s.desc)}>{page.description}</span>}
      {variant !== "compact" && date && (
        <span className="mt-auto pt-1 text-[0.8125rem] text-muted-foreground">
          {page.updated ? "Updated" : "Verified"} <time dateTime={date}>{formatDate(date)}</time>
        </span>
      )}
    </Link>
  );
}
