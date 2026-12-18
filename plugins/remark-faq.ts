// Reads a page's "Frequently asked questions" section into question and
// answer pairs, for the FAQPage JSON-LD in the page's <head>
// (src/lib/json-ld.ts). Each page module exports them as `faq`
// (rehypePageExports).
//
//   ## Frequently asked questions        the section: an H2 or H3 titled
//                                        "Frequently asked questions" or "FAQ"
//   ### Does SDP work with Iceberg?      a question: a heading one level
//                                        lower than the section heading
//   Yes. SDP writes through …            its answer: the text up to the next
//                                        question
//
// The section ends at the next heading of its own level or higher. A heading
// two or more levels lower (#### Example) is part of the current answer: its
// text goes into the answer. Answers
// are plain text: citations (<Ref>), raw HTML, MDX expressions and images are
// left out, and code keeps its text.
import type { Heading, Root, RootContent } from "mdast";
import type { VFile } from "vfile";

export interface FaqEntry {
  question: string;
  answer: string;
}

const FAQ_TITLE = /^(frequently asked questions|faqs?)$/i;
/** Components whose content is not answer text. */
const SKIP_COMPONENTS = new Set(["Ref", "References", "RefItem"]);

interface Node {
  type: string;
  value?: string;
  name?: string | null;
  depth?: number;
  children?: Node[];
}

const BLOCKS = new Set(["paragraph", "heading", "list", "listItem", "blockquote", "table", "tableRow", "tableCell", "code", "mdxJsxFlowElement"]);

/** A node's plain text, with a space between blocks. */
function plain(node: Node): string {
  switch (node.type) {
    case "text":
    case "inlineCode":
    case "code":
      return node.value ?? "";
    case "break":
      return " ";
    case "html":
    case "image":
    case "imageReference":
    case "footnoteReference":
    case "footnoteDefinition":
    case "definition":
    case "mdxjsEsm":
    case "mdxFlowExpression":
    case "mdxTextExpression":
    case "yaml":
      return "";
    case "mdxJsxFlowElement":
    case "mdxJsxTextElement":
      if (node.name && SKIP_COMPONENTS.has(node.name)) return "";
      break;
  }
  // Blocks (paragraphs, list items, table cells) are padded with spaces,
  // so their words never run together; tidy() collapses the extra ones.
  return (node.children ?? []).map((child) => (BLOCKS.has(child.type) ? ` ${plain(child)} ` : plain(child))).join("");
}

const tidy = (text: string) => text.replace(/\s+/g, " ").trim();

/** The FAQ entries of a page's Markdown tree, in page order. */
export function faqEntries(tree: Root): FaqEntry[] {
  const entries: FaqEntry[] = [];
  let section: number | undefined; // the FAQ heading's depth, while inside it
  let current: { question: string; parts: string[] } | undefined;
  const flush = () => {
    if (current) {
      const answer = tidy(current.parts.join(" "));
      if (current.question && answer) entries.push({ question: current.question, answer });
    }
    current = undefined;
  };
  for (const node of tree.children as RootContent[]) {
    if (node.type === "heading") {
      const { depth } = node as Heading;
      const text = tidy(plain(node as Node));
      if (section !== undefined && depth <= section) {
        flush();
        section = undefined;
      }
      if (section === undefined) {
        if ((depth === 2 || depth === 3) && FAQ_TITLE.test(text)) section = depth;
        continue;
      }
      if (depth === section + 1) {
        flush();
        current = { question: text, parts: [] };
      } else if (current) {
        current.parts.push(text);
      }
      continue;
    }
    if (current) current.parts.push(plain(node as Node));
  }
  flush();
  return entries;
}

/** Stores the page's FAQ entries as `file.data.faq`. */
export function remarkFaq() {
  return (tree: Root, file: VFile) => {
    file.data.faq = faqEntries(tree);
  };
}

declare module "vfile" {
  interface DataMap {
    faq: FaqEntry[];
  }
}
