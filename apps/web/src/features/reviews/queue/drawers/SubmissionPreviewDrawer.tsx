"use client";
import Link from "next/link";
import { X } from "lucide-react";
import { ReviewStatusBadge } from "../components/ReviewStatusBadge";
import type { ReviewRow } from "../types/reviewQueue.types";

interface Props {
  row: ReviewRow;
  onClose: () => void;
  onRelease: (row: ReviewRow) => void;
  onReassign: (row: ReviewRow) => void;
  onConflict: (row: ReviewRow) => void;
}

/** State G — Submission Preview drawer. */
export function SubmissionPreviewDrawer({ row, onClose, onRelease, onReassign, onConflict }: Props) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/40"
      role="dialog"
      aria-modal="true"
      aria-label={`Submission preview ${row.id}`}
      onClick={onClose}
    >
      <aside
        className="absolute right-0 top-0 h-full w-full max-w-md overflow-y-auto bg-surface p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-muted">{row.id} · {row.kind} · {row.version}</p>
            <h2 className="mt-1 font-display text-xl font-bold">{row.title}</h2>
          </div>
          <button onClick={onClose} aria-label="Close preview"><X size={20} /></button>
        </div>
        <ul className="mt-4 space-y-2 text-sm text-muted">
          <li>Developer: <b className="text-ink">{row.developer}</b> · {row.level}</li>
          <li>Technology: <b className="text-ink">{row.tech.join(", ")}</b></li>
          <li>Waiting: <b className="text-ink">{row.waiting}</b> · Reviewer: <b className="text-ink">{row.reviewer}</b></li>
          <li>Due: <b className="text-ink">{new Date(row.dueAt).toLocaleString()}</b>{row.overdue ? <span className="font-semibold text-error"> · overdue</span> : null}</li>
          <li>Status: <ReviewStatusBadge status={row.status} /></li>
          <li>Revisions are immutable; evaluation happens in P11. Accepted work issues P12 evidence once.</li>
        </ul>
        <div className="mt-5 space-y-2">
          <Link
            href={`/reviews/${row.id}`}
            className="block rounded-[10px] bg-primary-filled py-3 text-center font-semibold text-white"
          >
            Open Review Workspace (P11)
          </Link>
          {row.assignedToMe ? (
            <button onClick={() => onRelease(row)} className="w-full rounded-[10px] border border-border py-3 font-semibold">
              Release Assignment
            </button>
          ) : null}
          {row.assignedToMe ? (
            <>
              <button onClick={() => onReassign(row)} className="w-full rounded-[10px] border border-border py-3 font-semibold">
                Request Reassignment
              </button>
              <button onClick={() => onConflict(row)} className="w-full rounded-[10px] border border-border py-3 font-semibold">
                Report Conflict of Interest
              </button>
            </>
          ) : null}
        </div>
      </aside>
    </div>
  );
}
