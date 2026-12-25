"use client";
import { Mic } from "lucide-react";
import { btnPrimary } from "../components/interview-ui";

export function MicrophonePermission({ granted, onGrant }: { granted: boolean; onGrant: () => void }) {
  if (granted) return <p className="text-sm text-success-strong">Microphone ready (simulated — no audio is recorded).</p>;
  return (
    <div className="rounded-xl bg-surface-subtle p-4 text-center">
      <Mic className="mx-auto text-primary" size={28} />
      <p className="mt-2 text-sm text-ink">Voice practice needs microphone access.</p>
      <p className="text-xs text-muted">This simulates permission and recording. No audio leaves your device.</p>
      <button className={`${btnPrimary} mt-3`} onClick={onGrant}>Allow Microphone (Simulated)</button>
    </div>
  );
}
