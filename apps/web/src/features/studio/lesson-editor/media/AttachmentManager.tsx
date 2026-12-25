"use client";
import { useState } from "react";
import { useLessonEditorStore, newBlockId } from "../store/lesson-editor-ui.store";
import MediaUploader from "./MediaUploader";
import MediaLibrary from "./MediaLibrary";
import MediaMetadataForm from "./MediaMetadataForm";
import { btnPrimary } from "../components/LessonEditorLayout";
export default function AttachmentManager(){
  const s=useLessonEditorStore(); const [url,setUrl]=useState(""); const [name,setName]=useState(""); const [caption,setCaption]=useState("");
  const insert=(u:string,title:string)=>{s.addBlocks([{id:newBlockId(),type:"image",title,url:u,caption:caption||title}]);s.set({dialog:null,tab:"content"});s.notify("Media inserted as an image block.");};
  return <div className="space-y-4">
    <MediaUploader onFile={(u,n)=>{setUrl(u);setName(n);}}/>
    {url&&<img src={url} alt={caption||name} className="max-h-56 w-full rounded-[10px] border border-border object-contain bg-surface-subtle"/>}
    <MediaMetadataForm caption={caption} onCaption={setCaption}/>
    <button className={btnPrimary} disabled={!url} onClick={()=>insert(url,name)}>Insert Uploaded Media</button>
    <MediaLibrary onPick={title=>insert("",title)}/>
    <p className="text-xs text-muted">Assets are private draft files. Production needs object storage and malware scanning.</p>
  </div>;
}
