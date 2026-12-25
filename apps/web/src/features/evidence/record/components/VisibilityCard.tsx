import { Lock } from "lucide-react";
import { VISIBILITY_OPTIONS } from "../data/record.mock";
import type { EvidenceVisibility } from "../types/record.types";

interface VisibilityCardProps {
  visibility: EvidenceVisibility;
  inPortfolio: boolean;
  onVisibilityChange: (visibility: EvidenceVisibility) => void;
  onTogglePortfolio: () => void;
}

/**
 * P12 right rail: Private/Shared/Public visibility + portfolio status.
 * Visibility never affects evidence validity; share links are revocable
 * (store-backed revoke lives in the LiveEvidence panel above).
 */
export function VisibilityCard({ visibility, inPortfolio, onVisibilityChange, onTogglePortfolio }: VisibilityCardProps) {
  const selected = VISIBILITY_OPTIONS.find((option) => option.label === visibility);
  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display font-bold">Evidence Visibility</h2>
        <span className="flex items-center gap-1 text-xs font-bold text-muted"><Lock size={13} />{visibility}</span>
      </div>
      <div className="mt-3 space-y-2">
        {VISIBILITY_OPTIONS.map(({ label, description }) => (
          <button key={label} onClick={() => onVisibilityChange(label)}
            className={`w-full rounded-xl border p-3.5 text-left ${visibility === label ? "border-primary bg-pill/60" : "border-border hover:border-primary/50"}`}>
            <b className="text-sm">{label}</b>
            <span className="mt-0.5 block text-xs text-muted">{description}</span>
          </button>
        ))}
      </div>
      <label className="mt-3 flex cursor-pointer items-center gap-2.5 text-sm font-medium">
        <input type="checkbox" checked={inPortfolio} onChange={onTogglePortfolio}
          className="h-4 w-4 accent-[#4A58E8]" />
        Add evidence to my portfolio
      </label>
      <dl className="mt-4 space-y-2 border-t border-border pt-3 text-sm">
        <div className="flex justify-between"><dt className="text-muted">Portfolio status</dt><dd className="font-semibold">{inPortfolio ? "Added" : "Not added"}</dd></div>
        <div className="flex justify-between"><dt className="text-muted">Evidence validity</dt><dd className="font-semibold text-success-strong">Active</dd></div>
      </dl>
      <p className="mt-3 text-xs leading-relaxed text-muted">
        {selected?.note}
        {" "}Visibility never affects evidence validity.
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button className="rounded-[10px] border border-border py-2.5 text-sm font-semibold hover:border-primary">Manage Visibility</button>
        <button className="rounded-[10px] border border-border py-2.5 text-sm font-semibold hover:border-primary">Share Evidence</button>
      </div>
    </section>
  );
}
