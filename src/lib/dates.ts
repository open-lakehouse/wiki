const parse = (iso: string) => new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso);

/** "2026-11-22" or an ISO timestamp → "22 November 2026", as MediaWiki printed dates. */
export function formatDate(iso: string): string {
  const date = parse(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

/** "2026-12-07" → "7 Dec 2026". */
export function formatShortDate(iso: string): string {
  const date = parse(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

/** An ISO timestamp → "21:30" (UTC); undefined for a bare date. */
export function formatTime(iso: string): string | undefined {
  if (iso.length === 10) return undefined;
  const date = parse(iso);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "UTC" });
}
