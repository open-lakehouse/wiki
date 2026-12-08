// The Main Page, as on the MediaWiki wiki: no title above the tabs, the hero
// (formerly .olw-hero in Main_Page.wiki), then the Main Page's topic cards
// (its MDX body, src/content/wiki/Main_Page.mdx).
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { CONTRIBUTE_URL, SITE_NAME } from "../../lib/site";
import { HOME_KEY } from "../../lib/titles";
import { PageLayout } from "./PageLayout";

export function WikiHome({
  file,
  updated,
  history,
  children,
}: {
  file: string;
  updated?: string | undefined;
  history?: string | undefined;
  children: ReactNode;
}) {
  return (
    <PageLayout page={{ key: HOME_KEY, ns: "main", title: "Main Page", file, updated, history, hideTitle: true }}>
      <div className="mw-parser-output">
        <div className="olw-hero">
          <h1 className="olw-hero-title">{SITE_NAME}</h1>
          <p className="olw-hero-sub">
            The open reference for the{" "}
            <Link to="/wiki/$" params={{ _splat: "Open_lakehouse" }}>
              open lakehouse
            </Link>{" "}
            and the{" "}
            <Link to="/wiki/$" params={{ _splat: "Agentic_lakehouse" }}>
              agentic lakehouse
            </Link>
            : open table formats, catalogs, engines, pipelines, and the AI agents that work on them. Every fact is cited
            and dated. Anyone can <a href={CONTRIBUTE_URL}>propose a change</a> on GitHub.
          </p>
        </div>
        {children}
      </div>
    </PageLayout>
  );
}
