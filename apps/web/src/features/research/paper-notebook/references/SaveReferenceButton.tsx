"use client";
import {Bookmark,BookmarkCheck} from "lucide-react";
import {useNotebookStore} from "../store/notebook-ui.store";
export function SaveReferenceButton({id,saved}:{id:string;saved:boolean}){
 const nb=useNotebookStore();
 return <button className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
  onClick={()=>{nb.set({references:nb.references.map(r=>r.id===id?{...r,saved:!saved}:r)});
   nb.notify(saved?"Removed from P35 library (simulated)":"Saved to P35 Research Collection (simulated)")}}>
  {saved?<BookmarkCheck size={14}/>:<Bookmark size={14}/>}{saved?"Saved":"Save to library"}</button>}
