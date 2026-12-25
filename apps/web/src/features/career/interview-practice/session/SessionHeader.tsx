"use client";
import { Pause, Play, X } from "lucide-react";
import { useInterviewStore } from "../store/interview-ui.store";
import { Badge, btnGhost } from "../components/interview-ui";
import { SessionTimer } from "./SessionTimer";

export function SessionHeader() {
  const { session, setFlag, setPaused, saveState, busy } = useInterviewStore();
  if (!session) return null;
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="font-display text-xl font-bold text-ink">{session.title}</h2>
        <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted">
          <span className="font-mono">{session.id}</span><Badge>{session.config.difficulty}</Badge>
          <Badge>{session.live && session.config.mode === "AI-assisted" ? "Self-paced" : session.config.mode}</Badge>
          {session.paused ? <Badge tone="warning">Paused</Badge> : null}
          {session.live ? (
            <span role="status" className={saveState === "error" ? "font-medium text-error-strong" : "text-muted"}>
              {saveState === "saving" ? "Saving…" : saveState === "saved" ? "All answers saved" : saveState === "error" ? "Save failed — keep typing to retry" : ""}
            </span>
          ) : null}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <SessionTimer />
        {session.paused
          ? <button className={btnGhost} disabled={Boolean(busy)} onClick={() => setPaused(false)}><Play size={15} />Resume</button>
          : <button className={btnGhost} disabled={Boolean(busy)} onClick={() => setFlag("pauseOpen", true)}><Pause size={15} />Pause</button>}
        <button className={btnGhost} disabled={Boolean(busy)} onClick={() => setFlag("endOpen", true)}><X size={15} />End Interview</button>
      </div>
    </div>
  );
}
