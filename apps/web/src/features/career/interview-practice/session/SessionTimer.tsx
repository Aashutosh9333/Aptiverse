"use client";
import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { useInterviewStore } from "../store/interview-ui.store";
import { useSessionTimer } from "../hooks/useInterview";
import { formatClock } from "../utils/interview.utils";

export function SessionTimer() {
  const session = useInterviewStore((s) => s.session);
  const [now, setNow] = useState(() => Date.now());
  // Demo sessions tick locally; live sessions display the server deadline
  // (display only — the server enforces the actual cutoff).
  useSessionTimer(Boolean(session && !session.paused && !session.live));
  useEffect(() => {
    if (!session?.live || session.paused) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [session?.live, session?.paused]);
  if (!session) return null;
  const total = session.config.durationMin * 60;
  let remaining: number;
  if (session.live) {
    if (session.paused) remaining = session.remainingSeconds ?? total;
    else if (session.deadlineAt) {
      remaining = Math.max(0, Math.round((new Date(session.deadlineAt).getTime() - now) / 1000));
    } else remaining = session.remainingSeconds ?? total;
  } else {
    remaining = Math.max(0, total - session.elapsedSec);
  }
  const elapsed = Math.max(0, total - remaining);
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-sm font-semibold ${remaining < 300 ? "bg-warning-soft text-warning-strong" : "bg-surface-subtle text-ink"}`}
      title={session.live ? "Time remaining from the server deadline" : undefined}>
      <Clock size={14} />{formatClock(elapsed)} / {formatClock(total)}
      {session.live ? <span className="font-sans text-[11px] font-medium">· {formatClock(remaining)} left</span> : null}
    </span>
  );
}
