// B18 dead-interaction audit: decorative pagination with a fabricated
// total (24) removed; all filtered opportunities render on one page.
export function BoardPagination({ filteredCount }: { filteredCount: number }) {
  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
      <span>Showing {filteredCount} {filteredCount === 1 ? "opportunity" : "opportunities"}</span>
    </div>
  );
}
