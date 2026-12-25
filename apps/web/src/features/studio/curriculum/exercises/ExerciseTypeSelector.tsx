"use client";
import { inputCls, labelCls } from "../components/studio-ui";
import type { ExerciseType } from "../types/exercise.types";
const TYPES: ExerciseType[] = ["Coding", "Predict Output", "Multiple Choice", "Project Task", "Debugging"];
export function ExerciseTypeSelector({ value, onChange }: { value: ExerciseType; onChange: (v: ExerciseType) => void }) {
  return (
    <div><label className={labelCls}>Exercise type</label>
      <select className={inputCls} value={value} onChange={(e) => onChange(e.target.value as ExerciseType)}>
        {TYPES.map((t) => <option key={t}>{t}</option>)}
      </select></div>
  );
}
