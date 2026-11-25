import { HeadContent, Outlet, Scripts, createRootRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { SearchProvider } from "../components/search/SearchDialog";
import { SiteFooter } from "../components/SiteFooter";
import { SiteHeader } from "../components/SiteHeader";
import { NotFoundView } from "../components/wiki/NotFoundView";
import { pageHead } from "../lib/seo";
import { themeScript } from "../lib/theme";
import appCss from "../styles/app.css?url";

export const Route = createRootRoute({
  head: () => {
    const { meta } = pageHead({ path: "/wiki/Main_Page", type: "website" });
    return {
      meta: [{ charSet: "utf-8" }, { name: "viewport", content: "width=device-width, initial-scale=1" }, ...meta],
      links: [
        { rel: "stylesheet", href: appCss },
        { rel: "icon", href: "/wiki/favicon.ico", sizes: "any" },
        { rel: "icon", type: "image/png", sizes: "32x32", href: "/wiki/favicon-32x32.png" },
        { rel: "icon", type: "image/png", sizes: "16x16", href: "/wiki/favicon-16x16.png" },
        { rel: "apple-touch-icon", sizes: "180x180", href: "/wiki/apple-touch-icon.png" },
      ],
    };
  },
  shellComponent: RootDocument,
  component: RootLayout,
  notFoundComponent: () => <NotFoundView />,
});

function RootDocument({ children }: { children: ReactNode }) {
  return (
    // themeScript sets the theme class before paint, so React must not treat
    // the difference from the prerendered HTML as a hydration error.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootLayout() {
  return (
    <SearchProvider>
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="flex-1">
          <Outlet />
        </main>
        <SiteFooter />
      </div>
    </SearchProvider>
  );
}
