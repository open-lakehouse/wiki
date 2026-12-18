// An article, as the MediaWiki wiki laid it out: the infobox floated beside
// the lead, the "Last verified" box (Template:Verified), the body, then the
// navigation box. The frame around it is PageLayout's.
import { useMemo, type ReactNode } from "react";

import { formatDate } from "../../lib/dates";
import type { PathStepData } from "../../lib/home-data";
import type { Infobox as InfoboxData } from "../../lib/infobox";
import type { FaqEntry, Heading } from "../../lib/page-modules";
import { displayTitle, type Namespace } from "../../lib/titles";
import { MissingPages } from "../mdx/WikiLink";
import { Infobox } from "./Infobox";
import { Navbox } from "./Navbox";
import { PathBar } from "./PathBar";
import { PageLayout } from "./PageLayout";

export interface ArticleData {
  key: string;
  ns: Exclude<Namespace, "special">;
  title: string;
  description: string;
  categories: string[];
  verified?: { date: string; againstHtml: string } | undefined;
  infobox?: InfoboxData | undefined;
  navbox: boolean;
  toc: boolean;
  file: string;
  updated?: string | undefined;
  history?: string | undefined;
  headings: Heading[];
  /** The "Frequently asked questions" entries, for the page's FAQPage JSON-LD. */
  faq: FaqEntry[];
  /** Pages this one links to that don't exist. */
  missing: string[];
  /** The Main Page's learning paths this article is a step in. */
  paths: PathStepData[];
}

export function ArticleLayout({ page, children }: { page: ArticleData; children: ReactNode }) {
  const missing = useMemo(() => new Set(page.missing), [page.missing]);
  return (
    <PageLayout
      page={{
        key: page.key,
        ns: page.ns,
        // MediaWiki titled project pages with their namespace: "Open Lakehouse Wiki:Glossary".
        title: page.ns === "main" ? page.title : displayTitle(page.key),
        file: page.file,
        updated: page.updated,
        history: page.history,
        categories: page.categories,
        headings: page.toc ? page.headings : [],
      }}
    >
      <div className="mw-parser-output">
        {page.paths.map((path) => (
          <PathBar key={path.name} path={path} />
        ))}
        {page.infobox && <Infobox infobox={page.infobox} />}
        {page.verified && (
          <div className="olw-verified">
            Last verified <time dateTime={page.verified.date}>{formatDate(page.verified.date)}</time>
            {page.verified.againstHtml && (
              <>
                {" "}
                against <span dangerouslySetInnerHTML={{ __html: page.verified.againstHtml }} />
              </>
            )}
            .
          </div>
        )}
        <MissingPages.Provider value={missing}>{children}</MissingPages.Provider>
        {page.navbox && <Navbox current={page.key} />}
      </div>
    </PageLayout>
  );
}
