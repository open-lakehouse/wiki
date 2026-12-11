// The Main Page, as on the MediaWiki wiki: no title above the tabs. A hero
// with the wiki's numbers and search, the open lakehouse stack, learning
// paths, "Did you know …", the latest releases, the lifecycle of what the
// wiki covers and popular comparisons. The curated parts are in
// src/lib/home.ts; the rest is worked out from the pages (src/lib/home-data.ts).
// Anything still written by hand is the MDX body of Main_Page.mdx, shown last.
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { formatShortDate } from "../../lib/dates";
import type { HomeData } from "../../lib/home-data";
import { CONTRIBUTE_URL, LICENSE, MAIN_SITE, SITE_NAME } from "../../lib/site";
import { HOME_KEY } from "../../lib/titles";
import { SearchBox } from "../search/Search";
import { PageLayout } from "./PageLayout";

const WikiPageLink = ({ to, className, children }: { to: string; className?: string; children: ReactNode }) => (
  <Link to="/wiki/$" params={{ _splat: to }} className={className}>
    {children}
  </Link>
);

const More = ({ to, children }: { to: string; children: ReactNode }) => (
  <WikiPageLink to={to} className="olw-more">
    {children}
    <span aria-hidden="true"> ▸</span>
  </WikiPageLink>
);

const plural = (n: number, one: string, many: string) => `${n.toLocaleString("en")} ${n === 1 ? one : many}`;

function Hero({ data }: { data: HomeData }) {
  const { stats, search } = data;
  return (
    <section className="olw-hero" aria-labelledby="olw-hero-title">
      <div className="olw-hero-text">
        <h1 id="olw-hero-title" className="olw-hero-title">
          {SITE_NAME}
        </h1>
        <p className="olw-hero-sub">
          The cited, vendor-neutral reference for the <WikiPageLink to="Open_lakehouse">open lakehouse</WikiPageLink>{" "}
          and the <WikiPageLink to="Agentic_lakehouse">agentic lakehouse</WikiPageLink>.
        </p>
        <ul className="olw-hero-stats">
          <li>
            <b>{stats.articles.toLocaleString("en")}</b> articles
          </li>
          <li>
            <b>{stats.verified.toLocaleString("en")}</b> with a verified date
          </li>
          <li>
            <b>{stats.lifecycle.toLocaleString("en")}</b> with a lifecycle status
          </li>
        </ul>
      </div>
      <div className="olw-hero-search">
        <SearchBox variant="hero" placeholder={search.placeholder} />
        <ul className="olw-chips" aria-label="Popular topics">
          {search.chips.map((chip) => (
            <li key={chip.key}>
              <WikiPageLink to={chip.key} className="olw-chip">
                {chip.label}
              </WikiPageLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Stack({ data }: { data: HomeData }) {
  return (
    <section className="olw-home-section" aria-labelledby="Explore_the_stack">
      <h2 id="Explore_the_stack" className="olw-home-heading">
        Explore the stack
        <small>each layer opens its hub page · badges show where a project is governed</small>
      </h2>
      <ol className="olw-stack">
        {data.stack.map((layer) => (
          <li key={layer.name} className={`olw-layer olw-layer-${layer.tone}`}>
            {/* The row's link: it covers the row, under the article links. */}
            <WikiPageLink to={layer.hub} className="olw-layer-name">
              {layer.name}
              <span className="sr-only">, {plural(layer.count, "article", "articles")}</span>
            </WikiPageLink>
            <ul className="olw-layer-items">
              {layer.featured.map((item) => (
                <li key={item.key}>
                  <WikiPageLink to={item.key} className="olw-layer-item">
                    {item.label}
                    {item.badge && (
                      <span className="olw-badge" title={item.badge.name}>
                        <span aria-hidden="true">{item.badge.code}</span>
                        <span className="sr-only">({item.badge.name})</span>
                      </span>
                    )}
                  </WikiPageLink>
                </li>
              ))}
            </ul>
            <span className="olw-layer-count" aria-hidden="true">
              {layer.count.toLocaleString("en")} ▸
            </span>
          </li>
        ))}
      </ol>
      <p className="olw-stack-note">
        <b>ASF</b> = Apache Software Foundation · <b>LF</b> = Linux Foundation · <b>SPEC</b> = open API or format
        specification. A badge appears only where the article states and cites who governs the project.{" "}
        <WikiPageLink to="Category:Governance_and_security">Governance and security</WikiPageLink> and{" "}
        <WikiPageLink to="Cost_of_a_query">cost</WikiPageLink> run across every layer.
      </p>
    </section>
  );
}

function Paths({ data }: { data: HomeData }) {
  return (
    <section className="olw-home-section" aria-labelledby="Start_a_path">
      <h2 id="Start_a_path" className="olw-home-heading">
        Start a path
      </h2>
      <ul className="olw-paths">
        {data.paths.map((path) => (
          <li key={path.name} className={`olw-path olw-tone-${path.tone}`}>
            <h3 className="olw-path-title">
              <WikiPageLink to={path.first}>{path.name}</WikiPageLink>
            </h3>
            <p className="olw-path-description">{path.description}</p>
            <p className="olw-path-count">
              {plural(path.count, "page", "pages")}
              <span aria-hidden="true"> ▸</span>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function DidYouKnow({ data }: { data: HomeData }) {
  if (data.dyk.length === 0) return null;
  return (
    <section className="olw-home-section" aria-labelledby="Did_you_know">
      <h2 id="Did_you_know" className="olw-home-heading">
        Did you know …
      </h2>
      <ul className="olw-dyk">
        {data.dyk.map((fact) => (
          <li key={fact.key}>
            … that <span dangerouslySetInnerHTML={{ __html: fact.html }} />?
          </li>
        ))}
      </ul>
      <More to="Special:RecentChanges">Recently changed articles</More>
    </section>
  );
}

function Releases({ data }: { data: HomeData }) {
  return (
    <section className="olw-home-section" aria-labelledby="Latest_releases">
      <h2 id="Latest_releases" className="olw-home-heading">
        Latest releases
      </h2>
      <ul className="olw-releases">
        {data.releases.map((release) => (
          <li key={release.key}>
            <WikiPageLink to={release.key}>{release.title}</WikiPageLink>
            <code title={release.full === release.version ? undefined : release.full}>{release.version}</code>
            <time dateTime={release.date}>{formatShortDate(release.date)}</time>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Lifecycle({ data }: { data: HomeData }) {
  return (
    <section className="olw-home-section" aria-labelledby="Lifecycle">
      <h2 id="Lifecycle" className="olw-home-heading">
        Lifecycle
      </h2>
      <p className="olw-lifecycle-intro">Every article states where its subject is, with the version and a source.</p>
      <ol className="olw-lifecycle">
        <li className="olw-lifecycle-state">
          <span className="olw-pill olw-pill-active">Active</span>
          <span className="olw-lifecycle-count is-text">all others</span>
        </li>
        {data.lifecycle.map((item) => (
          <li key={item.state} className="olw-lifecycle-state">
            <WikiPageLink to={item.category} className={`olw-pill olw-pill-${item.state}`}>
              {item.label}
            </WikiPageLink>
            <span className="olw-lifecycle-count">
              {item.count.toLocaleString("en")}
              <span className="sr-only"> {item.count === 1 ? "article" : "articles"}</span>
            </span>
          </li>
        ))}
      </ol>
      <More to="Open_Lakehouse_Wiki:Style_guide">What each status means</More>
    </section>
  );
}

function Comparisons({ data }: { data: HomeData }) {
  return (
    <section className="olw-home-section" aria-labelledby="Popular_comparisons">
      <h2 id="Popular_comparisons" className="olw-home-heading">
        Popular comparisons
      </h2>
      <ul className="olw-comparisons">
        {data.comparisons.items.map((item) => (
          <li key={item.key}>
            <WikiPageLink to={item.key}>{item.label}</WikiPageLink>
          </li>
        ))}
      </ul>
      <More to={data.comparisons.category}>All comparisons</More>
    </section>
  );
}

const FOOTER_LINKS: ReadonlyArray<readonly [key: string, label: string]> = [
  ["Open_Lakehouse_Wiki:Glossary", "Glossary"],
  ["Special:AllPages", "All pages"],
  ["Special:Categories", "All categories"],
  ["Special:WantedPages", "Wanted pages"],
  ["Open_Lakehouse_Wiki:About", "How this wiki works"],
  ["Open_Lakehouse_Wiki:Style_guide", "Style guide"],
];

function HomeFooter() {
  return (
    <nav className="olw-home-footer" aria-label="About the wiki">
      <ul>
        {FOOTER_LINKS.map(([key, label]) => (
          <li key={key}>
            <WikiPageLink to={key}>{label}</WikiPageLink>
          </li>
        ))}
        <li>
          <a href={CONTRIBUTE_URL}>Contribute on GitHub</a>
        </li>
        <li>
          <a href={`${MAIN_SITE}/agentic-lakehouse`}>The agentic lakehouse guide</a>
        </li>
      </ul>
      <span className="olw-home-license">
        Content under <a href={LICENSE.url}>{LICENSE.name}</a>
      </span>
    </nav>
  );
}

export function WikiHome({
  file,
  updated,
  history,
  data,
  children,
}: {
  file: string;
  updated?: string | undefined;
  history?: string | undefined;
  data: HomeData;
  children: ReactNode;
}) {
  return (
    <PageLayout page={{ key: HOME_KEY, ns: "main", title: "Main Page", file, updated, history, hideTitle: true }}>
      <div className="mw-parser-output olw-home">
        <Hero data={data} />
        <div className="olw-home-main">
          <Stack data={data} />
          <div className="olw-home-side">
            <Paths data={data} />
            <DidYouKnow data={data} />
          </div>
        </div>
        <div className="olw-home-row">
          <Releases data={data} />
          <Lifecycle data={data} />
          <Comparisons data={data} />
        </div>
        {children}
        <HomeFooter />
      </div>
    </PageLayout>
  );
}
