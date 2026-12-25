"use client";
import { Btn, Card } from "../../shared/components/education-ui";
import { useInstitutionStore } from "../store/institution-ui.store";
export function InstitutionSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading institution workspace">
      <div className="h-10 w-72 animate-pulse rounded-xl bg-surface-subtle" />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-32 animate-pulse rounded-2xl bg-surface-subtle" />)}</div>
      <div className="h-72 animate-pulse rounded-2xl bg-surface-subtle" />
    </div>
  );
}
export function InstitutionErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const setError = useInstitutionStore((s) => s.setError);
  return (
    <Card className="text-center">
      <h2 className="font-display text-lg font-bold text-ink">Institution workspace unavailable</h2>
      <p className="mt-1 text-sm text-muted">{message}</p>
      <Btn variant="primary" className="mt-4" onClick={() => (onRetry ? onRetry() : setError(null))}>Retry</Btn>
    </Card>
  );
}
export function InstitutionEmptyState() {
  const setView = useInstitutionStore((s) => s.setView);
  return (
    <Card className="text-center">
      <h2 className="font-display text-lg font-bold text-ink">No institution data yet</h2>
      <p className="mt-1 text-sm text-muted">Invite students and instructors, then create your first cohort.</p>
      <Btn variant="primary" className="mt-4" onClick={() => setView("cohorts")}>Go to Cohorts</Btn>
    </Card>
  );
}
