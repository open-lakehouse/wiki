# 🌐 Open Lakehouse Wiki

The open lakehouse encyclopedia: open table formats, catalogs, engines and the people behind them, with every fact cited. It is served at [wiki.openlakehouse.io](https://wiki.openlakehouse.io/wiki/Main_Page), and `openlakehouse.io/wiki/*` redirects there.

Every page is an MDX file in this repository. To change one, use the **Edit on GitHub** tab on the page and open a pull request. [`docs/mdx-content.md`](docs/mdx-content.md) covers the syntax, and [`docs/STYLE.md`](docs/STYLE.md) what to write.

## 🚀 Local development

You need [Bun](https://bun.sh).

```bash
bun install                 # postinstall strips proxy URLs from bun.lock
bun run dev                 # http://localhost:3000/wiki/Main_Page
bun run check:content       # check every page
bun run typecheck
bun run build               # prerender every page into .output/
bun run preview             # serve the build
bun run build:glossary      # rebuild the Glossary after adding or editing a concept article
```

## 🏗️ How it works

- **Site.** TanStack Start with React, built by Vite and Nitro, and deployed as its own Vercel project. Every page is prerendered at build time. Anything else, such as a page that doesn't exist yet, is rendered on request.
- **Pages.** Articles are in `src/content/wiki/`, categories in `src/content/category/` and the wiki's own `Open_Lakehouse_Wiki:` pages in `src/content/project/`. Content Collections reads their frontmatter into a page index (`content-collections.ts`), and each body compiles as MDX.
- **URLs.** They are MediaWiki's, so links to the old wiki keep working: `/wiki/Apache_Spark`, `/wiki/Category:Table_formats`, `/wiki/Special:AllPages`. A page that doesn't exist is a 404 with MediaWiki's "There is currently no text in this page".
- **Look.** MediaWiki's Vector 2022 skin, with openlakehouse.io's brand colors (`src/styles/app.css`).
- **Search.** In the browser, with MiniSearch over `/wiki/search-index.json`.
- **Dates.** A page's "last edited" date and its View history link come from git history (`src/lib/git-dates.ts`). The Vercel build fetches the full history first (`scripts/unshallow.ts`).

### For search engines and language models

| Path | What it is |
|---|---|
| `/sitemap.xml` | Every published page, with the date it last changed |
| `/robots.txt` | Allows crawling and names the sitemap |
| `/llms.txt` | The wiki for language models ([llmstxt.org](https://llmstxt.org)): every page, linked to its Markdown |
| `/llms-full.txt` | Every page as Markdown, in one file |
| `/wiki/<Page_Name>.md` | One page as Markdown, with its citations as footnotes (`src/lib/markdown.ts`) |

Special pages and missing pages are marked `noindex`.

After each production deploy, `.github/workflows/indexnow.yml` sends the pages that changed to [IndexNow](https://www.indexnow.org) (`scripts/indexnow.ts`), which Bing, Yandex, Seznam, Naver and Yep read. Its key file is `public/wiki/<key>.txt`; keep it, or IndexNow rejects the submissions. Google doesn't take IndexNow: it re-reads the sitemap, which only needs submitting once in Search Console (and once in Bing Webmaster Tools).

## 🔒 Dependencies

Bun only (`bun.lock`; there is no `package-lock.json`), with exact versions. A local install may go through a private registry proxy, so `postinstall` and a pre-commit hook (`git config core.hooksPath .githooks`) strip proxy URLs from `bun.lock`. Run `bun run strip-lock-proxy:check` before opening a pull request; see [`.agents/rules/bun-clean-lock-rule.mdc`](.agents/rules/bun-clean-lock-rule.mdc).

## 📜 History

The wiki ran on MediaWiki 1.43 until it moved to MDX in December 2026 ([#61](https://github.com/open-lakehouse/wiki/pull/61), [#87](https://github.com/open-lakehouse/wiki/pull/87)). Its wikitext is still in the git history, under `content/`. A converted page keeps the date of its last wikitext edit, and its View history link shows those edits, until its MDX changes.

## 📄 License

Text is available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
