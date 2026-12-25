"use client";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { GoalMetric } from "@aptiverse/types";
import type { GoalInput } from "../services/progress.api";
import type { LearningGoal } from "../types/progress.types";

interface Props {
  open: boolean;
  editing: LearningGoal | null;
  onClose: () => void;
  onSave: (input: GoalInput) => void;
  onDelete?: (id: string) => void;
  saving?: boolean;
}

const METRICS: { value: GoalMetric; label: string; targetLabel: string }[] = [
  { value: "lessons", label: "Lessons completed", targetLabel: "Target lessons" },
  { value: "activities", label: "Learning activities", targetLabel: "Target activities" },
  { value: "quizzes", label: "Quizzes attempted", targetLabel: "Target quizzes" },
  { value: "contributions", label: "Contributions", targetLabel: "Target contributions" },
  { value: "learning_time", label: "Learning time (hours)", targetLabel: "Target hours" },
];

export function LearningGoalDialog({ open, editing, onClose, onSave, onDelete, saving }: Props) {
  const [title, setTitle] = useState("");
  const [metric, setMetric] = useState<GoalMetric>("lessons");
  const [target, setTarget] = useState(10);
  const [date, setDate] = useState("");
  useEffect(() => {
    if (open) {
      setTitle(editing?.title ?? "");
      setMetric(editing?.metricType ?? "lessons");
      setTarget(editing?.targetValue ?? 10);
      setDate(editing?.targetDate ? editing.targetDate.slice(0, 10) : "");
    }
  }, [open, editing]);
  if (!open) return null;
  const targetLabel = METRICS.find((m) => m.value === metric)?.targetLabel ?? "Target";
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label={editing ? "Edit learning goal" : "Set learning goal"}>
      <div className="w-full max-w-md rounded-2xl bg-surface p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">{editing ? "Edit Learning Goal" : "Set Learning Goal"}</h2>
          <button onClick={onClose} aria-label="Close"><X size={20} /></button>
        </div>
        <label className="mt-4 block text-sm font-medium">Goal title
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Complete JavaScript lessons"
            className="mt-1 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5 outline-none focus:border-primary" />
        </label>
        <label className="mt-3 block text-sm font-medium">Measure progress by
          <select value={metric} onChange={(e) => setMetric(e.target.value as GoalMetric)}
            className="mt-1 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5">
            {METRICS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
        </label>
        {metric === "learning_time" ? (
          <p className="mt-2 text-xs text-muted">Learning time is not tracked yet, so this goal&apos;s progress will show as unavailable until measured sessions exist.</p>
        ) : null}
        <div className="mt-3 grid grid-cols-2 gap-3">
          <label className="text-sm font-medium">{targetLabel}
            <input type="number" value={target} min={1} onChange={(e) => setTarget(Number(e.target.value))} className="mt-1 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5" /></label>
          <label className="text-sm font-medium">Target date
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-1 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5" /></label>
        </div>
        <button
          disabled={title.trim().length < 3 || target < 1 || saving}
          onClick={() =>
            onSave({
              title: title.trim(),
              metricType: metric,
              targetValue: target,
              targetDate: date ? new Date(`${date}T23:59:59`).toISOString() : null,
            })
          }
          className="mt-5 w-full rounded-[10px] bg-primary-filled py-3 font-semibold text-white disabled:opacity-50"
        >
          {saving ? "Saving…" : editing ? "Save Changes" : "Save Goal"}
        </button>
        {editing && onDelete ? (
          <button
            onClick={() => onDelete(editing.id)}
            className="mt-2 w-full rounded-[10px] border border-border py-3 font-semibold text-red-600"
          >
            Delete Goal
          </button>
        ) : null}
      </div>
    </div>
  );
}
