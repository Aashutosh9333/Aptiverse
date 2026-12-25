export function ResearchLibrarySkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading research library" className="animate-pulse space-y-4">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-28 rounded-2xl bg-surface-subtle" />)}
      </div>
      <div className="grid gap-5 lg:grid-cols-[250px_minmax(0,1fr)_370px]">
        <div className="h-96 rounded-2xl bg-surface-subtle" />
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-32 rounded-2xl bg-surface-subtle" />)}</div>
        <div className="h-96 rounded-2xl bg-surface-subtle" />
      </div>
    </div>
  );
}
