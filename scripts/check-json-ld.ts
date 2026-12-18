// Checks the JSON-LD in the built site (after `bun run build`):
//
// - Every article (each page in src/content/wiki and src/content/project that
//   is not a redirect and not the home page) has a built page with exactly one
//   <script type="application/ld+json">. A missing page, or a page with no
//   script, is a failure.
// - Every built page that has JSON-LD (articles, and the extra copies the
//   build makes, such as redirects): its one script body has no "<", parses
//   as JSON, and holds a TechArticle or Article with a headline. An FAQPage,
//   where there is one, has a name and an answer for each question.
//
//   bun scripts/check-json-ld.ts                    every page in .output/public/wiki
//   bun scripts/check-json-ld.ts --print <Page>     also print that page's JSON-LD
//
// Exits 1 on any failure.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { HOME_KEY, PREFIX_OF, parseTitle } from "../src/lib/titles.ts";

const SCRIPT = /<script\b[^>]*\btype="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g;

type Node = Record<string, unknown>;

export interface Result {
  failures: string[];
  pages: number;
  withFaq: number;
}

/** The URL keys of the pages that must have JSON-LD, from the content folders under `contentRoot`. */
export function articleKeys(contentRoot: string): string[] {
  const keys: string[] = [];
  const folders: [dir: string, prefix: string][] = [
    ["wiki", ""],
    ["project", `${PREFIX_OF.project}:`],
  ];
  for (const [dir, prefix] of folders) {
    const folder = join(contentRoot, dir);
    if (!existsSync(folder)) continue;
    for (const file of readdirSync(folder)) {
      if (!file.endsWith(".mdx")) continue;
      const source = readFileSync(join(folder, file), "utf8");
      const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(source)?.[1] ?? "";
      if (/^redirect:/m.test(frontmatter)) continue;
      const name = parseTitle(file.slice(0, -".mdx".length)).name;
      const key = `${prefix}${name}`;
      if (key !== HOME_KEY) keys.push(key);
    }
  }
  return keys.sort();
}

function checkPage(page: string, bodies: string[], result: Result, printPage?: string) {
  const { failures } = result;
  result.pages++;
  if (bodies.length > 1) failures.push(`${page}: ${bodies.length} JSON-LD scripts (want 1)`);
  const body = bodies[0]!;
  if (body.includes("<")) failures.push(`${page}: "<" in the JSON-LD script body`);
  let doc: Node;
  try {
    doc = JSON.parse(body) as Node;
  } catch (error) {
    failures.push(`${page}: JSON-LD does not parse (${(error as Error).message})`);
    return;
  }
  if (page === printPage) console.log(JSON.stringify(doc, null, 2));
  const graph = (doc["@graph"] ?? []) as Node[];
  if (doc["@context"] !== "https://schema.org") failures.push(`${page}: @context is not https://schema.org`);
  const article = graph.find((node) => node["@type"] === "TechArticle" || node["@type"] === "Article");
  if (!article) failures.push(`${page}: no TechArticle or Article`);
  else if (!article.headline) failures.push(`${page}: the article has no headline`);
  const faq = graph.find((node) => node["@type"] === "FAQPage");
  if (!faq) return;
  result.withFaq++;
  const questions = (faq.mainEntity ?? []) as Node[];
  if (questions.length === 0) failures.push(`${page}: FAQPage with no questions`);
  for (const question of questions) {
    const answer = question.acceptedAnswer as Node | undefined;
    if (question["@type"] !== "Question" || !question.name || answer?.["@type"] !== "Answer" || !answer.text) {
      failures.push(`${page}: FAQPage question without a name or an answer: ${JSON.stringify(question)}`);
    }
  }
}

/** Checks the built pages in `siteRoot` (the folder that holds one folder per page) against `articles`. */
export function checkSite(siteRoot: string, articles: string[], printPage?: string): Result {
  const result: Result = { failures: [], pages: 0, withFaq: 0 };
  const scripts = new Map<string, string[]>();
  for (const entry of readdirSync(siteRoot)) {
    const file = join(siteRoot, entry, "index.html");
    if (!statSync(join(siteRoot, entry)).isDirectory() || !existsSync(file)) continue;
    scripts.set(entry, [...readFileSync(file, "utf8").matchAll(SCRIPT)].map((m) => m[1]!));
  }
  for (const key of articles) {
    const bodies = scripts.get(key);
    if (bodies === undefined) result.failures.push(`${key}: no built page`);
    else if (bodies.length === 0) result.failures.push(`${key}: the article has no JSON-LD script`);
  }
  for (const [page, bodies] of [...scripts].sort(([a], [b]) => a.localeCompare(b))) {
    if (bodies.length > 0) checkPage(page, bodies, result, printPage);
  }
  if (printPage && !scripts.has(printPage)) result.failures.push(`--print ${printPage}: no such built page`);
  if (articles.length === 0) result.failures.push("no articles found in the content folders");
  return result;
}

if (import.meta.main) {
  const ROOT = ".output/public/wiki";
  const args = process.argv.slice(2);
  const printIndex = args.indexOf("--print");
  const printPage = printIndex === -1 ? undefined : args[printIndex + 1];
  if (!existsSync(ROOT)) {
    console.error(`No ${ROOT}: run \`bun run build\` first.`);
    process.exit(1);
  }
  const articles = articleKeys("src/content");
  const { failures, pages, withFaq } = checkSite(ROOT, articles, printPage);
  for (const failure of failures) console.error(`FAIL ${failure}`);
  console.log(
    `${articles.length} articles, ${pages} pages with JSON-LD, ${withFaq} with an FAQPage, ${failures.length} failures.`,
  );
  process.exit(failures.length ? 1 : 0);
}
