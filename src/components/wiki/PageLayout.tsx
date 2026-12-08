// Every page's frame, from MediaWiki's Vector 2022 skin: the contents in the
// left sidebar, the title and its tabs (Page and Discussion; Read, Edit on
// GitHub, View history and Tools), the Appearance menu in the right sidebar,
// then the page, its categories and the footer. Where the sidebars go is the
// reader's choice, applied by CSS from <html>'s data attributes
// (src/lib/appearance.ts), so the prerendered page needs no re-render.
import { Link } from "@tanstack/react-router";
import clsx from "clsx";
import { Check, ChevronDown } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import type { Heading } from "../../lib/page-modules";
import {
  canonicalUrl,
  createUrl,
  discussionUrl,
  editUrl,
  historyUrl,
  sourceUrl,
} from "../../lib/site";
import { HOME_KEY, parseTitle, wikiHref, type Namespace } from "../../lib/titles";
import { Dropdown, MenuSection } from "../Dropdown";
import { SiteFooter } from "../SiteFooter";
import { AppearancePanel } from "./Appearance";
import { TableOfContents, TocDropdown } from "./TableOfContents";

export interface PageChrome {
  /** The page's title in URL form; none for an address that isn't a title. */
  key?: string | undefined;
  ns: Namespace;
  /** The title above the tabs. */
  title: string;
  /** The page's MDX file, from the repository root, if it has one. */
  file?: string | undefined;
  /** When the page last changed (ISO), for the footer. */
  updated?: string | undefined;
  /** The file whose GitHub history is the page's, if not `file` (see git-dates.ts). */
  history?: string | undefined;
  categories?: string[] | undefined;
  /** The page's headings, for the contents. */
  headings?: Heading[] | undefined;
  /** The page doesn't exist yet. */
  missing?: boolean | undefined;
  /** The title isn't shown (the Main Page has its own). */
  hideTitle?: boolean | undefined;
}

const NAMESPACE_TAB: Record<Namespace, string> = {
  main: "Page",
  category: "Category",
  project: "Project page",
  special: "Special page",
};

interface View {
  label: string;
  href?: string;
  title?: string;
}

function views(page: PageChrome): View[] {
  if (page.ns === "special" || !page.key) return [];
  const create = page.missing ? createUrl(page.key) : undefined;
  const list: View[] = [{ label: "Read" }];
  if (page.file) {
    list.push({ label: "Edit on GitHub", href: editUrl(page.file), title: "Edit this page's MDX file on GitHub" });
    list.push({ label: "View history", href: historyUrl(page.history ?? page.file), title: "Past changes to this page, on GitHub" });
  } else if (create) {
    list.push({ label: "Create on GitHub", href: create, title: "Create this page on GitHub" });
  }
  return list;
}

function ViewLink({ view, selfKey }: { view: View; selfKey: string }) {
  return view.href ? (
    <a href={view.href} title={view.title}>
      {view.label}
    </a>
  ) : (
    <Link to="/wiki/$" params={{ _splat: selfKey }} aria-current="page">
      {view.label}
    </Link>
  );
}

function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <button
      type="button"
      className="vector-menu-button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(url);
          setCopied(true);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => setCopied(false), 1400);
        } catch {
          // No clipboard (an insecure origin, say): nothing to do.
        }
      }}
    >
      {copied ? (
        <>
          Link copied <Check aria-hidden="true" className="inline h-3.5 w-3.5" />
        </>
      ) : (
        "Copy link"
      )}
    </button>
  );
}

/** "Tools": what links here, the link, the page's source, printing. */
function PageTools({ page, pageViews }: { page: PageChrome; pageViews: View[] }) {
  const linkable = page.key && page.ns !== "special" && !page.missing;
  return (
    <Dropdown
      className="vector-page-tools"
      label="Tools"
      button={
        <>
          Tools <ChevronDown aria-hidden="true" className="h-4 w-4" />
        </>
      }
      buttonClassName="vector-tab-button"
      align="end"
    >
      {(close) => (
        <div className="vector-tools">
          <div className="vector-pinnable-header">
            <div className="vector-pinnable-header-label">Tools</div>
          </div>
          {pageViews.length > 0 && page.key && (
            <MenuSection label="Actions" className="vector-tools-actions">
              {pageViews.map((view) => (
                <li key={view.label}>
                  <ViewLink view={view} selfKey={page.key!} />
                </li>
              ))}
            </MenuSection>
          )}
          {page.key && (
            <MenuSection label="General">
              {linkable && (
                <li>
                  <Link to="/wiki/$" params={{ _splat: `Special:WhatLinksHere/${page.key}` }}>
                    What links here
                  </Link>
                </li>
              )}
              <li>
                <CopyLink url={canonicalUrl(wikiHref(page.key))} />
              </li>
              {page.file && (
                <li>
                  <a href={sourceUrl(page.file)}>View source</a>
                </li>
              )}
            </MenuSection>
          )}
          <MenuSection label="Print/export">
            <li>
              <button
                type="button"
                className="vector-menu-button"
                onClick={() => {
                  close();
                  window.print();
                }}
              >
                Printable version
              </button>
            </li>
          </MenuSection>
        </div>
      )}
    </Dropdown>
  );
}

function PageToolbar({ page }: { page: PageChrome }) {
  const pageViews = views(page);
  const tab = page.key === HOME_KEY ? "Main Page" : NAMESPACE_TAB[page.ns];
  return (
    <div className="vector-page-toolbar">
      <nav className="vector-tabs" aria-label="Namespaces">
        <ul>
          <li className={clsx("vector-tab is-selected", page.missing && "is-new")}>
            {page.key ? (
              <Link to="/wiki/$" params={{ _splat: page.key }} aria-current="page">
                {tab}
              </Link>
            ) : (
              <span>{tab}</span>
            )}
          </li>
          {page.ns !== "special" && (
            <li className="vector-tab">
              <a href={discussionUrl(page.title)} title="Discuss this page in the wiki's GitHub issues">
                Discussion
              </a>
            </li>
          )}
        </ul>
      </nav>
      <div className="vector-page-toolbar-end">
        {pageViews.length > 0 && page.key && (
          <nav className="vector-tabs vector-views" aria-label="Views">
            <ul>
              {pageViews.map((view) => (
                <li key={view.label} className={clsx("vector-tab", !view.href && "is-selected")}>
                  <ViewLink view={view} selfKey={page.key!} />
                </li>
              ))}
            </ul>
          </nav>
        )}
        <PageTools page={page} pageViews={pageViews} />
      </div>
    </div>
  );
}

/** "Categories: A | B", at the end of the page. */
export function CategoryLinks({ categories }: { categories: string[] }) {
  return (
    <div className="catlinks" role="navigation" aria-label="Categories">
      <Link to="/wiki/$" params={{ _splat: "Special:Categories" }}>
        {categories.length === 1 ? "Category" : "Categories"}
      </Link>
      :{" "}
      <ul>
        {categories.map((name) => (
          <li key={name}>
            <Link to="/wiki/$" params={{ _splat: parseTitle(`Category:${name}`).key }}>
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PageLayout({ page, children }: { page: PageChrome; children: ReactNode }) {
  const toc = (page.headings ?? []).filter((h) => h.depth <= 3);
  const hasToc = toc.length > 1;
  return (
    <div className={clsx("vector-page-inner", hasToc && "has-toc")}>
      {hasToc && (
        <div className="vector-column-start">
          <nav className="vector-column-start-inner" aria-label="Contents">
            <TableOfContents items={toc} placement="sidebar" />
          </nav>
        </div>
      )}
      <div className="mw-content-container">
        <main id="content" className="mw-body">
          <header className="vector-page-titlebar">
            {hasToc && <TocDropdown items={toc} />}
            {!page.hideTitle && <h1 className="firstHeading">{page.title}</h1>}
          </header>
          <PageToolbar page={page} />
          <div className="vector-column-end">
            <nav className="vector-column-end-inner" aria-label="Appearance">
              <AppearancePanel placement="sidebar" />
            </nav>
          </div>
          <div id="bodyContent" className="vector-body">
            {children}
            {page.categories && page.categories.length > 0 && <CategoryLinks categories={page.categories} />}
          </div>
        </main>
      </div>
      <SiteFooter updated={page.updated} />
    </div>
  );
}
