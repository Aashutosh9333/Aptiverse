"use client";
import { BarList, Card, LineChart } from "../components/ops-ui";
import { useOperationsStore } from "../store/operations-ui.store";

export function LearningAnalytics() {
  const analytics = useOperationsStore((s) => s.analytics);
  const counts = useOperationsStore((s) => s.counts);
  const series = analytics?.learningActivityByDay ?? [];
  return (
    <Card title="Learning Analytics" desc="Learning activity per UTC day (actual rows, last 30 days).">
      {series.length
        ? <LineChart points={series.map((d) => d.count)} labels={series.map((d) => d.day.slice(5))} height={140} />
        : <p className="text-sm text-muted">No learning activity in this period, or analytics permission is not granted.</p>}
      <div className="mt-4">
        <BarList items={[
          { label: "Published paths", value: Number(counts?.publishedPaths ?? 0) },
          { label: "Published lessons", value: Number(counts?.publishedLessons ?? 0) },
          { label: "Projects", value: Number(counts?.projects ?? 0) },
          { label: "Evidence issued", value: Number(counts?.evidenceIssued ?? 0) },
        ]} />
      </div>
    </Card>
  );
}
