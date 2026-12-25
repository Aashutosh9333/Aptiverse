"use client";
import { useState } from "react";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { questionBank } from "../data/interview.mock";
import { useInterviewStore, defaultConfig } from "../store/interview-ui.store";
import { Badge, btnGhost, btnPrimary, Drawer } from "../components/interview-ui";

export function QuestionDetailDrawer() {
  const { questionDetailId, setQuestionDetail, savedIds, toggleSaved, startSession, mode, bankQuestions } = useInterviewStore();
  const [showPoints, setShowPoints] = useState(false);
  const q = (mode === "live" ? bankQuestions : questionBank).find((x) => x.id === questionDetailId);
  if (!q) return null;
  const saved = savedIds.includes(q.id);
  return (
    <Drawer title="Question details" onClose={() => setQuestionDetail(null)}>
      <p className="flex flex-wrap gap-2"><Badge>{q.topic}</Badge><Badge>{q.difficulty}</Badge><Badge>{q.type}</Badge></p>
      <h3 className="mt-3 font-display text-lg font-bold text-ink">{q.title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-ink">{q.prompt}</p>
      {q.options?.length ? (
        <div className="mt-4 rounded-xl bg-surface-subtle p-4">
          <p className="text-sm font-semibold text-ink">Options</p>
          <ul className="mt-2 list-inside list-disc text-sm text-ink">
            {q.options.map((o) => <li key={o}>{o}</li>)}
          </ul>
          <p className="mt-2 text-xs text-muted">The correct answer is not provided by the server.</p>
        </div>
      ) : null}
      <div className="mt-4 rounded-xl bg-surface-subtle p-4">
        {q.modelPoints.length ? (<>
          <button className="text-sm font-semibold text-primary" onClick={() => setShowPoints(!showPoints)}>
            {showPoints ? "Hide" : "Reveal"} strong-answer points
          </button>
          {showPoints ? <ul className="mt-2 list-inside list-disc text-sm text-ink">{q.modelPoints.map((p) => <li key={p}>{p}</li>)}</ul> : null}
        </>) : (
          <p className="text-sm text-muted">Strong-answer points are not provided for server questions — evaluation happens after you submit a session.</p>
        )}
        {q.followUp ? <p className="mt-3 text-sm text-muted"><strong className="text-ink">Likely follow-up:</strong> {q.followUp}</p> : null}
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        <button className={btnPrimary} onClick={() => { setQuestionDetail(null); startSession({ ...defaultConfig, type: q.type, mode: "Self-paced", topics: [q.topic], category: q.category }); }}>Practice This Topic</button>
        <button className={btnGhost} onClick={() => toggleSaved(q.id)}>
          {saved ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}{saved ? "Saved" : "Save Question"}
        </button>
      </div>
    </Drawer>
  );
}
