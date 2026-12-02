// Special:Search?search=..., MediaWiki's results page for the header's search
// (and where MediaWiki search URLs land). Runs in the browser, on the same
// index as the suggestions.
import { Link, useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useEffect, useState } from "react";

import type { SearchRecord } from "../../lib/search";
import { displayTitle, parseTitle } from "../../lib/titles";
import { loadIndex } from "../search/Search";

type Found = { query: string; results: SearchRecord[]; exact?: SearchRecord | undefined } | { query: string; error: true };

export function SearchResults({ query }: { query: string }) {
  const navigate = useNavigate();
  // The prerendered page has no query, so the query only shows once hydrated.
  const [mounted, setMounted] = useState(false);
  const [found, setFound] = useState<Found>();
  const q = mounted ? query.trim() : "";

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!q) return;
    let live = true;
    loadIndex().then(
      (index) => live && setFound({ query: q, results: index.search(q, 20), exact: index.exact(q) }),
      () => live && setFound({ query: q, error: true }),
    );
    return () => {
      live = false;
    };
  }, [q]);

  const current = found?.query === q ? found : undefined;
  const wanted = q ? parseTitle(q) : undefined;

  return (
    <div className="mw-search">
      <form
        method="get"
        action="/wiki/Special:Search"
        className="mw-search-form"
        onSubmit={(event) => {
          event.preventDefault();
          const value = String(new FormData(event.currentTarget).get("search") ?? "").trim();
          void navigate({ to: "/wiki/$", params: { _splat: "Special:Search" }, search: value ? { search: value } : {} });
        }}
      >
        <div className="mw-search-field">
          <Search aria-hidden="true" className="mw-search-icon" />
          <input
            key={q}
            type="search"
            name="search"
            defaultValue={q}
            aria-label="Search the wiki"
            placeholder="Search the wiki"
            autoComplete="off"
          />
        </div>
        <button type="submit" className="mw-button-progressive">
          Search
        </button>
      </form>

      {q && !current && <p>Searching…</p>}
      {current && "error" in current && <p>The search index could not be loaded. Try again in a moment.</p>}
      {current && "results" in current && (
        <>
          {current.exact ? (
            <p className="mw-search-exists">
              There is a page named “
              <Link to="/wiki/$" params={{ _splat: current.exact.key }}>
                {current.exact.title}
              </Link>
              ” on this wiki.
            </p>
          ) : (
            wanted &&
            wanted.ns !== "special" && (
              <p className="mw-search-createlink">
                Create the page “
                <Link to="/wiki/$" params={{ _splat: wanted.key }} className="new">
                  {displayTitle(wanted.key)}
                </Link>
                ” on this wiki!
              </p>
            )
          )}
          {current.results.length > 0 ? (
            <>
              <div className="mw-search-results-info">
                Results 1 – {current.results.length} of {current.results.length}
              </div>
              <ul className="mw-search-results">
                {current.results.map((r) => (
                  <li key={r.key} className="mw-search-result">
                    <div className="mw-search-result-heading">
                      <Link to="/wiki/$" params={{ _splat: r.key }}>
                        {r.title}
                      </Link>
                    </div>
                    {r.description && <div className="searchresult">{r.description}</div>}
                    {r.categories && <div className="mw-search-result-data">{r.categories}</div>}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mw-search-nonefound">There were no results matching the query.</p>
          )}
        </>
      )}
    </div>
  );
}
