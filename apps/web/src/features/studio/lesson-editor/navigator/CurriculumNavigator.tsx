"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { lessonsApi } from "../services/lessons.api";
import CurriculumSearch from "./CurriculumSearch";
import CourseTree from "./CourseTree";
import { btn } from "../components/LessonEditorLayout";
export default function CurriculumNavigator(){
  const modules=useLessonEditorStore(s=>s.navigator);
  const topicId=useLessonEditorStore(s=>s.topicId);
  const notify=useLessonEditorStore(s=>s.notify);
  const router=useRouter();
  const [query,setQuery]=useState("");
  const [openIds,setOpenIds]=useState<Set<string>>(new Set());
  const total=modules.reduce((n,m)=>n+m.lessons.length,0);
  const filtered=useMemo(()=>query?modules.map(m=>({...m,lessons:m.lessons.filter(l=>l.title.toLowerCase().includes(query.toLowerCase()))})).filter(m=>m.lessons.length):modules,[modules,query]);
  const toggle=(id:string)=>setOpenIds(prev=>{const next=new Set(prev);if(next.has(id))next.delete(id);else next.add(id);return next;});
  const addLesson=()=>{ const mod=modules[modules.length-1]; if(!mod){notify("Add this lesson to a module in Curriculum Studio first.");return;}
    void lessonsApi.post<{item:{id:string}}>(`/topics`,{moduleId:mod.id,title:"Untitled Lesson"})
      .then(r=>router.push(`/studio/topics/${r.item.id}`))
      .catch((e:unknown)=>notify(e instanceof Error?e.message:"Could not add lesson.")); };
  return <aside className="rounded-2xl border border-border bg-surface p-4" aria-label="Curriculum navigator">
    <div className="flex items-center justify-between"><h2 className="font-display text-base font-bold text-ink">Curriculum</h2><span className="rounded-full bg-surface-subtle px-2 py-0.5 text-xs text-muted">{total} lessons</span></div>
    <div className="mt-3"><CurriculumSearch value={query} onChange={setQuery}/></div>
    <p className="mt-4 text-xs text-muted">Course modules</p>
    <CourseTree modules={filtered} openIds={query?new Set(filtered.map(m=>m.id)):(openIds.size?openIds:new Set(modules.map(m=>m.id)))} selectedId={topicId} onToggle={toggle}
      onSelect={(id)=>{ if(id!==topicId) router.push(`/studio/topics/${id}`); }}/>
    {filtered.length===0&&<p className="py-4 text-sm text-muted">No lessons match “{query}”.</p>}
    <button className={btn+" mt-4 w-full justify-center"} onClick={addLesson}>+ Add Lesson</button>
    <div className="mt-3 flex justify-between text-sm">
      <button className="text-primary-strong hover:underline" onClick={()=>setOpenIds(new Set(modules.map(m=>m.id)))}>Expand All</button>
      <button className="text-primary-strong hover:underline" onClick={()=>setOpenIds(new Set())}>Collapse All</button>
    </div>
    <Link href="/studio" className="mt-4 block text-sm font-medium text-ink hover:underline">← Back to Curriculum Studio</Link>
  </aside>;
}
