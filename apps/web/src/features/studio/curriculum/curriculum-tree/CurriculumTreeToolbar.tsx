"use client";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useCurriculumStore } from "../store/curriculum-ui.store";
import { CurriculumReorder } from "./CurriculumReorder";
export function CurriculumTreeToolbar() {
  const s = useCurriculumStore();
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  return (
    <div className="flex flex-wrap items-center gap-2 py-3">
      <button onClick={() => setAdding(!adding)} className="inline-flex items-center gap-1 rounded-lg bg-pill px-2.5 py-1.5 text-xs font-semibold text-primary-strong"><Plus size={13} /> Add Course</button>
      <button onClick={s.expandAll} className="text-xs font-semibold text-muted hover:text-ink">Expand All</button>
      <span className="text-border">·</span>
      <button onClick={s.collapseAll} className="text-xs font-semibold text-muted hover:text-ink">Collapse All</button>
      <span className="text-border">·</span>
      <CurriculumReorder />
      {adding && (
        <span className="flex w-full items-center gap-1">
          <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="New course title"
            className="flex-1 rounded-lg border border-border bg-surface px-2 py-1.5 text-sm text-ink outline-none focus:border-primary"
            onKeyDown={(e) => { if (e.key === "Enter" && title.trim()) { s.addNode(null, "course", title.trim()); setTitle(""); setAdding(false); } }} />
          <button className="rounded-lg bg-primary-filled px-3 py-1.5 text-xs font-semibold text-white"
            onClick={() => { if (title.trim()) { s.addNode(null, "course", title.trim()); setTitle(""); setAdding(false); } }}>Add</button>
        </span>
      )}
    </div>
  );
}
