"use client";
import { Card } from "../components/moderation-ui";
import { useInvestigationChecklist } from "../hooks/useInvestigationChecklist";
export function InvestigationChecklist() {
  const { checklist, toggle, done, total } = useInvestigationChecklist();
  return (
    <Card title="Investigation Checklist" action={<span className="text-xs text-muted">{done} of {total} checks completed</span>}>
      <div className="mb-3 h-2 overflow-hidden rounded-full bg-surface-subtle" role="progressbar" aria-valuenow={done} aria-valuemax={total}>
        <div className="h-full bg-primary-filled transition-all" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
      </div>
      <ul className="space-y-2">
        {checklist.map((item) => (
          <li key={item.id}>
            <label className="flex cursor-pointer items-start gap-2.5 text-sm">
              <input type="checkbox" checked={item.done} onChange={() => toggle(item.id)} className="mt-0.5 h-4 w-4 accent-current text-primary-strong" />
              <span className={item.done ? "text-muted line-through" : "text-ink"}>{item.label}</span>
            </label>
          </li>
        ))}
      </ul>
    </Card>
  );
}
