"use client";
import {useNotebookStore} from "../store/notebook-ui.store";
import {ReadingProgress} from "../reading/ReadingProgress";
import {ReadingSession} from "../reading/ReadingSession";
import {ResumeReading} from "../reading/ResumeReading";
export function NotebookStatusBar(){
 const toast=useNotebookStore(s=>s.toast);
 return <div className="flex flex-wrap items-center gap-4 border-t border-border bg-surface px-4 py-2 text-xs text-muted">
  <ReadingProgress/><ReadingSession/><ResumeReading/>
  {toast&&<span className="ml-auto rounded-lg bg-pill px-3 py-1 font-medium text-primary-strong" role="status">{toast}</span>}</div>}
