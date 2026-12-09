// The states of <Status state="..."> (src/components/mdx/notes.tsx), as
// the page and its Markdown print them.
export const STATUS_LABELS: Record<string, string> = {
  active: "Active",
  experimental: "Experimental",
  maintenance: "Maintenance mode",
  proposed: "Deprecation proposed, not yet in a release",
  deprecated: "Deprecated",
  removed: "Removed",
  archived: "Archived",
};
