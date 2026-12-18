// What /wiki/<title> shows. Imported dynamically by the route loader, so the
// page index (./pages) stays out of the client bundle; the browser gets only
// the plain data each page returns.
import type { ArticleData } from "../components/wiki/ArticleLayout";
import { homeData, pathsThrough, type HomeData } from "./home-data";
import { loadPageModule, type Heading } from "./page-modules";
import {
  backlinks,
  categoryCounts,
  categoryMembers,
  contentPages,
  findIgnoringCase,
  getPage,
  missingTargets,
  recentlyUpdated,
  summarize,
  type CategoryCount,
  type Page,
  type PageSummary,
} from "./pages";
import { SITE_NAME } from "./site";
import { HOME_KEY, SPECIAL_PAGES, displayTitle, parseTitle, shortTitle } from "./titles";

export type SpecialName = (typeof SPECIAL_PAGES)[number];

export type PageData =
  | {
      kind: "home";
      key: string;
      title: string;
      description: string;
      file: string;
      updated?: string | undefined;
      history?: string | undefined;
      home: HomeData;
    }
  | { kind: "article"; article: ArticleData }
  | {
      kind: "category";
      key: string;
      title: string;
      description: string;
      file?: string | undefined;
      updated?: string | undefined;
      history?: string | undefined;
      /** The categories the category page itself is in. */
      categories: string[];
      pages: PageSummary[];
      subcategories: PageSummary[];
      headings: Heading[];
    }
  | {
      kind: "special";
      key: string;
      special: SpecialName;
      title: string;
      description: string;
      pages: PageSummary[];
      categories: CategoryCount[];
      target?: string | undefined;
      wanted?: Array<{ key: string; title: string; linkedFrom: number }>;
    }
  | { kind: "redirect"; to: string }
  | { kind: "missing"; key: string; title: string; ns: string };

async function article(page: Page): Promise<ArticleData> {
  const { headings, faq } = await loadPageModule(page.file);
  const missing = page.links.filter((target) => {
    // A link in another letter case reaches its page (one redirect away).
    if (getPage(target) || findIgnoringCase(target)) return false;
    return !(target.startsWith("Category:") && categoryMembers(target).pages.length > 0);
  });
  return {
    key: page.key,
    ns: page.ns,
    title: page.title,
    description: page.description,
    categories: page.categories,
    verified: page.verified,
    infobox: page.infobox,
    navbox: page.navbox,
    toc: page.toc,
    file: page.file,
    updated: page.updated,
    history: page.history,
    headings,
    faq: faq ?? [],
    missing,
    paths: page.ns === "main" ? pathsThrough(page.key) : [],
  };
}

const SPECIAL: Record<SpecialName, { title: string; description: string }> = {
  AllPages: { title: "All pages", description: "Every article and project page, A to Z." },
  Categories: { title: "Categories", description: "Every category, with the number of pages in it." },
  RecentChanges: { title: "Recent changes", description: "The pages changed most recently, newest first." },
  WhatLinksHere: { title: "What links here", description: "" },
  WantedPages: {
    title: "Wanted pages",
    description: "Pages that other pages link to but nobody has written yet, most wanted first.",
  },
  Search: { title: "Search", description: "Search titles, summaries and categories." },
};

function special(name: string, key: string): PageData {
  const [base = "", ...rest] = name.split("/");
  const which = (Object.keys(SPECIAL) as SpecialName[]).find((s) => s.toLowerCase() === base.toLowerCase());
  if (!which) return { kind: "missing", key, title: displayTitle(key), ns: "special" };
  const common = { kind: "special" as const, key, special: which, ...SPECIAL[which], pages: [], categories: [] };
  switch (which) {
    case "AllPages":
      return { ...common, pages: contentPages().map(summarize) };
    case "Categories":
      return { ...common, categories: categoryCounts() };
    case "RecentChanges":
      return { ...common, pages: recentlyUpdated(50).map((p) => ({ ...summarize(p), history: p.history })) };
    case "WhatLinksHere": {
      const target = parseTitle(rest.join("/")).key;
      return {
        ...common,
        target,
        title: `Pages that link to “${displayTitle(target)}”`,
        description: `The pages that link to ${displayTitle(target)}.`,
        pages: backlinks(target).map(summarize),
      };
    }
    case "WantedPages":
      return {
        ...common,
        wanted: [...missingTargets()]
          .filter(([target]) => !target.startsWith("Special:") && !findIgnoringCase(target))
          .map(([target, from]) => ({ key: target, title: displayTitle(target), linkedFrom: from.length }))
          .sort((a, b) => b.linkedFrom - a.linkedFrom || a.title.localeCompare(b.title)),
      };
    case "Search":
      return common;
  }
}

export async function resolvePage(key: string): Promise<PageData> {
  const { ns, name } = parseTitle(key);

  if (ns === "special") return special(name, key);

  const page = getPage(key);

  if (key === HOME_KEY && page) {
    return {
      kind: "home",
      key,
      title: SITE_NAME,
      description: page.description,
      file: page.file,
      updated: page.updated,
      history: page.history,
      home: homeData(),
    };
  }

  if (ns === "category") {
    const { pages, subcategories } = categoryMembers(key);
    if (!page && pages.length === 0 && subcategories.length === 0) {
      return { kind: "missing", key, title: displayTitle(key), ns };
    }
    const headings = page ? (await loadPageModule(page.file)).headings : [];
    return {
      kind: "category",
      key,
      title: shortTitle(key),
      description: page?.description || `Pages in the ${shortTitle(key)} category.`,
      file: page?.file,
      updated: page?.updated,
      history: page?.history,
      categories: page?.categories ?? [],
      pages: pages.map(summarize),
      subcategories: subcategories.map(summarize),
      headings,
    };
  }

  if (!page) {
    // MediaWiki titles are case-sensitive after the first letter, but a
    // reader typing /wiki/apache_spark means Apache_Spark.
    const match = findIgnoringCase(key);
    if (match) return { kind: "redirect", to: match.key };
    return { kind: "missing", key, title: displayTitle(key), ns };
  }
  if (page.redirect) return { kind: "redirect", to: page.redirect };
  return { kind: "article", article: await article(page) };
}
