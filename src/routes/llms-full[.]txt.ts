import { createFileRoute } from "@tanstack/react-router";

// Prerendered to /llms-full.txt: every page as Markdown, in one file
// (src/lib/page-markdown.ts).
export const Route = createFileRoute("/llms-full.txt")({
  server: {
    handlers: {
      GET: async () => {
        const { llmsFullTxt } = await import("../lib/page-markdown");
        return new Response(llmsFullTxt(), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
      },
    },
  },
});
