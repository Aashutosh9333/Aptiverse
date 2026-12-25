import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
export function useLessonBlocks(){ const s=useLessonEditorStore(); return {blocks:s.doc.blocks,selectedBlockId:s.selectedBlockId,insertBlock:s.insertBlock,updateBlock:s.updateBlock,moveBlock:s.moveBlock,duplicateBlock:s.duplicateBlock,select:(id:string)=>s.set({selectedBlockId:id})}; }
