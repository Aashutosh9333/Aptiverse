import { create } from "zustand";
import type { ContentBlock, BlockType } from "../types/contentBlock.types";
import type { LessonDocument, LessonResource, NavigatorModule, ReviewComment } from "../types/lesson.types";
import type { LessonVersion } from "../types/lessonVersion.types";
import { lessonsApi } from "../services/lessons.api";
import type { DialogKind, DrawerKind, EditorTab, InspectorTab, PreviewViewport, SaveState } from "../types/editor.types";
const emptyDocument: LessonDocument = {
  meta: { title: "Loading lesson…", code: "", status: "Draft", version: "v1.0", publishedVersion: "—", author: "Curriculum team", lessonType: "Interactive Coding Lesson", difficulty: "Beginner", duration: "20 minutes", language: "en", track: "", slug: "", tags: [] },
  objectives: [], requirements: [], blocks: [],
};

let seq=100; export const newBlockId=()=>"blk-"+(++seq)+"-"+Date.now();
export function blankBlock(type:BlockType):ContentBlock{
  const base={id:newBlockId(),type};
  switch(type){
    case "heading": return {...base,title:"New section"};
    case "code": return {...base,title:"example.js",language:"javascript",code:"// Write code here\nconsole.log('hello');"};
    case "callout": return {...base,variant:"tip",title:"Tip",text:"Write the callout text."};
    case "table": return {...base,title:"Comparison",rows:[["Column A","Column B"],["Value","Value"]]};
    case "image": return {...base,title:"Image",url:"",caption:"Describe this image"};
    case "video": return {...base,title:"Video",url:"",caption:"Video caption"};
    case "diagram": return {...base,title:"Diagram",source:"flowchart LR\n  A[Start] --> B[End]"};
    case "terminal": return {...base,title:"Terminal",code:"$ npm run dev\nready on http://localhost:3000"};
    case "file-tree": return {...base,title:"Project structure",code:"src/\n  index.js\n  api/\n    users.js"};
    case "quiz": return {...base,title:"Knowledge Check",text:"Your question?",options:["Option A","Option B"],answer:0,explanation:"Why A is correct."};
    case "exercise": return {...base,title:"Coding Exercise",text:"Describe the task.",language:"javascript",code:"// starter code"};
    case "resource": return {...base,title:"Resource",text:"Why this helps.",url:"https://developer.mozilla.org"};
    case "summary": return {...base,title:"Summary",items:["First takeaway"]};
    default: return {...base,text:"Write the paragraph text."};
  }
}
interface State{
  doc:LessonDocument; tab:EditorTab; inspectorTab:InspectorTab; dialog:DialogKind; drawer:DrawerKind;
  selectedBlockId:string|null; focusMode:boolean; saveState:SaveState; dirty:boolean; notice:string;
  past:ContentBlock[][]; future:ContentBlock[][]; comments:ReviewComment[]; attachedResources:LessonResource[];
  generated:ContentBlock[]|null; viewport:PreviewViewport; compareVersionId:string|null; pendingDeleteId:string|null;
  topicId:string; revision:number; versions:LessonVersion[]; navigator:NavigatorModule[];
  resourceCatalog:LessonResource[]; assets:{id:string;title:string;kind:string;sizeBytes:number}[];
  set:(p:Partial<State>)=>void; notify:(m:string)=>void;
  updateBlock:(id:string,p:Partial<ContentBlock>)=>void; insertBlock:(type:BlockType,afterId?:string)=>void;
  addBlocks:(blocks:ContentBlock[])=>void; deleteBlock:(id:string)=>void; moveBlock:(id:string,dir:-1|1)=>void;
  duplicateBlock:(id:string)=>void; replaceBlocks:(blocks:ContentBlock[],msg:string)=>void;
  undo:()=>void; redo:()=>void; updateMeta:(p:Partial<LessonDocument["meta"]>)=>void;
  submitReview:(note?:string)=>void; publishLesson:()=>void; restoreVersion:(versionId:string)=>void;
  attachResource:(resource:LessonResource)=>void;
}
const snapshot=(s:State)=>({past:[...s.past.slice(-49),s.doc.blocks],future:[] as ContentBlock[][]});
export const useLessonEditorStore=create<State>((set,get)=>({
  doc:emptyDocument, tab:"content", inspectorTab:"settings", dialog:null, drawer:null,
  selectedBlockId:null, focusMode:false, saveState:"saved", dirty:false, notice:"",
  past:[], future:[], comments:[], attachedResources:[], generated:null,
  topicId:"", revision:0, versions:[], navigator:[], resourceCatalog:[], assets:[],
  viewport:"desktop", compareVersionId:null, pendingDeleteId:null,
  set:(p)=>set(p),
  notify:(m)=>set({notice:m}),
  updateBlock:(id,p)=>set(s=>({doc:{...s.doc,blocks:s.doc.blocks.map(b=>b.id===id?{...b,...p}:b)},dirty:true,saveState:"dirty"})),
  insertBlock:(type,afterId)=>{const b=blankBlock(type);set(s=>{const blocks=[...s.doc.blocks];const at=afterId?blocks.findIndex(x=>x.id===afterId)+1:blocks.length;blocks.splice(at<0?blocks.length:at,0,b);return{...snapshot(s),doc:{...s.doc,blocks},selectedBlockId:b.id,dirty:true,saveState:"dirty",notice:"Inserted "+type+" block."};});},
  addBlocks:(blocks)=>set(s=>({...snapshot(s),doc:{...s.doc,blocks:[...s.doc.blocks,...blocks]},dirty:true,saveState:"dirty"})),
  deleteBlock:(id)=>set(s=>({...snapshot(s),doc:{...s.doc,blocks:s.doc.blocks.filter(b=>b.id!==id)},dirty:true,saveState:"dirty",dialog:null,pendingDeleteId:null,notice:"Block deleted. Undo is available."})),
  moveBlock:(id,dir)=>set(s=>{const blocks=[...s.doc.blocks];const i=blocks.findIndex(b=>b.id===id);const j=i+dir;if(i<0||j<0||j>=blocks.length)return s;[blocks[i],blocks[j]]=[blocks[j],blocks[i]];return{...snapshot(s),doc:{...s.doc,blocks},dirty:true,saveState:"dirty"};}),
  duplicateBlock:(id)=>set(s=>{const i=s.doc.blocks.findIndex(b=>b.id===id);if(i<0)return s;const copy={...s.doc.blocks[i],id:newBlockId()};const blocks=[...s.doc.blocks];blocks.splice(i+1,0,copy);return{...snapshot(s),doc:{...s.doc,blocks},selectedBlockId:copy.id,dirty:true,saveState:"dirty"};}),
  replaceBlocks:(blocks,msg)=>set(s=>({...snapshot(s),doc:{...s.doc,blocks},dirty:true,saveState:"dirty",notice:msg})),
  undo:()=>set(s=>{if(!s.past.length)return s;const prev=s.past[s.past.length-1];return{past:s.past.slice(0,-1),future:[s.doc.blocks,...s.future],doc:{...s.doc,blocks:prev},dirty:true,saveState:"dirty"};}),
  redo:()=>set(s=>{if(!s.future.length)return s;const next=s.future[0];return{future:s.future.slice(1),past:[...s.past,s.doc.blocks],doc:{...s.doc,blocks:next},dirty:true,saveState:"dirty"};}),
  updateMeta:(p)=>set(s=>({doc:{...s.doc,meta:{...s.doc.meta,...p}},dirty:true,saveState:"dirty"})),
  submitReview:(note="")=>{ const s=get(); void lessonsApi.post("/reviews",{entityType:"topic",entityId:s.topicId,notes:note})
    .then(()=>set({dialog:null,notice:"Submitted for editorial review. Human approval is required before publishing.",doc:{...get().doc,meta:{...get().doc.meta,status:"In Review"}}}))
    .catch((e:unknown)=>set({notice:e instanceof Error?e.message:"Submit failed."})); },
  publishLesson:()=>{ const s=get(); void lessonsApi.post(`/topics/${s.topicId}/publish`,{})
    .then(()=>set({dialog:null,notice:"Lesson published. Learners now see this version.",doc:{...get().doc,meta:{...get().doc.meta,status:"Published"}}}))
    .catch((e:unknown)=>set({notice:e instanceof Error?e.message:"Publish failed."})); },
  restoreVersion:(versionId)=>{ const s=get(); void lessonsApi.post(`/topics/${s.topicId}/versions/${versionId}/restore`,{})
    .then(()=>set({notice:"Version restored into the draft. Reload the editor to see it; newer versions are preserved."}))
    .catch((e:unknown)=>set({notice:e instanceof Error?e.message:"Restore failed."})); },
  attachResource:(resource)=>{ const s=get(); void lessonsApi.post(`/topics/${s.topicId}/resources`,{resourceId:resource.id})
    .then(()=>set({attachedResources:[...get().attachedResources,resource],notice:"Resource attached to the lesson."}))
    .catch((e:unknown)=>set({notice:e instanceof Error?e.message:"Attach failed."})); },
}));
