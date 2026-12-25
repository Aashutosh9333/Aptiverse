"use client";
import { labelCls } from "../components/LessonEditorLayout";
export default function MediaUploader({onFile}:{onFile:(url:string,name:string)=>void}){
  return <div><label className={labelCls}>Upload image (stored as a private draft asset)</label>
    <input type="file" accept="image/*,video/*" className="text-sm text-ink" onChange={e=>{const f=e.target.files?.[0];if(f)onFile(URL.createObjectURL(f),f.name);}}/></div>;
}
