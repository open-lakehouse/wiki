import { createFileRoute } from "@tanstack/react-router";

import { SITE_URL } from "../lib/site";

// Prerendered to /robots.txt: crawl everything, and here is the sitemap.
export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: () =>
        new Response(`User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`, {
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        }),
    },
  },
});
