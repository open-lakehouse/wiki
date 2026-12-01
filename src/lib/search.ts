// The records behind /wiki/search-index.json.
import type { Page } from "./pages.ts";

export interface SearchRecord {
  key: string;
  ns: string;
  title: string;
  description: string;
  categories: string;
  /** Other names for the subject, from the infobox. */
  aliases: string;
}

export function searchRecord(page: Page): SearchRecord {
  const alias = page.infobox?.rows.find((row) => row.key === "also_known_as");
  return {
    key: page.key,
    ns: page.ns,
    title: page.ns === "category" ? `Category: ${page.title.replace(/^Category:/, "")}` : page.title,
    description: page.description,
    categories: page.categories.join(" · "),
    aliases: alias ? alias.html.replace(/<[^>]+>/g, "") : "",
  };
}
