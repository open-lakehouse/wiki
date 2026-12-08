// When each page last changed, from git history. Build-time only (Node).
//
// A page's date is the newest commit that changed its MDX file. The pages
// converted from MediaWiki have none until someone edits them, since the
// conversion is listed in .git-blame-ignore-revs (commits there don't count
// as changes), so they keep the date of their last wikitext edit, from the
// history of the .wiki files they were converted from. Deleting a file
// doesn't count as a change either.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

/** Where each folder of src/content/ was written in wikitext before the switch to MDX. */
const WIKITEXT_DIR: Record<string, string> = {
  wiki: "content/Main",
  category: "content/Category",
  project: "content/Open_Lakehouse_Wiki",
};

let cache: Map<string, string> | undefined;

function readDates(root: string): Map<string, string> {
  const dates = new Map<string, string>();
  const ignorePath = path.join(root, ".git-blame-ignore-revs");
  const ignored = new Set(
    existsSync(ignorePath)
      ? readFileSync(ignorePath, "utf8")
          .split("\n")
          .map((line) => line.replace(/#.*/, "").trim())
          .filter(Boolean)
      : [],
  );
  let log = "";
  try {
    log = execFileSync(
      "git",
      ["-C", root, "log", "--format=@%H %cI", "--name-status", "--no-renames", "--", "src/content", "content"],
      { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
    );
  } catch {
    return dates; // Not a git checkout (e.g. a tarball build): no dates.
  }
  let skip = false;
  let date = "";
  for (const line of log.split("\n")) {
    if (line.startsWith("@")) {
      const [hash = "", iso = ""] = line.slice(1).split(" ");
      skip = ignored.has(hash);
      date = iso;
      continue;
    }
    // "M\tsrc/content/wiki/Apache_Spark.mdx": the change, a tab, the path.
    const [status = "", file = ""] = line.split("\t");
    if (file && !skip && status !== "D" && !dates.has(file)) {
      dates.set(file, date); // git log is newest first
    }
  }
  return dates;
}

/** ISO date of the last change to the page in src/content/<dir>/<name>.mdx, if any. */
export function lastModified(root: string, dir: string, name: string): string | undefined {
  cache ??= readDates(root);
  return cache.get(`src/content/${dir}/${name}.mdx`) ?? cache.get(`${WIKITEXT_DIR[dir]}/${name}.wiki`);
}

/**
 * The file whose history is the page's, for "View history": its MDX file
 * once that has changed, and before that the .wiki file it was converted
 * from, where its edits are. GitHub shows the history of a deleted file.
 */
export function historyFile(root: string, dir: string, name: string): string {
  cache ??= readDates(root);
  const mdx = `src/content/${dir}/${name}.mdx`;
  const wikitext = `${WIKITEXT_DIR[dir]}/${name}.wiki`;
  return cache.has(mdx) || !cache.has(wikitext) ? mdx : wikitext;
}
