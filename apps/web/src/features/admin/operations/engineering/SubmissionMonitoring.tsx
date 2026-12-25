"use client";
import { Badge, Btn, Card, Cell, DataTable, Row, statusTone } from "../components/ops-ui";
import { useOperationsStore } from "../store/operations-ui.store";

export function SubmissionMonitoring() {
  const submissions = useOperationsStore((s) => s.submissions);
  const setToast = useOperationsStore((s) => s.setToast);
  return (
    <Card title="Submission Monitoring" desc="Recent submissions platform-wide. Reviewer assignment uses the reviewer claim queue.">
      <DataTable head={["Submission", "Task", "Contributor", "Status", "Reviewer", "Waiting", "Criteria", "Action"]}>
        {submissions.map((s) => (
          <Row key={s.id}>
            <Cell className="font-semibold">{s.id}</Cell>
            <Cell>{s.task}</Cell>
            <Cell>{s.contributor}</Cell>
            <Cell><Badge tone={statusTone(s.status)}>{s.status}</Badge></Cell>
            <Cell>{s.reviewer}</Cell>
            <Cell className="text-muted">{s.waiting}</Cell>
            <Cell>{s.criteria}</Cell>
            <Cell>
              {s.reviewer === "Unassigned" ? (
                <Btn className="!px-2.5 !py-1 text-xs" onClick={() =>
                  setToast("Reviewers claim from the review queue (workload + conflict checks). Direct assignment is not available here.")
                }>Assign reviewer</Btn>
              ) : <span className="text-xs text-muted">—</span>}
            </Cell>
          </Row>
        ))}
      </DataTable>
    </Card>
  );
}
