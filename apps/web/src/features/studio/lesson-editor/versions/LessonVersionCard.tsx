"use client";
import type { LessonVersion } from "../types/lessonVersion.types";
import RestoreVersionAction from "./RestoreVersionAction";
import { btn,chip } from "../components/LessonEditorLayout";
export default function LessonVersionCard({version,onCompare}:{version:LessonVersion;onCompare:()=>void}){
  return <div className="rounded-2xl border border-border p-4">
    <div className="flex flex-wrap items-center gap-2"><strong className="text-ink">{version.label}</strong><span className={chip}>{version.status}</span>
      <span className="text-xs text-muted">{version.author} · {version.createdAt} · {version.blocks.length} blocks</span></div>
    <p className="mt-1 text-sm text-muted">{version.summary}</p>
    <div className="mt-3 flex flex-wrap gap-2"><button className={btn} onClick={onCompare}>Compare with draft</button><RestoreVersionAction version={version}/></div>
  </div>;
}
