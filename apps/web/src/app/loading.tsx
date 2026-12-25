// Route loading state: announced politely, skeleton is decorative only.
export default function Loading() {
  return (
    <main id="main-content" aria-busy="true" className="mx-auto max-w-[1280px] space-y-4 px-4 py-8 sm:px-6">
      <span role="status" className="sr-only">Loading…</span>
      <div aria-hidden="true" className="space-y-4">
        <div className="h-10 w-64 max-w-full animate-pulse rounded-xl bg-surface-subtle" />
        <div className="h-16 animate-pulse rounded-2xl bg-surface-subtle" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="h-48 animate-pulse rounded-2xl bg-surface-subtle" />
          <div className="h-48 animate-pulse rounded-2xl bg-surface-subtle" />
          <div className="h-48 animate-pulse rounded-2xl bg-surface-subtle" />
        </div>
      </div>
    </main>
  );
}
