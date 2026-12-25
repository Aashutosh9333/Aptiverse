export function formatMessageTimestamp(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const today = new Date();
  if (d.toDateString() === today.toDateString())
    return d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
}
export function formatClock(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}
export function formatDateSeparator(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  if (d.toDateString() === today.toDateString())
    return `Today, ${d.toLocaleDateString("en-IN", { month: "long", day: "numeric", year: "numeric" })}`;
  return d.toLocaleDateString("en-IN", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
}
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
export function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("") || "?";
}
export function lastSeenLabel(iso: string | null): string {
  if (!iso) return "Offline";
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 60_000) return "Active just now";
  if (diff < 3_600_000) return `Active ${Math.floor(diff / 60_000)}m ago`;
  if (diff < 86_400_000) return `Active ${Math.floor(diff / 3_600_000)}h ago`;
  return `Last seen ${formatMessageTimestamp(iso)}`;
}
