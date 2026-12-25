"use client";
import { useState } from "react";
import { Target } from "lucide-react";
import { Btn, Card } from "../../shared/components/research-ui";
export function ReadingTarget({ completedThisWeek }: { completedThisWeek: number }) {
  const [goal, setGoal] = useState(2);
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-3">
        <Target aria-hidden className="h-6 w-6 text-primary" />
        <div className="min-w-0 flex-1">
          <h3 className="font-display font-bold text-ink">Weekly reading target</h3>
          <p className="text-sm text-muted">{completedThisWeek} of {goal} papers completed this week (sample).</p>
        </div>
        <label className="flex items-center gap-2 text-sm text-muted">
          Goal
          <input type="number" min={1} max={14} value={goal} onChange={(e) => setGoal(Math.max(1, Number(e.target.value)))}
            className="w-16 rounded-[10px] border border-border bg-surface px-2 py-1.5 text-sm text-ink outline-none focus:border-primary" />
        </label>
        <Btn variant="soft" onClick={() => setGoal((g) => g + 1)}>Raise goal</Btn>
      </div>
    </Card>
  );
}
