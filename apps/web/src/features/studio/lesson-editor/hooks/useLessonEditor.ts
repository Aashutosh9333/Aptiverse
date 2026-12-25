import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { lessonsApi } from "../services/lessons.api";
export function useLessonEditor(){ const s=useLessonEditorStore(); return {...s, remote:lessonsApi}; }
