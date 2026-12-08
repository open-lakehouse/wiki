// The infobox (frontmatter `infobox`), floated beside the lead as
// Template:Infobox software, concept and person drew it: the name in a title
// bar, then a label and value per row. Values were rendered from inline
// Markdown at build time (content-collections.ts).
import type { Infobox as InfoboxData } from "../../lib/infobox";

/** Rows shown across the box without a label. */
const SPANNING: Record<string, string> = {
  logo: "infobox-image",
  image: "infobox-image",
  caption: "infobox-caption",
};

/** As Template:Infobox software: the release date in small type under the latest release. */
function rows(infobox: InfoboxData): InfoboxData["rows"] {
  const release = infobox.rows.find((row) => row.key === "latest_release");
  const date = infobox.rows.find((row) => row.key === "latest_release_date");
  if (!release || !date) return infobox.rows;
  return infobox.rows
    .filter((row) => row !== date)
    .map((row) => (row === release ? { ...row, html: `${row.html}<br /><small>(${date.html})</small>` } : row));
}

export function Infobox({ infobox }: { infobox: InfoboxData }) {
  return (
    <table className="infobox">
      <tbody>
        <tr>
          <th colSpan={2} className="infobox-title">
            {infobox.name}
          </th>
        </tr>
        {rows(infobox).map((row) =>
          SPANNING[row.key] ? (
            <tr key={row.key}>
              <td colSpan={2} className={SPANNING[row.key]} dangerouslySetInnerHTML={{ __html: row.html }} />
            </tr>
          ) : (
            <tr key={row.key}>
              <th scope="row" className="infobox-label">
                {row.label}
              </th>
              <td className="infobox-data" dangerouslySetInnerHTML={{ __html: row.html }} />
            </tr>
          ),
        )}
      </tbody>
    </table>
  );
}
