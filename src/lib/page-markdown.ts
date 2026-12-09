// The wiki as Markdown, for language models and anything else that reads it
// as text: each page at /wiki/<Page>.md, an index of the wiki at /llms.txt
// (https://llmstxt.org) and every page in one file at /llms-full.txt. The
// routes import this when they run, on the server, and the build prerenders
// them, so none of it reaches the browser.
import { allMarkdownPages } from "content-collections";

import { allPages, categoryMembers, getPage, type Page } from "./pages";
import { LICENSE, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "./site";
import { HOME_KEY, displayTitle, parseTitle, shortTitle, wikiHref } from "./titles";

const bodies = new Map(allMarkdownPages.map((page) => [page.key, page.markdown]));

const pageUrl = (key: string) => `${SITE_URL}${wikiHref(key)}`;
/** A link destination, in angle brackets when it has parentheses. */
const destination = (url: string) => (/[()\s]/.test(url) ? `<${url}>` : url);
const linkText = (text: string) => text.replace(/[[\]\\]/g, (char) => `\\${char}`);
const item = (title: string, url: string, note?: string) =>
  `- [${linkText(title)}](${destination(url)})${note ? `: ${note}` : ""}`;

const byTitle = (a: Page, b: Page) => a.title.localeCompare(b.title, "en", { sensitivity: "base" });
const published = () => allPages.filter((page) => !page.redirect);

/** Every category there is: those with a page, and those with pages or subcategories in them. */
function categoryKeys(): string[] {
  const keys = new Set(published().filter((page) => page.ns === "category").map((page) => page.key));
  for (const page of published()) for (const name of page.categories) keys.add(parseTitle(`Category:${name}`).key);
  return [...keys].filter((key) => markdownFor(key) !== undefined).sort();
}

/** A page as Markdown; a category with its pages and subcategories. Undefined if there is no such page. */
export function markdownFor(key: string): string | undefined {
  const page = getPage(key);
  if (page?.redirect) return undefined;
  const body = bodies.get(key)?.trimEnd();
  if (!key.startsWith("Category:")) return body ? `${body}\n` : undefined;
  const { pages, subcategories } = categoryMembers(key);
  if (!body && pages.length === 0 && subcategories.length === 0) return undefined;
  const parts = [body ?? `# ${shortTitle(key)}\n\nSource: <${pageUrl(key)}>`];
  if (subcategories.length) {
    parts.push(`## Subcategories\n\n${subcategories.map((sub) => item(shortTitle(sub.key), pageUrl(sub.key))).join("\n")}`);
  }
  if (pages.length) {
    const list = pages.map((member) => item(member.title, pageUrl(member.key), member.description)).join("\n");
    parts.push(`## Pages in category “${shortTitle(key)}”\n\n${list}`);
  }
  return `${parts.join("\n\n")}\n`;
}

/** The pages of the wiki itself: the Main Page and the Open_Lakehouse_Wiki: pages. */
function wikiPages(): Page[] {
  const home = getPage(HOME_KEY);
  return [...(home ? [home] : []), ...published().filter((page) => page.ns === "project").sort(byTitle)];
}

const articles = () => published().filter((page) => page.ns === "main" && page.key !== HOME_KEY).sort(byTitle);

/** /llms.txt: what the wiki is, and every page, linked to its Markdown. */
export function llmsTxt(): string {
  const md = (key: string) => `${pageUrl(key)}.md`;
  const categories = categoryKeys().map((key) => {
    const description = getPage(key)?.description;
    const count = categoryMembers(key).pages.length;
    return item(shortTitle(key), md(key), description || `${count} ${count === 1 ? "page" : "pages"}`);
  });
  return `${[
    `# ${SITE_NAME}`,
    `> ${SITE_DESCRIPTION}`,
    [
      `The wiki is at ${SITE_URL}/wiki/Main_Page. Every page links its facts to primary sources and says when it was last checked against them.`,
      `Each page is also served as Markdown, at its URL plus \`.md\`, as in the lists below; ${SITE_URL}/llms-full.txt has every page in one file.`,
      `Text is available under ${LICENSE.fullName} (${LICENSE.url}).`,
    ].join(" "),
    `## Articles\n\n${articles().map((page) => item(page.title, md(page.key), page.description)).join("\n")}`,
    `## Categories\n\n${categories.join("\n")}`,
    `## About the wiki\n\n${wikiPages().map((page) => item(displayTitle(page.key), md(page.key), page.description)).join("\n")}`,
    `## Optional\n\n${item("Every page in one file", `${SITE_URL}/llms-full.txt`, "all of the above as Markdown")}`,
  ].join("\n\n")}\n`;
}

/** /llms-full.txt: every page as Markdown, the wiki's own pages first, then articles and categories. */
export function llmsFullTxt(): string {
  const keys = [...wikiPages().map((page) => page.key), ...articles().map((page) => page.key), ...categoryKeys()];
  const documents = keys.map((key) => markdownFor(key)?.trimEnd()).filter((text): text is string => Boolean(text));
  return `${[`# ${SITE_NAME}\n\n> ${SITE_DESCRIPTION}\n\nEvery page of ${SITE_URL}, as Markdown.`, ...documents].join("\n\n---\n\n")}\n`;
}
