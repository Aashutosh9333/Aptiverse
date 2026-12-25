import type { TimelineEvent } from "../types/moderationCase.types";
export function CaseTimelineEvent({ event }: { event: TimelineEvent }) {
  return (
    <li className="relative pl-5">
      <span className="absolute left-0 top-1.5 h-2 w-2 rounded-full bg-primary-filled" />
      <p className="text-xs text-muted">{event.time} · {event.kind}</p>
      <p className="text-sm font-medium text-ink">{event.title}</p>
      <p className="text-xs text-muted">{event.detail}</p>
    </li>
  );
}
