"use client";
import { useState } from "react";
import { Drawer, Btn } from "../components/moderation-ui";
import { InvestigationFindings } from "./InvestigationFindings";
import { ModerationActionSelector } from "./ModerationActionSelector";
import { ActionImpactPreview } from "./ActionImpactPreview";
import { DecisionRationale } from "./DecisionRationale";
import { DecisionReview } from "./DecisionReview";
import { NotificationPreview } from "../communications/NotificationPreview";
import { decisionSchema } from "../validation/moderationDecision.schema";
import { useModerationStore } from "../store/moderation-ui.store";
import type { ModerationAction } from "../types/moderationDecision.types";

const STEPS = ["Findings", "Action", "Rationale & Policies", "Notification Preview", "Review & Confirm"];
export function ModerationDecisionDrawer() {
  const dialog = useModerationStore((s) => s.dialog);
  const close = useModerationStore((s) => s.closeOverlays);
  const policies = useModerationStore((s) => s.policies);
  const recordDecision = useModerationStore((s) => s.recordDecision);
  const [step, setStep] = useState(0);
  const [findings, setFindings] = useState("");
  const [action, setAction] = useState<ModerationAction>("Pause Job Listing");
  const [rationale, setRationale] = useState("");
  const [policyCodes, setPolicyCodes] = useState<string[]>(["HIR-03"]);
  const [error, setError] = useState<string | null>(null);
  if (dialog !== "decision") return null;
  const togglePolicy = (code: string) =>
    setPolicyCodes((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]));
  const confirm = () => {
    const parsed = decisionSchema.safeParse({ findings, action, rationale, policyCodes });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Complete the decision"); return; }
    recordDecision(parsed.data);
    setStep(0); setFindings(""); setRationale("");
  };
  return (
    <Drawer title="Record Moderation Decision" onClose={close} wide>
      <ol className="mb-5 flex flex-wrap gap-1.5">
        {STEPS.map((label, i) => (
          <li key={label} className={`rounded-full px-3 py-1 text-xs font-semibold ${i === step ? "bg-primary-filled text-white" : i < step ? "bg-success-soft text-success-strong" : "bg-surface-subtle text-muted"}`}>
            {i + 1}. {label}
          </li>
        ))}
      </ol>
      <div className="space-y-4">
        {step === 0 ? <InvestigationFindings value={findings} onChange={setFindings} /> : null}
        {step === 1 ? (<><ModerationActionSelector value={action} onChange={setAction} /><ActionImpactPreview action={action} /></>) : null}
        {step === 2 ? (
          <>
            <DecisionRationale value={rationale} onChange={setRationale} />
            <div>
              <p className="mb-1.5 text-sm font-medium text-ink">Applicable policies (versioned)</p>
              <div className="flex flex-wrap gap-2">
                {policies.map((p) => (
                  <button key={p.code} type="button" onClick={() => togglePolicy(p.code)}
                    className={`rounded-full px-3 py-1.5 text-sm font-semibold ${policyCodes.includes(p.code) ? "bg-primary-filled text-white" : "bg-surface-subtle text-muted"}`}>
                    {p.code} {p.version}
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : null}
        {step === 3 ? <NotificationPreview action={action} /> : null}
        {step === 4 ? <DecisionReview findings={findings} action={action} rationale={rationale} policyCodes={policyCodes} /> : null}
        {error ? <p className="text-sm text-error-strong">{error}</p> : null}
        <div className="flex justify-between border-t border-border pt-4">
          <Btn onClick={() => (step === 0 ? close() : setStep(step - 1))}>{step === 0 ? "Cancel" : "Back"}</Btn>
          {step < STEPS.length - 1
            ? <Btn variant="primary" onClick={() => { setError(null); setStep(step + 1); }}>Continue</Btn>
            : <Btn variant="primary" onClick={confirm}>Confirm Decision</Btn>}
        </div>
        <p className="text-xs text-muted">Human-led decision. Nothing is enforced automatically; high-impact actions need independent approval.</p>
      </div>
    </Drawer>
  );
}
