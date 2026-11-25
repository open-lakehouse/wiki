// Site search (⌘K / Ctrl+K): titles, descriptions and categories of every
// page, from /wiki/search-index.json, loaded the first time it's opened.
import { useNavigate } from "@tanstack/react-router";
import MiniSearch from "minisearch";
import { FileText, Folder, Search, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import type { SearchRecord } from "../../lib/search";

type Index = { search: (query: string) => SearchRecord[] };

let indexPromise: Promise<Index> | undefined;

export function loadIndex(): Promise<Index> {
  indexPromise ??= fetch("/wiki/search-index.json")
    .then((response) => response.json() as Promise<{ records: SearchRecord[] }>)
    .then(({ records }) => {
      const mini = new MiniSearch<SearchRecord>({
        idField: "key",
        fields: ["title", "aliases", "description", "categories"],
        storeFields: ["key", "title", "description", "ns"],
        searchOptions: { boost: { title: 4, aliases: 3, categories: 1.5 }, prefix: true, fuzzy: 0.2 },
      });
      mini.addAll(records);
      return { search: (query: string) => mini.search(query).slice(0, 12) as unknown as SearchRecord[] };
    });
  return indexPromise;
}

const SearchContext = createContext<{ open: () => void }>({ open: () => {} });

export const useSearch = () => useContext(SearchContext);

export function SearchProvider({ children }: { children: ReactNode }) {
  const [isOpen, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const value = useMemo(() => ({ open: () => setOpen(true) }), []);
  return (
    <SearchContext.Provider value={value}>
      {children}
      {isOpen && <SearchDialog onClose={() => setOpen(false)} />}
    </SearchContext.Provider>
  );
}

function SearchDialog({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState<Index>();
  const [active, setActive] = useState(0);

  useEffect(() => {
    input.current?.focus();
    void loadIndex().then(setIndex);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const results = useMemo(() => (index && query.trim() ? index.search(query.trim()) : []), [index, query]);

  const go = useCallback(
    (key: string) => {
      onClose();
      void navigate({ to: "/wiki/$", params: { _splat: key } });
    },
    [navigate, onClose],
  );

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center bg-navy-800/40 px-4 pt-[12vh] backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search the wiki"
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-card shadow-card"
      >
        <div className="flex items-center gap-3 border-b border-border px-4">
          <Search aria-hidden="true" className="h-4 w-4 text-muted-foreground" />
          <input
            ref={input}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((i) => Math.min(i + 1, results.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((i) => Math.max(i - 1, 0));
              } else if (e.key === "Enter" && results[active]) {
                go(results[active].key);
              }
            }}
            placeholder="Search the wiki…"
            aria-label="Search the wiki"
            className="h-14 w-full bg-transparent text-base outline-none placeholder:text-muted-foreground"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <ul className="max-h-[60vh] overflow-y-auto p-2" role="listbox" aria-label="Results">
          {!index && query && <li className="px-3 py-6 text-center text-sm text-muted-foreground">Loading…</li>}
          {index && query.trim() && results.length === 0 && (
            <li className="px-3 py-6 text-center text-sm text-muted-foreground">No pages match “{query.trim()}”.</li>
          )}
          {!query.trim() && (
            <li className="px-3 py-6 text-center text-sm text-muted-foreground">
              Search titles, summaries and categories. <kbd className="font-mono">↑</kbd>{" "}
              <kbd className="font-mono">↓</kbd> to move, <kbd className="font-mono">Enter</kbd> to open.
            </li>
          )}
          {results.map((r, i) => {
            const Icon = r.ns === "category" ? Folder : FileText;
            return (
              <li key={r.key} role="option" aria-selected={i === active}>
                <button
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onClick={() => go(r.key)}
                  className={`flex w-full gap-3 rounded-lg px-3 py-2.5 text-left ${i === active ? "bg-primary/10" : ""}`}
                >
                  <Icon aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-foreground">{r.title}</span>
                    {r.description && (
                      <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-muted-foreground">
                        {r.description}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
