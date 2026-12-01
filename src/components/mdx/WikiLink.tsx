// Links in page bodies. A link to another wiki page navigates in the app; a
// link to a page that doesn't exist gets MediaWiki's red-link class, "new";
// other links are external and get rel="nofollow", as the wiki's did, and
// the class "external" for their icon.
import { Link } from "@tanstack/react-router";
import clsx from "clsx";
import { createContext, useContext, type AnchorHTMLAttributes } from "react";

import { parseWikiPath } from "../../lib/titles";

/** Keys of the pages this page links to that don't exist. */
export const MissingPages = createContext<ReadonlySet<string>>(new Set());

export function WikiLink({ href = "", className, children, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  const missing = useContext(MissingPages);
  if (href.startsWith("/wiki/")) {
    const [path = "", hash] = href.slice("/wiki/".length).split("#");
    const key = parseWikiPath(path).key;
    const isMissing = missing.has(key);
    return (
      <Link
        to="/wiki/$"
        params={{ _splat: key }}
        hash={hash}
        className={clsx(className, isMissing && "new")}
        title={isMissing ? `${key.replace(/_/g, " ")} (page does not exist)` : rest.title}
      >
        {children}
      </Link>
    );
  }
  if (href.startsWith("#")) {
    return (
      <a href={href} className={className} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <a href={href} className={clsx("external", className)} rel="nofollow noopener" {...rest}>
      {children}
    </a>
  );
}
