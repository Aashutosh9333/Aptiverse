"use client";
import { btn, btnPrimary, input, Drawer, Field } from "../components/career-ui";
import { useState } from "react";
import { PlanTemplateSelector } from "./PlanTemplateSelector";
import { usePrep } from "../store/preparation-ui.store";
import { useCareerMutations } from "../hooks/useCareer";

export function PreparationPlanWizard() {
  const set = usePrep((s) => s.set);
  const roleOptions = usePrep((s) => s.roleOptions);
  const { selectRole, live } = useCareerMutations();
  const [step, setStep] = useState(1);
  const [days, setDays] = useState(90);
  const [roleId, setRoleId] = useState("");
  const [hours, setHours] = useState(3);
  const effectiveRoleId = roleId || roleOptions[0]?.id || "";
  const roleTitle =
    roleOptions.find((r) => r.id === effectiveRoleId)?.title ?? "";
  return (
    <Drawer title="Create Preparation Plan" onClose={() => set({ overlay: null })}>
      <p className="mb-3 text-sm text-muted">
        Step {step} of 3 · {["Choose template", "Target role", "Review"][step - 1]}
      </p>
      {step === 1 && <PlanTemplateSelector value={days} onChange={setDays} />}
      {step === 2 && (
        <div className="space-y-3">
          <Field label="Target role">
            <select
              className={input} value={effectiveRoleId}
              onChange={(e) => setRoleId(e.target.value)}
            >
              {roleOptions.map((r) => (
                <option key={r.id} value={r.id}>{r.title}</option>
              ))}
            </select>
          </Field>
          <Field label="Daily hours">
            <input
              type="number" step="0.5" className={input} value={hours}
              onChange={(e) => setHours(Number(e.target.value))}
            />
          </Field>
        </div>
      )}
      {step === 3 && (
        <div className="rounded-xl bg-surface-subtle p-4 text-sm text-ink">
          <p><b>{days}-day plan</b> for {roleTitle}</p>
          <p className="mt-1 text-muted">
            {hours}h/day · weekly milestones ·{" "}
            {live
              ? "creates your career goal; generate the roadmap from your skill gaps next."
              : "daily tasks generated from skill gaps (demo)."}
          </p>
        </div>
      )}
      <div className="mt-4 flex gap-2">
        {step > 1 && <button className={btn} onClick={() => setStep(step - 1)}>Back</button>}
        {step < 3 ? (
          <button className={btnPrimary} onClick={() => setStep(step + 1)}>Continue</button>
        ) : (
          <button
            className={btnPrimary}
            onClick={() => {
              if (live) {
                selectRole(effectiveRoleId, days, Math.round(hours * 7));
              } else {
                set({
                  planDays: days, role: roleTitle, overlay: null,
                  toast: `${days}-day plan created (demo).`,
                });
              }
            }}
          >
            Create Plan
          </button>
        )}
      </div>
    </Drawer>
  );
}
