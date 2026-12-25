"use client";
import { LiveEvidence } from "@/components/mock/LiveJourney";
import { useParams } from "next/navigation";
import { AcceptedBanner } from "./components/AcceptedBanner";
import { ArtifactsSection } from "./components/ArtifactsSection";
import { ContributionJourney } from "./components/ContributionJourney";
import { ContributionSection } from "./components/ContributionSection";
import { CriteriaTableSection } from "./components/CriteriaTableSection";
import { EvidenceDetailsCard } from "./components/EvidenceDetailsCard";
import { EvidenceHeader } from "./components/EvidenceHeader";
import { EvidenceIntegrityCard } from "./components/EvidenceIntegrityCard";
import { EvidenceMetrics } from "./components/EvidenceMetrics";
import { EvidenceOwnerCard } from "./components/EvidenceOwnerCard";
import { EvidenceTabs } from "./components/EvidenceTabs";
import { EvidenceTopBar } from "./components/EvidenceTopBar";
import { ImplementationPreview } from "./components/ImplementationPreview";
import { RealEvidencePanel } from "./components/RealEvidencePanel";
import { ReviewerAssessment } from "./components/ReviewerAssessment";
import { ShowcaseCard } from "./components/ShowcaseCard";
import { SkillsSection } from "./components/SkillsSection";
import { SourceRepositoryCard } from "./components/SourceRepositoryCard";
import { TechnicalDecisionsSection } from "./components/TechnicalDecisionsSection";
import { VisibilityCard } from "./components/VisibilityCard";
import { IMPLEMENTATION_CODE } from "./data/record.mock";
import { useEvidenceRecord } from "./hooks/useEvidenceRecord";

// P12 Evidence Record — illustrative EVD-1042, private by default.
// Composition only: LiveEvidence (store-backed visibility/portfolio/
// revoke/export JSON) on top, sample record sections in components/,
// state in hooks/useEvidenceRecord, fixture in data/record.mock.
export function EvidenceRecord() {
  const params = useParams();
  const evidenceId = String(params.evidenceId ?? "evd-1042").toUpperCase();
  const record = useEvidenceRecord();

  return (
    <div>
      <LiveEvidence evidenceId={evidenceId} />
      <RealEvidencePanel evidenceId={evidenceId} />
      <EvidenceTopBar inPortfolio={record.inPortfolio} onTogglePortfolio={record.togglePortfolio} />
      <EvidenceHeader evidenceId={evidenceId} />
      <AcceptedBanner />
      <EvidenceMetrics />
      <EvidenceTabs tab={record.tab} onTabChange={record.setTab} />

      <div className="mt-6 grid items-start gap-5 xl:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-5">
          <ContributionSection />
          <SkillsSection />
          <TechnicalDecisionsSection />
          <CriteriaTableSection />
          <ArtifactsSection />
          <ImplementationPreview copied={record.copied} onCopyCode={() => record.copyText(IMPLEMENTATION_CODE)} />
          <ReviewerAssessment />
          <ContributionJourney evidenceId={evidenceId} />
        </div>

        <aside className="space-y-4 xl:sticky xl:top-24">
          <EvidenceDetailsCard
            evidenceId={evidenceId}
            copied={record.copied}
            onCopyId={() => record.copyText(evidenceId)}
          />
          <EvidenceOwnerCard />
          <ShowcaseCard inPortfolio={record.inPortfolio} onTogglePortfolio={record.togglePortfolio} />
          <VisibilityCard
            visibility={record.visibility}
            inPortfolio={record.inPortfolio}
            onVisibilityChange={record.setVisibility}
            onTogglePortfolio={record.togglePortfolio}
          />
          <SourceRepositoryCard />
          <EvidenceIntegrityCard />
        </aside>
      </div>
    </div>
  );
}
