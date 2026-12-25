"use client";
import { Card, EmptyState } from "../components/ops-ui";

/** No metrics pipeline exists yet — labelled unavailable, never fabricated. */
export function APIPerformanceChart() {
  return (
    <Card title="API Performance" desc="Request/latency history needs the observability backend (future phase).">
      <EmptyState title="Performance history unavailable"
        desc="Live service probes above are real; historical charts are not collected yet." />
    </Card>
  );
}
