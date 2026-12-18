// bun test: the FAQ entries a page module exports (remark-faq.ts), read
// through the same MDX plugins the site uses (plugins/mdx.ts), without Shiki.
import { evaluate } from "@mdx-js/mdx";
import { describe, expect, test } from "bun:test";
import * as runtime from "react/jsx-runtime";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";

import { rehypeHeadingIds, rehypePageExports } from "./rehype-heading-ids.ts";
import { remarkFaq, type FaqEntry } from "./remark-faq.ts";
import { remarkRefs } from "./remark-refs.ts";

async function faqOf(source: string): Promise<FaqEntry[]> {
  const module = await evaluate(source, {
    ...runtime,
    remarkPlugins: [remarkFrontmatter, remarkGfm, remarkFaq, remarkRefs],
    rehypePlugins: [rehypeHeadingIds, rehypePageExports],
  });
  return (module as unknown as { faq: FaqEntry[] }).faq;
}

const FRONTMATTER = '---\ntitle: Example\ndescription: An example page.\n---\n\n';

describe("remarkFaq", () => {
  test("reads each question heading and its answer, without citations", async () => {
    const faq = await faqOf(
      FRONTMATTER +
        [
          "Lead paragraph.",
          "",
          "## Which Spark versions work?",
          "",
          "Not an FAQ entry: this section is not the FAQ.",
          "",
          "## Frequently asked questions",
          "",
          "### Does Apache Spark Declarative Pipelines (SDP) work with Apache Iceberg?",
          "",
          'Yes. SDP writes through the Spark catalog API.<Ref name="dsm" url="https://example.org/dsm" title="DSM" /> Use Spark 4.1 with `iceberg-spark-runtime-4.1_2.13:1.12.0`.<Ref name="dsm" />',
          "",
          "### Which catalogs work?",
          "",
          "- REST",
          "- Hive",
          "",
          "A catalog that keeps **table metadata** between runs.<Ref>Free-form source.</Ref>",
          "",
          "## See also",
          "",
          "### Not a question",
          "",
          "- [Apache Iceberg](/wiki/Apache_Iceberg)",
          "",
          "## References",
          "",
          "<References />",
        ].join("\n"),
    );
    expect(faq).toEqual([
      {
        question: "Does Apache Spark Declarative Pipelines (SDP) work with Apache Iceberg?",
        answer: "Yes. SDP writes through the Spark catalog API. Use Spark 4.1 with iceberg-spark-runtime-4.1_2.13:1.12.0.",
      },
      { question: "Which catalogs work?", answer: "REST Hive A catalog that keeps table metadata between runs." },
    ]);
  });

  test("a page without an FAQ section has no entries", async () => {
    const faq = await faqOf(FRONTMATTER + "Lead.\n\n## History\n\n### Is this a question?\n\nNo, not in an FAQ.\n");
    expect(faq).toEqual([]);
  });

  test("an H3 FAQ section takes H4 questions and ends at the next H3", async () => {
    const faq = await faqOf(
      FRONTMATTER + "## Usage\n\n### FAQ\n\n#### Is it free?\n\nYes.\n\n### Limits\n\nNot an answer.\n",
    );
    expect(faq).toEqual([{ question: "Is it free?", answer: "Yes." }]);
  });

  test("a heading two levels below the FAQ heading is answer text, not a question", async () => {
    const faq = await faqOf(
      FRONTMATTER +
        [
          "## FAQ",
          "",
          "#### Stray sub-heading",
          "",
          "Text before the first question.",
          "",
          "### How do I configure it?",
          "",
          "Set one option.",
          "",
          "#### Example",
          "",
          "```yaml",
          "catalog: rest",
          "```",
          "",
          "### Is it free?",
          "",
          "Yes.",
        ].join("\n"),
    );
    expect(faq).toEqual([
      { question: "How do I configure it?", answer: "Set one option. Example catalog: rest" },
      { question: "Is it free?", answer: "Yes." },
    ]);
  });

  test("a question with no answer text is left out", async () => {
    const faq = await faqOf(FRONTMATTER + "## FAQ\n\n### Empty?\n\n### Full?\n\nYes.\n");
    expect(faq).toEqual([{ question: "Full?", answer: "Yes." }]);
  });

  test("raw HTML and MDX expressions are not answer text", async () => {
    const faq = await faqOf(FRONTMATTER + "## FAQ\n\n### Safe?\n\nYes.{\"<b>hidden</b>\"}\n");
    expect(faq).toEqual([{ question: "Safe?", answer: "Yes." }]);
  });
});
