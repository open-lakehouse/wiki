// Special:Search?search=…, the full-page form of the ⌘K search (and where
// MediaWiki search URLs land). Runs in the browser, on the same index.
import { useEffect, useState } from "react";

import type { PageSummary } from "../../lib/pages";
import { loadIndex } from "../search/SearchDialog";
import { PageRows } from "./ListPage";

export function SearchResults({ query }: { query: string }) {
  const [results, setResults] = useState<PageSummary[]>();
  useEffect(() => {
    let live = true;
    setResults(undefined);
    if (!query.trim()) return;
    void loadIndex().then((index) => {
      if (!live) return;
      setResults(
        index.search(query.trim()).map((r) => ({
          key: r.key,
          title: r.title,
          description: r.description,
          categories: [],
        })),
      );
    });
    return () => {
      live = false;
    };
  }, [query]);

  return (
    <form method="get" className="flex flex-col gap-8">
      <label className="relative block max-w-xl">
        <span className="sr-only">Search the wiki</span>
        <input
          type="search"
          name="search"
          defaultValue={query}
          placeholder="Search the wiki…"
          className="h-11 w-full rounded-lg border border-input bg-card/80 px-4 font-mono text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </label>
      {query.trim() &&
        (results ? (
          <PageRows pages={results} heading={`Results for “${query.trim()}”`} empty="No pages match." />
        ) : (
          <p className="text-muted-foreground">Searching…</p>
        ))}
    </form>
  );
}
