"use client";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { DialogShell,btn,btnPrimary } from "../components/LessonEditorLayout";
export default function UnsavedChangesDialog({onSave}:{onSave:()=>void}){
  const s=useLessonEditorStore();
  return <DialogShell title="Unsaved changes" onClose={()=>s.set({dialog:null})}>
    <p className="text-sm text-muted">You have unsaved changes in this draft. Save before leaving, or discard and return to Curriculum Studio.</p>
    <div className="mt-4 flex flex-wrap gap-2">
      <button className={btnPrimary} onClick={()=>{onSave();window.location.href="/studio";}}>Save and Leave</button>
      <button className={btn} onClick={()=>window.location.href="/studio"}>Discard and Leave</button>
      <button className={btn} onClick={()=>s.set({dialog:null})}>Keep Editing</button></div>
  </DialogShell>;
}
