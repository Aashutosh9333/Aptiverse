import type { ReportedResource } from "../types/moderationReport.types";
export interface ResourceSnapshotView { heading: string; subheading: string; fields: { label: string; value: string; changed?: boolean }[]; }
/** Maps a organization resource record to the immutable snapshot view used in investigations. */
export function adaptOrganizationResource(resource: ReportedResource): ResourceSnapshotView {
  return {
    heading: resource.title,
    subheading: `${resource.organizationId} · ${resource.organizationVerified ? 'Verified' : 'Not Verified'}`,
    fields: resource.snapshotFields,
  };
}
