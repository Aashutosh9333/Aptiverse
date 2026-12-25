"use client";
import { BarList, Card } from "../components/ops-ui";

export function HiringReports() {
  return (
    <Card title="Hiring Reports" desc="Actual counts. Human decisions only — no automated ranking.">
      <BarList items={[
        { label: "Applications submitted", value: 1842 },
        { label: "Employer responses ≤ 7 days", value: 1214 },
        { label: "Interviews scheduled", value: 214 },
        { label: "Offers issued", value: 58 },
        { label: "Listing reports", value: 17 },
      ]} />
    </Card>
  );
}
