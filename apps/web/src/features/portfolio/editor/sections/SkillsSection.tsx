"use client";
import { Plus } from "lucide-react";
import { PortfolioSkillItem } from "../components/PortfolioSkillItem";
import { usePortfolioDraft } from "../hooks/usePortfolioDraft";
import { portfolioApi } from "../services/portfolio.api";

// P18-D Technical Skills — claimed skills with derived 3-level verification.
export function SkillsSection() {
  const draft = usePortfolioDraft();
  if (!draft.data) return null;
  return (
    <div>
      <p className="mb-3 text-xs text-muted">
        Verification is derived, never self-assigned: <b>Self-reported</b> (your claim) ·{" "}
        <b>Learning-backed</b> (real learning/project activity) ·{" "}
        <b>Verified evidence</b> (accepted reviewer-evaluated work).
      </p>
      <div className="flex flex-wrap gap-2">
        {draft.data.skills.map((s) => (
          <PortfolioSkillItem
            key={s.id}
            skill={s}
            onRemove={(id) =>
              void draft.run(() => portfolioApi.removeSkill(id), `Removed ${s.name}.`)
            }
          />
        ))}
        {draft.data.skills.length === 0 ? (
          <p className="text-sm text-muted">No skills claimed yet.</p>
        ) : null}
      </div>
      {draft.data.derivedSkills.length ? (
        <p className="mt-3 text-xs text-muted">
          Demonstrated but not claimed:{" "}
          {draft.data.derivedSkills
            .map((s) => `${s.name} (${s.verification.label})`)
            .join(", ")}
          . Add them to show them publicly.
        </p>
      ) : null}
      <button onClick={() => draft.setDialog("skill")} className="mt-3 flex items-center gap-1 text-sm font-semibold text-primary">
        <Plus size={15} /> Add Skill
      </button>
    </div>
  );
}
