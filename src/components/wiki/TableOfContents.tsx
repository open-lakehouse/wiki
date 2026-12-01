// "On this page", from the blog redesign: the page's sections, with the one
// being read highlighted. Second-level sections are indented under theirs.
import clsx from "clsx";
import { useEffect, useState } from "react";

import type { Heading } from "../../lib/page-modules";

/** Index of the last heading scrolled past the top quarter of the window. */
function useActiveHeading(items: Heading[]) {
  const [active, setActive] = useState(0);
  useEffect(() => {
    if (!items.length) return;
    const onScroll = () => {
      let index = 0;
      items.forEach((item, i) => {
        const top = document.getElementById(item.id)?.getBoundingClientRect().top;
        if (top !== undefined && top < window.innerHeight / 4) index = i;
      });
      setActive(index);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [items]);
  return active;
}

export function TableOfContents({ items }: { items: Heading[] }) {
  const active = useActiveHeading(items);
  return (
    <nav aria-label="On this page">
      <h2 className="mb-3.5 font-mono text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">
        On this page
      </h2>
      <ul className="flex flex-col gap-0.5">
        {items.map((item, i) => (
          <li key={item.id} className={item.depth > 2 ? "pl-3" : undefined}>
            <a
              href={`#${item.id}`}
              aria-current={i === active ? "location" : undefined}
              className={clsx(
                "block rounded-md border-l-2 px-2.5 py-1.5 leading-snug transition-colors",
                item.depth > 2 ? "text-[0.78rem]" : "text-[0.8125rem]",
                i === active
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-transparent text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {item.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
