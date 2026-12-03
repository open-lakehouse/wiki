// Page titles and URLs, the way MediaWiki formed them, so every URL of the old
// wiki keeps working: /wiki/Apache_Spark, /wiki/Category:Table_formats,
// /wiki/Open_Lakehouse_Wiki:Glossary.
//
// A page's *key* is its URL form ("Category:Table_formats"); its *title* is
// the display form ("Category:Table formats"). MediaWiki treats the first
// letter of a title as upper case, so "apache Spark" is "Apache Spark".

export const WIKI_PATH = "/wiki";
export const HOME_KEY = "Main_Page";

export type Namespace = "main" | "category" | "project" | "special";

/** Namespace prefixes, in URL form. Anything else before a colon is part of a main title. */
const PREFIXES: Record<string, Exclude<Namespace, "main">> = {
  Category: "category",
  Open_Lakehouse_Wiki: "project",
  Special: "special",
};

export const PREFIX_OF: Record<Exclude<Namespace, "main">, string> = {
  category: "Category",
  project: "Open_Lakehouse_Wiki",
  special: "Special",
};

const upperFirst = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s);

/** "open lakehouse" or "Open_lakehouse" → "Open_lakehouse". */
function normalizeName(name: string): string {
  return upperFirst(name.replace(/_/g, " ").replace(/\s+/g, " ").trim()).replace(/ /g, "_");
}

export interface ParsedTitle {
  ns: Namespace;
  /** The title without its namespace, in URL form: "Table_formats". */
  name: string;
  /** The whole title in URL form: "Category:Table_formats". */
  key: string;
}

/** Parses a title or URL path segment, in any spacing or first-letter case. */
export function parseTitle(raw: string): ParsedTitle {
  const text = raw.replace(/_/g, " ").trim();
  const colon = text.indexOf(":");
  if (colon > 0) {
    const prefix = normalizeName(text.slice(0, colon));
    const ns = PREFIXES[prefix];
    if (ns) {
      const name = normalizeName(text.slice(colon + 1));
      return { ns, name, key: `${PREFIX_OF[ns]}:${name}` };
    }
  }
  const name = normalizeName(text);
  return { ns: "main", name, key: name };
}

/** "Category:Table_formats" → "Category:Table formats". */
export function displayTitle(key: string): string {
  return key.replace(/_/g, " ");
}

/** The page title without a namespace, for headings: "Table formats". */
export function shortTitle(key: string): string {
  return parseTitle(key).name.replace(/_/g, " ");
}

// MediaWiki leaves these characters unescaped in its URLs.
const KEEP = /%(2C|3A|28|29|21|2A|40|24|3B|7E|27)/gi;

/** The path of a page: /wiki/Category:Table_formats, with an optional #anchor. */
export function wikiHref(keyOrTitle: string, anchor?: string): string {
  const { key } = parseTitle(keyOrTitle);
  const path = `${WIKI_PATH}/${encodeURIComponent(key).replace(KEEP, (m) => decodeURIComponent(m))}`;
  return anchor ? `${path}#${encodeURIComponent(anchor).replace(KEEP, (m) => decodeURIComponent(m))}` : path;
}

/** Parses the part of a URL after /wiki/ ("Category:Table_formats", percent-encoded or not). */
export function parseWikiPath(splat: string): ParsedTitle {
  let decoded = splat;
  try {
    decoded = decodeURIComponent(splat);
  } catch {
    // A stray % in the URL: keep the path as it is.
  }
  return parseTitle(decoded);
}

/** The MDX file of a page key, from the repository root: src/content/wiki/Apache_Spark.mdx. */
export function contentFile(key: string): string | undefined {
  const { ns, name } = parseTitle(key);
  if (ns === "special") return undefined;
  const dir = ns === "main" ? "wiki" : ns;
  return `src/content/${dir}/${name}.mdx`;
}

/** The folder of wikitext that each folder of src/content/ is converted from, until the switch-over. */
export const WIKITEXT_DIR: Record<string, string> = {
  wiki: "content/Main",
  category: "content/Category",
  project: "content/Open_Lakehouse_Wiki",
};
