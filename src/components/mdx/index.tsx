// The components every page body can use without importing them
// (docs/mdx-content.md), plus overrides for Markdown elements.
import clsx from "clsx";
import type { MDXComponents } from "mdx/types";
import type { ReactNode, TableHTMLAttributes } from "react";

import { Ref, RefItem, References } from "./citations";
import { Main, Note, SeeAlso, Status, Warning } from "./notes";
import { WikiLink } from "./WikiLink";

/** Markdown tables are MediaWiki's "wikitable", and scroll inside the column instead of widening the page. */
function Table({ className, ...props }: TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="table-scroll">
      <table className={clsx("wikitable", className)} {...props} />
    </div>
  );
}

/** The card's top border: green by default, as .olw-card on the MediaWiki Main Page. */
const TONES: Record<string, string> = { green: "", blue: "blue", yellow: "yellow", navy: "navy" };

/** The home page's grid of topic cards. */
export function CardGrid({ children }: { children?: ReactNode }) {
  return <div className="olw-grid">{children}</div>;
}

export function Card({ tone = "green", title, children }: { tone?: string; title?: string; children?: ReactNode }) {
  return (
    <section className={clsx("olw-card", TONES[tone])}>
      {title && <h2>{title}</h2>}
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
