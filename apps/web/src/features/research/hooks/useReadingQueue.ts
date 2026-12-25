"use client";
import { researchReadingApi } from "../services/researchReading.api";
import { useResearchStore } from "../store/research-ui.store";
export function useReadingQueue() {
  const papers = useResearchStore((s) => s.papers);
  const queue = papers.filter((p) => p.queuePriority !== null && !p.archived)
    .sort((a, b) => (a.queuePriority ?? 0) - (b.queuePriority ?? 0));
  return { queue, endpoint: researchReadingApi.endpoints.queue };
}
