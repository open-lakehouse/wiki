// The infobox (frontmatter `infobox`), rendered in the rail on wide screens
// and above the article on narrow ones. Values were rendered from inline
// Markdown at build time (content-collections.ts).
import clsx from "clsx";

import type { Infobox as InfoboxData } from "../../lib/infobox";

const KIND: Record<InfoboxData["type"], string> = {
  software: "Software",
  concept: "Concept",
  person: "Person",
};

export function Infobox({ infobox, className }: { infobox: InfoboxData; className?: string }) {
  return (
    <aside
      aria-label={`${infobox.name} at a glance`}
      className={clsx("overflow-hidden rounded-2xl border border-border bg-card", className)}
    >
      <div className="bg-cta-glow border-b border-border px-5 py-4">
        <p className="font-mono text-[0.6875rem] uppercase tracking-[0.08em] text-muted-foreground">{KIND[infobox.type]}</p>
        <p className="mt-1 text-lg font-semibold leading-snug tracking-tight text-foreground">{infobox.name}</p>
      </div>
      <dl className="divide-y divide-border">
        {infobox.rows.map((row) => (
          <div key={row.key} className="px-5 py-3">
            <dt className="font-mono text-[0.6875rem] uppercase tracking-[0.06em] text-muted-foreground">{row.label}</dt>
            <dd
              className="mt-1 text-sm leading-relaxed text-foreground [&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_a]:decoration-primary/35 [&_a]:underline-offset-2 [&_small]:text-muted-foreground"
              dangerouslySetInnerHTML={{ __html: row.html }}
            />
          </div>
        ))}
      </dl>
    </aside>
  );
}
