"use client";
import Link from "next/link";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { btn,btnPrimary,btnSoft,chip } from "./LessonEditorLayout";
import SaveStatusIndicator from "./SaveStatusIndicator";
export default function LessonEditorHeader({topicId,onSave}:{topicId:string;onSave:()=>void}){
  const s=useLessonEditorStore(); const meta=s.doc.meta;
  return <header className="py-4">
    <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
      <button className="font-medium text-primary-strong hover:underline" onClick={()=>{ if(s.dirty) s.set({dialog:"unsaved"}); else window.location.href="/studio"; }}>← Back to Curriculum Studio</button>
      <span>·</span><span>Curriculum Studio</span><span>·</span><span className="text-xs">topic: {topicId}</span>
    </div>
    <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="flex flex-wrap items-center gap-2 font-display text-2xl font-bold text-ink sm:text-3xl">{meta.title}
          <span className="rounded-full border border-border px-2.5 py-0.5 text-xs font-medium text-muted">{meta.code}</span>
          <span className={chip}>{meta.status}</span></h1>
        <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted">
          <span className="rounded-full bg-surface-subtle px-2.5 py-0.5">{meta.version} (Published {meta.publishedVersion})</span>
          <SaveStatusIndicator/>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button className={btnSoft} onClick={()=>s.set({inspectorTab:"ai",focusMode:false})}>✦ AI Assistant</button>
        <button className={btn} onClick={()=>s.set({tab:"preview"})}>👁 Preview</button>
        <button className={btn} onClick={()=>s.set({drawer:"versions"})}>◷ Version History</button>
        <button className={btn} onClick={onSave}>Save Draft</button>
        <button className={btnPrimary} onClick={()=>s.set({dialog:"submit"})}>Submit for Review</button>
      </div>
    </div>
    {s.notice&&<p className="mt-3 rounded-[10px] bg-success-soft px-3 py-2 text-sm text-success-strong" role="status">{s.notice}</p>}
    <Link href="/studio" className="sr-only">Curriculum Studio</Link>
  </header>;
}
