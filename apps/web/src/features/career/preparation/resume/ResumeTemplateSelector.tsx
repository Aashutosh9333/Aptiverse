"use client";
import { Modal } from "../components/career-ui";
import { useResumeStore } from "../store/resume-editor.store";
import { usePrep } from "../store/preparation-ui.store";
import { useCareerMutations } from "../hooks/useCareer";

const DEMO_TEMPLATES = [
  { slug: "classic-ats", name: "Classic ATS", description: "Single column, parser-safe headings" },
  { slug: "modern-two-column", name: "Modern Two-Column", description: "Sidebar skills, visual hierarchy" },
  { slug: "compact-engineer", name: "Compact Engineer", description: "Dense one-page engineering format" },
  { slug: "portfolio-linked", name: "Portfolio-Linked", description: "Links evidence and portfolio prominently" },
];

export function ResumeTemplateSelector() {
  const resume = useResumeStore((s) => s.resume);
  const templateSlug = useResumeStore((s) => s.templateSlug);
  const set = usePrep((s) => s.set);
  const templates = usePrep((s) => s.templates);
  const { setTemplate, live } = useCareerMutations();
  const list = live
    ? templates.map((t) => ({
        slug: t.slug, name: t.name,
        description: `${t.description}${t.atsFriendly ? " · ATS-friendly" : ""} · ${t.columns} column(s)`,
      }))
    : DEMO_TEMPLATES;
  return (
    <Modal title="Resume Templates" onClose={() => set({ overlay: null })}>
      <div className="grid gap-2 sm:grid-cols-2">
        {list.length === 0 && (
          <p className="text-sm text-muted">No templates available yet.</p>
        )}
        {list.map((t) => {
          const active = live ? templateSlug === t.slug : resume.template === t.name;
          return (
            <button
              key={t.slug}
              onClick={() => {
                setTemplate(t.slug, t.name);
                if (live) set({ overlay: null });
              }}
              className={
                "rounded-xl border p-4 text-left " +
                (active ? "border-primary bg-pill" : "border-border hover:bg-surface-subtle")
              }
            >
              <span className="block font-semibold text-ink">{t.name}</span>
              <span className="text-xs text-muted">{t.description}</span>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
