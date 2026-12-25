"use client";
import { useQuery } from "@tanstack/react-query";
import { X } from "lucide-react";
import { usePortfolioDraft } from "../hooks/usePortfolioDraft";
import { portfolioApi } from "../services/portfolio.api";

// P18-G Open-Source Contributions (real submissions + external self-reported)
export function ContributionsSection() {
  const draft = usePortfolioDraft();
  const available = useQuery({
    queryKey: ["me-portfolio-contributions-available"],
    queryFn: portfolioApi.contributionsAvailable,
    enabled: Boolean(draft.data),
  });
  if (!draft.data) return null;
  return (
    <div>
      <ul className="space-y-2 text-sm">
        {draft.data.contributions.map((c) => (
          <li key={c.id} className="flex items-center justify-between rounded-xl border border-border px-4 py-3">
            <span>
              {c.title}
              <span className="block text-xs text-muted">
                {c.verification.label} · {c.statusLabel}
                {c.evidenceId ? ` · ${c.evidenceId}` : ""}
              </span>
            </span>
            <button
              aria-label={`Remove ${c.title}`}
              onClick={() => void draft.run(() => portfolioApi.removeContribution(c.id), "Contribution removed (submission kept).")}
              className="text-muted"
            >
              <X size={16} />
            </button>
          </li>
        ))}
        {draft.data.contributions.length === 0 ? (
          <li className="text-sm text-muted">No contributions on your portfolio yet.</li>
        ) : null}
      </ul>
      {available.data?.items.length ? (
        <div className="mt-4">
          <p className="text-sm font-medium">Your Aptiverse contributions</p>
          <ul className="mt-2 space-y-2 text-sm">
            {available.data.items.map((item) => (
              <li key={item.submissionId} className="flex items-center justify-between rounded-xl border border-border px-4 py-3">
                <span>{item.title}<span className="block text-xs text-muted">{item.verified ? "Verified evidence" : item.status}</span></span>
                <button
                  className="font-semibold text-primary"
                  onClick={() => void draft.run(
                    () => portfolioApi.addContribution({ kind: "aptiverse", submissionId: item.submissionId }),
                    `Added ${item.title}.`,
                  )}
                >
                  Add
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
