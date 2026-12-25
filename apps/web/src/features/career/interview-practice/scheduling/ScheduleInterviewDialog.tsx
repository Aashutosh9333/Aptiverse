"use client";
import { useState } from "react";
import { useInterviewStore } from "../store/interview-ui.store";
import { scheduleSchema } from "../validation/interview.schema";
import { btnGhost, btnPrimary, Dialog, input, label } from "../components/interview-ui";

export function ScheduleInterviewDialog() {
  const { scheduleOpen, setFlag, addScheduled, showToast, mode: appMode } = useInterviewStore();
  const [title, setTitle] = useState("JavaScript Technical Interview");
  const [date, setDate] = useState("2026-12-30");
  const [time, setTime] = useState("10:00 AM");
  const [durationMin, setDurationMin] = useState(45);
  const [mode, setMode] = useState("Self-practice");
  const [error, setError] = useState("");
  if (!scheduleOpen) return null;
  if (appMode === "live") return (
    <Dialog title="Schedule practice" onClose={() => setFlag("scheduleOpen", false)}>
      <p className="text-sm text-muted">
        Scheduling is not available yet — there is no scheduling endpoint, so nothing
        would be saved. Start a session now, or pause one and resume it from
        Continue Your Preparation.
      </p>
      <div className="mt-5 flex justify-end">
        <button className={btnPrimary} onClick={() => setFlag("scheduleOpen", false)}>Understood</button>
      </div>
    </Dialog>
  );
  const save = () => {
    const parsed = scheduleSchema.safeParse({ title, date, time, durationMin, mode });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check the schedule."); return; }
    addScheduled({ id: `SCH-${Date.now()}`, title, date, time, durationMin, mode });
    setFlag("scheduleOpen", false);
    showToast(`Scheduled "${title}" on ${date} (demo).`);
  };
  return (
    <Dialog title="Schedule practice" onClose={() => setFlag("scheduleOpen", false)}>
      <div className="space-y-4">
        <div><label className={label} htmlFor="sch-title">Interview</label><input id="sch-title" className={input} value={title} onChange={(e) => setTitle(e.target.value)} /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className={label} htmlFor="sch-date">Date</label><input id="sch-date" type="date" className={input} value={date} onChange={(e) => setDate(e.target.value)} /></div>
          <div><label className={label} htmlFor="sch-time">Time</label><input id="sch-time" className={input} value={time} onChange={(e) => setTime(e.target.value)} /></div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className={label} htmlFor="sch-dur">Duration (min)</label><input id="sch-dur" type="number" min={15} max={120} className={input} value={durationMin} onChange={(e) => setDurationMin(Number(e.target.value))} /></div>
          <div><label className={label} htmlFor="sch-mode">Mode</label>
            <select id="sch-mode" className={input} value={mode} onChange={(e) => setMode(e.target.value)}>
              <option>Self-practice</option><option>AI-assisted</option><option>Peer practice</option>
            </select></div>
        </div>
        {error ? <p className="rounded-[10px] bg-error-soft px-3 py-2 text-sm text-error-strong">{error}</p> : null}
        <div className="flex justify-end gap-2">
          <button className={btnGhost} onClick={() => setFlag("scheduleOpen", false)}>Cancel</button>
          <button className={btnPrimary} onClick={save}>Schedule</button>
        </div>
      </div>
    </Dialog>
  );
}
