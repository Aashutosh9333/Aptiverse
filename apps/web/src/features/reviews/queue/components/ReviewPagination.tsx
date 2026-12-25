"use client";
interface Props {
  showing: number;
  total: number;
  page: number;
  limit: number;
  onPageChange: (page: number) => void;
}
export function ReviewPagination({ showing, total, page, limit, onPageChange }: Props) {
  const pages = Math.max(1, Math.ceil(total / limit));
  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  const to = (page - 1) * limit + showing;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3 text-sm text-muted">
      <span>Showing {from}–{to} of {total} submissions · Rows per page: {limit}</span>
      <span className="flex items-center gap-1">
        <button disabled={page <= 1} onClick={() => onPageChange(page - 1)} className="rounded-lg border border-border px-3 py-2 font-medium disabled:opacity-50">Previous</button>
        <span className="rounded-lg bg-primary-filled px-3 py-2 font-semibold text-white">{page}</span>
        <span className="px-1">of {pages}</span>
        <button disabled={page >= pages} onClick={() => onPageChange(page + 1)} className="rounded-lg border border-border px-3 py-2 font-medium disabled:opacity-50">Next</button>
      </span>
    </div>
  );
}
