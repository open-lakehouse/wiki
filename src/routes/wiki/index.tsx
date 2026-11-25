import { createFileRoute, redirect } from "@tanstack/react-router";

// As on MediaWiki: /wiki and /wiki/ are the Main Page.
export const Route = createFileRoute("/wiki/")({
  beforeLoad: () => {
    throw redirect({ to: "/wiki/$", params: { _splat: "Main_Page" }, statusCode: 301 });
  },
});
