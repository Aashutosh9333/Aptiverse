import { EyeOff } from "lucide-react";
export function RemovedContentState({ label = "This content was removed by moderation." }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-dashed border-border bg-surface-subtle p-4 text-sm text-muted" role="note">
      <EyeOff size={16} aria-hidden />{label}
    </div>
  );
}
