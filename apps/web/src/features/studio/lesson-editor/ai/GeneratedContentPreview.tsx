"use client";
import type { ContentBlock } from "../types/contentBlock.types";
import ContentBlockRenderer from "../editor/ContentBlockRenderer";
export default function GeneratedContentPreview({blocks}:{blocks:ContentBlock[]}){
  return <div className="space-y-4 rounded-2xl border border-accent-purple/40 bg-pill/30 p-4">
    <p className="text-sm font-semibold text-ink">Generated draft preview <span className="font-normal text-muted">(simulated — review before accepting)</span></p>
    {blocks.map(b=><ContentBlockRenderer key={b.id} block={b} readOnly/>)}
  </div>;
}
