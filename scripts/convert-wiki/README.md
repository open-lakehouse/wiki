# MediaWiki → MDX converter

Converts the wikitext pages in `content/` into the MDX pages the site builds
(`src/content/`), following [`docs/mdx-content.md`](../../docs/mdx-content.md).
It exists for the move off MediaWiki: re-run it while `.wiki` pages are still
being written, and retire it once the MDX files become the source.

```bash
bun run convert:wiki     # content/*.wiki → src/content/*.mdx (needs uv)
bun run check:content    # validate every page; exit 1 on failures
```

The converter is deterministic: a second run changes nothing, and MDX files
whose source is gone are deleted. Anything it couldn't carry over faithfully is
listed in `.convert-report.json` (gitignored), with counts at the end of the run.

`fidelity.py` compares converted pages with the live wiki's plain text:

```bash
python3 scripts/convert-wiki/fidelity.py Apache_Spark Category:Deprecated
```
