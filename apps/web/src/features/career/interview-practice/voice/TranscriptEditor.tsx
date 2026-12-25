"use client";
import { input, label } from "../components/interview-ui";

export function TranscriptEditor({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className={label} htmlFor="transcript-editor">Edit transcript before submitting</label>
      <textarea id="transcript-editor" rows={4} className={input} value={value} onChange={(e) => onChange(e.target.value)} />
      <p className="mt-1 text-xs text-muted">Feedback is content-based (structure and coverage), not accent-based.</p>
    </div>
  );
}
