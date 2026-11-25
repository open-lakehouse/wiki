// Site-wide constants.

/** The wiki is served at openlakehouse.io/wiki, behind the main site. */
export const SITE_URL = "https://openlakehouse.io";
export const SITE_NAME = "Open Lakehouse Wiki";
export const SITE_DESCRIPTION =
  "The open lakehouse encyclopedia: open table formats, catalogs, engines and the people behind them, with every fact cited.";

/** The main site's sections, linked from the header and footer. */
export const MAIN_SITE = "https://openlakehouse.io";

/** Where the pages live. "Edit this page" opens the page's file here. */
export const GITHUB_REPO = "https://github.com/open-lakehouse/wiki";
export const GITHUB_BRANCH = "main";

export const editUrl = (file: string) => `${GITHUB_REPO}/edit/${GITHUB_BRANCH}/${file}`;
export const historyUrl = (file: string) => `${GITHUB_REPO}/commits/${GITHUB_BRANCH}/${file}`;

export const LICENSE = {
  name: "CC BY-SA 4.0",
  url: "https://creativecommons.org/licenses/by-sa/4.0/",
};

export const canonicalUrl = (path: string) => `${SITE_URL}${path}`;
