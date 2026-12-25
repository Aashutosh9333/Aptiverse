"use client";
import { inputCls, labelCls } from "../components/studio-ui";
import { useModules } from "../hooks/useModules";
export function PrerequisiteEditor({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { modules } = useModules();
  return (
    <div><label className={labelCls}>Prerequisite module (optional)</label>
      <select className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">None</option>
        {modules.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
      </select>
      <p className="mt-1 text-xs text-muted">Dependencies are validated for cycles before publishing.</p></div>
  );
}
