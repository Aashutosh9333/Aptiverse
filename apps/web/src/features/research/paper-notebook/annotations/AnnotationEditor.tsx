"use client";
import {useState} from "react";
import {annotationSchema} from "../validation/notebook.schema";
import {useAnnotations} from "../hooks/useAnnotations";
import {useNotebookStore} from "../store/notebook-ui.store";
import {useSelectionStore} from "../store/annotation-selection.store";
import {usePdfStore} from "../store/pdf-viewer.store";
import {btnPrimary,input} from "../components/notebook-ui";
import {AnnotationColorPicker} from "./AnnotationColorPicker";
import type {HighlightColor} from "../types/notebook.types";
export function AnnotationEditor({mode}:{mode:"create"|"edit"}){
 const{selectedText,set:setSel}=useSelectionStore();const nb=useNotebookStore();const{add,update}=useAnnotations();
 const page=usePdfStore(s=>s.page);
 const editing=nb.annotations.find(a=>a.id===nb.editingAnnotationId);
 const[color,setColor]=useState<HighlightColor>(editing?.color??"yellow");
 const[comment,setComment]=useState(editing?.comment??"");const[tags,setTags]=useState(editing?.tags.join(", ")??"");
 const[err,setErr]=useState("");
 const save=()=>{const r=annotationSchema.safeParse({comment,tags});if(!r.success){setErr(r.error.issues[0].message);return}
  if(mode==="edit"&&editing){update({...editing,color,comment,tags:tags.split(",").map(t=>t.trim()).filter(Boolean)});nb.set({dialog:null});nb.notify("Annotation updated")}
  else{add({id:`a${Date.now()}`,code:`A${String(nb.annotations.length+1).padStart(2,"0")}`,page,section:"Selection",color,quote:selectedText,comment:comment||"Highlight",tags:tags.split(",").map(t=>t.trim()).filter(Boolean),created:"Now"});setSel({popover:false,selectedText:""});nb.notify("Annotation created")}};
 return <div className="space-y-3">
  <p className="line-clamp-3 rounded-lg bg-surface-subtle p-3 text-sm italic text-muted">“{mode==="edit"?editing?.quote:selectedText}”</p>
  <AnnotationColorPicker value={color} onChange={setColor}/>
  <textarea className={input} rows={3} placeholder="Comment…" value={comment} onChange={e=>setComment(e.target.value)}/>
  <input className={input} placeholder="Tags, comma separated" value={tags} onChange={e=>setTags(e.target.value)}/>
  {err&&<p className="text-sm text-error">{err}</p>}
  <button className={btnPrimary} onClick={save}>{mode==="edit"?"Save annotation":"Create annotation"}</button></div>}
