"use client";
import { inputCls, labelCls } from "../components/studio-ui";
export function ReleaseNotesEditor({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div><label className={labelCls}>Release notes</label>
      <textarea rows={3} className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}
        placeholder="What changed for learners in this version?" /></div>
  );
}
