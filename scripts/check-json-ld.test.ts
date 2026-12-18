// bun test: scripts/check-json-ld.ts on a small built site and content tree,
// made in a new temporary folder that the tests delete after they run.
import { afterAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { articleKeys, checkSite } from "./check-json-ld.ts";

const temp = mkdtempSync(join(tmpdir(), "check-json-ld-"));
afterAll(() => rmSync(temp, { recursive: true, force: true }));

let fixtures = 0;
/** A new folder under `temp` with the given files (path relative to it, then content). */
function folder(files: Record<string, string>): string {
  const root = join(temp, String(fixtures++));
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(join(root, path, ".."), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  return root;
}

const article = (headline: string) =>
  JSON.stringify({ "@context": "https://schema.org", "@graph": [{ "@type": "TechArticle", headline }] });
const page = (...scripts: string[]) =>
  `<html><head>${scripts.map((s) => `<script type="application/ld+json">${s}</script>`).join("")}</head></html>`;

describe("articleKeys", () => {
  test("lists wiki and project pages, without redirects or the home page", () => {
    const root = folder({
      "wiki/Apache_Iceberg.mdx": "---\ntitle: Apache Iceberg\n---\n\nText.\n",
      "wiki/dbt.mdx": "---\ntitle: dbt\n---\n\nText.\n",
      "wiki/Iceberg_default_values.mdx": "---\ntitle: Iceberg default values\nredirect: Apache Iceberg\n---\n",
      "wiki/Main_Page.mdx": "---\ntitle: Main Page\n---\n",
      "project/About.mdx": "---\ntitle: About\n---\n",
      "category/Table_formats.mdx": "---\ntitle: Table formats\n---\n",
    });
    expect(articleKeys(root)).toEqual(["Apache_Iceberg", "Dbt", "Open_Lakehouse_Wiki:About"]);
  });
});

describe("checkSite", () => {
  test("passes when each article has one valid JSON-LD script", () => {
    const site = folder({ "A/index.html": page(article("A")), "Main_Page/index.html": page() });
    expect(checkSite(site, ["A"])).toEqual({ failures: [], pages: 1, withFaq: 0 });
  });

  test("fails on an article with no JSON-LD script, next to a valid one", () => {
    const site = folder({ "A/index.html": page(article("A")), "B/index.html": page() });
    expect(checkSite(site, ["A", "B"]).failures).toEqual(["B: the article has no JSON-LD script"]);
  });

  test("fails on an article with no built page", () => {
    const site = folder({ "A/index.html": page(article("A")) });
    expect(checkSite(site, ["A", "C"]).failures).toEqual(["C: no built page"]);
  });

  test("fails on two scripts, a '<' in the body, and an FAQPage question without an answer", () => {
    const faq = JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        { "@type": "TechArticle", headline: "C" },
        { "@type": "FAQPage", mainEntity: [{ "@type": "Question", name: "Q?" }] },
      ],
    });
    const site = folder({
      "A/index.html": page(article("A"), article("A")),
      "B/index.html": page('{"x": "</b>"}'),
      "C/index.html": page(faq),
    });
    const { failures, withFaq } = checkSite(site, ["A", "B", "C"]);
    expect(withFaq).toBe(1);
    expect(failures).toEqual([
      "A: 2 JSON-LD scripts (want 1)",
      'B: "<" in the JSON-LD script body',
      "B: @context is not https://schema.org",
      "B: no TechArticle or Article",
      'C: FAQPage question without a name or an answer: {"@type":"Question","name":"Q?"}',
    ]);
  });

  test("fails when there are no articles at all", () => {
    const site = folder({ "Main_Page/index.html": page() });
    expect(checkSite(site, []).failures).toEqual(["no articles found in the content folders"]);
  });
});
