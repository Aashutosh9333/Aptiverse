"use client";
import { useInterviewStore } from "../store/interview-ui.store";
import { input, label } from "../components/interview-ui";

const parts = [
  ["Situation", "Set the scene in 1–2 sentences…"], ["Task", "Your responsibility was…"],
  ["Action", "The steps you personally took…"], ["Result", "Measurable outcome and what you learned…"],
] as const;
export function STARAnswerEditor() {
  const { session, setAnswer } = useInterviewStore();
  if (!session) return null;
  const q = session.questions[session.index];
  const raw = session.answers[q.id] ?? "";
  const get = (name: string) => {
    const m = raw.match(new RegExp(`${name}: ([^|]*)`));
    return m ? m[1].trim() : "";
  };
  const set = (name: string, value: string) => {
    const next = parts.map(([n]) => `${n}: ${n === name ? value : get(n)}`).join(" | ");
    setAnswer(q.id, next);
  };
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {parts.map(([name, hint]) => (
        <div key={name}>
          <label className={label} htmlFor={`star-${name}`}>{name}</label>
          <textarea id={`star-${name}`} rows={3} className={input} placeholder={hint} value={get(name)} onChange={(e) => set(name, e.target.value)} />
        </div>
      ))}
    </div>
  );
}
