"use client";
import { btn,inputCls } from "../components/LessonEditorLayout";
export interface TestCase{input:string;expected:string;visibility:"public"|"protected"}
export default function TestCaseBuilder({cases,onChange}:{cases:TestCase[];onChange:(c:TestCase[])=>void}){
  const set=(i:number,p:Partial<TestCase>)=>onChange(cases.map((c,j)=>j===i?{...c,...p}:c));
  return <div>
    <p className="mb-2 text-sm font-semibold text-ink">Test cases</p>
    <div className="space-y-2">{cases.map((c,i)=><div key={i} className="grid grid-cols-[1fr_1fr_auto_auto] items-center gap-2">
      <input aria-label={`Test ${i+1} input`} className={inputCls} placeholder="Input" value={c.input} onChange={e=>set(i,{input:e.target.value})}/>
      <input aria-label={`Test ${i+1} expected`} className={inputCls} placeholder="Expected" value={c.expected} onChange={e=>set(i,{expected:e.target.value})}/>
      <select aria-label={`Test ${i+1} visibility`} className={inputCls} value={c.visibility} onChange={e=>set(i,{visibility:e.target.value as TestCase["visibility"]})}>
        <option value="public">Public</option><option value="protected">Protected</option></select>
      <button className={btn} aria-label={`Remove test ${i+1}`} onClick={()=>onChange(cases.filter((_,j)=>j!==i))}>✕</button>
    </div>)}</div>
    <button className={btn+" mt-2"} onClick={()=>onChange([...cases,{input:"",expected:"",visibility:"public"}])}>+ Add test case</button>
    <p className="mt-1 text-xs text-muted">Protected cases run only in isolated execution workers in production.</p>
  </div>;
}
