import { createFileRoute } from "@tanstack/react-router";

import { allPages, categoryCounts } from "../lib/pages";
import { SITE_URL } from "../lib/site";
import { wikiHref } from "../lib/titles";

// The sitemap (sitemaps.org protocol), prerendered to /sitemap.xml: every
// published page at its canonical URL, with the date it last changed. A
// category is published if it has a page or pages in it.
const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" };
const escapeXml = (text: string) => text.replace(/[&<>"']/g, (char) => ESCAPES[char]!);

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: () => {
        const pages = allPages.filter((page) => !page.redirect);
        const keys = new Set(pages.map((page) => page.key));
        const entries = [
          ...pages.map((page) => ({ key: page.key, updated: page.updated })),
          ...categoryCounts()
            .filter((category) => !keys.has(category.key))
            .map((category) => ({ key: category.key, updated: undefined })),
        ]
          .map(({ key, updated }) => ({ loc: `${SITE_URL}${wikiHref(key)}`, updated }))
          .sort((a, b) => (a.loc < b.loc ? -1 : a.loc > b.loc ? 1 : 0));
        const urls = entries.map(
          ({ loc, updated }) =>
            `  <url><loc>${escapeXml(loc)}</loc>${updated ? `<lastmod>${escapeXml(updated)}</lastmod>` : ""}</url>`,
        );
        const xml = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          ...urls,
          "</urlset>",
        ].join("\n");
        return new Response(`${xml}\n`, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
      },
    },
  },
});
