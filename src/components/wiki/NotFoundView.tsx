// A page that doesn't exist yet, an unknown special page, or an address that
// isn't a page, with MediaWiki's wording.
import { Link } from "@tanstack/react-router";

import { createUrl } from "../../lib/site";
import { HOME_KEY, displayTitle, parseTitle } from "../../lib/titles";
import { PageLayout } from "./PageLayout";

export function NotFoundView({ pageKey }: { pageKey?: string }) {
  if (!pageKey) {
    return (
      <PageLayout page={{ ns: "special", title: "Page not found" }}>
        <div className="mw-parser-output noarticletext">
          <p>
            There is no page at this address. It may have moved or been renamed. Try{" "}
            <Link to="/wiki/$" params={{ _splat: "Special:Search" }}>
              searching the wiki
            </Link>
            , or go to the{" "}
            <Link to="/wiki/$" params={{ _splat: HOME_KEY }}>
              Main Page
            </Link>
            .
          </p>
        </div>
      </PageLayout>
    );
  }

  const { ns } = parseTitle(pageKey);
  if (ns === "special") {
    return (
      <PageLayout page={{ key: pageKey, ns, title: "No such special page" }}>
        <div className="mw-parser-output noarticletext">
          <p>
            You have requested an invalid special page. The wiki's special pages are{" "}
            <Link to="/wiki/$" params={{ _splat: "Special:AllPages" }}>
              All pages
            </Link>
            ,{" "}
            <Link to="/wiki/$" params={{ _splat: "Special:Categories" }}>
              Categories
            </Link>
            ,{" "}
            <Link to="/wiki/$" params={{ _splat: "Special:RecentChanges" }}>
              Recent changes
            </Link>
            ,{" "}
            <Link to="/wiki/$" params={{ _splat: "Special:WantedPages" }}>
              Wanted pages
            </Link>{" "}
            and{" "}
            <Link to="/wiki/$" params={{ _splat: "Special:Search" }}>
              Search
            </Link>
            .
          </p>
        </div>
      </PageLayout>
    );
  }

  const title = displayTitle(pageKey);
  const create = createUrl(pageKey);
  return (
    <PageLayout page={{ key: pageKey, ns, title, missing: true }}>
      <div className="mw-parser-output noarticletext">
        <p>
          There is currently no text in this page. You can{" "}
          <Link to="/wiki/$" params={{ _splat: "Special:Search" }} search={{ search: title }}>
            search for this page title
          </Link>{" "}
          in other pages
          {create ? (
            <>
              , or <a href={create}>create this page on GitHub</a>.
            </>
          ) : (
            "."
          )}
        </p>
      </div>
    </PageLayout>
  );
}
