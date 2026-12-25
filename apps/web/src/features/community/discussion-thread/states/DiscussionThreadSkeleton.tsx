export function DiscussionThreadSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]" aria-busy="true" aria-label="Loading discussion">
      <div className="space-y-4">
        {[0, 1, 2].map((i) => <div key={i} className="h-44 animate-pulse rounded-2xl border border-border bg-surface-subtle" />)}
      </div>
      <div className="h-72 animate-pulse rounded-2xl border border-border bg-surface-subtle" />
    </div>
  );
}
