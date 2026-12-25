"use client";
import { useEffect, useState } from "react";
import { useInterviewStore } from "../store/interview-ui.store";
import { privacySchema } from "../validation/interview.schema";
import { btnGhost, btnPrimary, Dialog, input, label } from "./interview-ui";

export function PrivacySettingsDialog() {
  const { privacyOpen, setFlag, privacy, setPrivacy, showToast, mode } = useInterviewStore();
  const [draft, setDraft] = useState(privacy);
  useEffect(() => { if (privacyOpen) setDraft(privacy); }, [privacyOpen, privacy]);
  if (!privacyOpen) return null;
  const row = (key: "recording" | "transcript" | "shareWithMentor", text: string, hint: string) => (
    <label className="flex items-start justify-between gap-3 py-2">
      <span><span className="block text-sm font-medium text-ink">{text}</span><span className="block text-xs text-muted">{hint}</span></span>
      <input type="checkbox" checked={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: e.target.checked })} className="mt-1 h-4 w-4 accent-[var(--primary-filled)]" />
    </label>
  );
  const save = () => {
    const parsed = privacySchema.safeParse(draft);
    if (!parsed.success) return;
    setPrivacy(parsed.data);
    setFlag("privacyOpen", false);
    showToast(mode === "live" ? "Privacy preferences saved on this device." : "Privacy settings saved (demo).");
  };
  return (
    <Dialog title="Privacy & recording settings" onClose={() => setFlag("privacyOpen", false)}>
      <div className="divide-y divide-border">
        {row("recording", "Allow session recording", "Off by default. Peer sessions need consent from everyone.")}
        {row("transcript", "Save voice transcripts", "Used only for your feedback report.")}
        {row("shareWithMentor", "Share reports with my mentor", "Mentors see feedback, never raw recordings.")}
      </div>
      <div className="mt-4">
        <label className={label} htmlFor="retention">Keep practice data for (days)</label>
        <input id="retention" type="number" min={0} max={365} className={input} value={draft.retentionDays}
          onChange={(e) => setDraft({ ...draft, retentionDays: Number(e.target.value) })} />
      </div>
      <p className="mt-3 text-xs text-muted">{mode === "live" ? "Voice recording is unavailable, so nothing is recorded or uploaded. These preferences are stored locally only." : "Demo settings — nothing is recorded or uploaded from this prototype."}</p>
      <div className="mt-5 flex justify-end gap-2">
        <button className={btnGhost} onClick={() => setFlag("privacyOpen", false)}>Cancel</button>
        <button className={btnPrimary} onClick={save}>Save Settings</button>
      </div>
    </Dialog>
  );
}
