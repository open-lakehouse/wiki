import { HeadContent, Outlet, Scripts, createRootRoute } from "@tanstack/react-router";
import { Analytics } from "@vercel/analytics/react";
import type { ReactNode } from "react";

import { SiteHeader } from "../components/SiteHeader";
import { NotFoundView } from "../components/wiki/NotFoundView";
import { appearanceScript, useSystemTheme } from "../lib/appearance";
import { pageHead } from "../lib/seo";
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
    // appearanceScript sets the reader's text size, width, sidebars and theme
    // on <html> before paint, so React must not treat the difference from the
    // prerendered HTML as a hydration error.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: appearanceScript }} />
        <HeadContent />
      </head>
      <body>
        {children}
        {/* Vercel Web Analytics. On openlakehouse.io/wiki the script and its
            events go to the main site's /_vercel/insights, since that site
            proxies only /wiki/* here. */}
        <Analytics />
        <Scripts />
      </body>
    </html>
  );
}

function RootLayout() {
  useSystemTheme();
  return (
    <div className="vector-page">
      <a className="mw-jump-link" href="#content">
        Jump to content
      </a>
      <SiteHeader />
      <Outlet />
    </div>
  );
}
