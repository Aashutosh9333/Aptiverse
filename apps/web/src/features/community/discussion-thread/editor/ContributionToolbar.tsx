"use client";
import { Bold, Code, Italic, Link2, List } from "lucide-react";
export function ContributionToolbar({ onInsert }: { onInsert: (snippet: string) => void }) {
  const btn = "rounded-md p-1.5 text-muted hover:bg-surface-subtle hover:text-ink";
  return (
    <div className="flex items-center gap-1 border-b border-border px-2 py-1.5" role="toolbar" aria-label="Formatting">
      <button type="button" className={btn} aria-label="Bold" onClick={() => onInsert("**bold text**")}><Bold size={16} /></button>
      <button type="button" className={btn} aria-label="Italic" onClick={() => onInsert("*italic text*")}><Italic size={16} /></button>
      <button type="button" className={btn} aria-label="Inline code" onClick={() => onInsert("`code`")}><Code size={16} /></button>
      <button type="button" className={btn} aria-label="Link" onClick={() => onInsert("[link text](https://example.com)")}><Link2 size={16} /></button>
      <button type="button" className={btn} aria-label="List" onClick={() => onInsert("\n- First point\n- Second point\n")}><List size={16} /></button>
    </div>
  );
}
