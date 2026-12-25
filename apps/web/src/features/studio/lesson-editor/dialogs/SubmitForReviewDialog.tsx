"use client";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { DialogShell } from "../components/LessonEditorLayout";
import SubmitLessonForReview from "../publishing/SubmitLessonForReview";
export default function SubmitForReviewDialog(){const s=useLessonEditorStore();
  return <DialogShell title="Submit for Review" onClose={()=>s.set({dialog:null})} wide><SubmitLessonForReview/></DialogShell>;}
