"use client";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
export default function SaveStatusIndicator(){
  const saveState=useLessonEditorStore(s=>s.saveState);
  const text=saveState==="saving"?"Saving…":saveState==="dirty"?"Unsaved changes":saveState==="conflict"?"Save conflict — reload to resolve":saveState==="failed"?"Save failed — retrying keeps your copy":saveState==="offline"?"Offline — copy kept in this browser":"All changes saved";
  return <span className="inline-flex items-center gap-1.5 text-sm text-muted"><span className={`h-2 w-2 rounded-full ${saveState==="saved"?"bg-success":"bg-warning"}`}/>{text}</span>;
}
