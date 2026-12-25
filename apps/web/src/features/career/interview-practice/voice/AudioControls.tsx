"use client";
import { Mic, Square } from "lucide-react";
import { btnGhost, btnPrimary } from "../components/interview-ui";

export function AudioControls({ recording, onToggle }: { recording: boolean; onToggle: () => void }) {
  return recording
    ? <button className={btnGhost} onClick={onToggle}><Square size={15} />Stop Answer</button>
    : <button className={btnPrimary} onClick={onToggle}><Mic size={15} />Start Speaking</button>;
}
