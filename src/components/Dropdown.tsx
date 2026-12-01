// A menu under its button, like Vector 2022's dropdowns (the main menu, Tools,
// the contents beside the title, Appearance in the header). It closes on a
// click elsewhere, on Escape, and when the page or its #section changes.
import { useRouterState } from "@tanstack/react-router";
import clsx from "clsx";
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";

export function Dropdown({
  label,
  button,
  buttonClassName,
  align = "start",
  className,
  children,
}: {
  /** What the button does, for screen readers and as its tooltip. */
  label: string;
  button: ReactNode;
  buttonClassName?: string;
  align?: "start" | "end";
  className?: string;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const href = useRouterState({ select: (state) => state.location.href });
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => close(), [href, close]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className={clsx("vector-dropdown", className)}>
      <button
        type="button"
        className={buttonClassName}
        aria-label={label}
        title={label}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((o) => !o)}
      >
        {button}
      </button>
      {open && (
        <div id={panelId} className={clsx("vector-dropdown-content", align === "end" && "is-end")}>
          {children(close)}
        </div>
      )}
    </div>
  );
}

/** A labelled group of links in a menu: "Topics", "General", "Print/export". */
export function MenuSection({
  label,
  className,
  children,
}: {
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <div className={clsx("vector-menu", className)} role="group" aria-labelledby={label ? id : undefined}>
      {label && (
        <div id={id} className="vector-menu-heading">
          {label}
        </div>
      )}
      <ul className="vector-menu-list">{children}</ul>
    </div>
  );
}
