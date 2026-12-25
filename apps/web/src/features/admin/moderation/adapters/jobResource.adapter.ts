import type { ReportedResource } from "../types/moderationReport.types";
export interface ResourceSnapshotView { heading: string; subheading: string; fields: { label: string; value: string; changed?: boolean }[]; }
/** Maps a job resource record to the immutable snapshot view used in investigations. */
export function adaptJobResource(resource: ReportedResource): ResourceSnapshotView {
  return {
    heading: resource.title,
    subheading: `${resource.organization} · ${resource.resourceId} · ${resource.status}`,
    fields: resource.snapshotFields,
  };
}
