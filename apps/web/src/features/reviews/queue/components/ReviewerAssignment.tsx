"use client";
import Link from "next/link";
import { MoreHorizontal } from "lucide-react";
import type { ReviewRow } from "../types/reviewQueue.types";

interface Props {
  row: ReviewRow;
  claimDisabled: boolean;
  onClaim: (row: ReviewRow) => void;
  onPreview: (row: ReviewRow) => void;
}

/** Row action by assignment state: Claim (unassigned), Continue Review
 * (mine, opens P11), or View Details (someone else / completed). */
export function ReviewerAssignment({ row, claimDisabled, onClaim, onPreview }: Props) {
  return (
    <span className="flex items-center gap-1">
      {row.reviewer === "Unassigned" && row.status !== "Completed" ? (
        <button
          disabled={claimDisabled}
          onClick={() => onClaim(row)}
          className="whitespace-nowrap rounded-[10px] bg-primary-filled px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          Claim Review
        </button>
      ) : row.assignedToMe && row.status !== "Completed" ? (
        <Link
          href={`/reviews/${row.id}`}
          className="whitespace-nowrap rounded-[10px] border border-primary px-3 py-2 text-sm font-semibold text-primary-strong"
        >
          Continue Review
        </Link>
      ) : (
        <button
          onClick={() => onPreview(row)}
          className="whitespace-nowrap rounded-[10px] border border-border px-3 py-2 text-sm font-semibold"
        >
          View Details
        </button>
      )}
      <button aria-label={`More actions for ${row.id}`} onClick={() => onPreview(row)} className="p-1 text-muted">
        <MoreHorizontal size={17} />
      </button>
    </span>
  );
}
