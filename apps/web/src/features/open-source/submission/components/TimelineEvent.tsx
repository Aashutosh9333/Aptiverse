import type { ReactNode } from "react";

interface TimelineEventProps {
  title: string;
  when: string;
  who: string;
  /** Tailwind background class for the timeline dot. */
  tone: string;
  children?: ReactNode;
}

/** One entry on the P10 submission timeline rail. */
export function TimelineEvent({ title, when, who, tone, children }: TimelineEventProps) {
  return (
    <li className="relative pl-8">
      <span className={`absolute left-0 top-1.5 h-3.5 w-3.5 rounded-full border-[3px] border-surface ${tone}`} />
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display font-bold">{title}</h3>
        <span className="text-xs text-muted">{when} · {who}</span>
      </div>
      {children}
    </li>
  );
}
