#!/usr/bin/env bun
/**
 * Checks every wiki page in src/content/{wiki,category,project} against
 * docs/mdx-content.md:
 *
 *   bun run check:content
 *
 * Fails (exit 1) on: frontmatter that doesn't match the schema, MDX that
 * doesn't compile, wikitext left in prose, unknown components or attributes,
 * and citations reused before they are defined. Warns on links to pages that
 * don't exist (MediaWiki had red links too), pages with citations but no
 * <References />, and articles without `verified`.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { compile } from "@mdx-js/mdx";
import type { Root } from "mdast";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import { visit } from "unist-util-visit";
import { parse as parseYaml } from "yaml";
import { z } from "zod";

import { checkHome } from "../src/lib/home.ts";

const ROOT = path.resolve(import.meta.dirname, "..");
const DIRS: [dir: string, prefix: string][] = [
  ["wiki", ""],
  ["category", "Category:"],
  ["project", "Open_Lakehouse_Wiki:"],
];

const INFOBOX_KEYS: Record<string, string[]> = {
  software: ["name", "logo", "developer", "initial_release", "latest_release", "latest_release_date",
    "written_in", "type_of", "license", "website", "repo", "related"],
  concept: ["name", "also_known_as", "field", "introduced", "key_parts", "implementations", "related"],
  person: ["name", "image", "caption", "known_for", "role", "affiliations", "projects", "nationality",
    "website"],
};
const STATUS_STATES = ["active", "experimental", "maintenance", "proposed", "deprecated", "removed", "archived"];
const CITE_ATTRS = ["url", "title", "author", "publisher", "date", "accessDate"];

/** Components and the attributes each takes. */
const COMPONENTS: Record<string, string[]> = {
  Ref: ["name", ...CITE_ATTRS],
  References: [],
  Main: ["to"],
  SeeAlso: ["to"],
  Note: [],
  Warning: [],
  Status: ["state", "since"],
  CardGrid: [],
  Card: ["tone", "title"],
};
const HTML: Record<string, string[]> = {
  br: [], small: [], sup: [], sub: [], kbd: [], abbr: ["title"], span: ["id"], u: [], s: [],
  del: [], ins: [], strong: [], em: [], var: [], samp: [], q: [], code: [],
  table: ["className"], thead: [], tbody: [], tr: [], th: ["colSpan", "rowSpan"],
  td: ["colSpan", "rowSpan"], caption: [],
};

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "expected YYYY-MM-DD");
const frontmatterSchema = z.strictObject({
  title: z.string().min(1),
  description: z
    .string()
    .min(1)
    .max(300)
    // Plain text: no Markdown links or emphasis, no wikitext. A literal "<"
    // is fine (http://<driver-host>:4040); the site renders it as text.
    .refine((d) => !/\]\(|\*\*|\{\{|\[\[/.test(d), "description must be plain text"),
  categories: z.array(z.string().min(1)).optional(),
  verified: z.strictObject({ date, against: z.string().min(1).optional() }).optional(),
  infobox: z
    .object({ type: z.enum(["software", "concept", "person"]) })
    .catchall(z.string().min(1))
    .superRefine((box, ctx) => {
      for (const key of Object.keys(box)) {
        if (key !== "type" && !INFOBOX_KEYS[box.type]!.includes(key)) {
          ctx.addIssue({ code: "custom", message: `unknown ${box.type} infobox key "${key}"` });
        }
      }
    })
    .optional(),
  navbox: z.boolean().optional(),
  redirect: z.string().min(1).optional(),
  sort: z.string().min(1).optional(),
  toc: z.boolean().optional(),
  // "Did you know …" on the Main Page: plain text that may hold inline links.
  dyk: z
    .string()
    .min(1)
    .max(300)
    // A URL with parentheses goes in angle brackets, ](</wiki/A_(B)>); no other "<".
    .refine(
      (d) => !/\*\*|\{\{|\[\[|<|\?$/.test(d.replace(/\]\(<[^>]*>\)/g, "]()")),
      "dyk must be plain text with inline links, without HTML or a final question mark",
    )
    .optional(),
});

const LEFTOVER = ["[[", "{{", "}}", "'''", "<ref", "__TOC__", "__NOTOC__", "#REDIRECT"];

/** MediaWiki-normalized page key, as in the file name: "Category:Table_formats". */
function pageKey(title: string): string {
  let t = title.trim().replace(/^:/, "").replace(/[\s_]+/g, " ").trim();
  const ns = t.match(/^(Category|Open Lakehouse Wiki|Special|Template|File|User|Help):\s*(.*)$/i);
  const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  if (ns) t = `${upper(ns[1]!.replace(/ /g, "_").replace(/^open_lakehouse_wiki$/i, "Open_Lakehouse_Wiki"))}:${upper(ns[2]!)}`;
  else t = upper(t);
  return t.replace(/ /g, "_");
}

interface JsxAttr {
  type: string;
  name?: string;
  value?: unknown;
}

/** An attribute's string value: plain, or a JS string expression {"…"}. */
function attrValue(attr: JsxAttr): unknown {
  const v = attr.value;
  if (v === null || v === undefined || typeof v === "string") return v;
  if (typeof v === "object" && v !== null && "value" in v) {
    const expr = String((v as { value: string }).value);
    try {
      return JSON.parse(expr);
    } catch {
      return expr;
    }
  }
  return v;
}

const failures: string[] = [];
const warnings: Record<string, string[]> = {};
const missing = new Map<string, Set<string>>();
const warn = (kind: string, msg: string) => (warnings[kind] ??= []).push(msg);

const files: { file: string; key: string; dir: string }[] = [];
for (const [dir, prefix] of DIRS) {
  for (const name of readdirSync(path.join(ROOT, "src/content", dir)).sort()) {
    if (!name.endsWith(".mdx")) continue;
    files.push({ file: path.join("src/content", dir, name), key: prefix + name.slice(0, -4), dir });
  }
}
const pages = new Set(files.map((f) => f.key));
// Special pages the site generates (src/lib/resolve-page.ts).
const SPECIAL = /^Special:(AllPages|Categories|RecentChanges|WantedPages|Search|WhatLinksHere(\/.*)?)$/i;
const linkTo = (href: string, from: string) => {
  const target = pageKey(decodeURIComponent(href.slice(6).split("#")[0]!));
  if (target && !pages.has(target) && !SPECIAL.test(target)) {
    (missing.get(target) ?? missing.set(target, new Set()).get(target)!).add(from);
  }
};
const redirects = new Set<string>();
const categoriesInUse = new Set<string>();
let refCount = 0;
let linkCount = 0;

for (const { file, key, dir } of files) {
  const fail = (msg: string) => failures.push(`${file}: ${msg}`);
  const source = readFileSync(path.join(ROOT, file), "utf8");
  if (/[-]/.test(source)) fail("leftover converter placeholder characters");

  const fm = source.match(/^---\n([\s\S]*?)\n---\n/);
  let data: z.infer<typeof frontmatterSchema> | undefined;
  if (!fm) {
    fail("no frontmatter");
  } else {
    try {
      const parsed = frontmatterSchema.safeParse(parseYaml(fm[1]!));
      if (parsed.success) {
        data = parsed.data;
        if (data.redirect) redirects.add(key);
        else for (const name of data.categories ?? []) categoriesInUse.add(pageKey(`Category:${name}`));
        if (data.dyk && (dir !== "wiki" || data.redirect)) fail("dyk is only for articles");
        if (data.dyk && !data.verified) fail("an article with dyk needs verified");
        // Links in the infobox, the verified note and dyk are inline Markdown too.
        const inline = [...Object.values(data.infobox ?? {}), data.verified?.against ?? "", data.dyk ?? ""];
        for (const value of inline) {
          for (const m of String(value).matchAll(/\]\((?:<(\/wiki\/[^>]+)>|(\/wiki\/[^)\s]+))\)/g)) {
            linkCount++;
            linkTo((m[1] ?? m[2])!, key);
          }
        }
      }
      else for (const issue of parsed.error.issues) fail(`frontmatter ${issue.path.join(".") || "(root)"}: ${issue.message}`);
    } catch (error) {
      fail(`frontmatter YAML: ${(error as Error).message.split("\n")[0]}`);
    }
  }

  const defined = new Set<string>();
  let refs = 0;
  let hasReferences = false;
  const collect = () => (tree: Root) => {
    visit(tree, (node) => {
      if (node.type === "text") {
        for (const token of LEFTOVER) {
          if (node.value.includes(token)) fail(`wikitext "${token}" in prose: ${node.value.slice(0, 80)}`);
        }
      } else if (node.type === "link") {
        linkCount++;
        if (node.url.startsWith("/wiki/")) linkTo(node.url, key);
      } else if (node.type === "mdxJsxFlowElement" || node.type === "mdxJsxTextElement") {
        const name = node.name ?? "";
        const allowed = COMPONENTS[name] ?? HTML[name];
        if (!allowed) {
          fail(`unknown component <${name}>`);
          return;
        }
        const attrs: Record<string, unknown> = {};
        for (const attr of node.attributes as JsxAttr[]) {
          if (attr.type !== "mdxJsxAttribute" || !attr.name) {
            fail(`<${name}> has a spread or expression attribute`);
            continue;
          }
          if (!allowed.includes(attr.name)) fail(`<${name}> has unknown attribute "${attr.name}"`);
          attrs[attr.name] = attrValue(attr);
        }
        const hasChildren = node.children.some((c) => !(c.type === "text" && !c.value.trim()));
        if (name === "Ref") {
          refs++;
          refCount++;
          const ref = attrs as Record<string, string | undefined>;
          const cite = ref.url !== undefined || ref.title !== undefined;
          if (cite && (!ref.url || !ref.title)) fail(`<Ref${ref.name ? ` name="${ref.name}"` : ""}> needs both url and title`);
          if (cite && hasChildren) fail(`<Ref name="${ref.name}"> has both citation attributes and a body`);
          if (cite || hasChildren) {
            if (ref.name) {
              if (defined.has(ref.name)) fail(`<Ref name="${ref.name}"> is defined twice; reuse it with <Ref name="${ref.name}" />`);
              defined.add(ref.name);
            }
          } else if (!ref.name) {
            fail("<Ref /> with no name, citation or body");
          } else if (!defined.has(ref.name)) {
            fail(`<Ref name="${ref.name}" /> is used before it is defined`);
          }
        } else if (name === "References") {
          hasReferences = true;
        } else if (name === "Status") {
          if (!STATUS_STATES.includes(String(attrs.state))) fail(`<Status> state "${String(attrs.state)}"`);
        } else if (name === "Main" || name === "SeeAlso") {
          const to = attrs.to;
          if (!Array.isArray(to) || !to.every((t) => typeof t === "string" && t)) {
            fail(`<${name}> needs to={["Title", …]}`);
          } else {
            for (const t of to) linkTo(`/wiki/${pageKey(t)}`, key);
          }
        } else if (name === "Card") {
          if (!["green", "blue", "yellow", "navy"].includes(String(attrs.tone))) fail(`<Card> tone "${String(attrs.tone)}"`);
          if (!attrs.title) fail("<Card> needs a title");
          if (key !== "Main_Page") warn("card-outside-home", key);
        }
      }
    });
  };

  try {
    await compile({ value: source, path: file }, { remarkPlugins: [remarkFrontmatter, remarkGfm, collect] });
  } catch (error) {
    fail(`MDX: ${(error as Error).message.split("\n")[0]}`);
  }
  if (refs && !hasReferences) warn("citations-without-references", key);
  if (dir === "wiki" && key !== "Main_Page" && data && !data.verified && !data.redirect) warn("article-without-verified", key);
}

// The Main Page's curated lists (src/lib/home.ts) must name real pages.
for (const problem of checkHome((key) =>
  redirects.has(key) ? "redirect" : pages.has(key) || categoriesInUse.has(key) ? "page" : "missing",
)) {
  failures.push(`src/lib/home.ts: ${problem}`);
}

const counts = DIRS.map(([dir]) => `${dir} ${files.filter((f) => f.dir === dir).length}`).join(", ");
console.log(`Checked ${files.length} pages (${counts}): ${refCount} citations, ${linkCount} links.`);
for (const [kind, list] of Object.entries(warnings)) {
  console.log(`warning: ${kind}: ${list.length} (${list.slice(0, 8).join(", ")}${list.length > 8 ? ", …" : ""})`);
}
if (missing.size) {
  const refsTo = [...missing].sort((a, b) => b[1].size - a[1].size);
  const total = refsTo.reduce((n, [, from]) => n + from.size, 0);
  console.log(`warning: links to ${missing.size} missing pages, from ${total} page(s). Most linked:`);
  for (const [target, from] of refsTo.slice(0, 15)) console.log(`  ${target} (${from.size})`);
}
if (failures.length) {
  console.error(`\n${failures.length} failure(s):`);
  for (const f of failures.slice(0, 60)) console.error(`  ${f}`);
  if (failures.length > 60) console.error(`  … and ${failures.length - 60} more`);
  process.exit(1);
}
console.log("No failures.");
