// Links in page bodies. A link to another wiki page navigates in the app; a
// link to a page that doesn't exist is marked, as MediaWiki's red links were;
// other links are external and get rel="nofollow", as the wiki's did.
import { Link } from "@tanstack/react-router";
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
        className={isMissing ? [className, "missing"].filter(Boolean).join(" ") : className}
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
    <a href={href} className={className} rel="nofollow noopener" {...rest}>
      {children}
    </a>
  );
}
