import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
export function useLessonReview(){
  const s=useLessonEditorStore();
  return { comments:s.comments,
    add:(blockId:string,text:string)=>s.set({comments:[{id:"c-"+Date.now(),blockId,author:"You",role:"Author",text,resolved:false,createdAt:"Just now"},...s.comments]}),
    resolve:(id:string)=>s.set({comments:s.comments.map(c=>c.id===id?{...c,resolved:!c.resolved}:c)}),
  };
}
