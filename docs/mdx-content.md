# Writing wiki pages in MDX

Every wiki page is an MDX file: Markdown with a YAML frontmatter block and a
few components for things Markdown has no syntax for, such as citations. The
site builds them into `wiki.openlakehouse.io/wiki/<Title>`.

To change a page, use the **Edit on GitHub** tab on it, which opens its MDX
file on GitHub, and send a pull request. To start a page, follow a red link
to it and use **Create on GitHub**, which opens a new file with the right name
in the right folder. What to write is in the style guide,
[`STYLE.md`](STYLE.md); this page covers the syntax.

## Files and URLs

| Page | File | URL |
|---|---|---|
| Article | `src/content/wiki/Apache_Spark.mdx` | `/wiki/Apache_Spark` |
| Category | `src/content/category/Table_formats.mdx` | `/wiki/Category:Table_formats` |
| Project page | `src/content/project/Glossary.mdx` | `/wiki/Open_Lakehouse_Wiki:Glossary` |

The file name is the title with spaces as underscores, as in a MediaWiki URL.
`Job,_stage_and_task.mdx` is the article *Job, stage and task*. Keep the first
letter upper case: MediaWiki treated `[[apache Spark]]` and `[[Apache Spark]]`
as one page, and so does this site.

## Frontmatter

```yaml
---
title: Apache Spark
description: Apache Spark is an open source, distributed engine for large-scale data processing.
categories: [Query engines, Apache Spark]
verified:
  date: 2026-11-22
  against: the spark.apache.org news page and release notes
infobox:
  type: software
  developer: "[Apache Software Foundation](/wiki/Apache_Software_Foundation)"
  initial_release: 2010 (open sourced)
  license: Apache License 2.0
  website: "[spark.apache.org](https://spark.apache.org)"
navbox: true
---
```

| Field | Required | What it is |
|---|---|---|
| `title` | yes | The page title as shown. Usually the file name with spaces. |
| `description` | yes | One or two plain-text sentences, at most 300 characters, used in search results, link previews and the category lists. Usually the start of the lead. No Markdown. |
| `categories` | no | Category names, with spaces, without `Category:`. |
| `verified` | articles | When the facts were last checked against primary sources (`date`, `YYYY-MM-DD`), and what against (`against`, optional). |
| `infobox` | no | The box beside the lead. `type` is `software`, `concept` or `person`; the other keys are below. |
| `navbox` | no | `true` shows the open lakehouse navigation box at the bottom of the page. |
| `redirect` | no | The title of another page. The page has no body and sends readers there. |
| `sort` | no | The key to sort the page by in category lists, such as `Zaharia, Matei`. |
| `toc` | no | `false` hides the page's table of contents. |
| `dyk` | no | A fact for the Main Page's "Did you know …", in plain text with inline Markdown links, written to follow "Did you know that" and without the final question mark: `"[Puffin](/wiki/Puffin_file_format) files start with the magic bytes PFA1"`. Only a fact the page itself states and cites. The Main Page shows the five most recently verified pages that have one, so the page needs `verified`. Quote the value. |

Infobox values are inline Markdown, so they can hold links. Quote a value that
starts with `[` or contains `: `.

| `type` | Keys, in display order |
|---|---|
| `software` | `name`, `logo`, `developer`, `initial_release`, `latest_release`, `latest_release_date`, `written_in`, `type_of`, `license`, `website`, `repo`, `related` |
| `concept` | `name`, `also_known_as`, `field`, `introduced`, `key_parts`, `implementations`, `related` |
| `person` | `name`, `image`, `caption`, `known_for`, `role`, `affiliations`, `projects`, `nationality`, `website` |

`name` defaults to the page title. In a `software` infobox, the software's kind
is `type_of`, because `type` names the infobox.

## Links

Link to another page with an ordinary Markdown link to its URL:

```md
[Apache Iceberg](/wiki/Apache_Iceberg)
[open table formats](/wiki/Open_table_format)
[the architecture](/wiki/Apache_Spark#Architecture)
[all deprecated pages](/wiki/Category:Deprecated)
```

A section's anchor is its heading with spaces as underscores, as in MediaWiki.
Put a URL with parentheses in angle brackets:
`[Trigger](</wiki/Trigger_(Structured_Streaming)>)`. The build checks every
`/wiki/` link and lists the ones that point at missing pages.

## Citations

Cite every fact with `<Ref>`, right after the sentence or clause it supports.
The references list at the end of the page numbers them in order.

```mdx
Spark 4.3 supports three cluster managers.<Ref name="cluster" url="https://spark.apache.org/docs/4.3.0/cluster-overview.html" title="Cluster Mode Overview (Spark 4.3.0)" publisher="Apache Software Foundation" accessDate="2026-11-22" />

Each driver serves a web UI on port 4040.<Ref name="cluster" />

## References

<References />
```

- A web citation takes `url` and `title`, and optionally `author`,
  `publisher`, `date` and `accessDate` (dates as `YYYY-MM-DD`).
- Anything else goes in the body: `<Ref>Spark mailing list, 3 May 2025.</Ref>`
- `name` lets a later `<Ref name="…" />` cite the same source without
  repeating it.

## Other components

| Component | For |
|---|---|
| `<Main to={["Apache Iceberg"]} />` | Points from a section to the full article on its topic. |
| `<SeeAlso to={["Delta Lake", "Apache Hudi"]} />` | Points to related articles. |
| `<Note>…</Note>` | A highlighted note. |
| `<Warning>…</Warning>` | Data loss risks, known bugs and breaking changes. |
| `<Status state="deprecated" since="Apache Spark 3.4">Use [X](/wiki/X) instead.<Ref … /></Status>` | Whether a feature, API or project is still the recommended choice. Put it at the top of any article whose subject is not plainly active. |

`state` is `active`, `experimental`, `maintenance`, `proposed` (deprecation
agreed or proposed but not in a release), `deprecated`, `removed` or
`archived`. Every state but `active` needs a `<Ref>`, and adds the page to the
matching category (*Experimental*, *Maintenance mode*, *Deprecation proposed*,
*Deprecated*, *Removed* or *Archived*); list that category in `categories` too.

These components need no import. Code blocks are fenced with a language
(` ```python `), and tables are Markdown tables.

## Structured data (JSON-LD)

The site adds schema.org JSON-LD to the `<head>` of each article. Do not add
a `<script>` element or a JSON-LD block to a page. The site makes the JSON-LD
from the page data, in `src/lib/json-ld.ts`. It adds these items.

- A `TechArticle`, from `title`, `description` and the last change date.
  Project pages get an `Article`.
- An `FAQPage`, from the "Frequently asked questions" section of the page.

To add an FAQ, use an H2 (or an H3) with the title `Frequently asked
questions` or `FAQ`. Under it, write each question as a heading one level
lower, and write the answer below that heading. The answer is the text up to
the next question. A heading two or more levels lower than the section
heading is a part of the answer. The section stops at the next heading of
the same level or higher. Citations stay on the page, but the JSON-LD answer does not include
them.

```mdx
## Frequently asked questions

### Does Apache Spark Declarative Pipelines (SDP) work with Apache Iceberg?

Yes. SDP writes through the Spark catalog API.<Ref name="dsm" />
```

After `bun run build`, `bun run check:json-ld` makes sure that each article
has one JSON-LD script and that the JSON-LD is correct. A redirect and the
home page are not articles.

## The Glossary

The Glossary (`src/content/project/Glossary.mdx`) is generated: every article
in the *Concepts* or *Glossary terms* category gets an entry with the first
sentence of its lead. Run `bun run build:glossary` after adding or editing
such an article, and don't edit `Glossary.mdx` by hand.

## MDX gotchas

- `{` and `}` start a JavaScript expression, and `<` starts a component.
  Write `\{`, `\}` and `&lt;` in prose; inside backticks they're fine.
- Attribute values are JSX: `className`, not `class`.
