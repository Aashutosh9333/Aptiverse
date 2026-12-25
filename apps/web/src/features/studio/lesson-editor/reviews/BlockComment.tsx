"use client";
import type { ReviewComment } from "../types/lesson.types";
export default function BlockComment({comment,onResolve}:{comment:ReviewComment;onResolve:()=>void}){
  return <div className={`rounded-[10px] border border-border p-3 ${comment.resolved?"opacity-60":""}`}>
    <p className="text-sm"><strong className="text-ink">{comment.author}</strong> <span className="text-muted">· {comment.role} · {comment.createdAt}</span></p>
    <p className="mt-1 text-sm text-ink">{comment.text}</p>
    <button className="mt-1 text-xs font-medium text-primary-strong hover:underline" onClick={onResolve}>{comment.resolved?"Reopen":"Resolve"}</button>
  </div>;
}
