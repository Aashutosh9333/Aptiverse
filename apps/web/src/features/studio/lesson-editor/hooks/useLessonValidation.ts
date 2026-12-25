import { useMemo } from "react";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { validateLessonDocument } from "../utils/validateLessonDocument";
import { lessonDocumentSchema } from "../validation/lesson.schema";
export function useLessonValidation(){ const doc=useLessonEditorStore(s=>s.doc); return useMemo(()=>{const checks=validateLessonDocument(doc);const schema=lessonDocumentSchema.safeParse(doc);return{checks,passed:checks.filter(c=>c.passed).length,total:checks.length,schemaOk:schema.success,schemaError:schema.success?"":schema.error.issues[0]?.message??"Invalid document"};},[doc]); }
