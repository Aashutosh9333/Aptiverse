import { LessonRow } from "./LessonRow";
import type { TopicGroupData } from "../types/roadmap.types";
export function TopicGroup({ g }: { g: TopicGroupData }) {
  return (
    <div className="mt-4">
                                  <div className="flex items-center justify-between">
                                    <h4 className="text-sm font-bold">{g.title}</h4>
                                    <span className={`text-xs font-semibold ${g.status === "Completed" ? "text-success-strong" : g.status === "In Progress" ? "text-primary" : "text-muted"}`}>{g.status}</span>
                                  </div>
                                  <ul className="mt-2 space-y-1">
      {g.topics.map(([t, meta]) => (
        <LessonRow key={t} t={t} meta={meta} groupStatus={g.status} />
      ))}
    </ul>
    </div>
  );
}
