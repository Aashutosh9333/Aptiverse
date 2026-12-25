import { CheckCircle2, Circle, XCircle } from "lucide-react";
import type { WorkspaceItemView } from "../types/workspace.types";

export interface TestingTabProps {
  testCases: WorkspaceItemView[];
  onCreateTestCase: () => void;
  onToggleTestCase: (id: string, status: string) => void;
}

export function TestingTab({ testCases, onCreateTestCase, onToggleTestCase }: TestingTabProps) {
  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-center justify-between"><h2 className="font-display text-lg font-bold">Testing & QA</h2>
      <button onClick={onCreateTestCase} className="text-sm font-semibold text-primary">+ Create Test Case</button></div>
      {testCases.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No test cases yet. Add at least one and mark it passed — submission requires passing tests.</p>
      ) : null}
      <ul className="mt-3 space-y-2">{testCases.map((t) => (
        <li key={t.id} className="flex items-center gap-2 rounded-xl border border-border px-4 py-3 text-sm">
          {t.status === "passed" ? <CheckCircle2 size={16} className="text-success" /> : t.status === "failed" ? <XCircle size={16} className="text-error" /> : <Circle size={16} className="text-muted" />}
          <span className="flex-1">{t.title}</span>
          <span className="text-xs font-semibold text-muted">{t.status === "passed" ? "Passed" : t.status === "failed" ? "Failed" : "Not run"}</span>
          <button onClick={() => onToggleTestCase(t.id, t.status)} className="rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold">
            {t.status === "passed" ? "Mark not run" : "Mark passed"}
          </button>
        </li>
      ))}</ul>
    </article>
  );
}
