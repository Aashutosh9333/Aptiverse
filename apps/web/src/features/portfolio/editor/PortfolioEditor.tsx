"use client";
import type { ComponentType } from "react";
import { X } from "lucide-react";
import { PortfolioEditorHeader } from "./components/PortfolioEditorHeader";
import { PortfolioEditorLayout } from "./components/PortfolioEditorLayout";
import { PortfolioLivePreview } from "./components/PortfolioLivePreview";
import { PortfolioOverview } from "./components/PortfolioOverview";
import { AddCertificationDialog } from "./dialogs/AddCertificationDialog";
import { AddEducationDialog } from "./dialogs/AddEducationDialog";
import { AddExperienceDialog } from "./dialogs/AddExperienceDialog";
import { AddSkillDialog } from "./dialogs/AddSkillDialog";
import { EditProjectDialog } from "./dialogs/EditProjectDialog";
import { PublishPortfolioDialog } from "./dialogs/PublishPortfolioDialog";
import { SharePortfolioDialog } from "./dialogs/SharePortfolioDialog";
import { UnpublishPortfolioDialog } from "./dialogs/UnpublishPortfolioDialog";
import { UploadResumeDialog } from "./dialogs/UploadResumeDialog";
import { AppearanceSettingsDrawer } from "./drawers/AppearanceSettingsDrawer";
import { EvidencePickerDrawer } from "./drawers/EvidencePickerDrawer";
import { ProjectPickerDrawer } from "./drawers/ProjectPickerDrawer";
import { VisibilitySettingsDrawer } from "./drawers/VisibilitySettingsDrawer";
import { ApiError } from "@/lib/api";
import { usePortfolioDraft } from "./hooks/usePortfolioDraft";
import { usePortfolioEditor } from "./hooks/usePortfolioEditor";
import { AboutSection } from "./sections/AboutSection";
import { CertificationsSection } from "./sections/CertificationsSection";
import { ContactSection } from "./sections/ContactSection";
import { ContributionsSection } from "./sections/ContributionsSection";
import { EducationSection } from "./sections/EducationSection";
import { EvidenceSection } from "./sections/EvidenceSection";
import { ExperienceSection } from "./sections/ExperienceSection";
import { ProfileSection } from "./sections/ProfileSection";
import { ProjectsSection } from "./sections/ProjectsSection";
import { ResumeLinksSection } from "./sections/ResumeLinksSection";
import { SkillsSection } from "./sections/SkillsSection";
import type { PortfolioSectionName } from "./types/portfolio.types";

// P18 Portfolio Editor — real server state (B04). Guests see a labelled
// sign-in state; there is no sample draft fallback.
const SECTION_COMPONENTS: Record<PortfolioSectionName, ComponentType> = {
  "Profile & Introduction": ProfileSection,
  "About Me": AboutSection,
  "Technical Skills": SkillsSection,
  "Featured Projects": ProjectsSection,
  "Engineering Evidence": EvidenceSection,
  "Open-Source Contributions": ContributionsSection,
  "Work Experience": ExperienceSection,
  Education: EducationSection,
  Certifications: CertificationsSection,
  "Resume & Links": ResumeLinksSection,
  Contact: ContactSection,
};

export function PortfolioEditor() {
  const { section, msg, drawer, dialog, fullPreview, closeFullPreview } = usePortfolioEditor();
  const draft = usePortfolioDraft();
  const ActiveSection = SECTION_COMPONENTS[section];
  const query = draft.query;
  if (query.isLoading) {
    return (
      <div className="mx-auto max-w-[1400px] space-y-4" aria-busy="true">
        <h1 className="font-display text-[28px] font-bold leading-tight">Portfolio Editor</h1>
        <p className="text-sm text-muted">Loading your portfolio…</p>
      </div>
    );
  }
  if (query.error) {
    const unauthorized =
      query.error instanceof ApiError && query.error.status === 401;
    return (
      <div className="mx-auto max-w-[1400px] space-y-4">
        <h1 className="font-display text-[28px] font-bold leading-tight">Portfolio Editor</h1>
        <article className="rounded-2xl border border-border bg-surface p-6">
          <p className="font-display font-bold">
            {unauthorized ? "Sign in to edit your portfolio" : "Could not load your portfolio"}
          </p>
          <p className="mt-1 text-sm text-muted">
            {unauthorized
              ? "Your portfolio draft is private to your account. Sign in to continue — no sample data is shown."
              : query.error instanceof Error
                ? query.error.message
                : "Please retry."}
          </p>
          {!unauthorized ? (
            <button
              onClick={() => void query.refetch()}
              className="mt-4 rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white"
            >
              Retry
            </button>
          ) : null}
        </article>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-[1400px] space-y-4">
      <PortfolioEditorHeader />
      {msg ? (
        <p role="status" className="text-sm font-medium text-primary-strong">{msg}</p>
      ) : null}
      <PortfolioOverview />
      <PortfolioEditorLayout>
        <ActiveSection />
      </PortfolioEditorLayout>

      {fullPreview ? (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-canvas p-4" role="dialog" aria-modal="true" aria-label="Full portfolio preview">
          <div className="mx-auto max-w-3xl">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Full Portfolio Preview</h2>
              <button onClick={closeFullPreview} aria-label="Close preview" className="rounded-[10px] border border-border bg-surface p-2">
                <X size={18} />
              </button>
            </div>
            <PortfolioLivePreview />
          </div>
        </div>
      ) : null}

      {drawer === "projects" ? <ProjectPickerDrawer /> : null}
      {drawer === "evidence" ? <EvidencePickerDrawer /> : null}
      {drawer === "appearance" ? <AppearanceSettingsDrawer /> : null}
      {drawer === "visibility" ? <VisibilitySettingsDrawer /> : null}

      {dialog === "skill" ? <AddSkillDialog /> : null}
      {dialog === "experience" ? <AddExperienceDialog /> : null}
      {dialog === "education" ? <AddEducationDialog /> : null}
      {dialog === "cert" ? <AddCertificationDialog /> : null}
      {dialog === "edit-project" ? <EditProjectDialog /> : null}
      {dialog === "resume" ? <UploadResumeDialog /> : null}
      {dialog === "publish" ? <PublishPortfolioDialog /> : null}
      {dialog === "share" ? <SharePortfolioDialog /> : null}
      {dialog === "unpublish" ? <UnpublishPortfolioDialog /> : null}
    </div>
  );
}
