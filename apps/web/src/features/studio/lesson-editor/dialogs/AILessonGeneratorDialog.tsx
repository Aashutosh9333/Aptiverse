"use client";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { DialogShell } from "../components/LessonEditorLayout";
import AILessonGenerator from "../ai/AILessonGenerator";
export default function AILessonGeneratorDialog(){const s=useLessonEditorStore();
  return <DialogShell title="AI Lesson Generator (simulated)" onClose={()=>s.set({dialog:null,generated:null})} wide><AILessonGenerator/></DialogShell>;}
