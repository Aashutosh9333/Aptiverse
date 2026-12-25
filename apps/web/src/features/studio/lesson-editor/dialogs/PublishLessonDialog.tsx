"use client";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { DialogShell } from "../components/LessonEditorLayout";
import LessonPublishingPanel from "../publishing/LessonPublishingPanel";
export default function PublishLessonDialog(){const s=useLessonEditorStore();
  return <DialogShell title="Publishing Confirmation" onClose={()=>s.set({dialog:null})} wide><LessonPublishingPanel/></DialogShell>;}
