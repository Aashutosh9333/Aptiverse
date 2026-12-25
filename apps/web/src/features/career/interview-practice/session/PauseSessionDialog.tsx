"use client";
import { useInterviewStore } from "../store/interview-ui.store";
import { btnGhost, btnPrimary, Dialog } from "../components/interview-ui";

export function PauseSessionDialog() {
  const { pauseOpen, setFlag, setPaused, pauseAndExit, session, busy } = useInterviewStore();
  if (!pauseOpen) return null;
  return (
    <Dialog title="Pause interview?" onClose={() => setFlag("pauseOpen", false)}>
      <p className="text-sm text-muted">{session?.live ? "The server timer pauses and your autosaved answers stay on your account. You can resume from Continue Your Preparation." : "The timer stops and your answers stay saved in this demo session. You can resume from Continue Your Preparation."}</p>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button className={btnGhost} onClick={() => setFlag("pauseOpen", false)}>Keep Going</button>
        <button className={btnGhost} disabled={Boolean(busy)} onClick={() => { setPaused(true); setFlag("pauseOpen", false); }}>Pause Here</button>
        <button className={btnPrimary} disabled={Boolean(busy)} onClick={pauseAndExit}>Pause &amp; Exit</button>
      </div>
    </Dialog>
  );
}
