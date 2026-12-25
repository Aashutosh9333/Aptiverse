"use client";

interface Props {
  available: boolean;
  /** "button" = header toggle; "pill" = workload status badge. */
  variant?: "button" | "pill";
  onToggle?: () => void;
}

export function ReviewerAvailability({ available, variant = "button", onToggle }: Props) {
  if (variant === "pill") {
    return (
      <span className="rounded-full bg-success-soft px-2.5 py-1 text-xs font-semibold text-success-strong">
        ● {available ? "Available" : "Unavailable"}
      </span>
    );
  }
  return (
    <button
      onClick={onToggle}
      aria-pressed={available}
      className="flex items-center gap-2 rounded-[10px] border border-border bg-surface px-4 py-2.5 text-sm font-semibold"
    >
      <span className={`h-2 w-2 rounded-full ${available ? "bg-success" : "bg-muted"}`} />
      {available ? "Available" : "Unavailable"}
    </button>
  );
}
