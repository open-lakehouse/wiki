// The header of MediaWiki's Vector 2022 skin: the main menu, the logo and
// search, then the Appearance button (when that menu isn't in the sidebar)
// and, where MediaWiki had "Create account" and "Log in", the links for
// contributors, since pages are edited on GitHub.
import { Link, useNavigate } from "@tanstack/react-router";
import clsx from "clsx";
import { Menu, Search } from "lucide-react";
import { useState } from "react";

import logoUrl from "../assets/wiki-icon.png";
import { CONTRIBUTE_URL, GITHUB_REPO, MAIN_SITE, SITE_NAME } from "../lib/site";
import { HOME_KEY } from "../lib/titles";
import { Dropdown, MenuSection } from "./Dropdown";
import { GitHubIcon } from "./icons/GitHubIcon";
import { SearchBox, loadIndex } from "./search/Search";
import { AppearanceDropdown } from "./wiki/Appearance";

// The wiki's sidebar (formerly MediaWiki:Sidebar), as page keys and labels.
const NAVIGATION: ReadonlyArray<readonly [key: string, label: string]> = [
  [HOME_KEY, "Main page"],
  ["Open_lakehouse", "Open lakehouse"],
  ["Agentic_lakehouse", "Agentic lakehouse"],
  ["Special:AllPages", "All pages"],
  ["Special:RecentChanges", "Recent changes"],
];

const TOPICS: ReadonlyArray<readonly [key: string, label: string]> = [
  ["Category:Table_formats", "Table formats"],
  ["Category:Catalogs", "Catalogs"],
  ["Category:Query_engines", "Engines"],
  ["Category:Pipelines_and_orchestration", "Pipelines"],
  ["Category:AI_agents", "AI agents"],
];

const CONTRIBUTE: ReadonlyArray<readonly [key: string, label: string]> = [
  ["Open_Lakehouse_Wiki:Style_guide", "Style guide"],
  ["Special:WantedPages", "Wanted pages"],
];

// The main site's sections: the wiki shares its domain.
const MAIN_SITE_LINKS = [
  { label: "Technologies", href: `${MAIN_SITE}/technologies` },
  { label: "Guides", href: `${MAIN_SITE}/agentic-lakehouse` },
  { label: "Architectures", href: `${MAIN_SITE}/reference-architectures` },
  { label: "Blog", href: `${MAIN_SITE}/blog` },
  { label: "Learn", href: `${MAIN_SITE}/learn` },
  { label: "Community", href: `${MAIN_SITE}/community` },
];

function WikiItems({ items }: { items: ReadonlyArray<readonly [string, string]> }) {
  return items.map(([key, label]) => (
    <li key={key}>
      <Link to="/wiki/$" params={{ _splat: key }}>
        {label}
      </Link>
    </li>
  ));
}

function MainMenu({ close }: { close: () => void }) {
  const navigate = useNavigate();
  // Special:Random, in the browser: any article from the search index.
  const randomPage = async () => {
    try {
      const { records } = await loadIndex();
      const articles = records.filter((r) => r.ns === "main" && r.key !== HOME_KEY);
      const pick = articles[Math.floor(Math.random() * articles.length)];
      if (pick) void navigate({ to: "/wiki/$", params: { _splat: pick.key } });
    } catch {
      void navigate({ to: "/wiki/$", params: { _splat: "Special:AllPages" } });
    }
    close();
  };
  return (
    <nav className="vector-main-menu" aria-label="Main menu">
      <div className="vector-pinnable-header">
        <div className="vector-pinnable-header-label">Main menu</div>
        <button type="button" className="vector-pin-button" onClick={close}>
          hide
        </button>
      </div>
      <MenuSection>
        <WikiItems items={NAVIGATION} />
        <li>
          <a
            href="/wiki/Special:AllPages"
            onClick={(event) => {
              event.preventDefault();
              void randomPage();
            }}
          >
            Random page
          </a>
        </li>
      </MenuSection>
      <MenuSection label="Topics">
        <WikiItems items={TOPICS} />
      </MenuSection>
      <MenuSection label="Contribute">
        <WikiItems items={CONTRIBUTE} />
        <li>
          <a href={CONTRIBUTE_URL}>Writing pages in MDX</a>
        </li>
        <li>
          <a href={GITHUB_REPO}>The wiki on GitHub</a>
        </li>
      </MenuSection>
      <MenuSection label="openlakehouse.io">
        {MAIN_SITE_LINKS.map((link) => (
          <li key={link.label}>
            <a href={link.href}>{link.label}</a>
          </li>
        ))}
      </MenuSection>
    </nav>
  );
}

export function SiteHeader() {
  // Phones: the search box opens over the header.
  const [searching, setSearching] = useState(false);
  return (
    <header className={clsx("vector-header", searching && "is-searching")}>
      <div className="vector-header-start">
        <Dropdown
          className="vector-main-menu-landmark"
          label="Main menu"
          button={<Menu aria-hidden="true" className="h-5 w-5" />}
          buttonClassName="vector-icon-button"
        >
          {(close) => <MainMenu close={close} />}
        </Dropdown>
        <Link to="/wiki/$" params={{ _splat: HOME_KEY }} className="mw-logo">
          <img className="mw-logo-icon" src={logoUrl} alt="" width={200} height={200} />
          <span className="mw-logo-wordmark">{SITE_NAME}</span>
        </Link>
      </div>
      <SearchBox expanded={searching} onExpandedChange={setSearching} />
      <div className="vector-header-end">
        <button
          type="button"
          className="vector-icon-button vector-search-toggle"
          aria-label={`Search ${SITE_NAME}`}
          onClick={() => setSearching(true)}
        >
          <Search aria-hidden="true" className="h-5 w-5" />
        </button>
        <AppearanceDropdown />
        <nav className="vector-user-links" aria-label="Contribute">
          <a href={CONTRIBUTE_URL} className="vector-user-links-contribute">
            Contribute
          </a>
          <a href={GITHUB_REPO} aria-label="The wiki on GitHub" title="The wiki on GitHub">
            <GitHubIcon className="h-4 w-4" />
            <span className="vector-user-links-label">GitHub</span>
          </a>
        </nav>
      </div>
    </header>
  );
}
