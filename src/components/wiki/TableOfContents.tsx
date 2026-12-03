// The contents, as in Vector 2022: in the left sidebar when pinned there (on
// wide screens), or in a menu beside the title. The section being read is
// bold, and a section's subsections fold away under its arrow.
import clsx from "clsx";
import { ChevronDown, List } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { setPreference } from "../../lib/appearance";
import type { Heading } from "../../lib/page-modules";
import { Dropdown } from "../Dropdown";

interface Section extends Heading {
  children: Heading[];
}

/** Second-level sections, each with the third-level ones under it. */
function sections(items: Heading[]): Section[] {
  const out: Section[] = [];
  for (const item of items) {
    const parent = out.at(-1);
    if (item.depth > 2 && parent) parent.children.push(item);
    else out.push({ ...item, children: [] });
  }
  return out;
}

/** The id of the last heading scrolled past the top quarter of the window; "" above the first. */
function useActiveHeading(items: Heading[]): string {
  const [active, setActive] = useState("");
  useEffect(() => {
    if (!items.length) return;
    const onScroll = () => {
      let id = "";
      for (const item of items) {
        const top = document.getElementById(item.id)?.getBoundingClientRect().top;
        if (top !== undefined && top < window.innerHeight / 4) id = item.id;
      }
      setActive(id);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [items]);
  return active;
}

export function TableOfContents({
  items,
  placement,
  onClose,
}: {
  items: Heading[];
  placement: "sidebar" | "dropdown";
  onClose?: () => void;
}) {
  const active = useActiveHeading(items);
  const tree = useMemo(() => sections(items), [items]);
  const [folded, setFolded] = useState<ReadonlySet<string>>(new Set());
  const activeSection = tree.find((s) => s.id === active || s.children.some((c) => c.id === active))?.id;

  const toggle = (id: string) =>
    setFolded((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <div className="vector-toc">
      <div className="vector-pinnable-header">
        <div className="vector-pinnable-header-label">Contents</div>
        {placement === "dropdown" && (
          <button
            type="button"
            className="vector-pin-button vector-pin-to-sidebar"
            onClick={() => {
              setPreference("toc", "pinned");
              onClose?.();
            }}
          >
            move to sidebar
          </button>
        )}
        <button
          type="button"
          className="vector-pin-button"
          onClick={() => (placement === "sidebar" ? setPreference("toc", "unpinned") : onClose?.())}
        >
          hide
        </button>
      </div>
      <ul className="vector-toc-contents">
        <li className={clsx("vector-toc-list-item", !active && "is-active")}>
          <a
            className="vector-toc-link"
            href="#"
            onClick={(event) => {
              event.preventDefault();
              window.scrollTo({ top: 0 });
              onClose?.();
            }}
          >
            Beginning
          </a>
        </li>
        {tree.map((section) => {
          const open = !folded.has(section.id);
          return (
            <li
              key={section.id}
              className={clsx("vector-toc-list-item vector-toc-level-1", section.id === activeSection && "is-active")}
            >
              {section.children.length > 0 && (
                <button
                  type="button"
                  className="vector-toc-toggle"
                  aria-expanded={open}
                  aria-label={`Toggle ${section.text} subsection`}
                  onClick={() => toggle(section.id)}
                >
                  <ChevronDown aria-hidden="true" className={clsx("h-3.5 w-3.5", !open && "-rotate-90")} />
                </button>
              )}
              <a className="vector-toc-link" href={`#${section.id}`} onClick={onClose}>
                {section.text}
              </a>
              {section.children.length > 0 && open && (
                <ul>
                  {section.children.map((child) => (
                    <li
                      key={child.id}
                      className={clsx("vector-toc-list-item vector-toc-level-2", child.id === active && "is-active")}
                    >
                      <a className="vector-toc-link" href={`#${child.id}`} onClick={onClose}>
                        {child.text}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** The contents button beside the title: on narrow screens, and when the contents aren't pinned. */
export function TocDropdown({ items }: { items: Heading[] }) {
  return (
    <Dropdown
      className="vector-toc-landmark"
      label="Toggle the table of contents"
      button={<List aria-hidden="true" className="h-5 w-5" />}
      buttonClassName="vector-icon-button"
    >
      {(close) => (
        <nav aria-label="Contents">
          <TableOfContents items={items} placement="dropdown" onClose={close} />
        </nav>
      )}
    </Dropdown>
  );
}
