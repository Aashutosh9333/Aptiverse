"use client";
import { Plus, X } from "lucide-react";
import { usePortfolioDraft } from "../hooks/usePortfolioDraft";
import { portfolioApi } from "../services/portfolio.api";

// P18-H Experience — structured self-reported records (never presented as verified).
export function ExperienceSection() {
  const draft = usePortfolioDraft();
  if (!draft.data) return null;
  const items = draft.data.experience;
  return (
    <div>
      <ul className="space-y-2">
        {items.map((it) => (
          <li key={it.id} className="flex items-center justify-between rounded-xl border border-border px-4 py-3 text-sm">
            <span>
              {`${String(it.title ?? "")} — ${String(it.organization ?? "")}`}
              <span className="block text-xs text-muted">Self-reported</span>
            </span>
            <button
              aria-label={`Remove ${`${String(it.title ?? "")} — ${String(it.organization ?? "")}`}`}
              onClick={() => void draft.run(() => portfolioApi.removeRecord("experience", it.id), "Record removed.")}
              className="text-muted"
            >
              <X size={16} />
            </button>
          </li>
        ))}
        {items.length === 0 ? <li className="text-sm text-muted">Nothing added yet.</li> : null}
      </ul>
      <button onClick={() => draft.setDialog("experience")} className="mt-3 flex items-center gap-1 text-sm font-semibold text-primary">
        <Plus size={15} /> Add Experience
      </button>
    </div>
  );
}
