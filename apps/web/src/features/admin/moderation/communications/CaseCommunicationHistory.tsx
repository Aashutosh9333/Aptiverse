"use client";
import { Card, Badge } from "../components/moderation-ui";
import { useModerationStore } from "../store/moderation-ui.store";
export function CaseCommunicationHistory() {
  const requests = useModerationStore((s) => s.infoRequests);
  return (
    <Card title="Case Communications" desc="Information requests are handled through support tickets, not case messages.">
      {requests.length === 0 ? <p className="text-sm text-muted">No information requests sent yet.</p> : (
        <ul className="space-y-2.5">
          {requests.map((r) => (
            <li key={r.id} className="rounded-xl border border-border p-3 text-sm">
              <p className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-ink">{r.subject}</span><Badge tone="pill">{r.status}</Badge>
              </p>
              <p className="mt-0.5 text-muted">To {r.recipient} · due {r.dueDate} · {r.time}</p>
              <p className="mt-1 text-ink">{r.body}</p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
