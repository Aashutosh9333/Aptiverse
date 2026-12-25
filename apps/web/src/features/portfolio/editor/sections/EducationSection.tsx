"use client";
import { Plus, X } from "lucide-react";
import { usePortfolioDraft } from "../hooks/usePortfolioDraft";
import { portfolioApi } from "../services/portfolio.api";

// P18-I Education — structured self-reported records (never presented as verified).
export function EducationSection() {
  const draft = usePortfolioDraft();
  if (!draft.data) return null;
  const items = draft.data.education;
  return (
    <div>
      <ul className="space-y-2">
        {items.map((it) => (
          <li key={it.id} className="flex items-center justify-between rounded-xl border border-border px-4 py-3 text-sm">
            <span>
              {`${String(it.degree ?? "")} — ${String(it.institution ?? "")}`}
              <span className="block text-xs text-muted">Self-reported</span>
            </span>
            <button
              aria-label={`Remove ${`${String(it.degree ?? "")} — ${String(it.institution ?? "")}`}`}
              onClick={() => void draft.run(() => portfolioApi.removeRecord("education", it.id), "Record removed.")}
              className="text-muted"
            >
              <X size={16} />
            </button>
          </li>
        ))}
        {items.length === 0 ? <li className="text-sm text-muted">Nothing added yet.</li> : null}
      </ul>
      <button onClick={() => draft.setDialog("education")} className="mt-3 flex items-center gap-1 text-sm font-semibold text-primary">
        <Plus size={15} /> Add Education
      </button>
    </div>
  );
}
