"use client";
import { useState } from "react";
import { BarChart3 } from "lucide-react";
import { Btn, Card } from "../../shared/components/community-ui";
import { useThreadActions, useThreadData } from "../../hooks/useCommunity";

export function PollCard() {
  const { poll, discussion } = useThreadData();
  const actions = useThreadActions();
  const [selected, setSelected] = useState<string[] | null>(null);
  const [pending, setPending] = useState(false);
  if (!poll) return null;
  const multiple = poll.selectionMode === "multiple";
  const mySelection = selected ?? poll.myOptionIds;
  const hasVoted = poll.myOptionIds.length > 0;
  const showResults = poll.closed || hasVoted;
  const canClose = Boolean(discussion?.permissions.canEdit || discussion?.permissions.canModerate);
  const toggle = (id: string) => {
    if (poll.closed) return;
    setSelected(multiple
      ? (mySelection.includes(id) ? mySelection.filter((x) => x !== id) : [...mySelection, id])
      : [id]);
  };
  const submit = async () => {
    if (!mySelection.length) return;
    setPending(true);
    try {
      const res = await actions.votePoll(poll.id, mySelection);
      if (res !== null) setSelected(null);
    } catch { /* surfaced by mutation handler */ } finally { setPending(false); }
  };
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-2">
        <BarChart3 size={18} className="text-primary" aria-hidden />
        <h2 className="font-display text-base font-bold text-ink">{poll.question}</h2>
        <span className="ml-auto text-xs text-muted">
          {poll.totalVotes} vote{poll.totalVotes === 1 ? "" : "s"}
          {poll.closed ? " · Closed" : poll.closesAt ? ` · Closes ${new Date(poll.closesAt).toLocaleString()}` : ""}
          {multiple ? " · Multiple choice" : ""}
        </span>
      </div>
      <ul className="mt-3 space-y-2">
        {poll.options.map((option) => {
          const percent = option.percent ?? (poll.totalVotes ? Math.round((option.votes / poll.totalVotes) * 100) : 0);
          const mine = poll.myOptionIds.includes(option.id);
          const checked = mySelection.includes(option.id);
          return (
            <li key={option.id}>
              <button type="button" disabled={poll.closed} onClick={() => toggle(option.id)}
                aria-pressed={checked}
                className={`relative w-full overflow-hidden rounded-xl border p-3 text-left ${checked ? "border-primary" : "border-border"} ${poll.closed ? "cursor-default" : "hover:bg-surface-subtle"}`}>
                {showResults ? (
                  <span aria-hidden className="absolute inset-y-0 left-0 bg-pill" style={{ width: `${percent}%` }} />
                ) : null}
                <span className="relative flex items-center justify-between gap-2 text-sm">
                  <span className="font-medium text-ink">
                    {option.label}{mine ? " ✓ your vote" : ""}
                  </span>
                  {showResults ? <span className="text-muted">{option.votes} · {percent}%</span> : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {!poll.closed ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <Btn variant="primary" disabled={pending || !mySelection.length} onClick={() => void submit()}>
            {pending ? "Voting…" : hasVoted ? "Change Vote" : "Vote"}
          </Btn>
          {canClose ? (
            <Btn disabled={pending} onClick={() => void actions.closePoll(poll.id)}>Close Poll</Btn>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}
