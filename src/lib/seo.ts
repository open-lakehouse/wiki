// <head> tags for a page: title, description, canonical URL and Open Graph.
import { SITE_DESCRIPTION, SITE_NAME, canonicalUrl } from "./site";

export function pageHead({
  title,
  description,
  path,
  type = "article",
}: {
  title?: string | undefined;
  description?: string | undefined;
  path: string;
  type?: "article" | "website";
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
    ],
    links: [{ rel: "canonical", href: url }],
  };
}
