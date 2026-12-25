"use client";
import { useEffect } from "react";
import { ModerationCaseLayout } from "./components/ModerationCaseLayout";
import { ModerationCaseHeader } from "./components/ModerationCaseHeader";
import { InvestigationBanner } from "./components/InvestigationBanner";
import { CaseSummaryStrip } from "./components/CaseSummaryStrip";
import { CaseNavigationTabs } from "./components/CaseNavigationTabs";
import { Btn } from "./components/moderation-ui";
import { CaseOverview } from "./overview/CaseOverview";
import { AssociatedReports } from "./reports/AssociatedReports";
import { ReportDetailsDrawer } from "./reports/ReportDetailsDrawer";
import { EvidenceTable } from "./evidence/EvidenceTable";
import { EvidenceDetailsDrawer } from "./evidence/EvidenceDetailsDrawer";
import { SnapshotComparison } from "./evidence/SnapshotComparison";
import { CaseInspector } from "./inspector/CaseInspector";
import { PolicyViewer } from "./policies/PolicyViewer";
import { CaseTimeline } from "./timeline/CaseTimeline";
import { AuditHistory } from "./timeline/AuditHistory";
import { InternalNotes } from "./notes/InternalNotes";
import { CaseCommunicationHistory } from "./communications/CaseCommunicationHistory";
import { ModerationDecisionDrawer } from "./decisions/ModerationDecisionDrawer";
import { DecisionApproval } from "./decisions/DecisionApproval";
import { DecisionHistory } from "./decisions/DecisionHistory";
import { EnforcementActionDetails } from "./enforcement/EnforcementActionDetails";
import { AppealsPanel } from "./appeals/AppealsPanel";
import { AssignCaseDialog } from "./dialogs/AssignCaseDialog";
import { EscalateCaseDialog } from "./dialogs/EscalateCaseDialog";
import { RequestInformationDialog } from "./dialogs/RequestInformationDialog";
import { MergeCasesDialog } from "./dialogs/MergeCasesDialog";
import { ConfirmDecisionDialog } from "./dialogs/ConfirmDecisionDialog";
import { ResolveCaseDialog } from "./dialogs/ResolveCaseDialog";
import { ReopenCaseDialog } from "./dialogs/ReopenCaseDialog";
import { CaseConflictDialog } from "./dialogs/CaseConflictDialog";
import { RelatedCaseSearchDrawer } from "./dialogs/RelatedCaseSearchDrawer";
import { useModerationStore } from "./store/moderation-ui.store";

export function ModerationCasePage({ reportId }: { reportId: string }) {
  const tab = useModerationStore((s) => s.tab);
  const message = useModerationStore((s) => s.message);
  const clearMessage = useModerationStore((s) => s.clearMessage);
  const openDialog = useModerationStore((s) => s.openDialog);
  const status = useModerationStore((s) => s.caseData.status);
  const gate = useModerationStore((s) => s.gate);
  const gateMessage = useModerationStore((s) => s.gateMessage);
  const load = useModerationStore((s) => s.load);
  // Route id may be a case id/publicId. Report ids resolve via queue links.
  useEffect(() => { void load(reportId); }, [load, reportId]);
  if (gate !== "ready") {
    return (
      <div className="rounded-2xl border border-border bg-surface p-6" role="status">
        <h2 className="font-display text-xl font-bold text-ink">
          {gate === "loading" ? "Loading moderation case…"
            : gate === "unauthorized" ? "Sign in required"
            : gate === "forbidden" ? "Moderation access required"
            : gate === "notfound" ? "Case not found"
            : "Could not load this case"}
        </h2>
        <p className="mt-2 text-sm text-muted">
          {gate === "loading" ? "Fetching the case from the server."
            : gate === "unauthorized" ? "Sign in with a moderator or admin account."
            : gate === "forbidden" ? "Your platform role cannot open investigations. Access is server-enforced."
            : gate === "notfound" ? "No moderation case exists for this link. Open one from the moderation queue."
            : gateMessage ?? "Please retry."}
        </p>
        {gate === "error" ? (
          <button onClick={() => void load(reportId)}
            className="mt-4 rounded-[10px] bg-primary px-4 py-2 text-sm font-semibold text-white">
            Retry
          </button>
        ) : null}
      </div>
    );
  }

  const main = (
    <>
      {message ? (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-success-soft p-3.5 text-sm text-success-strong" role="status">
          <span>{message}</span>
          <button className="font-semibold hover:underline" onClick={clearMessage}>Dismiss</button>
        </div>
      ) : null}
      {tab === "Overview" ? <CaseOverview /> : null}
      {tab === "Reports" ? <AssociatedReports /> : null}
      {tab === "Evidence" ? <EvidenceTable /> : null}
      {tab === "Timeline" ? <CaseTimeline /> : null}
      {tab === "Internal Notes" ? <InternalNotes /> : null}
      {tab === "Decision" ? (
        <div className="space-y-4">
          <DecisionApproval />
          <DecisionHistory />
          <EnforcementActionDetails />
          <CaseCommunicationHistory />
          <div className="flex flex-wrap gap-2">
            <Btn variant="primary" onClick={() => openDialog("decision")}>Record Decision</Btn>
            <Btn onClick={() => openDialog("info")}>Request Information</Btn>
            <Btn onClick={() => openDialog("restriction")}>Temporary Restriction</Btn>
            {status === "Resolved" || status === "Decision Recorded"
              ? <Btn onClick={() => openDialog("reopen")}>Reopen Case</Btn>
              : <Btn onClick={() => openDialog("resolve")}>Resolve Case</Btn>}
          </div>
        </div>
      ) : null}
      {tab === "Appeals" ? <AppealsPanel /> : null}
      {tab === "Audit" ? <AuditHistory /> : null}
    </>
  );

  return (
    <>
      <ModerationCaseLayout
        header={<ModerationCaseHeader />}
        banner={<InvestigationBanner />}
        strip={<CaseSummaryStrip />}
        tabs={<CaseNavigationTabs />}
        main={main}
        inspector={<CaseInspector />}
      />
      <ReportDetailsDrawer />
      <EvidenceDetailsDrawer />
      <SnapshotComparison />
      <PolicyViewer />
      <RelatedCaseSearchDrawer />
      <ModerationDecisionDrawer />
      <AssignCaseDialog />
      <EscalateCaseDialog />
      <RequestInformationDialog />
      <MergeCasesDialog />
      <ConfirmDecisionDialog />
      <ResolveCaseDialog />
      <ReopenCaseDialog />
      <CaseConflictDialog />
    </>
  );
}
