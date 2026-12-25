import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
export function useLessonPreview(){ const s=useLessonEditorStore(); return {viewport:s.viewport,setViewport:(v:typeof s.viewport)=>s.set({viewport:v}),open:()=>s.set({tab:"preview"})}; }
