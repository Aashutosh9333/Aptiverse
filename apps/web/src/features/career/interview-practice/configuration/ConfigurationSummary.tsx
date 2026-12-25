"use client";
import { typeTitle } from "../utils/interview.utils";
import type { InterviewConfig } from "../types/interview.types";

export function ConfigurationSummary({ config }: { config: InterviewConfig }) {
  const rows: [string, string][] = [
    ["Interview", typeTitle[config.type]], ["Role", config.role], ["Difficulty", config.difficulty],
    ["Duration", `${config.durationMin} minutes`], ["Mode", config.mode],
    ["Topics selected", String(config.topics.length)], ["Feedback", config.feedbackMode],
  ];
  if (config.context) rows.push(["Context", config.context]);
  return (
    <div className="rounded-xl bg-surface-subtle p-4">
      <h3 className="mb-2 font-display font-bold text-ink">Session summary</h3>
      <dl className="space-y-1.5 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4"><dt className="text-muted">{k}</dt><dd className="text-right font-medium text-ink">{v}</dd></div>
        ))}
      </dl>
    </div>
  );
}
