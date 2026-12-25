"use client";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { DialogShell } from "../components/LessonEditorLayout";
import AttachmentManager from "../media/AttachmentManager";
export default function InsertMediaDialog(){const s=useLessonEditorStore();
  return <DialogShell title="Media Management" onClose={()=>s.set({dialog:null})} wide><AttachmentManager/></DialogShell>;}
