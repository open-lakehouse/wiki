import { existsSync, readFileSync, readdirSync } from "node:fs";

import mdx from "@mdx-js/rollup";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";
import { parse as parseYaml } from "yaml";

import { contentCollections } from "./plugins/content-collections.ts";
import { checkHome } from "./src/lib/home.ts";
import { mdxOptions } from "./plugins/mdx.ts";
import { PREFIX_OF, SPECIAL_PAGES, parseTitle, wikiHref } from "./src/lib/titles.ts";

const categoryKey = (name: string) => parseTitle(`${PREFIX_OF.category}:${name}`).key;

// Every page in src/content/: its key, and the categories its frontmatter
// puts it in.
function readPages(): Array<{ key: string; redirect: boolean; categories: string[] }> {
  const dirs = [
    ["src/content/wiki", (name: string) => name],
    ["src/content/category", (name: string) => `${PREFIX_OF.category}:${name}`],
    ["src/content/project", (name: string) => `${PREFIX_OF.project}:${name}`],
  ] as const;
  return dirs.flatMap(([dir, key]) =>
    existsSync(dir)
      ? readdirSync(dir)
          .filter((file) => file.endsWith(".mdx"))
          .map((file) => {
            const text = readFileSync(`${dir}/${file}`, "utf8");
            const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? "";
            const data = (parseYaml(frontmatter) ?? {}) as { categories?: unknown; redirect?: unknown };
            return {
              key: parseTitle(key(file.slice(0, -".mdx".length))).key,
              redirect: Boolean(data.redirect),
              // A redirect is in no category (src/lib/pages.ts).
              categories: data.redirect ? [] : [data.categories ?? []].flat().map(String),
            };
          })
      : [],
  );
}

const pageIndex = readPages();
// Every page's URL, listed so each page is prerendered even if nothing links to it.
const pages = pageIndex.map((page) => wikiHref(page.key));
const known = new Set(pageIndex.map((page) => page.key));
// The categories that exist, as src/lib/resolve-page.ts decides: those with a
// page of their own, and those with pages or subcategories in them.
const categories = new Set([
  ...pageIndex.filter((page) => parseTitle(page.key).ns === "category").map((page) => page.key),
  ...pageIndex.flatMap((page) => page.categories.map(categoryKey)),
]);
// Every page's Markdown (src/lib/page-markdown.ts), categories included; a
// redirect has none.
const redirects = new Set(pageIndex.filter((page) => page.redirect).map((page) => page.key));
const markdown = [...new Set([...known, ...categories])]
  .filter((key) => !redirects.has(key))
  .map((key) => `${wikiHref(key)}.md`);

const SPECIAL = [
  "Special:AllPages",
  "Special:Categories",
  "Special:RecentChanges",
  "Special:WantedPages",
  "Special:Search",
].map((key) => wikiHref(key));

// The Main Page's curated titles (src/lib/home.ts) must be pages, not
// redirects: a broken path step or featured title fails the build.
const homeProblems = checkHome((key) =>
  redirects.has(key) ? "redirect" : known.has(key) || categories.has(key) ? "page" : "missing",
);
const checkHomePlugin = {
  name: "olw-check-home",
  buildStart() {
    if (homeProblems.length) {
      throw new Error(`src/lib/home.ts names pages that don't exist:\n  ${homeProblems.join("\n  ")}`);
    }
  },
};

/** The files at the site's root, outside /wiki/. */
const ROOT_FILES = ["/robots.txt", "/sitemap.xml", "/llms.txt", "/llms-full.txt"];

export default defineConfig({
  // Everything stays under /wiki/, as when openlakehouse.io proxied /wiki/*
  // here, except ROOT_FILES.
  build: { assetsDir: "wiki/assets" },
  plugins: [
    checkHomePlugin,
    contentCollections(),
    { enforce: "pre", ...mdx(mdxOptions) },
    tailwindcss(),
    tanstackStart({
      pages: [...pages, ...markdown, ...SPECIAL, "/wiki/search-index.json", ...ROOT_FILES].map((path) => ({ path })),
      prerender: {
        enabled: true,
        crawlLinks: true,
        // Skip links to pages, categories and special pages that don't exist:
        // they are 404s, and failOnError (on by default) fails the build on a
        // 404.
        filter: ({ path }) => {
          if (ROOT_FILES.includes(path)) return true;
          if (!path.startsWith("/wiki/") || /[?#]/.test(path)) return false;
          if (path.endsWith(".md")) return markdown.includes(path);
          const { key, ns, name } = parseTitle(decodeURIComponent(path.slice("/wiki/".length)));
          if (ns === "special") {
            const base = name.split("/")[0]!.toLowerCase();
            return SPECIAL_PAGES.some((special) => special.toLowerCase() === base);
          }
          if (ns === "category") return categories.has(key);
          return known.has(key) || path.endsWith(".json");
        },
      },
    }),
    nitro({
      // /wiki/ goes to the Main Page in one 301. Without this rule the router
      // first drops the trailing slash (307 to /wiki), then redirects. On
      // Vercel, Nitro makes this an edge redirect.
      routeRules: {
        "/wiki/": { redirect: { to: "/wiki/Main_Page", status: 301 } },
        // The pages' Markdown copies are static files; say what they are.
        "/wiki/**.md": { headers: { "content-type": "text/markdown; charset=utf-8" } },
      },
    }),
    viteReact(),
  ],
});
