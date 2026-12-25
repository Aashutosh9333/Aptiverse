"use client";
import { useState } from "react";
import { card } from "../components/interview-ui";

export function ParticipantPermissions() {
  const [perms, setPerms] = useState({ askFollowUps: true, seeAnswers: true, giveFeedback: true, record: false });
  const row = (key: keyof typeof perms, text: string) => (
    <label className="flex items-center justify-between gap-3 py-2 text-sm text-ink">
      {text}
      <input type="checkbox" checked={perms[key]} onChange={(e) => setPerms({ ...perms, [key]: e.target.checked })} className="h-4 w-4 accent-[var(--primary-filled)]" />
    </label>
  );
  return (
    <section className={card}>
      <h4 className="font-display font-bold text-ink">Participant permissions</h4>
      <div className="divide-y divide-border">
        {row("askFollowUps", "Interviewer can ask follow-up questions")}
        {row("seeAnswers", "Interviewer can see written answers live")}
        {row("giveFeedback", "Interviewer can submit rubric feedback")}
        {row("record", "Allow session recording (both must consent)")}
      </div>
    </section>
  );
}
