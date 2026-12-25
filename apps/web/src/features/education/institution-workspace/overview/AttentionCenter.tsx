"use client";
import { Card, EmptyState } from "../../shared/components/education-ui";
import { useInstitutionStore } from "../store/institution-ui.store";
export function AttentionCenter() {
  const setView = useInstitutionStore((s) => s.setView);
  const attention = useInstitutionStore((s) => s.attention);
  return (
    <Card>
      <div className="flex items-center justify-between"><h2 className="font-display text-lg font-bold text-ink">Needs Attention</h2><span className="rounded-full bg-pill px-2.5 py-0.5 text-[11px] font-semibold text-primary-strong">{attention.length} items</span></div>
      {attention.length === 0 ? <div className="mt-3"><EmptyState title="Nothing needs attention" detail="Pending invitations, unpublished curriculum and upcoming cohorts will appear here." /></div> : (
      <ul className="mt-3 divide-y divide-border">
        {attention.map((a) => (
          <li key={a.id} className="flex items-center justify-between gap-3 py-3">
            <span><span className="block text-sm font-medium text-ink">{a.title}</span><span className="block text-xs text-muted">{a.detail}</span></span>
            <button onClick={() => setView(a.view)} className="shrink-0 text-sm font-medium text-primary hover:underline">{a.action}</button>
          </li>
        ))}
      </ul>)}
    </Card>
  );
}
