interface Props {
  page: number;
  pageCount: number;
  total: number;
  shown: number;
  onPageChange: (page: number) => void;
}

export function ProjectPagination({ page, pageCount, total, shown, onPageChange }: Props) {
  const from = total === 0 ? 0 : (page - 1) * 9 + 1;
  const to = total === 0 ? 0 : from + shown - 1;
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === pageCount || Math.abs(p - page) <= 1,
  );
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
      <span>Showing {from}–{to} of {total} projects</span>
      <span className="flex items-center gap-1">
        <button disabled={page <= 1} onClick={() => onPageChange(page - 1)} className="rounded-lg border border-border bg-surface px-3 py-2 font-medium disabled:opacity-50">Previous</button>
        {pages.map((p) => (
          <button key={p} onClick={() => onPageChange(p)} aria-current={p === page ? "page" : undefined}
            className={`rounded-lg px-3 py-2 ${p === page ? "bg-primary-filled font-semibold text-white" : ""}`}>{p}</button>
        ))}
        <button disabled={page >= pageCount} onClick={() => onPageChange(page + 1)} className="rounded-lg border border-border bg-surface px-3 py-2 font-medium disabled:opacity-50">Next</button>
      </span>
    </div>
  );
}
