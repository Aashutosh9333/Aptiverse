"use client";
import { Field, Select, SettingsCard } from "../components/SettingsCard";
import { SettingsSection } from "../components/SettingsSection";
import { SettingsToggleRow } from "../components/SettingsToggleRow";
import { useUserPreferences } from "../hooks/useUserPreferences";
import { LearningGoalForm } from "./LearningGoalForm";
export function LearningPreferences() {
  const { learning, patch } = useUserPreferences();
  return (
    <SettingsSection title="Learning Preferences" desc="Goals and defaults for your learning paths.">
      <SettingsCard title="Study Goals"><LearningGoalForm /></SettingsCard>
      <SettingsCard title="Defaults">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Focus path">
            <Select value={learning.focusPath} onChange={(e) => patch("learning", { focusPath: e.target.value })}>
              {[["javascript-mastery", "JavaScript Mastery"], ["full-stack-pern", "Full-Stack PERN"], ["react", "React"], ["postgresql", "PostgreSQL"]].map(([v, label]) => <option key={v} value={v}>{label}</option>)}
              {!["javascript-mastery", "full-stack-pern", "react", "postgresql"].includes(learning.focusPath)
                ? <option value={learning.focusPath}>{learning.focusPath}</option> : null}
            </Select></Field>
          <Field label="Exercise difficulty">
            <Select value={learning.difficulty} onChange={(e) => patch("learning", { difficulty: e.target.value })}>
              {["Adaptive", "Beginner", "Intermediate", "Advanced"].map((d) => <option key={d}>{d}</option>)}
            </Select></Field>
        </div>
        <div className="mt-2 divide-y divide-border">
          <SettingsToggleRow label="Study reminders" checked={learning.reminders} onChange={(v) => patch("learning", { reminders: v })} />
          <SettingsToggleRow label="Streak protection" desc="One grace day per month keeps your streak."
            checked={learning.streakProtection} onChange={(v) => patch("learning", { streakProtection: v })} />
        </div>
      </SettingsCard>
    </SettingsSection>
  );
}
