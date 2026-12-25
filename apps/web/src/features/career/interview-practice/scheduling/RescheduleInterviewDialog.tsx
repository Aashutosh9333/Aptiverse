"use client";
import { useState } from "react";
import { useInterviewStore } from "../store/interview-ui.store";
import { btnGhost, btnPrimary, Dialog, input, label } from "../components/interview-ui";

export function RescheduleInterviewDialog({ sessionId, onClose }: { sessionId: string | null; onClose: () => void }) {
  const { scheduled, reschedule, showToast } = useInterviewStore();
  const target = scheduled.find((s) => s.id === sessionId);
  const [date, setDate] = useState("2026-12-31");
  const [time, setTime] = useState("11:00 AM");
  if (!target) return null;
  return (
    <Dialog title={`Reschedule — ${target.title}`} onClose={onClose}>
      <div className="space-y-4">
        <p className="text-sm text-muted">Currently {target.date} at {target.time}.</p>
        <div className="grid grid-cols-2 gap-3">
          <div><label className={label} htmlFor="re-date">New date</label><input id="re-date" type="date" className={input} value={date} onChange={(e) => setDate(e.target.value)} /></div>
          <div><label className={label} htmlFor="re-time">New time</label><input id="re-time" className={input} value={time} onChange={(e) => setTime(e.target.value)} /></div>
        </div>
        <div className="flex justify-end gap-2">
          <button className={btnGhost} onClick={onClose}>Cancel</button>
          <button className={btnPrimary} onClick={() => { reschedule(target.id, date, time); onClose(); showToast("Session rescheduled (demo)."); }}>Reschedule</button>
        </div>
      </div>
    </Dialog>
  );
}
