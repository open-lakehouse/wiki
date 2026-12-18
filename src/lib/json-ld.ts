// Structured data (schema.org JSON-LD) for an article's <head>: the article
// itself, plus an FAQPage when the page has a "Frequently asked questions"
// section (plugins/remark-faq.ts). Built as plain objects from the page's own
// data and serialized here, so no page text reaches the <script> unescaped.
import type { FaqEntry } from "../../plugins/remark-faq.ts";
import { SITE_NAME, SITE_URL } from "./site.ts";

export type { FaqEntry };

// "<" ends a <script> element ("</script>", "<!--"), ">" and "&" are escaped
// with it, and U+2028 and U+2029 end a line in older JavaScript parsers. Each
// becomes its JSON escape (backslash, "u", four hex digits), so the JSON still
// parses to the same value.
const UNSAFE = new Set(["<", ">", "&", String.fromCharCode(0x2028), String.fromCharCode(0x2029)]);

const escapeChar = (char: string) => "\\u" + char.charCodeAt(0).toString(16).padStart(4, "0");

/** JSON for the body of a <script type="application/ld+json">. */
export function serializeJsonLd(value: unknown): string {
  const json = JSON.stringify(value);
  if (json === undefined) throw new Error("serializeJsonLd: the value has no JSON form");
  let out = "";
  for (const char of json) out += UNSAFE.has(char) ? escapeChar(char) : char;
  return out;
}

export interface ArticleJsonLdInput {
  /** "main" articles are TechArticles; project pages are Articles. */
  ns: string;
  title: string;
  description: string;
  /** The page's canonical URL. */
  url: string;
  /** The page's last change, an ISO 8601 time from git (src/lib/git-dates.ts). */
  updated?: string | undefined;
  /** The frontmatter's verified.date, used when there is no change date. */
  verifiedDate?: string | undefined;
  faq: FaqEntry[];
}

/** One JSON-LD document: the article, and an FAQPage if the page has an FAQ. */
export function articleJsonLd(page: ArticleJsonLdInput): Record<string, unknown> {
  const modified = page.updated || page.verifiedDate;
  const article: Record<string, unknown> = {
    "@type": page.ns === "main" ? "TechArticle" : "Article",
    "@id": `${page.url}#article`,
    headline: page.title,
    ...(page.description ? { description: page.description } : {}),
    url: page.url,
    mainEntityOfPage: page.url,
    inLanguage: "en",
    ...(modified ? { dateModified: modified } : {}),
    isPartOf: { "@type": "WebSite", name: SITE_NAME, url: `${SITE_URL}/wiki/Main_Page` },
    publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
  };
  const graph: Record<string, unknown>[] = [article];
  const faq = page.faq.filter((entry) => entry.question && entry.answer);
  if (faq.length > 0) {
    graph.push({
      "@type": "FAQPage",
      "@id": `${page.url}#faq`,
      url: page.url,
      mainEntity: faq.map((entry) => ({
        "@type": "Question",
        name: entry.question,
        acceptedAnswer: { "@type": "Answer", text: entry.answer },
      })),
    });
  }
  return { "@context": "https://schema.org", "@graph": graph };
}

/** The head `scripts` entry for a JSON-LD document. */
export function jsonLdScript(value: unknown): { type: string; children: string } {
  return { type: "application/ld+json", children: serializeJsonLd(value) };
}
