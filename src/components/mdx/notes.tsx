// Hatnotes, notes, warnings and the status line: the templates Main,
// See also, Note, Warning and Status, with the classes their wikitext used.
import { Fragment, type ReactNode } from "react";

import { displayTitle, parseTitle } from "../../lib/titles";
import { WikiLink } from "./WikiLink";

function Hatnote({ label, to }: { label: string; to: string[] }) {
  return (
    <div role="note" className="hatnote">
      {label}:{" "}
      {to.map((title, i) => (
        <Fragment key={title}>
          {i > 0 && ", "}
          <WikiLink href={`/wiki/${parseTitle(title).key}`}>{displayTitle(title)}</WikiLink>
        </Fragment>
      ))}
    </div>
  );
}

export const Main = ({ to = [] }: { to?: string[] }) => (
  <Hatnote label={to.length > 1 ? "Main articles" : "Main article"} to={to} />
);

export const SeeAlso = ({ to = [] }: { to?: string[] }) => <Hatnote label="See also" to={to} />;

export const Note = ({ children }: { children?: ReactNode }) => <div className="olw-note">{children}</div>;
export const Warning = ({ children }: { children?: ReactNode }) => <div className="olw-warning">{children}</div>;

export const STATUS_LABELS: Record<string, string> = {
  active: "Active",
  experimental: "Experimental",
  maintenance: "Maintenance mode",
  proposed: "Deprecation proposed, not yet in a release",
  deprecated: "Deprecated",
  removed: "Removed",
  archived: "Archived",
};

/** Whether the subject is still the recommended choice. */
export function Status({ state = "", since, children }: { state?: string; since?: string; children?: ReactNode }) {
  const key = state.toLowerCase();
  return (
    <div className={`olw-status olw-status-${key}`}>
      <b>
        Status: {STATUS_LABELS[key] ?? state}
        {since && ` since ${since}`}.
      </b>{" "}
      {children}
    </div>
  );
}
