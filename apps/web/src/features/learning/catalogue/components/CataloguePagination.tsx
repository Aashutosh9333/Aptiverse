// B18 dead-interaction audit: decorative pagination with a fabricated
// total (48) removed; all filtered courses render on one page.
export function CataloguePagination({ shown }: { shown: number }) {
  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
      <span>Showing {shown} {shown === 1 ? "course" : "courses"}</span>
    </div>
  );
}
