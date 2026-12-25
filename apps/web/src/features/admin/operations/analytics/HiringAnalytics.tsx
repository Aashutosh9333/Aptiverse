"use client";
import { BarList, Card } from "../components/ops-ui";
import { useOperationsStore } from "../store/operations-ui.store";

export function HiringAnalytics() {
  const counts = useOperationsStore((s) => s.counts);
  return (
    <Card title="Career & Hiring Analytics" desc="Actual platform counts. Application contents stay private to organizations.">
      <BarList items={[
        { label: "Published jobs", value: Number(counts?.publishedJobs ?? 0) },
        { label: "Applications submitted", value: Number(counts?.applications ?? 0) },
        { label: "Organizations", value: Number(counts?.activeOrganizations ?? 0) },
        { label: "Pending verifications", value: Number(counts?.pendingVerifications ?? 0) },
      ]} />
      <p className="mt-3 text-xs text-muted">Human hiring decisions only — no automated candidate ranking.</p>
    </Card>
  );
}
