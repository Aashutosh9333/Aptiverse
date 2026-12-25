"use client";
import { inputCls, labelCls } from "../components/studio-ui";
export function LearningObjectivesEditor({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div><label className={labelCls}>Learning objectives (one per line)</label>
      <textarea rows={3} className={inputCls} value={value} onChange={(e) => onChange(e.target.value)} placeholder="Explain…&#10;Build…" /></div>
  );
}
