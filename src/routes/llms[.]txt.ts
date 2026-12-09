import { createFileRoute } from "@tanstack/react-router";

// Prerendered to /llms.txt (https://llmstxt.org): the wiki for language
// models, every page linked to its Markdown (src/lib/page-markdown.ts).
export const Route = createFileRoute("/llms.txt")({
  server: {
    handlers: {
      GET: async () => {
        const { llmsTxt } = await import("../lib/page-markdown");
        return new Response(llmsTxt(), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
      },
    },
  },
});
