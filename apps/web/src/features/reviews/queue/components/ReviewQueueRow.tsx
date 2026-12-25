"use client";
import type { ReviewRow, ReviewRowHandlers } from "../types/reviewQueue.types";
import { ExpertiseMatchIndicator } from "./ExpertiseMatchIndicator";
import { ReviewStatusBadge } from "./ReviewStatusBadge";
import { ReviewSubmissionCard } from "./ReviewSubmissionCard";
import { ReviewerAssignment } from "./ReviewerAssignment";
import { SubmissionAgeIndicator } from "./SubmissionAgeIndicator";

interface Props extends ReviewRowHandlers {
  row: ReviewRow;
}

export function ReviewQueueRow({ row, onPreview, onClaim, claimDisabled }: Props) {
  return (
    <tr className="hover:bg-surface-subtle">
      <td className="px-4 py-3">
        <ReviewSubmissionCard row={row} onPreview={onPreview} />
      </td>
      <td className="px-4 py-3">
        <span className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-pill text-xs font-bold text-primary-strong">
            {row.initials}
          </span>
          {row.developer}
        </span>
      </td>
      <td className="px-4 py-3">
        <span className="flex max-w-36 flex-wrap gap-1">
          {row.tech.map((t) => (
            <span key={t} className="rounded-full bg-surface-subtle px-2 py-0.5 text-xs font-medium text-muted">{t}</span>
          ))}
        </span>
        <ExpertiseMatchIndicator tech={row.tech} match={row.match} matchedTech={row.matchedTech} />
      </td>
      <td className="px-4 py-3">
        <ReviewStatusBadge status={row.status} withClock />
      </td>
      <td className="whitespace-nowrap px-4 py-3">
        <SubmissionAgeIndicator waiting={row.waiting} urgent={row.urgent} />
      </td>
      <td className="px-4 py-3 text-muted">{row.reviewer}</td>
      <td className="px-4 py-3">
        <ReviewerAssignment row={row} claimDisabled={claimDisabled} onClaim={onClaim} onPreview={onPreview} />
      </td>
    </tr>
  );
}
