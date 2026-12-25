"use client";
import { Folder } from "lucide-react";

export function LibraryPageHeader({ onSubmitResource, onMyCollections }: {
  onSubmitResource: () => void;
  onMyCollections: () => void;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">Resource Library</h1>
        <p className="mt-1 text-muted">Discover, save and organize free learning resources from trusted sources across the web.</p>
      </div>
      <div className="flex gap-2">
        <button onClick={onSubmitResource} className="rounded-[10px] border border-border bg-surface px-4 py-2.5 text-sm font-semibold">Submit Resource</button>
        <button onClick={onMyCollections} className="flex items-center gap-2 rounded-[10px] border border-border bg-surface px-4 py-2.5 text-sm font-semibold"><Folder size={16} />My Collections</button>
      </div>
    </div>
  );
}
