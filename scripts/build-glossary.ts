#!/usr/bin/env bun
/**
 * Builds the Glossary (src/content/project/Glossary.mdx) from the articles:
 *
 *   bun run build:glossary
 *
 * Every article in src/content/wiki/ in the Concepts or Glossary terms
 * category gets one entry: its title, linked to it, and the first sentence of
 * its lead, with citations and bold removed and links kept. Run it after
 * adding or editing a concept article.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { parse as parseYaml } from "yaml";

const ROOT = path.join(import.meta.dir, "..");
const ARTICLES = path.join(ROOT, "src/content/wiki");
const OUT = path.join(ROOT, "src/content/project/Glossary.mdx");
const CATEGORIES = ["Concepts", "Glossary terms"];

const DESCRIPTION =
  "Short definitions of the terms used across the open lakehouse. Each term links to its full article, " +
  "which has sources, examples and, where it applies, whether the subject is deprecated.";

/** Citations, which the glossary leaves out. */
const REF = /<Ref\b[^>]*\/>|<Ref\b[^>]*>[\s\S]*?<\/Ref>/g;
/** Lines that aren't the lead: components, headings, lists, tables, code, quotes. */
const NOT_PROSE = /^(<|#|[-*] |\||```|>|\{)/;
/** Up to the first full stop after a letter, digit, link, code span, italics, quote or bracket, then a space or the end. */
const SENTENCE = /^(.+?[A-Za-z0-9)\]>`*"]\.)(\s|$)/;

interface Entry {
  key: string;
  title: string;
  sentence: string;
}

function split(file: string): { data: { title?: string; categories?: unknown }; body: string } {
  const [, frontmatter = "", body = ""] = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n([\s\S]*))?$/.exec(file) ?? [];
  return { data: parseYaml(frontmatter) ?? {}, body };
}

/** The lead is the first prose line with the subject in bold. */
function leadSentence(body: string): string {
  const lead = body.split(/\r?\n/).find((line) => line.includes("**") && !NOT_PROSE.test(line));
  if (!lead) return "";
  const text = lead.replace(REF, "").replaceAll("**", "");
  return (SENTENCE.exec(text)?.[1] ?? text).trim();
}

/** A link to the article; a URL with parentheses goes in angle brackets. */
const link = (entry: Entry) => {
  const href = `/wiki/${entry.key}`;
  return `**[${entry.title}](${/[()]/.test(href) ? `<${href}>` : href})**`;
};

const entries: Entry[] = [];
for (const name of readdirSync(ARTICLES).filter((file) => file.endsWith(".mdx"))) {
  const { data, body } = split(readFileSync(path.join(ARTICLES, name), "utf8"));
  const categories = [data.categories ?? []].flat();
  if (!categories.some((category) => CATEGORIES.includes(String(category)))) continue;
  const key = name.slice(0, -".mdx".length);
  const sentence = leadSentence(body);
  if (sentence) entries.push({ key, title: data.title ?? key.replaceAll("_", " "), sentence });
}
const sortKey = (entry: Entry) => entry.title.toLowerCase();
entries.sort((a, b) => (sortKey(a) < sortKey(b) ? -1 : sortKey(a) > sortKey(b) ? 1 : 0));

const lines = [
  "---",
  "title: Glossary",
  `description: ${DESCRIPTION}`,
  "navbox: true",
  "toc: false",
  "---",
  "",
  `${DESCRIPTION} This page is generated from the articles' first sentences by \`scripts/build-glossary.ts\`; edit the article, not this page.`,
];
let letter = "";
for (const entry of entries) {
  const first = entry.title[0]!.toUpperCase();
  if (first !== letter) {
    letter = first;
    lines.push("", `## ${letter}`);
  }
  lines.push("", link(entry), "", entry.sentence);
}
writeFileSync(OUT, `${lines.join("\n")}\n`);
console.log(`Wrote ${entries.length} entries to ${path.relative(ROOT, OUT)}`);
