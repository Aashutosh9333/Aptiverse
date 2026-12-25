"use client";
import { researchReadingApi } from "../services/researchReading.api";
import { readingProgressSchema } from "../shared/validation/shared.schema";
import { useResearchStore } from "../store/research-ui.store";
export function useReadingProgress(paperId: string) {
  const setProgress = useResearchStore((s) => s.setProgress);
  const update = (progress: number) => {
    const parsed = readingProgressSchema.safeParse({ progress });
    if (parsed.success) setProgress(paperId, parsed.data.progress);
  };
  return { update, endpoint: researchReadingApi.endpoints.progress };
}
