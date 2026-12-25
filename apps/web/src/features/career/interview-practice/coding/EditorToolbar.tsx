"use client";
import { Play, RotateCcw, Send } from "lucide-react";
import { btnGhost, btnPrimary } from "../components/interview-ui";
import { LanguageSelector } from "./LanguageSelector";

const ext = (language: string) =>
  language.includes("typescript") ? "ts" : language.includes("python") ? "py" : "js";

export function EditorToolbar({ language, onLanguage, onRun, onSubmit, onReset, busy }: {
  language: string; onLanguage: (v: string) => void;
  onRun: () => void; onSubmit?: () => void; onReset: () => void; busy?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-subtle px-3 py-2">
      <span className="font-mono text-xs font-medium text-muted">solution.{ext(language)} · Monaco</span>
      <div className="flex items-center gap-2">
        <LanguageSelector value={language} onChange={onLanguage} />
        <button className={btnGhost} onClick={onReset}><RotateCcw size={14} />Reset</button>
        <button className={btnGhost} disabled={busy} onClick={onRun}><Play size={14} />{busy ? "Running…" : "Run Tests"}</button>
        {onSubmit ? (
          <button className={btnPrimary} disabled={busy} onClick={onSubmit}><Send size={14} />Submit Code</button>
        ) : null}
      </div>
    </div>
  );
}
