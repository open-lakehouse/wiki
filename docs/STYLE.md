# Open Lakehouse Wiki style guide

Rules for every article in `src/content/wiki/`. They exist so that the wiki is trusted by readers, ranked by search engines, and quoted correctly by AI assistants. The syntax for each part is in [`mdx-content.md`](mdx-content.md).

## Voice

- Neutral and encyclopedic, like Wikipedia. Third person. No marketing ("powerful", "seamless", "cutting-edge", "revolutionary"), no "we", no "you should".
- Vendor neutral. Name companies when they matter to the history or the license (Netflix created Iceberg; Databricks created Delta Lake), but never rank products or recommend one.
- Short, plain sentences. Spell out an abbreviation the first time a page uses it.
- No em dashes (U+2014). Use a semicolon, a comma, parentheses or a new sentence.
- No filler numbers. A number is there because it is a fact the reader needs (a version, a date, a default value, a measured result), never for flavor.

## Shape of an article

1. An `infobox` in the frontmatter: `type: software` (for a project) or `type: concept` (for an idea or pattern).
2. `verified` in the frontmatter: the `date` (`YYYY-MM-DD`) and what was checked (`against`).
3. **Lead paragraph.** The first sentence defines the subject: "**Apache Iceberg** is an open table format for ..." Bold the title once. The lead answers what it is, what problem it solves and where it fits, in 2 to 4 sentences, and must make sense if quoted alone.
4. Sections with headings that a reader would search for. Prefer questions or plain nouns: "How it works", "Architecture", "History", "Comparison with Delta Lake", "Use in an open lakehouse", "Limitations".
5. One self-contained idea per paragraph, so any paragraph can be quoted alone. Repeat the subject's name instead of "it" at the start of a section.
6. Comparison tables where two or more things are compared (Markdown tables).
7. `## See also`, a short list of related wiki articles.
8. `## References` with `<References />`.
9. `navbox: true` and the `categories` in the frontmatter.

Length: say what the reader needs, then stop. A good first version is 400 to 1,200 words. Depth over breadth; a short accurate page beats a long vague one.

## Facts and sources

- **Every fact that could be wrong needs a reference**: versions, dates, defaults, behaviour, who created what, license. Use `<Ref url="" title="" publisher="" accessDate="YYYY-MM-DD" />`.
- **Primary sources first**: the project's own docs, release notes, JIRA or GitHub issues, source code, the ASF board reports, the original paper. Secondary sources (blogs, news) only for history or when nothing primary exists.
- **Versions and release dates must be checked** against the project's release page or tags on the day you write, and the date goes in `verified`. Never write a version from memory.
- If a fact cannot be confirmed, leave it out. Do not guess, round, or "approximately" a fact you have not seen.
- Do not copy text from other sites (license and duplicate-content reasons). Rewrite in your own words and cite.
- Code examples must be correct for the version named. Give each code fence its language, such as `python`.

## Links

- Link the first mention of every concept that has (or should have) its own article: `[Apache Iceberg](/wiki/Apache_Iceberg)`. Red links to articles that should exist are fine; they show what to write next.
- Link to openlakehouse.io guides where they go deeper (for example the agentic lakehouse guide), and to the official project docs.
- Do not link the same article more than once per section.

## Titles and categories

- Title = the subject's common name, sentence case: "Open table format", "Apache Iceberg", "Spark Declarative Pipelines".
- Each article goes in one or more of these `categories`: Concepts, Table formats, File formats, Catalogs, Query engines, Pipelines and orchestration, AI agents, Object storage, Governance and security, plus a project category where it exists (Apache Spark, Apache Parquet). An article whose core is a comparison ("X vs Y", a support matrix, choosing between options) also goes in Comparisons.
- Add new articles to the navbox, in `src/lib/navbox.ts`.

## Files and workflow

- One file per page: `src/content/wiki/Title_With_Underscores.mdx`.
- Open a PR. `bun run check:content` checks the page; once the PR merges, the site is rebuilt with it.

## Concept pages (the gap between docs and Wikipedia)

Many articles define one technical term: "Executor", "Logical type", "Stream processing". Project docs assume the reader already knows these terms; Wikipedia covers them too generally or not at all. A concept page fills that gap.

- **First sentence answers "What is X?"** in plain words, then says where the term is used: "In Apache Spark, an **executor** is ...".
- **Say what it is not.** If the same word means different things in different projects, add a section that compares them (for example Spark executor, Trino worker, Flink TaskManager). This is the part docs never cover.
- **Status.** If the subject is deprecated, in maintenance mode, experimental or removed, put `<Status state="..." since="...">` at the top of the article, with the version and a citation (a JIRA, release note, or deprecation notice). Say what replaces it. "Is X deprecated?" must be answerable from the first screen.
- **Show it.** One small, correct example (code, config, or a diagram in a table) is worth a paragraph.
- Put the page in the Concepts or Glossary terms category, and run `bun run build:glossary`: the [Glossary](https://wiki.openlakehouse.io/wiki/Open_Lakehouse_Wiki:Glossary) is generated from each such page's first sentence.

## Biographies

Pages about a person associated with open lakehouse technologies.

- **Path.** `src/content/wiki/Given_Name_Family_Name.mdx` (underscores become spaces; the title is the person's common name).
- **Top of the page:** an `infobox` with `type: person` and `verified` in the frontmatter, then a lead sentence that starts with the bold name and says what the person is known for: "**Jane Doe** is a software engineer known for ...".
- **Sections:** lead; `## Career and work`; `## Contributions to the open lakehouse`; `## Selected works`; `## See also`; `## References` with `<References />`. In the frontmatter, `navbox: true` and the People category.
- **Sources.** Every checkable fact needs a citation with `<Ref>`. No fact from memory.
- **Living persons.** Take extra care: include only sourced, verifiable claims. No speculation, no private details, no unsourced career dates. Keep the tone neutral and third person. If a fact cannot be confirmed from a primary or reputable source, leave it out.
