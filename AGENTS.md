# AGENTS.md

Guidance for AI coding agents working in this repository.

## Auto-load rules and skills from `.agents/`

At the start of every session, discover and load the project's rules and
skills from `.agents/` before doing any work:

1. **Rules:** read every file under `.agents/rules/` (`*.mdc`, `*.md`). A rule
   with `alwaysApply: true` applies to all work in this repo.
2. **Skills:** read every `SKILL.md` under `.agents/skills/`. When the task
   matches a skill's description, follow it.

Re-scan `.agents/` whenever the task changes.

### Current contents

- `.agents/rules/branching-rule.mdc`: work on a `feat/*`, `fix/*`, … branch,
  never on `main`.
- `.agents/rules/bun-clean-lock-rule.mdc`: never commit registry proxy URLs in
  `bun.lock` (`bun run strip-lock-proxy` / `:check`). Vercel can't reach a
  proxy behind a VPN.
- `.agents/skills/update-lockfiles/SKILL.md`: change dependencies, strip and
  verify `bun.lock`.

## The project

The Open Lakehouse Wiki, served at `wiki.openlakehouse.io` (`openlakehouse.io/wiki/*`
redirects there, path for path). It moved from
MediaWiki to an MDX site, and its pages are MDX files:

| Part | Where |
|---|---|
| MDX site (TanStack Start, prerendered, deployed as its own Vercel project) | `src/`, `plugins/`, `vite.config.ts`, `content-collections.ts`, `vercel.ts` |
| Pages, as MDX | `src/content/{wiki,category,project}/*.mdx` |
| Writing guide for MDX pages | [`docs/mdx-content.md`](docs/mdx-content.md) |
| What to write (neutral tone, citations, living persons) | [`docs/STYLE.md`](docs/STYLE.md) |
| Glossary, generated from the concept articles | `bun run build:glossary` (`scripts/build-glossary.ts`) |
| The MediaWiki service, until it is retired | `config/`, `Dockerfile`, `docker-compose.yml`, `scripts/*.sh` |

**The MDX files are the source.** Edit them directly; `bun run check:content`
checks them. The pages were written in wikitext (`content/**/*.wiki`) until
the switch to MDX, and that history stays in git: a converted page keeps the
date of its last wikitext edit until its MDX changes (`src/lib/git-dates.ts`).

## Commands

```bash
export PATH="$HOME/.bun/bin:$PATH"   # if bun isn't on PATH
bun install                          # strips proxy URLs from bun.lock afterwards
bun run dev                          # http://localhost:3000/wiki/Main_Page
bun run build                        # prerenders every page
bun run typecheck
bun run check:content                # after changing pages
bun run build:glossary               # after adding or editing a concept article
```

## Conventions

- **Design:** MediaWiki's Vector 2022 skin, as the wiki looked on MediaWiki
  with its `MediaWiki:Common.css`: Vector's layout, grays and
  typography, with openlakehouse.io's brand tokens (Green primary, Blue
  accent, Yellow highlight, Navy ink) for links, boxes and the Main Page, in
  `src/styles/app.css`. Use the tokens, never hex.
- **URLs:** exactly MediaWiki's (`/wiki/Apache_Spark`,
  `/wiki/Category:Table_formats`, `/wiki/Open_Lakehouse_Wiki:Glossary`), with
  no trailing slash, so old links and search rankings carry over. Title rules
  are in `src/lib/titles.ts`.
- **Everything is served under `/wiki/`**, including assets
  (`/wiki/assets/`) and public files (`public/wiki/`); only `/robots.txt` and
  `/sitemap.xml` are at the root. `openlakehouse.io/wiki/<path>` redirects to
  `wiki.openlakehouse.io/wiki/<path>`, so keep page URLs in that form, and
  never redirect from the wiki back to `openlakehouse.io/wiki`: it would loop.
  `SITE_URL` in `src/lib/site.ts` is the origin of canonical URLs.
- **Pin exact dependency versions,** and follow the lockfile rule.
