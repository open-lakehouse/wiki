// Checks the JSON-LD in the built site (after `bun run build`): every
// prerendered article has one <script type="application/ld+json"> whose body
// has no "<", parses as JSON, and holds a TechArticle or Article; an FAQPage,
// where there is one, has a name and an answer for each question.
//
//   bun scripts/check-json-ld.ts                    every page in .output/public/wiki
//   bun scripts/check-json-ld.ts --print <Page>     also print that page's JSON-LD
//
// Exits 1 on any failure, and when no page has JSON-LD at all.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = ".output/public/wiki";
const SCRIPT = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;

const args = process.argv.slice(2);
const printIndex = args.indexOf("--print");
const printPage = printIndex === -1 ? undefined : args[printIndex + 1];

if (!existsSync(ROOT)) {
  console.error(`No ${ROOT}: run \`bun run build\` first.`);
  process.exit(1);
}

type Node = Record<string, unknown>;
const failures: string[] = [];
let pages = 0;
let withFaq = 0;

function check(page: string, html: string) {
  const bodies = [...html.matchAll(SCRIPT)].map((m) => m[1]!);
  if (bodies.length === 0) return; // home, category and special pages have none
  pages++;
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
  withFaq++;
  const questions = (faq.mainEntity ?? []) as Node[];
  if (questions.length === 0) failures.push(`${page}: FAQPage with no questions`);
  for (const question of questions) {
    const answer = question.acceptedAnswer as Node | undefined;
    if (question["@type"] !== "Question" || !question.name || answer?.["@type"] !== "Answer" || !answer.text) {
      failures.push(`${page}: FAQPage question without a name or an answer: ${JSON.stringify(question)}`);
    }
  }
}

for (const entry of readdirSync(ROOT)) {
  const file = join(ROOT, entry, "index.html");
  if (!statSync(join(ROOT, entry)).isDirectory() || !existsSync(file)) continue;
  check(entry, readFileSync(file, "utf8"));
}

if (printPage && !existsSync(join(ROOT, printPage, "index.html"))) failures.push(`--print ${printPage}: no such built page`);
if (pages === 0) failures.push("no built page has JSON-LD");

for (const failure of failures) console.error(`FAIL ${failure}`);
console.log(`${pages} pages with JSON-LD, ${withFaq} with an FAQPage, ${failures.length} failures.`);
process.exit(failures.length ? 1 : 0);
