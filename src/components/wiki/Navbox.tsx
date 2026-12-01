import { Link } from "@tanstack/react-router";
import { Fragment } from "react";

import { NAVBOX, NAVBOX_TITLE, type NavLink } from "../../lib/navbox";
import { parseTitle, shortTitle } from "../../lib/titles";

const target = (link: NavLink) => (typeof link === "string" ? link : link[0]);
const text = (link: NavLink) => (typeof link === "string" ? shortTitle(parseTitle(link).key) : link[1]);

/** The open lakehouse navigation box, at the bottom of articles. */
export function Navbox({ current }: { current: string }) {
  return (
    <nav aria-label={NAVBOX_TITLE} className="mt-14 overflow-hidden rounded-2xl border border-border bg-card">
      <div className="bg-cta-glow border-b border-border px-5 py-3 text-center">
        <Link to="/wiki/$" params={{ _splat: "Open_lakehouse" }} className="font-semibold tracking-tight text-foreground hover:text-primary">
          {NAVBOX_TITLE}
        </Link>
      </div>
      <dl className="divide-y divide-border text-sm">
        {NAVBOX.map(({ group, links }) => (
          <div key={group} className="grid gap-1 px-5 py-2.5 sm:grid-cols-[11rem_1fr] sm:gap-4">
            <dt className="font-mono text-[0.6875rem] uppercase leading-6 tracking-[0.06em] text-muted-foreground">{group}</dt>
            <dd className="leading-6">
              {links.map((link, i) => {
                const key = parseTitle(target(link)).key;
                return (
                  <Fragment key={key + i}>
                    {i > 0 && <span aria-hidden="true" className="px-1.5 text-muted-foreground/60">·</span>}
                    {key === current ? (
                      <strong className="font-semibold text-foreground">{text(link)}</strong>
                    ) : (
                      <Link to="/wiki/$" params={{ _splat: key }} className="text-foreground/85 hover:text-primary hover:underline">
                        {text(link)}
                      </Link>
                    )}
                  </Fragment>
                );
              })}
            </dd>
          </div>
        ))}
      </dl>
    </nav>
  );
}
