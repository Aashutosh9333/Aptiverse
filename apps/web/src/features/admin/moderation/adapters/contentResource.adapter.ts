import type { ReportedResource } from "../types/moderationReport.types";
export interface ResourceSnapshotView { heading: string; subheading: string; fields: { label: string; value: string; changed?: boolean }[]; }
/** Maps a content resource record to the immutable snapshot view used in investigations. */
export function adaptContentResource(resource: ReportedResource): ResourceSnapshotView {
  return {
    heading: resource.title,
    subheading: `${resource.kind} · ${resource.resourceId}`,
    fields: resource.snapshotFields,
  };
}
