import { createFileRoute } from "@tanstack/react-router";

import { allPages } from "../../lib/pages";
import { searchRecord } from "../../lib/search";

// Prerendered to a static file; the search dialog fetches it on first use.
export const Route = createFileRoute("/wiki/search-index.json")({
  server: {
    handlers: {
      GET: () => {
        const records = allPages.filter((page) => !page.redirect).map(searchRecord);
        return new Response(`${JSON.stringify({ version: 1, records })}\n`, {
          headers: { "Content-Type": "application/json; charset=utf-8" },
        });
      },
    },
  },
});
