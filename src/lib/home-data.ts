// What the Main Page shows, worked out at build time from the page index
// (content-collections.ts) and the curated lists in ./home.ts. Imported by the
// route loader (resolve-page.ts) and the Main Page's Markdown
// (page-markdown.ts), so it never reaches the browser.
import {
  COMPARISONS_CATEGORY,
  GOVERNANCE,
  PATHS,
  POPULAR_COMPARISONS,
  SEARCH_CHIPS,
  SEARCH_PLACEHOLDER,
  STACK,
  type Governance,
  type HomeLink,
  type LayerTone,
  type PathTone,
} from "./home.ts";
import { allPages, getPage, type Page } from "./pages.ts";
import { HOME_KEY, parseTitle } from "./titles.ts";

export interface HomeLinkData {
  key: string;
  label: string;
}

export interface HomeData {
  stats: { articles: number; verified: number; lifecycle: number };
  search: { placeholder: string; chips: HomeLinkData[] };
  stack: Array<{
    name: string;
    tone: LayerTone;
    hub: string;
    count: number;
    featured: Array<HomeLinkData & { badge?: { code: Governance; name: string } | undefined }>;
  }>;
  paths: Array<{ name: string; description: string; tone: PathTone; first: string; count: number }>;
  dyk: Array<{ key: string; html: string }>;
  releases: Array<{ key: string; title: string; version: string; full: string; date: string }>;
  lifecycle: Array<{ state: string; label: string; category: string; count: number }>;
  comparisons: { items: HomeLinkData[]; category: string };
}

/** The non-active <Status> states, in lifecycle order, with their categories. */
export const LIFECYCLE: ReadonlyArray<{ state: string; label: string; category: string }> = [
  { state: "experimental", label: "Experimental", category: "Experimental" },
  { state: "maintenance", label: "Maintenance", category: "Maintenance mode" },
  { state: "proposed", label: "Deprecation proposed", category: "Deprecation proposed" },
  { state: "deprecated", label: "Deprecated", category: "Deprecated" },
  { state: "removed", label: "Removed", category: "Removed" },
  { state: "archived", label: "Archived", category: "Archived" },
];

const DYK_LIMIT = 5;
const RELEASE_LIMIT = 6;

const categoryKey = (name: string) => parseTitle(`Category:${name}`).key;

/** Articles: the main namespace, without redirects and the Main Page. */
const articles = (): Page[] => allPages.filter((page) => page.ns === "main" && !page.redirect && page.key !== HOME_KEY);

function page(title: string): Page {
  const found = getPage(parseTitle(title).key);
  // checkHome (src/lib/home.ts) fails the build first; this is a backstop.
  if (!found || found.redirect) throw new Error(`src/lib/home.ts: "${title}" is not a page`);
  return found;
}

const link = (item: HomeLink): HomeLinkData => {
  const found = page(item.title);
  return { key: found.key, label: item.label ?? found.title };
};

/** "26.11 (stable line, …); 26.8 (LTS line)" → "26.11": the first version named. */
const shortVersion = (version: string) => version.split(/;|\s\(/)[0]!.trim();

const newestFirst = (a: string, b: string) => b.localeCompare(a);

let cached: HomeData | undefined;

export function homeData(): HomeData {
  if (cached) return cached;
  const all = articles();
  const inCategory = (page: Page, keys: Set<string>) => page.categories.some((name) => keys.has(categoryKey(name)));

  cached = {
    stats: {
      articles: all.length,
      verified: all.filter((page) => page.verified).length,
      lifecycle: all.filter((page) => page.statuses.some((state) => state !== "active")).length,
    },
    search: { placeholder: SEARCH_PLACEHOLDER, chips: SEARCH_CHIPS.map(link) },
    stack: STACK.map((layer) => {
      const keys = new Set(layer.categories.map(categoryKey));
      return {
        name: layer.name,
        tone: layer.tone,
        hub: categoryKey(layer.hub),
        count: all.filter((page) => inCategory(page, keys)).length,
        featured: layer.featured.map((item) => ({
          ...link(item),
          badge: item.badge && { code: item.badge, name: GOVERNANCE[item.badge] },
        })),
      };
    }),
    paths: PATHS.map((path) => ({
      name: path.name,
      description: path.description,
      tone: path.tone,
      first: page(path.steps[0]!).key,
      count: path.steps.length,
    })),
    dyk: all
      .filter((page) => page.dykHtml && page.verified)
      .sort((a, b) => newestFirst(a.verified!.date, b.verified!.date) || a.title.localeCompare(b.title))
      .slice(0, DYK_LIMIT)
      .map((page) => ({ key: page.key, html: page.dykHtml! })),
    releases: all
      .filter((page) => page.release)
      .sort((a, b) => newestFirst(a.release!.date, b.release!.date) || a.title.localeCompare(b.title))
      .slice(0, RELEASE_LIMIT)
      .map((page) => ({
        key: page.key,
        title: page.infobox?.name ?? page.title,
        version: shortVersion(page.release!.version),
        full: page.release!.version,
        date: page.release!.date,
      })),
    lifecycle: LIFECYCLE.map((item) => ({
      ...item,
      category: categoryKey(item.category),
      count: all.filter((page) => page.statuses.includes(item.state)).length,
    })),
    comparisons: { items: POPULAR_COMPARISONS.map(link), category: categoryKey(COMPARISONS_CATEGORY) },
  };
  return cached;
}

export interface PathStepData {
  name: string;
  tone: PathTone;
  step: number;
  count: number;
  prev?: HomeLinkData | undefined;
  next?: HomeLinkData | undefined;
}

/** The learning paths an article is a step in, for the bar at its top. */
export function pathsThrough(key: string): PathStepData[] {
  return PATHS.flatMap((path) => {
    const keys = path.steps.map((step) => parseTitle(step).key);
    const at = keys.indexOf(key);
    if (at < 0) return [];
    const neighbour = (i: number) => (i >= 0 && i < keys.length ? link({ title: path.steps[i]! }) : undefined);
    return [{ name: path.name, tone: path.tone, step: at + 1, count: keys.length, prev: neighbour(at - 1), next: neighbour(at + 1) }];
  });
}
