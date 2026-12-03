// The lists on category pages and special pages, in MediaWiki's forms: a
// category's members in columns under their first letter, "Categories" with
// member counts, recent changes by day, wanted pages, and what links here.
import { Link } from "@tanstack/react-router";

import { formatDate, formatTime } from "../../lib/dates";
import type { CategoryCount, PageSummary } from "../../lib/pages";
import { historyUrl, sourceFile } from "../../lib/site";
import { contentFile, displayTitle } from "../../lib/titles";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const initial = (page: PageSummary) => {
  const first = (page.sort ?? page.title).charAt(0).toUpperCase();
  return /[A-Z]/.test(first) ? first : "#";
};

/** Pages in columns under their first letter, as on MediaWiki's category pages. */
export function TitleColumns({ pages }: { pages: PageSummary[] }) {
  const groups = new Map<string, PageSummary[]>();
  for (const page of pages) groups.set(initial(page), [...(groups.get(initial(page)) ?? []), page]);
  return (
    <div className="mw-category">
      {[...groups].map(([letter, items]) => (
        <div key={letter} className="mw-category-group">
          <h3>{letter}</h3>
          <ul>
            {items.map((p) => (
              <li key={p.key}>
                <Link to="/wiki/$" params={{ _splat: p.key }}>
                  {p.title.replace(/^Category:/, "")}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** A category page's subcategories and pages. */
export function CategoryMembers({
  name,
  pages,
  subcategories,
}: {
  name: string;
  pages: PageSummary[];
  subcategories: PageSummary[];
}) {
  return (
    <>
      {subcategories.length > 0 && (
        <div className="mw-category-section">
          <h2>Subcategories</h2>
          <p>
            This category has the following {plural(subcategories.length, "subcategory", "subcategories")}, out of{" "}
            {subcategories.length} total.
          </p>
          <TitleColumns pages={subcategories} />
        </div>
      )}
      <div className="mw-category-section">
        <h2>Pages in category “{name}”</h2>
        {pages.length > 0 ? (
          <>
            <p>
              The following {plural(pages.length, "page is", "pages are")} in this category, out of {pages.length} total.
            </p>
            <TitleColumns pages={pages} />
          </>
        ) : (
          <p>This category currently contains no pages.</p>
        )}
      </div>
    </>
  );
}

/** Special:Categories. */
export function CategoryList({ categories }: { categories: CategoryCount[] }) {
  const sorted = [...categories].sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
  return (
    <ul>
      {sorted.map((c) => (
        <li key={c.key}>
          <Link to="/wiki/$" params={{ _splat: c.key }}>
            {c.name}
          </Link>{" "}
          ({plural(c.count, "member", "members")})
        </li>
      ))}
    </ul>
  );
}

/** Special:RecentChanges: the pages changed most recently, by day, each with its history on GitHub. */
export function RecentChanges({ pages }: { pages: PageSummary[] }) {
  const days = new Map<string, PageSummary[]>();
  for (const page of pages) {
    if (!page.updated) continue;
    const day = formatDate(page.updated);
    days.set(day, [...(days.get(day) ?? []), page]);
  }
  return (
    <div className="mw-changeslist">
      {[...days].map(([day, items]) => (
        <section key={day}>
          <h4>{day}</h4>
          <ul>
            {items.map((p) => {
              const file = contentFile(p.key);
              const time = p.updated && formatTime(p.updated);
              return (
                <li key={p.key}>
                  {file && (
                    <>
                      (<a href={historyUrl(sourceFile(file))}>hist</a>) . .{" "}
                    </>
                  )}
                  <Link to="/wiki/$" params={{ _splat: p.key }}>
                    {p.title}
                  </Link>
                  {time && `; ${time}`}
                  {p.categories.length > 0 && (
                    <span className="mw-changeslist-comment"> . . ({p.categories.join(", ")})</span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** Special:WhatLinksHere/<title>. */
export function WhatLinksHere({ target, pages }: { target: string; pages: PageSummary[] }) {
  const link = (
    <Link to="/wiki/$" params={{ _splat: target }}>
      {displayTitle(target)}
    </Link>
  );
  if (pages.length === 0) return <p>No pages link to {link}.</p>;
  return (
    <>
      <p>The following pages link to {link}:</p>
      <ul>
        {pages.map((p) => (
          <li key={p.key}>
            <Link to="/wiki/$" params={{ _splat: p.key }}>
              {p.title}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Special:WantedPages: titles linked to but not written, most wanted first. */
export function WantedList({ wanted }: { wanted: Array<{ key: string; title: string; linkedFrom: number }> }) {
  if (wanted.length === 0) return <p>Every linked page exists.</p>;
  return (
    <ol className="special">
      {wanted.map((w) => (
        <li key={w.key}>
          <Link to="/wiki/$" params={{ _splat: w.key }} className="new">
            {w.title}
          </Link>{" "}
          (
          <Link to="/wiki/$" params={{ _splat: `Special:WhatLinksHere/${w.key}` }}>
            {plural(w.linkedFrom, "link", "links")}
          </Link>
          )
        </li>
      ))}
    </ol>
  );
}
