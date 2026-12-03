// Citation markers and the references list, with the markup of MediaWiki's
// Cite extension. plugins/remark-refs.ts numbers them at build time: each
// <Ref> arrives as a marker (n, use, label) and each source as a <RefItem>
// inside <References>.
import type { ReactNode } from "react";

/** A citation marker: [1]. */
export function Ref({ n, use, label }: { n?: string; use?: string; label?: string }) {
  return (
    <sup className="reference" id={`cite_ref-${n}-${use}`}>
      <a href={`#cite_note-${n}`} title={label}>
        [{n}]
      </a>
    </sup>
  );
}

export function References({ children }: { children?: ReactNode }) {
  return (
    <div className="reflist">
      <ol className="references">{children}</ol>
    </div>
  );
}

const LETTERS = "abcdefghijklmnopqrstuvwxyz";

interface RefItemProps {
  n?: string;
  uses?: string;
  author?: string;
  url?: string;
  title?: string;
  publisher?: string;
  date?: string;
  accessDate?: string;
  children?: ReactNode;
}

/** One source, formatted as Template:Cite web printed it. */
export function RefItem({ n, uses, author, url, title, publisher, date, accessDate, children }: RefItemProps) {
  const count = Math.max(1, Number(uses ?? 1));
  return (
    <li id={`cite_note-${n}`}>
      <span className="mw-cite-backlink">
        {count === 1 ? (
          <a href={`#cite_ref-${n}-0`} aria-label="Back to the citation">
            ^
          </a>
        ) : (
          <>
            ^{" "}
            {Array.from({ length: count }, (_, i) => (
              <a key={i} href={`#cite_ref-${n}-${i}`} aria-label={`Back to citation ${LETTERS[i] ?? i + 1}`}>
                <sup>
                  <i>{LETTERS[i] ?? i + 1}</i>
                </sup>{" "}
              </a>
            ))}
          </>
        )}
      </span>{" "}
      <span className="reference-text">
        {url && title ? (
          <>
            {author && `${author}. `}
            <a href={url} rel="nofollow noopener" className="external">
              {title}
            </a>
            {publisher && (
              <>
                . <i>{publisher}</i>
              </>
            )}
            {date && `, ${date}`}.{accessDate && ` Retrieved ${accessDate}.`}
          </>
        ) : (
          children
        )}
      </span>
    </li>
  );
}
