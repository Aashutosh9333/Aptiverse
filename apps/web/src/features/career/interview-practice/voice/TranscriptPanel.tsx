"use client";
export function TranscriptPanel({ transcript }: { transcript: string }) {
  return (
    <div className="rounded-xl bg-surface-subtle p-4">
      <h4 className="font-display text-sm font-bold text-ink">Live transcript (simulated)</h4>
      <p className="mt-2 min-h-16 text-sm leading-relaxed text-ink">{transcript || "Your spoken answer transcript will appear here…"}</p>
    </div>
  );
}
