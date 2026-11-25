// When each page last changed, from git history. Build-time only (Node).
//
// A page's date is its MDX file's newest commit. Until a page has one, as
// while the MDX is still generated from content/*.wiki, it falls back to the
// newest commit of the .wiki source. Commits listed in .git-blame-ignore-revs
// (such as a bulk conversion) don't count as changes.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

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
      ["-C", root, "log", "--format=@%H %cI", "--name-only", "--", "src/content", "content"],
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
    } else if (line && !skip && !dates.has(line)) {
      dates.set(line, date); // git log is newest first
    }
  }
  return dates;
}

const LEGACY_DIR: Record<string, string> = {
  wiki: "content/Main",
  category: "content/Category",
  project: "content/Open_Lakehouse_Wiki",
};

/** ISO date of the last change to src/content/<dir>/<name>.mdx, if any. */
export function lastModified(root: string, dir: string, name: string): string | undefined {
  cache ??= readDates(root);
  return cache.get(`src/content/${dir}/${name}.mdx`) ?? cache.get(`${LEGACY_DIR[dir]}/${name}.wiki`);
}
