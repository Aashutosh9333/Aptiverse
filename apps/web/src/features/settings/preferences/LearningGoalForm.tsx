"use client";
import { useState } from "react";
import { Btn, Field, Input } from "../components/SettingsCard";
import { useUserPreferences } from "../hooks/useUserPreferences";
import { useSettingsStore } from "../store/settings-ui.store";
import { learningGoalSchema } from "../validation/preferences.schema";
export function LearningGoalForm() {
  const { learning, patch } = useUserPreferences();
  const setToast = useSettingsStore((s) => s.setToast);
  const [daily, setDaily] = useState(String(learning.dailyGoalMinutes));
  const [weekly, setWeekly] = useState(String(learning.weeklyGoalHours));
  const [error, setError] = useState("");
  const save = () => {
    const parsed = learningGoalSchema.safeParse({ dailyGoalMinutes: Number(daily), weeklyGoalHours: Number(weekly) });
    if (!parsed.success) { setError(parsed.error.issues[0].message); return; }
    setError(""); patch("learning", parsed.data); setToast("Learning goals saved.");
  };
  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Daily goal (minutes)"><Input type="number" value={daily} onChange={(e) => setDaily(e.target.value)} /></Field>
        <Field label="Weekly goal (hours)"><Input type="number" value={weekly} onChange={(e) => setWeekly(e.target.value)} /></Field>
      </div>
      {error ? <p className="mt-2 text-xs text-error-strong">{error}</p> : null}
      <Btn variant="soft" className="mt-4" onClick={save}>Save Goals</Btn>
    </div>
  );
}
