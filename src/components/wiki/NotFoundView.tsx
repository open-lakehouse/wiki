import { Link } from "@tanstack/react-router";
import { GitHubIcon } from "../icons/GitHubIcon";
import { Search } from "lucide-react";

import { GITHUB_BRANCH, GITHUB_REPO } from "../../lib/site";
import { contentFile, displayTitle, parseTitle } from "../../lib/titles";
import { useSearch } from "../search/SearchDialog";
import { ListHeader, ListShell } from "./ListPage";

/** A page that doesn't exist yet, or an unknown URL. */
export function NotFoundView({ pageKey }: { pageKey?: string }) {
  const { open } = useSearch();
  // e.g. "wiki/Apache_Kafka.mdx": GitHub's new-file form, in that folder.
  const file = pageKey && parseTitle(pageKey).ns !== "special" ? contentFile(pageKey) : undefined;
  const [dir, name] = file ? file.split("/") : [];
  const createUrl =
    dir && name
      ? `${GITHUB_REPO}/new/${GITHUB_BRANCH}/src/content/${dir}?filename=${encodeURIComponent(name)}`
      : undefined;
  return (
    <ListShell>
      <ListHeader
        eyebrow="Not found"
        title={pageKey ? displayTitle(pageKey) : "Page not found"}
        description={
          pageKey
            ? "The wiki doesn't have a page with this title yet."
            : "There's no page at this address. It may have moved or been renamed."
        }
      >
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={open}
            className="inline-flex h-10 items-center gap-2 rounded-md border border-input bg-background px-4 text-sm font-medium hover:bg-muted"
          >
            <Search className="h-4 w-4" /> Search the wiki
          </button>
          {createUrl && (
            <a
              href={createUrl}
              className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              <GitHubIcon className="h-4 w-4" /> Write this page on GitHub
            </a>
          )}
          <Link
            to="/wiki/$"
            params={{ _splat: "Main_Page" }}
            className="inline-flex h-10 items-center rounded-md px-4 text-sm font-medium text-primary hover:underline"
          >
            Main page
          </Link>
        </div>
      </ListHeader>
    </ListShell>
  );
}
