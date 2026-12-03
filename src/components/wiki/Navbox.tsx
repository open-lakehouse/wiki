import { Link } from "@tanstack/react-router";
import { Fragment } from "react";

import { NAVBOX, NAVBOX_TITLE, type NavLink } from "../../lib/navbox";
import { parseTitle, shortTitle } from "../../lib/titles";

const target = (link: NavLink) => (typeof link === "string" ? link : link[0]);
const text = (link: NavLink) => (typeof link === "string" ? shortTitle(parseTitle(link).key) : link[1]);

/** The open lakehouse navigation box at the bottom of articles, as Template:Navbox open lakehouse drew it. */
export function Navbox({ current }: { current: string }) {
  return (
    <nav aria-label={NAVBOX_TITLE} className="navbox-container">
      <table className="navbox">
        <tbody>
          <tr>
            <th colSpan={2} className="navbox-title">
              <Link to="/wiki/$" params={{ _splat: "Open_lakehouse" }}>
                {NAVBOX_TITLE}
              </Link>
            </th>
          </tr>
          {NAVBOX.map(({ group, links }) => (
            <tr key={group}>
              <th scope="row" className="navbox-group">
                {group}
              </th>
              <td className="navbox-list">
                {links.map((link, i) => {
                  const key = parseTitle(target(link)).key;
                  return (
                    <Fragment key={key + i}>
                      {i > 0 && <span aria-hidden="true"> · </span>}
                      {key === current ? (
                        <strong className="mw-selflink">{text(link)}</strong>
                      ) : (
                        <Link to="/wiki/$" params={{ _splat: key }}>
                          {text(link)}
                        </Link>
                      )}
                    </Fragment>
                  );
                })}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </nav>
  );
}
