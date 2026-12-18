// The Markdown copy of a page (/wiki/<Page>.md) starts with the title and
// then the page's own lead paragraph: the source line, the verified date and
// the infobox are in one quote between them, not paragraphs of their own.
import { describe, expect, test } from "bun:test";

import { pageMarkdown } from "./markdown.ts";

const LEAD = "**Example page** is the page that this test builds. It has a lead paragraph.";

const page = {
  key: "Example_page",
  title: "Example page",
  categories: ["Testing"],
  verified: { date: "2026-12-18", against: "the [example source](https://example.org/source)" },
  infobox: { type: "concept", field: "Testing", related: "[Other page](/wiki/Other_page)" },
};

/** The document as blocks: the text between blank lines. */
const blocks = (markdown: string) => markdown.split(/\n\s*\n/).map((block) => block.trim()).filter(Boolean);

describe("pageMarkdown header", () => {
  test("the lead paragraph comes right after the title", () => {
    const [title, meta, lead] = blocks(pageMarkdown(`${LEAD}\n\n## Next section\n\nMore text.\n`, page));
    expect(title).toBe("# Example page");
    expect(meta?.startsWith("> Source: <https://")).toBe(true);
    expect(lead).toBe(LEAD);
  });

  test("the source, the verified date and the infobox are one quote", () => {
    const [, meta = ""] = blocks(pageMarkdown(`${LEAD}\n`, page));
    const lines = meta.split("\n");
    expect(lines.every((line) => line.startsWith(">"))).toBe(true);
    expect(meta).toContain("/wiki/Example_page>");
    expect(meta).toContain("> Last verified 18 December 2026 against the [example source](https://example.org/source).");
    expect(meta).toContain("> - **Field:** Testing");
    expect(meta).toMatch(/> - \*\*Related:\*\* \[Other page\]\(https:\/\/[^)]+\/wiki\/Other_page\)/);
  });

  test("a page with no verified date and no infobox has only the source line in the quote", () => {
    const markdown = pageMarkdown(`${LEAD}\n`, { key: "Example_page", title: "Example page", categories: [] });
    const [title, meta = "", lead] = blocks(markdown);
    expect(title).toBe("# Example page");
    expect(meta.split("\n")).toHaveLength(1);
    expect(meta.startsWith("> Source: <https://")).toBe(true);
    expect(lead).toBe(LEAD);
  });

  test("the categories stay at the end", () => {
    const all = blocks(pageMarkdown(`${LEAD}\n`, page));
    expect(all.at(-1)).toMatch(/^Category: \[Testing\]\(https:\/\/[^)]+\)$/);
  });
});
