"use client";
import { Archive, Copy, Eye, MoreHorizontal, Pencil, RotateCcw } from "lucide-react";
import { useState } from "react";
import { useCurriculumStore } from "../store/curriculum-ui.store";
import type { LearningPath } from "../types/curriculum.types";
export function LearningPathActions({ path }: { path: LearningPath }) {
  const s = useCurriculumStore();
  const [open, setOpen] = useState(false);
  const item = "flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-ink hover:bg-surface-subtle";
  return (
    <div className="relative">
      <button aria-label={`Actions for ${path.title}`} onClick={(e) => { e.stopPropagation(); setOpen(!open); }}
        className="rounded-lg p-1.5 text-muted hover:bg-surface-subtle"><MoreHorizontal size={17} /></button>
      {open && (
        <div className="absolute right-0 z-20 w-52 rounded-xl border border-border bg-surface py-1 shadow-xl" onClick={(e) => e.stopPropagation()}>
          <button className={item} onClick={() => { s.set({ selectedPathId: path.id, drawer: "edit-path" }); setOpen(false); }}><Pencil size={15} /> Edit Details</button>
          <button className={item} onClick={() => { s.set({ selectedPathId: path.id, dialog: "preview" }); setOpen(false); }}><Eye size={15} /> Learner Preview</button>
          <button className={item} onClick={() => { s.set({ selectedPathId: path.id, dialog: "duplicate" }); setOpen(false); }}><Copy size={15} /> Duplicate</button>
          {path.archived
            ? <button className={item} onClick={() => { s.updatePath(path.id, { archived: false, status: "Draft" }); setOpen(false); }}><RotateCcw size={15} /> Restore</button>
            : <button className={item} onClick={() => { s.set({ selectedPathId: path.id, dialog: "archive" }); setOpen(false); }}><Archive size={15} /> Archive</button>}
        </div>
      )}
    </div>
  );
}
