"use client";
import type { ContentBlock } from "../types/contentBlock.types";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { btn } from "../components/LessonEditorLayout";
export default function TableBlock({block,readOnly}:{block:ContentBlock;readOnly?:boolean}){
  const update=useLessonEditorStore(s=>s.updateBlock); const rows=block.rows??[];
  const setCell=(r:number,c:number,v:string)=>update(block.id,{rows:rows.map((row,i)=>i===r?row.map((cell,j)=>j===c?v:cell):row)});
  return <div>
    {block.title&&<p className="mb-2 font-semibold text-ink">{block.title}</p>}
    <div className="overflow-x-auto rounded-[10px] border border-border"><table className="w-full text-sm">
      <tbody>{rows.map((row,r)=><tr key={r} className={r===0?"bg-surface-subtle font-semibold":""}>
        {row.map((cell,c)=><td key={c} className="border-b border-border px-3 py-2 text-ink">
          {readOnly?cell:<input aria-label={`Cell ${r+1}-${c+1}`} value={cell} onChange={e=>setCell(r,c,e.target.value)} className="w-full bg-transparent outline-none focus:bg-pill/50"/>}
        </td>)}</tr>)}</tbody></table></div>
    {!readOnly&&<button className={btn+" mt-2"} onClick={()=>update(block.id,{rows:[...rows,Array(rows[0]?.length??2).fill("Value")]})}>+ Add row</button>}
  </div>;
}
