// The pages an MDX body links to, for "What links here" and missing-page
// checks. Reads the source text: Markdown links to /wiki/… and the titles in
// <Main to={[…]} /> and <SeeAlso to={[…]} />.
import { parseTitle, parseWikiPath } from "./titles.ts";

// ](</wiki/Trigger_(Structured_Streaming)>) or ](/wiki/Apache_Spark#Architecture)
const BRACKETED = /\]\(\s*<\/wiki\/([^>#]+)(?:#[^>]*)?>/g;
const BARE = /\]\(\s*\/wiki\/([^)\s#]+)/g;
const HATNOTE = /<(?:Main|SeeAlso)\b[^>]*\bto=\{(\[[^\]]*\])\}/g;
// Fenced code is text, not links.
const FENCE = /^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[ \t]*$/gm;

export function outgoingLinks(source: string, self?: string): string[] {
  const text = source.replace(FENCE, "");
  const keys = new Set<string>();
  for (const pattern of [BRACKETED, BARE]) {
    for (const match of text.matchAll(pattern)) {
      keys.add(parseWikiPath(match[1]!).key);
    }
  }
  for (const match of text.matchAll(HATNOTE)) {
    try {
      for (const title of JSON.parse(match[1]!) as unknown[]) {
        if (typeof title === "string") keys.add(parseTitle(title).key);
      }
    } catch {
      // Not a JSON array of strings; the content check reports it.
    }
  }
  if (self) keys.delete(self);
  return [...keys].filter((key) => !key.startsWith("Special:")).sort();
}

/** Words in an MDX body, ignoring components, link targets and code. */
export function wordCount(source: string): number {
  return source
    .replace(FENCE, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\]\([^)]*\)/g, "]")
    .split(/\s+/)
    .filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
}
