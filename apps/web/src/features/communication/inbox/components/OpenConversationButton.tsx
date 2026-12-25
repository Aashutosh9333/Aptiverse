"use client";
import { useState } from "react";
import { MessageSquare } from "lucide-react";
import { useRouter } from "next/navigation";
import { messagingApi } from "../services/messaging.api";

// Cross-page entry point (P16/P19/P22/P25/review): opens/creates the
// context conversation server-side (authorization re-checked there) and
// deep-links into P26. Errors surface inline; nothing is fabricated.
export function OpenConversationButton({
  kind, id, label, className,
}: {
  kind: "application" | "review" | "project";
  id: string;
  label: string;
  className?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const open = async () => {
    setBusy(true);
    setError(null);
    try {
      const result = await messagingApi.openContextConversation(kind, id);
      router.push(`/inbox?conversation=${encodeURIComponent(result.item.id)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Messaging is unavailable for this record.");
      setBusy(false);
    }
  };
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        disabled={busy}
        onClick={() => void open()}
        className={className ?? "inline-flex items-center gap-1.5 rounded-[10px] border border-border bg-surface px-3.5 py-2 text-sm font-medium text-ink hover:bg-surface-subtle disabled:opacity-50"}
      >
        <MessageSquare size={15} /> {busy ? "Opening…" : label}
      </button>
      {error && <span role="alert" className="text-xs font-medium text-error-strong">{error}</span>}
    </span>
  );
}
