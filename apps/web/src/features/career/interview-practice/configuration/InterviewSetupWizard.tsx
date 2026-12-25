"use client";
import { useEffect, useState } from "react";
import { useInterviewStore, defaultConfig } from "../store/interview-ui.store";
import { configSchema } from "../validation/interview.schema";
import type { InterviewConfig } from "../types/interview.types";
import { btnGhost, btnPrimary, Drawer } from "../components/interview-ui";
import { InterviewTypeSelector } from "./InterviewTypeSelector";
import { TargetRoleSelector } from "./TargetRoleSelector";
import { DifficultySelector } from "./DifficultySelector";
import { TopicSelector } from "./TopicSelector";
import { DurationSelector } from "./DurationSelector";
import { InterviewModeSelector } from "./InterviewModeSelector";
import { ContextPermissions } from "./ContextPermissions";
import { ConfigurationSummary } from "./ConfigurationSummary";

const steps = ["Type", "Role & topics", "Format", "Review"];
export function InterviewSetupWizard() {
  const { wizardOpen, wizardType, closeWizard, startSession, showToast, mode, busy, aiStatus, voiceStatus, practiceTypes } = useInterviewStore();
  const live = mode === "live";
  const [step, setStep] = useState(0);
  const [config, setConfig] = useState<InterviewConfig>(defaultConfig);
  const [error, setError] = useState("");
  useEffect(() => {
    if (wizardOpen) { setStep(0); setError(""); setConfig({ ...defaultConfig, type: wizardType ?? defaultConfig.type }); }
  }, [wizardOpen, wizardType]);
  if (!wizardOpen) return null;
  const patch = (p: Partial<InterviewConfig>) => setConfig((c) => ({ ...c, ...p }));
  const next = () => {
    if (step === 1 && config.topics.length === 0) { setError("Pick at least one topic."); return; }
    setError(""); setStep(Math.min(3, step + 1));
  };
  const start = () => {
    const parsed = configSchema.safeParse(config);
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check the configuration."); return; }
    startSession(parsed.data as InterviewConfig);
    if (!live) showToast("Interview session started (demo).");
  };
  return (
    <Drawer title="Configure Mock Interview" onClose={closeWizard} wide>
      <ol className="mb-5 flex gap-2" aria-label="Setup steps">
        {steps.map((s, i) => (
          <li key={s} className={`flex-1 rounded-full px-2 py-1.5 text-center text-xs font-semibold ${i === step ? "bg-primary-filled text-white" : i < step ? "bg-pill text-primary-strong" : "bg-surface-subtle text-muted"}`}>{i + 1}. {s}</li>
        ))}
      </ol>
      <div className="space-y-5">
        {step === 0 ? <InterviewTypeSelector value={config.type} onChange={(type) => patch({ type })} /> : null}
        {step === 1 ? (<>
          <TargetRoleSelector value={config.role} onChange={(role) => patch({ role })} />
          <DifficultySelector value={config.difficulty} onChange={(difficulty) => patch({ difficulty })} />
          <TopicSelector value={config.topics} onChange={(topics) => patch({ topics })} />
        </>) : null}
        {step === 2 ? (<>
          <DurationSelector value={config.durationMin} onChange={(durationMin) => patch({ durationMin })} />
          <InterviewModeSelector mode={config.mode} feedback={config.feedbackMode} onMode={(mode) => patch({ mode })} onFeedback={(feedbackMode) => patch({ feedbackMode })} />
          <ContextPermissions config={config} onContext={(context) => patch({ context })} />
        </>) : null}
        {step === 3 ? <ConfigurationSummary config={config} /> : null}
        {error ? <p className="rounded-[10px] bg-error-soft px-3 py-2 text-sm text-error-strong">{error}</p> : null}
        <div className="flex justify-between gap-2 pt-2">
          <button className={btnGhost} onClick={() => (step === 0 ? closeWizard() : setStep(step - 1))}>{step === 0 ? "Cancel" : "Back"}</button>
          {step < 3
            ? <button className={btnPrimary} onClick={next}>Continue</button>
            : <button className={btnPrimary} disabled={Boolean(busy)} onClick={start}>{busy ?? "Start Interview"}</button>}
        </div>
        <p className="text-xs text-muted">
          {live
            ? `Starting creates a real session on the server; answers autosave as you type.${config.mode === "AI-assisted" && !aiStatus?.available ? ` AI delivery is unavailable${aiStatus?.label ? ` (${aiStatus.label})` : ""} — the session runs self-paced.` : ""}${config.type === "voice" && !voiceStatus?.available ? ` Voice is unavailable${voiceStatus?.label ? ` (${voiceStatus.label})` : ""} — voice answers are simulated and saved as text.` : ""}`
            : "Demo configuration — starting creates a local practice session only."}
        </p>
        {live && step === 0 ? (
          <p className="text-xs text-muted">
            {practiceTypes.filter((t) => t.available !== false).length} of {practiceTypes.length} categories available
            {practiceTypes.some((t) => t.available === false && t.note)
              ? ` · ${practiceTypes.filter((t) => t.available === false && t.note).map((t) => t.note).join(" ")}`
              : ""}
          </p>
        ) : null}
      </div>
    </Drawer>
  );
}
