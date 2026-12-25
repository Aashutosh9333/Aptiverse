"use client";
import { Bell, BellRing } from "lucide-react";
export function FollowButton({ following, onToggle, withLabel = true }: { following: boolean; onToggle: () => void; withLabel?: boolean }) {
  return (
    <button onClick={onToggle} aria-pressed={following}
      className={`inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-sm font-medium transition ${following ? "bg-pill text-primary-strong" : "border border-border bg-surface text-ink hover:bg-surface-subtle"}`}>
      {following ? <BellRing size={16} aria-hidden /> : <Bell size={16} aria-hidden />}
      {withLabel ? (following ? "Following" : "Follow") : null}
    </button>
  );
}
