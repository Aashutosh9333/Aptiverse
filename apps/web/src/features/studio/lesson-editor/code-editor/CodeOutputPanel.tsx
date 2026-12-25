"use client";
import CodeExecutionStatus from "./CodeExecutionStatus";
export default function CodeOutputPanel({output,running}:{output:string;running:boolean}){
  if(!output&&!running) return null;
  return <div className="border-t border-border bg-surface-subtle p-3">
    <div className="mb-1 flex items-center justify-between"><span className="text-xs font-semibold uppercase tracking-wide text-muted">Output</span><CodeExecutionStatus running={running} hasOutput={!!output}/></div>
    <pre className="whitespace-pre-wrap font-mono text-[13px] text-ink">{output||"…"}</pre>
    <p className="mt-1 text-xs text-muted">Preview run in your browser only. Server code execution is unavailable (B16) — untrusted code never runs in the API process.</p>
  </div>;
}
