// Numbers a page's citations at build time, as MediaWiki's Cite extension did.
//
//   <Ref name="cluster" url="…" title="…" />   defines source 1 and marks it
//   <Ref name="cluster" />                     marks source 1 again
//   <Ref>Free-form source.</Ref>               defines and marks source 2
//   <References />                             lists the sources defined since
//                                              the previous <References />
//
// Each <Ref> becomes a marker (<Ref n="1" use="0" label="…" />) and each
// source moves into its <References /> as a <RefItem>, so the numbered list
// is part of the static page instead of depending on render order. Sources
// with no <References /> after them get one, under a "References" heading, at
// the end of the page.
import type { BlockContent, Paragraph, PhrasingContent, Root, RootContent } from "mdast";
import type {
  MdxJsxAttribute,
  MdxJsxFlowElement,
  MdxJsxTextElement,
} from "mdast-util-mdx-jsx";
import { toString } from "mdast-util-to-string";
import { visit, SKIP } from "unist-util-visit";
import type { VFile } from "vfile";

type JsxElement = MdxJsxFlowElement | MdxJsxTextElement;

/** Web-citation attributes, in the order a reference prints them. */
export const CITE_ATTRIBUTES = ["author", "url", "title", "publisher", "date", "accessDate"] as const;

interface Source {
  n: number;
  name?: string;
  attributes: Record<string, string>;
  content: RootContent[];
  uses: number;
  defined: boolean;
}

function isJsx(node: unknown, name: string): node is JsxElement {
  const n = node as JsxElement;
  return (n?.type === "mdxJsxTextElement" || n?.type === "mdxJsxFlowElement") && n.name === name;
}

function stringAttributes(node: JsxElement): Record<string, string> {
  const out: Record<string, string> = {};
  for (const attr of node.attributes) {
    if (attr.type !== "mdxJsxAttribute") continue;
    if (typeof attr.value === "string") out[attr.name] = attr.value;
    // `title={"…"}`: a JSON string, written when the value has quotes in it.
    else if (attr.value?.type === "mdxJsxAttributeValueExpression") {
      try {
        const parsed: unknown = JSON.parse(attr.value.value);
        if (typeof parsed === "string") out[attr.name] = parsed;
      } catch {
        // Not a plain string literal: leave it out.
      }
    }
  }
  return out;
}

const attribute = (name: string, value: string): MdxJsxAttribute => ({
  type: "mdxJsxAttribute",
  name,
  value,
});

/** Plain text for a marker's tooltip: "Title. Publisher." */
function label(source: Source): string {
  const { title, publisher, author } = source.attributes;
  if (title) return [author, title, publisher].filter(Boolean).join(". ");
  return toString({ type: "root", children: source.content } as Root).slice(0, 200);
}

/** A <RefItem> holds block content: wrap an inline source in a paragraph. */
function asFlow(content: RootContent[]): BlockContent[] {
  if (content.length > 0 && content.every(isPhrasing)) {
    return [{ type: "paragraph", children: content as PhrasingContent[] } satisfies Paragraph];
  }
  return content as BlockContent[];
}

function isPhrasing(node: RootContent): boolean {
  return (
    node.type === "text" ||
    node.type === "emphasis" ||
    node.type === "strong" ||
    node.type === "inlineCode" ||
    node.type === "link" ||
    node.type === "break" ||
    node.type === "delete" ||
    node.type === "mdxJsxTextElement" ||
    node.type === "mdxTextExpression"
  );
}

export function remarkRefs() {
  return (tree: Root, file: VFile) => {
    const byName = new Map<string, Source>();
    const sources: Source[] = [];
    const markers = new Map<JsxElement, Source>();
    let pending: Source[] = [];
    let listed = false;

    const listOf = (items: Source[]): MdxJsxFlowElement => ({
      type: "mdxJsxFlowElement",
      name: "References",
      attributes: [],
      children: items.map((source) => ({
        type: "mdxJsxFlowElement",
        name: "RefItem",
        attributes: [
          attribute("n", String(source.n)),
          attribute("uses", String(source.uses)),
          ...(source.name ? [attribute("name", source.name)] : []),
          ...Object.entries(source.attributes).map(([k, v]) => attribute(k, v)),
        ],
        children: asFlow(source.content),
      })),
    });

    visit(tree, (node, index, parent) => {
      if (isJsx(node, "Ref")) {
        const { name, ...rest } = stringAttributes(node);
        const hasContent = node.children.length > 0 || Object.keys(rest).length > 0;
        let source = name ? byName.get(name) : undefined;
        if (!source) {
          source = { n: sources.length + 1, attributes: {}, content: [], uses: 0, defined: false };
          if (name) {
            source.name = name;
            byName.set(name, source);
          }
          sources.push(source);
          pending.push(source);
        }
        if (hasContent && !source.defined) {
          source.attributes = rest;
          source.content = node.children as RootContent[];
          source.defined = true;
        }
        const use = source.uses++;
        node.attributes = [attribute("n", String(source.n)), attribute("use", String(use))];
        node.children = [];
        // The tooltip is added once every source is known (below).
        markers.set(node, source);
        return SKIP;
      }
      if (isJsx(node, "References") && parent && typeof index === "number") {
        parent.children[index] = listOf(pending) as never;
        pending = [];
        listed = true;
        return SKIP;
      }
      return undefined;
    });

    // Sources not followed by a <References />: list them at the end.
    if (pending.length > 0) {
      if (!listed) {
        tree.children.push({
          type: "heading",
          depth: 2,
          children: [{ type: "text", value: "References" }],
        });
      }
      tree.children.push(listOf(pending));
    }

    // Tooltips, now that later definitions of reused names are known.
    for (const [marker, source] of markers) {
      marker.attributes.push(attribute("label", label(source)));
    }

    const undefinedNames = sources.filter((s) => !s.defined).map((s) => s.name ?? `#${s.n}`);
    if (undefinedNames.length > 0) {
      file.message(`Reference used but never defined: ${undefinedNames.join(", ")}`);
    }
  };
}
