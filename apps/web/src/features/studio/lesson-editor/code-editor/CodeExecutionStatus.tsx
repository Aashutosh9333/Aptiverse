"use client";
export default function CodeExecutionStatus({running,hasOutput}:{running:boolean;hasOutput:boolean}){
  return <span className="text-xs text-muted">{running?"Running in this browser tab…":hasOutput?"Finished (browser preview run)":"Not run yet"}</span>;
}
