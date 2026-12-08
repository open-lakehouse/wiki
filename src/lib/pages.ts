// Lookups over the page index (content-collections.ts). Route loaders import
// this dynamically, so the index stays out of the client bundle: pages are
// prerendered and the browser only receives what each page's loader returns.
import { allArticles, allCategories, allProjectPages } from "content-collections";

import { parseTitle, shortTitle } from "./titles.ts";

export type Page = (typeof allArticles)[number];

const all: Page[] = [...allArticles, ...allCategories, ...allProjectPages];
const byKey = new Map(all.map((page) => [page.key, page]));

export const allPages = all;

export const getPage = (key: string): Page | undefined => byKey.get(key);

const byLowerKey = new Map(all.map((page) => [page.key.toLowerCase(), page]));

/** The page whose key matches `key` in any letter case, if one does. */
export const findIgnoringCase = (key: string): Page | undefined => byLowerKey.get(key.toLowerCase());

const categoryKey = (name: string) => parseTitle(`Category:${name}`).key;

/** The fields a list of pages needs, for loader data. */
export interface PageSummary {
  key: string;
  title: string;
  description: string;
  categories: string[];
  updated?: string | undefined;
  verified?: string | undefined;
  /** The key to file the page under in category lists, when it isn't the title. */
  sort?: string | undefined;
  /** The file whose GitHub history is the page's (Recent changes only). */
  history?: string | undefined;
}

export function summarize(page: Page): PageSummary {
  return {
    key: page.key,
    title: page.title,
    description: page.description,
    categories: page.categories,
    updated: page.updated,
    verified: page.verified?.date,
    ...(page.sort ? { sort: page.sort } : {}),
  };
}

const bySortKey = (a: Page, b: Page) =>
  (a.sort ?? a.title).localeCompare(b.sort ?? b.title, "en", { sensitivity: "base" });

const isContent = (page: Page) => !page.redirect;

/** Articles and project pages, without redirects, sorted by title. */
export const contentPages = () => all.filter((p) => p.ns !== "category" && isContent(p)).sort(bySortKey);

/** The pages in a category, and its subcategories. */
export function categoryMembers(key: string): { pages: Page[]; subcategories: Page[] } {
  const members = all.filter((p) => isContent(p) && p.categories.some((c) => categoryKey(c) === key));
  return {
    pages: members.filter((p) => p.ns !== "category").sort(bySortKey),
    subcategories: members.filter((p) => p.ns === "category").sort(bySortKey),
  };
}

export interface CategoryCount {
  key: string;
  name: string;
  count: number;
  description: string;
}

/** Every category that has pages (with or without its own page), largest first. */
export function categoryCounts(): CategoryCount[] {
  const counts = new Map<string, number>();
  for (const page of all) {
    if (!isContent(page) || page.ns === "category") continue;
    for (const c of page.categories) counts.set(categoryKey(c), (counts.get(categoryKey(c)) ?? 0) + 1);
  }
  return [...counts]
    .map(([key, count]) => ({
      key,
      name: shortTitle(key),
      count,
      description: getPage(key)?.description ?? "",
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/** Pages linking to `key`. */
export const backlinks = (key: string): Page[] =>
  all.filter((p) => isContent(p) && p.links.includes(key)).sort(bySortKey);

/** Most recently changed content pages. */
export const recentlyUpdated = (limit: number): Page[] =>
  all
    .filter((p) => isContent(p) && p.ns === "main" && p.updated)
    .sort((a, b) => (b.updated ?? "").localeCompare(a.updated ?? ""))
    .slice(0, limit);

/** Link targets with no page, and which pages link to each. */
export function missingTargets(): Map<string, string[]> {
  const missing = new Map<string, string[]>();
  for (const page of all) {
    for (const target of page.links) {
      if (byKey.has(target)) continue;
      // A category with members but no description page still exists.
      if (target.startsWith("Category:") && categoryMembers(target).pages.length) continue;
      missing.set(target, [...(missing.get(target) ?? []), page.key]);
    }
  }
  return missing;
}
