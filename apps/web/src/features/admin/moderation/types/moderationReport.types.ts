export interface ModerationReport {
  id: string; reporterAlias: string; time: string; reason: string;
  attachments: number; status: "Received" | "Linked" | "Duplicate";
  description: string; channel: string;
}
export interface ReportedResource {
  kind: string; title: string; resourceId: string; status: string;
  organization: string; organizationId: string; organizationVerified: boolean;
  location: string; workMode: string; employmentType: string; level: string;
  compensation: string; publishedAt: string; applications: number; snapshotAt: string;
  originalFields: { label: string; value: string }[];
  snapshotFields: { label: string; value: string; changed?: boolean }[];
}
