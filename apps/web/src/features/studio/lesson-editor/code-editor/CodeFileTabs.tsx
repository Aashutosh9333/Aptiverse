"use client";
export default function CodeFileTabs({title}:{title:string}){
  return <div className="flex gap-1"><span className="rounded-t-[8px] bg-code-surface px-3 py-1.5 font-mono text-xs text-white">{title}</span></div>;
}
