"use client";
import { useState } from "react";
import { PortfolioDialogShell } from "../components/PortfolioEditorLayout";
import { usePortfolioDraft } from "../hooks/usePortfolioDraft";
import { portfolioApi } from "../services/portfolio.api";

// Edit a showcase project's presentation. Review status is server-derived
// and cannot be edited here.
export function EditProjectDialog() {
  const draft = usePortfolioDraft();
  const project = draft.data?.projects.find((p) => p.id === draft.editingProjectId);
  const [title, setTitle] = useState(project?.title ?? "");
  const [tech, setTech] = useState(project?.tech.join(", ") ?? "");
  const [summary, setSummary] = useState(project?.summary ?? "");
  const close = () => draft.setDialog(null);
  if (!project) return null;
  return (
    <PortfolioDialogShell title="Edit Project" onClose={close}>
      <div className="mt-4 space-y-3">
        <label className="block text-sm font-medium">
          Project title
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5 outline-none focus:border-primary"
          />
        </label>
        <label className="block text-sm font-medium">
          Tech stack (comma separated)
          <input
            value={tech}
            onChange={(e) => setTech(e.target.value)}
            className="mt-1 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5 outline-none focus:border-primary"
          />
        </label>
        <label className="block text-sm font-medium">
          Summary
          <textarea
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            rows={3}
            className="mt-1 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5 outline-none focus:border-primary"
          />
        </label>
        <p className="text-xs text-muted">
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${project.status === "verified" ? "bg-success-soft text-success-strong" : "bg-surface-subtle text-muted"}`}>
            {project.badge}
          </span>{" "}
          Review status cannot be edited here.
        </p>
        <button
          className="text-sm font-semibold text-error"
          onClick={() =>
            void draft
              .run(() => portfolioApi.removeProject(project.id), "Project removed from portfolio (enrollment kept).")
              .then((ok) => { if (ok) close(); })
          }
        >
          Remove from portfolio
        </button>
      </div>
      <button
        disabled={title.trim().length < 2}
        onClick={() =>
          void draft
            .run(
              () =>
                portfolioApi.patchProject(project.id, {
                  title: title.trim(),
                  tech: tech.split(",").map((t) => t.trim()).filter(Boolean),
                  summary: summary.trim(),
                }),
              "Project updated.",
            )
            .then((ok) => { if (ok) close(); })
        }
        className="mt-5 w-full rounded-[10px] bg-primary-filled py-3 font-semibold text-white disabled:opacity-50"
      >
        Save
      </button>
    </PortfolioDialogShell>
  );
}
