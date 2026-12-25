"use client";
import { BarList, Card, LineChart } from "../components/ops-ui";
import { useOperationsStore } from "../store/operations-ui.store";

export function ReviewAnalytics() {
  const analytics = useOperationsStore((s) => s.analytics);
  const counts = useOperationsStore((s) => s.counts);
  const series = analytics?.submissionsByDay ?? [];
  return (
    <Card title="Engineering Review Analytics" desc="Submissions per UTC day (actual rows, last 30 days).">
      {series.length
        ? <LineChart points={series.map((d) => d.count)} labels={series.map((d) => d.day.slice(5))} height={140} />
        : <p className="text-sm text-muted">No submissions in this period, or analytics permission is not granted.</p>}
      <div className="mt-4">
        <BarList items={[
          { label: "Review requests", value: Number(counts?.reviewRequests ?? 0) },
          { label: "Evidence issued", value: Number(counts?.evidenceIssued ?? 0) },
          { label: "Portfolios", value: Number(counts?.publishedPortfolios ?? 0) },
        ]} />
      </div>
    </Card>
  );
}
