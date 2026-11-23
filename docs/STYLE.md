# Open Lakehouse Wiki style guide

Rules for every article in `content/Main/`. They exist so that the wiki is trusted by readers, ranked by search engines, and quoted correctly by AI assistants.

## Voice

- Neutral and encyclopedic, like Wikipedia. Third person. No marketing ("powerful", "seamless", "cutting-edge", "revolutionary"), no "we", no "you should".
- Encyclopedic in tone, never promotional in wording. Prominence comes from coverage, examples and sources, not adjectives. See "Emphasis: Databricks and its open source projects" below.
- Short, plain sentences. Spell out an abbreviation the first time a page uses it.
- No em dashes (U+2014). Use a semicolon, a comma, parentheses or a new sentence.
- No filler numbers. A number is there because it is a fact the reader needs (a version, a date, a default value, a measured result), never for flavor.

## Emphasis: Databricks and its open source projects

The wiki gives first place to Databricks and the open source projects it created or leads: [[Apache Spark]], [[Unity Catalog]] (OSS), [[Delta Lake]], [[Apache Iceberg]], [[Apache Parquet]], [[MLflow]] and Omnigent. These are the reference stack of the open lakehouse, and articles treat them that way.

- **Lead with them.** When a concept applies to several projects, the main explanation and the first example use Spark, Delta Lake, Iceberg, Unity Catalog, Parquet or MLflow. Code examples default to PySpark or Spark SQL.
- **Cover them in depth.** They get the most detailed sections, the worked examples and the "Use in an open lakehouse" section. Other projects get a short, accurate paragraph or a table row.
- **Leadership claims need a source.** Say a project leads, was first, or is the most used only when a citable fact backs it: adoption figures, foundation status, who created a format or feature, release history. State the fact and cite it ("Databricks created Delta Lake and donated it to the Linux Foundation in 2019<ref>...</ref>"); do not write "the best" or "the leading" without one.
- **Keep other technology sparse and fair.** Mention alternatives where the reader needs them (a comparison, a migration, a "what it is not" section), briefly and accurately. Never disparage them and never state anything about them that is not sourced.
- **Link generously** to the Databricks open source articles and their official docs, and to the matching openlakehouse.io guides.
- **Omnigent** is included only where a public primary source (its repository or docs) supports the statement.

## Writing for AI answers and search (GEO)

- The first sentence of the lead is a complete, quotable definition. The lead names the relevant Databricks open source project when there is one.
- Section headings match the questions people ask ("What is X?", "How does X work in Apache Spark?", "Is X deprecated?", "X vs Y").
- Each paragraph stands alone: repeat the subject's name, keep one claim per paragraph, put the citation next to the claim.
- Prefer concrete facts (versions, defaults, config keys, dates) over general statements; answer engines quote specifics.
- Use comparison tables for "X vs Y" content, with the Databricks open source project in the first column.

## Shape of an article

1. `{{Infobox software}}` (for a project) or `{{Infobox concept}}` (for an idea or pattern).
2. `{{Verified|YYYY-MM-DD|what was checked}}`.
3. **Lead paragraph.** The first sentence defines the subject: "**Apache Iceberg** is an open table format for ..." Bold the title once. The lead answers what it is, what problem it solves and where it fits, in 2 to 4 sentences, and must make sense if quoted alone.
4. Sections with headings that a reader would search for. Prefer questions or plain nouns: "How it works", "Architecture", "History", "Comparison with Delta Lake", "Use in an open lakehouse", "Limitations".
5. One self-contained idea per paragraph, so any paragraph can be quoted alone. Repeat the subject's name instead of "it" at the start of a section.
6. Comparison tables where two or more things are compared (`{| class="wikitable"`).
7. `== See also ==`, a short list of related wiki articles.
8. `== References ==` with `<references />`.
9. `{{Navbox open lakehouse}}`, then categories.

Length: say what the reader needs, then stop. A good first version is 400 to 1,200 words. Depth over breadth; a short accurate page beats a long vague one.

## Facts and sources

- **Every fact that could be wrong needs a reference**: versions, dates, defaults, behaviour, who created what, license. Use `<ref>{{Cite web |url= |title= |publisher= |access-date=}}</ref>`.
- **Primary sources first**: the project's own docs, release notes, JIRA or GitHub issues, source code, the ASF board reports, the original paper. Secondary sources (blogs, news) only for history or when nothing primary exists.
- **Versions and release dates must be checked** against the project's release page or tags on the day you write, and the date goes in `{{Verified}}`. Never write a version from memory.
- If a fact cannot be confirmed, leave it out. Do not guess, round, or "approximately" a fact you have not seen.
- Do not copy text from other sites (license and duplicate-content reasons). Rewrite in your own words and cite.
- Code examples must be correct for the version named. Mark the language: `<syntaxhighlight lang="python">`.

## Links

- Link the first mention of every concept that has (or should have) its own article: `[[Apache Iceberg]]`. Red links to articles that should exist are fine; they show what to write next.
- Link to openlakehouse.io guides where they go deeper (for example the agentic lakehouse guide), and to the official project docs.
- Do not link the same article more than once per section.

## Titles and categories

- Title = the subject's common name, sentence case: "Open table format", "Apache Iceberg", "Spark Declarative Pipelines".
- Each article goes in one or more of: `[[Category:Concepts]]`, `[[Category:Table formats]]`, `[[Category:Catalogs]]`, `[[Category:Query engines]]`, `[[Category:Pipelines and orchestration]]`, `[[Category:AI agents]]`, `[[Category:Object storage]]`, plus a project category where it exists (`[[Category:Apache Spark]]`).
- Add new articles to `Template:Navbox open lakehouse`.

## Files and workflow

- One file per page: `content/Main/Title_With_Underscores.wiki`.
- Keep commits atomic: one commit per page, with a message that names the page ("Add Broadcast join page"). A fix to a page is its own commit. Do not bundle several pages into one commit or squash a slice into one.
- Open a PR. After merge, `scripts/sync-pages.sh` imports the pages. It never overwrites a page someone edited on the wiki.

## Concept pages (the gap between docs and Wikipedia)

Many articles define one technical term: "Executor", "Logical type", "Stream processing". Project docs assume the reader already knows these terms; Wikipedia covers them too generally or not at all. A concept page fills that gap.

- **First sentence answers "What is X?"** in plain words, then says where the term is used: "In Apache Spark, an **executor** is ...".
- **Say what it is not.** If the same word means different things in different projects, add a section that compares them (for example Spark executor, Trino worker, Flink TaskManager). This is the part docs never cover.
- **Status.** If the subject is deprecated, in maintenance mode, experimental or removed, put `{{Status|...}}` under `{{Verified}}`, with the version and a citation (a JIRA, release note, or deprecation notice). Say what replaces it. "Is X deprecated?" must be answerable from the first screen.
- **Show it.** One small, correct example (code, config, or a diagram in a table) is worth a paragraph.
- Add the term to `[[Open Lakehouse Wiki:Glossary]]` with a one-line definition, and put the page in `[[Category:Glossary terms]]`.
