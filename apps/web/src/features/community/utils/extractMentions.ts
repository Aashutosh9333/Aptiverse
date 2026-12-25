export function extractMentions(text: string): string[] {
  return Array.from(new Set(Array.from(text.matchAll(/@([A-Za-z][A-Za-z0-9_]*)/g)).map((m) => m[1])));
}
