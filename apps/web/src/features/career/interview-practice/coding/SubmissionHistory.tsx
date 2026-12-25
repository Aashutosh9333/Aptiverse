"use client";
import { useInterviewStore } from "../store/interview-ui.store";
import { fmtDate } from "../services/interview.adapters";
import { Badge } from "../components/interview-ui";

export function SubmissionHistory({ submissions }: { submissions: { at: string; passed: number; total: number }[] }) {
  const { mode, submissions: liveSubmissions } = useInterviewStore();
  if (mode === "live") {
    if (liveSubmissions.length === 0) {
      return <p className="text-sm text-muted">No code submissions yet. Submissions appear here once the execution provider accepts them.</p>;
    }
    return (
      <ul className="space-y-2">
        {liveSubmissions.slice(0, 8).map((s) => (
          <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="text-muted">{s.problemTitle} · {s.language} · {fmtDate(s.createdAt)}</span>
            <span className="flex items-center gap-2">
              <Badge tone="pill">{s.outcome ?? s.status}</Badge>
              {s.testsTotal != null ? (
                <Badge tone={s.testsPassed === s.testsTotal ? "success" : "warning"}>{s.testsPassed ?? 0}/{s.testsTotal} tests</Badge>
              ) : null}
            </span>
          </li>
        ))}
      </ul>
    );
  }
  if (submissions.length === 0) return <p className="text-sm text-muted">No submissions yet in this session.</p>;
  return (
    <ul className="space-y-2">
      {submissions.map((s, i) => (
        <li key={i} className="flex items-center justify-between text-sm">
          <span className="text-muted">Attempt {submissions.length - i} · {s.at}</span>
          <Badge tone={s.passed === s.total ? "success" : "warning"}>{s.passed}/{s.total} tests</Badge>
        </li>
      ))}
    </ul>
  );
}
