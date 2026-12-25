"use client";
import type { ReviewComment } from "../types/lesson.types";
import BlockComment from "./BlockComment";
export default function CommentThread({blockTitle,comments,onResolve}:{blockTitle:string;comments:ReviewComment[];onResolve:(id:string)=>void}){
  return <div><p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">{blockTitle}</p>
    <div className="space-y-2">{comments.map(c=><BlockComment key={c.id} comment={c} onResolve={()=>onResolve(c.id)}/>)}</div></div>;
}
