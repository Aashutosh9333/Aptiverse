export function normalizeDOI(input: string): string {
  return input.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, "").replace(/^doi:\s*/i, "").trim();
}
export function isValidDOI(input: string): boolean {
  return /^10\.\d{4,9}\/\S+$/.test(normalizeDOI(input));
}
