import { createRouter } from "@tanstack/react-router";

import { routeTree } from "./routeTree.gen";

export function getRouter() {
  return createRouter({
    routeTree,
    // MediaWiki's URLs have no trailing slash: /wiki/Apache_Spark.
    trailingSlash: "never",
    // …and keep these characters as they are, as MediaWiki did:
    // /wiki/Category:Table_formats, /wiki/Job,_stage_and_task.
    pathParamsAllowedCharacters: [":", ",", ";", "@", "$"],
    scrollRestoration: true,
    defaultPreload: "intent",
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
