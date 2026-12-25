"use client";
import { useState } from "react";
import { useInterviewStore } from "../store/interview-ui.store";
import { Badge, btnGhost, Drawer } from "../components/interview-ui";
import { RescheduleInterviewDialog } from "./RescheduleInterviewDialog";
import { PracticeReminderSettings } from "./PracticeReminderSettings";

export function InterviewCalendar() {
  const { calendarOpen, setFlag, scheduled, mode } = useInterviewStore();
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  if (!calendarOpen) return null;
  const days = Array.from({ length: 31 }, (_, i) => i + 1);
  const byDay = (d: number) => scheduled.filter((s) => s.date === `2026-12-${String(d).padStart(2, "0")}`);
  return (
    <Drawer title="Interview calendar — December 2026" onClose={() => setFlag("calendarOpen", false)} wide>
      <div className="grid grid-cols-7 gap-1.5 text-center text-xs">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d} className="py-1 font-semibold text-muted">{d}</span>)}
        <span /><span />
        {days.map((d) => {
          const items = byDay(d);
          return (
            <div key={d} className={`min-h-14 rounded-[10px] border p-1.5 text-left ${d === 24 ? "border-primary bg-pill/50" : "border-border"}`}>
              <span className="font-semibold text-ink">{d}</span>
              {items.map((s) => <span key={s.id} className="mt-1 block rounded bg-primary-filled px-1 py-0.5 text-[10px] font-medium text-white">{s.time}</span>)}
            </div>
          );
        })}
      </div>
      <h4 className="mb-2 mt-6 font-display font-bold text-ink">Scheduled sessions</h4>
      {mode === "live" && scheduled.length === 0 ? (
        <p className="text-sm text-muted">Scheduling is not available yet, so there are no scheduled sessions. Paused sessions appear under Continue Your Preparation.</p>
      ) : null}
      <ul className="space-y-2">
        {scheduled.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3">
            <span><span className="block text-sm font-medium text-ink">{s.title}</span>
              <span className="block text-xs text-muted">{s.date} · {s.time} · {s.durationMin}m</span></span>
            <span className="flex items-center gap-2"><Badge>{s.mode}</Badge>
              <button className={btnGhost} onClick={() => setRescheduleId(s.id)}>Reschedule</button></span>
          </li>
        ))}
      </ul>
      <div className="mt-6"><PracticeReminderSettings /></div>
      <RescheduleInterviewDialog sessionId={rescheduleId} onClose={() => setRescheduleId(null)} />
    </Drawer>
  );
}
