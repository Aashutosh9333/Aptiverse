"use client";
import { inputCls,labelCls } from "../components/LessonEditorLayout";
export default function MediaMetadataForm({caption,onCaption}:{caption:string;onCaption:(v:string)=>void}){
  return <div><label className={labelCls}>Caption / alt text (required for accessibility)</label>
    <input className={inputCls} value={caption} onChange={e=>onCaption(e.target.value)} placeholder="Describe the media"/></div>;
}
