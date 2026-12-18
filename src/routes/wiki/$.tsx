import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { Suspense } from "react";

import { mdxComponents } from "../../components/mdx";
import { ArticleLayout } from "../../components/wiki/ArticleLayout";
import {
  CategoryList,
  CategoryMembers,
  RecentChanges,
  TitleColumns,
  WantedList,
  WhatLinksHere,
} from "../../components/wiki/ListPage";
import { NotFoundView } from "../../components/wiki/NotFoundView";
import { PageLayout } from "../../components/wiki/PageLayout";
import { SearchResults } from "../../components/wiki/SearchResults";
import { WikiHome } from "../../components/wiki/WikiHome";
import { usePageModule } from "../../lib/page-modules";
import type { PageData, SpecialName } from "../../lib/resolve-page";
import { articleJsonLd } from "../../lib/json-ld";
import { pageHead } from "../../lib/seo";
import { canonicalUrl } from "../../lib/site";
import { displayTitle, parseWikiPath, wikiHref } from "../../lib/titles";

/** What a URL shows; a missing page or a redirect ends in the loader. */
type FoundPage = Exclude<PageData, { kind: "missing" | "redirect" }>;

// Every wiki URL: /wiki/Apache_Spark, /wiki/Category:Table_formats,
// /wiki/Open_Lakehouse_Wiki:Glossary, /wiki/Special:AllPages.
export const Route = createFileRoute("/wiki/$")({
  validateSearch: (search: Record<string, unknown>): { search?: string } =>
    typeof search.search === "string" ? { search: search.search } : {},
  loader: async ({ params }): Promise<FoundPage> => {
    const splat = params._splat ?? "";
    const { key } = parseWikiPath(splat);
    const { resolvePage } = await import("../../lib/resolve-page");
    const data = await resolvePage(key);
    // A redirect page, or another letter case of a title: one 301 to it.
    if (data.kind === "redirect") {
      throw redirect({ to: "/wiki/$", params: { _splat: data.to }, statusCode: 301 });
    }
    // Another spelling of the same title (Apache Spark) → its URL. Compared
    // decoded, so percent-encoding alone never redirects.
    if (key !== safeDecode(splat)) throw redirect({ to: "/wiki/$", params: { _splat: key }, statusCode: 301 });
    // No such page: MediaWiki's "there is currently no text in this page" (or
    // "no such special page"), sent with a 404 so search engines skip it.
    if (data.kind === "missing") throw notFound({ data: { key: data.key } });
    return data;
  },
  head: ({ loaderData, params, match }) => {
    const path = wikiHref(params._splat ?? "");
    if (!loaderData) {
      const missing = match.status === "notFound";
      return pageHead({ path, title: missing ? "Not found" : undefined, noindex: missing });
    }
    switch (loaderData.kind) {
      case "home":
        return pageHead({
          path,
          title: loaderData.title,
          description: loaderData.description,
          type: "website",
          markdown: true,
        });
      case "article": {
        const { article } = loaderData;
        return pageHead({
          path,
          title: article.title,
          description: article.description,
          markdown: true,
          jsonLd: articleJsonLd({
            ns: article.ns,
            title: article.title,
            description: article.description,
            url: canonicalUrl(path),
            updated: article.updated,
            verifiedDate: article.verified?.date,
            faq: article.faq,
          }),
        });
      }
      case "category":
        return pageHead({ path, title: displayTitle(loaderData.key), description: loaderData.description, markdown: true });
      case "special":
        return pageHead({
          path,
          title: loaderData.title,
          description: loaderData.description,
          type: "website",
          noindex: true,
        });
    }
  },
  component: WikiPage,
  notFoundComponent: ({ data }) => <NotFoundView pageKey={(data as { key?: string } | undefined)?.key} />,
});

/** Special pages that open with their description, as MediaWiki's lists do. */
const WITH_INTRO: ReadonlySet<SpecialName> = new Set(["AllPages", "Categories", "RecentChanges", "WantedPages"]);

function safeDecode(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

function Body({ file }: { file: string }) {
  const { default: Content } = usePageModule(file);
  return <Content components={mdxComponents} />;
}

function WikiPage() {
  const data = Route.useLoaderData();
  const { search } = Route.useSearch();

  switch (data.kind) {
    case "home":
      return (
        <WikiHome file={data.file} updated={data.updated} history={data.history} data={data.home}>
          <Suspense>
            <Body file={data.file} />
          </Suspense>
        </WikiHome>
      );

    case "article":
      return (
        <ArticleLayout page={data.article}>
          <Suspense>
            <Body file={data.article.file} />
          </Suspense>
        </ArticleLayout>
      );

    case "category":
      return (
        <PageLayout
          page={{
            key: data.key,
            ns: "category",
            title: displayTitle(data.key),
            file: data.file,
            updated: data.updated,
            history: data.history,
            categories: data.categories,
            headings: data.headings,
          }}
        >
          <div className="mw-parser-output">
            {data.file && (
              <Suspense>
                <Body file={data.file} />
              </Suspense>
            )}
            <CategoryMembers name={data.title} pages={data.pages} subcategories={data.subcategories} />
          </div>
        </PageLayout>
      );

    case "special":
      return (
        <PageLayout page={{ key: data.key, ns: "special", title: data.title }}>
          {WITH_INTRO.has(data.special) && <p className="mw-special-intro">{data.description}</p>}
          {data.special === "AllPages" && <TitleColumns pages={data.pages} />}
          {data.special === "Categories" && <CategoryList categories={data.categories} />}
          {data.special === "RecentChanges" && <RecentChanges pages={data.pages} />}
          {data.special === "WhatLinksHere" && data.target && <WhatLinksHere target={data.target} pages={data.pages} />}
          {data.special === "WantedPages" && <WantedList wanted={data.wanted ?? []} />}
          {data.special === "Search" && <SearchResults query={search ?? ""} />}
        </PageLayout>
      );
  }
}
