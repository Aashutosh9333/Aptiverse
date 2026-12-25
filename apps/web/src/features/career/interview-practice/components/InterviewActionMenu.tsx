"use client";
import { useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { useInterviewStore } from "../store/interview-ui.store";

export function InterviewActionMenu() {
  const [open, setOpen] = useState(false);
  const { setFlag, setDemoState, setTab, mode } = useInterviewStore();
  const item = "block w-full px-4 py-2 text-left text-sm text-ink hover:bg-surface-subtle";
  const act = (fn: () => void) => () => { fn(); setOpen(false); };
  return (
    <div className="relative">
      <button aria-label="More actions" onClick={() => setOpen(!open)} className="rounded-[10px] border border-border bg-surface p-2 text-muted hover:bg-surface-subtle"><MoreHorizontal size={18} /></button>
      {open ? (
        <div className="absolute right-0 z-40 mt-2 w-64 rounded-xl border border-border bg-surface py-2 shadow-lg">
          <button className={item} onClick={act(() => setFlag("privacyOpen", true))}>Privacy &amp; recording settings</button>
          <button className={item} onClick={act(() => setFlag("calendarOpen", true))}>Interview calendar</button>
          <button className={item} onClick={act(() => setFlag("inviteOpen", true))}>Invite a peer</button>
          <button className={item} onClick={act(() => setTab("question-bank"))}>Saved questions</button>
          {mode === "demo" ? (<>
            <div className="my-1 border-t border-border" />
            <p className="px-4 py-1 text-[11px] font-semibold uppercase text-muted">Demo states (labelled)</p>
            <button className={item} onClick={act(() => setDemoState("loading"))}>Simulate loading</button>
            <button className={item} onClick={act(() => setDemoState("empty"))}>Simulate empty</button>
            <button className={item} onClick={act(() => setDemoState("error"))}>Simulate error</button>
          </>) : null}
        </div>
      ) : null}
    </div>
  );
}
