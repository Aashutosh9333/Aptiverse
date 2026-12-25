"use client";
import { Plus, Trash2 } from "lucide-react";
import { inputCls, labelCls } from "../components/studio-ui";
import { nextId } from "../store/curriculum-ui.store";
import type { TestCase } from "../types/exercise.types";
export function TestCaseEditor({ cases, onChange }: { cases: TestCase[]; onChange: (c: TestCase[]) => void }) {
  const update = (id: string, patch: Partial<TestCase>) => onChange(cases.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-bold text-ink">Test Cases</p>
        <button type="button" onClick={() => onChange([...cases, { id: nextId("tc"), name: "", input: "", expected: "", visibility: "Public" }])}
          className="inline-flex items-center gap-1 rounded-lg bg-pill px-2.5 py-1.5 text-xs font-semibold text-primary-strong"><Plus size={13} /> Add Test Case</button>
      </div>
      {cases.map((c) => (
        <div key={c.id} className="space-y-2 rounded-xl border border-border p-3">
          <div className="flex items-center gap-2">
            <input aria-label="Test case name" className={inputCls} value={c.name} placeholder="Name" onChange={(e) => update(c.id, { name: e.target.value })} />
            <select aria-label="Visibility" className="rounded-lg border border-border bg-surface px-2 py-2 text-sm text-ink" value={c.visibility}
              onChange={(e) => update(c.id, { visibility: e.target.value as TestCase["visibility"] })}>
              <option>Public</option><option>Protected</option>
            </select>
            <button type="button" aria-label="Remove test case" onClick={() => onChange(cases.filter((x) => x.id !== c.id))} className="p-1.5 text-muted hover:text-error-strong"><Trash2 size={15} /></button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div><label className={labelCls}>Input</label><input className={inputCls} value={c.input} onChange={(e) => update(c.id, { input: e.target.value })} /></div>
            <div><label className={labelCls}>Expected output</label><input className={inputCls} value={c.expected} onChange={(e) => update(c.id, { expected: e.target.value })} /></div>
          </div>
          {c.visibility === "Protected" && <p className="text-xs text-muted">Protected cases are hidden from learners and run only in isolated execution.</p>}
        </div>
      ))}
      {!cases.length && <p className="text-sm text-muted">No test cases yet.</p>}
    </div>
  );
}
