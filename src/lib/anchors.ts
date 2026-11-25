// Section anchors as MediaWiki made them ($wgFragmentMode html5), so links
// such as /wiki/Apache_Spark#Execution_model keep landing on their section:
// the heading's text with runs of whitespace as one underscore. A repeated
// heading gets _2, _3, and so on.

export function anchorId(text: string): string {
  return text.trim().replace(/\s+/g, "_");
}

/** Hands out anchors for one page, numbering repeats as MediaWiki does. */
export function anchorAllocator() {
  const seen = new Map<string, number>();
  return (text: string): string => {
    const base = anchorId(text);
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    return count === 1 ? base : `${base}_${count}`;
  };
}
