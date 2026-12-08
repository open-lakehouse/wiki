// Renders a frontmatter value written in inline Markdown (an infobox field,
// what a page was verified against) to HTML at build time. The values come
// from this repository, so inline HTML such as <br /> and <small> passes
// through.
import type { ElementContent, Root as HastRoot } from "hast";
import { toHtml } from "hast-util-to-html";
import type { Root as MdastRoot } from "mdast";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";

const parser = unified().use(remarkParse);
const toHast = unified().use(remarkRehype, { allowDangerousHtml: true });

/** Citations can't be numbered outside the page body, so they're dropped here. */
const REF = /<Ref\b[^>]*\/>|<Ref\b[^>]*>[\s\S]*?<\/Ref>/g;

// Before a run of "/", ".", "_" or "#" that follows a character: github.com |
// /apache | /spark, spark | .sql | .ansi | .enabled. A run starting with "/"
// or "#" may be followed by a digit (github.com | /1password); one starting
// with "." or "_" needs a letter, so "2.0" and a final full stop stay put.
const NAME_BREAK = /(?<=[^\s/._#])(?=[/#][/._#]*[A-Za-z0-9~]|[._][/._#]*[A-Za-z~])/;

/** Shorter names always fit on a line of the column, so they stay whole. */
const LONG_NAME = 16;

const wbr = (): ElementContent => ({ type: "element", tagName: "wbr", properties: {}, children: [] });

/**
 * Lets long names in link text and code (URLs, settings, class names) wrap
 * where Wikipedia's Module:URL lets a URL wrap, before "/", ".", "_" and "#",
 * instead of at any letter or widening the column: a <wbr> at each
 * NAME_BREAK in a word of LONG_NAME or more characters.
 */
function breakNames(nodes: ElementContent[], inName = false): ElementContent[] {
  return nodes.flatMap((node): ElementContent[] => {
    if (node.type === "element") {
      const name = inName || node.tagName === "a" || node.tagName === "code";
      return [{ ...node, children: breakNames(node.children, name) }];
    }
    if (node.type !== "text" || !inName) return [node];
    const pieces = node.value
      .split(/(\s+)/)
      .map((word) => (word.length >= LONG_NAME ? word.split(NAME_BREAK) : [word]));
    // Join everything between two breaks into one text node.
    const out: ElementContent[] = [];
    let text = "";
    for (const parts of pieces) {
      parts.forEach((part, i) => {
        if (i > 0) {
          out.push({ type: "text", value: text }, wbr());
          text = "";
        }
        text += part;
      });
    }
    out.push({ type: "text", value: text });
    return out;
  });
}

export interface InlineOptions {
  /** For a narrow column, such as the infobox's values: see breakNames. */
  breakNames?: boolean;
}

export function renderInline(markdown: string | number | undefined, options: InlineOptions = {}): string {
  if (markdown === undefined || markdown === "") return "";
  const tree = parser.parse(String(markdown).replace(REF, "").trim()) as MdastRoot;
  const hast = toHast.runSync(tree as never) as HastRoot;
  // One paragraph: render its contents, without the <p>. (Converting the
  // inline nodes without their paragraph would put line breaks between them.)
  const blocks = hast.children.filter((node) => node.type !== "text" || node.value.trim());
  const only = blocks.length === 1 ? blocks[0] : undefined;
  const nodes =
    only?.type === "element" && only.tagName === "p"
      ? only.children
      : hast.children.filter((node): node is ElementContent => node.type !== "doctype");
  return toHtml(options.breakNames ? breakNames(nodes) : nodes, { allowDangerousHtml: true });
}
