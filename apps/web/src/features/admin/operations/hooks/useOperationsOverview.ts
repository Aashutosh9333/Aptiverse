"use client";
import { useOperationsStore } from "../store/operations-ui.store";
import { calculateServiceStatus } from "../utils/calculateServiceStatus";

export function useOperationsOverview() {
  const cases = useOperationsStore((s) => s.cases);
  const jobs = useOperationsStore((s) => s.jobs);
  const services = useOperationsStore((s) => s.services);
  const metrics = useOperationsStore((s) => s.metrics);
  const counts = useOperationsStore((s) => s.counts);
  const openCases = cases.filter((c) => c.status === "Awaiting review" || c.status === "In investigation");
  return {
    metrics,
    activity: [] as Array<{ label: string; activeUsers: number; registrations: number; learning: number; submissions: number }>,
    modules: [
      { module: "Learning", metric: "Published lessons", current: Number(counts?.publishedLessons ?? 0), change: 0 },
      { module: "Projects", metric: "Projects", current: Number(counts?.projects ?? 0), change: 0 },
      { module: "Reviews", metric: "Review requests", current: Number(counts?.reviewRequests ?? 0), change: 0 },
      { module: "Evidence", metric: "Evidence issued", current: Number(counts?.evidenceIssued ?? 0), change: 0 },
      { module: "Career", metric: "Applications", current: Number(counts?.applications ?? 0), change: 0 },
      { module: "Moderation", metric: "Open cases", current: Number(counts?.openCases ?? 0), change: 0 },
    ],
    openCases,
    highPriority: openCases.filter((c) => c.priority === "High").length,
    failedJobs: jobs.filter((j) => j.status === "Failed").length,
    overallHealth: calculateServiceStatus(services),
  };
}
