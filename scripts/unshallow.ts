#!/usr/bin/env bun
/**
 * Fetches the rest of the git history when the checkout is shallow, as
 * Vercel's build clone is (about ten commits deep). Page dates, Recent
 * changes, the sitemap's lastmod and View history links come from each
 * page's history (src/lib/git-dates.ts); in a shallow clone, every page last
 * changed before the cutoff gets the cutoff's date. Run before the build by
 * vercel.ts. It only ever warns: if the history can't be fetched, the build
 * goes on with those dates.
 *
 *   bun scripts/unshallow.ts
 */
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

import { GITHUB_REPO } from "../src/lib/site.ts";

// No prompts, and a time limit, so a stalled network or a credential prompt
// can't hold up the build.
const git = (args: string[], timeout = 10_000) =>
  execFileSync("git", args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    timeout,
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
  }).trim();

const tryGit = (args: string[]) => {
  try {
    return git(args);
  } catch {
    return undefined;
  }
};

/** The first line of git's error, without any credentials in a URL. */
const reason = (error: unknown) =>
  ((error as { stderr?: string }).stderr?.trim() || String(error)).split("\n")[0]!.replace(/\/\/[^/@\s]+@/g, "//");

/** Shallow, as git 2.15 and later report it, or by the file that marks it. */
const isShallow = () =>
  tryGit(["rev-parse", "--is-shallow-repository"]) === "true" ||
  existsSync(tryGit(["rev-parse", "--git-path", "shallow"]) ?? "/nonexistent");

if (tryGit(["rev-parse", "--git-dir"]) === undefined) process.exit(0); // Not a git checkout: no dates to fix.
if (!isShallow()) process.exit(0);

const count = () => tryGit(["rev-list", "--count", "HEAD"]) ?? "?";
const before = count();
// The checkout's own remote first (a fork has its own history), then the
// public repository, which needs no credentials. Every branch, so that a
// preview of a branch loses its cutoff too, not only main.
const sources = [...new Set([tryGit(["remote", "get-url", "origin"]), `${GITHUB_REPO}.git`])].filter(
  (source): source is string => Boolean(source),
);
const errors: string[] = [];
for (const source of sources) {
  try {
    git(["fetch", "--quiet", "--unshallow", source, "+refs/heads/*:refs/unshallow/*"], 90_000);
    break;
  } catch (error) {
    errors.push(reason(error));
    if (!isShallow()) break;
  }
}
if (isShallow()) {
  console.warn(`unshallow: the git history is still shallow, so page dates may be wrong: ${errors.join("; ") || "fetched too little"}`);
} else {
  console.log(`unshallow: fetched the full git history (${before} commits before, ${count()} now)`);
}
