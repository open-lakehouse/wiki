import { createFileRoute, redirect } from "@tanstack/react-router";
import { Suspense } from "react";

import { mdxComponents } from "../../components/mdx";
import { ArticleLayout } from "../../components/wiki/ArticleLayout";
import { AlphabeticalIndex, CategoryGrid, ListHeader, ListShell, PageRows, WantedList } from "../../components/wiki/ListPage";
import { NotFoundView } from "../../components/wiki/NotFoundView";
import { SearchResults } from "../../components/wiki/SearchResults";
import { WikiHome } from "../../components/wiki/WikiHome";
import { usePageModule } from "../../lib/page-modules";
import type { PageData } from "../../lib/resolve-page";
import { pageHead } from "../../lib/seo";
import { parseWikiPath, wikiHref } from "../../lib/titles";

// Every wiki URL: /wiki/Apache_Spark, /wiki/Category:Table_formats,
// /wiki/Open_Lakehouse_Wiki:Glossary, /wiki/Special:AllPages.
export const Route = createFileRoute("/wiki/$")({
  validateSearch: (search: Record<string, unknown>): { search?: string } =>
    typeof search.search === "string" ? { search: search.search } : {},
  loader: async ({ params }): Promise<PageData> => {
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
    return data;
  },
  head: ({ loaderData, params }) => {
    const path = wikiHref(params._splat ?? "");
    if (!loaderData) return pageHead({ path });
    switch (loaderData.kind) {
      case "home":
        return pageHead({ path, title: loaderData.title, description: loaderData.description, type: "website" });
      case "article":
        return pageHead({ path, title: loaderData.article.title, description: loaderData.article.description });
      case "category":
        return pageHead({ path, title: `Category: ${loaderData.title}`, description: loaderData.description });
      case "special":
        return pageHead({ path, title: loaderData.title, description: loaderData.description, type: "website" });
      default:
        return pageHead({ path, title: "Not found" });
    }
  },
  component: WikiPage,
});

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
        <WikiHome data={data.home}>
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
        <ListShell>
          <ListHeader eyebrow="Category" title={data.title} description={data.file ? undefined : data.description} />
          {data.file && (
            <div className="prose post-article mb-12">
              <Suspense>
                <Body file={data.file} />
              </Suspense>
            </div>
          )}
          {data.subcategories.length > 0 && (
            <div className="mb-12">
              <h2 className="mb-4 text-2xl font-semibold tracking-tight">Subcategories</h2>
              <CategoryGrid
                categories={data.subcategories.map((c) => ({
                  key: c.key,
                  name: c.title.replace(/^Category:/, ""),
                  count: 0,
                  description: c.description,
                }))}
              />
            </div>
          )}
          <PageRows pages={data.pages} heading={`Pages in ${data.title}`} empty="No pages in this category yet." />
        </ListShell>
      );

    case "special":
      return (
        <ListShell>
          <ListHeader eyebrow="Special page" title={data.title} description={data.description} />
          {data.special === "AllPages" && <AlphabeticalIndex pages={data.pages} />}
          {data.special === "Categories" && <CategoryGrid categories={data.categories} />}
          {data.special === "RecentChanges" && <PageRows pages={data.pages} />}
          {data.special === "WhatLinksHere" && <PageRows pages={data.pages} empty="No pages link here." />}
          {data.special === "WantedPages" && <WantedList wanted={data.wanted ?? []} />}
          {data.special === "Search" && <SearchResults query={search ?? ""} />}
        </ListShell>
      );

    case "missing":
      return <NotFoundView pageKey={data.key} />;

    default:
      return <NotFoundView />;
  }
}
