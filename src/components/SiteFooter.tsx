// The footer of MediaWiki's Vector 2022 skin: when the page last changed, the
// license, and links about the wiki.
import { Link } from "@tanstack/react-router";

import logoUrl from "../assets/olai-logo-white.png";
import { formatDate, formatTime } from "../lib/dates";
import { CONTRIBUTE_URL, GITHUB_REPO, LICENSE, MAIN_SITE, SITE_NAME } from "../lib/site";

const PROJECT_LINKS = [
  { label: `About ${SITE_NAME}`, key: "Open_Lakehouse_Wiki:About" },
  { label: "Style guide", key: "Open_Lakehouse_Wiki:Style_guide" },
  { label: "Glossary", key: "Open_Lakehouse_Wiki:Glossary" },
];

export function SiteFooter({ updated }: { updated?: string | undefined }) {
  const time = updated && formatTime(updated);
  return (
    <footer className="mw-footer">
      <ul className="mw-footer-info">
        {updated && (
          <li>
            This page was last edited on {formatDate(updated)}
            {time && `, at ${time} (UTC)`}.
          </li>
        )}
        <li>
          Content is available under{" "}
          <a href={LICENSE.url} rel="license">
            {LICENSE.fullName}
          </a>{" "}
          unless otherwise noted.
        </li>
      </ul>
      <div className="mw-footer-bottom">
        <ul className="mw-footer-places">
          {PROJECT_LINKS.map((link) => (
            <li key={link.key}>
              <Link to="/wiki/$" params={{ _splat: link.key }}>
                {link.label}
              </Link>
            </li>
          ))}
          <li>
            <a href={CONTRIBUTE_URL}>Writing pages in MDX</a>
          </li>
          <li>
            <a href={GITHUB_REPO}>The wiki on GitHub</a>
          </li>
          <li>
            <a href={MAIN_SITE}>openlakehouse.io</a>
          </li>
        </ul>
        <a href={MAIN_SITE} className="mw-footer-badge" aria-label="Open Lakehouse">
          <img src={logoUrl} alt="" width={2000} height={687} />
        </a>
      </div>
    </footer>
  );
}
