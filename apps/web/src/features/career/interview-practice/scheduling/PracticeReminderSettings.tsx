"use client";
import { useState } from "react";
import { card, input, label } from "../components/interview-ui";
import { useInterviewStore } from "../store/interview-ui.store";

export function PracticeReminderSettings() {
  const [enabled, setEnabled] = useState(true);
  const [lead, setLead] = useState("1 hour before");
  const [weekly, setWeekly] = useState(true);
  const mode = useInterviewStore((s) => s.mode);
  return (
    <section className={`${card} space-y-4`}>
      <h4 className="font-display font-bold text-ink">Practice reminders</h4>
      <label className="flex items-center justify-between text-sm text-ink">Remind me before scheduled practice
        <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} className="h-4 w-4 accent-[var(--primary-filled)]" /></label>
      <div><label className={label} htmlFor="reminder-lead">Reminder timing</label>
        <select id="reminder-lead" className={input} value={lead} onChange={(e) => setLead(e.target.value)} disabled={!enabled}>
          <option>15 minutes before</option><option>1 hour before</option><option>1 day before</option>
        </select></div>
      <label className="flex items-center justify-between text-sm text-ink">Weekly preparation summary
        <input type="checkbox" checked={weekly} onChange={(e) => setWeekly(e.target.checked)} className="h-4 w-4 accent-[var(--primary-filled)]" /></label>
      <p className="text-xs text-muted">{mode === "live" ? "Reminder notifications are not available yet — these preferences are local only and nothing is sent." : "Demo settings — no notifications are sent."}</p>
    </section>
  );
}
