// Citation markers and the references list. plugins/remark-refs.ts numbers
// them at build time: each <Ref> arrives as a marker (n, use, label) and each
// source as a <RefItem> inside <References>.
import type { ReactNode } from "react";

/** A citation marker: [1]. */
export function Ref({ n, use, label }: { n?: string; use?: string; label?: string }) {
  return (
    <sup className="ref" id={`cite_ref-${n}-${use}`}>
      <a href={`#cite_note-${n}`} title={label}>
        [{n}]
      </a>
    </sup>
  );
}

export function References({ children }: { children?: ReactNode }) {
  return <ol className="references">{children}</ol>;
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
      <span className="ref-backlinks">
        {count === 1 ? (
          <a href={`#cite_ref-${n}-0`} aria-label="Back to the citation">
            ^
          </a>
        ) : (
          <>
            ^{" "}
            {Array.from({ length: count }, (_, i) => (
              <a key={i} href={`#cite_ref-${n}-${i}`} aria-label={`Back to citation ${LETTERS[i] ?? i + 1}`}>
                <sup>{LETTERS[i] ?? i + 1}</sup>{" "}
              </a>
            ))}
          </>
        )}
      </span>
      {url && title ? (
        <>
          {author && `${author}. `}
          <a href={url} rel="nofollow noopener">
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
    </li>
  );
}
