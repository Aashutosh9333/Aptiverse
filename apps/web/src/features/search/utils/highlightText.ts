export interface HighlightPart { text: string; match: boolean }
/** Split text into matched/unmatched parts for keyword highlighting. */
export function highlightParts(text: string, query: string): HighlightPart[] {
  const q = query.trim();
  if (!q) return [{ text, match: false }];
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return text.split(new RegExp(`(${escaped})`, "ig"))
    .filter(Boolean)
    .map((p) => ({ text: p, match: p.toLowerCase() === q.toLowerCase() }));
}
