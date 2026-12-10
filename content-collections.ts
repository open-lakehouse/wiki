// The wiki's page index: every page's frontmatter, plus what the site derives
// from it (URL key, rendered infobox, outgoing links, last change). Page
// bodies are compiled separately, one module per page (plugins/mdx.ts), so
// lists and search never load them. The fields are documented for authors in
// docs/mdx-content.md.
import { fileURLToPath } from "node:url";

import { defineCollection, defineConfig } from "@content-collections/core";
import { toString } from "mdast-util-to-string";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { z } from "zod";

import { historyFile, lastModified } from "./src/lib/git-dates.ts";
import { INFOBOX_FIELDS, type Infobox, type InfoboxType } from "./src/lib/infobox.ts";
import { renderInline } from "./src/lib/inline-markdown.ts";
import { outgoingLinks, wordCount } from "./src/lib/links.ts";
import { pageMarkdown } from "./src/lib/markdown.ts";
import { PREFIX_OF, parseTitle, type Namespace } from "./src/lib/titles.ts";

// Content Collections runs a bundle of this file from
// .content-collections/cache/, two levels below the repository root.
const root = fileURLToPath(new URL("../../", import.meta.url));

// YAML may read 2026-11-22 as a date; keep it as the string the author wrote.
const isoDate = z
  .union([z.string(), z.date()])
  .transform((value) => (typeof value === "string" ? value : value.toISOString().slice(0, 10)));

const scalar = z.union([z.string(), z.number()]);

const pageSchema = z.object({
  title: z.string(),
  description: z.string().default(""),
  categories: z.array(z.string()).default([]),
  verified: z.object({ date: isoDate, against: scalar.optional() }).optional(),
  infobox: z
    .object({ type: z.enum(["software", "concept", "person"]), name: scalar.optional() })
    .catchall(scalar)
    .optional(),
  navbox: z.boolean().optional(),
  redirect: z.string().optional(),
  sort: z.string().optional(),
  toc: z.boolean().optional(),
  dyk: z.string().optional(),
  content: z.string(),
});

type PageDoc = z.infer<typeof pageSchema> & { _meta: { path: string; fileName: string } };

const markdownParser = unified().use(remarkParse);

// Fenced code is text, not components.
const FENCE = /^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[ \t]*$/gm;

/** The states of the page's <Status> lines, in order, without duplicates. */
function statuses(content: string): string[] {
  const states = [...content.replace(FENCE, "").matchAll(/<Status\b[^>]*\bstate="([^"]+)"/g)].map((m) => m[1]!.toLowerCase());
  return [...new Set(states)];
}

/** The infobox's latest release, if its date is a real YYYY-MM-DD date. */
function latestRelease(doc: PageDoc): { version: string; date: string } | undefined {
  if (doc.infobox?.type !== "software") return undefined;
  const raw = doc.infobox.latest_release_date;
  const date = String(raw ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) return undefined;
  if (new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) !== date) return undefined; // 2026-02-30
  // As plain text: the infobox value is inline Markdown.
  const version = toString(markdownParser.parse(String(doc.infobox.latest_release ?? "").replace(/<Ref\b[\s\S]*?(?:\/>|<\/Ref>)/g, ""))).trim();
  return version ? { version, date } : undefined;
}

function infobox(doc: PageDoc): Infobox | undefined {
  if (!doc.infobox) return undefined;
  const { type, name, ...values } = doc.infobox;
  return {
    type: type as InfoboxType,
    name: name === undefined ? doc.title : String(name),
    rows: INFOBOX_FIELDS[type as InfoboxType]
      .filter(([key]) => values[key] !== undefined && values[key] !== "")
      // A narrow column: long URLs and code names wrap at "/" and ".".
      .map(([key, label]) => ({ key, label, html: renderInline(values[key], { breakNames: true }) })),
  };
}

// The name stays a literal type: Content Collections derives the generated
// exports' names and types from it (allArticles, …).
function pages<Name extends string>(name: Name, directory: string, ns: Exclude<Namespace, "special">) {
  const dir = directory.split("/").at(-1)!;
  return defineCollection({
    name,
    directory,
    include: "*.mdx",
    schema: pageSchema,
    transform: (doc) => {
      const fileName = doc._meta.path; // the file name without .mdx
      const key = ns === "main" ? parseTitle(fileName).key : `${PREFIX_OF[ns]}:${parseTitle(fileName).name}`;
      return {
        key,
        ns,
        title: doc.title,
        description: doc.description,
        categories: doc.categories,
        verified: doc.verified && {
          date: doc.verified.date,
          againstHtml: renderInline(doc.verified.against),
        },
        infobox: infobox(doc as PageDoc),
        navbox: doc.navbox ?? false,
        redirect: doc.redirect ? parseTitle(doc.redirect).key : undefined,
        sort: doc.sort,
        toc: doc.toc ?? true,
        /** "Did you know …": the fact as HTML, from inline Markdown. */
        dykHtml: doc.dyk ? renderInline(doc.dyk) : undefined,
        statuses: statuses(doc.content),
        release: latestRelease(doc as PageDoc),
        links: outgoingLinks([doc.content, doc.dyk ?? ""].join("\n"), key),
        words: wordCount(doc.content),
        /** Path from the repository root, for "Edit this page". */
        file: `src/content/${dir}/${fileName}.mdx`,
        updated: lastModified(root, dir, fileName),
        /** The file whose GitHub history is the page's (git-dates.ts). */
        history: historyFile(root, dir, fileName),
      };
    },
  });
}

export const articles = pages("articles", "src/content/wiki", "main");
export const categories = pages("categories", "src/content/category", "category");
export const projectPages = pages("projectPages", "src/content/project", "project");

const NS_OF_DIR: Record<string, Exclude<Namespace, "special">> = { wiki: "main", category: "category", project: "project" };

// Every page as Markdown (src/lib/markdown.ts), for /wiki/<Page>.md and
// /llms-full.txt. A collection of its own, so that the page index above,
// which the browser loads, doesn't carry a second copy of every page.
export const markdownPages = defineCollection({
  name: "markdownPages",
  directory: "src/content",
  include: Object.keys(NS_OF_DIR).map((dir) => `${dir}/*.mdx`),
  schema: pageSchema,
  transform: (doc) => {
    const [dir = "", fileName = ""] = doc._meta.path.split("/"); // "wiki/Apache_Spark"
    const ns = NS_OF_DIR[dir];
    if (!ns) throw new Error(`markdownPages: ${doc._meta.path} is not in a content folder`);
    const key = ns === "main" ? parseTitle(fileName).key : `${PREFIX_OF[ns]}:${parseTitle(fileName).name}`;
    return {
      key,
      markdown: doc.redirect
        ? ""
        : pageMarkdown(doc.content, {
            key,
            title: doc.title,
            categories: doc.categories,
            verified: doc.verified,
            infobox: doc.infobox,
          }),
    };
  },
});

export default defineConfig({
  content: [articles, categories, projectPages, markdownPages],
});
