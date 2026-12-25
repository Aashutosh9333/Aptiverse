"use client";
import {Modal,btn} from "../components/notebook-ui";
import {useAnnotations} from "../hooks/useAnnotations";
import {useNotebookStore} from "../store/notebook-ui.store";
export function DeleteAnnotationDialog(){
 const nb=useNotebookStore();const{remove}=useAnnotations();
 const a=nb.annotations.find(v=>v.id===nb.editingAnnotationId);
 return <Modal title="Delete annotation" onClose={()=>nb.set({dialog:null})}>
  <p className="text-sm text-muted">Delete annotation {a?.code}? This removes the highlight and comment from your notebook.</p>
  <div className="mt-4 flex gap-2">
   <button className="rounded-lg bg-error-filled px-3 py-1.5 text-sm font-semibold text-white"
    onClick={()=>{if(a)remove(a.id);nb.set({dialog:null});nb.notify("Annotation deleted")}}>Delete</button>
   <button className={btn} onClick={()=>nb.set({dialog:null})}>Cancel</button></div></Modal>}
