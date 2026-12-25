"use client";
import { useState } from "react";
import { ChevronRight, Folder, Plus, Sparkles, Trash2, Upload } from "lucide-react";
import { notebooks, quickNav } from "../data/notes.mock";
import type { WorkspacePane } from "../types/notes.types";
export function NotebookSidebar({ pane, onNewNote }: { pane: WorkspacePane; onNewNote: () => void }) {
  // B18: nav/notebook rows were handler-less buttons; they now carry real
  // local selection state. Import/Settings are disabled until they exist.
  const [selected, setSelected] = useState("JavaScript");
  return (
    <aside className={`${pane === "notebooks" ? "block" : "hidden"} rounded-2xl border border-border bg-surface p-4 xl:sticky xl:top-24 xl:block`}>
            <h1 className="font-display text-lg font-bold">My Workspace</h1>
            <p className="text-sm text-muted">Personal knowledge base</p>
            <button onClick={onNewNote} className="mt-4 flex w-full items-center justify-between rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-strong">
              <span className="flex items-center gap-1.5"><Plus size={16} />New Note</span><ChevronRight size={16} className="rotate-90" />
            </button>
            <nav className="mt-4 space-y-0.5 text-sm">
              {quickNav.map(([label, count, Icon]) => (
                <button key={label} type="button" aria-pressed={selected === label} onClick={() => setSelected(label)} className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 font-medium hover:bg-surface-subtle hover:text-ink ${selected === label ? "bg-pill text-primary-strong" : "text-muted"}`}>
                  <Icon size={17} /><span className="flex-1 text-left">{label}</span><span className="text-xs">{count}</span>
                </button>
              ))}
              <button type="button" aria-pressed={selected === "Trash"} onClick={() => setSelected("Trash")} className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 font-medium hover:bg-surface-subtle hover:text-ink ${selected === "Trash" ? "bg-pill text-primary-strong" : "text-muted"}`}>
                <Trash2 size={17} />Trash
              </button>
            </nav>
            <p className="mt-5 flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Notebooks <Plus size={14} /></p>
            <div className="mt-2 text-sm">
              <p className="flex items-center gap-1.5 px-1 py-1.5 font-semibold"><ChevronRight size={15} className="rotate-90 text-muted" /><Folder size={16} className="text-primary" />Full-Stack Development</p>
              {notebooks.map(([name, count]) => (
                <button key={name} type="button" aria-pressed={selected === name} onClick={() => setSelected(name)} className={`flex w-full items-center justify-between rounded-lg py-1.5 pl-8 pr-2.5 ${selected === name ? "bg-pill font-semibold text-primary-strong" : "text-muted hover:bg-surface-subtle hover:text-ink"}`}>
                  {name}<span className="text-xs">{count}</span>
                </button>
              ))}
              {["Computer Science", "Interview Preparation", "Personal Projects", "Quick Notes"].map((name) => (
                <p key={name} className="flex items-center gap-1.5 px-1 py-1.5 font-medium text-muted"><ChevronRight size={15} /><Folder size={16} />{name}</p>
              ))}
            </div>
            <p className="mt-5 flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Tags <span className="normal-case tracking-normal text-primary">Manage Tags</span></p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {["javascript", "important", "interview", "revision", "backend", "database", "project", "todo"].map((t, i) => (
                <span key={t} className="flex items-center gap-1.5 rounded-full border border-border bg-canvas px-2.5 py-1 text-xs font-medium text-muted">
                  <span className={`h-1.5 w-1.5 rounded-full ${["bg-primary", "bg-error", "bg-accent-purple", "bg-success", "bg-primary-strong", "bg-accent-cyan", "bg-warning", "bg-muted"][i]}`} />{t}
                </span>
              ))}
            </div>
            <div className="mt-5 space-y-0.5 border-t border-border pt-3 text-sm">
              <button type="button" disabled title="Import Notes is not available yet" className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 font-medium text-muted opacity-60"><Upload size={16} />Import Notes</button>
              <button type="button" disabled title="Workspace Settings is not available yet" className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 font-medium text-muted opacity-60"><Sparkles size={16} />Workspace Settings</button>
            </div>
          </aside>
  );
}
