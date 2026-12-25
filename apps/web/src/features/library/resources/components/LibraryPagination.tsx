// B18 dead-interaction audit: this was decorative pagination with a
// fabricated total (128) and handler-less buttons. All filtered results
// render on one page, so show the honest count only.
export function LibraryPagination({ filteredCount }: { filteredCount: number }) {
  return (
    <div className="mt-8 flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
      <span>Showing {filteredCount} {filteredCount === 1 ? "resource" : "resources"}</span>
    </div>
  );
}
