import type { ReportedResource } from "../types/moderationReport.types";
export interface ResourceSnapshotView { heading: string; subheading: string; fields: { label: string; value: string; changed?: boolean }[]; }
/** Maps a engineeringevidence resource record to the immutable snapshot view used in investigations. */
export function adaptEngineeringEvidenceResource(resource: ReportedResource): ResourceSnapshotView {
  return {
    heading: resource.title,
    subheading: `Evidence reference · ${resource.resourceId}`,
    fields: resource.snapshotFields,
  };
}
