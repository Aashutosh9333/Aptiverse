"use client";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { countWords,calculateReadingTime } from "../utils/calculateReadingTime";
export default function EditorStatusBar(){
  const s=useLessonEditorStore(); const b=s.doc.blocks;
  const items=[`Draft ${s.doc.meta.version}`,`${countWords(b).toLocaleString()} words`,`${b.length} content blocks`,`${b.filter(x=>x.type==="exercise").length} exercises`,`${b.filter(x=>x.type==="quiz").length} quiz`,`Estimated reading time: ${calculateReadingTime(b)} min`,s.saveState==="saved"?"● Saved just now":s.saveState==="saving"?"Saving…":"● Unsaved changes"];
  return <footer className="sticky bottom-0 flex flex-wrap gap-x-5 gap-y-1 border-t border-border bg-surface px-3 py-2 text-xs text-muted">{items.map(i=><span key={i}>{i}</span>)}</footer>;
}
