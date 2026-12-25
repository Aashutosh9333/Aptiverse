"use client";
import { calculateWaitingTime, isWaitingUrgent } from "../utils/calculateWaitingTime";

interface Props {
  waiting: string;
  urgent?: boolean;
}

export function SubmissionAgeIndicator({ waiting, urgent }: Props) {
  const isUrgent = isWaitingUrgent(waiting, urgent);
  return (
    <span className={isUrgent ? "font-semibold text-error" : "text-muted"}>
      {isUrgent ? "● " : ""}{calculateWaitingTime(waiting)}
    </span>
  );
}
