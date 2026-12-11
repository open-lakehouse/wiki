// The bar at the top of an article that is a step in one of the Main Page's
// learning paths (src/lib/home.ts): the path, where this page is in it, and
// the pages before and after. One bar per path.
import { Link } from "@tanstack/react-router";

import type { PathStepData } from "../../lib/home-data";
import { HOME_KEY } from "../../lib/titles";

export function PathBar({ path }: { path: PathStepData }) {
  return (
    <nav className={`olw-pathbar olw-tone-${path.tone}`} aria-label={`Learning path: ${path.name}`}>
      <span className="olw-pathbar-where">
        Path:{" "}
        <Link to="/wiki/$" params={{ _splat: HOME_KEY }} hash="Start_a_path" className="olw-pathbar-name">
          {path.name}
        </Link>
        <span className="olw-pathbar-step">
          {" "}
          · step {path.step} of {path.count}
        </span>
      </span>
      <span className="olw-pathbar-links">
        {path.prev && (
          <Link to="/wiki/$" params={{ _splat: path.prev.key }} rel="prev">
            <span aria-hidden="true">← </span>
            <span className="olw-pathbar-dir">Previous: </span>
            {path.prev.label}
          </Link>
        )}
        {path.next && (
          <Link to="/wiki/$" params={{ _splat: path.next.key }} rel="next">
            <span className="olw-pathbar-dir">Next: </span>
            {path.next.label}
            <span aria-hidden="true"> →</span>
          </Link>
        )}
      </span>
    </nav>
  );
}
