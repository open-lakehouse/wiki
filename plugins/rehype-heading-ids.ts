// Gives each heading the anchor MediaWiki gave it (src/lib/anchors.ts), and
// exports the page's outline as `headings`, for the table of contents.
import type { Root } from "hast";
import { toString } from "hast-util-to-string";
import { visit } from "unist-util-visit";
import type { VFile } from "vfile";

import { anchorAllocator } from "../src/lib/anchors.ts";
import { exportConst } from "./mdx-esm.ts";

export interface Heading {
  depth: number;
  text: string;
  id: string;
}

const HEADING = /^h([2-4])$/;

export function rehypeHeadingIds() {
  return (tree: Root, file: VFile) => {
    const allocate = anchorAllocator();
    const headings: Heading[] = [];
    visit(tree, "element", (node) => {
      const match = HEADING.exec(node.tagName);
      if (!match) return;
      const text = toString(node).trim();
      const id = allocate(text);
      node.properties.id = id;
      headings.push({ depth: Number(match[1]), text, id });
    });
    file.data.headings = headings;
  };
}

/**
 * `export const headings = […]`, after rehypeHeadingIds has run, and
 * `export const faq = […]` from remarkFaq (remark-faq.ts).
 */
export function rehypePageExports() {
  return (tree: Root, file: VFile) => {
    tree.children.unshift(exportConst("faq", file.data.faq ?? []) as never);
    tree.children.unshift(exportConst("headings", file.data.headings ?? []) as never);
  };
}

declare module "vfile" {
  interface DataMap {
    headings: Heading[];
  }
}
