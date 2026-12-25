export function formatDiscussionTime(minutesAgo: number): string {
  if (minutesAgo < 1) return "just now";
  if (minutesAgo < 60) return `${Math.round(minutesAgo)} minutes ago`;
  const hours = minutesAgo / 60;
  if (hours < 24) return `${Math.round(hours)} hour${Math.round(hours) === 1 ? "" : "s"} ago`;
  const days = hours / 24;
  if (days < 7) return `${Math.round(days)} day${Math.round(days) === 1 ? "" : "s"} ago`;
  return `${Math.round(days / 7)} week${Math.round(days / 7) === 1 ? "" : "s"} ago`;
}
export function formatCount(n: number): string {
  return n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}K` : String(n);
}
