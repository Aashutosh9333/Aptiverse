"use client";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { inputCls,labelCls,chip } from "../components/LessonEditorLayout";
export default function LessonMetadataForm(){
  const s=useLessonEditorStore(); const m=s.doc.meta;
  const field=(label:string,key:"lessonType"|"difficulty"|"duration"|"language"|"track"|"slug"|"author")=>(
    <div><label className={labelCls}>{label}</label><input className={inputCls} value={m[key]} onChange={e=>s.updateMeta({[key]:e.target.value})}/></div>);
  return <div className="space-y-3">
    <div><label className={labelCls}>Lesson Type</label>
      <select className={inputCls} value={m.lessonType} onChange={e=>s.updateMeta({lessonType:e.target.value})}>
        {["Interactive Coding Lesson","Theory Lesson","Project Lesson","Quiz Lesson"].map(t=><option key={t}>{t}</option>)}</select></div>
    <div className="grid grid-cols-2 gap-3">
      <div><label className={labelCls}>Difficulty</label>
        <select className={inputCls} value={m.difficulty} onChange={e=>s.updateMeta({difficulty:e.target.value})}>
          {["Beginner","Intermediate","Advanced"].map(t=><option key={t}>{t}</option>)}</select></div>
      {field("Duration","duration")}{field("Language","language")}{field("Track","track")}
    </div>
    {field("URL Slug","slug")}{field("Author","author")}
    <div><label className={labelCls}>Tags</label><div className="flex flex-wrap gap-1.5">{m.tags.map(t=><span key={t} className={chip}>{t}</span>)}</div></div>
  </div>;
}
