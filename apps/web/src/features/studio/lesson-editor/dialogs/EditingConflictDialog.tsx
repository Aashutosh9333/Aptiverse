"use client";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { DialogShell,btn,btnPrimary } from "../components/LessonEditorLayout";
export default function EditingConflictDialog(){
  const s=useLessonEditorStore();
  return <DialogShell title="Editing conflict (demo)" onClose={()=>s.set({dialog:null})}>
    <p className="text-sm text-muted">Simulated conflict: another instructor saved draft {s.doc.meta.version} while you were editing. In production the server version wins until you reload or copy your changes.</p>
    <div className="mt-4 grid gap-3 sm:grid-cols-2 text-sm">
      <div className="rounded-[10px] border border-border p-3"><strong className="text-ink">Your draft</strong><p className="text-muted">{s.doc.blocks.length} blocks · unsaved changes {s.dirty?"yes":"no"}</p></div>
      <div className="rounded-[10px] border border-border p-3"><strong className="text-ink">Server draft</strong><p className="text-muted">Saved 2 minutes ago by Sarah Chen (simulated)</p></div>
    </div>
    <div className="mt-4 flex flex-wrap gap-2">
      <button className={btnPrimary} onClick={()=>{s.set({dialog:null});s.notify("Kept your draft (demo). Reload the server version before publishing.");}}>Keep My Draft</button>
      <button className={btn} onClick={()=>{s.set({dialog:null});s.notify("Reload the page to load the server draft; your browser copy is kept for recovery.");}}>Reload Server Version</button>
    </div>
  </DialogShell>;
}
