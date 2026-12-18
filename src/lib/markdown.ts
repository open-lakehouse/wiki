// A page as plain Markdown, for /wiki/<Page>.md and /llms-full.txt: what a
// language model, or anything else that reads the wiki as text, gets. Runs
// at build time (content-collections.ts).
//
// The MDX components become Markdown: citations are GFM footnotes numbered
// as on the page (plugins/remark-refs.ts), hatnotes are lines in italics,
// and notes, warnings and the status line are quotes.
// Every link is absolute. The source URL, the date the page was verified and
// the infobox go in one quote under the title, so the page's lead is the
// first paragraph; the categories go at the end.
import type { Root } from "mdast";
import type { MdxJsxAttribute, MdxJsxFlowElement, MdxJsxTextElement } from "mdast-util-mdx-jsx";
import { toString } from "mdast-util-to-string";
import remarkGfm from "remark-gfm";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import remarkStringify from "remark-stringify";
import { unified } from "unified";

import { remarkRefs } from "../../plugins/remark-refs.ts";
import { formatDate } from "./dates.ts";
import { INFOBOX_FIELDS, type InfoboxType } from "./infobox.ts";
import { SITE_URL } from "./site.ts";
import { STATUS_LABELS } from "./status.ts";
import { displayTitle, parseTitle, shortTitle, wikiHref } from "./titles.ts";

/** An mdast node, loosely typed: the conversion builds plain mdast from MDX nodes. */
interface Node {
  type: string;
  children?: Node[];
  value?: string;
  url?: string;
  [key: string]: unknown;
}
type Jsx = MdxJsxFlowElement | MdxJsxTextElement;

const mdx = unified().use(remarkParse).use(remarkMdx).use(remarkGfm).use(remarkRefs);
const markdown = unified().use(remarkParse).use(remarkGfm);
const stringify = unified().use(remarkGfm).use(remarkStringify, {
  bullet: "-",
  emphasis: "*",
  strong: "*",
  fences: true,
  listItemIndent: "one",
  rule: "-",
});

const PHRASING = new Set(["text", "emphasis", "strong", "delete", "inlineCode", "break", "link", "html", "footnoteReference"]);
/** Infobox rows that are pictures, not text. */
const MEDIA = new Set(["logo", "image", "caption"]);
/** Elements whose content is all they carry. Any other unknown component gets a build warning. */
const WRAPPERS = new Set(["span", "small", "sup", "sub", "b", "i", "em", "strong", "u", "abbr", "div"]);
const warned = new Set<string>();

const text = (value: string): Node => ({ type: "text", value });
const link = (url: string, children: Node[]): Node => ({ type: "link", url, children });
const paragraph = (children: Node[]): Node => ({ type: "paragraph", children });
const pageUrl = (title: string) => `${SITE_URL}${wikiHref(title)}`;

/** Items with a separator between them: [a, ", ", b]. */
const join = (items: Node[], separator: string) => items.flatMap((item, i) => (i ? [text(separator), item] : [item]));

/** A URL that works away from the page: relative ones resolved against it. */
function absolute(url: string, self: string): string {
  if (url.startsWith("#")) return `${self}${url}`;
  try {
    return new URL(url, self).href;
  } catch {
    return url;
  }
}

function attributes(node: Jsx): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const attr of node.attributes) {
    if (attr.type !== "mdxJsxAttribute") continue;
    const { name, value } = attr as MdxJsxAttribute;
    if (value === null || value === undefined) out[name] = true;
    else if (typeof value === "string") out[name] = value;
    else {
      try {
        out[name] = JSON.parse(value.value); // to={["Apache Iceberg"]}
      } catch {
        out[name] = value.value;
      }
    }
  }
  return out;
}

/** Phrasing nodes gathered into paragraphs, for places that need blocks. */
function blocks(nodes: Node[]): Node[] {
  const out: Node[] = [];
  let run: Node[] = [];
  const flush = () => {
    if (run.length) out.push(paragraph(run));
    run = [];
  };
  for (const node of nodes) {
    if (PHRASING.has(node.type)) run.push(node);
    else {
      flush();
      out.push(node);
    }
  }
  flush();
  return out;
}

const isJsx = (node: Node): boolean => node.type === "mdxJsxFlowElement" || node.type === "mdxJsxTextElement";

/** Content for one table cell: phrasing only, paragraphs joined by spaces. */
function cellContent(nodes: Node[]): Node[] {
  return nodes.flatMap((node, i) => {
    const content = PHRASING.has(node.type)
      ? [node]
      : node.type === "paragraph"
        ? (node.children ?? [])
        : [text(toString(node as never))];
    return i > 0 && !PHRASING.has(node.type) ? [text(" "), ...content] : content;
  });
}

/** The JSX elements among a node's children, including those MDX put in a paragraph: <td>text</td> on one line is inline. */
function elementsIn(parent: Jsx): Jsx[] {
  return (parent.children as unknown as Node[]).flatMap((child) =>
    child.type === "paragraph" ? (child.children ?? []).filter(isJsx) : isJsx(child) ? [child] : [],
  ) as unknown as Jsx[];
}

/** A JSX <table> as a GFM table; a cell that spans columns repeats in each, since GFM can't merge cells. */
function table(node: Jsx, self: string): Node {
  const rows: Jsx[] = [];
  const collect = (parent: Jsx) => {
    for (const element of elementsIn(parent)) {
      if (element.name === "tr") rows.push(element);
      else if (element.name === "thead" || element.name === "tbody" || element.name === "tfoot") collect(element);
    }
  };
  collect(node);
  const cells = rows.map((row) =>
    elementsIn(row)
      .filter((cell) => cell.name === "th" || cell.name === "td")
      .flatMap((cell) => {
        const span = Math.max(1, Number(attributes(cell).colSpan ?? 1) || 1);
        const content = cellContent(convert(cell.children as unknown as Node[], self));
        return Array.from({ length: span }, () => content);
      }),
  );
  const width = Math.max(1, ...cells.map((row) => row.length));
  return {
    type: "table",
    align: Array.from({ length: width }, () => null),
    children: cells.map((row) => ({
      type: "tableRow",
      children: Array.from({ length: width }, (_, i) => ({ type: "tableCell", children: row[i] ?? [] })),
    })),
  };
}

/** "**Note:** ..." at the start of the first paragraph. */
function lead(content: Node[], label: string): Node[] {
  const strong: Node = { type: "strong", children: [text(label)] };
  const [first, ...rest] = content;
  if (first?.type === "paragraph") return [{ ...first, children: [strong, text(" "), ...(first.children ?? [])] }, ...rest];
  return [paragraph([strong]), ...content];
}

/** A source in a References list, as citations.tsx prints it. */
function footnote(item: Jsx, self: string): Node {
  const a = attributes(item);
  const n = String(a.n ?? "");
  const url = typeof a.url === "string" ? absolute(a.url, self) : undefined;
  const title = typeof a.title === "string" ? a.title : undefined;
  // A web citation; with only a title or only a URL, that much of it.
  const cited = url || title ? [url ? link(url, [text(title ?? url)]) : text(title ?? "")] : [];
  const content = cited.length
    ? [
        paragraph([
          ...(a.author ? [text(`${String(a.author)}. `)] : []),
          ...cited,
          ...(a.publisher ? [text(". "), { type: "emphasis", children: [text(String(a.publisher))] }] : []),
          text(`${a.date ? `, ${String(a.date)}` : ""}.${a.accessDate ? ` Retrieved ${String(a.accessDate)}.` : ""}`),
        ]),
      ]
    : blocks(convert(item.children as unknown as Node[], self));
  return { type: "footnoteDefinition", identifier: n, label: n, children: content };
}

function element(node: Jsx, self: string): Node[] {
  const a = attributes(node);
  const flow = node.type === "mdxJsxFlowElement";
  const children = () => convert(node.children as unknown as Node[], self);
  switch (node.name) {
    case "Ref": {
      const n = String(a.n ?? "");
      return n ? [{ type: "footnoteReference", identifier: n, label: n }] : [];
    }
    case "References":
      return (node.children as unknown as Jsx[])
        .filter((child) => (child as { name?: string }).name === "RefItem")
        .map((item) => footnote(item, self));
    case "Main":
    case "SeeAlso": {
      const to = Array.isArray(a.to) ? a.to.map(String) : [];
      const label = node.name === "SeeAlso" ? "See also" : to.length > 1 ? "Main articles" : "Main article";
      const links = to.map((title) => link(pageUrl(title), [text(displayTitle(parseTitle(title).key))]));
      const line: Node = { type: "emphasis", children: [text(`${label}: `), ...join(links, ", ")] };
      return flow ? [paragraph([line])] : [line];
    }
    case "Note":
    case "Warning":
      return [{ type: "blockquote", children: lead(blocks(children()), `${node.name}:`) }];
    case "Status": {
      const state = String(a.state ?? "");
      const label = `Status: ${STATUS_LABELS[state.toLowerCase()] ?? state}${a.since ? ` since ${String(a.since)}` : ""}.`;
      return [{ type: "blockquote", children: lead(blocks(children()), label) }];
    }
    case "table":
      return [table(node, self)];
    case "code":
      return [{ type: "inlineCode", value: toString(node) }];
    case "br":
      return [{ type: "break" }];
    default:
      // span, small, sup and the like: what's inside them.
      if (!WRAPPERS.has(node.name ?? "") && !warned.has(node.name ?? "")) {
        warned.add(node.name ?? "");
        console.warn(`markdown: <${node.name ?? "fragment"}> has no Markdown form, so only its content is kept (src/lib/markdown.ts)`);
      }
      return children();
  }
}

function convert(nodes: Node[], self: string): Node[] {
  return nodes.flatMap((node): Node[] => {
    switch (node.type) {
      case "mdxjsEsm":
      case "mdxFlowExpression":
        return [];
      case "mdxTextExpression": {
        // {" "} and other single string literals stay as their text.
        const program = (node.data as { estree?: { body?: Array<{ type: string; expression?: { type: string; value?: unknown } }> } } | undefined)?.estree;
        const only = program?.body?.length === 1 ? program.body[0] : undefined;
        const value = only?.type === "ExpressionStatement" && only.expression?.type === "Literal" ? only.expression.value : undefined;
        return typeof value === "string" ? [text(value)] : [];
      }
      case "mdxJsxFlowElement":
        // A component on its own line stays a block, such as a <Ref /> after
        // a table: inline nodes beside blocks would run the page together.
        return blocks(element(node as unknown as Jsx, self));
      case "mdxJsxTextElement":
        return element(node as unknown as Jsx, self);
      case "link":
      case "definition":
      case "image":
        return [{ ...node, url: absolute(node.url ?? "", self), ...(node.children && { children: convert(node.children, self) }) }];
    }
    return [node.children ? { ...node, children: convert(node.children, self) } : node];
  });
}

/** A frontmatter value in inline Markdown, as phrasing nodes; one that reads as anything but a paragraph ("4.", "- x") as its text. */
function inline(value: string, self: string): Node[] {
  const [first, ...rest] = (markdown.parse(value) as unknown as Node).children ?? [];
  return first?.type === "paragraph" && rest.length === 0 ? convert(first.children ?? [], self) : [text(value)];
}

export interface MarkdownPage {
  key: string;
  title: string;
  categories: string[];
  verified?: { date: string; against?: string | number | undefined } | undefined;
  infobox?: ({ type: string } & Record<string, unknown>) | undefined;
}

/** The page's MDX body (without its frontmatter) as a Markdown document. */
export function pageMarkdown(body: string, page: MarkdownPage): string {
  const self = pageUrl(page.key);
  // The source line, the verified date and the infobox go in one quote under
  // the title, so the page's own first paragraph (its lead) is the first
  // paragraph of the document, as on the page.
  const meta: Node[] = [paragraph([text("Source: "), link(self, [text(self)])])];
  if (page.verified) {
    const against = page.verified.against === undefined ? [] : [text(" against "), ...inline(String(page.verified.against), self)];
    meta.push(paragraph([text(`Last verified ${formatDate(page.verified.date)}`), ...against, text(".")]));
  }
  if (page.infobox) {
    const rows = (INFOBOX_FIELDS[page.infobox.type as InfoboxType] ?? [])
      .filter(([key]) => !MEDIA.has(key) && page.infobox?.[key] !== undefined && page.infobox[key] !== "")
      .map(([key, label]) => ({
        type: "listItem",
        spread: false,
        children: [paragraph([{ type: "strong", children: [text(`${label}:`)] }, text(" "), ...inline(String(page.infobox?.[key]), self)])],
      }));
    if (rows.length) meta.push({ type: "list", ordered: false, spread: false, children: rows });
  }
  const header: Node[] = [{ type: "heading", depth: 1, children: [text(page.title)] }, { type: "blockquote", children: meta }];
  const tree = mdx.runSync(mdx.parse(body)) as unknown as Node;
  const footer = page.categories.length
    ? [
        paragraph([
          text(page.categories.length > 1 ? "Categories: " : "Category: "),
          ...join(
            page.categories.map((name) => link(pageUrl(`Category:${name}`), [text(shortTitle(`Category:${name}`))])),
            ", ",
          ),
        ]),
      ]
    : [];
  const root = { type: "root", children: [...header, ...convert(tree.children ?? [], self), ...footer] };
  return String(stringify.stringify(root as unknown as Root));
}
