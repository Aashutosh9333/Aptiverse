"use client";
import type { LessonVersion } from "../types/lessonVersion.types";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { compareLessonVersions } from "../utils/compareLessonVersions";
import ContentBlockRenderer from "../editor/ContentBlockRenderer";
export default function LessonVersionComparison({version}:{version:LessonVersion}){
  const blocks=useLessonEditorStore(s=>s.doc.blocks);
  const diff=compareLessonVersions(version.blocks,blocks);
  const list=(label:string,items:string[],cls:string)=><div><p className="text-sm font-semibold text-ink">{label} ({items.length})</p>
    <ul className="mt-1 space-y-0.5 text-sm">{items.length?items.map(i=><li key={i} className={cls}>{i}</li>):<li className="text-muted">None</li>}</ul></div>;
  return <div className="space-y-4">
    <h3 className="font-display font-bold text-ink">{version.label} → current draft</h3>
    <div className="grid gap-4 sm:grid-cols-3">
      {list("Added",diff.added,"text-success-strong")}{list("Removed",diff.removed,"text-error-strong")}{list("Changed",diff.changed,"text-warning-strong")}
    </div>
    <div className="grid gap-4 lg:grid-cols-2">
      <div><p className="mb-2 text-sm font-semibold text-muted">{version.label} ({version.status})</p>
        <div className="space-y-4 rounded-2xl border border-border p-4">{version.blocks.slice(0,6).map(b=><ContentBlockRenderer key={b.id} block={b} readOnly/>)}</div></div>
      <div><p className="mb-2 text-sm font-semibold text-muted">Current draft</p>
        <div className="space-y-4 rounded-2xl border border-primary/40 p-4">{blocks.slice(0,6).map(b=><ContentBlockRenderer key={b.id} block={b} readOnly/>)}</div></div>
    </div>
  </div>;
}
