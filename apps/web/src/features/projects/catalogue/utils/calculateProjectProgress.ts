/** Milestone progress as a clamped 0–100 percentage. */
export function calculateProjectProgress(done: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((done / total) * 100)));
}
