"use client";
import type { ContentBlock } from "../types/contentBlock.types";
export default function ResourceBlock({block}:{block:ContentBlock;readOnly?:boolean}){
  return <div className="rounded-2xl border border-border bg-surface-subtle/60 p-4">
    <a href={block.url} target="_blank" rel="noreferrer" className="font-semibold text-primary-strong hover:underline">🔗 {block.title??"Resource"}</a>
    <p className="mt-1 text-sm text-muted">{block.text}</p>
  </div>;
}
