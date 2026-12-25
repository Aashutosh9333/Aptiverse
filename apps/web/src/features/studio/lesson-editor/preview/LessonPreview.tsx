"use client";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { calculateReadingTime } from "../utils/calculateReadingTime";
import ContentBlockRenderer from "../editor/ContentBlockRenderer";
import DraftPreviewBanner from "./DraftPreviewBanner";
import PreviewToolbar from "./PreviewToolbar";
import { chip } from "../components/LessonEditorLayout";
const WIDTHS={desktop:"max-w-3xl",tablet:"max-w-xl",mobile:"max-w-sm"} as const;
export default function LessonPreview(){
  const s=useLessonEditorStore();
  return <div><PreviewToolbar/>
    <div className={`mx-auto px-4 py-6 ${WIDTHS[s.viewport]}`}>
      <DraftPreviewBanner version={s.doc.meta.version}/>
      <h1 className="mt-4 font-display text-3xl font-bold text-ink">{s.doc.meta.title}</h1>
      <p className="mt-2 flex flex-wrap gap-2 text-sm text-muted"><span className={chip}>{s.doc.meta.track}</span>
        <span>{s.doc.meta.difficulty} · {calculateReadingTime(s.doc.blocks)} min read</span></p>
      <div className="mt-6 space-y-5">{s.doc.blocks.map(b=><ContentBlockRenderer key={b.id} block={b} readOnly/>)}</div>
    </div></div>;
}
