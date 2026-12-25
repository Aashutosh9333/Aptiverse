import {create} from "zustand";
import type {Annotation,Bookmark,LinkedProject,Reference,ResearchNote,ResearchQuestion,RightTab,WorkspaceView} from "../types/notebook.types";
interface S{rightTab:RightTab;view:WorkspaceView;dialog:string|null;favorite:boolean;saved:string;toast:string;
 annotations:Annotation[];notes:ResearchNote[];bookmarks:Bookmark[];references:Reference[];questions:ResearchQuestion[];projects:LinkedProject[];
 activeNoteId:string;editingAnnotationId:string|null;docState:"ready"|"loading"|"error"|"unavailable";
 set:(p:Partial<S>)=>void;notify:(t:string)=>void}
export const useNotebookStore=create<S>((set)=>({rightTab:"notes",view:"reader",dialog:null,favorite:false,saved:"All changes saved",toast:"",
 // B13: no sample seeding; private annotations/notebook come from the API.
 annotations:[],notes:[],bookmarks:[],references:[],questions:[],projects:[],
 activeNoteId:"",editingAnnotationId:null,docState:"ready",
 set:(p)=>set(p),notify:(toast)=>{set({toast,saved:"Saving…"});setTimeout(()=>set({saved:"All changes saved"}),600);setTimeout(()=>set({toast:""}),3200)}}));
