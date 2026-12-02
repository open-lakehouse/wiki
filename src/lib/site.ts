// Site-wide constants.
import { WIKITEXT_DIR, contentFile } from "./titles.ts";

/** The wiki is served at openlakehouse.io/wiki, behind the main site. */
export const SITE_URL = "https://openlakehouse.io";
export const SITE_NAME = "Open Lakehouse Wiki";
export const SITE_DESCRIPTION =
  "The open lakehouse encyclopedia: open table formats, catalogs, engines and the people behind them, with every fact cited.";

/** The main site, linked from the main menu and the footer. */
export const MAIN_SITE = "https://openlakehouse.io";

/** Where the pages live. "Edit on GitHub" opens the page's source file here. */
export const GITHUB_REPO = "https://github.com/open-lakehouse/wiki";
export const GITHUB_BRANCH = "main";

export const editUrl = (file: string) => `${GITHUB_REPO}/edit/${GITHUB_BRANCH}/${file}`;
export const historyUrl = (file: string) => `${GITHUB_REPO}/commits/${GITHUB_BRANCH}/${file}`;
export const sourceUrl = (file: string) => `${GITHUB_REPO}/blob/${GITHUB_BRANCH}/${file}`;

/**
 * The file a page is written in, given its MDX file: what the page's GitHub
 * links open (Edit on GitHub, View history, View source, Create on GitHub).
 * Until the switch-over, that is the page's wikitext
 * (content/Main/Apache_Spark.wiki for src/content/wiki/Apache_Spark.mdx),
 * because `bun run convert:wiki` writes every MDX file from it: it overwrites
 * edits to the MDX and deletes MDX files that have no .wiki file. At the
 * switch-over, return the MDX file itself.
 */
export function sourceFile(mdx: string): string {
  const [, dir = "", name = ""] = /^src\/content\/(\w+)\/(.+)\.mdx$/.exec(mdx) ?? [];
  const wikitext = WIKITEXT_DIR[dir];
  return wikitext ? `${wikitext}/${name}.wiki` : mdx;
}

/** The guide to writing pages, for the header's "Contribute". */
export const CONTRIBUTE_URL = sourceUrl("docs/mdx-content.md");

/** A page's "Discussion" tab: the repository's issues that mention it. */
export const discussionUrl = (title: string) =>
  `${GITHUB_REPO}/issues?q=${encodeURIComponent(`is:issue "${title}"`)}`;

/** GitHub's new-file form for a page that doesn't exist yet, in its source folder. */
export function createUrl(key: string): string | undefined {
  const mdx = contentFile(key);
  if (!mdx) return undefined;
  const file = sourceFile(mdx); // e.g. "content/Main/Apache_Kafka.wiki"
  const slash = file.lastIndexOf("/");
  return `${GITHUB_REPO}/new/${GITHUB_BRANCH}/${file.slice(0, slash)}?filename=${encodeURIComponent(file.slice(slash + 1))}`;
}

export const LICENSE = {
  name: "CC BY-SA 4.0",
  fullName: "Creative Commons Attribution-ShareAlike 4.0",
  url: "https://creativecommons.org/licenses/by-sa/4.0/",
};

export const canonicalUrl = (path: string) => `${SITE_URL}${path}`;
