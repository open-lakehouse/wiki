// The components every page body can use without importing them
// (docs/mdx-content.md), plus overrides for Markdown elements.
import clsx from "clsx";
import type { MDXComponents } from "mdx/types";
import type { TableHTMLAttributes } from "react";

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
};
