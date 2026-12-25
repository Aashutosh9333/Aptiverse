/** Waiting-time label for a submission. Accepts a submitted-at date or an
 * already-formatted label (sample/live rows) and normalizes it. */
export function calculateWaitingTime(submittedAt: Date | string, now = new Date()): string {
  if (typeof submittedAt === "string") return submittedAt;
  const hours = Math.floor((now.getTime() - submittedAt.getTime()) / 3_600_000);
  if (hours < 1) return "now";
  if (hours < 24) return hours === 1 ? "1 hour" : `${hours} hours`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "1 day" : `${days} days`;
}

/** Parse a waiting label ("2 days", "18 hours", "now") back to hours. */
export function waitingTimeHours(label: string): number {
  const match = label.match(/^(\d+)\s+(hour|day)/);
  if (!match) return 0;
  const value = Number(match[1]);
  return match[2] === "day" ? value * 24 : value;
}

/** A submission waiting 48h+ breaches the review target. */
export function isWaitingUrgent(label: string, urgentFlag?: boolean): boolean {
  return urgentFlag === true || waitingTimeHours(label) >= 48;
}
