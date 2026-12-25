"use client";
import { Card } from "../components/ops-ui";
import { useOperationsStore } from "../store/operations-ui.store";
import { sanitizeAuditDisplay } from "../utils/sanitizeAuditDisplay";

export function AdministrativeActivity() {
  const audit = useOperationsStore((s) => s.audit);
  const setView = useOperationsStore((s) => s.setView);
  return (
    <Card title="Recent Administrative Activity"
      action={<button onClick={() => setView("audit-logs")} className="text-sm font-semibold text-primary-strong hover:underline">View Audit Logs →</button>}>
      <ul className="divide-y divide-border/60">
        {audit.slice(0, 5).map((raw) => {
          const e = sanitizeAuditDisplay(raw);
          return (
            <li key={e.id} className="flex items-start gap-3 py-2.5">
              <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${e.outcome === "success" ? "bg-primary" : "bg-error"}`} />
              <p className="flex-1 text-sm text-ink">
                <strong>{e.actor}</strong> — {e.detail}
              </p>
              <span className="shrink-0 text-xs text-muted">{e.at}</span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
