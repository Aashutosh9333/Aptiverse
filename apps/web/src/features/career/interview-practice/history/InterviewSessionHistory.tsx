"use client";
import { useMemo, useState } from "react";
import { useInterviewStore } from "../store/interview-ui.store";
import { card } from "../components/interview-ui";
import { SessionHistoryFilters, type HistoryFilter } from "./SessionHistoryFilters";
import { SessionHistoryTable } from "./SessionHistoryTable";

export function InterviewSessionHistory() {
  const { history, mode } = useInterviewStore();
  const [filter, setFilter] = useState<HistoryFilter>({ query: "", type: "all", ratedOnly: false });
  const sessions = useMemo(() => history.filter((s) =>
    (filter.type === "all" || s.type === filter.type) &&
    (!filter.ratedOnly || s.rating !== null) &&
    (s.title + s.id).toLowerCase().includes(filter.query.toLowerCase())), [history, filter]);
  return (
    <section className={`${card} space-y-4`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-ink">My Sessions</h2>
          {mode === "live" ? <p className="text-xs text-muted">{history.length} session{history.length === 1 ? "" : "s"} from your account</p> : null}
        </div>
        <SessionHistoryFilters filter={filter} onChange={setFilter} />
      </div>
      <SessionHistoryTable sessions={sessions} />
    </section>
  );
}
