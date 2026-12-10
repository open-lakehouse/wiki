// Search, as in Vector 2022's header: suggestions from page titles,
// summaries and categories as you type, from /wiki/search-index.json (loaded
// on first focus). Enter opens the page with that title, as MediaWiki's "Go"
// did, or else the results page, Special:Search. "/" and Cmd+K / Ctrl+K
// focus it: the Main Page's hero box when there is one, else the header's.
// Without JavaScript the form still submits to Special:Search.
import { useNavigate } from "@tanstack/react-router";
import clsx from "clsx";
import { ArrowLeft, Search } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";

import type { SearchRecord } from "../../lib/search";
import { SITE_NAME } from "../../lib/site";
import { parseTitle, wikiHref } from "../../lib/titles";

export interface SearchIndex {
  records: SearchRecord[];
  search: (query: string, limit?: number) => SearchRecord[];
  /** The page whose title is `query`, in any letter case. */
  exact: (query: string) => SearchRecord | undefined;
}

let indexPromise: Promise<SearchIndex> | undefined;

export function loadIndex(): Promise<SearchIndex> {
  indexPromise ??= Promise.all([
    import("minisearch"),
    fetch("/wiki/search-index.json").then((response) => {
      if (!response.ok) throw new Error(`search index: HTTP ${response.status}`);
      return response.json() as Promise<{ records: SearchRecord[] }>;
    }),
  ]).then(([{ default: MiniSearch }, { records }]) => {
    const mini = new MiniSearch<SearchRecord>({
      idField: "key",
      fields: ["title", "aliases", "description", "categories"],
      storeFields: ["key", "title", "description", "categories", "ns"],
      searchOptions: { boost: { title: 4, aliases: 3, categories: 1.5 }, prefix: true, fuzzy: 0.2 },
    });
    mini.addAll(records);
    const byKey = new Map(records.map((record) => [record.key.toLowerCase(), record]));
    return {
      records,
      search: (query, limit = 12) => mini.search(query).slice(0, limit) as unknown as SearchRecord[],
      exact: (query) => (query.trim() ? byKey.get(parseTitle(query).key.toLowerCase()) : undefined),
    };
  });
  // A failed load (offline, say) is tried again next time.
  indexPromise.catch(() => {
    indexPromise = undefined;
  });
  return indexPromise;
}

/** The title with the typed text in bold, as Vector's suggestions show it. */
function Highlight({ text, query }: { text: string; query: string }) {
  const at = query ? text.toLowerCase().indexOf(query.toLowerCase()) : -1;
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <span className="vector-typeahead-match">{text.slice(at, at + query.length)}</span>
      {text.slice(at + query.length)}
    </>
  );
}

/** The mounted search boxes; the shortcuts go to the one with the highest priority. */
const boxes = new Set<{ priority: number }>();
const target = () => [...boxes].sort((a, b) => b.priority - a.priority)[0];

/** Whether a key press is typing into something, where "/" is just a slash. */
function isTyping(event: KeyboardEvent): boolean {
  const el = event.target as HTMLElement | null;
  if (!el) return false;
  return el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName);
}

const noop = () => {};

export function SearchBox({
  expanded = false,
  onExpandedChange = noop,
  variant = "header",
  placeholder = `Search ${SITE_NAME}`,
}: {
  expanded?: boolean;
  onExpandedChange?: (open: boolean) => void;
  /** "hero": the Main Page's large box, which takes the shortcuts while it is shown. */
  variant?: "header" | "hero";
  placeholder?: string;
}) {
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState<SearchIndex>();
  const [menu, setMenu] = useState(false);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    const me = { priority: variant === "hero" ? 1 : 0 };
    boxes.add(me);
    const onKey = (event: KeyboardEvent) => {
      if (target() !== me || event.defaultPrevented) return;
      const commandK = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k";
      const slash = event.key === "/" && !event.metaKey && !event.ctrlKey && !event.altKey && !isTyping(event);
      if (!commandK && !slash) return;
      event.preventDefault();
      onExpandedChange(true);
      input.current?.focus();
      input.current?.select();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      boxes.delete(me);
      window.removeEventListener("keydown", onKey);
    };
  }, [onExpandedChange, variant]);

  useEffect(() => {
    if (expanded) input.current?.focus();
  }, [expanded]);

  const q = query.trim();
  const results = useMemo(() => (index && q ? index.search(q, 10) : []), [index, q]);
  const open = menu && q.length > 0;
  // The suggestions, then "Search for pages containing ...".
  const fullTextIndex = results.length;

  const prefetch = () => {
    if (!index) loadIndex().then(setIndex, () => {});
  };

  const finish = () => {
    setMenu(false);
    setActive(-1);
    setQuery("");
    input.current?.blur();
    onExpandedChange(false);
  };
  const goTo = (key: string) => {
    finish();
    void navigate({ to: "/wiki/$", params: { _splat: key } });
  };
  const searchFor = (text: string) => {
    finish();
    void navigate({ to: "/wiki/$", params: { _splat: "Special:Search" }, search: text ? { search: text } : {} });
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const chosen = open && active >= 0 ? results[active] : undefined;
    if (chosen) return goTo(chosen.key);
    if (open && active === fullTextIndex) return searchFor(q);
    // Enter can come before the index has loaded, so wait for it (loadIndex
    // is memoized): a title still opens its page, as MediaWiki's "Go" did.
    const loaded = q ? await loadIndex().catch(() => undefined) : undefined;
    const exact = loaded?.exact(q);
    return exact ? goTo(exact.key) : searchFor(q);
  };

  return (
    <div className={clsx("vector-search", expanded && "is-expanded", variant === "hero" && "is-hero")}>
      <form role="search" action="/wiki/Special:Search" method="get" className="vector-search-form" onSubmit={submit}>
        {variant === "header" && (
          <button
            type="button"
            className="vector-icon-button vector-search-close"
            aria-label="Close search"
            onClick={() => onExpandedChange(false)}
          >
            <ArrowLeft aria-hidden="true" className="h-5 w-5" />
          </button>
        )}
        <div className="vector-search-field">
          <Search aria-hidden="true" className="vector-search-icon" />
          <input
            ref={input}
            type="search"
            name="search"
            className="vector-search-input"
            placeholder={placeholder}
            aria-label={`Search ${SITE_NAME}`}
            aria-keyshortcuts="/ Control+K Meta+K"
            autoComplete="off"
            spellCheck={false}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={open}
            aria-controls={open ? listId : undefined}
            aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(-1);
              setMenu(true);
              prefetch();
            }}
            onFocus={() => {
              setMenu(true);
              prefetch();
            }}
            onBlur={() => setMenu(false)}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown" && open) {
                event.preventDefault();
                setActive((i) => (i + 1) % (fullTextIndex + 1));
              } else if (event.key === "ArrowUp" && open) {
                event.preventDefault();
                setActive((i) => (i <= 0 ? fullTextIndex : i - 1));
              } else if (event.key === "Escape") {
                if (open) setMenu(false);
                else {
                  onExpandedChange(false);
                  input.current?.blur();
                }
              }
            }}
          />
          {variant === "hero" && !query && (
            <kbd className="olw-search-key" aria-hidden="true">
              /
            </kbd>
          )}
          {open && (
            <ul id={listId} role="listbox" aria-label="Search suggestions" className="vector-typeahead">
              {results.map((result, i) => (
                <li key={result.key} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
                  <a
                    href={wikiHref(result.key)}
                    tabIndex={-1}
                    className="vector-typeahead-item"
                    // Keep the input focused, so the click lands before the menu closes.
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseEnter={() => setActive(i)}
                    onClick={(event) => {
                      event.preventDefault();
                      goTo(result.key);
                    }}
                  >
                    <span className="vector-typeahead-title">
                      <Highlight text={result.title} query={q} />
                    </span>
                    {result.description && <span className="vector-typeahead-description">{result.description}</span>}
                  </a>
                </li>
              ))}
              <li id={`${listId}-${fullTextIndex}`} role="option" aria-selected={active === fullTextIndex}>
                <a
                  href={`${wikiHref("Special:Search")}?search=${encodeURIComponent(q)}`}
                  tabIndex={-1}
                  className="vector-typeahead-item vector-typeahead-footer"
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setActive(fullTextIndex)}
                  onClick={(event) => {
                    event.preventDefault();
                    searchFor(q);
                  }}
                >
                  <span className="vector-typeahead-footer-icon">
                    <Search aria-hidden="true" className="h-4 w-4" />
                  </span>
                  <span>
                    Search for pages containing <strong>{q}</strong>
                  </span>
                </a>
              </li>
            </ul>
          )}
        </div>
        <button type="submit" className="vector-search-button">
          Search
        </button>
      </form>
    </div>
  );
}
