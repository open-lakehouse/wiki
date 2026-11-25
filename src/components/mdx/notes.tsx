// Hatnotes, notes, warnings and the status line: the templates Main,
// See also, Note, Warning and Status.
import clsx from "clsx";
import { AlertTriangle, Info } from "lucide-react";
import { Fragment, type ReactNode } from "react";

import { displayTitle, parseTitle } from "../../lib/titles";
import { WikiLink } from "./WikiLink";

function Hatnote({ label, to }: { label: string; to: string[] }) {
  return (
    <div className="not-prose my-4 border-l-2 border-border pl-3 text-[0.9375rem] italic text-muted-foreground">
      {label}:{" "}
      {to.map((title, i) => (
        <Fragment key={title}>
          {i > 0 && ", "}
          <WikiLink href={`/wiki/${parseTitle(title).key}`} className="font-medium not-italic text-primary hover:underline">
            {displayTitle(title)}
          </WikiLink>
        </Fragment>
      ))}
    </div>
  );
}

export const Main = ({ to = [] }: { to?: string[] }) => (
  <Hatnote label={to.length > 1 ? "Main articles" : "Main article"} to={to} />
);

export const SeeAlso = ({ to = [] }: { to?: string[] }) => <Hatnote label="See also" to={to} />;

function Callout({ tone, children }: { tone: "note" | "warning"; children?: ReactNode }) {
  const Icon = tone === "warning" ? AlertTriangle : Info;
  return (
    <div
      className={clsx(
        "not-prose my-6 flex gap-3 rounded-lg border px-4 py-3 text-[0.9375rem] leading-relaxed [&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_p+p]:mt-2",
        tone === "warning"
          ? "border-yellow-500/50 bg-yellow-100/60 text-foreground dark:bg-yellow-500/10"
          : "border-blue-500/30 bg-blue-100/70 text-foreground dark:bg-blue-500/10",
      )}
    >
      <Icon
        aria-hidden="true"
        className={clsx("mt-1 h-4 w-4 shrink-0", tone === "warning" ? "text-yellow-700 dark:text-yellow-500" : "text-accent")}
      />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export const Note = ({ children }: { children?: ReactNode }) => <Callout tone="note">{children}</Callout>;
export const Warning = ({ children }: { children?: ReactNode }) => <Callout tone="warning">{children}</Callout>;

export const STATUS_LABELS: Record<string, string> = {
  active: "Active",
  experimental: "Experimental",
  maintenance: "Maintenance mode",
  proposed: "Deprecation proposed, not yet in a release",
  deprecated: "Deprecated",
  removed: "Removed",
  archived: "Archived",
};

const STATUS_TONE: Record<string, string> = {
  active: "border-primary/40 bg-secondary",
  experimental: "border-blue-500/40 bg-blue-100/70 dark:bg-blue-500/10",
  maintenance: "border-yellow-500/50 bg-yellow-100/60 dark:bg-yellow-500/10",
  proposed: "border-yellow-500/50 bg-yellow-100/60 dark:bg-yellow-500/10",
  deprecated: "border-destructive/40 bg-destructive/10",
  removed: "border-destructive/50 bg-destructive/15",
  archived: "border-border bg-muted",
};

/** Whether the subject is still the recommended choice. */
export function Status({ state = "", since, children }: { state?: string; since?: string; children?: ReactNode }) {
  const key = state.toLowerCase();
  return (
    <div
      className={clsx(
        "not-prose my-6 rounded-lg border px-4 py-3 text-[0.9375rem] leading-relaxed text-foreground [&_a]:font-medium [&_a]:text-primary [&_a]:underline",
        STATUS_TONE[key] ?? "border-border bg-muted",
      )}
    >
      <strong>
        Status: {STATUS_LABELS[key] ?? state}
        {since && ` since ${since}`}.
      </strong>{" "}
      {children}
    </div>
  );
}
