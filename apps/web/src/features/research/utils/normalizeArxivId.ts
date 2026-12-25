export function normalizeArxivId(input: string): string {
  return input.trim()
    .replace(/^https?:\/\/arxiv\.org\/(abs|pdf)\//i, "")
    .replace(/^arxiv:\s*/i, "")
    .replace(/\.pdf$/i, "")
    .replace(/v\d+$/i, "")
    .trim();
}
export function isValidArxivId(input: string): boolean {
  return /^\d{4}\.\d{4,5}$/.test(normalizeArxivId(input)) || /^[a-z-]+(\.[A-Z]{2})?\/\d{7}$/.test(normalizeArxivId(input));
}
