#!/usr/bin/env bun
/**
 * Tells the IndexNow search engines (Bing, Yandex, Seznam, Naver, Yep) which
 * pages changed, so they recrawl them within hours instead of on their own
 * schedule. Bing's index also feeds ChatGPT search and Copilot. Google doesn't
 * take IndexNow; it re-reads /sitemap.xml by itself.
 *
 * Run by .github/workflows/indexnow.yml after each production deploy. A page
 * counts as changed when it is in the live sitemap and is new, or has a
 * different lastmod, compared with the sitemap last submitted (--previous).
 * Without that file, the pages whose lastmod is in the last 14 days count.
 * On success it writes the live sitemap to --save, for the next run.
 *
 *   bun scripts/indexnow.ts [--previous FILE] [--save FILE] [--dry-run]
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { parseArgs } from "node:util";

import { SITE_URL } from "../src/lib/site.ts";

// Not a secret: IndexNow checks that the site serves this key, to prove the
// submitter controls it. The file is under /wiki/ because IndexNow accepts
// only URLs at or below the key file's folder, and every page is there.
const KEY = "e25c7777edce3341a1b2dc34b593ac48";
const KEY_FILE = `public/wiki/${KEY}.txt`;
const KEY_LOCATION = `${SITE_URL}/wiki/${KEY}.txt`;
const ENDPOINT = "https://api.indexnow.org/indexnow";
const MAX_URLS_PER_REQUEST = 10_000;
const FALLBACK_DAYS = 14;

const { values: args } = parseArgs({
  options: {
    previous: { type: "string" },
    save: { type: "string" },
    "dry-run": { type: "boolean", default: false },
  },
});

const UNESCAPES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&apos;": "'" };
const unescapeXml = (text: string) => text.replace(/&(amp|lt|gt|quot|apos);/g, (entity) => UNESCAPES[entity]!);

/** Each URL in a sitemap (src/routes/sitemap[.]xml.ts), with its lastmod or "". */
function parseSitemap(xml: string): Map<string, string> {
  const entries = new Map<string, string>();
  for (const match of xml.matchAll(/<url><loc>([^<]*)<\/loc>(?:<lastmod>([^<]*)<\/lastmod>)?<\/url>/g)) {
    entries.set(unescapeXml(match[1]!), unescapeXml(match[2] ?? ""));
  }
  return entries;
}

async function fetchText(url: string): Promise<string> {
  const response = await fetch(url, { headers: { "Cache-Control": "no-cache" } });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response.text();
}

if (readFileSync(KEY_FILE, "utf8").trim() !== KEY) throw new Error(`${KEY_FILE} doesn't hold the key in scripts/indexnow.ts`);

const liveXml = await fetchText(`${SITE_URL}/sitemap.xml`);
const live = parseSitemap(liveXml);
if (live.size === 0) throw new Error(`${SITE_URL}/sitemap.xml lists no pages`);

let changed: string[];
if (args.previous && existsSync(args.previous)) {
  const previous = parseSitemap(readFileSync(args.previous, "utf8"));
  changed = [...live].filter(([url, lastmod]) => previous.get(url) !== lastmod).map(([url]) => url);
  console.log(`indexnow: ${changed.length} of ${live.size} pages changed since the last submission`);
} else {
  const since = Date.now() - FALLBACK_DAYS * 24 * 60 * 60 * 1000;
  changed = [...live].filter(([, lastmod]) => lastmod && Date.parse(lastmod) >= since).map(([url]) => url);
  console.log(`indexnow: no previous submission; ${changed.length} of ${live.size} pages changed in the last ${FALLBACK_DAYS} days`);
}

if (args["dry-run"]) {
  for (const url of changed) console.log(url);
  process.exit(0);
}

if (changed.length > 0) {
  // IndexNow rejects the whole request (403) if the key file isn't live, so
  // say so plainly, e.g. on the first deploy of this script.
  if ((await fetchText(KEY_LOCATION)).trim() !== KEY) throw new Error(`${KEY_LOCATION} doesn't serve the key`);
  const host = new URL(SITE_URL).host;
  for (let start = 0; start < changed.length; start += MAX_URLS_PER_REQUEST) {
    const urlList = changed.slice(start, start + MAX_URLS_PER_REQUEST);
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host, key: KEY, keyLocation: KEY_LOCATION, urlList }),
    });
    // 200: accepted. 202: accepted, key check pending.
    if (response.status !== 200 && response.status !== 202) {
      throw new Error(`IndexNow: HTTP ${response.status} ${(await response.text()).slice(0, 500)}`);
    }
    console.log(`indexnow: submitted ${urlList.length} URLs (HTTP ${response.status})`);
  }
}

if (args.save) {
  mkdirSync(dirname(args.save), { recursive: true });
  writeFileSync(args.save, liveXml);
}
