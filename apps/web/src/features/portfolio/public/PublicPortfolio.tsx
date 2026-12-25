"use client";
import Link from "next/link";
import { PortfolioRenderer } from "../shared/components/PortfolioRenderer";
import { usePublicPortfolio } from "./hooks/usePublicPortfolio";
import { publicPortfolioApi } from "./services/publicPortfolio.api";
import type { PortfolioData, PublicPortfolioState } from "./types/publicPortfolio.types";
import { PublicPortfolioLayout } from "./components/PublicPortfolioLayout";
import { DeveloperProfileHero } from "./components/DeveloperProfileHero";
import { PortfolioAchievementMetrics } from "./components/PortfolioAchievementMetrics";
import { PublicPortfolioSidebar } from "./components/PublicPortfolioSidebar";
import { AboutSection } from "./sections/AboutSection";
import { FeaturedProjectsSection } from "./sections/FeaturedProjectsSection";
import { EngineeringEvidenceSection } from "./sections/EngineeringEvidenceSection";
import { ContributionsSection } from "./sections/ContributionsSection";
import { ExperienceSection } from "./sections/ExperienceSection";
import { EducationSection } from "./sections/EducationSection";
import { CertificationsSection } from "./sections/CertificationsSection";
import { PublicProjectDetailDrawer } from "./drawers/PublicProjectDetailDrawer";
import { ResumePreviewDialog } from "./dialogs/ResumePreviewDialog";
import { ContactDeveloperDialog } from "./dialogs/ContactDeveloperDialog";
import { SharePortfolioDialog } from "./dialogs/SharePortfolioDialog";
import { ReportPortfolioDialog } from "./dialogs/ReportPortfolioDialog";
import { PrivatePortfolioState } from "./states/PrivatePortfolioState";
import { UnpublishedPortfolioState } from "./states/UnpublishedPortfolioState";
import { PortfolioNotFound } from "./states/PortfolioNotFound";

// P19 Public Portfolio — real published data only (B04). SSR initial data
// comes from the page; TanStack Query refreshes it client-side.
export function PublicPortfolio({
  handle,
  initialData,
  initialState,
}: {
  handle: string;
  initialData?: PortfolioData | null;
  initialState?: PublicPortfolioState;
}) {
  const {
    data, state, visibleSections, drawerProject, setDrawerProject,
    dialog, setDialog, msg, setMsg, closeDialog, refetch,
  } = usePublicPortfolio(handle, initialData, initialState);

  if (state === "private") return <PrivatePortfolioState />;
  if (state === "unpublished") return <UnpublishedPortfolioState />;
  if (state === "not-found") return <PortfolioNotFound />;
  if (state === "loading" || !data) {
    return (
      <main id="main-content" className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center px-4 text-center" aria-busy="true">
        <p className="text-sm text-muted">
          {state === "error" ? "Could not load this portfolio." : "Loading portfolio…"}
        </p>
        {state === "error" ? (
          <button
            onClick={() => void refetch()}
            className="mt-4 rounded-[10px] bg-primary-filled px-5 py-2.5 font-semibold text-white"
          >
            Retry
          </button>
        ) : null}
      </main>
    );
  }

  const firstName = data.profile.name.split(" ")[0];
  const linkedIn = data.profile.links.find((l) =>
    l.href.toLowerCase().includes("linkedin.com"),
  );
  return (
    <PublicPortfolioLayout
      handle={handle} name={data.profile.name} headline={data.profile.headline}
      onShare={() => setDialog("share")} onContact={() => setDialog("contact")}
      onReport={() => setDialog("report")}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Link href={`/inbox?compose=${encodeURIComponent(handle)}`} className="rounded-[10px] border border-border bg-surface px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-subtle">
          Message on Aptiverse
        </Link>
        <span className="text-xs text-muted">Signed-in messaging; their preferences/request rules apply. The contact form stays available below.</span>
      </div>
      {msg ? <p role="status" className="text-sm font-medium text-primary-strong">{msg}</p> : null}
      <DeveloperProfileHero
        profile={data.profile} handle={handle}
        onContact={() => setDialog("contact")} onResume={() => setDialog("resume")}
      />
      <PortfolioAchievementMetrics metrics={data.metrics} />
      <div className="grid items-start gap-5 lg:grid-cols-[2fr_1fr]">
        <PortfolioRenderer
          template={data.template} visibleSections={visibleSections}
          sections={{
            about: <AboutSection about={data.about} focusTags={data.focusTags} />,
            projects: (
              <FeaturedProjectsSection
                projects={data.projects}
                onViewProject={(p) => {
                  setDrawerProject(p);
                  void publicPortfolioApi.recordInteraction(handle, "project_click");
                }}
              />
            ),
            evidence: <EngineeringEvidenceSection evidence={data.evidence} />,
            contributions: <ContributionsSection contributions={data.contributions} />,
            experience: <ExperienceSection experience={data.experience} />,
            education: <EducationSection education={data.education} />,
            certifications: <CertificationsSection certifications={data.certifications} />,
          }}
        />
        <PublicPortfolioSidebar
          data={data}
          onResume={() => setDialog("resume")}
          onDownloadResume={() => {
            if (data.resume) {
              void publicPortfolioApi.recordInteraction(handle, "resume_click");
              window.open(data.resume.url, "_blank", "noopener");
            }
          }}
          onContact={() => setDialog("contact")}
          onLinkedIn={() => {
            if (linkedIn) window.open(linkedIn.href, "_blank", "noopener");
            else setMsg("No LinkedIn link on this portfolio.");
          }}
        />
      </div>

      <PublicProjectDetailDrawer project={drawerProject} onClose={() => setDrawerProject(null)} />
      {dialog === "resume" ? <ResumePreviewDialog data={data} onClose={closeDialog} /> : null}
      {dialog === "contact" ? (
        <ContactDeveloperDialog
          firstName={firstName}
          allowContact={data.profile.allowContact}
          contactEmail={data.profile.contactEmail}
          onClose={closeDialog}
          onSend={async (body) => {
            await publicPortfolioApi.contact(handle, body);
            void publicPortfolioApi.recordInteraction(handle, "contact_click");
            setMsg(`Message sent to ${firstName}.`);
            closeDialog();
          }}
        />
      ) : null}
      {dialog === "share" ? (
        <SharePortfolioDialog
          handle={handle}
          visibility={data.visibility}
          onClose={closeDialog}
          onCopy={async () => {
            const url = `${window.location.origin}/p/${handle}`;
            try {
              await navigator.clipboard.writeText(url);
              setMsg(`Copied ${url}`);
            } catch {
              setMsg(`Share link: ${url}`);
            }
            void publicPortfolioApi.recordInteraction(handle, "share_click");
            closeDialog();
          }}
        />
      ) : null}
      {dialog === "report" ? (
        <ReportPortfolioDialog
          onClose={closeDialog}
          onSubmit={async (reason) => {
            try {
              await publicPortfolioApi.report(handle, reason);
              setMsg("Report submitted for moderation.");
            } catch {
              setMsg("Could not submit the report. Please retry.");
            }
            closeDialog();
          }}
        />
      ) : null}
    </PublicPortfolioLayout>
  );
}
