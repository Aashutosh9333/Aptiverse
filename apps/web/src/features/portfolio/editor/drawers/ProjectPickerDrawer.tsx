"use client";
import { useQuery } from "@tanstack/react-query";
import { PortfolioDrawerShell } from "../components/PortfolioEditorLayout";
import { usePortfolioDraft } from "../hooks/usePortfolioDraft";
import { portfolioApi } from "../services/portfolio.api";

// P18-M Import Projects drawer (own enrollments; status stays derived)
export function ProjectPickerDrawer() {
  const draft = usePortfolioDraft();
  const available = useQuery({
    queryKey: ["me-portfolio-projects-available"],
    queryFn: portfolioApi.projectsAvailable,
    enabled: Boolean(draft.data),
  });
  return (
    <PortfolioDrawerShell title="Import Projects" onClose={() => draft.setDrawer(null)}>
      <ul className="mt-4 space-y-2 text-sm">
        {(available.data?.items ?? []).map((p) => (
          <li key={p.projectEnrollmentId} className="flex items-center justify-between rounded-xl border border-border px-4 py-3">
            <span>
              {p.title}
              <span className="block text-xs text-muted">{p.badge}</span>
            </span>
            <button
              className="font-semibold text-primary"
              onClick={() =>
                void draft.run(
                  () => portfolioApi.addProject({
                    kind: "aptiverse",
                    projectEnrollmentId: p.projectEnrollmentId,
                    featured: true,
                  }),
                  `Imported ${p.title}.`,
                )
              }
            >
              Import
            </button>
          </li>
        ))}
        {available.data && available.data.items.length === 0 ? (
          <li className="text-muted">No more Aptiverse projects to import. Enroll in a project first.</li>
        ) : null}
      </ul>
    </PortfolioDrawerShell>
  );
}
