// <head> tags for a page: title, description, canonical URL and Open Graph,
// the page's Markdown, and "noindex" for pages search engines should leave
// out, and the page's JSON-LD (./json-ld).
import { jsonLdScript } from "./json-ld";
import { SITE_DESCRIPTION, SITE_NAME, canonicalUrl } from "./site";

export function pageHead({
  title,
  description,
  path,
  type = "article",
  noindex = false,
  markdown = false,
  jsonLd,
}: {
  title?: string | undefined;
  description?: string | undefined;
  path: string;
  type?: "article" | "website";
  /** Special and missing pages, as MediaWiki marked them. */
  noindex?: boolean;
  /** The page has a Markdown copy at its URL plus .md (src/lib/page-markdown.ts). */
  markdown?: boolean;
  /** Structured data for the page (articleJsonLd in ./json-ld), serialized and escaped there. */
  jsonLd?: Record<string, unknown> | undefined;
}) {
  const fullTitle = title && title !== SITE_NAME ? `${title} — ${SITE_NAME}` : SITE_NAME;
  const text = description || SITE_DESCRIPTION;
  const url = canonicalUrl(path);
  return {
    meta: [
      { title: fullTitle },
      { name: "description", content: text },
      { property: "og:title", content: fullTitle },
      { property: "og:description", content: text },
      { property: "og:type", content: type },
      { property: "og:url", content: url },
      { property: "og:site_name", content: SITE_NAME },
      { name: "twitter:card", content: "summary" },
      ...(noindex ? [{ name: "robots", content: "noindex" }] : []),
    ],
    links: [
      { rel: "canonical", href: url },
      ...(markdown ? [{ rel: "alternate", type: "text/markdown", href: `${url}.md` }] : []),
    ],
    scripts: jsonLd ? [jsonLdScript(jsonLd)] : [],
  };
}
