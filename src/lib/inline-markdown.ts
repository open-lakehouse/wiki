// Renders a frontmatter value written in inline Markdown (an infobox field,
// what a page was verified against) to HTML at build time. The values come
// from this repository, so inline HTML such as <br /> and <small> passes
// through.
import type { Root as HastRoot } from "hast";
import { toHtml } from "hast-util-to-html";
import type { Root as MdastRoot } from "mdast";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";

const parser = unified().use(remarkParse);
const toHast = unified().use(remarkRehype, { allowDangerousHtml: true });

/** Citations can't be numbered outside the page body, so they're dropped here. */
const REF = /<Ref\b[^>]*\/>|<Ref\b[^>]*>[\s\S]*?<\/Ref>/g;

export function renderInline(markdown: string | number | undefined): string {
  if (markdown === undefined || markdown === "") return "";
  const tree = parser.parse(String(markdown).replace(REF, "").trim()) as MdastRoot;
  const hast = toHast.runSync(tree as never) as HastRoot;
  // One paragraph: render its contents, without the <p>. (Converting the
  // inline nodes without their paragraph would put line breaks between them.)
  const blocks = hast.children.filter((node) => node.type !== "text" || node.value.trim());
  const only = blocks.length === 1 ? blocks[0] : undefined;
  const nodes = only?.type === "element" && only.tagName === "p" ? only.children : hast.children;
  return toHtml(nodes, { allowDangerousHtml: true });
}
