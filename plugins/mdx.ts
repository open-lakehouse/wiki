// Compiles each wiki page (src/content/**/*.mdx) into its own module: the
// body as the default export, plus `headings` for the table of contents and
// `faq` for the page's FAQPage JSON-LD (remark-faq.ts).
// The frontmatter is read by Content Collections (content-collections.ts).
import type { Options } from "@mdx-js/rollup";
import rehypeShiki from "@shikijs/rehype";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";

import { rehypeHeadingIds, rehypePageExports } from "./rehype-heading-ids.ts";
import { remarkFaq } from "./remark-faq.ts";
import { remarkRefs } from "./remark-refs.ts";

export const mdxOptions: Options = {
  include: /\/src\/content\/.*\.mdx$/,
  providerImportSource: "@mdx-js/react",
  // remarkFaq runs before remarkRefs, while citations are still <Ref> elements.
  remarkPlugins: [remarkFrontmatter, remarkGfm, remarkFaq, remarkRefs],
  rehypePlugins: [
    [
      rehypeShiki,
      {
        themes: { light: "github-light", dark: "github-dark-dimmed" },
        // Colors come from CSS variables, so the theme follows the page's.
        defaultColor: false,
        fallbackLanguage: "text",
      },
    ],
    rehypeHeadingIds,
    rehypePageExports,
  ],
};
