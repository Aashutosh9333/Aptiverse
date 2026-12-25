"use client";
import { InstitutionPageHeader } from "../components/InstitutionPageHeader";
import { AcademicSettings } from "./AcademicSettings";
import { BrandingSettings } from "./BrandingSettings";
import { GeneralSettings } from "./GeneralSettings";
import { MembershipSettings } from "./MembershipSettings";
import { PrivacySettings } from "./PrivacySettings";
import { AuditPanel, ResourcesPanel, VerificationPanel } from "../components/LiveInstitutionPanels";
export function InstitutionSettings() {
  return (
    <div className="space-y-5">
      <InstitutionPageHeader title="Institution Settings" subtitle="General, academic, membership, privacy and branding configuration." />
      <GeneralSettings />
      <div className="grid gap-4 lg:grid-cols-2"><AcademicSettings /><MembershipSettings /></div>
      <div className="grid gap-4 lg:grid-cols-2"><PrivacySettings /><BrandingSettings /></div>
      <ResourcesPanel />
      <div className="grid gap-4 lg:grid-cols-2"><VerificationPanel /></div>
      <AuditPanel />
      <p className="text-xs text-muted">Student progress visibility defaults to department scope. Private notes and annotations are never visible to the institution.</p>
    </div>
  );
}
