import { existsSync, readdirSync } from "node:fs";

import mdx from "@mdx-js/rollup";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

import { contentCollections } from "./plugins/content-collections.ts";
import { mdxOptions } from "./plugins/mdx.ts";
import { PREFIX_OF, SPECIAL_PAGES, parseTitle, wikiHref } from "./src/lib/titles.ts";

// Every page's URL, from the files in src/content/. Listed so each page is
// prerendered even if nothing links to it.
function pagePaths(): string[] {
  const dirs = [
    ["src/content/wiki", (name: string) => name],
    ["src/content/category", (name: string) => `${PREFIX_OF.category}:${name}`],
    ["src/content/project", (name: string) => `${PREFIX_OF.project}:${name}`],
  ] as const;
  return dirs.flatMap(([dir, key]) =>
    existsSync(dir)
      ? readdirSync(dir)
          .filter((file) => file.endsWith(".mdx"))
          .map((file) => wikiHref(key(file.slice(0, -".mdx".length))))
      : [],
  );
}

const pages = pagePaths();
const known = new Set(pages.map((path) => parseTitle(decodeURIComponent(path.slice("/wiki/".length))).key));

const SPECIAL = [
  "Special:AllPages",
  "Special:Categories",
  "Special:RecentChanges",
  "Special:WantedPages",
  "Special:Search",
].map((key) => wikiHref(key));

/** The files at the site's root, outside /wiki/. */
const ROOT_FILES = ["/robots.txt", "/sitemap.xml"];

export default defineConfig({
  // Everything stays under /wiki/, as when openlakehouse.io proxied /wiki/*
  // here: only robots.txt and sitemap.xml are at the root.
  build: { assetsDir: "wiki/assets" },
  plugins: [
    contentCollections(),
    { enforce: "pre", ...mdx(mdxOptions) },
    tailwindcss(),
    tanstackStart({
      pages: [...pages, ...SPECIAL, "/wiki/search-index.json", ...ROOT_FILES].map((path) => ({ path })),
      prerender: {
        enabled: true,
        crawlLinks: true,
        // Skip links to pages that don't exist yet, and to special pages that
        // don't exist: they are 404s, and a 404 fails the build. Categories
        // are prerendered when a page links to them.
        filter: ({ path }) => {
          if (ROOT_FILES.includes(path)) return true;
          if (!path.startsWith("/wiki/") || /[?#]/.test(path)) return false;
          const { key, ns, name } = parseTitle(decodeURIComponent(path.slice("/wiki/".length)));
          if (ns === "special") {
            const base = name.split("/")[0]!.toLowerCase();
            return SPECIAL_PAGES.some((special) => special.toLowerCase() === base);
          }
          return ns === "category" || known.has(key) || path.endsWith(".json");
        },
      },
    }),
    nitro({
      // /wiki/ goes to the Main Page in one 301. Without this rule the router
      // first drops the trailing slash (307 to /wiki), then redirects. On
      // Vercel, Nitro makes this an edge redirect.
      routeRules: { "/wiki/": { redirect: { to: "/wiki/Main_Page", status: 301 } } },
    }),
    viteReact(),
  ],
});
