"use client";
import { BarList, Card, LineChart } from "../components/ops-ui";
import { useOperationsStore } from "../store/operations-ui.store";

export function UserAnalytics() {
  const analytics = useOperationsStore((s) => s.analytics);
  const counts = useOperationsStore((s) => s.counts);
  const series = analytics?.registrationsByDay ?? [];
  return (
    <Card title="User Analytics" desc="Registrations per UTC day (actual rows, last 30 days).">
      {series.length
        ? <LineChart points={series.map((d) => d.count)} labels={series.map((d) => d.day.slice(5))} height={140} />
        : <p className="text-sm text-muted">No registrations in this period, or analytics permission is not granted.</p>}
      <div className="mt-4">
        <BarList items={[
          { label: "Total users", value: Number(counts?.totalUsers ?? 0) },
          { label: "Learners", value: Number(counts?.learners ?? 0) },
          { label: "New users (30d)", value: Number(counts?.newUsers30d ?? 0) },
          { label: "Organizations", value: Number(counts?.activeOrganizations ?? 0) },
        ]} />
      </div>
    </Card>
  );
}
