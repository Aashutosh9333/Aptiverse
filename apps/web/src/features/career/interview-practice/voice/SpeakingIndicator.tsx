"use client";
export function SpeakingIndicator({ speaking }: { speaking: boolean }) {
  return (
    <div className="flex items-end justify-center gap-1" aria-label={speaking ? "Speaking" : "Silent"}>
      {[14, 24, 34, 24, 14].map((h, i) => (
        <span key={i} className={`w-1.5 rounded-full bg-primary-filled ${speaking ? "animate-pulse" : "opacity-30"}`} style={{ height: speaking ? h : 8 }} />
      ))}
    </div>
  );
}
