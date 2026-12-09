import { createFileRoute } from "@tanstack/react-router";

import { parseWikiPath } from "../../lib/titles";

// /wiki/<Page>.md: the page as Markdown (src/lib/page-markdown.ts),
// prerendered for every page.
export const Route = createFileRoute("/wiki/{$page}.md")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const { markdownFor } = await import("../../lib/page-markdown");
        const markdown = markdownFor(parseWikiPath(params.page).key);
        return markdown
          ? new Response(markdown, { headers: { "Content-Type": "text/markdown; charset=utf-8" } })
          : new Response("There is no page with this title.\n", {
              status: 404,
              headers: { "Content-Type": "text/plain; charset=utf-8" },
            });
      },
    },
  },
});
