"use client";
import { Card } from "../components/moderation-ui";
import { CaseProperties } from "./CaseProperties";
import { CaseAssignment } from "./CaseAssignment";
import { CaseCollaborators } from "./CaseCollaborators";
import { ApplicablePolicies } from "./ApplicablePolicies";
import { InvestigationChecklist } from "./InvestigationChecklist";
import { RelatedCases } from "../overview/RelatedCases";
import { DecisionSummary } from "../overview/DecisionSummary";
export function CaseInspector() {
  return (
    <div className="space-y-4">
      <Card title="Case Details">
        <CaseProperties />
        <div className="mt-4 border-t border-border pt-3"><CaseAssignment /></div>
        <div className="mt-3"><CaseCollaborators /></div>
      </Card>
      <ApplicablePolicies />
      <InvestigationChecklist />
      <RelatedCases />
      <DecisionSummary />
    </div>
  );
}
